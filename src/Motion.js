// Evaluate every layer on soundtrack time, including offline renders.
export const particles=["Off","Star trails","Dust","Snow","Sand","Wind","Rain","Embers","Fireflies","Stars","Bubbles","Confetti","Sparks","Petals","Mist"]
const fract=v=>v-Math.floor(v)
export const particleDefaults={
 particles:true,weather:"Dust",density:155,speed:1,
 moveParticles:true,aim:false,angle:90,orbit:false,rotation:10,
 tint:false,particleColor:"#ffbd80",customSize:false,particleSize:2,
 customOpacity:false,opacity:70,twinkle:true,react:true,glow:false,
 flight:"Journey",trail:1,streaks:true,twist:1,starPalette:"Starlight",
 turbulence:false,scatter:10,customDensity:true
}
export const particlePresets={
 "Star trails":{weather:"Star trails",density:430},
 "Hyperdrive":{weather:"Star trails",flight:"Warp",density:400,speed:1.55,trail:1.35,starPalette:"Ice"},
 "Galaxy spin":{weather:"Star trails",flight:"Spiral",density:485,twist:1.3,starPalette:"Aurora"},
 "Meteor shower":{weather:"Star trails",flight:"Sweep",density:360,aim:true,angle:125,starPalette:"Solar"},
 "Drifting dust":{weather:"Dust",density:250,speed:.7},
 "Wind tunnel":{weather:"Wind",turbulence:true,scatter:16},
 "Sandstorm":{weather:"Sand",density:450,speed:1.6},
 "Campfire":{weather:"Embers",density:140,glow:true},
 "Summer night":{weather:"Fireflies",density:90,glow:true},
 "Rising sparks":{weather:"Sparks",density:200,speed:1.45},
 "Soft snowfall":{weather:"Snow",density:220,speed:.65,react:false},
 "Sideways storm":{weather:"Rain",speed:2,aim:true,angle:125,density:280},
 "Golden vortex":{weather:"Sparks",tint:true,particleColor:"#ffce71",orbit:true,rotation:19,glow:true},
 "Slow orbit":{weather:"Stars",orbit:true,rotation:-6,density:330},
 "Cherry breeze":{weather:"Petals",turbulence:true,scatter:24,aim:true,angle:40},
 "Club confetti":{weather:"Confetti",speed:1.5,density:110},
 "Underwater":{weather:"Bubbles",speed:.6,density:65,tint:true,particleColor:"#88e3fb"},
 "Sunlit fog":{weather:"Mist",density:45,twinkle:false,speed:.45}
}
const starColors={
 Starlight:["#b7c9fb","#dbe8ff","#ffe8c3","#ef457b","#7de7de"],
 Ice:["#b4c7ff","#e5fcff","#62c5ff","#84fbff","#9b80ff"],
 Solar:["#ffdaaa","#fff3ce","#ffd647","#ed708a","#ff7e43"],
 Aurora:["#77fad0","#befff7","#bf93ff","#ec8ad0","#6ce4fb"]
}

