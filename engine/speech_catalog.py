"""Developer tool. Pin upstream releases, paths, lengths and digests for the desktop app."""
import json,hashlib,urllib.request as url,re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
def get(u):
    with url.urlopen(u,timeout=45) as response:
        return response.read()
def meta(repo):
    return json.loads(get("https://huggingface.co/api/models/"+repo+"?blobs=true"))
repos=["Systran/faster-whisper-"+v for v in ("tiny","base","small","medium","large-v3")]
repos+=["mobiuslabsgmbh/faster-whisper-large-v3-turbo","CohereLabs/cohere-transcribe-2.0"]
repos+=["Qwen/Qwen3-ASR-"+v for v in ["0.6B","1.7B"]]
repos+=["Qwen/Qwen3-TTS-12Hz-"+v+"-CustomVoice" for v in ["0.6B","1.7B"]]
repos+=["CohereLabs/cohere-transcribe-2.0-nano"]
repos+=["marwanelamami/nabra-82m-sherpa-onnx","oddadmix/tiny-voca-arabic-v2.1","destrcutive/catt-ed-onnx-int8","TigreGotico/phoonnx_ar_miro_espeak_V2"]
repos+=["rhasspy/piper-voices","TelegramMessenger/TinyASR"]
with ThreadPoolExecutor(5) as pool:
    data=dict(zip(repos,pool.map(meta,repos)))
catalog={}
def add(key,label,kind,engine,repo,paths,**extra):
    repo=data[repo]
    files=[]
    for entry in repo["siblings"]:
        name=entry["rfilename"]
        if not paths(name):continue
        digest=entry.get("lfs",{}).get("sha256") or entry["blobId"]
        files.append([name,entry["size"],digest])
    assert files,key
    catalog[key]=dict(label=label,kind=kind,engine=engine,repo=repo["id"],revision=repo["sha"],files=files,**extra)
for v,repo in zip(["tiny","base","small","medium","large-v3","large-v3-turbo"],repos):
    add("whisper-"+v,"Whisper "+v,"asr","whisper",repo,lambda n:n in ["model.bin","config.json","tokenizer.json","preprocessor_config.json","vocabulary.json","vocabulary.txt"])
for repo in repos[6:11]:
    engine="cohere" if repo.startswith("Cohere") else "qtts" if "TTS" in repo else "qasr"
    v="0.6B" if "0.6B" in repo else "1.7B"
    label="Cohere Transcribe 2 · 2B" if engine=="cohere" else ("Qwen3 TTS " if engine=="qtts" else "Qwen3 ASR ")+v
    add(engine if engine=="cohere" else engine+"-"+v,label,"tts" if engine=="qtts" else "asr",engine,repo,lambda n:n.endswith((".safetensors",".model",".txt",".json",".jinja")) and not n.startswith(("assets/","tests/")))
add("cohere-nano","Cohere Transcribe 2 Nano - 450M","asr","cohere",repos[11],lambda n:n.endswith((".safetensors",".model",".txt",".json",".jinja")) and not n.startswith(("assets/","tests/")))
for voice in ["ar_JO-clartts-medium","ar_JO-kareem-medium","en_GB-alan-low","en_GB-alan-medium","en_US-amy-medium","en_US-ryan-medium","en_US-kathleen-low","en_US-ljspeech-high","en_US-libritts_r-medium","en_US-libritts-high","de_DE-thorsten-low","de_DE-thorsten-high","de_DE-thorsten_emotional-medium","fr_FR-siwis-low","fr_FR-gilles-medium","es_ES-carlfm-medium","es_ES-sharvard-medium","pt_BR-faber-medium","it_IT-riccardo-x_low","it_IT-serena-high","it_IT-serena-medium","ru_RU-irina-medium","ru_RU-dmitri-medium","hi_IN-pratham-medium","hi_IN-priyamvada-medium","pl_PL-gosia-medium","ja_JP-kokoro-medium","ja_JP-hi_fi_captain-medium","en_US-lessac-low","en_US-lessac-medium","en_US-lessac-high","es_ES-davefx-medium","fr_FR-siwis-medium","de_DE-thorsten-medium","ar_JO-kareem-low","zh_CN-chaowen-medium"]:
    add(voice,"Piper · "+voice,"tts","piper",repos[-2],lambda n:n.endswith(("/"+voice+".onnx","/"+voice+".onnx.json")))
    assert len(catalog[voice]["files"])==2
add("ar-miro","Arabic · Miro V2","tts","piper",repos[15],lambda n:n in ("miro_ar.onnx","miro_ar.piper.json"))
for precision in ("int4","int8","fp16"):
    add("nabra-"+precision,"Arabic · Nabra 82M "+precision.upper(),"tts","nabra",repos[12],lambda n:n in ("model."+precision+".onnx","voices.bin","tokens.txt"))
add("voca-ar","Arabic · Tiny Voca 2.1","tts","voca",repos[13],lambda n:n in ("onnx/model.onnx","onnx/model.json"))
catt=data[repos[14]]
for entry in catt["siblings"]:
    name=entry["rfilename"]
    if name.endswith(".onnx"):
        catalog["voca-ar"]["files"].append([name,entry["size"],entry["lfs"]["sha256"]])
catalog["voca-ar"]["aux"]={"repo":catt["id"],"revision":catt["sha"]}
sha=json.loads(get("https://api.github.com/repos/dkaraush/tinyasr/commits/main"))["sha"]
base="https://raw.githubusercontent.com/dkaraush/tinyasr/"+sha+"/web/"
wasm=get(base+"tinyasr.wasm")
demo=get(base+"index.html").decode()
for file,name,langs in re.findall(r'file: "([^"]+\.tzf)", name: "([^"]+)", langs: (\[.*?\])',demo):
    pack=file[:-4]
    if not any(e["rfilename"]=="models/"+file+".gz" for e in data[repos[-1]]["siblings"]): continue
    add("tiny-"+pack,"TinyASR · "+name,"asr","tiny",repos[-1],lambda n:n in ("models/"+file+".gz","models/silero_vad.onnx.gz"),langs=json.loads(langs),wasm=base+"tinyasr.wasm")
    catalog["tiny-"+pack]["files"].append(["tinyasr.wasm",len(wasm),hashlib.sha256(wasm).hexdigest()])
assert "tiny-en-ru-uk" in catalog
for k,m in catalog.items():
    print(k,round(sum(f[1] for f in m["files"])/1e6,1))
Path("src/speech.json").write_text(json.dumps(catalog,ensure_ascii=False,indent=1),encoding="utf8")
