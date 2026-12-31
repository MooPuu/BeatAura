"""Local speech worker. The parent supplies a bundled, immutable model catalog."""
import re, gzip, hashlib, json, os, shutil, subprocess, sys, time, urllib.request, uuid, wave
from pathlib import Path

def progress(message):
    print(json.dumps(message),flush=True)

def verify(path,size,expected):
    if not path.is_file() or path.stat().st_size!=size:
        return False
    digest=hashlib.sha256() if len(expected)==64 else hashlib.sha1(b"blob %d\0"%size)
    with path.open("rb") as src:
        for block in iter(lambda:src.read(1024*1024),b""):
            digest.update(block)
    return digest.hexdigest()==expected

def fetch(model,folder):
    total=sum(size for _,size,_ in model["files"])
    done=0
    for name,size,digest in model["files"]:
        target=folder/name
        target.parent.mkdir(parents=True,exist_ok=True)
        if verify(target,size,digest):
            done+=size
            continue
        part=target.with_name(target.name+".part")
        source=model["aux"] if name.startswith("onnx/") and name.endswith("_int8.onnx") and "aux" in model else model
        url=model.get("wasm") if name=="tinyasr.wasm" else "https://huggingface.co/{}/resolve/{}/{}".format(source["repo"],source["revision"],name)
        start=part.stat().st_size if part.is_file() else 0
        if start>=size:start=0
        if shutil.disk_usage(folder).free<size-start:
            raise ValueError("Not enough space for "+name)
        req=urllib.request.Request(url,headers={"Range":f"bytes={start}-"} if start else {})
        progress("Downloading "+name)
        with urllib.request.urlopen(req,timeout=90) as response:
            if response.status!=206:start=0
            with part.open("ab" if start else "wb") as dst:
                last=0
                for block in iter(lambda:response.read(512*1024),b""):
                    dst.write(block)
                    if time.monotonic()-last>.4:
                        progress(f"Downloading {name} · {100*(done+dst.tell())/total:.1f}%")
                        last=time.monotonic()
        if not verify(part,size,digest):
            if part.stat().st_size>=size:part.unlink()
            raise ValueError("Incomplete or corrupt weight. Download again to resume.")
        part.replace(target)
        done+=size

PACKAGES={
 "tiny":["wasmtime","av==19.1.0","numpy"],
 "whisper":["faster-whisper==1.2.1","av==19.1.0"],
 "piper":["piper-tts==1.9.2"],
 "nabra":["onnxruntime","piper-tts==1.9.2","numpy","soundfile"],
 "voca":["onnxruntime","numpy","soundfile","tqdm"],
 "cohere":["transformers==5.27.1","accelerate","librosa","soundfile","av"],
 "qasr":["qwen-asr==0.0.6","av","soundfile"],
 "qtts":["qwen-tts==0.1.1","soundfile"]
}

def install(engine,device):
    env=Path(sys.prefix)
    marker=env/"speech-ready"
    version="1-"+device
    if marker.is_file() and marker.read_text()==version:return
    cmd=[str(Path.cwd()/"uv.exe"),"pip","install","--python",sys.executable]
    def run(args):
        proc=subprocess.run(cmd+args,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,creationflags=0x08000000)
        if proc.returncode:raise ValueError(proc.stdout.decode(errors="replace")[-1300:])
    progress("Installing the private "+engine+" speech runtime")
    if engine in ("qasr","qtts","cohere"):
        run(["torch==2.8.0","torchaudio==2.8.0","--index-url","https://download.pytorch.org/whl/"+("cu128" if device=="cuda" else "cpu")])
    run(PACKAGES[engine])
    module={"nabra":"onnxruntime","voca":"onnxruntime","tiny":"wasmtime","piper":"piper_tts","whisper":"faster_whisper","cohere":"transformers","qtts":"qwen_tts","qasr":"qwen_asr"}[engine]
    check=subprocess.run([sys.executable,"-I","-c","import "+module],capture_output=True,creationflags=0x08000000)
    if check.returncode:
        raise ValueError(check.stderr.decode(errors="replace")[-1300:])
    marker.write_text(version)

