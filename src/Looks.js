// Each row specifies palette, spectrum, frame, finish, particle preset,
// backdrop, spin, and individual overrides. A dash leaves the layer off.
export const collections = {
  Space: [
    ["Event horizon","040409 451724 ff9150","Radar","Disc","Double rim","Galaxy spin","Eclipse",-22,{ringShape:"Oval",size:.65}],
    ["Plasma jet","020620 073551 59edff","Starflight","Diamond","Wireframe","-","Tunnel",9,{cameraOverlay:"Ribbon",cameraPalette:"Ice",cameraZoom:1.8}],
    ["Red dwarf","10020a 701220 f85c55","Starflight","-","Flat","-","Sun",0,{cameraPalette:"Solar",cameraRoll:-1.4,cameraPan:.45}],
    ["Cosmic dust","070516 322961 fca7ff","Waves","-","Flat","Slow orbit","Hills",0,{grain:true,reach:.6}],
    ["Gravity well","020410 112850 ddd3ff","Orbit","Oval","Glass","Star trails","Eclipse",-11,{ringShape:"Oval",ringMirror:true}],
    ["Ice runway","000923 22539a a5ffff","Starflight","-","Flat","-","Grid",0,{cameraPalette:"Ice",cameraOverlay:"Bars",cameraRoll:0}],
    ["Moon station","080f21 233142 e0ecff","Dots","Octagon","Chrome","Meteor shower","None",5,{ringShape:"Octagon",symbol:"Bars"}],
    ["Supernova","180b31 a93074 fff1ab","Petals","Starburst","Glow","Hyperdrive","Rays",16,{centerBeat:true,size:.62}],
    ["Nebula sail","030c21 17695d b791ff","Starflight","Triangle","Holographic","Sunlit fog","None",-6,{cameraPalette:"Aurora",cameraSpeed:.55}],
    ["Satellite","060911 183649 83ffc4","Radar","-","Flat","Slow orbit","Scope",20,{ringMirror:true,thickness:.65}]
  ],
  Arcade: [
    ["Outrun","210929 7e215b 4dfffb","Blocks","-","Flat","-","Grid",0,{reach:1.6}],
    ["Insert coin","10120c 3a4906 d2ff40","Dots","Square","Dashed","Rising sparks","Pixels",0,{ringShape:"Square",symbol:"Bolt"}],
    ["Power up","23042c 91006d ffe943","Orbit","Starburst","Flat","Club confetti","Rays",22,{symbol:"Star",ringShape:"Starburst"}],
    ["CRT green","000801 123321 5bff75","Twin","-","Flat","-","Scanlines",0,{grain:true,thickness:.65}],
    ["Synth canyon","080734 432bb1 ff529c","Waves","Triangle","Wireframe","Wind tunnel","Grid",0,{offset:-12}],
    ["Blue screen","061a7c 1035b5 fffefa","Bars","Square","Flat","-","Scanlines",0,{symbol:"Bars",size:.55}],
    ["Maze runner","0c0c1c 322050 ff9e12","Radar","Diamond","Glass","-","Tunnel",24,{ringShape:"Diamond"}],
    ["Pinball","280e14 6b2743 93ffff","Petals","Disc","Chrome","Club confetti","Pixels",-19,{symbol:"Bolt"}],
    ["Pixel sunset","41174e cb5035 ffd18f","Blocks","Hexagon","Midnight","-","Sun",0,{offset:-8,thickness:1.6}],
    ["Warp gate","10091e 380978 7affc2","Starflight","-","Flat","-","Tunnel",8,{cameraOverlay:"Dots",ringShape:"Square",cameraRoll:0}]
  ],
  Nature: [
    ["Pollen","102409 526a12 fde990","Petals","Flower","Brass","Drifting dust","Hills",7,{ringShape:"Flower"}],
    ["Pine mist","071b19 1e5146 9cdcca","Waves","-","Flat","Sunlit fog","Hills",0,{grain:true}],
    ["Coral fan","032234 086383 ff886e","Orbit","Clover","Glass","Underwater","Ripples",-10,{ringShape:"Clover"}],
    ["First snow","122238 527092 ecfcff","Dots","Diamond","Frosted","Soft snowfall","Hills",3,{ringShape:"Diamond"}],
    ["Cherry moon","361930 a04464 ffd6dd","Off","Disc","Shadow","Cherry breeze","Sun",0,{size:.68,offset:11}],
    ["Wildfire","170704 912808 ffb553","Bars","Triangle","Glow","Campfire","Hills",0,{symbol:"Bolt",centerBeat:true}],
    ["Monsoon","040c18 193850 a2d8eb","Twin","-","Flat","Sideways storm","Ripples",0,{vignette:65}],
    ["Mangrove","081c11 226130 b8ff81","Ribbon","Oval","Double rim","Summer night","None",-4,{ringShape:"Oval"}],
    ["Sirocco","371a0e a75722 fbd898","Radar","Pentagon","Brass","Sandstorm","Sun",12,{ringShape:"Pentagon"}],
    ["Tidal pool","032433 217678 8affdc","Waves","Outline","Wireframe","Underwater","Ripples",6,{size:.5,offset:-15}]
  ],
  Minimal: [
    ["Graphite line","090909 202020 f6f6f4","Waves","-","Flat","-","None",0,{thickness:.5}],
    ["Red stamp","cebe9f f8efd6 c82a16","Off","Square","Flat","-","Paper",0,{frameColor:"#bf291e",ink:"#201815",logoAngle:-10}],
    ["White noise","080809 15151a ffffff","Dots","-","Flat","-","None",2,{grain:true,thickness:.6,size:.5}],
    ["Bauhaus","dcb98a f7e4b4 113d84","Bars","Disc","Flat","-","Paper",0,{frameColor:"#be3916",ink:"#131722",offset:-10}],
    ["Thin air","070e14 12222f 88deed","Ribbon","None","Flat","-","None",0,{ringShape:"Triangle",thickness:.5}],
    ["Ink wash","a9b3ba e7e5d9 15252b","Twin","-","Flat","Sunlit fog","Paper",0,{ink:"#13191b",reach:.5}],
    ["Black label","030303 151515 d6be82","Off","Vinyl","Double rim","-","None",12,{size:1.55}],
    ["Folio","d5d2c4 f7faf1 101615","Blocks","None","Flat","-","Paper",0,{ink:"#101615",align:"left",captionY:18}],
    ["Plumb line","15111c 37304a d1caff","Dots","Triangle","Wireframe","-","Scope",0,{ringShape:"Triangle",thickness:.5}],
    ["Solo","070610 251534 f8bfed","Orbit","-","Flat","-","None",-5,{ringShape:"Oval",size:.38,reach:.45}]
  ],
  Club: [
    ["Laser room","07011e 3b1384 44fff2","Orbit","Hexagon","Holographic","-","Tunnel",28,{ringShape:"Hexagon"}],
    ["Hot wire","23000b 910328 ff5472","Ribbon","Starburst","Wireframe","Rising sparks","Scanlines",-30,{ringShape:"Starburst"}],
    ["Subwoofer","050507 22222b 95ff34","Twin","Vinyl","Midnight","-","Scope",35,{centerBeat:true,pulse:2}],
    ["Disco ball","140b23 6f3180 f0b5ff","Dots","Disc","Chrome","Club confetti","Rays",24,{size:.77}],
    ["Basement","080605 482b18 f68e38","Blocks","-","Flat","Campfire","Scanlines",0,{reach:1.8}],
    ["Pulse tunnel","0a0327 182c83 a18aff","Radar","Octagon","Dashed","Hyperdrive","Tunnel",-24,{ringShape:"Octagon"}],
    ["Acid house","031604 365a12 e7ff39","Petals","Clover","Flat","-","Pixels",32,{ringShape:"Clover",symbol:"Bolt"}],
    ["Stereo crush","1c0212 74196a 37ebff","Twin","Diamond","Wireframe","Sideways storm","Grid",0,{thickness:1.5}],
    ["UV garden","120023 381576 f343ff","Ribbon","Flower","Glass","Summer night","Ripples",19,{ringShape:"Flower"}],
    ["Encore","210815 c20a41 ffdf91","Bars","Starburst","Brass","Golden vortex","Rays",-15,{symbol:"Star"}]
  ],
  Cinema: [
    ["Noir","020306 232a33 e0e1de","Off","None","Flat","Sideways storm","Cinema",0,{spacing:12}],
    ["Dust bowl","31150b 99542e ffd599","Waves","-","Flat","Sandstorm","Cinema",0,{reach:.45}],
    ["The signal","030a10 123242 f64d43","Radar","-","Flat","Sunlit fog","Scope",-12,{ringShape:"Square"}],
    ["Cloud atlas","121632 4a4984 b4dfff","Starflight","-","Flat","Sunlit fog","Cinema",0,{cameraSpeed:.4}],
    ["Black sun","180708 6f1715 ff9656","Off","Disc","Shadow","Campfire","Eclipse",0,{size:1.35,frameColor:"#080505"}],
    ["Old reel","25190e 654b30 f9dfa4","Dots","Vinyl","Brass","Drifting dust","Cinema",7,{thickness:.55}],
    ["Deep focus","061e28 104359 73f1ff","Ribbon","Outline","Glass","Slow orbit","Cinema",-4,{ringShape:"Oval"}],
    ["Last train","0d0d16 372d52 f07545","Bars","-","Flat","Wind tunnel","Hills",0,{captionY:20}],
    ["Intermission","310410 8b1831 f8da89","Petals","Octagon","Double rim","Drifting dust","Rays",3,{ringShape:"Octagon"}],
    ["Arctic echo","0b1725 2e4969 d8f1ff","Twin","-","Flat","Soft snowfall","Cinema",0,{thickness:.5}]
  ],
  Geometry: [
    ["Prism","090a25 322559 81f6ff","Orbit","Triangle","Holographic","-","Rays",8,{ringShape:"Triangle"}],
    ["Blueprint","042453 12539b b6e9ff","Dots","Pentagon","Wireframe","-","Scope",0,{ringShape:"Pentagon"}],
    ["Kaleidoscope","220824 952660 fbd486","Petals","Starburst","Glass","-","Ripples",-21,{ringShape:"Flower"}],
    ["Honeycomb","271a03 875b0b ffd14b","Ribbon","Hexagon","Brass","Drifting dust","Pixels",14,{ringShape:"Hexagon"}],
    ["Crosshair","000b0c 0c3937 77ffd0","Radar","Square","Wireframe","-","Scope",6,{ringShape:"Diamond"}],
    ["Carbon","030506 262b30 e1f5ff","Blocks","Octagon","Chrome","-","Tunnel",0,{symbol:"Bars"}],
    ["Fold","cfc4bb f0e4d9 92223a","Waves","Diamond","Flat","-","Paper",0,{ink:"#2e1a23",offset:-12}],
    ["Infinity","110b2e 4c2377 e5a3ff","Orbit","Oval","Dashed","Slow orbit","Ripples",-14,{ringShape:"Oval"}],
    ["Mandala","2a0b08 912815 f9aa75","Petals","Flower","Wireframe","Golden vortex","Rays",13,{ringShape:"Clover"}],
    ["Vector","090822 302593 43ffe9","Twin","Triangle","Glass","-","Tunnel",0,{symbol:"Bolt"}]
  ],
  Vinyl: [
    ["Blue note","061329 193c69 94caff","Bars","Vinyl","Double rim","Drifting dust","None",13,{captionY:14}],
    ["Velvet rope","20031a 740d46 f6bd74","Ribbon","Vinyl","Brass","-","Cinema",-9,{ringShape:"Hexagon"}],
    ["Golden oldies","31210d 93612e ffd783","Off","Vinyl","Brass","Golden vortex","Rays",20,{size:1.32}],
    ["Dub plate","051f19 176140 ffc24c","Blocks","Vinyl","Shadow","-","Grid",-13,{symbol:"Bars"}],
    ["Sunday spin","bb936c ffde96 892e1f","Dots","Vinyl","Flat","-","Paper",8,{ink:"#321009",frameColor:"#df9651"}],
    ["B side","0a0a0a 303030 f2eee8","Twin","Vinyl","Chrome","-","Scanlines",-20,{ringOpacity:55}],
    ["Jukebox","280a11 a71735 72fff3","Orbit","Vinyl","Glow","Club confetti","Pixels",25,{ringShape:"Starburst"}],
    ["Purple wax","18082f 571993 ea9aff","Petals","Vinyl","Holographic","-","Ripples",11,{ringShape:"Flower"}],
    ["Lo-fi cafe","1c1417 514348 f6be9f","Waves","Vinyl","Flat","Sideways storm","None",5,{size:.72,offset:-11}],
    ["Radio dial","161410 473721 f6914a","Radar","Vinyl","Dashed","-","Scope",-18,{size:.8}]
  ]
}

