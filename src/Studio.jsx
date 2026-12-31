import {moods} from "./Moods";
import {Styles,Budget,SeedLock} from "./Polish";
import React, { useState, useRef, useEffect } from "react";
import { MusicNotes, Piano, Clapperboard, Waves, Plus, X, Dices, Play, Shuffle, AudioLines, Download, Scissors } from "./icons";
import catalog from "./catalog.json";
export const fxProfiles = [
  ["Small SFX", "small_sfx", 8, 1],
  ["Small SFX Base", "small_sfx_base", 50, 7],
  ["Medium", "medium", 8, 1],
  ["Medium Base", "medium_base", 50, 7],
  ["Open 1.0", "open", 50, 5],
];
export function stable(k) {
  return k === "open"
    ? ["stable-audio-open-1.0.safetensors", "t5-base.safetensors"]
    : ["stable_audio_3_" + k + ".safetensors", "t5gemma_b_b_ul2.safetensors"];
}
const sounds = {
  Water: ["Single heavy water drop into a ceramic basin, soft splash", 2],
  Fire: ["Campfire crackle with irregular sparks and soft embers", 10],
  Wind: ["A rising gust through dry leaves and swaying branches", 8],
  Door: ["Old wooden door opens slowly, creaking hinge, latch clicks", 5],
  Vehicle: ["Motorcycle accelerates past the listener and recedes", 7],
  Crowd: ["Distant stadium cheer swelling into applause", 8],
  Robotics: ["Compact servo motors engage, metallic joints lock in sequence", 4],
  Magic: ["Shimmering energy burst with a glittering airy tail", 3],
  Horror: ["Low trembling rumble, distant scraping metal, sudden stop", 6],
  Weather: ["Sharp thunderclap rolling across a valley", 8],
  Footsteps: [
    "Heavy boots walking on loose gravel, steady heel to toe cadence",
    6,
  ],
  Fabric: ["Thick canvas jacket rustling, short folds and creases", 4],
  Impact: [
    "Glass bottle shatters on concrete, scattered fragments settling",
    3,
  ],
  Atmosphere: ["Rain on a metal roof, muffled thunder in the distance", 10],
  Interface: [
    "Two short crystalline clicks rising in pitch, clean UI confirmation",
    2,
  ],
  Transition: ["Fast reverse swell into a sharp sci-fi whoosh", 3],
  Mechanical: ["A brass key turns twice, metal bolt slides into place", 4],
  Creature: ["Deep animal growl, rough breath with a long tail", 5],
};
function Pick({ label, items, value, onChange }) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {items.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function Num({ label, value, set, min = 0, max = 200, step = 1 }) {
  return (
    <label className="field">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        required
        value={value}
        onChange={(e) =>
          set(e.target.value === "" ? "" : Number(e.target.value))
        }
      />
    </label>
  );
}
export const samplers = [
  "lcm", "ab3", "dpmpp_3m_sde_gpu", "euler", "dpm_2", "heun", "dpmpp_2m",
  "euler_ancestral", "dpm_2_ancestral", "dpmpp_2m_sde", "dpmpp_3m_sde", "ddpm",
];
export const schedulers = [
  "exponential", "simple", "sgm_uniform", "normal", "karras", "beta", "ddim_uniform",
];
export function OutputOptions({draft: d, set}) {
  const monoOpus = d.format === "opus" && d.mono;
  return (
    <details>
      <summary>Audio finishing</summary>
      <div className="pair">
        {["fadeIn", "fadeOut"].map((k, i) => (
          <Num key={k} label={i ? "Fade out (s)" : "Fade in (s)"}
            value={d[k] ?? 0} set={(v) => set({[k]: v})} max={30} step={0.01} />
        ))}
      </div>
      {["mp3", "opus"].includes(d.format) && (
        <Pick label="Bitrate (kbps)" items={monoOpus ? [96,128,160,192,256] : [96,128,160,192,256,320]}
          value={Math.min(d.bitrate ?? 320, monoOpus ? 256 : 320)} onChange={(v) => set({bitrate: +v})} />
      )}
      <div className="chips">
        {[["normalize","Peak normalize"], ["mono","Mono"], ["reverse","Reverse"]].map(([k,label]) =>
          <label key={k}>
            <input type="checkbox" checked={!!d[k]} onChange={e => set({[k]: e.target.checked})}/> {label}
          </label>
        )}
      </div>
      <small>Applied to each new take. Original files stay unchanged.</small>
    </details>
  );
}
const soundDetails = {
  Material: ["Wood", "Glass", "Metal", "Stone", "Sand", "Cloth", "Plastic", "Ice"],
  Intensity: ["Subtle", "Gentle", "Moderate", "Forceful", "Explosive"],
  Timing: ["Single hit", "Double hit", "Slow repetition", "Rapid bursts", "Continuous", "Seamless loop"],
  Texture: ["Clean", "Gritty", "Muffled", "Crisp", "Distorted", "Airy"],
  Tail: ["Abrupt stop", "Short decay", "Long decay", "Natural reverb", "Distant echoes"],
  Character: ["Realistic Foley", "Cinematic", "Cartoon", "Retro arcade", "Futuristic", "Abstract"],
};
export function Effects({ profile, transfer,undo,lastTake,preview,queueHint,sys, perform, busy, queue, go, draft: d, setDraft, tracks, scan, scanning }) {
  const set = (o) => setDraft((v) => ({ ...v, ...o }));
  const [label, key, steps, cfg] = fxProfiles[d.profile];
  const files = stable(key),
    missing = files.filter((n) => !sys.files[n]),
    open = key === "open",
    sampler = d.sampler || (open ? "dpmpp_3m_sde_gpu" : "lcm"),
    scheduler = d.scheduler || (open ? "exponential" : "simple"),
    lostReference = d.reference && !tracks.includes(d.reference);
  function send(e) {
    e.preventDefault();
    if (!sys.engine) return go("Models");
    if (missing.length) return perform("download", { files: missing });
    if (lostReference || !d.sound.trim()) return;
    queue({
      model: "Stable Audio " + (open ? "" : "3 ") + label,
      files,
      lyrics: "",
      instrumental: true,
      prompt: [
        d.sound, d.loopable && "continuous seamless loop",
        d.distance,
        d.space,
        d.motion,
        ...Object.keys(soundDetails).map(k => d[k]),
        d.layer?.trim() && "Background layer: " + d.layer.trim(),
        "no music, no dialogue",
        "Length: " + d.duration + " seconds",
      ]
        .filter(Boolean)
        .join(", "),
      title: d.title || "Foley",
      seed: d.seed,
      random: d.random,
      duration: d.duration,
      format: d.format,
      steps: d.steps ?? steps,
      cfg: d.cfg ?? cfg,
      sampler,
      scheduler,
      reference: d.reference || "",
      denoise: d.reference ? d.strength ?? 0.6 : 1,
      tiled: !!d.tiled,
      fadeIn: d.fadeIn, fadeOut: d.fadeOut, mono: d.mono,
      normalize: d.normalize, reverse: d.reverse, bitrate: d.bitrate,
      negative: d.negative,
      batch: d.batch,
      effect: d, keepSeed:d.keepSeed, loopable:d.loopable,
    });
  }
  return (
    <form onSubmit={send}>
      <section>
        <div className="row"><h2>Sound effects & Foley</h2>{undo}</div>
        <article>
          <div className="row">
            <h3>Sound engine</h3>
            {transfer||missing.length>0&&<button type="button" className="downloadWeight" disabled={!!busy} onClick={()=>perform("download",{files:missing})}><Download/>Download · {(missing.reduce((a,n)=>a+catalog[n].size,0)/2**30).toFixed(2)} GB</button>}
            <button type="button" disabled={scanning} onClick={() => scan()}>
              {scanning ? "Scanning…" : "Rescan"}
            </button>
          </div>
          <div className="fxChoices">
            {fxProfiles.map(([name, k], j) => (
              <button
                type="button"
                key={k}
                className={j === d.profile ? "active" : ""}
                onClick={() => set({ profile: j, steps: null, cfg: null, sampler: "", scheduler: "",
                  duration: Math.min(d.duration, profile?.duration || (k === "open" ? 47 : 30)), tiled: !!profile?.threads || d.tiled })}
              >
                {name} · {(stable(k).reduce((sum,n)=>sum+catalog[n].size,0)/1073741824).toFixed(2)} GB
                <small>
                  {stable(k).every((n) => sys.files[n])
                    ? sys.engine ? "✓ Ready" : "Installed"
                    : j < 2
                      ? "SFX specialist"
                      : "General audio"}
                </small>
              </button>
            ))}
          </div>
          <small>
            {files.map(n=><span key={n}>{n} · {(catalog[n].size/2**30).toFixed(2)} GB<br/></span>)}Stable Audio 3 Small SFX is trained for effects. Base models use
            more sampling steps. Open 1.0 uses a separate encoder.
          </small>
        </article>

        <article>
          <h3>Sound source</h3>
          <div className="chips">
            {Object.entries(sounds).map(([name, [sound, duration]]) => (
              <button
                key={name}
                type="button"
                onClick={() => set({ sound, duration, title: name })}
              >
                {name}
              </button>
            ))}
          </div>
          <textarea
            aria-label="Sound description"
            required
            value={d.sound}
            onChange={(e) => set({ sound: e.target.value })}
            placeholder="Describe the source, material and movement…"
          />
          <div className="pair">
            <Pick
              label="Perspective"
              items={["Close mic", "Room distance", "Far away", "Underwater", "Behind a wall", "First person", "Overhead"]}
              value={d.distance}
              onChange={(distance) => set({ distance })}
            />
            <Pick
              label="Space"
              items={[
                "Dry studio",
                "Open field",
                "Echoing hall",
                "Small room",
                "City street",
                "Forest", "Cave", "Tunnel", "Warehouse", "Inside a car", "Underwater",
              ]}
              value={d.space}
              onChange={(space) => set({ space })}
            />
          </div>
          <Pick
            label="Motion"
            items={[
              "Stationary",
              "Approaching",
              "Fading into the distance",
              "Left to right",
              "Right to left", "Fast pass-by", "Accelerating", "Slowing down",
              "Circular stereo motion",
            ]}
            value={d.motion}
            onChange={(motion) => set({ motion })}
          />
          <details>
            <summary>Sound details & layers</summary>
            <div className="pair">
              {Object.entries(soundDetails).map(([k, choices]) =>
                <Pick key={k} label={k} items={["Auto", ...choices]} value={d[k] || "Auto"}
                  onChange={v => set({[k]: v === "Auto" ? "" : v})} />
              )}
            </div>
            <input aria-label="Background layer" placeholder="Background layer, e.g. faint rain"
              value={d.layer || ""} onChange={e => set({layer:e.target.value})} />
            <small>These descriptions guide the model. Timing and loops are approximate.</small>
          </details>
          <details open={!!d.reference}>
            <summary>Reference audio</summary>
            <select aria-label="SFX reference" value={d.reference || ""}
              onChange={e => set({reference:e.target.value})}>
              <option value="">No reference</option>
              {lostReference && <option disabled value={d.reference}>Missing · {d.reference}</option>}
              {tracks.map(n => <option key={n}>{n}</option>)}
            </select>
            {d.reference && <Num label="Remix strength" min={0.01} max={1} step={0.01}
              value={d.strength ?? 0.6} set={strength => set({strength})} />}
            <small>Pick a library sound. Higher strength changes more of the original.</small>
          </details>
        </article>
      </section>
      <aside className="renderPanel">
        <div className="renderControls">
        <div className="row">
          <h3>Generation settings</h3>
          <button type="button" onClick={() => setDraft({...fxInitial, profile:d.profile})}>
            Reset SFX
          </button>
        </div>
        <input
          placeholder="Effect name"
          value={d.title}
          onChange={(e) => set({ title: e.target.value })}
        />
        <div className="pair">
          <Num
            label="Seconds"
            step={0.01}
            min={1}
            max={open ? 47 : 30}
            value={d.duration}
            set={(duration) => set({ duration })}
          />
          <Num
            label="Takes"
            min={1}
            max={8}
            value={d.batch}
            set={(batch) => set({ batch })}
          />
        </div>
        <label title="Crossfades the boundary by up to 50 ms and skips fades"><input type="checkbox" checked={!!d.loopable} onChange={e=>set({loopable:e.target.checked})}/> Generate loopable</label>
        <Pick
          label="Format"
          items={["flac", "wav", "mp3", "opus"]}
          value={d.format}
          onChange={(format) => set({ format })}
        />
        <details>
          <summary>Advanced settings</summary>
          <div className="pair">
            <Pick label="Sampler" items={samplers} value={sampler} onChange={sampler => set({sampler})} />
            <Pick label="Scheduler" items={schedulers} value={scheduler} onChange={scheduler => set({scheduler})} />
          </div>
          <label><input type="checkbox" checked={!!d.tiled}
            onChange={e => set({tiled:e.target.checked})} /> Tiled decode</label>
          <div className="pair">
            <Num
              label="Steps"
              min={1}
              value={d.steps ?? steps}
              set={(steps) => set({ steps })}
            />
            <Num
              label="Guidance"
              step={0.1}
              value={d.cfg ?? cfg}
              set={(cfg) => set({ cfg })}
            />
          </div>
          <label>
            <input
              type="checkbox"
              checked={d.random}
              onChange={(e) => set({ random: e.target.checked })}
            />{" "}
            Random seed
          </label>
          {!d.random && (
            <Num
              label="Seed"
              max={Number.MAX_SAFE_INTEGER}
              value={d.seed}
              set={(seed) => set({ seed })}
            />
          )}
          {(d.cfg ?? cfg) > 1 && (
            <input
              placeholder="Sounds to exclude"
              value={d.negative}
              onChange={(e) => set({ negative: e.target.value })}
            />
          )}
        </details>

        <SeedLock d={d} set={set}/>
        <OutputOptions draft={d} set={set} />
        {lostReference && <small>Choose another reference or select No reference.</small>}
        {missing.map((n) => (
          <small key={n} style={{overflowWrap:"anywhere"}}>{n}</small>
        ))}
        </div>
        <Budget draft={d} files={files} sys={sys} set={set}/>
        {lastTake&&<div className="row"><button type="button" onClick={()=>preview(false)}><Play/>Play last take</button><button type="button" onClick={()=>preview(true)}>Loop preview</button></div>}
        <button title={queueHint}
          className="primary generate"
          formNoValidate={!sys.engine || !!missing.length}
          disabled={!!busy && !!missing.length || !!sys.engine && !missing.length && (!!lostReference || !d.sound.trim())}
        >
          <AudioLines />
          {!sys.engine
            ? "Set up runtime"
            : missing.length
              ? "Download " +
                (
                  missing.reduce((a, n) => a + catalog[n].size, 0) /
                  2 ** 30
                ).toFixed(2) +
                " GB"
              : busy
                ? "Add to queue"
                : "Generate sound"}
        </button>
      </aside>
    </form>
  );
}
export const fxInitial = {
  sound: sounds.Footsteps[0],
  title: "Footsteps",
  profile: 0,
  distance: "Close mic",
  space: "Dry studio",
  motion: "Stationary",
  batch: 1,
  random: true,
  seed: 0,
  format: "flac",
  duration: 6,
  negative: "",
};
const genres = [
  "Amapiano","Arab pop","Arabic classical","Bachata","Bluegrass","Bollywood","Brazilian funk","Breakbeat","City pop","Country","Cumbia","Dancehall","Deep house","Dembow","Drill","Dub","Dubstep","EDM","Electro swing","Flamenco","Garage rock","Gospel","Grime","Hardstyle","Hyperpop","J-pop","Jersey club","Jungle","Liquid DnB","Mariachi","Melodic techno","New wave","Opera","Pop","Post-rock","Progressive house","Punk","R&B","Reggaeton","Salsa","Shoegaze","Soul","Soundtrack","Swing","Synthpop","Tango","Trance","Trip-hop","UK garage","Vaporwave",
  "Synthwave",
  "Bossa nova",
  "Funk",
  "Indie rock",
  "Afrobeats",
  "Jazz",
  "House",
  "Phonk",
  "Drum and bass",
  "Lo-fi",
  "Ambient",
  "Hip-hop",
  "Metal",
  "Neo soul",
  "Classical",
  "Reggae",
  "Folk",
  "Trap",
  "Techno",
  "Disco",
  "K-pop",
  "Latin pop",
  "Blues",
  "Orchestral",
];
export const mixInitial = {
  a: "Synthwave",
  b: "Jazz",
  balance: 35,
  type: "Instrumental",
  mood: "Nocturnal",
  instrument: "Electric piano",
  bpm: 100,
  scale: "A minor",
  notes: [0, 2, 4, -1, 6, 4, 2, 1, 0, 2, 4, 7, 6, -1, 4, 2],
};
const scales = {
  "A minor": [57, 59, 60, 62, 64, 65, 67, 69],
  "C major": [60, 62, 64, 65, 67, 69, 71, 72],
  "E minor": [52, 54, 55, 57, 59, 60, 62, 64],
  "D major": [62, 64, 66, 67, 69, 71, 73, 74],
};
const noteName = (n) =>
  "C C# D D# E F F# G G# A A# B".split(" ")[n % 12] + (Math.floor(n / 12) - 1);
const languageNames=new Intl.DisplayNames(["en"],{type:"language"})
export const languages = Object.fromEntries("ar az bg bn ca cs da de el en es fa fi fr he hi hr ht hu id is it ja ko la lt ms ne nl no pa pl pt ro ru sa sk sr sv sw ta te th tl tr uk ur vi yue zh".split(" ").map(code=>[code,languageNames.of(code)]).sort((a,b)=>a[1].localeCompare(b[1])));
const palettes={
 Genre:genres.sort(),
 Style:["Acoustic","Analog tape","Bass heavy","Bedroom","Cinematic","Dreamlike","Driving","Experimental","Festival","Glitchy","Groove-led","Industrial","Intimate","Live session","Minimal","Orchestral","Organic","Psychedelic","Retro","Spacey","Sparse","Stripped back","Symphonic","Unplugged","Vintage","Wall of sound"]
}
const mashups={
 "Neon lounge":["Synthwave","Jazz","City pop","Analog tape"],
 "Desert bass":["Arabic classical","Trap","Drum and bass","Cinematic"],
 "Sunset club":["Amapiano","Deep house","Afrobeats","Groove-led"],
 "Velvet strings":["Neo soul","Classical","R&B","Live session"],
 "Street carnival":["Brazilian funk","Phonk","Reggaeton","Bass heavy"],
 "Midnight drift":["Trip-hop","Shoegaze","Ambient","Dreamlike"],
 "Island swing":["Reggae","Bossa nova","Swing","Acoustic"],
 "Steel & strings":["Metal","Orchestral","Industrial"]
}
const options={
 type:["Instrumental","Verse / chorus song","Dance drop","Film score","Loop","Acoustic ballad","Anthem","Duet","Club edit","Rap verse with sung hook","Call and response","Slow build"],
 mood:["Nocturnal","Joyful","Bittersweet","Dreamy","Tense","Triumphant","Playful","Nostalgic","Aggressive","Romantic","Hopeful","Melancholy","Mysterious","Serene","Euphoric"],
 instrument:["Electric piano","Oud","Cello","Modular synth","Violin","Marimba","Acoustic guitar","Distorted guitar","Grand piano","Saxophone","Synth bass","Flute","Sitar","Brass","Koto"],
 voice:["Natural lead","Warm alto","Soft soprano","Deep baritone","Bright tenor","Mixed duet","Layered choir","Spoken word","Melodic rap","Breathy vocals","Soulful belting"],
 blend:["Layered fusion","Alternate sections","Genre switch at chorus","Gradual crossover","Call and response","Medley"],
 scale:Object.keys(scales)
}
const choose=(items,old)=>{const pool=items.filter(v=>v!==old);return pool[Math.floor(Math.random()*pool.length)]??old}
const makeLayer=(kind,name,weight=50)=>({kind,name,weight})
export function layersFor(d){
 if(Array.isArray(d.layers))return d.layers.filter(l=>l&&["Genre","Style"].includes(l.kind)&&typeof l.name==="string"&&Number.isFinite(l.weight)&&l.weight>=1&&l.weight<=100)
 return [makeLayer("Genre",d.a,100-d.balance),makeLayer("Genre",d.b,d.balance)].filter(l=>l.weight>0)
}
export function blendText(layers){
 const total=layers.reduce((sum,l)=>sum+l.weight,0)
 let current=0
 return layers.map(l=>{
   const start=Math.round(current*100/total);current+=l.weight
   return l.name.trim()+(layers.length===1?"":" "+(Math.round(current*100/total)-start)+"%")
 })
}
export function styleFields(d){
 return {bpm:d.bpm,key:d.scale,instrumental:d.type==="Instrumental",...(d.type==="Instrumental"?{}:{language:Object.hasOwn(languages,d.language)?d.language:"unknown"})}
}
function Dice({name,roll}){
 return <button type="button" className="dice" title={"Randomize "+name} aria-label={"Randomize "+name} onClick={roll}><Dices/></button>
}
export function Mixer({ mix: d, setMix, send, styles }) {
  const set = (o) => setMix((v) => ({ ...v, customPrompt:undefined, ...o })),
    ctx = useRef(null);
  const scale = scales[d.scale],
    notes = d.notes.map((n) => (n < 0 ? -1 : scale[n]));
  const layers=layersFor(d), descriptions=blendText(layers)
  const moodPicker=useRef(null)
  const [category,setCategory]=useState("Songs")
  const [query,setQuery]=useState("")
  const matches=moods.filter(m=>m.category===category&&[m.name,m.family,m.draft.a,m.draft.b,m.draft.instrument,languages[m.draft.language],languages[m.draft.secondLanguage]].join(" ").toLowerCase().includes(query.trim().toLowerCase()))
  const alternatives=matches.filter(m=>m.name!==d.mood)
  function openMoods(name){
    setCategory(name)
    setQuery("")
    moodPicker.current.showModal()
    moodPicker.current.querySelector(".moodList").scrollTop=0
  }
  const [priorMood,setPriorMood]=useState(null)
  function applyMood(item){
    setPriorMood(d)
    ctx.current?.close()
    ctx.current=null
    setMix(structuredClone(item.draft))
    moodPicker.current.close()
    styles.say?.("Applied "+item.name+" · "+item.draft.bpm+" BPM")
  }
  const [kind,selectKind]=useState("Genre"),[addition,typeAddition]=useState("")
  const vocal=d.type!=="Instrumental"
  const generated=[
    d.type, layers.length>1&&(d.blend||options.blend[0]),...descriptions,
    vocal&&(d.voice||options.voice[0]),
    vocal&&languages[d.language]&&("sing in "+languages[d.language]+(languages[d.secondLanguage]&&d.secondLanguage!==d.language?" and "+languages[d.secondLanguage]:"")),
    d.mood,d.instrument,d.bpm+" BPM",d.scale,
    notes.some(n=>n>=0)&&"eighth-note motif "+notes.map(n=>n<0?"rest":noteName(n)).join(" "),
    d.extra?.trim()
  ].filter(Boolean).join(", ")
  const prompt=d.customPrompt??generated
  function update(j,changes){set({layers:layers.map((l,i)=>i===j?{...l,...changes}:l)})}
  function append(name){
    if(!name.trim())return
    if(layers.some(l=>l.name.toLowerCase()===name.trim().toLowerCase()))return styles.say("Already in the blend")
    set({layers:[...layers,makeLayer(kind,name.trim())]});typeAddition("")
  }
  function randomLayers(){
    const used=new Set()
    return Array.from({length:Math.max(2,layers.length)},(_,i)=>{
      const k=layers[i]?.kind||(i===0?"Genre":"Style")
      const name=choose(palettes[k].filter(n=>!used.has(n)),layers[i]?.name)||choose(palettes[k])
      used.add(name)
      return makeLayer(k,name,choose([20,30,40,50,60,70,80]))
    })
  }
  const randomNotes=()=>d.notes.map(()=>Math.floor(Math.random()*9)-1)
  function randomAll(){
    const codes=Object.keys(languages),language=choose(codes,d.language)
    set({...Object.fromEntries(Object.entries(options).map(([k,items])=>[k,choose(items,d[k])])),
      layers:randomLayers(),notes:randomNotes(),bpm:choose(tempos,d.bpm),language,
      secondLanguage:d.secondLanguage?choose(codes,language):""})
  }
  const tempos=[60,72,80,90,96,100,110,118,120,124,128,136,140,150,160,174]
  function option(key,label){
    const list=key==="mood"?[...new Set([...options.mood,...moods.map(m=>m.name)])]:options[key],value=d[key]||list[0]
    return <div className="rollField"><Pick label={label} items={list} value={value} onChange={v=>set({[key]:v})}/><Dice name={label} roll={()=>set({[key]:choose(list,value)})}/></div>
  }
  function languageField(key,title){
    const other=key==="language"?d.secondLanguage:d.language
    const codes=Object.keys(languages).filter(code=>code!==other)
    function change(code){set({[key]:code,...(!vocal&&code?{type:"Verse / chorus song"}:{}),...(key==="language"&&!code?{secondLanguage:""}:{})})}
    return <div className="rollField"><label className="field">{title}<select value={vocal?d[key]||"":""} onChange={e=>change(e.target.value)}><option value="">{key==="language"?"Auto":"None"}</option>{codes.map(code=><option key={code} value={code}>{languages[code]}</option>)}</select></label><Dice name={title} roll={()=>change(choose(codes,d[key]))}/></div>
  }
  useEffect(
    () => () => {
      ctx.current?.close();
    },
    [],
  );
  function play() {
    ctx.current?.close();
    const c = (ctx.current = new AudioContext()),
      dt = 30 / d.bpm;
    notes.forEach((n, k) => {
      if (n < 0) return;
      const osc = c.createOscillator(),
        gain = c.createGain(),
        t = c.currentTime + 0.035 + dt * k;
      osc.type = "triangle";
      osc.frequency.value = 440 * 2 ** ((n - 69) / 12);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dt * 1.2);
      osc.connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + dt * 1.3);
    });
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send(prompt, notes);
      }}
    >
      <section className="styling">
        <div className="row"><h2>Style Studio</h2>
          {priorMood&&<button type="button" onClick={()=>{setMix(priorMood);setPriorMood(null)}}>Undo mood</button>}
          <button type="button" onClick={randomAll}><Dices/>Randomize all</button></div>
        <div className="moodButtons" role="group" aria-label="Mood collections">
          {Object.entries({Songs:MusicNotes,Music:Piano,OST:Clapperboard,Games:AudioLines,Ambient:Waves}).map(([name,Icon])=>
            <button key={name} type="button" aria-haspopup="dialog" onClick={()=>openMoods(name)}>
              <Icon/>{name} moods <small>30</small>
            </button>)}
        </div>
        <dialog className="moodPicker" ref={moodPicker} aria-labelledby="moodTitle">
          <div className="row"><h3 id="moodTitle">{category} moods · {matches.length} / 30</h3>
            <button type="button" aria-label="Close moods" onClick={()=>moodPicker.current.close()}><X/></button>
          </div>
          <small>{{Songs:"Vocal songs and duets",Music:"Instrumental tracks",OST:"Film and TV scores",Games:"Game loops",Ambient:"Ambient soundscapes"}[category]} · Choose a mood to fill the entire draft. Undo mood restores your previous settings.</small>
          <div className="row">
            <input type="search" aria-label="Find a mood" placeholder="Mood, genre, instrument or language" value={query}
              onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")e.preventDefault()}}/>
            <button type="button" disabled={!matches.length} onClick={()=>applyMood(choose(alternatives.length?alternatives:matches))}><Dices/>Surprise me</button>
          </div>
          <div className="moodList">
            {!matches.length&&<button type="button" onClick={()=>setQuery("")}>Clear search</button>}
            {(category==="Songs"?["2026","Decade"]:["All"]).map(era=>{
              const items=matches.filter(m=>era==="All"||m.era===era)
              return items.length>0&&<React.Fragment key={era}>
              {era!=="All"&&<h4>{era==="2026"?"2026 spotlight":"More song moods"}</h4>}
              <div className="moodGrid">
                {items.map(item=>{
                  const v=item.draft
                  return <button type="button" key={item.name} onClick={()=>applyMood(item)} title={v.extra}>
                    <strong>{item.name}</strong>
                    <span>{v.a} · {v.bpm} BPM</span>
                    <small>{v.language?[languages[v.language],languages[v.secondLanguage]].filter(Boolean).join(" + "):v.instrument+" · "+v.scale}</small>
                  </button>
                })}
              </div>
            </React.Fragment>})}
          </div>
        </dialog>
        <Styles {...styles} d={d} prompt={prompt} load={setMix}/>
        <article>
          <div className="row"><h3>Genre & style mix</h3>
            <select className="preset" value="" aria-label="Mashup presets" onChange={e=>{
              const names=mashups[e.target.value]
              set({layers:names.map((name,i)=>makeLayer(i===names.length-1?"Style":"Genre",name,i?30:60))})
            }}><option value="" disabled>Mashup presets</option>{Object.keys(mashups).map(n=><option key={n}>{n}</option>)}</select>
            <button type="button" onClick={()=>set({layers:randomLayers()})}><Shuffle/>Random mix</button>
            <button type="button" onClick={()=>set({layers:[]})}>Clear mix</button>
          </div>
          <div className="addLayer">
            {["Genre","Style"].map(v=><button type="button" key={v} className={kind===v?"active":""} onClick={()=>{selectKind(v);typeAddition("")}}>{v}</button>)}
            <input list={"choices"+kind} aria-label={"New "+kind} placeholder={"Choose or type a "+kind.toLowerCase()} value={addition} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();append(addition)}}} onChange={e=>typeAddition(e.target.value)}/>
            <Dice name="suggestion" roll={()=>typeAddition(choose(palettes[kind],addition))}/>
            <button type="button" disabled={!addition.trim()} onClick={()=>append(addition)}><Plus/>Add {kind.toLowerCase()}</button>
          </div>
          {Object.entries(palettes).map(([key,list])=><datalist key={key} id={"choices"+key}>{list.map(name=><option key={name} value={name}/>)}</datalist>)}
          <div className="chips">{(kind==="Genre"?["Jazz","Afrobeats","Phonk","House","Orchestral","R&B"]:["Cinematic","Minimal","Live session","Retro","Bass heavy","Dreamlike"]).map(n=><button type="button" key={n} onClick={()=>append(n)}><Plus/>{n}</button>)}</div>
          {layers.map((l,j)=><div className="mixLayer" key={j}>
            <small>{l.kind}</small>
            <input list={"choices"+l.kind} required aria-label={l.kind+" "+(j+1)} value={l.name} onChange={e=>update(j,{name:e.target.value})}/>
            <Dice name={l.kind+" "+(j+1)} roll={()=>update(j,{name:choose(palettes[l.kind].filter(n=>!layers.some(a=>a.name===n)),l.name)})}/>
            <input type="range" min="1" max="100" disabled={layers.length===1} aria-label={"Influence of "+l.name} value={l.weight} onChange={e=>update(j,{weight:+e.target.value})}/>
            <small>{layers.length===1?"100%":descriptions[j].split(" ").at(-1)}</small>
            <Dice name={"influence of "+l.name} roll={()=>update(j,{weight:choose([10,25,40,55,70,85,100],l.weight)})}/>
            <button type="button" title={"Remove "+l.name} onClick={()=>set({layers:layers.filter((_,i)=>i!==j)})}><X/></button>
          </div>)}
          {layers.length>1&&option("blend","Mix approach")}
          <small>Use a single layer or combine several. Influence is a prompt suggestion.</small>
        </article>
        <article>
          <div className="row">
            <h3>Melody</h3>
            <button
              type="button"
              onClick={() =>
                set({
                  notes: randomNotes(),
                })
              }
            >
              <Shuffle />
              Randomize in scale
            </button>
            <button type="button" onClick={()=>{const notes=[...d.notes];for(let i=notes.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[notes[i],notes[j]]=[notes[j],notes[i]]}set({notes})}}>Shuffle</button>
            <button type="button" onClick={()=>set({notes:d.notes.map(()=>-1)})}>Clear grid
            </button>
            <button type="button" onClick={play}>
              <Play />
              Audition
            </button>
          </div>
          <div className="roll">
            {[7, 6, 5, 4, 3, 2, 1, 0].map((n) => (
              <React.Fragment key={n}>
                <small>{noteName(scale[n])}</small>
                {d.notes.map((v, j) => (
                  <button
                    type="button"
                    key={j}
                    className={(n%7===0?"tonic ":"")+(j%4===0?"downbeat":"")} aria-label={noteName(scale[n]) + " step " + (j + 1)}
                    aria-pressed={v === n}
                    onClick={() =>
                      set({
                        notes: d.notes.map((m, k) =>
                          k !== j ? m : v === n ? -1 : n,
                        ),
                      })
                    }
                  />
                ))}
              </React.Fragment>
            ))}
          </div>
          <small>
            Each step is an eighth note. Click a lit note to add a rest.
            Audition plays the melody with a simple synth.
          </small>
        </article>
      </section>
      <aside>
        <h3>Arrangement</h3>
        <div className="rollField"><Num label="BPM" min={40} max={240} value={d.bpm} set={bpm=>set({bpm})}/><Dice name="BPM" roll={()=>set({bpm:choose(tempos,d.bpm)})}/></div>
        {option("scale","Scale")}{option("type","Song type")}{option("mood","Mood")}
        <div className="rollField"><label className="field">Lead instrument<input required list="leads" value={d.instrument} onChange={e=>set({instrument:e.target.value})}/></label><Dice name="lead instrument" roll={()=>set({instrument:choose(options.instrument,d.instrument)})}/></div>
        <datalist id="leads">{options.instrument.map(n=><option key={n}>{n}</option>)}</datalist>
        {languageField("language","Singing language")}
        {vocal&&d.language&&languageField("secondLanguage","Second language")}
        {vocal&&option("voice","Vocal style")}
        <small>{vocal?"Use matching lyrics in Music. Language support varies by model.":"Choose a language to switch to a vocal song."}</small>
        <label className="field">Extra instructions<input value={d.extra||""} onChange={e=>set({extra:e.target.value})} placeholder="Add a detail to keep through edits"/></label>
        <textarea aria-label="Compiled style" rows={6} value={prompt} onChange={e=>set({customPrompt:e.target.value})}/>
        {d.customPrompt!=null&&<small>Changing a control rebuilds this text. Put details to keep in Extra instructions.</small>}
        <button className="primary">Send to Music</button>
        <button
          type="button"
          disabled={!d.bpm || notes.every((n) => n < 0)}
          onClick={() => send(prompt, notes, true)}
        >
          Use as audio reference
        </button>
      </aside>
    </form>
  );
}
export function Lyrics({ run, apply, say }) {
  const [models, list] = useState([]),
    [llm, pick] = useState(""),
    [idea, set] = useState(""),
    [draft, write] = useState(""),
    [busy, work] = useState(false);
  async function request() {
    work(true);
    try {
      if (!llm) {
        const items = await run("llms");
        list(items);
        pick(items[0] || "");
        if (!items.length) say("No local Ollama text models found.");
      } else write(await run("lyrics", { llm, idea }));
    } catch (e) {
      say(String(e));
    } finally {
      work(false);
    }
  }
  return (
    <details>
      <summary>Lyrics assistant · local Ollama</summary>
      <small>
        Start Ollama with an installed local text model. Preview the draft
        before replacing your lyrics.
      </small>
      {llm && (
        <>
          <Pick
            items={models}
            value={llm}
            onChange={pick}
            label="Local model"
          />
          <input
            value={idea}
            onChange={(e) => set(e.target.value)}
            placeholder="Theme, language, story…"
          />
        </>
      )}
      <button
        type="button"
        onClick={request}
        disabled={busy || (!!llm && !idea.trim())}
      >
        {busy ? "Working…" : llm ? "Draft lyrics" : "Find local models"}
      </button>
      {draft && (
        <>
          <textarea value={draft} onChange={(e) => write(e.target.value)} />
          <button type="button" onClick={() => apply(draft)}>
            Use these lyrics
          </button>
        </>
      )}
    </details>
  );
}
export function Waveform({ peaks, pos, len, seek }) {
  return (
    <div className="waveSeek">
      <svg viewBox="0 0 500 44" preserveAspectRatio="none">
        {peaks.map((h, j) => (
          <rect
            key={j}
            x={4 * j}
            width="2.7"
            rx="1"
            height={h}
            y={22 - h / 2}
            fill={j / 125 < pos / len ? "var(--a)" : "#73767f"}
          />
        ))}
      </svg>
      <input
        type="range"
        aria-label="Seek"
        min={0}
        max={len || 1}
        step=".01"
        value={pos}
        onChange={(e) => seek(+e.target.value)}
      />
    </div>
  );
}
export async function getPeaks(bytes) {
  const ctx = new AudioContext({ sampleRate: 12000 });
  try {
    const data = (await ctx.decodeAudioData(bytes)).getChannelData(0);
    const peaks = Array.from({ length: 125 }, (_, j) => {
      let max = 0;
      for (
        let i = Math.floor((j * data.length) / 125);
        i < ((j + 1) * data.length) / 125;
        i += 3
      )
        max = Math.max(max, Math.abs(data[i]));
      return max;
    });
    const ceiling = Math.max(0.01, ...peaks);
    let power=0;
    for(let i=0;i<data.length;i++)power+=data[i]*data[i];
    return {peaks:peaks.map((v) => Math.max(3, 40 * Math.sqrt(v / ceiling))),rms:Math.sqrt(power/Math.max(1,data.length))};
  } finally {
    ctx.close();
  }
}
export function Tools({ visualize,
  song,
  len,
  pos,
  tracks,
  play,
  task,
  busy,
  sys,
  remix,
  compare,
  setCompare,
}) {
  const [cut, set] = useState({
    start: 0,
    end: 0,
    fadeIn: 0,
    fadeOut: 0,
    normalize: false,
  });
  useEffect(
    () => set((v) => ({ ...v, start: 0, end: Math.floor(len * 100) / 100 })),
    [song, len],
  );
  const stems = sys.stemsReady && sys.files["UVR-MDX-NET-Inst_HQ_3.onnx"];
  return (
    <article>
      <div className="row">
        <h3>
          <Scissors />
          {song}
        </h3>
        <button onClick={() => remix(song)}>Remix</button><button onClick={()=>visualize(song)}>Visualizer</button>
        <button onClick={() => setCompare(song)}>Set A</button>
        {compare && tracks.includes(compare) && (
          <button
            title={compare}
            onClick={() => {
              setCompare(song);
              play(compare, true, pos);
            }}
          >
            Swap A / B
          </button>
        )}
      </div>
      <details>
        <summary>Trim, fade & separate</summary>
        <form
          className="cut"
          onSubmit={(e) => {
            e.preventDefault();
            task("edit", { ...cut, name: song });
          }}
        >
          {Object.entries({
            start: "Start",
            end: "End",
            fadeIn: "Fade in",
            fadeOut: "Fade out",
          }).map(([k, v]) => (
            <Num
              key={k}
              label={v + " (s)"}
              value={cut[k]}
              max={Math.ceil(len)}
              step={0.01}
              set={(n) => set({ ...cut, [k]: n })}
            />
          ))}
          <label>
            <input
              type="checkbox"
              checked={cut.normalize}
              onChange={(e) => set({ ...cut, normalize: e.target.checked })}
            />{" "}
            Normalize
          </label>
          <button disabled={!!busy || cut.end <= cut.start}>
            Save edited copy
          </button>
        </form>
        <div className="row">
          <button
            disabled={!!busy}
            onClick={() =>
              task(stems ? "stems" : "setup_stems", { name: song })
            }
          >
            {stems ? "Separate vocals & instruments" : "Install stem separator"}
          </button>
          <small>
            UVR Inst HQ 3 · CPU ·{" "}
            {stems ? "Two FLAC copies" : "67 MB + ONNX Runtime"}
          </small>
        </div>
      </details>
    </article>
  );
}