def pcm(path):
    import av,numpy as np
    resampler=av.AudioResampler(format="flt",layout="mono",rate=16000)
    chunks=[]
    with av.open(str(path)) as src:
        for frame in src.decode(audio=0):
            chunks.extend(f.to_ndarray().ravel() for f in resampler.resample(frame))
        chunks.extend(f.to_ndarray().ravel() for f in resampler.resample(None))
    if not chunks: raise ValueError("No audio found.")
    return np.concatenate(chunks)

def result(text,lang="",segments=None,words=None):
    return dict(text=text.strip(),language=lang,segments=segments or [],words=words or [])

def transcribe(model,folder,path,p):
    engine=model["engine"]
    lang=p.get("language") or None
    device=p["device"]
    if engine=="whisper":
        from faster_whisper import WhisperModel
        net=WhisperModel(str(folder),cpu_threads=int(p.get("threads") or 0),device=device,compute_type=p["precision"],local_files_only=True)
        segments,info=net.transcribe(pcm(path),language=lang,beam_size=int(p["beam"]),
            word_timestamps=True,task=p["task"],vad_filter=p["vad"],initial_prompt=p.get("hint") or None)
        rows=[];words=[]
        for s in segments:
            rows.append([s.start,s.end,s.text.strip()])
            words.extend([w.start,w.end,w.word.strip()] for w in s.words or [])
            progress(f"Transcribing · {s.end:.1f} / {info.duration:.1f} s")
        return result(" ".join(r[2] for r in rows),info.language,rows,words)
    audio=pcm(path)
    if engine=="tiny":
        return tiny(model,folder,audio,lang)
    import torch
    if device=="cuda" and not torch.cuda.is_available():raise ValueError("CUDA is unavailable. Switch to CPU.")
    dtype=torch.float32 if device=="cpu" else torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
    with torch.inference_mode():
        if engine=="qasr":
            from qwen_asr import Qwen3ASRModel
            net=Qwen3ASRModel.from_pretrained(str(folder),dtype=dtype,device_map=device,max_inference_batch_size=1,max_new_tokens=1024)
            out=net.transcribe(audio=(audio,16000),language=lang)[0]
            return result(out.text,out.language)
        from transformers import AutoModelForSpeechSeq2Seq,AutoProcessor
        proc=AutoProcessor.from_pretrained(str(folder))
        net=AutoModelForSpeechSeq2Seq.from_pretrained(str(folder),dtype=dtype).to(device)
        inputs=proc.apply_transcription_request(audio,language=lang,transcript_mode=p["mode"]).to(device,dtype=dtype)
        if p.get("align") and lang:
            out=net.generate(**inputs,return_alignment_logits=True)
            transcripts=proc.decode(out.sequences,skip_special_tokens=True)
            aligned=proc.align_word_timestamps(transcripts,out.alignment_logits,inputs["attention_mask"],language=lang,audio_chunk_index=inputs["audio_chunk_index"])
            words=[[*w["timestamp"],w["text"]] for w in aligned[0]["chunks"]]
            return result(aligned[0].get("text") or " ".join(transcripts),lang,words=words)
        out=net.generate(**inputs)
        return result(" ".join(proc.decode(out,skip_special_tokens=True,audio_chunk_index=inputs["audio_chunk_index"])),lang or "Auto")

