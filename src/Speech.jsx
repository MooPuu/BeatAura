import React, {useEffect, useState} from "react"
import {Download, Mic2, Play, RefreshCw, FileText, FolderOpen} from "./icons"
import catalog from "./speech.json"

const languages = new Intl.DisplayNames(["en"],{type:"language",fallback:"code"})
const codes = "en es fr de it pt ar zh ja ko vi nl pl el"
const qwen = "English Chinese Japanese Korean German French Russian Portuguese Spanish Italian"
const asrLanguages = {
  cohere: codes,
  qasr: qwen+" Arabic Dutch Hindi Indonesian Swedish Turkish Vietnamese Thai Czech Polish Persian Greek Malay Filipino Finnish Macedonian Romanian Danish Hungarian Cantonese",
  whisper: codes+" ru uk hi tr id sv fi no da th he fa ms hu cs ro ca ta te bn ur sw tl"
}
const speakers = ["Ryan","Aiden","Vivian","Serena","Dylan","Eric","Ono_Anna","Sohee","Uncle_Fu"]
const descriptions = {
  tiny:"INT4 · CPU · Word timings. Choose a language pack.",
  whisper:"CPU · INT8 or FP32 · Word timings, silence detection and translation to English.",
  cohere:"14 languages · Clean or verbatim. Select a language for word timings.",
  qasr:"Multilingual recognition with automatic language detection.",
  qtts:"Nine voices · 10 languages · 24 kHz WAV.",
  piper:"CPU · ONNX · Adjust speed, pauses and volume.",
  voca:"Arabic MSA · Eight voices · Automatic diacritization · CPU.",
  nabra:"Arabic MSA · One voice · CPU · INT4, INT8 and FP16 weights."
}
function size(model){
  const mb = model.files.reduce((total, file) => total + file[1],0)/1e6
  return mb>=1000 ? (mb/1000).toFixed(2)+" GB" : mb.toFixed(1)+" MB"
}
function timestamp(seconds, separator="."){
  const ms = Math.max(0,Math.round(seconds*1000))
  const digits = n => String(n).padStart(2,"0")
  return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(digits).join(":")+separator+String(ms%1000).padStart(3,"0")
}
export function transcriptFile(result, format){
  if(format==="txt")return result.text
  if(format==="json")return JSON.stringify(result,null,2)
  const srt = format==="srt"
  const rows = result.segments.length ? result.segments : result.words
  return (srt?"":"WEBVTT\n\n")+rows.map(([start,end,text],i)=>{
    const sep = srt?",":"."
    return (srt?String(i+1)+"\n":"")+timestamp(start,sep)+" --> "+timestamp(Math.max(end,start+.01),sep)+"\n"+text.trim()+"\n"
  }).join("\n")
}
function Field({label, value, set, options}){
  return <label className="field">{label}
    <select value={value} onChange={e=>set(e.target.value)}>
      {options.map(option=>{
        const [key,name] = Array.isArray(option)?option:[option,option]
        return <option key={key} value={key}>{name}</option>
      })}
    </select>
  </label>
}
function Slider({label,value,set,min,max}){
  return <label className="field">{label} · {value}
    <input type="range" min={min} max={max} step=".05" value={value} onChange={e=>set(+e.target.value)}/>
  </label>
}
export function Speech({state,setState,tracks,song,load,call,run,busy,say,vram,profile,ram}){
  const {kind,source,transcript,text,track,device} = state
  const id = state[kind]
  const model = catalog[id]
  const engine = model.engine
  const isAsr = kind==="asr"
  const gpu = ["qtts","qasr","cohere"].includes(engine)
  const selected = tracks.includes(source)?source:tracks.includes(song)?song:tracks[0]||""
  const [installed, setInstalled] = useState({})
  const [folder, setFolder] = useState("")
  const [filter, setFilter] = useState("")
  useEffect(()=>setFilter(""),[kind])
  const [error,setError] = useState("")
  useEffect(()=>setError(""),[id,device])
  const [scan, rescan] = useState(0)
  const patch = values=>setState(prev=>({...prev,...values}))
  useEffect(()=>{
    let active = true
    call("speech_status",{device,external:state.external||null,selected:id}).then(data=>{
      if(active){
        setInstalled(data.models)
        setFolder(data.folder)
      }
    }).catch(err=>{if(active)setError(String(err))})
    return ()=>{active=false}
  },[device,scan,busy,id,state.external])
  const ready = installed[id]?.ready
  const languageOptions = model.langs || (engine==="qtts"?qwen:asrLanguages[engine]||"").split(" ")
  const language = languageOptions.includes(state.language)?state.language:""
  const options = Object.entries(catalog).filter(([key,m])=>m.kind===kind && (key===id||[m.label,key,...(m.langs||[])].join(" ").toLowerCase().includes(filter.trim().toLowerCase())))
    .map(([key,m])=>[key,(installed[key]?.ready?"✓ ":"")+m.label+" · "+size(m)])
  const rows = transcript?.words.length?transcript.words:transcript?.segments
  const edited = transcript && transcript.text!==transcript.original
  async function importAudio(){
    try{
      const bytes = await call("sound",{name:"",save:false})
      const name = new TextDecoder().decode(bytes)
      if(name){
        patch({source:name})
        await run("refresh")
      }
    }catch(e){if(!String(e).includes("cancelled"))setError(String(e))}
  }
  async function submit(op){
    setError("")
    try{
      const output=await run(op,{...state,threads:profile?.threads||0,transcript:undefined,id,source:selected,language,device:gpu?device:"cpu"})
      if(!output)return
      if(op==="install")say(model.label+" ready")
      else if(isAsr)patch({transcript:{...output,original:output.text,source:selected}})
      else patch({track:output.track})
    }catch(e){if(!String(e).includes("Cancelled"))setError(String(e))}
  }
  async function save(format){
    const {original,...data}=transcript
    if(edited)data.original=original
    try{
      if(await call("save_speech",{format,text:transcriptFile(data,format)}))say("Transcript saved")
    }catch(e){setError(String(e))}
  }
  return <div className="speechStudio">
    <section>
      <div className="row"><h2>Speech</h2>
        <button aria-pressed={isAsr} disabled={busy} onClick={()=>patch({kind:"asr",language:"",external:""})}><FileText/>Speech to text</button>
        <button aria-pressed={!isAsr} disabled={busy} onClick={()=>patch({kind:"tts",language:"",external:""})}><Mic2/>Text to speech</button>
      </div>
      <article>
        <div className="row"><h3>{isAsr?"Audio source":"Script"}</h3>
          {isAsr&&<button disabled={busy} onClick={importAudio}>Import audio</button>}
        </div>
        {isAsr?<div className="row">
          <select aria-label="Audio source" disabled={busy} value={selected} onChange={e=>patch({source:e.target.value})}>
            {!tracks.length&&<option value="">Import a recording to begin</option>}
            {tracks.map(name=><option key={name}>{name}</option>)}
          </select>
          <button disabled={!selected} onClick={()=>load(selected,true,0)}><Play/>Listen</button>
        </div>:<>
          <textarea rows={9} maxLength={5000} aria-label="Script" placeholder="Type or paste the words to speak…" value={text} onChange={e=>patch({text:e.target.value})}/>
          <small>{text.length} / 5000 characters</small>
        </>}
        {error&&<p role="alert" className="warn">{error}</p>}
        <button className="primary" disabled={busy||!ready||(isAsr?!selected:!text.trim())} onClick={()=>submit("run")}>
          {isAsr?"Transcribe":"Generate speech"}
        </button>
      </article>
      {isAsr&&transcript&&<article>
        <h3>Transcript · {transcript.source}</h3>
        <small>{transcript.language||"Auto"} · {transcript.words.length} timed words</small>
        <textarea rows={8} aria-label="Transcript" value={transcript.text} onChange={e=>patch({transcript:{...transcript,text:e.target.value}})}/>
        <div className="row">
          <button onClick={()=>navigator.clipboard.writeText(transcript.text).then(()=>say("Copied")).catch(e=>setError(String(e)))}>Copy</button>
          <button onClick={()=>patch({text:transcript.text,kind:"tts",language:"",external:""})} disabled={busy||transcript.text.length>5000}>Send to TTS</button>
          {["txt","json",...(rows.length?["srt","vtt"]:[])].map(f=><button key={f} onClick={()=>save(f)}>{f.toUpperCase()}</button>)}
        </div>
        {edited&&rows.length>0&&<small>Subtitle and timestamp exports use the original timed words. TXT uses your edits.</small>}
        {rows.length>0&&<details><summary>Timings</summary><div className="chips speechTimes">
          {rows.map(([start,end,word],i)=><button key={i} disabled={!tracks.includes(transcript.source)} onClick={()=>load(transcript.source,true,start)}>{timestamp(start)} · {word}</button>)}
        </div></details>}
      </article>}
      {!isAsr&&track&&<article><h3>Saved to Library</h3><div className="row">{track}
        <button disabled={!tracks.includes(track)} onClick={()=>load(track,true,0)}><Play/>Play</button>
        <button disabled={!tracks.includes(track)} onClick={()=>call("sound",{name:track,save:true}).catch(e=>setError(String(e)))}>Save WAV</button>
      </div></article>}
    </section>
    <aside>
      <h3>Speech model</h3>
      <input type="search" aria-label="Filter models" value={filter} placeholder="Filter by model or language" onChange={e=>setFilter(e.target.value)}/>
      <Field label="Weight" value={id} options={options} set={key=>patch({[kind]:key,language:"",voiceId:0,external:""})}/>
      <div className="row">
        <button disabled={busy} onClick={async()=>{try{const external=await call("folder");if(external)patch({external})}catch(e){setError(String(e))}}}><FolderOpen/>Use existing model folder</button>
        {state.external&&<button disabled={busy} onClick={()=>patch({external:""})}>Use catalog weights</button>}
      </div>
      {state.external&&<small>{state.external}</small>}
      {state.external&&!installed[id]?.weights&&<small className="warn">Folder is missing files required by this engine. Select the matching engine and a complete model folder.</small>}
      <small>{descriptions[engine]}</small><small>Detected {ram?ram+" GB RAM":"hardware pending"} · {profile?.tier||"Auto"} profile</small>
      {engine==="tiny"&&<small>38 packs covering 75 languages. Includes the WebAssembly runtime and voice activity detector.</small>}
      {engine==="qtts"&&id==="qtts-0.6B"&&<small>Choose 1.7B for delivery instructions.</small>}
      {gpu&&<Field label="Device" value={device} options={[["cpu","CPU · FP32"],["cuda","NVIDIA CUDA · BF16 / FP16"]]} set={device=>patch({device})}/>}
      {gpu&&<small>{vram?"Detected "+vram+" MB VRAM. ":""}Allow extra space for PyTorch and working memory. CPU inference may be slow.</small>}
      <div className="row">
        {ready?<small>✓ Ready</small>:<button disabled={busy||!!state.external&&!installed[id]?.weights} onClick={()=>submit("install")}><Download/>{state.external?"Install runtime":installed[id]?.weights?"Install runtime":"Download · "+size(model)}</button>}
        <button title="Rescan speech models" disabled={busy} onClick={()=>rescan(scan+1)}><RefreshCw/></button>
        <button title="Open speech models folder" disabled={!folder} onClick={()=>call("open_folder",{path:folder}).catch(e=>setError(String(e)))}><FolderOpen/></button>
      </div>
      <details><summary>Files & runtime</summary>
        <small>{model.repo}</small>
        {model.files.map(([name,bytes])=><small key={name}>{name} · {(bytes/1e6).toFixed(2)} MB</small>)}
        <small>First download installs a private Python environment. Each engine shares its runtime across weights.</small>
      </details>
      {!["piper","voca","nabra"].includes(engine)&&<Field label="Language" value={language} set={language=>patch({language})}
        options={[["","Auto"],...languageOptions.map(code=>[code,model.langs?code:engine==="whisper"||engine==="cohere"?languages.of(code):code])]}/>}
      {engine==="whisper"&&<>
        <Field label="Task" value={state.task} set={task=>patch({task})} options={[["transcribe","Transcribe"],["translate","Translate to English"]]}/>
        <Field label="Precision" value={state.precision} set={precision=>patch({precision})} options={["int8","float32"]}/>
        <Field label="Beam size" value={state.beam} set={beam=>patch({beam:+beam})} options={[1,3,5,8]}/>
        <label><input type="checkbox" checked={state.vad} onChange={e=>patch({vad:e.target.checked})}/> Skip silence</label>
        <input placeholder="Names or vocabulary hints" value={state.hint} onChange={e=>patch({hint:e.target.value})}/>
      </>}
      {engine==="cohere"&&<>
        <Field label="Transcript" value={state.mode} set={mode=>patch({mode})} options={["clean","verbatim"]}/>
        <label><input type="checkbox" checked={state.align&&!!language} disabled={!language} onChange={e=>patch({align:e.target.checked})}/> Word timings</label>
      </>}
      {["piper","nabra","voca"].includes(engine)&&<>
        {engine==="voca"&&<Field label="Arabic voice" value={state.voiceId||0} set={voiceId=>patch({voiceId:+voiceId})} options={[[0,"Assistant · female"],[1,"Assistant · male"],[2,"News · female"],[3,"News · male"],[4,"Story · female"],[5,"Story · male"],[6,"Promo · female"],[7,"Promo · male"]]}/>}
        {engine==="piper"&&id.includes("libritts")&&<label className="field">Speaker ID<input type="number" min="0" max="903" value={state.voiceId||0} onChange={e=>patch({voiceId:+e.target.value})}/></label>}
        {engine==="voca"&&<><Slider label="Pitch (semitones)" value={state.pitch||0} min={-6} max={6} set={pitch=>patch({pitch})}/><Slider label="Expression" value={state.expression??1} min={.5} max={1.5} set={expression=>patch({expression})}/></>}
        {["nabra","piper"].includes(engine)&&<label><input type="checkbox" checked={state.diacritics!==false} onChange={e=>patch({diacritics:e.target.checked})}/> Arabic diacritization</label>}
        <Slider label="Speed" value={state.speed} min={.5} max={2} set={speed=>patch({speed})}/>
        <Slider label="Volume" value={state.volume} min={.1} max={1.5} set={volume=>patch({volume})}/>
        <Slider label="Sentence pause (s)" value={state.pause} min={0} max={2} set={pause=>patch({pause})}/>
      </>}
      {engine==="qtts"&&<>
        <Field label="Voice" value={state.speaker} set={speaker=>patch({speaker})} options={speakers}/>
        {id==="qtts-1.7B"&&<textarea rows={3} placeholder="Delivery instructions, e.g. calm and gentle" value={state.instruction} onChange={e=>patch({instruction:e.target.value})}/>}
      </>}
      <details><summary>Other model compatibility</summary>
        <small>ACE Music Flash is in Music. ZONOS3-Small requires a separate high-memory runtime. Fish Realtime1-Mini-Thinker requires FishOmni serving code. Both are unavailable in this Windows build.</small>
      </details>
    </aside>
  </div>
}
