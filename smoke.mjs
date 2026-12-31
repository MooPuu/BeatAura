import {createServer} from "vite";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import assert from "node:assert/strict";
globalThis.window={};
globalThis.localStorage={getItem:()=>null};
const vite=await createServer({server:{watch:null,middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},plugins:[{
 name:"test-screens",enforce:"pre",transform(code,id){
 if(id.endsWith("/src/Video.jsx"))return code+"\nexport {draw, initial, looks, randomLook, randomSection, shuffleScopes, particleLooks, centerPresets, ringPresets, spectrumStyles}";
 if(!id.endsWith("/src/main.jsx"))return;
 return code.split("createRoot(document")[0]
 .replace("function App()","export function App({screen,pageName,inProgress})")
 .replace('[busy, work] = state("")','[busy, work] = state(inProgress?"download":"")')
 .replace('[downloading,setDownloads]=state([])','[downloading,setDownloads]=state(inProgress?x.files:[])')
 .replace('[tab, navigate] = state("Music")','[tab, navigate] = state(screen)')
 .replace('[page, setPage] = state("Overview")','[page, setPage] = state(pageName)')
 .replace('[openQ, setOpenQ] = state(false)','[openQ, setOpenQ] = state(true)')
 .replace('[tracks, list] = state([])','[tracks, list] = state(["test.wav"])')
 .replace('[song, select] = state("")','[song, select] = state("test.wav")')
 .replace('[manage, setManage] = state(false)','[manage, setManage] = state(true)')
 .replace('[sys, info] = state({ files: {} })','[sys, info] = state({ files: {},vram:8192,engine:"local" })')
 }}]});
