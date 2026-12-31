import React, {useEffect, useRef, useState} from "react";
import {Activity, Cpu, GraphicsCard, Memory, HardDrive, LockSimple, Trash2, X} from "./icons";

export function ResourceStats({call, bytes, vram, storage}) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let stopped = false, timer;
    async function poll() {
      if (!document.hidden) {
        const value = await call("usage_stats").catch(() => ({}));
        if (!stopped) setData(value);
      }
      if (!stopped) timer = setTimeout(poll, 1100);
    }
    poll();
    return () => {stopped = true; clearTimeout(timer)};
  }, [call]);
  const pct = n => n.toFixed(1) + "%";
  const display = (n, format) => n == null ? (data ? "Unavailable" : "…") : format(n);
  const gpuTotal = data?.adapters === 1 && vram ? vram * 1048576 : null;
  return <div className="resources">
    <div className="row">
      <h3><Activity/>Live usage</h3>
      <small>BeatAura includes the player and generation workers</small>
      <span className="grow"/>
      <span className="row"><HardDrive/> {storage ? bytes(storage.total) : "…"} on disk</span>
    </div>
    <div className="resourceGrid">
      {[
        [Cpu, "CPU", data?.appCpu, data?.cpu, 100, pct, "Share of total CPU time"],
        [Memory, "RAM", data?.appRam, data?.ram, data?.totalRam, bytes, "Combined working sets can include shared memory"],
        [GraphicsCard, "GPU", data?.appGpu, data?.gpu, 100, pct, "Busiest GPU engine across adapters"],
        [Memory, "VRAM", data?.appVram, data?.vram, gpuTotal, bytes, "Dedicated GPU memory across adapters"],
      ].map(([Icon, name, app, pc, total, format, hint]) =>
        <div className="meter-row" key={name} title={hint}>
          <div className="row"><Icon/>{name}<span className="grow"/><b>BeatAura {display(app,format)}</b></div>
          <div className="meter" style={name==="VRAM"&&total?{height:9}:undefined}><i style={{background:name==="VRAM"&&total?(pc/total>.9?"#f57373":pc/total>=.75?"#ffc062":"#57ac80"):undefined,width: pc != null ? (total ? Math.min(100,100*pc/total)+"%" : "100%") : 0}}>
            <i style={{width: pc && app != null ? Math.min(100,100*app/pc)+"%" : 0}}/>
          </i></div>
          <small>PC {display(pc,format)}{format===bytes && total ? " / "+bytes(total) : ""}</small>
        </div>
      )}
    </div>
  </div>
}

export function ModelRemoval({managed, found, bytes, blocked, remove}) {
  const dialog = useRef(null);
  const [selected, select] = useState([]);
  const [confirm, review] = useState(false);
  const local = Object.keys(managed);
  const external = Object.keys(found).filter(n => managed[n]?.path.toLowerCase() !== found[n].toLowerCase());
  const chosen = selected.filter(n => managed[n]);
  const size = chosen.reduce((sum,n) => sum + managed[n].size, 0);
  return <>
    <button className="danger" disabled={blocked} onClick={() => {
      select([]); review(false); dialog.current.showModal();
    }}><Trash2/>Delete models</button>
    <dialog className="modelDialog" ref={dialog} aria-labelledby="modelTitle" onKeyDown={e=>e.stopPropagation()}>
      <div className="row">
        <h3 id="modelTitle"><Trash2/>{confirm ? "Permanently delete selected files?" : "Delete models"}</h3>
        <span className="grow"/>
        <button className="plain" aria-label="Close model selection" onClick={()=>dialog.current.close()}><X/></button>
      </div>
      <p>{confirm ? "Models that need these files may stop working until you download them again. Your library and external models will stay intact." :
        "Choose individual files in BeatAura’s model folder. Some encoders and decoders are shared by several models."}</p>
      <div className="modelRows">
        {!local.length && <p>No model files in BeatAura’s own folder.</p>}
        {(confirm ? chosen : local).map(n=>
          <label key={n}>
            {!confirm && <input type="checkbox" checked={chosen.includes(n)} onChange={e=>select(e.target.checked ? [...chosen,n] : chosen.filter(v=>v!==n))}/>}
            <span>{n}<small>{managed[n].path}</small></span><b>{bytes(managed[n].size)}</b>
          </label>)}
        {!confirm && external.length>0 && <details>
          <summary>External models · {external.length} protected files</summary>
          {external.map(n=><div key={n}><LockSimple/><span>{n}<small>{found[n]}</small></span></div>)}
        </details>}
      </div>
      <div className="row">
        <small>{chosen.length} selected · {bytes(size)}</small>
        <span className="grow"/>
        <button onClick={()=>confirm ? review(false) : dialog.current.close()}>{confirm ? "Back" : "Cancel"}</button>
        {confirm ? <button key="delete" className="danger" disabled={blocked || !chosen.length} onClick={()=>{
          dialog.current.close(); remove(chosen);
        }}>Confirm deletion</button> :
        <button key="review" disabled={blocked || !chosen.length} onClick={()=>review(true)}>Review selection</button>}
      </div>
    </dialog>
  </>
}
