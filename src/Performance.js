// Auto uses physical RAM and dedicated NVIDIA memory. Shared graphics memory
// counts toward system RAM, so integrated graphics use the CPU path.
export function performanceProfile(sys,choice="Auto"){
  const ram=Number(sys.ram)||0
  const vram=Number(sys.vram)||0
  const tier=choice!=="Auto"?choice:
    !ram?"Full":ram<6?"4 GB":ram<10?"8 GB":ram<14?"12 GB":
    vram>=8192||ram>=24?"Full":"12 GB"
  const settings={
    "4 GB":{threads:2,preview:480,fps:15,duration:6},
    "8 GB":{threads:3,preview:720,fps:24,duration:10},
    "12 GB":{threads:4,preview:960,fps:30,duration:15}
  }
  const limits=settings[tier]
  if(!limits)return {tier:"Full",threads:0,preview:1280,fps:0,duration:0}
  return {...limits,tier,threads:Math.min(limits.threads,sys.cores||limits.threads)}
}

export function laptopDraft(d,profile){
  if(!profile?.duration)return d
  return {...d,duration:Math.min(d.duration,profile.duration),batch:1,tiled:true,codes:false}
}