try{
 const {App}=await vite.ssrLoadModule("/src/main.jsx");
 for (const screen of ["Music","Speech","Style Studio","Visualizer","SFX","Library","Settings"]){
 for(const pageName of screen==="Settings"?["Overview","Models & runtime","Engine & checks","Folders","Storage","Preferences","Model guide","User manual"]:[""]){
 const html=renderToStaticMarkup(React.createElement(App,{screen,pageName}));
 assert(html.includes("BeatAura"));
 const main=html.split("<main>")[1].split("</main>")[0]
 assert(main.includes((pageName||screen).replace("&","&amp;")),screen+pageName)
 if(screen==="Visualizer")assert(main.includes("Embers")&&main.includes("Wind"))
 if(screen==="SFX")assert(main.indexOf("Sound engine")<main.indexOf("Sound source"))
 if(screen==="Music"||screen==="SFX"||pageName==="Models & runtime"){
   assert(main.includes("Download ·"), "Download button");
   const busy=renderToStaticMarkup(React.createElement(App,{screen,pageName,inProgress:true}))
   assert(busy.includes("Cancel download"),"Cancel control")
 }
 console.log(screen,pageName,main.length)
 }}
 const {transcriptFile}=await vite.ssrLoadModule("/src/Speech.jsx")
 const speech={text:"Hello",segments:[],words:[[1.25,2.3,"Hello"]]}
 assert.equal(transcriptFile(speech,"txt"),"Hello")
 assert.match(transcriptFile(speech,"srt"),/00:00:01,250 --> 00:00:02,300/)
 assert.match(transcriptFile(speech,"vtt"),/WEBVTT/)
 assert.deepEqual(JSON.parse(transcriptFile(speech,"json")),speech)
 const studio=await vite.ssrLoadModule("/src/Studio.jsx")
 const {mixInitial,layersFor,blendText,styleFields,Mixer}=studio
 assert.deepEqual(blendText(layersFor(mixInitial)),["Synthwave 65%","Jazz 35%"])
 const layers=[{name:"Samba",kind:"Genre",weight:50},{name:"Warm",kind:"Style",weight:25},{name:"Live",kind:"Style",weight:25}]
 const draft=JSON.parse(JSON.stringify({...mixInitial,layers,language:"es",secondLanguage:"fr",type:"Duet"}))
 assert.deepEqual(blendText(layersFor(draft)),["Samba 50%","Warm 25%","Live 25%"])
 assert.deepEqual(blendText(layers.slice(0,1)),["Samba"])
 assert.equal(styleFields(draft).language,"es")
 assert.equal(styleFields(draft).instrumental,false)
 const rendered=renderToStaticMarkup(React.createElement(Mixer,{mix:draft,styles:{items:[]}}))
 assert(rendered.includes("sing in Spanish and French"))
 console.log("Legacy, solo and mixed styles OK",Object.keys(studio.languages).length,"languages")
 const {moods}=await import("./src/Moods.js")
 assert.equal(moods.length,150)
 for(const category of ["Songs","Music","OST","Games","Ambient"]){
   const bank=moods.filter(m=>m.category===category)
   assert.equal(bank.length,30)
   for(const item of bank)assert.equal(styleFields(item.draft).instrumental,category!=="Songs")
 }
 assert.equal(new Set(moods.map(m=>m.name)).size,150)
 assert.equal(new Set(moods.map(m=>m.draft.notes.join())).size,150)
 for(const {name,draft:v} of moods){
   assert.equal(v.mood,name)
   assert.equal(v.notes.length,16)
   assert(v.notes.every(n=>Number.isInteger(n)&&n>=-1&&n<=7))
   assert.equal(v.layers.reduce((n,l)=>n+l.weight,0),100)
   assert.equal(v.type==="Instrumental",!v.language)
   const html=renderToStaticMarkup(React.createElement(Mixer,{mix:v,styles:{items:[]}}))
   const prompt=html.split("Compiled style")[1].split("</textarea>")[0]
   for(const value of [name,v.instrument,v.extra,v.scale,v.bpm+" BPM","eighth-note motif"])assert(prompt.includes(value),value)
   if(v.language)assert(prompt.includes(studio.languages[v.language]))
   if(v.secondLanguage)assert(prompt.includes(studio.languages[v.secondLanguage]))
 }
 console.log("150 mood arrangements, prompts and distinct grids OK")
 const {draw,initial,looks,randomLook,randomSection,shuffleScopes,particleLooks,centerPresets,ringPresets,spectrumStyles}=await vite.ssrLoadModule("/src/Video.jsx")
 const {frames,finishes,shapes}=await import("./src/Shapes.js")
 const {particles,songCamera,syncDrift,openMotion}=await import("./src/Motion.js")
 let depth=0, count=0
 const ctx=new Proxy({save(){depth++},restore(){assert(depth-->0)},createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return {addColorStop(){}}}},{get:(obj,k)=>obj[k]??((...args)=>args.forEach(a=>{if(typeof a==="number")assert(Number.isFinite(a),String(k))}))})
 const canvas={getContext:()=>ctx,width:1280,height:720}
 for(const shape of frames)for(const finish of finishes)for(const ringShape of shapes){
   const conf={...initial,shape,finish,ringShape,ringGlow:true,style:["Orbit","Dots","Radar","Ribbon","Petals"][count%5],weather:particles[1+count%(particles.length-1)],aim:true,orbit:true,density:12}
   draw(canvas,conf,{},count/30,null)
   assert.equal(depth,0)
   count++
 }
 assert.equal(Object.keys(looks).length,101)
 for(const look of Object.values(looks)){
   const cfg={...initial,...look}
   assert(frames.includes(cfg.shape)&&finishes.includes(cfg.finish)&&particles.includes(cfg.weather))
   draw(canvas,cfg,{},1,null)
   assert.equal(depth,0)
 }
 const protectedKeys=["title","artist","logo","mark","eq","eqOn","smooth","background","fps","ratio","format","resolution","bgSpeed","mask","thumbnail"]
 const seen=new Set()
 for(const scope of shuffleScopes){
   const patch=randomSection(scope,initial)
   assert(Object.keys(patch).length)
   for(const key of Object.keys(patch)){
     assert(!protectedKeys.includes(key)&&Object.hasOwn(initial,key),key)
     if(scope!=="Backdrop")assert(!seen.has(key),key)
     seen.add(key)
   }
   assert.deepEqual({...initial,...patch,...Object.fromEntries(Object.keys(patch).map(k=>[k,initial[k]]))},initial)
 }
 console.log("Scoped randomizer and undo passed")
 for(const [items,key,choices] of [[particleLooks,"weather",particles.slice(1)],[centerPresets,"finish",finishes],[ringPresets,"style",["Skylook","Starflight",...spectrumStyles]]]){
   for(const option of choices)assert(Object.values(items).some(item=>item[key]===option),option)
 }
 const pulse=t=>Array(80).fill(t>.45&&t<.54?.8:0)
 const pose=t=>songCamera(pulse,initial.eq,t)
 assert.deepEqual(pose(.4),[0,0,0,0])
 const moving=pose(.55)
 assert(moving.every(x=>Math.abs(x)>.0001))
 assert(pose(2).every((x,i)=>Math.abs(x-pose(3)[i])<.00001))
 assert.deepEqual(pose(.55),moving)
 for(const overlay of spectrumStyles)draw(canvas,{...initial,...looks["Flight deck"],cameraOverlay:overlay},{},.55,pulse)
 for(let i=0;i<60;i++){
   const roll=randomLook()
   for(const k of ["logo","background","title","artist","mark","eq","fps","ratio","format","resolution"])assert(!(k in roll),k)
   draw(canvas,{...initial,...roll},{},i/30,pulse)
   assert.equal(depth,0)
 }
 console.log("Camera sync, overlays, preset coverage and 60 random designs OK")
 console.log("Frame combinations",count,"looks",Object.keys(looks).length)
 assert(Math.abs(syncDrift(9.99,10.01,10)-.02)<1e-6)
 let clock=0,seeks=0
 const video={duration:10,readyState:4,paused:true,playbackRate:1,
  pause(){this.paused=true},async play(){this.paused=false},
  set src(v){queueMicrotask(()=>this.onloadeddata())},get currentTime(){return clock},
  set currentTime(v){clock=v;seeks++;queueMicrotask(()=>this.onseeked?.())},
  removeAttribute(){},load(){}}
 globalThis.document={createElement:()=>video}
 const media=await openMotion(new File([],"sample.mp4"))
 for(let i=0;i<1200;i++){
   clock=(i/60)%10
   assert.equal(media.preview(i/60,1),video)
 }
 assert.equal(seeks,0)
 media.preview(3,1);assert.equal(seeks,1)
 await media.at(14.5);assert.equal(clock,4.5);assert(video.paused)
 media.close()
 console.log("Mock playback, jump and offline seek OK")
}finally{await vite.close()}