// Integrate at a fixed rate so seeks, live playback and offline rendering
// agree regardless of display refresh rate. Cache only poses per soundtrack.
const trajectories=new WeakMap()
export function songCamera(fft,eq,t,turn=false){
 const key=eq.join(","),hz=30
 let path=trajectories.get(fft)
 if(path?.key!==key){
   path={key,turns:[0],turnAt:-10,step:0,poses:[[0,0,0,0]],last:-10,heading:0,b:0,m:0,h:0,kick:0,pan:0,lift:0,bank:0}
   trajectories.set(fft,path)
 }
 const at=Math.max(0,t*hz),index=Math.floor(at),p=path.poses
 while(p.length<=index+1){
   const time=(p.length-1)/hz,v=fft(time,eq)
   const mean=(a,b)=>v.slice(a,b).reduce((x,y)=>x+y,0)/(b-a)
   const b=mean(0,20),m=mean(20,54),h=mean(54,80)
   const attack=Math.max(0,b-path.b,.8*(m-path.m),.7*(h-path.h))
   if(attack>.075&&time-path.last>.26){
     if(time-path.turnAt>.67){path.step++;path.turnAt=time}
     path.last=time
     path.heading+=1.75+1.65*h+.65*m
     path.kick=Math.min(1,attack*3.8)
   }
   const angle=path.heading+.8*(m-h)
   const force=path.kick*(.55+m)
   path.pan+=.29*(force*Math.cos(angle)-path.pan)
   path.lift+=.29*(force*Math.sin(angle)-path.lift)
   path.bank+=.22*((path.kick*(1.15+h))*Math.sin(angle*1.6)-path.bank)
   const [x,y,z,r]=p.at(-1)
   p.push([x+path.pan/hz,y+path.lift/hz,z+(path.kick*(.4+b))/hz,r+path.bank/hz])
   path.turns.push(path.step- Math.max(0,1-(time-path.turnAt)/.48))
   path.b+=.22*(b-path.b);path.m+=.22*(m-path.m);path.h+=.22*(h-path.h)
   path.kick=path.kick>.015?path.kick*.72:0
 }
 if(turn)return path.turns[index]+(path.turns[index+1]-path.turns[index])*(at-index)
 return p[index].map((a,i)=>a+(p[index+1][i]-a)*(at-index))
}
export const cameraDefaults={skyView:"Tour",skyFov:86,skyHorizon:true,skyBelt:true,cameraSize:1,cameraOpacity:90,cameraGlow:false,cameraTint:false,cameraOverlay:"Off",cameraSync:true,cameraSpeed:1,cameraPan:1,cameraRoll:1,cameraZoom:1,cameraTrail:1,cameraCount:430,cameraPalette:"Starlight"}
export function renderFlight(c,d,t,w,h,fft){
 c.save()
 const settings={...particleDefaults,twinkle:false,customSize:true,particleSize:2*d.cameraSize,
   tint:d.cameraTint,particleColor:d.color,customOpacity:true,opacity:d.cameraOpacity,glow:d.cameraGlow,speed:d.cameraSpeed,starPalette:d.cameraPalette,
   trail:d.cameraTrail,streaks:d.cameraTrail>0,twist:d.cameraRoll}
 const camera=fft&&d.cameraSync?time=>{
   const [x,y,z,r]=songCamera(fft,d.eq,time)
   const gain=d.sensitivity*d.cameraSpeed,a=r*d.cameraRoll*gain
   return {x:x*d.cameraPan*gain,y:y*d.cameraPan*gain,depth:z*d.cameraZoom*gain,cos:Math.cos(a),sin:Math.sin(a)}
 }:time=>{
   const pose=flightCamera(settings,time*d.cameraSpeed)
   return {...pose,x:pose.x*d.cameraPan,y:pose.y*d.cameraPan,depth:pose.depth*d.cameraZoom}
 }
 if(d.cameraGlow)c.shadowBlur=5*c.canvas.width/w
 starflight(c,settings,t,w,h,0,Math.min(500,d.cameraCount),camera)
 c.restore()
}
function flightCamera(d,t){
 const journey=d.flight==="Journey",spin=d.flight==="Spiral",sweep=d.flight==="Sweep"
 const burst=(phase,width)=>Math.atan(width*Math.sin(phase))
 const yaw=journey?.14*burst(t*1.21,6):0
 const pitch=journey?.39*burst(t*1.58-.58,4):0
 const drift=sweep?1.1*t:0, angle=(d.aim?d.angle:90)*Math.PI/180
 const roll=d.twist*(spin?t*.8:journey?.58*burst((t-2.94)*1.04,9):0)
 const depth=journey?.18*t+.085*burst(t*1.34-1.67,6):(sweep||spin) ? .045*t : .48*t
 const a=roll+(d.aim&&!sweep?angle-Math.PI/2:0)
 return {cos:Math.cos(a),sin:Math.sin(a),depth,
   x:yaw+drift*Math.cos(angle),y:pitch+drift*Math.sin(angle)}
}
function starflight(c,d,t,w,h,bass,count,camera){
 const span=Math.hypot(w,h),clock=d.moveParticles?t*d.speed:0
 const pose=camera||(time=>flightCamera(d,time*d.speed))
 const now=pose(d.moveParticles?t:0)
 const exposure=d.streaks?d.trail*(camera ? .035 : .024+.062*bass*bass):0
 const prev=pose(t-exposure),mid=pose(t-exposure*.5)
 const palette=starColors[d.starPalette]||starColors.Starlight
 const power=d.customOpacity?d.opacity/100:.82
 const thickness=d.customSize?d.particleSize/2:1
 c.lineCap="round"
 // Wrap stars in camera space with a margin outside the visible rectangle.
 for(let i=1;i<=count*7;i++){
   const seed=fract(i*.754877666),speed=camera?1:.65+.68*seed
   const depth=fract(i*.569840291-now.depth*speed)
   const z=.13+.87*depth
   const x=fract(i*.438579021+now.x*speed)-.5
   const y=fract(i*.328146911+now.y*speed)-.5
   const jitter=d.turbulence?Math.sin(i+clock*2)*d.scatter:0
   const px=(x*now.cos-y*now.sin)*span/z+jitter
   const py=(x*now.sin+y*now.cos)*span/z
   if(Math.abs(px)>w*.56+50||Math.abs(py)>h*.56+50)continue
   const color=d.tint?d.particleColor:palette[i%7<3?0:1+(i%4)]
   if(d.glow)c.shadowColor=color
   c.strokeStyle=c.fillStyle=color
   c.globalAlpha=power*Math.min(1,depth*9,(1-depth)*9)*(.48+.5*seed)*(d.twinkle?.8+.2*Math.sin(i+t*2):1)
   const size=thickness*(.42+.78*seed)*(1.35-.55*z)*(1+.25*bass)
   c.lineWidth=size
   if(!exposure||!d.moveParticles){c.fillRect(px-size/2,py-size/2,size,size);continue}
   // Keep the previous projection on the same side of each wrap boundary.
   const project=cam=>{
     const u=x+(cam.x-now.x)*speed,v=y+(cam.y-now.y)*speed
     const k=span/Math.max(.06,z+.87*(now.depth-cam.depth)*speed)
     return [(u*cam.cos-v*cam.sin)*k+jitter,(u*cam.sin+v*cam.cos)*k]
   }
   const [ax,ay]=project(prev),[mx,my]=project(mid)
   const distance=Math.hypot(px-ax,py-ay)
   if(camera){
     // A fixed bright head and a short fading tail, only while the camera travels.
     c.fillRect(px-size/2,py-size/2,size,size)
     if(distance<1)continue
     const fraction=Math.min(1,32*d.trail/distance),alpha=c.globalAlpha
     let sx=px,sy=py
     for(let j=1;j<=3;j++){
       const f=fraction*j/3
       const tx=px+(ax-px)*f+4*f*(1-f)*(mx-(ax+px)/2)
       const ty=py+(ay-py)*f+4*f*(1-f)*(my-(ay+py)/2)
       c.globalAlpha=alpha*(.92-.24*j)
       c.beginPath();c.moveTo(sx,sy);c.lineTo(tx,ty);c.stroke()
       sx=tx;sy=ty
     }
   }
   else if(Math.abs(px-ax)+Math.abs(py-ay)<1)c.fillRect(px,py,size,size)
   else{
     c.beginPath();c.moveTo(ax,ay)
     c.quadraticCurveTo(2*mx-(ax+px)/2,2*my-(ay+py)/2,px,py);c.stroke()
   }
 }
}
export function weather(c,d,t,W,H,bass){
 if(!d.particles)return
 const mode=d.weather,flow=d.moveParticles?t*d.speed:0
 const angle=d.angle*Math.PI/180
 if(!d.react)bass=0
 c.save()
 if(d.orbit){
   c.rotate(t*d.rotation*Math.PI/180)
   W=H=Math.hypot(W,H)
 }
 const color=d.tint?d.particleColor:({Petals:"#ffb0c2",Sparks:"#ffcf63",Snow:"#fff",Sand:"#f5c37f",Embers:"#ff914a",Fireflies:"#eeff92"})[mode]||d.ink
 c.fillStyle=c.strokeStyle=color
 if(d.glow){c.shadowBlur=8+8*bass;c.shadowColor=color}
 const count=d.customDensity?Math.min(500,d.density):155
 if(mode==="Star trails"){
   starflight(c,d,t,W,H,bass,count)
   c.restore()
   return
 }
 for(let i=1;i<=count;i++){
   const z=fract(i*.54321), s=.5+z, phase=i*17.3, wave=Math.sin(phase+flow*s)
   let x=fract(i*.618034),y=fract(i*.37138),r=(.6+z*1.6)*(1+bass*.65),dx=0,dy=0
   const startX=x,startY=y
   switch(mode){
    case "Mist":x+=flow*s*.025;y+=wave*.06;r*=26;break
    case "Petals":x+=flow*.035+wave*.04;y+=flow*s*.08;r*=2;break
    case "Confetti":y+=flow*s*.17;x+=wave*.04;r*=1.8;break
    case "Sparks":y-=flow*s*.25;x+=wave*.01;dy=9*s;break
    case "Snow": x+=wave*.028; y+=flow*s*.09; r*=1.45;break
    case "Sand": x+=flow*s*.25;y=.6+.4*y+.06*wave;r*=.72;break
    case "Rain": y+=flow*s*.58;x-=flow*s*.12;dx=-4*s;dy=21*s;break
    case "Wind": x+=flow*s*.35;y+=wave*.05;dx=60*s;dy=wave*9;break
    case "Embers": y-=flow*s*.13;x+=.05*wave;dx=wave*3;dy=-6*s;break
    case "Fireflies":x+=.04*wave;y+=.06*Math.cos(phase+flow);break
    case "Stars": r*=.55+.45*wave;break
    case "Bubbles":y-=flow*s*.06;x+=wave*.02;r*=4;break
    default:y-=flow*s*.014;x+=wave*.01
   }
   if(d.aim){
     const distance=flow*s*Math.min(W,H)*.16
     x=startX+distance*Math.cos(angle)/W;y=startY+distance*Math.sin(angle)/H
     const len=Math.hypot(dx,dy)
     dx=len*Math.cos(angle);dy=len*Math.sin(angle)
   }
   if(d.turbulence){x+=wave*d.scatter/W;y+=Math.cos(flow+phase)*d.scatter/H}
   x=W*(fract(x)-.5);y=H*(fract(y)-.5)
   if(d.customSize)r*=d.particleSize/2
   c.globalAlpha=(d.customOpacity?d.opacity/100:mode==="Mist"?.045:mode==="Wind"?.26:.68)*(d.twinkle?.2+.8*wave**2:1)
   if(mode==="Confetti"&&!d.tint)c.fillStyle="hsl("+i*137.5+" 90% 70%)"
   c.beginPath()
   if(mode==="Confetti"||mode==="Petals"){
     c.save();c.translate(x,y);c.rotate(phase+flow*s)
     if(mode==="Petals"){c.ellipse(0,0,r,r*.44,0,0,Math.PI*2);c.fill()}
     else c.fillRect(-r,-r*.4,r*2,r*.8)
     c.restore()
   }else if(dx||dy){c.lineWidth=r*.55;c.moveTo(x,y);c.quadraticCurveTo(x+dx*.5,y+dy*1.3,x+dx,y+dy);c.stroke()}
   else {c.arc(x,y,r,0,Math.PI*2);if(mode==="Bubbles")c.stroke();else c.fill()}
 }
 c.restore()
}

