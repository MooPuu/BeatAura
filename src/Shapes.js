const sides={Triangle:3,Diamond:4,Square:4,Pentagon:5,Hexagon:6,Octagon:8}
export const shapes=["Circle",...Object.keys(sides),"Oval","Flower","Starburst","Clover"]
export const frames=["Disc","Vinyl",...shapes.slice(1),"Outline","None"]
export const finishes=["Glow","Shadow","Frosted","Flat","Chrome","Brass","Holographic","Midnight","Glass","Dashed","Double rim","Wireframe"]
export function radius(shape,a){
 const n=sides[shape]
 if(n){
   const step=Math.PI*2/n,dir=shape==="Square"?a:a+Math.PI/2-step/2
   return Math.cos(step/2)/Math.cos(dir-Math.round(dir/step)*step)
 }
 switch(shape){
   case "Oval":return 1/Math.hypot(Math.cos(a)/1.18,Math.sin(a)/.78)
   case "Flower":return .9+.1*Math.cos(6*a)
   case "Clover":return .87+.13*Math.cos(4*a)
   case "Starburst":return .76+.24*Math.abs((a*12/Math.PI)%2-1)
   default:return 1
 }
}
export function outline(c,shape,r){
 c.beginPath()
 if(shape==="Square")c.roundRect(-r*.8,-r*.8,r*1.6,r*1.6,r*.16)
 else if(!shapes.includes(shape)||shape==="Circle")c.arc(0,0,r,0,Math.PI*2)
 else{
   for(let j=0;j<240;j++){
     const a=j*Math.PI/120,dist=r*radius(shape,a)
     c.lineTo(dist*Math.cos(a),dist*Math.sin(a))
   }
   c.closePath()
 }
}
export function finish(c,d,r,t){
 const stops={
 Chrome:["#222834","#edf5ff","#65768d","#13171e","#c0d4e8"],
 Brass:["#693207","#fbd578","#8d4c15","#ffe6a5"],
 Holographic:["#95f7fa","#ae76fe","#ff9bcf","#a0f8be","#867eff"],
 Midnight:["#313650","#151629","#07080e"]
 }[d.finish]
 if(stops){
   const a=d.finish==="Holographic"?t*.6:.7,x=Math.cos(a)*r,y=Math.sin(a)*r
   const g=c.createLinearGradient(-x,-y,x,y)
   stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
   return g
 }
 return ({Frosted:"#ddddff30",Glass:"#e9faff20"})[d.finish]||d.frameColor
}