def arabic_speech(model,folder,dest,p,text):
    import numpy as np, soundfile as sf
    threads=int(os.environ.get("BEATAURA_THREADS","4"))
    speed=float(p["speed"])
    if model["engine"]=="nabra":
        from piper_tts.phonemize_espeak import EspeakPhonemizer
        from piper_tts.tashkeel import TashkeelDiacritizer
        import onnxruntime as ort
        options=ort.SessionOptions()
        options.intra_op_num_threads=threads
        net=ort.InferenceSession(str(next(folder.glob("model.*.onnx"))),sess_options=options,providers=["CPUExecutionProvider"])
        lexicon={key:int(number) for key,number in (v.rsplit(" ",1) for v in (folder/"tokens.txt").read_text(encoding="utf8").splitlines() if " " in v)}
        styles=np.fromfile(folder/"voices.bin",dtype=np.float32).reshape(-1,256)
        phonemizer=EspeakPhonemizer()
        vowels=TashkeelDiacritizer() if p.get("diacritics",True) else None
        def render(line):
            if vowels:line=vowels(line)
            phones=phonemizer.phonemize("ar",line)
            ids=[lexicon[phone] for sentence in phones for phone in sentence if phone in lexicon]
            if not ids or len(ids)>len(styles):raise ValueError("Use a shorter Arabic sentence.")
            return net.run(None,{"input_ids":np.array([[0,*ids,0]],dtype=np.int64),
                "ref_s":styles[len(ids)-1:len(ids)],"speed":np.array([speed],dtype=np.float32)})[0].ravel()
    else:
        import onnxruntime as ort
        sys.path.insert(0,str(Path(p.get("frontend","engine/arabic")).resolve()))
        from tiny_voca_ar import arabic_frontend, text as frontend
        from tiny_voca_ar.numbers import expand_numbers
        from catt_tashkeel import CATTEncoderDecoder
        os.environ["CATT_THREADS"]=str(threads)
        files=folder/"onnx"
        arabic_frontend._diacritizer=CATTEncoderDecoder(
            encoder_path=str(files/"encoder_int8.onnx"),decoder_path=str(files/"decoder_int8.onnx"))
        options=ort.SessionOptions()
        options.intra_op_num_threads=threads
        net=ort.InferenceSession(str(files/"model.onnx"),sess_options=options,providers=["CPUExecutionProvider"])
        def render(line):
            phones=frontend.phonemize(expand_numbers(line))
            if len(phones.ids)>500:raise ValueError("Split the long sentence into shorter phrases.")
            def scalar(n):return np.array([n],dtype=np.float32)
            return net.run(None,{"tokens":np.array([phones.ids],dtype=np.int64),
                "stress":np.array([phones.stress],dtype=np.int64),"voice":np.array([p.get("voiceId",0)],dtype=np.int64),
                "speed":scalar(speed),"pitch_shift":scalar(float(p.get("pitch",0))*.058),
                "pitch_range":scalar(float(p.get("expression",1)))})[0][0]
    lines=[v.strip() for v in re.split(r"(?<=[.!?؟؛،])\s*|\n+",text) if v.strip()]
    with sf.SoundFile(str(dest),mode="w",format="WAV",samplerate=24000,channels=1,subtype="PCM_16") as out:
        for i,line in enumerate(lines):
            progress(f"Synthesizing sentence {i+1} / {len(lines)}")
            samples=render(line)
            if not len(samples):raise ValueError("No speech produced. Check the Arabic text.")
            if i:out.write(np.zeros(int(24000*float(p["pause"]))))
            out.write(samples*float(p["volume"]))

def speak(model,folder,dest,p):
    text=p["text"].strip()
    if not text or len(text)>5000:raise ValueError("Enter between 1 and 5000 characters.")
    if model["engine"] in ("voca","nabra"):
        return arabic_speech(model,folder,dest,p,text)
    if model["engine"]=="piper":
        from piper_tts import PiperVoice,SynthesisConfig
        custom=folder/"miro_ar.piper.json"
        if custom.is_file():
            voice=folder/"miro_ar.onnx"
        else:
            voice=next(path for path in folder.rglob("*.onnx") if Path(str(path)+".json").is_file())
        net=PiperVoice.load(str(voice),config_path=str(custom) if custom.is_file() else None)
        net.use_tashkeel=p.get("diacritics",True)
        speaker=int(p.get("voiceId",0)) if net.config.num_speakers>1 else None
        if speaker is not None and not 0<=speaker<net.config.num_speakers:raise ValueError("Invalid speaker")
        config=SynthesisConfig(speaker_id=speaker,noise_scale=float(p.get("variation",.667)),noise_w_scale=float(p.get("rhythm",.8)),length_scale=1/float(p["speed"]),volume=float(p["volume"]),sentence_silence=float(p["pause"]))
        with wave.open(str(dest),"wb") as out:net.synthesize_wav(text,out,syn_config=config)
    else:
        import torch,soundfile as sf
        from qwen_tts import Qwen3TTSModel
        device=p["device"]
        dtype=torch.float32 if device=="cpu" else torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
        if device=="cuda" and not torch.cuda.is_available():raise ValueError("CUDA is unavailable. Switch to CPU.")
        net=Qwen3TTSModel.from_pretrained(str(folder),device_map=device,dtype=dtype,attn_implementation="sdpa")
        waves,sr=net.generate_custom_voice(text=text,speaker=p["speaker"],language=p["language"] or "Auto",instruct=p.get("instruction") if "1.7B" in model["label"] else None)
        sf.write(str(dest),waves[0],sr,format="WAV")