export async function openMotion(file){
 if(/\.gif$/i.test(file.name)){
   if(!window.ImageDecoder)throw Error("Animated GIF requires a recent WebView2.")
   const decoder=new ImageDecoder({data:await file.arrayBuffer(),type:"image/gif",preferAnimation:true})
   try{
    await decoder.tracks.ready
    const ends=[];let length=0
    for(let i=0;i<decoder.tracks.selectedTrack.frameCount;i++){
      const {image}=await decoder.decode({frameIndex:i})
      length+=Math.max(.02,(image.duration||100000)/1e6);ends.push(length);image.close()
    }
    let index=-1,frame
    return {name:file.name,close(){frame?.close();decoder.close()},async at(t){
      const next=ends.findIndex(e=>e>t%length)
      if(index!==next){
       const {image}=await decoder.decode({frameIndex:next})
       frame?.close();frame=image;index=next
      }
      return frame
    }}
   }catch(e){decoder.close();throw e}
 }
 const video=document.createElement("video"),url=URL.createObjectURL(file)
 video.muted=true;video.preload="auto";video.loop=true;video.playsInline=true
 function wait(event){
   return new Promise((ok,fail)=>{
    const finish=err=>{clearTimeout(timer);video[event]=video.onerror=null;err?fail(Error("Cannot decode background. Try H.264 MP4 or VP9 WebM.")):ok()}
    const timer=setTimeout(()=>finish(true),15000)
    video[event]=()=>finish(false);video.onerror=()=>finish(true)
   })
 }
 const close=()=>{video.removeAttribute("src");video.load();URL.revokeObjectURL(url)}
 try{
   const ready=wait("onloadeddata");video.src=url;await ready
   if(!Number.isFinite(video.duration)||!video.duration)throw Error("Background needs a finite video duration")
   return {name:file.name,close,
    pause(){video.pause()},
    preview(t,rate){
      const delta=syncDrift(video.currentTime,t,video.duration)
      // Leave the decoder running between frames. Only scrub after a jump.
      if(!video.seeking&&Math.abs(delta)>.28)video.currentTime=t%video.duration
      const corrected=rate*(Math.abs(delta)>.05?1+Math.sign(delta)*.04:1)
      if(Math.abs(video.playbackRate-corrected)>.001)video.playbackRate=corrected
      if(video.paused)video.play().catch(()=>{})
      return video.readyState>=2?video:null
    },
    async at(t){
     video.pause()
     if(video.seeking)await wait("onseeked")
     const target=t%video.duration
     if(Math.abs(target-video.currentTime)>.0001){const done=wait("onseeked");video.currentTime=target;await done}
     return video
   }}
 }catch(e){close();throw e}
}

