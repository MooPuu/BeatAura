import {collections,buildLooks,scenes,drawScene} from "./Looks";
import {shapes,frames,finishes,radius,outline,finish} from "./Shapes";
import {cameraDefaults,renderSky,renderFlight,particles,particleDefaults,particlePresets,weather,openMotion,serialize} from "./Motion";
import {Dices,Waves,Music2,FileText,SlidersHorizontal,Layers,Clapperboard,AudioLines,Compass,HardDrive} from "./icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Upload,
  Download,
  Bookmark,
  RotateCcw,
} from "./icons";
import FFT from "fft.js";
import {
  Output,
  StreamTarget,
  Mp4OutputFormat,
  WebMOutputFormat,
  AudioBufferSource,
  CanvasSource,
  canEncodeAudio,
  canEncodeVideo,
} from "mediabunny";

const sizes = {
  "YouTube HD": [1280,720],
  "YouTube Full HD": [1920,1080],
  "YouTube 1440p": [2560,1440],
  "YouTube 4K": [3840,2160],
  "YouTube Shorts": [1080,1920],
  "TikTok": [1080,1920],
  "Reels / Stories": [1080,1920],
  "Vertical HD": [720,1280],
  "Vertical 4K": [2160,3840],
  "Square 2160": [2160,2160],
  "Square HD": [720,720],
  "Square post": [1080,1080],
  "Square 2K": [2048,2048],
  "Portrait 4:5": [1080,1350],
  "Portrait 3:4": [1080,1440],
  "Classic 4:3": [1440,1080],
  "Landscape 3:2": [1620,1080],
  "Cinema 2.39:1": [1920,804],
  "Ultrawide": [2560,1080],
  "Small preview": [854,480],
};
const originals = {
  Starflight:{base:"#040d2c",halo:"#040d2c",color:"#abccff",ink:"#f0f5ff",style:"Starflight",shape:"None",showCenter:false,spin:0,fx:0,drift:false,particles:false},
  Skylook:{style:"Skylook",base:"#030922",halo:"#112553",ink:"#f3f6ff",color:"#749fff",showCenter:false,particles:false,drift:false,fx:0,spin:0,shape:"None"},
  "Flight deck":{base:"#060b22",halo:"#162659",color:"#98f4ff",ink:"#ecfaff",style:"Starflight",cameraOverlay:"Dots",shape:"Hexagon",finish:"Glow",spin:8,centerBeat:true,particles:false,fx:0},
  "Lightspeed":{base:"#020820",halo:"#103558",color:"#80dcff",ink:"#ebfcff",shape:"Outline",style:"Dots",spin:6,fx:0,...particlePresets.Hyperdrive},
  "Aurora spiral":{base:"#070520",halo:"#332550",color:"#70ebeb",ink:"#e7fcff",style:"Ribbon",shape:"Hexagon",finish:"Wireframe",spin:-9,fx:0,...particlePresets["Galaxy spin"]},
  "City rain":{base:"#0c1521",halo:"#413454",color:"#e29bc4",ink:"#fff5ec",style:"Twin",shape:"Vinyl",spin:12,fx:0,...particlePresets["Sideways storm"]},
  "Sand dunes":{base:"#201009",halo:"#753319",color:"#efba75",ink:"#ffead8",style:"Bars",shape:"Diamond",finish:"Brass",spin:0,fx:0,...particlePresets.Sandstorm},
  "Street lights":{base:"#170c20",halo:"#88354b",color:"#ff9285",ink:"#fff1eb",style:"Blocks",shape:"Square",spin:0,fx:0,...particlePresets["Club confetti"]},
  "Midnight ice":{base:"#041126",halo:"#3459a0",color:"#81ebff",ink:"#e1ffff",shape:"Outline",style:"Radar",spin:-7,...particleDefaults,...particlePresets["Soft snowfall"]},
  "Pink sky":{base:"#32142b",halo:"#c35282",color:"#ffcfbb",ink:"#fff1ed",shape:"Disc",style:"Petals",spin:6,...particleDefaults,...particlePresets["Cherry breeze"]},
  "Desert gold":{base:"#230d00",halo:"#874218",color:"#ffcf77",ink:"#ffeec7",shape:"Hexagon",style:"Ribbon",spin:7,...particleDefaults,...particlePresets["Golden vortex"]},
  "Deep sea":{base:"#021c26",halo:"#007e88",color:"#89f8e2",ink:"#dafffa",shape:"Vinyl",style:"Waves",spin:-8,...particleDefaults,...particlePresets.Underwater},
  Aurora: {color:"#afffe5",base:"#001d31",halo:"#108766",style:"Waves",shape:"Outline",font:"Wide",ink:"#e0ffff",spin:8,fx:1},
  "Neon bloom": {color:"#ff5da9",base:"#190425",halo:"#5b28d4",style:"Petals",shape:"Disc",font:"Heavy",ink:"#fff4eb",spin:16,fx:0},
  "Green room": {color:"#bdff59",base:"#09110b",halo:"#25352a",style:"Blocks",shape:"Square",font:"Mono",ink:"#f2ffde",spin:0,fx:0},
  "Blue hour": {color:"#89b9ff",base:"#040828",halo:"#1648ad",style:"Radar",shape:"Vinyl",font:"Classic",ink:"#fffafa",spin:-14,fx:1},
  "Solar flare": {
    color: "#ff9e44",
    base: "#270905",
    halo: "#fe4709",
    style: "Orbit",
    shape: "Disc",
    font: "Heavy",
    ink: "#fff5d3",
    spin: 15,
    fx: 1,
  },
  "Polar night": {
    color: "#97fcea",
    base: "#051624",
    halo: "#117c96",
    style: "Ribbon",
    shape: "Hexagon",
    font: "Wide",
    ink: "#ffffff",
    spin: -9,
    fx: 1,
  },
  "After hours": {
    color: "#ff7fe5",
    base: "#160932",
    halo: "#7032c1",
    style: "Bars",
    shape: "Vinyl",
    font: "Italic",
    ink: "#fffafe",
    spin: 30,
    fx: 1,
  },
  "Paper cut": {
    color: "#151515",
    base: "#cec7b9",
    halo: "#fff8dc",
    style: "Dots",
    shape: "Square",
    font: "Classic",
    ink: "#ffae4e",
    spin: 0,
    fx: 0,
  },
  Mono: {
    color: "#eff4ff",
    base: "#050608",
    halo: "#292b31",
    style: "Twin",
    shape: "Outline",
    font: "Mono",
    ink: "#fafafa",
    spin: 6,
    fx: 0,
  },
};
const looks={...originals,...buildLooks(particlePresets)}
const lookGroups={Originals:Object.keys(originals),...Object.fromEntries(Object.entries(collections).map(([k,v])=>[k,v.map(row=>row[0])]))}
const isCamera=style=>style==="Skylook"||style==="Starflight"
const spectrumStyles=["Orbit","Dots","Ribbon","Bars","Twin","Waves","Petals","Blocks","Radar","Off"]
const visualPresets = {
  "Skylook":{style:"Skylook",particles:false},
  "Starflight":{style:"Starflight",particles:false},
  "Orbital flight":{style:"Starflight",cameraOverlay:"Orbit",cameraPalette:"Ice",cameraRoll:1.3,ringGlow:true,particles:false},
  "Solar rush":{style:"Starflight",cameraOverlay:"Twin",cameraPalette:"Solar",cameraZoom:1.8,cameraPan:.5,cameraTrail:1.5,color:"#ffbb85",particles:false},
  "Quiet drift":{style:"Starflight",cameraPalette:"Aurora",cameraSpeed:.45,cameraRoll:.2,cameraTrail:.35,particles:false},
  "Bass prism":{style:"Orbit",ringShape:"Diamond",ringGlow:true,glowSync:true,glowBand:"Bass",glowStrength:30},
  "Treble bloom":{style:"Ribbon",ringShape:"Flower",ringGlow:true,glowSync:true,glowBand:"Treble",glowStrength:36},
  "Glass octagon":{style:"Dots",ringShape:"Octagon",ringGlow:true,glowSync:true,glowBand:"Full spectrum",glowStrength:22},
  "Reverse radar":{style:"Radar",spin:-24,sensitivity:1.5,reach:1.5},
  "Quiet dots":{style:"Dots",pulse:.3,spin:4,thickness:.7},
  "Wide ribbon":{style:"Ribbon",reach:1.55,spin:10,thickness:1.7},
  "Ocean swell": {style:"Waves", sensitivity:1.1, pulse:0.8, spin:0, particles:true},
  "Flower power": {style:"Petals", sensitivity:1.3, pulse:1.4, spin:18, particles:true},
  "Arcade": {style:"Blocks", sensitivity:1.2, pulse:0.5, spin:0, particles:false},
  "Echo rings": {style:"Radar", sensitivity:1, pulse:1, spin:-15, particles:false},
  "Bass reactor": {
    style: "Orbit",
    sensitivity: 1.4,
    pulse: 1.8,
    spin: 24,
    particles: true,
  },
  "Soft halo": {
    style: "Ribbon",
    sensitivity: 0.65,
    pulse: 0.55,
    spin: -12,
    particles: true,
  },
  "Pixel dust": {
    style: "Dots",
    sensitivity: 1.2,
    pulse: 1,
    spin: 33,
    particles: true,
  },
  "Club meter": {
    style: "Bars",
    sensitivity: 1.5,
    pulse: 1,
    spin: 0,
    particles: false,
  },
  Mirror: {
    style: "Twin",
    sensitivity: 1,
    pulse: 0.5,
    spin: 0,
    particles: false,
  },
  "Cover only": {
    style: "Off",
    sensitivity: 0,
    pulse: 0,
    spin: 0,
    particles: false,
  },
};
const marks = {
  "Glass badge":{shape:"Hexagon",symbol:"Text",finish:"Frosted",spin:0},
  "Pulse diamond":{shape:"Diamond",symbol:"Bars",finish:"Glow",spin:0},
  "Floating disc":{shape:"Disc",symbol:"Bolt",finish:"Shadow",spin:-9},
  Record: { shape: "Vinyl", symbol: "Bars", spin: 26 },
  Badge: { shape: "Hexagon", symbol: "Bolt", spin: 0 },
  Monogram: { shape: "Disc", symbol: "Text", spin: 12 },
  Stamp: { shape: "Square", symbol: "Star", spin: 0 },
  Minimal: { shape: "Outline", symbol: "Text", spin: 0 },
  Wordmark: { shape: "None", symbol: "Text", spin: 0 },
};
const fonts = {
  Heavy: '900 1px "Arial Black", sans-serif',
  Wide: 'bold 1px "Segoe UI",sans-serif',
  Italic: "italic 900 1px Arial",
  Classic: "bold 1px Georgia",
  Mono: "bold 1px Consolas",
};
const textLooks = {
  "Lower third":{font:"Wide",align:"left",captionY:80,textSize:.85,textShadow:true},
  "Title card":{font:"Classic",align:"center",captionY:13,textSize:1.25,uppercase:true},
  "Corner label":{font:"Mono",align:"right",captionY:87,textSize:.75},
  Festival: { font: "Heavy", spacing: 1 },
  Editorial: { font: "Classic", spacing: 3 },
  Racing: { font: "Italic", spacing: 0 },
  Cinema: { font: "Wide", spacing: 7 },
  Terminal: { font: "Mono", spacing: 2 },
};
const initial = {
  ...looks["Solar flare"],
  scene:"None",...cameraDefaults,showCenter:true,ringShape:"Circle",glowSync:true,glowBand:"Bass",glowStrength:20,ringMirror:false,
  frameColor:"#0b0b10",rimWidth:3,centerAlpha:100,centerBeat:false,logoScale:1,
  saturation:100,hue:0,mirrorBg:false,bgSpeed:1,flash:0,
  ...particleDefaults, align:"center",uppercase:false,textShadow:false,vignette:0,ringOpacity:100,ringGlow:false,logoAngle:0,eqOn:true,
  mark: "BA",grain:false,drift:true,breathe:false,blur:0,finish:"Glow",smooth:0,thumbnail:false,
  title: "",
  artist: "",
  symbol: "Text",
  size: 1,
  spacing: 2,
  mask: true,
  rotate: false,
  pulse: 1,
  sensitivity: 1,
  dim: 30,
  particles: true,
  ratio: "16:9",
  resolution: 720,
  fps: 30,
  eq: [0, 0, 0, 0, 0],
  logo: "",
  background: "",
  format: "MP4",
  offset: 0,
  thickness: 1,
  reach: 1,
  captionY: 0,
  textSize: 1,
  zoom: 1,
  panX: 0,
  panY: 0,
};
const groupPresets=(keys,items)=>{
  const defaults=Object.fromEntries(keys.split(" ").map(k=>[k,initial[k]]))
  return Object.fromEntries(Object.entries(items).map(([key,item])=>[key,{...defaults,...item}]))
}
const visualKeys="style color sensitivity spin pulse thickness reach ringOpacity ringGlow ringShape glowSync glowStrength glowBand ringMirror "+Object.keys(cameraDefaults).join(" ")
const ringPresets=groupPresets(visualKeys,visualPresets)
const particleLooks=Object.fromEntries(Object.entries(particlePresets).map(([name,v])=>[name,{...particleDefaults,...v}]))
const centerPresets=groupPresets("showCenter size offset rotate shape symbol finish logoAngle frameColor rimWidth centerAlpha centerBeat logoScale",{
 ...marks,...Object.fromEntries(finishes.map((finish,i)=>[finish+" frame",{finish,shape:frames[i%(frames.length-2)],symbol:"Text",spin:0}]))
})
const captions=groupPresets("font spacing align textSize captionY textShadow uppercase",textLooks)
const backgroundEffects=groupPresets("grain drift breathe blur dim saturation hue mirrorBg vignette flash zoom panX panY",{
 "Clean":{}, "Faded film":{grain:true,saturation:65,vignette:65,dim:20},
 "Studio pulse":{breathe:true,flash:18,zoom:1.1,vignette:40},
 "Night vision":{saturation:145,hue:88,grain:true,dim:35},
 "Mirror haze":{mirrorBg:true,blur:5,vignette:55},
 "Monochrome":{saturation:0,vignette:60,dim:22}
})
// Exclude user media, titles, EQ, playback and export settings from visual changes.
const designDefaults=Object.fromEntries(Object.entries(initial).filter(([key])=>![
 "title","artist","mark","logo","background","eq","eqOn","smooth","ratio","resolution","format","fps","thumbnail","bgSpeed","mask"
].includes(key)))
function fullLook(look){return {...designDefaults,...look}}
function randomLook(random=Math.random){
 const sample=list=>list[Math.floor(random()*list.length)]
 const pick=items=>sample(Object.values(items))
 const look=pick(looks),ring=pick(ringPresets),frame=pick(centerPresets)
 const result=fullLook({...look,...ring,color:look.color,...pick(captions),...pick(particleLooks),
   particles:!isCamera(ring.style)&&random()<.8,
   style:ring.style,sensitivity:ring.sensitivity||1,shape:frame.shape,finish:frame.finish,symbol:frame.symbol,
   showCenter:true,ringShape:sample(shapes),spin:sample([-14,-8,0,6,12,20]),
   ringGlow:random()<.55,centerBeat:random()<.45,vignette:sample([0,20,45])})
 return result
}
const shuffleScopes=["Colors","Style","Particles","Center","Text","Backdrop"]
function randomSection(scope,d,random=Math.random){
 if(scope==="All visuals")return randomLook(random)
 const choose=(items,keys)=>{
   const choices=Object.values(items).filter(item=>keys.some(k=>item[k]!==d[k]))
   const item=choices[Math.floor(random()*choices.length)]
   return Object.fromEntries(keys.map(k=>[k,item[k]]))
 }
 const designs=Object.values(looks).map(fullLook)
 switch(scope){
   case "Colors":return choose(designs,["color","base","halo","ink"])
   case "Style":return choose(designs.filter(v=>v.style!=="Off"),visualKeys.split(" ").filter(k=>k!=="color"))
   case "Particles":return choose(particleLooks,Object.keys(particleDefaults))
   case "Center":return choose(designs.filter(v=>v.showCenter),"showCenter size rotate shape symbol finish frameColor rimWidth centerAlpha centerBeat logoScale".split(" "))
   case "Text":return choose(captions,"font spacing align textSize captionY textShadow uppercase".split(" "))
   case "Backdrop":return choose(designs,"base halo scene fx grain drift vignette".split(" "))
   default:return {}
 }
}
const bands = [70, 250, 1000, 4000, 12000];
const tau = Math.PI * 2;
function chain(ctx, source, gains) {
  const filters = bands.map((hz, i) => {
    const f = ctx.createBiquadFilter();
    f.type = i === 0 ? "lowshelf" : i === 4 ? "highshelf" : "peaking";
    f.frequency.value = hz;
    f.Q.value = 0.85;
    f.gain.value = gains[i];
    return f;
  });
  let end = source;
  for (const filter of filters) {
    end.connect(filter);
    end = filter;
  }
  end.connect(ctx.destination);
  return filters;
}
const live = new WeakMap();
function monitor(audio, eq) {
  if (!live.has(audio)) {
    const ctx = new AudioContext();
    const filters = chain(ctx, ctx.createMediaElementSource(audio), eq);
    live.set(audio, { ctx, filters });
    audio.addEventListener("play", () => ctx.resume());
  }
  const { ctx, filters } = live.get(audio);
  if (!audio.paused) ctx.resume();
  filters.forEach((f, i) =>
    f.gain.setTargetAtTime(eq[i], ctx.currentTime, 0.015),
  );
}
async function filtered(buffer, eq) {
  const ctx = new OfflineAudioContext(
    2,
    Math.round(buffer.duration * 48000),
    48000,
  );
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  chain(ctx, source, eq);
  source.start();
  return ctx.startRendering();
}
function analyse(buffer) {
  const N = 4096,
    fft = new FFT(N),
    tmp = fft.createComplexArray(),
    win = new Float32Array(N),
    input = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((tau * i) / N);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
    buffer.getChannelData(i),
  );
  return (t, eq) => {
    const mid = Math.round(t * buffer.sampleRate);
    for (let j = 0; j < N; j++) {
      const k = mid + j - N / 2;
      input[j] =
        win[j] * ((channels[0][k] || 0) + (channels.at(-1)[k] || 0)) * 0.5;
    }
    fft.realTransform(tmp, input);
    return Array.from({ length: 80 }, (_, i) => {
      const f = 38 * 390 ** (i / 80),
        bin = (f * N) / buffer.sampleRate;
      let sum = 0;
      for (let k = Math.floor(bin); k <= Math.ceil(bin * 1.075); k++)
        sum += tmp[k * 2] ** 2 + tmp[k * 2 + 1] ** 2;
      const db =
        20 * Math.log10(0.000001 + Math.sqrt(sum) / 1024) +
        eq[f < 140 ? 0 : f < 500 ? 1 : f < 2000 ? 2 : f < 7000 ? 3 : 4];
      return Math.max(0, Math.min(1, (db + 70) / 60));
    });
  };
}
function fillImage(c, img, x, y, w, h, contain = false, zoom = 1, panX = 0, panY = 0) {
  const width=img?.naturalWidth||img?.videoWidth||img?.displayWidth,
    height=img?.naturalHeight||img?.videoHeight||img?.displayHeight;
  if(!width||!height)return;
  const s=zoom*(contain?Math.min:Math.max)(w/width,h/height);
  const a=width*s,b=height*s;
  c.drawImage(img, x + (w - a) * (0.5 + panX / 200), y + (h - b) * (0.5 + panY / 200), a, b);
}
function draw(canvas, d, images, t, fft) {
  const c = canvas.getContext("2d"),
    unit = Math.min(canvas.width, canvas.height) / 720,
    W = canvas.width / unit,
    H = canvas.height / unit;
  const v = fft
    ? fft(t, d.eq)
    : Array.from(
        { length: 80 },
        (_, i) => 0.28 + 0.14 * Math.sin(i * 0.36) + 0.09 * Math.sin(i * 2.3),
      );
  if(fft&&d.smooth){
    const before=fft(Math.max(0,t-.08),d.eq), prior=fft(Math.max(0,t-.04),d.eq);
    for(let i=0;i<v.length;i++)v[i]+=(.4*before[i]+.6*prior[i]-v[i])*d.smooth
  }
  const amp = (i) => Math.min(1.25, d.sensitivity * v[i]);
  const level = v.slice(0, 20).reduce((a, b) => a + b, 0) / 20;
  const r = 121 * d.size * (1 + level * 0.16 * d.pulse),
    spin = (t * d.spin * Math.PI) / 180;
  c.setTransform(unit, 0, 0, unit, 0, 0);
  const g = c.createRadialGradient(
    W * (.48+(d.drift?.18*Math.sin(t*.23):0)),
    H * (.45+(d.drift?.16*Math.cos(t*.17):0)),
    0,
    W * 0.5,
    H * 0.5,
    Math.max(W, H) * 0.6,
  );
  g.addColorStop(0, d.halo);
  g.addColorStop(0.47, d.base);
  g.addColorStop(1, "#07070b");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  if (images.bg) {
    c.save()
    if(d.mirrorBg){c.translate(W,0);c.scale(-1,1)}
    const blur=d.blur+(d.breathe?level*5:0)
    const filters=[]
    if(blur)filters.push("blur("+blur*unit+"px)")
    if(d.saturation!==100)filters.push("saturate("+d.saturation+"%)")
    if(d.hue)filters.push("hue-rotate("+d.hue+"deg)")
    if(filters.length)c.filter=filters.join(" ")
    fillImage(c,images.bg,0,0,W,H,false,d.zoom*(1+(d.breathe?.1*level:0)),d.panX,d.panY)
    c.restore()
    c.fillStyle = "rgba(0,0,0," + d.dim / 100 + ")";
    c.fillRect(0, 0, W, H);
  }
  if(d.flash){c.save();c.globalAlpha=d.flash/100*level**2;c.fillStyle=d.color;c.fillRect(0,0,W,H);c.restore()}
  c.save();
  c.translate(W / 2, H / 2);
  drawScene(c,d,W,H,t,level)
  if (!images.bg && d.fx) {
    c.save();
    c.rotate(-0.25);
    c.strokeStyle = d.color;
    c.lineWidth = 1;
    for (let j = 0; j < 44; j++) {
      c.globalAlpha = 0.04 + (0.1 * (j % 7)) / 7;
      c.beginPath();
      c.ellipse(
        0,
        0,
        290 + j * 12,
        102 + j * 4 + 22 * Math.sin(j / 6 + t * 0.45),
        j * 0.006,
        0,
        tau,
      );
      c.stroke();
    }
    c.restore();
  }
  if(d.grain){
    c.save();c.fillStyle="#fff";c.globalAlpha=.12
    const tick=Math.floor(t*18);
    for(let i=0;i<3200;i++)c.fillRect(W*((i*.672347+tick*.376)%1-.5),H*((i*.143275+tick*.225)%1-.5),1,1)
    c.restore()
  }
  if(d.vignette){
    const edge=c.createRadialGradient(0,0,0,0,0,Math.hypot(W,H)/2)
    edge.addColorStop(.3,"transparent");edge.addColorStop(1,"rgba(0,0,0,"+d.vignette/100+")")
    c.fillStyle=edge;c.fillRect(-W/2,-H/2,W,H)
  }
  if(isCamera(d.style)){
    if(d.style==="Skylook")renderSky(c,d,t,W,H,fft)
    else renderFlight(c,d,t,W,H,fft)
    d={...d,style:d.cameraOverlay}
  }
  if(d.particles)weather(c,d,t,W,H,level)
  c.translate(0,d.offset*H/100)
  c.save()
  c.globalAlpha=d.ringOpacity/100
  if(d.ringGlow){
    const slice=d.glowBand==="Bass"?v.slice(0,20):d.glowBand==="Mids"?v.slice(20,54):d.glowBand==="Treble"?v.slice(54):v
    const energy=Math.min(1,d.sensitivity*slice.reduce((a,b)=>a+b,0)/slice.length)
    c.shadowBlur=d.glowStrength*unit*(d.glowSync?.05+energy**2*1.8:1)
    c.shadowColor=d.color
  }
  if(d.ringMirror)c.scale(-1,1)
  c.fillStyle = c.strokeStyle = d.color;
  c.lineCap = "round";
  if (["Orbit", "Dots", "Ribbon", "Petals", "Radar"].includes(d.style)) {
    c.save();
    c.rotate(spin);
    if (d.style === "Radar") {
      c.lineWidth = 2 * d.thickness;
      for (let j = 0; j < 8; j++) {
        const energy = amp(j * 10);
        c.beginPath();
        for(let k=0;k<=80;k++){
          const a=j+tau*(.12+energy*.68)*k/80,rad=(r+14+j*10*d.reach)*radius(d.ringShape,a)
          c.lineTo(Math.cos(a)*rad,Math.sin(a)*rad)
        }
        c.stroke();
      }
    } else {
    c.beginPath();
    for (let j = 0; j <= 160; j++) {
      const a = (j * tau) / 160,
        energy = amp(Math.min(79, Math.min(j, 160 - j))),
        dist = r + 16 + d.reach * (energy * 88 + (d.style === "Petals" ? 40 * Math.sin(6 * a) ** 2 : 0));
      const factor=radius(d.ringShape,a),x=Math.cos(a)*factor,y=Math.sin(a)*factor;
      if (d.style === "Ribbon" || d.style === "Petals") {
        c.lineWidth = 4 * d.thickness;
        c.lineTo(x * dist, y * dist);
      } else if (d.style === "Dots") {
        const dot=(1.3+energy*3)*d.thickness
        c.moveTo(x*dist+dot,y*dist)
        c.arc(x*dist,y*dist,dot,0,tau)
      } else {
        c.lineWidth = 3 * d.thickness;
        c.moveTo(x * (r + 15), y * (r + 15));
        c.lineTo(x * dist, y * dist);
      }
    }
    if (d.style !== "Dots") c.stroke();else c.fill();
    }
    c.restore();
  } else if (d.style === "Waves") {
    c.lineWidth = 3 * d.thickness;
    for (const sign of [-1,1]) {
      c.beginPath();
      for (let i = 0; i < 80; i++) {
        const x = (i / 79 - 0.5) * W * 0.9;
        const y = sign * d.reach * (10 + 100 * amp(i)) * Math.sin(i * 0.3 + t * 3);
        c.lineTo(x,y);
      }
      c.stroke();
    }
  } else if (d.style !== "Off") {
    const step = W / 91;
    for (let i = 0; i < 80; i++) {
      const h = 3 + 100 * amp(i) * d.reach,
        y = d.style === "Twin" ? 0 : H * 0.39 - (d.offset * H) / 100;
      const width = step * Math.min(0.95, 0.62 * d.thickness);
      if (d.style === "Blocks") {
        for (let n = 0; n < h; n += 9)
          c.fillRect(step * (i - 40), y - n, width, 6);
        continue;
      }
      c.fillRect(
        step * (i - 40),
        y - h,
        width,
        d.style === "Twin" ? 2 * h : h,
      );
    }
  }
  c.restore()
  const font = (n) => fonts[d.font].replace("1px", n + "px");
  if(d.showCenter){
  c.globalAlpha=d.centerAlpha/100
  c.save();
  c.rotate(spin);
  outline(c,d.shape,r)
  if (d.shape !== "None") {
    c.save()
    if(d.finish==="Glow"||d.finish==="Shadow"){
      c.shadowBlur=(12+level*22)*unit;c.shadowColor=d.finish==="Glow"?d.color:"#000";c.shadowOffsetY=d.finish==="Shadow"?9*unit:0
    }
    if (d.shape !== "Outline"&&d.finish!=="Wireframe") {
      if(d.finish==="Frosted"){
        c.save();c.clip();c.resetTransform();c.filter="blur("+10*unit+"px)";c.drawImage(canvas,0,0);c.restore()
      }
      c.fillStyle=finish(c,d,r,t);
      c.fill();
    }
    if(d.finish==="Dashed")c.setLineDash([8,6])
    c.lineWidth=d.rimWidth
    if(d.rimWidth)c.stroke()
    if(d.finish==="Double rim"&&d.rimWidth){outline(c,d.shape,r*.9);c.stroke()}
    c.restore();
    if (d.shape === "Vinyl") {
      c.lineWidth = 1;
      c.strokeStyle = "#555560";
      for (let j = 0.5; j < 1; j += 0.035) {
        c.beginPath();
        c.arc(0, 0, r * j, 0, tau);
        c.stroke();
      }
    }
  }
  if (d.spin && d.shape !== "None") {
    c.fillStyle = d.color;
    c.beginPath();
    c.arc(r + 7, 0, 4, 0, tau);
    c.fill();
  }
  c.restore();
  c.save();
  c.rotate(d.logoAngle*Math.PI/180+(d.rotate?spin:0));
  const logoScale=d.logoScale*(d.centerBeat?1+.22*level:1);c.scale(logoScale,logoScale)
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = d.ink;
  if (images.logo) {
    if (d.mask) {
      c.beginPath();
      c.arc(0, 0, r * 0.93, 0, tau);
      c.clip();
    }
    fillImage(c, images.logo, -r * 0.9, -r * 0.9, r * 1.8, r * 1.8, !d.mask);
  } else if (d.symbol === "Text") {
    c.font = font(r * 0.61);
    c.letterSpacing = d.spacing + "px";
    c.fillText(d.mark, 0, 0, r * (d.shape === "None" ? 3 : 1.45));
  } else {
    c.scale(r / 100, r / 100);
    c.beginPath();
    if (d.symbol === "Bars") {
      [20, 43, 57, 33, 16].forEach((h, i) =>
        c.roundRect(-49 + i * 21, -h, 13, h * 2, 6),
      );
    }
    if (d.symbol === "Bolt") {
      for (const [x, y] of [
        [15, -65],
        [-45, 9],
        [-8, 9],
        [-22, 65],
        [44, -15],
        [9, -15],
      ])
        c.lineTo(x, y);
    }
    if (d.symbol === "Star") {
      for (let j = 0; j < 10; j++) {
        const a = (j * tau) / 10 - Math.PI / 2,
          k = j % 2 ? 30 : 67;
        c.lineTo(k * Math.cos(a), k * Math.sin(a));
      }
    }
    c.fill();
  }
  c.restore();
  }
  c.restore();
  c.save()
  c.fillStyle = d.ink;
  c.textAlign=d.align
  const textX=W*({left:.07,center:.5,right:.93}[d.align]??.5)
  if(d.textShadow){c.shadowBlur=7*unit;c.shadowColor="#000";c.shadowOffsetY=2*unit}
  c.letterSpacing = d.spacing + "px";
  c.font = font(34 * d.textSize);
  const line = d.captionY ? H * d.captionY / 100 : ["Bars","Blocks"].includes(d.style) ? H * 0.13 : H * 0.865;
  c.fillText(d.uppercase?d.title.toUpperCase():d.title, textX, line, W * 0.86);
  c.font = font(17 * d.textSize);
  c.fillText(d.uppercase?d.artist.toUpperCase():d.artist, textX, line + 33 * d.textSize, W * 0.86);
  c.restore()
}
function LookTile({name,onSelect,active}){
 const ref=useRef(null)
 useEffect(()=>{
   const canvas=ref.current
   const observer=new IntersectionObserver(entries=>{
     if(!entries.some(e=>e.isIntersecting))return
     observer.disconnect()
     draw(canvas,{...initial,...looks[name]}, {},1.35,null)
   })
   observer.observe(canvas)
   return ()=>observer.disconnect()
 },[name])
 return <button className="lookTile" onClick={onSelect} aria-pressed={active}>
   <canvas width="320" height="180" ref={ref} aria-hidden="true"/>
   <span>{name}</span>
 </button>
}
function dims(d) {
  if (Object.hasOwn(sizes, d.canvasSize)) return sizes[d.canvasSize];
  if (d.canvasSize === "Custom") {
    const even = (n) => Math.max(240, Math.min(3840, Math.round(Number(n) / 2) * 2 || 240));
    return [even(d.customW), even(d.customH)];
  }
  const n = +d.resolution,
    w = n === 1080 ? 1920 : 1280;
  return d.ratio === "1:1" ? [n, n] : d.ratio === "9:16" ? [n, w] : [w, n];
}
export async function encodeVideo(d, images, buffer, invoke, progress, cancel) {
  const [width, height] = dims(d),
    fps = +d.fps,
    bitrate = height * width > 3e6 ? 24000000 : height * width > 1e6 ? 7000000 : 4000000;
  const mp4 =
    d.format === "MP4" &&
    (await canEncodeVideo("avc", { width, height, bitrate })) &&
    (await canEncodeAudio("aac", {
      numberOfChannels: 2,
      sampleRate: 48000,
      bitrate: 192000,
    }));
  const format = mp4 ? "mp4" : "webm";
  if (!(await invoke("video_start", { format }))) return "";
  try {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const target = new StreamTarget(
      new WritableStream({
        write: async ({ position, data }) => {
          const packet = new Uint8Array(data.length + 8);
          new DataView(packet.buffer).setBigUint64(0, BigInt(position), true);
          packet.set(data, 8);
          await invoke("video_chunk", packet);
        },
      }),
      { chunked: true, chunkSize: 2 ** 20 },
    );
    const output = new Output({
      format: mp4
        ? new Mp4OutputFormat({ fastStart: false })
        : new WebMOutputFormat(),
      target,
    });
    const video = new CanvasSource(canvas, {
      codec: mp4 ? "avc" : "vp9",
      bitrate,
    });
    const audio = new AudioBufferSource({
      codec: mp4 ? "aac" : "opus",
      bitrate: 192000,
    });
    output.addVideoTrack(video, { frameRate: fps });
    output.addAudioTrack(audio);
    const fft = analyse(buffer),
      samples = await filtered(buffer, d.eq);
    await output.start();
    const count = Math.ceil(samples.duration * fps);
    let peak=-1,poster;
    for (let i = 0; i < count; i++) {
      if (cancel.current) {
        await output.cancel();
        throw Error("Video export cancelled");
      }
      if (i % fps === 0) {
        const start = (i / fps) * 48000,
          part = new AudioBuffer({
            numberOfChannels: 2,
            length: Math.min(48000, samples.length - start),
            sampleRate: 48000,
          });
        for (let ch = 0; ch < 2; ch++)
          part.copyToChannel(
            samples.getChannelData(ch).subarray(start, start + part.length),
            ch,
          );
        await audio.add(part);
      }
      const bg=images.motion?await images.motion.at(i/fps*d.bgSpeed):images.bg
      draw(canvas,d,{...images,bg},i/fps,fft)
      if(d.thumbnail){
        const value=fft(i/fps,d.eq).slice(0,20).reduce((a,b)=>a+b,0)
        if(value>peak){peak=value;poster=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"))}
      }
      await video.add(i / fps, Math.min(1 / fps, samples.duration - i / fps));
      if (i % 6 === 0) progress(Math.round((100 * i) / count));
    }
    await output.finalize();
    if(poster)await invoke("video_thumbnail",new Uint8Array(await poster.arrayBuffer()))
    await invoke("video_finish", { save: true });
    return format;
  } catch (e) {
    await invoke("video_finish", { save: false });
    throw e;
  }
}
function loadImage(src) {
  if (!src) return Promise.resolve(null);
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}
export function Designer({profile,motion,setMotion,
  audio,
  song,
  tracks,
  load,
  importAudio,
  playing,
  say,
  invoke,
  design,
  change,
  loop,repeat,videoBusy,
}) {
  const d = React.useMemo(() => ({ ...initial, ...design }), [design]),
    set = (o) => change((v) => ({ ...v, ...o }));
  const canvas = useRef(),
    cancel = useRef(false),
    [info, setInfo] = useState(null),
    [images, display] = useState({}),
    [pct, progress] = useState(null);
  const [saved, list] = useState(() => {
    try {
      const items = JSON.parse(localStorage.videoLooks || "[]");
      return Array.isArray(items) ? items.filter(v => v?.value && typeof v.name === "string") : [];
    } catch {
      return [];
    }
  });
  const [beforeRandom,undoRandom]=useState(null)
  const [scope,setScope]=useState("Colors")
  const [group,setGroup]=useState("All")
  const [query,setQuery]=useState("")
  const [activeLook,setActiveLook]=useState("")
  const matches=(lookGroups[group]||Object.keys(looks)).filter(n=>{
    const v=looks[n]
    return [n,v.style,v.scene,v.weather,v.shape,v.finish].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  })
  function randomize(){
    const patch=randomSection(scope,d)
    undoRandom({values:Object.fromEntries(Object.keys(patch).map(k=>[k,d[k]])),activeLook})
    set(patch)
    setActiveLook("")
    selectLook(-1)
    say("Randomized "+scope.toLowerCase())
  }
  const [panel,tab]=useState(0),[opening,setOpening]=useState(false)
  function replaceMotion(next){motion?.close();setMotion(next)}
  async function attach(e){
    const f=e.target.files[0];e.target.value=""
    if(!f)return
    setOpening(true)
    try{const m=serialize(await openMotion(f));replaceMotion(m);set({background:""});say("Background attached for this session")}
    catch(err){say(String(err))}finally{setOpening(false)}
  }
  const [name, label] = useState("");
  useEffect(() => {
    let keep = true;
    Promise.all([loadImage(d.background), loadImage(d.logo)])
      .then(([bg, logo]) => {
        if (keep) display({ bg, logo, bgSrc: d.background, logoSrc: d.logo });
      })
      .catch(() => {
        if (keep) {
          display({});
          say("Image could not be decoded");
        }
      });
    return () => {
      keep = false;
    };
  }, [d.background, d.logo]);
  useEffect(() => {
    let keep = true;
    setInfo(null);
    if (song) {
      const ctx = new AudioContext();
      fetch(audio.current.src)
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then((buffer) => {
          if (keep) setInfo({ buffer, fft: analyse(buffer) });
        })
        .catch(() => {
          if (keep) say("Cannot decode this track. Try FLAC or WAV.");
        })
        .finally(() => ctx.close());
    }
    return () => {
      keep = false;
    };
  }, [song]);
  useEffect(() => {
    const a = audio.current;
    if (song) monitor(a, d.eqOn?d.eq:[0,0,0,0,0]);
    return () => {
      if (live.has(a)) monitor(a, [0, 0, 0, 0, 0]);
    };
  }, [song, design.eq,d.eqOn]);
  useEffect(()=>()=>motion?.pause?.(),[motion])
  useEffect(() => {
    if(pct!==null){motion?.pause?.();return}
    let id,previous=-1,alive=true,motionStopped=false
    let lastFrame=0
    async function render(){
      const now=performance.now()
      if(profile?.fps&&now-lastFrame<1000/profile.fps-1){
        id=requestAnimationFrame(render)
        return
      }
      lastFrame=now
      const t=song?audio.current?.currentTime||0:performance.now()/1000
      const live=!song||!audio.current?.paused
      if(t!==previous||(!live&&motion?.preview&&previous>=0&&!motionStopped)){
        try{
          const bg=motion?.preview&&live?motion.preview(t*d.bgSpeed,d.bgSpeed):motion?await motion.at(t*d.bgSpeed):images.bg
          motionStopped=!live
          if(!bg&&motion&&alive){id=requestAnimationFrame(render);return}
          if(!alive)return
          draw(canvas.current,d.eqOn?d:{...d,eq:[0,0,0,0,0]},{...images,bg},t,info?.fft)
          previous=t
        }catch(e){if(alive)say(String(e));return}
      }
      id=requestAnimationFrame(render)
    }
    render()
    return ()=>{alive=false;cancelAnimationFrame(id)}
  },[d,images,info,motion,song,pct!==null,profile?.fps])
  async function file(k) {
    try {
      const bytes = await invoke("design_image");
      if (!bytes.byteLength) return;
      const f = new Blob([bytes]);
      const img = await createImageBitmap(f),
        s = Math.min(
          1,
          (k === "logo" ? 900 : 1920) / Math.max(img.width, img.height),
        );
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * s));
      c.height = Math.max(1, Math.round(img.height * s));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      img.close();
      if(k==="background")replaceMotion(null)
      set({ ...(k==="logo"?{showCenter:true}:{}), [k]: c.toDataURL(k === "logo" ? "image/png" : "image/jpeg", 0.9) });
    } catch (e) {
      say(typeof e === "string" ? e : "Choose a PNG, JPEG or WebP image.");
    }
  }
  async function save() {
    cancel.current = false;
    progress(0);
    videoBusy(true);
    try {
      const result = await encodeVideo(
        d.eqOn?d:{...d,eq:[0,0,0,0,0]},
        {...images,motion},
        info.buffer,
        invoke,
        progress,
        cancel,
      );
      if (result) say("Saved " + result.toUpperCase() + " music video");
    } catch (e) {
      say(String(e));
    } finally {
      progress(null);
      videoBusy(false);
    }
  }
  const [selected, selectLook] = useState(-1);
  function storeLooks(next, index) {
    try {
      localStorage.videoLooks = JSON.stringify(next);
      list(next);
      selectLook(index);
      label(next[index]?.name || "");
    } catch {
      say("Storage full. Remove a saved style first.");
    }
  }
  function saveLook(replace = false) {
    if (!replace && saved.length >= 50) return say("Remove a style or update an existing one.");
    const item = {name: name.trim() || "My look " + (saved.length + 1),
      value: { ...d, logo: "", background: "" }};
    storeLooks(replace ? saved.map((v,i) => i === selected ? item : v) : [item,...saved], replace ? selected : 0);
  }
  function editLook(action) {
    const item = saved[selected];
    const next = [...saved];
    if (action === "Delete") {
      if (!window.confirm("Delete saved style “" + item.name + "”?")) return;
      next.splice(selected,1);
      storeLooks(next,-1);
    } else if (action === "Rename") {
      if (!name.trim()) return say("Enter a name first");
      next[selected] = {...item, name:name.trim()};
      storeLooks(next,selected);
    } else {
      if (saved.length >= 50) return say("Remove a saved style first.");
      storeLooks([{...item,name:item.name + " copy"},...saved],0);
    }
  }
  const preset = (title, items) => (
    <label className="field">
      {title}
      <select value="" onChange={(e) => set(items[e.target.value])}>
        <option value="" disabled>
          Choose preset
        </option>
        {Object.keys(items).map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </label>
  );
  const pick = (title, k, values) => (
    <label className="field">
      {title}
      <select disabled={pct !== null} value={d[k]} onChange={(e) => set({ [k]: e.target.value })}>
        {values.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </label>
  );
  const slider = (title, k, min, max, step = 1) => (
    <label className="row">
      {title}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={d[k]}
        onChange={(e) => set({ [k]: +e.target.value })}
      />
      {d[k]}
    </label>
  );
  const imageInput = (title, k) => (
    <div className="row">
      <button type="button" onClick={() => file(k)}>
        <Upload />
        {title}
      </button>
      {d[k] && <button onClick={() => set({ [k]: "" })}>Remove</button>}
    </div>
  );
  const toggle = (title, k) => (
    <label>
      <input
        type="checkbox"
        checked={d[k]}
        onChange={(e) => set({ [k]: e.target.checked })}
      />{" "}
      {title}
    </label>
  );
  const [w, h] = dims(d);
  const width=profile?.preview||1280
  const previewScale=profile?.threads
    ? Math.min(1,Math.sqrt(width*width*9/16/(w*h)),width*1.5/Math.max(w,h))
    : Math.min(1,Math.sqrt(1280*720/(w*h)),1920/Math.max(w,h))
  const formats=[["YouTube HD","YouTube Full HD","YouTube 4K"],["Vertical HD","YouTube Shorts","Vertical 4K"],["Square HD","Square post","Square 2160"]]
  const aspect=w===h?2:w>h?0:1,quality=Math.min(w,h)>=2160?2:Math.min(w,h)>=1080?1:0
  function reset(title,keys){
    return <button className="plain" title={"Reset "+title} onClick={e=>{e.preventDefault();if(title==="Background")replaceMotion(null);set(Object.fromEntries(keys.split(" ").map(k=>[k,initial[k]])))}}><RotateCcw/></button>
  }
  return (
    <div className="designer">
      <section>
        <div className="row">
          <h2>Visualizer</h2>
          <small>{w} × {h} · {d.fps} fps</small>
        </div>
        <div className="preview">
          <canvas ref={canvas} width={Math.round(w*previewScale)} height={Math.round(h*previewScale)} />
        </div>
      </section>
      <aside className="inspector">
       <div inert={pct!==null}>
        <div className="row">
          <select className="rollScope" aria-label="What to randomize" value={scope} onChange={e=>setScope(e.target.value)}>
            {[...shuffleScopes,"All visuals"].map(n=><option key={n}>{n}</option>)}
          </select>
          <button title={"Randomize "+scope.toLowerCase()} onClick={randomize}><Dices/>Randomize</button>
          {beforeRandom&&<button title="Undo randomize" onClick={()=>{set(beforeRandom.values);setActiveLook(beforeRandom.activeLook);undoRandom(null)}}>Undo</button>}
          <button title="Reset design" onClick={() => {undoRandom(null);setActiveLook("");replaceMotion(null);change(initial)}}>
            <RotateCcw />
          </button>
        </div>
        <div className="inspectorTabs" role="group" aria-label="Visualizer tools">
          {["Looks","Style","Particles","Center","Text","Backdrop","Track","Equalizer","Export"].map((name,i)=>{
            const Icon=[Layers,Waves,Compass,Music2,FileText,Clapperboard,Play,AudioLines,HardDrive][i]
            return <button key={name} aria-pressed={panel===i} className={panel===i?"active":""} onClick={()=>{tab(i);setScope(shuffleScopes[i]||"Colors")}}><Icon/>{name}</button>
          })}
        </div>
       </div>
       <div key={panel} className="inspectorBody">
        <section hidden={panel!==0}>
        <details inert={pct !== null}>
          <summary>My designs · {saved.length}</summary>
          <small>{!saved.length&&<><Bookmark/> Save your first look below. </>}Projects include still images. Reattach GIF and video files each session.</small>
          <div className="row">
            <input
              value={name}
              placeholder="Preset name"
              onChange={(e) => label(e.target.value)}
            />
            <button onClick={() => saveLook()}>
              <Bookmark />
              Save style
            </button>
          </div>
          {selected >= 0 && <div className="chips">
            <button onClick={() => saveLook(true)}>Update style</button>
            {["Rename","Duplicate","Delete"].map(action => <button key={action} onClick={() => editLook(action)}>{action}</button>)}
          </div>}
          <div className="chips" inert={pct !== null}>
            {saved.map(({ name, value }, i) => (
              <button
                key={i}
                aria-pressed={selected === i}
                onClick={() => {
                  selectLook(i);setActiveLook("");undoRandom(null);
                  label(name);
                  change({ ...value, logo: d.logo, background: d.background });
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </details>
          <h3>Looks · {matches.length} / {Object.keys(looks).length}</h3>
          <div className="lookFilters">
            <input type="search" aria-label="Search looks" placeholder="Name or effect" value={query} onChange={e=>setQuery(e.target.value)}/>
            <select aria-label="Collection" value={group} onChange={e=>setGroup(e.target.value)}>
              {["All",...Object.keys(lookGroups)].map(n=><option key={n}>{n}</option>)}
            </select>
          </div>
          {!matches.length&&<button onClick={()=>{setQuery("");setGroup("All")}}>Clear filters</button>}
          <div className="lookGrid" inert={pct!==null}>
            {panel===0&&matches.map(n=><LookTile key={n} name={n} active={activeLook===n} onSelect={()=>{
              set(fullLook(looks[n]));selectLook(-1);undoRandom(null);setActiveLook(n)
            }}/>)}
          </div>
        </section>
        <section hidden={panel!==6}><h3>Soundtrack</h3><button disabled={pct!==null} onClick={importAudio}><Upload/>Import your music</button>
        <div className="row">
          <button
            disabled={!song}
            onClick={() =>
              playing ? audio.current.pause() : audio.current.play()
            }
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <select
            disabled={pct !== null}
            aria-label="Video soundtrack"
            value={song}
            onChange={(e) => load(e.target.value, false, 0)}
          >
            <option value="" disabled>
              Select a library track
            </option>
            {tracks.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
          <div className="chips">
            {[0,.25,.5,.75].map(p=><button disabled={!song} key={p} onClick={()=>{audio.current.currentTime=(audio.current.duration||0)*p}}>{p?p*100+"%":"Restart"}</button>)}
          </div>
          <button aria-pressed={loop} className={loop?"active":""} onClick={()=>repeat(!loop)}>Loop track</button>
          <small>Use the waveform in the player to seek.</small>
        </section>
        <section hidden={panel!==8}><h3>Export video</h3>{!song&&<button onClick={()=>tab(6)}>Select a soundtrack first</button>}
         {pct===null&&preset("Publishing presets",{"YouTube 1080p":{canvasSize:"YouTube Full HD",fps:30,format:"MP4",thumbnail:true},"Shorts 60":{canvasSize:"YouTube Shorts",fps:60,format:"MP4"},"Square feed":{canvasSize:"Square post",fps:30,format:"MP4"},"Fast draft":{canvasSize:"Small preview",fps:24,format:"WebM"}})}
        {d.canvasSize === "Custom" && <div className="row" inert={pct !== null}>
          {["customW","customH"].map((k,i) => <label key={k} className="field">
            {i ? "Height" : "Width"}
            <input type="number" min="240" max="3840" step="2" value={d[k] ?? ""}
              onChange={e => set({[k]:e.target.value})}
              onBlur={() => set({[k]:i ? h : w})} />
          </label>)}
          <small>Even pixels, 240–3840</small>
        </div>}
        <div className="row ratios" inert={pct!==null}>{["16:9 YouTube","9:16 Shorts / TikTok","1:1 Square"].map((n,i)=><button key={n} className={w/h===[16/9,9/16,1][i]?"active":""} onClick={()=>set({canvasSize:formats[i][quality]})}>{n}</button>)}{toggle("Include thumbnail (.png)","thumbnail")}</div>
        <div className="row exportBar">
          <label className="field canvasSize">
            Canvas · {w} × {h}
            <select disabled={pct !== null} aria-label="Canvas size"
              value={d.canvasSize || Object.keys(sizes).find(k => sizes[k][0] === w && sizes[k][1] === h)}
              onChange={e => set({canvasSize:e.target.value, customW:w, customH:h})}>
              {Object.entries(sizes).map(([name,[x,y]]) => <option value={name} key={name}>{name} · {x} × {y}</option>)}
              <option>Custom</option>
            </select>
          </label>
          <label className="field">Quality<select disabled={pct!==null} value={w/h===[16/9,9/16,1][aspect]?[720,1080,2160].indexOf(Math.min(w,h)):-1} onChange={e=>set({canvasSize:formats[aspect][+e.target.value]})}><option disabled value="-1">Custom</option>{["720p","1080p","2160p / 4K"].map((n,j)=><option key={n} value={j}>{n}</option>)}</select></label>
          {pick("FPS", "fps", [24, 30, 60])}
          {pick("Video", "format", ["MP4", "WebM"])}
          {pct === null ? (
            <button className="primary" disabled={opening || !info || images.bgSrc !== d.background || images.logoSrc !== d.logo} onClick={save}>
              <Download />
              Export video
            </button>
          ) : (
            <button onClick={() => (cancel.current = true)}>
              Cancel · {pct}%
            </button>
          )}
        </div>
        <small>
          MP4 uses H.264 and AAC when supported. Otherwise the save dialog
          offers WebM with VP9 and Opus.
        </small>
        </section>
        <section hidden={panel!==2}>
          <div className="row"><h3>Particles</h3>{reset("Particles",Object.keys(particleDefaults).join(" "))}</div>
          {toggle("Show particles","particles")}
          {preset("Particle presets",particleLooks)}
          <fieldset disabled={!d.particles}>

            <div className="chips">{particles.slice(1).map(n=><button key={n} aria-pressed={d.weather===n} onClick={()=>set({weather:n,...(n==="Star trails"?{density:430,customDensity:true}:{})})}>{n}</button>)}</div>
            {d.weather==="Star trails"&&<>
              {pick("Flight path","flight",["Journey","Warp","Spiral","Sweep"])}
              {pick("Star palette","starPalette",["Starlight","Ice","Solar","Aurora"])}
              {toggle("Light trails","streaks")}
              {d.streaks&&slider("Trail length","trail",.1,2,.05)}
              {["Journey","Spiral"].includes(d.flight)&&slider("Twist","twist",-2,2,.05)}
            </>}
            {toggle("Movement","moveParticles")}
            {d.moveParticles&&slider("Speed","speed",.1,4,.1)}
            {toggle("Direction override","aim")}
            {d.aim&&<><div className="chips">{["Right","Down","Left","Up"].map((name,j)=><button key={name} aria-pressed={d.angle===90*j} onClick={()=>set({angle:90*j})}>{name}</button>)}</div>{slider("Angle °","angle",0,359)}</>}
            {toggle("Rotation","orbit")}
            {d.orbit&&slider("Spin °/s","rotation",-90,90)}
            {toggle("Turbulence","turbulence")}
            {d.turbulence&&slider("Drift","scatter",1,80)}
            {toggle("Custom count","customDensity")}
            {d.customDensity&&slider("Count","density",5,500,5)}
            {toggle("Custom size","customSize")}
            {d.customSize&&slider("Radius","particleSize",.5,8,.25)}
            {toggle("Custom opacity","customOpacity")}
            {d.customOpacity&&slider("Opacity %","opacity",1,100)}
            {toggle("Custom color","tint")}
            {d.tint&&<input aria-label="Particle color" type="color" value={d.particleColor} onChange={e=>set({particleColor:e.target.value})}/>}
            {toggle("Twinkle","twinkle")}{toggle("Glow","glow")}{toggle("Bass response","react")}
          </fieldset>
        </section>
        <details open hidden={panel!==1}>
          <summary>Visualizer{reset("Visualizer",visualKeys)}</summary>
          {preset("Visualizer presets", ringPresets)}
          <div className="pair">
            {pick("Style","style",["Starflight","Skylook",...spectrumStyles])}
            <label className="field">
              Accent
              <input
                type="color"
                value={d.color}
                onChange={(e) => set({ color: e.target.value })}
              />
            </label>
          </div>
          {isCamera(d.style)&&<>
            {d.style==="Skylook"?<>
              <small>Tour turns your view on the beat. Choose a direction to hold it still.</small>
              {pick("Look direction","skyView",["Tour","Forward","Left","Right","Up","Down"])}
              {slider("Field of view °","skyFov",35,120)}
              {slider("Horizontal turn","cameraPan",0,2,.05)}
              {slider("Vertical turn","cameraZoom",0,1.25,.05)}
              {toggle("Horizon glow","skyHorizon")}
              {toggle("Star band","skyBelt")}
            </>:<small>Bass drives forward. Hits steer the view. Treble banks the camera. Without a track, a demo path plays.</small>}
            <small>Mix in Particles, Center, Text and Backdrop. Set trail length to zero for crisp points.</small>
            {toggle("Sync camera to music","cameraSync")}
            {pick("Spectrum overlay","cameraOverlay",spectrumStyles)}
            {pick("Star palette","cameraPalette",["Starlight","Ice","Solar","Aurora"])}
            {d.style==="Starflight"&&<>
            {slider("Travel speed","cameraSpeed",0,2,.05)}
            {slider("Pan & tilt","cameraPan",0,2,.05)}
            {slider("Bank","cameraRoll",-2,2,.05)}
            {slider("Forward motion","cameraZoom",0,2,.05)}
            </>}
            {slider("Trail length","cameraTrail",0,2,.05)}
            {slider("Star count","cameraCount",50,500,10)}
            {slider("Star size","cameraSize",.5,4,.1)}
            {slider("Star opacity %","cameraOpacity",5,100)}
            {toggle("Use accent for stars","cameraTint")}
            {toggle("Star glow","cameraGlow")}
            {toggle("Extra particle layer","particles")}
          </>}
          {(d.style!=="Skylook"||d.cameraOverlay!=="Off")&&slider("Sensitivity", "sensitivity", 0, 2, 0.1)}
          {(!isCamera(d.style)||d.cameraOverlay!=="Off")&&<>
          {["Orbit","Dots","Petals","Ribbon","Radar"].includes(isCamera(d.style)?d.cameraOverlay:d.style)&&pick("Ring shape","ringShape",shapes)}
          {toggle("Mirror spectrum","ringMirror")}
          {slider("Spin °/s", "spin", -90, 90)}
          {slider("Pulse", "pulse", 0, 3, 0.1)}
          {slider("Thickness", "thickness", 0.5, 2, 0.1)}
          {slider("Reach", "reach", 0.2, 1.8, 0.1)}
          {slider("Opacity %","ringOpacity",0,100)}{toggle("Glow","ringGlow")}
          {d.ringGlow&&<>{toggle("Sync glow to music","glowSync")}{d.glowSync&&pick("Frequency band","glowBand",["Bass","Mids","Treble","Full spectrum"])}{slider("Glow strength","glowStrength",1,50)}</>}
          </>}
        </details>
        <details open hidden={panel!==3}>
          <summary>Centerpiece & logo{reset("Centerpiece & logo","showCenter size offset rotate logo mask shape symbol mark finish logoAngle frameColor rimWidth centerAlpha centerBeat logoScale")}</summary>
          {toggle("Show center","showCenter")}
          {preset("Center presets",centerPresets)}
          {imageInput("Upload logo", "logo")}
          {pick("Frame","shape",frames)}
          {d.logo ? (
            toggle("Circular crop", "mask")
          ) : (
            <>

              <div className="pair">
                {pick("Mark", "symbol", ["Text", "Bars", "Bolt", "Star"])}
              </div>
              {d.symbol === "Text" && (
                <input
                  aria-label="Logo text"
                  value={d.mark}
                  maxLength={24}
                  onChange={(e) => set({ mark: e.target.value })}
                />
              )}
            </>
          )}
          {pick("Frame finish","finish",finishes)}
          {["Glow","Shadow","Flat","Dashed","Double rim"].includes(d.finish)&&<label className="field">Frame fill<input type="color" value={d.frameColor} onChange={e=>set({frameColor:e.target.value})}/></label>}
          {slider("Rim width","rimWidth",0,12)}
          {slider("Center opacity %","centerAlpha",0,100)}
          {slider("Logo size","logoScale",.2,1.8,.05)}
          {toggle("Bass pulse on logo","centerBeat")}
          {slider("Scale", "size", 0.35, 1.65, 0.05)}
          {slider("Vertical %", "offset", -20, 20)}
          {slider("Logo angle °","logoAngle",-180,180)}
          {toggle("Spin center with ring", "rotate")}
        </details>
        <details open hidden={panel!==4}>
          <summary>Typography{reset("Typography","title artist font ink textSize captionY spacing uppercase align textShadow")}</summary>
          {preset("Text designs", captions)}
          <input
            placeholder="Song title"
            value={d.title}
            onChange={(e) => set({ title: e.target.value })}
          />
          <input
            placeholder="Artist or subtitle"
            value={d.artist}
            onChange={(e) => set({ artist: e.target.value })}
          />
          <div className="pair">
            {pick("Typeface", "font", Object.keys(fonts))}
            <label className="field">
              Ink
              <input
                type="color"
                value={d.ink}
                onChange={(e) => set({ ink: e.target.value })}
              />
            </label>
          </div>
          {slider("Text scale", "textSize", 0.5, 1.6, 0.1)}
          {slider("Text Y % · 0 auto", "captionY", 0, 90)}
          {pick("Alignment","align",["left","center","right"])}{toggle("Uppercase","uppercase")}{toggle("Text shadow","textShadow")}
          {slider("Spacing", "spacing", 0, 15)}
        </details>
        <details open hidden={panel!==5}>
          <summary>Background{reset("Background","scene background base halo dim panX panY zoom blur grain drift breathe fx vignette hue saturation mirrorBg bgSpeed flash")}</summary>
          {preset("Backdrop effects",backgroundEffects)}
          {pick("Scene overlay","scene",scenes)}
          {imageInput("Choose background", "background")}
          <label className="field">Loop a GIF or muted video<input type="file" accept="image/gif,video/mp4,video/webm" disabled={opening} onChange={attach}/></label>
          {opening&&<small>Preparing frames…</small>}
          {motion&&<button onClick={()=>replaceMotion(null)}>Remove {motion.name}</button>}
          {!motion&&!d.background&&preset("Background palettes",{"Twilight":{base:"#191633",halo:"#8051ec"},"Citrus":{base:"#251003",halo:"#f59533"},"Lagoon":{base:"#02292e",halo:"#0fafa1"},"Graphite":{base:"#121212",halo:"#515151"}})}
          {motion&&slider("Playback speed","bgSpeed",.25,2,.05)}
          {slider("Beat tint %","flash",0,45)}
          {slider("Vignette %","vignette",0,100)}
          {toggle("Animated grain","grain")}{d.background||motion?toggle("Reactive zoom & blur","breathe"):toggle("Gradient drift","drift")}
          {d.background || motion ? (
            <>
              {toggle("Mirror background","mirrorBg")}
              {slider("Saturation %","saturation",0,200)}{slider("Hue °","hue",-180,180)}
              {slider("Blur","blur",0,24)}{slider("Dim %", "dim", 0, 90)}
              {slider("Zoom", "zoom", 1, 3, 0.05)}
              {slider("Pan X", "panX", -100, 100)}
              {slider("Pan Y", "panY", -100, 100)}
            </>
          ) : (
            <div className="pair">
              {["base", "halo"].map((k) => (
                <label className="field" key={k}>
                  {k}
                  <input
                    type="color"
                    value={d[k]}
                    onChange={(e) => set({ [k]: e.target.value })}
                  />
                </label>
              ))}
            </div>
          )}
        </details>
        <details open hidden={panel!==7}>
          <summary>Equalizer{reset("Equalizer","eq smooth eqOn")}</summary>{toggle("Apply EQ","eqOn")}
          <div className="chips" inert={pct !== null}>
            {Object.entries({
              Warm: [3,2,0,-1,-2], Air: [-1,-1,0,2,5], Punch: [3,-2,1,3,0], Radio: [-5,0,4,2,-4],
              Flat: [0, 0, 0, 0, 0],
              Bass: [5, 2, 0, -1, 0],
              Voice: [-3, -1, 3, 2, 0],
              Bright: [0, 0, 0, 2, 4],
            }).map(([n, eq]) => (
              <button key={n} onClick={() => set({ eq,eqOn:true })}>
                {n}
              </button>
            ))}
          </div>
          {slider("Smoothing","smooth",0,1,.05)}{bands.map((hz, j) => (
            <label key={hz} className="row">
              {hz} Hz
              <input
                type="range"
                min="-12"
                max="12"
                value={d.eq[j]}
                onChange={(e) =>
                  set({
                    eq: d.eq.map((v, i) => (i === j ? +e.target.value : v)),
                  })
                }
              />
              {d.eq[j]} dB
            </label>
          ))}
          <small>
            EQ applies to the preview and video soundtrack. Your original track
            stays unchanged.
          </small>
        </details>
       </div>
      </aside>
    </div>
  );
}