def tiny(model,folder,audio,lang):
    import wasmtime as wasm
    store=wasm.Store()
    mod=wasm.Module.from_file(store.engine,str(folder/"tinyasr.wasm"))
    api=wasm.Instance(store,mod,[wasm.Func(store,mod.imports[0].type,time.monotonic)]).exports(store)
    memory=api["memory"]
    def call(fn,*args):
        return api["tinyasr_"+fn](store,*args)
    def put(data):
        ptr=call("alloc",len(data))
        memory.write(store,data,ptr)
        return ptr,len(data)
    def string(ptr):
        data=bytearray()
        while ptr:
            block=memory.read(store,ptr,ptr+1024)
            if not block:break
            data.extend(block.partition(b"\0")[0])
            if 0 in block:break
            ptr+=1024
        return data.decode()
    def unpack(ext):
        return put(gzip.decompress(next(folder.rglob(ext)).read_bytes()))
    err=call("alloc",512)
    models=call("load",*unpack("*.tzf.gz"),*unpack("*.onnx.gz"),err,512)
    if not models:raise ValueError(string(err))
    f=call("file_new",models,put((lang or "").encode()+b"\0")[0],3,err,512)
    if not f:raise ValueError(string(err))
    buf=call("alloc",64000)
    words=[]
    def drain():
        while row:=call("file_next",f):
            for w in json.loads(string(row)):
                if w["text"].strip():
                    words.append([w["start"],w["end"],w["text"]])
    for i in range(0,len(audio),16000):
        chunk=audio[i:i+16000]
        memory.write(store,chunk.tobytes(),buf)
        call("file_push",f,buf,len(chunk))
        drain()
        if i%80000==0:progress(f"Transcribing · {i//16000} / {len(audio)/16000:.1f} s")
    call("file_finish",f)
    drain()
    code=string(call("file_lang",f))
    call("file_free",f)
    call("free",models)
    return result(("" if code.startswith(("zh","ja","yue")) else " ").join(w[2] for w in words),code,words=words)

def main(p):
    model=p["modelInfo"]
    if p.get("threads"):
        limit=str(max(1,min(16,int(p["threads"]))))
        for name in ("OMP_NUM_THREADS","MKL_NUM_THREADS","OPENBLAS_NUM_THREADS","BEATAURA_THREADS"):
            os.environ[name]=limit
    folder=Path(p["folder"])
    if p["op"]=="install":
        install(model["engine"],p["runtimeDevice"])
        if not p.get("external"):fetch(model,folder)
        return {"installed":True}
    for name,size,digest in ([] if p.get("external") else model["files"]):
        path=folder/name
        if not path.is_file() or path.stat().st_size!=size or (name.endswith(".wasm") and not verify(path,size,digest)):
            raise ValueError("Missing or damaged model. Run Download again.")
    progress("Loading "+model["label"])
    if model["kind"]=="asr":
        return transcribe(model,folder,p["source"],p)
    library=Path(p["library"])
    library.mkdir(parents=True,exist_ok=True)
    dest=library/("Speech-"+time.strftime("%Y%m%d-%H%M%S")+"-"+uuid.uuid4().hex[:6]+".wav")
    tmp=dest.with_suffix(".part")
    try:
        speak(model,folder,tmp,p)
        tmp.rename(dest)
    finally:
        tmp.unlink(missing_ok=True)
    return {"track":dest.name}

if __name__=="__main__":
    try:
        print(json.dumps({"result":main(json.loads(sys.stdin.readline()))}))
    except Exception as e:
        print(json.dumps({"error":str(e) or type(e).__name__}))