// A scrub, option change and export can all request the same decoder.
export function serialize(media){
 let last=Promise.resolve()
 return {...media,at(t){const result=last.then(()=>media.at(t));last=result.catch(()=>{});return result},close(){last.then(()=>media.close())}}
}


// Signed shortest distance across a loop boundary.
export function syncDrift(actual,time,duration){
 const diff=time%duration-actual
 return diff-Math.round(diff/duration)*duration
}

// Unit vectors on a stationary sphere. Only the camera basis changes.
// A second, tilted population gives the eye a continuous landmark during turns.
const skyStars=Array.from({length:8000},(_,i)=>{
 const hash=k=>fract(Math.sin((i+1)*k)*43758.5453)
 const a=hash(73.193)*Math.PI*2,belt=i%3===0
 const y=belt?(hash(27.251)+hash(4.18)-1)*.18:hash(12.9898)*2-1
 const r=Math.sqrt(1-y*y),x=r*Math.cos(a),z=r*Math.sin(a)
 return {x:belt?.8*x-.6*y:x,y:belt?.6*x+.8*y:y,z,belt,size:.5+hash(77.35)**4*2.3}
})
const tour=[[0,0],[.06,1],[-1,.28],[-.4,-.88],[.94,-.18],[.67,.78],[0,-1],[-1,-.12]]
export function skyPose(d,t,fft){
 const phase=fft&&d.cameraSync?songCamera(fft,d.eq,t,true):Math.max(0,t)/1.65
 const i=Math.floor(phase),u=phase-i,ease=u*u*(3-2*u)
 const [yaw,pitch]=tour[i%tour.length].map((a,k)=>a+(tour[(i+1)%tour.length][k]-a)*ease)
 const fixed={Left:[-1,0],Right:[1,0],Up:[0,1],Down:[0,-1],Forward:[0,0]}
 const [x,y]=fixed[d.skyView]||[yaw,pitch]
 const a=x*d.cameraPan*1.45,b=y*d.cameraZoom*1.25
 return {cy:Math.cos(a),sy:Math.sin(a),cp:Math.cos(b),sp:Math.sin(b)}
}
export function renderSky(c,d,t,w,h,fft){
 const now=skyPose(d,t,fft),prev=skyPose(d,t-.024*d.cameraTrail,fft)
 const focal=Math.max(w,h)/2/Math.tan(Math.max(35,Math.min(120,d.skyFov))*Math.PI/360)
 const palette=starColors[d.cameraPalette]||starColors.Starlight
 c.save()
 if(d.skyHorizon&&now.cp>.001){
   const y=focal*now.sp/now.cp
   if(Math.abs(y)<h*.5+125){
     const glow=c.createLinearGradient(0,y-125,0,y+125)
     glow.addColorStop(0,"transparent");glow.addColorStop(.5,d.color);glow.addColorStop(1,"transparent")
     c.fillStyle=glow;c.globalAlpha=.19;c.fillRect(-w/2,y-125,w,250)
   }
 }
 c.globalAlpha=d.cameraOpacity/100
 if(d.cameraGlow)c.shadowBlur=5*c.canvas.width/w
 c.lineCap="round"
 for(let i=0;i<Math.min(8000,d.cameraCount*16);i++){
   const {x,y,z,belt,size}=skyStars[i]
   if(belt&&!d.skyBelt)continue
   const forward=x*now.sy+z*now.cy,depth=forward*now.cp+y*now.sp
   if(depth<=.01)continue
   const px=focal*(x*now.cy-z*now.sy)/depth,py=focal*(forward*now.sp-y*now.cp)/depth
   if(Math.abs(px)>w/2+10||Math.abs(py)>h/2+10)continue
   const color=d.cameraTint?d.color:palette[i%palette.length]
   c.fillStyle=c.strokeStyle=color
   if(d.cameraGlow)c.shadowColor=color
   const radius=size*d.cameraSize
   c.fillRect(px-radius/2,py-radius/2,radius,radius)
   if(!d.cameraTrail)continue
   const f=x*prev.sy+z*prev.cy,k=focal/Math.max(.05,f*prev.cp+y*prev.sp)
   const dx=k*(x*prev.cy-z*prev.sy)-px,dy=k*(f*prev.sp-y*prev.cp)-py
   const dist=Math.hypot(dx,dy)
   if(dist<1)continue
   const scale=Math.min(1,28*d.cameraTrail/dist)
   c.lineWidth=radius*.8;c.globalAlpha=d.cameraOpacity/220
   c.beginPath();c.moveTo(px,py);c.lineTo(px+dx*scale,py+dy*scale);c.stroke()
   c.globalAlpha=d.cameraOpacity/100
 }
 c.restore()
}
