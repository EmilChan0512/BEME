'use strict'
// One set of portraits across rewards, deployment, wave forecast and recap.
// Render once with the actual game meshes (including the depth buffer). Camera
// changes here are temporary and never touch the scene's WebGL frame.
const Seals=(()=>{
 const cache=new Map()
 const titles={rail:'双弩',mortar:'抛石台',mage:'法师',core:'星核',wall:'折墙'}
 const path={
  power:'M11 16 22 5l4.8-1-1 5L15 20m-4-5 5 5M6 14l12 12M11 19l-6 6-1 3 3-1 6-6M6 14l-1 2m13 10-2 1',
  magic:'M15 2l2.7 9 8.3 3-8.3 3L15 27l-2.9-10L4 14l8.1-3Z M25 2v6m-3-3h6M24 21v8m-4-4h8',
  haste:'M3 6l10 10L3 26m12-20 10 10-10 10M3 12l4 4-4 4m12-8 4 4-4 4',
  health:'M16 27C2 18 2 13 3 9c2-6 9-6 13-1 4-5 11-5 13 1 1 4 1 9-13 18ZM11 15h10m-5-5v10',
  armor:'M16 2c3 3 8 4 11 4v8c0 7-4 12-11 16C9 26 5 21 5 14V6c3 0 8-1 11-4ZM16 7v18M11 14h10',
  area:'M9 16a7 4 0 1 0 14 0 7 4 0 1 0-14 0ZM16 10V2m-3 3 3-3 3 3M16 22v8m-3-3 3 3 3-3M5 16H1l3-3m-3 3 3 3m23-3h4l-3-3m3 3-3 3M8 8l-3-3m19 3 3-3M8 24l-3 3m19-3 3 3',
  back:'M15 6 5 16l10 10M5 16h23',
  refresh:'M26 15A10 10 0 1 0 24 23M26 6v9h-9',
  swap:'M4 9h24l-5-5M28 23H4l5 5',
  shuffle:'M3 8h4c6 0 11 16 17 16h5l-5 5M3 24h4c2 0 3-1 5-4m8-9c2-2 3-3 5-3h4l-5-5',
  info:'M16 29a13 13 0 1 1 .01 0M14 14h2v9m-2 0h5M16 9v.5',
  close:'M7 7l18 18M7 25 25 7',
  more:'M6 16h20M16 6v20',
  done:'M5 17l7 7L27 8',
  range:'M27 16a11 11 0 1 1-11-11M16 1v7m0 16v7M1 16h7m16 0h7M16 16 28 4m0 7V4h-7',
  pause:'M11 6v20m10-20v20',
  cards:'M10 6h12v20H10ZM7 9 2 11l5 14m18-16 5 2-5 14m-9-13v8m-3-4h6',
  fallen:'M5 19 3 11 6 5l10-2 10 2 3 6-2 8-6 3v6H11v-6ZM9 12l4 2-1 3-4-1Zm14 0-4 2 1 3 4-1ZM16 23v5',
  fit:'M11 5h-6v6M5 21v6h6M21 27h6v-6m0-10V5h-6M16 10v12m-6-6h12',
  time:'M27 16a11 11 0 1 1-22 0 11 11 0 0 1 22 0M16 9v7l5 3',
  play:'M9 5 26 16 9 27Z',
  skip:'M6 6 22 16 6 26ZM26 6v20',
  move:'M4 16h24m-6-6 6 6-6 6m-12 0-6-6 6-6M16 4v24M10 10l6-6 6 6M10 22l6 6 6-6',
  sound:'M3 12h5l7-6v20l-7-6H3Zm17-2c4 4 4 8 0 12m4-16c6 6 6 14 0 20',
  mute:'M3 12h5l7-6v20l-7-6H3Zm17 0 9 8m-9 0 9-8'
 }
 function icon(k){
  return '<svg class="glyph g-'+k+'" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"><path d="'+path[k]+'"/></svg>'
 }
 function portrait(k){
  if(cache.has(k))return cache.get(k)
  const old=[A,B,C,V,cx,cy,S,materials]
  const tile=document.createElement('canvas'),side=192
  tile.width=tile.height=side
  try{
   const s=Crossing.prepare(Crossing.fresh())
   const t=Bridge.on(s,k)
   const yaw=k==='wall'?1.03:.48
   useMaterials(Orrery.skin)
   A=cos(yaw);B=sin(yaw);C=.44;V=Math.sqrt(1-C*C);cx=cy=0;S=49
   if(k==='mage')Guardians.model(s,1.28)
   else if(k==='core')arenaUI.objective(s,1.15)
   else if(k==='wall')Foundry.wall(t,s)
   else if(t)Foundry.tower({...t,strikes:1,aim:-1.25},s,1)
   else Adversary.body({...s.lab.foes[k],x:0,y:0,id:1,heading:.84,entry:0,roll:.22,k},.64,false)
   shadows.n=0
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
   for(const {data,n} of [faces,lines])for(let i=0;i<n;i+=6){
    x0=Math.min(x0,data[i]);x1=Math.max(x1,data[i])
    y0=Math.min(y0,data[i+1]);y1=Math.max(y1,data[i+1])
   }
   const scale=(side-8)/Math.max(1,x1-x0,y1-y0)
   for(const {data,n} of [faces,lines])for(let i=0;i<n;i+=6){
    data[i]=side/2+(data[i]-(x0+x1)/2)*scale
    data[i+1]=side/2+(data[i+1]-(y0+y1)/2)*scale
   }
   const target=tile.getContext('2d')
   const surface=flushSoftware(faces.n,target,side,side)
   for(let i=0;i<surface.depth.length;i++)if(surface.depth[i]===-64)surface.rgba[i]=0
   target.putImageData(surface.image,0,0)
   cache.set(k,tile.toDataURL())
   return cache.get(k)
  }finally{
   shadows.n=faces.n=lines.n=0
   ;[A,B,C,V,cx,cy,S]=old
   useMaterials(old[7])
  }
 }
 function face(k){
  const custom=presentation.face?.(k)
  if(custom!=null)return custom
  if(k==='mage')return '<span class="seal" data-unit="mage" aria-hidden="true"></span>'
  return '<span class="seal" data-unit="'+k+'" aria-hidden="true"><img draggable="false" alt="" src="'+portrait(k)+'"></span>'
 }
 return {icon,face,titles}
})()
