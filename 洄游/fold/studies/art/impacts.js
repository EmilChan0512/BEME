'use strict'
// Combat presentation only. Reactions are attached to the live victim. Neither
// the save, the physics body nor the independent measurement runs inherit them.
const Impacts=(()=>{
 const arenas=new WeakMap()
 const heavy=new Set(['nova','quake','verdict','mortar','impact','shatter','shard'])
 const ice=new Set(['shard','shatter','winter','lance'])
 const pulse=new Set(['bleed','burnDamage','bleedDamage'])
 const palette={nova:'#ffb04c',prism:'#d0abff',vortex:'#c098ff',rail:'#89fff8',pod:'#89fff8',saw:'#ff8057',
  finish:'#65ffbb',pierce:'#65ffbb',wound:'#ff6371',dance:'#ff6371',cull:'#ff6371',verdict:'#ffe57d'}
 function hit(s,e,oldHP,t,source,contact){
  const kind=contact?.kind||source||t?.k||'collision'
  const damage=oldHP-e.hp
  const dot=pulse.has(kind)
  // Do not strobe from every bleeding tick, or let tiny pile contacts cancel
  // the recoil from a real hit. A killing tick still fractures the victim.
  if(e.hp&&(dot||kind==='collisionDamage'&&damage<3))return
  let records=arenas.get(s)
  if(!records){records=new Map();arenas.set(s,records)}
  const past=records.get(e.id)
  const origin=contact?.origin||t
  const slam=heavy.has(kind)
  const power=clamp(.32+Math.sqrt(damage/e.max)*.9+Math.min(1,damage/60)*.28+(slam?.21:0),.35,1.34)
  const resistance=clamp(Pile.mass(s,e),.5,3)
  const force=clamp(power/resistance,.20,1.42)
  const hue=ice.has(kind)?'#83eaff':palette[kind]||(t===s.hero?Orrery.style(t.role).color:'#ffc870')
  const locked=e.iced||e.frostUntil>s.t||e.pinned>s.t
  const angle=e.id*2.4+s.t*.09
  let dx=e.x-(origin?.x??e.x),dy=e.y-(origin?.y??e.y)
  if(kind==='vortex'){dx=-dx;dy=-dy}
  const len=Math.hypot(dx,dy)
  if(len<.22||kind==='verdict'){
   // Bodies caught at the precise centre of a vortex need distinct normals.
   dx=cos(angle);dy=sin(angle)
  }else{dx/=len;dy/=len}
  const trail=past&&s.t-past.at<.24?Math.max(past.trail,oldHP/e.max):oldHP/e.max
  const r={e,kind,at:s.t,trail,dx,dy,locked,force,hue,slam,
   x:e.x,y:e.y,z:Dynamics.center(e),dead:!e.hp}
  records.set(e.id,r)
 }
 const current=(s,e)=>{
  const r=arenas.get(s)?.get(e.id)
  return r?.e===e?r:null
 }
 const lit=(s,e)=>{
  const r=current(s,e)
  return r&&s.t-r.at<(r.slam?.078:.095)
 }
 // Contact, spring-back, then a small counter-rotation. All offsets are in
 // lane units. The animation clock is the one also used for single-stepping.
 function movement(s,r){
  const e=r.e,t=s.t-r.at
  if(t<0||t>=.46)return null
  const f=r.force,slam=r.slam
  const travel=clamp((t-(slam?.034:0))/(slam?.35:.315))
  const jolt=sin(Math.PI*Math.sqrt(travel))*(1-.25*travel)
  const fall=clamp((t-.24)/.22)
  const bounce=sin(Math.PI*fall)*(1-fall)
  const swing=jolt-.23*bounce
  const press=clamp(1-t/(slam?.116:.086))
  const fixed=r.locked?.14:e.support?.38:e.flight?.46:1
  const shift=(slam?.392:.382)*f*swing*fixed
  const squash=(press*(slam?.298:.16)-.113*jolt+.064*bounce)*f*(r.locked?.4:1)
  const hop=e.air||e.flight||e.support?0:sin(Math.PI*clamp((t-.033)/(slam?.285:.218)))
  const rise=hop*(slam?.395:.142)*f*fixed
  const turn=swing*f*(slam?.55:.41)*fixed
  return {x:r.dx*shift,y:r.dy*shift,z:rise-e.r*squash,turn,squash}
 }
 function shadow(s,e){
  const r=current(s,e),v=r&&movement(s,r)
  const z=(e.air?1.36:0)+e.z
  return v?{x:e.x+v.x,y:e.y+v.y,z:z+Math.max(0,v.z)}:{x:e.x,y:e.y,z}
 }
 function pose(s,e,pivot){
  const r=current(s,e),v=r&&movement(s,r)
  if(!v)return pivot
  const p=joint(pivot,0,0,0,0,-r.dy*v.turn,r.dx*v.turn)
  p[0]+=v.x;p[1]+=v.y;p[2]+=v.z
  return scaled(p,1+.39*v.squash,1+.39*v.squash,1-v.squash)
 }
 // Keep weapon rays, selection and hit tests on the same moving silhouette.
 function screen(s,e,height=0){
  const r=s.pile&&current(s,e),v=r&&r.e===e&&movement(s,r)
  if(!v)return screenPt(e,height)
  return project(e.x+v.x,e.y+v.y,e.z+height+v.z+(e.bob||0))
 }
 function endpoint(s,id,fallback){
  const r=id&&arenas.get(s)?.get(id)
  if(!r||r.dead||!r.e.hp)return screenPt(fallback)
  return screen(s,r.e,Dynamics.center(r.e)-r.e.z)
 }
 // Fracture in world space. Chips inherit the strike direction and travel
 // under gravity, so the walls and the surviving units occlude them normally.
 function shards(s){
  const records=arenas.get(s)
  if(!records||s.phase!=='fight')return
  let budget=110
  for(const [id,r] of records){
   const age=s.t-r.at
   if(age>.84){records.delete(id);continue}
   if(!r.dead||age>.54||budget<=0)continue
   const e=r.e,weight=e.heavy?.79:1,scale=clamp(e.r,.28,.84)
   const count=e.heavy?10:6
   for(let j=0;j<count;j++){
    budget--
    const a=j*2.4+e.id*1.3,side=sin(a),front=cos(a)
    const speed=(r.slam?3.31:2.64)*weight*r.force
    const drift=age*speed,spread=scale*.44+age*(1.11+.31*(j%4))
    const x=r.x+drift*r.dx+spread*front,y=r.y+drift*r.dy+spread*side
    const z0=r.z+scale*.24*sin(a*4),vz=(1.48+j%3*1.47)*weight
    const z=z0+age*(vz-12.6*age)
    const fall=clamp(1-(age-.15)/.39)
    const w=scale*(.674-.095*(j%4))*fall
    if(z<-.32||w<.025)continue
    const m=at(x,y,Math.max(.055,z),a+age*9,a+age*14,side*age*8)
    const col=ice.has(r.kind)?(j%2?'icehair':'glass'):j%3===1?'ash':j%3===2?'bronze':'rust'
    if(j%2)disc(m,w,w*.83,w*1.51,col,4,.115,.62)
    else box(m,w,w*.72,w*1.22,col,.57,.58)
   }
  }
 }
 function replaced(s,q){
  const records=arenas.get(s)
  if(!records||s.phase!=='fight')return false
  for(const r of records.values())if(r.dead&&r.x===q.x&&r.y===q.y&&Math.abs(s.t-r.at-q.age)<.001)return true
  return false
 }
 const {at:point,line,polygon,compass,flare,pixel}=Firmament
 const cream='#fff9d9',ink='#341d32'
 function sparks(s,r,age,p,small){
  const e=r.e,k=clamp(age/(r.slam?.32:.246)),u=pixel()
  const dir=Math.atan2(C*(B*r.dx-A*r.dy),A*r.dx+B*r.dy)
  const radius=S*clamp(e.r,.245,.68),dist=radius*1.36
  const a=r.slam?-Math.PI*.5:dir+Math.PI
  const anchor=point(p,a,radius*.46)
  const power=r.force*(r.dead?1.24:1)
  const burst=Math.sqrt(k),fade=1-k
  ctx.save()
  ctx.globalAlpha=clamp(fade*1.87)
  // A short contact cut, followed by thin, separated splinters. The dark
  // edge stays readable over a bright spell, even on a pale frozen target.
  if(k<.46){
   const h=clamp(dist*(small?.52:.76),4,20)*(.65+.32*power)*(1-k*1.56)
   compass(anchor,h,r.hue,4,a+.38,small?null:ink)
   compass(anchor,h*.77,cream,4,a+.38)
  }
  const n=small?2:r.dead?7:4
  for(let j=0;j<n;j++){
   const angle=r.slam?e.id*2.4+j*TAU/n:dir+(j%2?1:-1)*(.52+.61*(j%3))+.18*sin(e.id)
   const length=(.72+power*.53)*clamp(S*(.33+.121*(j%4)),6,49)
   const start=point(anchor,angle,(dist*.39+length*burst)*(.51+.47*k))
   const tip=point(anchor,angle,dist*.42+length*burst)
   const width=(j%2?1.3:.96)*u*fade
   polygon([point(start,angle+Math.PI*.5,width),tip,point(start,angle-Math.PI*.5,width)],r.hue)
   line([start,tip],cream,.81*u*fade)
  }
  if(r.dead&&!small)flare(anchor,dist*fade*1.33,r.hue,.43)
  ctx.restore()
 }
 function gauge(s,r,age,p,occupied){
  const e=r.e
  if(e===LabInspect.current()||e.hp>=e.max||e.hp<=0||age>.68)return
  const w=Math.round(clamp(S*(e.heavy?1.03:.602),e.heavy?18:12,e.heavy?50:32))
  const x=Math.round(p[0]-w*.5)
  const y=Math.round(p[1]-Math.max(10,S*clamp(e.r*(e.heavy?1.43:1.17)+.245,.54,2)))
  const h=S>25?3:2
  // Do not stack a wall of bars over the centre of a vortex.
  if(occupied.some(b=>x<b.x+b.w+5&&b.x<x+w+5&&Math.abs(b.y-y)<Math.max(12,S*.828)))return
  occupied.push({x,y,w})
  const portion=clamp(e.hp/e.max)
  const hold=clamp(1-(age-.115)/.323)
  const drain=mix(portion,Math.max(portion,r.trail),hold*hold)
  ctx.save()
  ctx.globalAlpha=clamp((.68-age)*5.4)
  ctx.fillStyle='#110f28f0';ctx.fillRect(x-1,y-1,w+2,h+2)
  ctx.fillStyle='#ffe2a2';ctx.fillRect(x,y,w*drain,h)
  ctx.fillStyle=portion<.25?'#ff534d':'#ff886a';ctx.fillRect(x,y,Math.max(1,w*portion),h)
  ctx.restore()
 }
 function marks(s){
  const records=arenas.get(s)
  if(!records||s.phase!=='fight')return
  for(const [id,r] of records)if(s.t-r.at>.84)records.delete(id)
  const occupied=[],active=[]
  for(const r of records.values()){
   const age=s.t-r.at,e=r.e
   if(age<0||age>.68||!r.dead&&!e.hp)continue
   const p=r.dead?project(r.x,r.y,r.z):screen(s,e,Dynamics.center(e)-e.z)
   active.push({r,age,p})
  }
  active.sort((a,b)=>a.age-b.age||Number(b.r.e.heavy)-Number(a.r.e.heavy))
  const cells=[]
  for(const {r,age,p} of active){
   if(age>=(r.slam?.32:.246)||cells.length>=18)continue
   if(cells.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<Math.max(9,S*.63)))continue
   cells.push(p)
   sparks(s,r,age,p,active.length>6||S<24)
  }
  for(const {r,age,p} of active){
   if(occupied.length>=(S<24?5:9))break
   if(!r.dead)gauge(s,r,age,p,occupied)
  }
 }
 function response(s,e){
  const r=current(s,e),v=r&&movement(s,r)
  return v?{...v,pitch:-r.dy*v.turn,roll:-r.dx*v.turn}:null
 }
 return {hit,pose,lit,screen,endpoint,shards,replaced,marks,shadow,response}
})()
