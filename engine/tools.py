"""Audio utilities run in the private interpreter alongside run.py."""
def local_llm():
    # Only advertise locally installed models. Do not implicitly pull weights.
    def request(path, body=None):
        req=http.Request('http://127.0.0.1:11434/api/'+path,
            json.dumps(body).encode() if body else None,headers={'Content-Type':'application/json'})
        try:
            with http.build_opener(http.ProxyHandler({})).open(req,timeout=180 if body else 5) as r:
                return json.load(r)
        except OSError as e:
            raise ValueError("Start Ollama with a local text model and retry. "+str(e))
    choices=[m["name"] for m in request('tags')['models'] if "cloud" not in m['name'].lower() and not m.get("remote_host")]
    if p["action"]=="llms":return choices
    if p['llm'] not in choices:raise ValueError('Choose an installed local model')
    task="Write original lyrics using [Verse], [Chorus], [Bridge] headings. Return only singable lyrics and headings. Follow the requested language. "
    return request('generate',dict(model=p['llm'],prompt=task+p['idea'][:3500],stream=False,options={'num_predict':700}))['response'].strip()


def setup_stems():
    progress("Installing CPU inference for stem separation")
    with open("stems.log","w") as log:
        if sp.call([root/'uv.exe','pip','install','--python',py,'onnxruntime==1.32.0'],stdout=log,stderr=log):
            raise ValueError('See stems.log in your data folder')
    p['files']=['UVR-MDX-NET-Inst_HQ_3.onnx']
    download()
    return "Stem separation ready"


def instrumental_mix(wave, path):
    # UVR Inst HQ 3: 6144 FFT, 3072 bins, 256 frames, 1024 hop.
    import onnxruntime as ort
    import torch
    session=ort.InferenceSession(str(path),providers=['CPUExecutionProvider'])
    samples=torch.from_numpy(wave)
    fft,hop,window=6144,1024,torch.hann_window(6144)
    width=255*hop
    margin=16*hop
    stride=width-2*margin
    padded=torch.nn.functional.pad(samples,(margin,width))
    output=torch.zeros_like(samples)
    for offset in range(0,wave.shape[1],stride):
        check()
        frame=padded[:,offset:offset+width]
        stft=torch.stft(frame,fft,hop,window=window,return_complex=True)
        packed=torch.view_as_real(stft).permute(0,3,1,2).reshape(1,4,3073,256)[:,:,:3072].contiguous()
        packed[:,:,:3]=0
        pred=session.run(None,{session.get_inputs()[0].name:packed.numpy()})[0]
        pred=torch.nn.functional.pad(torch.from_numpy(pred),(0,0,0,1))
        spec=torch.view_as_complex(pred.reshape(2,2,3073,256).permute(0,2,3,1).contiguous())
        audio=torch.istft(spec,fft,hop,window=window,length=width)
        count=min(stride,wave.shape[1]-offset)
        output[:,offset:offset+count]=audio[:,margin:margin+count]*1.022
        progress('Separating · '+str(round((offset+count)*100/wave.shape[1]))+'%')
    return output.numpy()


def audio_tools():
    import av, numpy as np
    src=(library/p['name']).resolve()
    if src.parent!=library.resolve() or not src.is_file():raise ValueError("Choose a library track")
    rate=44100
    with av.open(str(src)) as source:
        res=av.AudioResampler(format='fltp',layout='stereo',rate=rate)
        frames=[]
        for frame in source.decode(audio=0):
            check()
            frames.extend(f.to_ndarray() for f in res.resample(frame))
        frames.extend(f.to_ndarray() for f in res.resample(None))
    wave=np.concatenate(frames,axis=1)
    del frames
    def write(label,data):
        name=f"{src.stem[:80]} - {label} {time.time_ns()}.flac"
        tmp=library/(name+'.part')
        try:
            with av.open(str(tmp),'w',format='flac') as out:
                stream=out.add_stream("flac",rate=rate)
                stream.layout="stereo"
                for i in range(0,data.shape[1],rate):
                    check()
                    frame=av.AudioFrame.from_ndarray(np.clip(data[:,i:i+rate],-1,1),format='fltp',layout='stereo')
                    frame.sample_rate=rate
                    for packet in stream.encode(frame):out.mux(packet)
                for packet in stream.encode(None):out.mux(packet)
            tmp.rename(library/name)
        finally:
            tmp.unlink(missing_ok=True)
        return name
    if p['action']=='stems':
        key='UVR-MDX-NET-Inst_HQ_3.onnx'
        path=scan()[key]
        with open(path,'rb') as f:
            if hashlib.file_digest(f,'sha256').hexdigest()!=catalog[key]['sha']:raise ValueError("Invalid separation weights")
        inst=instrumental_mix(wave,path)
        return [write('Instrumental',inst),write('Vocals',wave-inst)]
    start,end=int(p['start']*rate),int(p['end']*rate)
    if start<0 or start>=min(end,wave.shape[1]):raise ValueError("End must be after start")
    cut=wave[:,start:end]
    for key,view in [('fadeIn',cut),('fadeOut',cut[:,::-1])]:
        n=min(cut.shape[1],int(rate*p[key]))
        if n>0:view[:,:n]*=np.linspace(0,1,n,dtype='float32')
    if p.get("normalize"):cut*=.95/max(float(np.abs(cut).max()),.0001)
    return [write('Edit',cut)]

def melody():
    import wave, math, array
    notes=p["notes"]
    if len(notes)!=16 or not 40<=p['bpm']<=240:raise ValueError("Choose a valid tempo")
    name=f"Melody {time.time_ns()}.wav"
    frames=round(44100*30/p["bpm"])
    with wave.open(str(library/name),'wb') as out:
        out.setparams((1,2,44100,0,"NONE",""))
        for n in notes*4:
            freq=440*2**((n-69)/12)
            out.writeframes(array.array("h",(int(16000*min(1,k/350)*math.exp(-5*k/frames)*math.sin(2*math.pi*freq*k/44100)) if n>=0 else 0 for k in range(frames))).tobytes())
    return name