export function buildLooks(presets){
 const result={}
 for(const [group,rows] of Object.entries(collections)){
   for(const [name,palette,style,shape,finish,weather,scene,spin,options] of rows){
     const [base,halo,color]=palette.split(" ").map(hex=>"#"+hex)
     const club=group==="Club",film=group==="Cinema"
     result[name]={base,halo,color,style,finish,spin,scene,fx:0,ink:"#fff9f1",
       shape:shape==="-"?"None":shape,showCenter:shape!=="-",particles:weather!=="-",
       grain:film||scene==="Paper"||group==="Vinyl",drift:group==="Nature",
       font:film||group==="Vinyl"?"Classic":["Arcade","Geometry"].includes(group)?"Mono":"Wide",
       textShadow:film,uppercase:club||group==="Arcade",vignette:film?55:0,
       captionY:scene==="Cinema"?78:0,rotate:group==="Vinyl",
       ringGlow:club,centerBeat:club,glowStrength:club?32:18,
       ...presets[weather],...options}
   }
 }
 return result
}

export const scenes=["None","Grid","Tunnel","Sun","Eclipse","Rays","Scope","Ripples","Hills","Scanlines","Pixels","Paper","Cinema"]
// The canvas origin is the center. Keep the composition independent of export size.
export function drawScene(c,d,w,h,t,bass){
 const mode=d.scene
 if(!mode||mode==="None")return
 const R=Math.hypot(w,h)/2,pi=Math.PI
 c.save()
 c.fillStyle=c.strokeStyle=d.color
 c.globalAlpha=.22+.1*bass
 c.lineWidth=2
 function line(x,y,u,v){c.moveTo(x,y);c.lineTo(u,v)}
 c.beginPath()
 switch(mode){
   case "Grid":
     for(let i=-14;i<=14;i++)line(0,0,i*w/10,h/2)
     for(let i=0;i<14;i++){
       const y=h/2*((i+t*.65)%14/14)**2
       line(-w/2,y,w/2,y)
     }
     break
   case "Tunnel":
     for(let i=0;i<13;i++){
       const scale=((i+t*.55)%13/13)**2
       c.rect(-w*scale/2,-h*scale/2,w*scale,h*scale)
     }
     break
   case "Sun":
   case "Eclipse":{
     const r=205+12*bass
     c.globalAlpha=.8
     c.arc(0,-55,r,0,2*pi);c.fill()
     if(mode==="Sun"){
       c.clip();c.fillStyle=d.base
       for(let i=0;i<13;i++)c.fillRect(-r,-80+i*20,2*r,2+i)
     }else{
       c.fillStyle="#010106";c.beginPath();c.arc(13,-59,r-8,0,2*pi);c.fill()
     }
     c.beginPath()
     break
   }
   case "Rays":
     c.rotate(t*.055)
     for(let i=0;i<24;i++){
       c.rotate(pi/12);c.moveTo(0,0);c.lineTo(R,0);c.lineTo(R,R*.11);c.closePath()
     }
     c.fill();break
   case "Scope":
     line(-w/2,0,w/2,0);line(0,-h/2,0,h/2)
     for(let i=1;i<=5;i++){
       c.moveTo(i*66,0);c.arc(0,0,i*66,0,pi*2)
     }
     for(let i=0;i<120;i++){c.rotate(pi/60);line(330,0,i%5?336:350,0)}
     break
   case "Ripples":
     for(let i=0;i<16;i++){
       const r=1+((i+t*.75)%16)*R/16
       c.moveTo(r,0);c.ellipse(0,0,r,r*.68,0,0,pi*2)
     }
     break
   case "Hills":
     for(let i=0;i<5;i++){
       c.beginPath();c.moveTo(-w/2,h/2)
       for(let j=0;j<=100;j++){
         const x=j/100,a=x*8+i*5+t*.1
         c.lineTo((x-.5)*w,h*(.03+i*.09+.068*Math.sin(a)+.025*Math.cos(3*a)))
       }
       c.lineTo(w/2,h/2);c.fillStyle=i%2?d.base:"#030410";c.globalAlpha=.5;c.fill()
     }
     break
   case "Scanlines":
     c.globalAlpha=.13
     for(let y=-h/2;y<h/2;y+=7)line(-w/2,y,w/2,y)
     break
   case "Pixels":
     for(let i=0;i<180;i++){
       c.globalAlpha=.09+.075*Math.sin(t*2+i)
       c.fillRect(Math.floor((i*.618%1-.5)*w/32)*32,Math.floor((i*.414%1-.5)*h/32)*32,29,29)
     }
     break
   case "Paper":
     c.globalAlpha=.8;c.fillStyle=d.base;c.fillRect(-w/2,-h/2,w,h)
     c.globalAlpha=.42;c.strokeRect(-w*.47,-h*.46,w*.94,h*.92)
     break
   case "Cinema":
     c.globalAlpha=1;c.fillStyle="#000"
     for(const y of [-h*.5,h*.39])c.fillRect(-w/2,y,w,h*.11)
     break
 }
 c.stroke()
 c.restore()
}
