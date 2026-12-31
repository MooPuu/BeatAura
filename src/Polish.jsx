import React,{useState,useEffect,useRef} from "react";
import {ArrowRight, LockSimple, RotateCcw, MagnifyingGlass} from "./icons";
import catalog from "./catalog.json";

export function useSnapshots(value,restore){
 const stack=useRef([value]), cursor=useRef(0), last=useRef(0);
 const [,refresh]=useState(0);
 useEffect(()=>{
   if(value===stack.current[cursor.current])return;
   const time=Date.now(), a=stack.current;
   a.splice(cursor.current+1);
   if(cursor.current && time-last.current<450)a[cursor.current]=value;
   else{a.push(value);if(a.length>60)a.shift();cursor.current=a.length-1}
   last.current=time;refresh(n=>n+1)
 },[value]);
 function jump(i){last.current=0;cursor.current+=i;restore(stack.current[cursor.current])}
 return <span className="row"><button type="button" title="Undo settings" disabled={!cursor.current} onClick={()=>jump(-1)}><ArrowRight style={{transform:"rotate(180deg)"}}/></button><button type="button" title="Redo settings" disabled={cursor.current===stack.current.length-1} onClick={()=>jump(1)}><ArrowRight/></button></span>
}

export function estimate(files, duration=30,tiled=true){
 const weights=files.reduce((a,n)=>a+(catalog[n]?.size||0),0)/2**30;
 return Math.ceil(weights+1.5+Math.min(900,duration)*(tiled?.004:.018))
}
export function Budget({draft:d,files,sys,set}){
 const gb=estimate(files,d.duration,d.tiled),tight=sys.vram && gb*1024>sys.vram;
 return <small className={tight?"tight":""} title="Rough planning estimate based on total weights and length. Actual use depends on offloading, precision and the decoder.">~{gb} GB VRAM estimate {tight?<>· Tight fit {!d.tiled && <button type="button" onClick={()=>set({tiled:true})}>Enable tiled decode</button>}</>:null}</small>
}
export function SeedLock({d,set}){
 return <button type="button" className={d.keepSeed?"active":""} aria-pressed={!!d.keepSeed} title="Reuse the same seed across takes or increment it for each take" onClick={()=>set({keepSeed:!d.keepSeed})}><LockSimple/>{d.keepSeed?"Keep seed":"Increment seed"}</button>
}
export function Styles({items,store,d,prompt,load,say}){
 const [key,select]=useState(""), [name,type]=useState("");
 const item=items.find(a=>a.key===key);
 function save(mode){
   const id=mode==="copy"||!item?crypto.randomUUID():key;
   const title=mode==="copy"?item.name+" copy":name.trim()||"Style "+(items.length+1);
   const next=mode==="rename"||mode==="copy"?{...item,key:id,name:title}:{name:title,key:id,d,prompt};
   store([...items.filter(a=>a.key!==id),next]);type(title);select(id);say("Saved "+title)
 }
 return <article><div className="row savedStyles"><h3>Saved Styles</h3>
 <select value={key} aria-label="Saved Styles" onChange={e=>{const i=items.find(a=>a.key===e.target.value);select(e.target.value);type(i?.name||"");if(i)load(i.d)}}><option value="">New style</option>{items.map(i=><option key={i.key} value={i.key}>{i.name}</option>)}</select>
 <input placeholder="Style name" maxLength={60} value={name} onChange={e=>type(e.target.value)}/>
 <button type="button" onClick={()=>save("save")}>{item?"Update":"Save style"}</button>
 {item&&<><button type="button" onClick={()=>load(item.d)}>Load</button><button type="button" onClick={()=>save("rename")}>Rename</button><button type="button" onClick={()=>save("copy")}>Duplicate</button></>}</div></article>
}
export function Commands({mode,close,actions}){
 const ref=useRef(),[q,set]=useState("");
 useEffect(()=>{ref.current.showModal()},[]);
 const hits=actions.filter(([n])=>n.toLowerCase().includes(q.toLowerCase())).slice(0,50);
 const run=fn=>{close();fn()};
 return <dialog className="commands" ref={ref} onCancel={close}><div className="row"><h3>{mode==="help"?"Keyboard shortcuts":"Quick actions"}</h3><button onClick={close}>Close</button></div>
 {mode==="help"?["Space · Play or pause","← / → · Seek five seconds","M · Mute","Ctrl + Enter · Generate or queue","Ctrl + K · Search tabs, tracks and models","? or Ctrl + / · Shortcuts"].map(t=><p key={t}>{t}</p>):<>
 <input autoFocus placeholder="Search tabs, tracks and models" value={q} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&hits.length)run(hits[0][1])}}/>
 {hits.map(([n,fn],i)=><button key={i} onClick={()=>run(fn)}><MagnifyingGlass/>{n}</button>)}</>}
 </dialog>
}
