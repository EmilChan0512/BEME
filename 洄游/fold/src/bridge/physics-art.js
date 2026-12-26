'use strict'
// Markers use world positions, so a preview, a paused step and an actual
// collision line up when the arena is zoomed or panned.
const PhysicsArt=(()=>{
 const copper='#b04e13',teal='#007f87',ice='#93faff'
 const flat=(p,z=0)=>project(p.x,p.y,z)
 const tip=(e,h=0)=>project(e.x,e.y,Dynamics.center(e)+h)
 const circle=(p,r,color,fill,width=1.6)=>ellipse2d(p,r*S,r*S*C,color,fill,width)
 function polyline(points,ink,light){
  stroke2d(points,ink,3.5);stroke2d(points,light,1.4)
 }
 function body(s,e,time,battle){
  const saved=origin.slice(),n=shadows.n,base=foe[e.k].r
  const k=clamp(e.r/base,.18,3),drop=e.land?clamp(1-(s.t-e.land)/.22):0
  const compressed=drop*.28+(e.stun>0?.065:0)
  const stretch=e.charge>.3&&!e.rammed&&Dynamics.speed(e)>=3&&!e.air?.12*e.charge:0
  const sway=e.shockUntil>s.t?.074*sin(s.t*67+e.id):0
  const z=e.z+(e.air?1.36:0)+(e.bob||0)
  const rotation=e.flight?e.spin:e.stun>0?clamp((e.skid||0)*-.042,-.38,.38):0
  const pivot=joint(origin,e.x+sway,e.y,z+e.r*(1-compressed),0,sway,rotation)
  const frame=scaled(pivot,k*(1+compressed*.35+stretch),k*(1+compressed*.35),k*(1-compressed-stretch*.5))
  const pose=joint(frame,-e.x,-e.y,-base-(e.k==='wing'?1.36:0))
  origin.splice(0,12,...pose)
  try{foeModel(e,time,battle)}finally{
   origin.splice(0,12,...saved)
   if(e.air||e.flight||e.support)shadows.n=n
  }
 }
 // The cap is the same surface the crossing test uses, including live edits.
 function wall(t){
  const h=t.spec.height
  const scale=stage.field.half/1.5
  const part=(y,z,w,d,height,color)=>box(at(t.x,t.y+y*scale,z),w,d*scale,height,color,1,.65)
  part(0,.08,.67,3.36,.16,'metal')
  for(let i=-3;i<=3;i++){
   part(i*.45,(h+.02)/2,.39,.434,h-.22,'white')
   part(i*.45,h-.075,.49,.44,.15,'blue')
  }
  for(let i=1;i<t.l;i++)part(0,h*i/t.l,.44,3.16,.075,'metal')
  for(const sign of [-1,1]){
   part(sign*1.53,h*.5,.53,.19,h,'metal')
   part(sign*1.53,h-.09,.58,.24,.18,'blue')
  }
 }
 function model(s){
  for(const q of s.fx){
   const f=q.age/q.life
   if(q.kind==='quake'){
    for(let i=0;i<14;i++){
     const a=i*TAU/14+q.seed,r=q.r*(.18+.76*f)
     const z=sin(Math.PI*f)*(.1+.16*(i%3))
     const m=at(q.x+cos(a)*r,q.y+sin(a)*r,z,a,f*.7)
     const w=.23*(1-f)
     roadPiece(m,w,w*.9,w,i%2?'metal':'white',.35)
    }
   }
   if(q.kind==='breach'){
    for(let i=0;i<(q.broken?18:7);i++){
     const a=2.4*i,r=q.r*(.3+(i%4)*.22)*f
     const z=Math.max(.05,1.25*(1-f)+4*f*(1-f)*(.4+(i%4)*.58))
     const m=at(q.x+cos(a)*r+(q.broken?1:-1)*1.3*f,q.y+sin(a)*r,z,6*f+a,8*f,3*f)
     const w=(q.broken?.42:.24)*(1-f*f)
     roadPiece(m,w,.72*w,w,i%4?'metal':'gold',.48)
    }
   }
  }
  for(const e of s.enemies){
   if(e.burnUntil>s.t){
    for(let i=0;i<3;i++){
     const k=(s.t*2.6+e.id*.32+i/3)%1
     diamond(at(e.x+cos(i*2)*.38,e.y+.2*sin(4*i),e.z+e.r+k*.94,s.t*3,.32),.33*(1-k),.75*(1-k),i?'gold':'white')
    }
   }
   if(e.flight||e.air||e.support)continue
   if(e.heavy&&e.gait){
    const k=(e.gait/s.lab.foes[e.k].motion.stride)%1
    if(k<.36)for(let i=0;i<5;i++){
     const a=i*2.4+e.id
     const m=at(e.x+cos(a)*e.r,e.y+sin(a)*e.r,.08+sin(k*9)*.36,a,k)
     roadPiece(m,.16,.17,.11,'metal',.35)
    }
   }
  }
 }
 // Trace the same twelve teeth over the crowd, including when the wall
 // occludes the mesh. Both the outline and its trail freeze on pause.
 function saw(q,s){
  const rotor=q.mode==='rotor',p=screenPt(q,.72),r=rotor?q.base.spec.width:.56
  const edge=rotor?'#793611':'#044663',light=rotor?'#fff6b9':'#b8ffff'
  const angle=-s.t*(rotor?13:21)
  const point=(a,d)=>project(q.x+r*d*cos(a+angle),q.y+r*d*sin(a+angle),.72)
  ctx.save();ctx.lineJoin='round'
  if(q.stationed)circle(flat(q),r,copper,'#ffbb432b')
  else if(q.trail.length){
   const track=[...q.trail.map(v=>screenPt(v)),p]
   for(let i=0;i<track.length-1;i+=5){
    const f=(i+1)/track.length,segment=track.slice(i,i+6)
    ctx.globalAlpha=.15+.85*f
    stroke2d(segment,edge,2+f*5);stroke2d(segment,light,1+f*2.5)
   }
   ctx.globalAlpha=1
  }
  ctx.beginPath()
  for(let i=0;i<36;i++)ctx.lineTo(...point(i*TAU/36,i%3===1?1:.79))
  ctx.closePath()
  ctx.fillStyle=rotor?'#ff991bab':'#0fe0e7bf';ctx.fill()
  ctx.strokeStyle=edge;ctx.lineWidth=clamp(r*S*.14,2.2,4);ctx.stroke()
  ctx.strokeStyle=light;ctx.lineWidth=1.4;ctx.stroke()
  circle(p,r*.67,edge,rotor?'#88371380':'#00679870',1.2)
  for(let i=0;i<3;i++){
   const a=i*TAU/3
   stroke2d([point(a,.18),point(a+.46,.52),point(a+.96,.57)],light,2)
   if(q.stationed&&s.t-q.spark<.09){
    polyline([point(a,.96),point(a-.22,1.35)],edge,'#ffc05b')
    polyline([point(a+.35,.94),point(a+.27,1.19)],copper,light)
   }
  }
  circle(p,r*.25,edge,light,2);circle(p,r*.1,edge,edge,1)
  ctx.restore()
 }
 function path(q,s){
  if(q.mode)return saw(q,s)
  if(q.kind==='wave'){
   const p=flat(q,.06),r=Math.min(q.age*q.speed,q.radius)
   circle(p,r,q.reflected?copper:cobalt,q.reflected?'#ffc45729':'#507fff1f',2.6)
   circle(p,r*.89,'#fbffffcd',null,1.8)
   circle(p,r*.63,q.reflected?'#ffae34':'#4967ed85',null)
   return
  }
  if(q.kind==='shell'){
   const points=[]
   for(let i=0;i<=30;i++){
    const f=i/30
    points.push(project(mix(q.ox,q.tx,f),mix(q.oy,q.ty,f),2*(1-f)+4*f*(1-f)*q.base.spec.arc))
   }
   stroke2d(points,'#8f481cba',1.6,[4,5])
   const f=clamp((q.age-q.fuse)/Math.max(.001,q.travel-q.fuse))
   const a=Math.round(f*30)
   if(a>0)polyline(points.slice(Math.max(0,a-5),a+1),copper,'#ffd57e')
   const p=project(q.tx,q.ty)
   circle(p,q.radius,copper,'#f8ac4427')
   circle(p,q.radius*f,'#ffce6f',null,2.4)
   return
  }
  if(q.kind==='direct'){
   const start=screenPt(q.origin),end=screenPt(q)
   const rear=[mix(start[0],end[0],.76),mix(start[1],end[1],.76)]
   if(q.pod){
    const trail=[]
    for(let i=0;i<9;i++){
     const t=clamp(q.age/Math.max(dt,q.travel))*(.45+.55*i/8)
     trail.push(project(mix(q.origin.x,q.target.x,t),mix(q.origin.y,q.target.y,t)+sin(t*Math.PI)*.85,
      mix(q.origin.z,Dynamics.center(q.target),t)+4*t*(1-t)*1.45))
    }
    polyline(trail,teal,ice)
   }else polyline([rear,end],cobalt,milk)
   return
  }
  if(q.kind==='blade'&&q.age>=0&&q.ox!==undefined){
   const a=project(q.back?q.tx:q.ox,q.back?q.ty:q.oy,.6),b=screenPt(q,.6)
   stroke2d([a,b],q.back?'#a33550ac':'#2141bb7c',1.7)
   circle(b,Bridge.bladeRadius(s,q.base),q.back?'#f56377':cobalt,null,1.3)
  }
 }
 function marks(s){
  const p=s.lab.physics
  if(hold?.tile!==undefined){
   const from=screenPt(hold.item.unit)
   for(const [i,a] of s.field.pads.entries()){
    const dest=flat(a),active=hold.tile===i
    if(active)stroke2d([from,dest],cobalt,2.4,[5,3])
    circle(dest,active?1.12:.86,active?'#00796c':'#3052bd80',active?'#62ffd88c':'#f1faff55',active?3:1.5)
   }
  }
  for(const q of s.fx){
   const f=q.age/q.life,a=screenPt(q)
   ctx.save();ctx.globalAlpha=clamp((1-f)*1.35)
   if(q.kind==='ricochet'){
    circle(a,.26+.6*f,teal,'#86f5fb30')
    for(let i=0;i<5;i++){
     const v=i*TAU/5
     const at=d=>offset(a,d*S*cos(v),d*S*sin(v))
     polyline([at(.23+.36*f),at(.5+.54*f)],teal,ice)
    }
   }else if(q.kind==='quake'||q.kind==='breach'){
    const r=q.r*(1-(1-f)**2)
    circle(a,r,q.broken?'#e85e12':'#7a5729','#fcb0581c',2)
    circle(a,r*.92,'#fff5d7',null,1.5)
    for(let i=0;i<7;i++){
     const angle=i*2.37+(q.seed||0)
     const at=(k,d)=>project(q.x+r*k*cos(angle+d),q.y+r*k*sin(angle+d))
     stroke2d([at(.21,0),at(.42,.05),at(.5,-.12),at(.74+.03*(i%3),.04)],'#5b3a2d9c',1.45)
    }
   }else if(q.kind==='vault'){
    const d=q.r*S*(.3+f)
    polyline([offset(a,-.5*d,0),offset(a,0,-.43*d),offset(a,.5*d,0)],'#116582','#94fff0')
   }else if(q.kind==='clash'){
    const dx=q.r*S*q.direction
    const edge=offset(a,f*dx,0)
    polyline([offset(edge,-dx*.24,-S*.19),edge,offset(edge,-dx*.24,S*.19)],'#be5726','#ffefae')
    stroke2d([offset(edge,-dx*.48,0),edge],'#e48c10',1.7)
   }else if(q.kind==='arc'){
    const b=project(q.bx,q.by,q.bz),points=Array.from({length:9},(_,i)=>[
     mix(a[0],b[0],i/8),mix(a[1],b[1],i/8)+(i&&i<8?S*.16*sin(i*31+f*12):0)])
    polyline(points,teal,ice)
   }else if(q.kind==='miss'){
    stroke2d([offset(a,-6,-6),offset(a,6,6)],'#b4364d',2)
    stroke2d([offset(a,-6,6),offset(a,6,-6)],'#b4364d',2)
   }else if(q.kind==='ember')circle(a,q.r*f,copper,'#ff8a2831')
   ctx.restore()
  }
  const interval=Math.max(1,Math.ceil(s.shots.length/120))
  for(let i=0;i<s.shots.length;i+=interval)path(s.shots[i],s)
  for(const e of s.enemies){
   const chosen=e===LabInspect.current()||e.id===s.labFocus
   if(e.flight&&s.t-e.lostSupport<.42){
    const a=tip(e,.55)
    polyline([offset(a,-S*.2,-S*.18),a,offset(a,S*.2,-S*.18)],copper,'#ffedaa')
   }
   if(e.flight&&!e.orbit&&(chosen||s.lab.scene==='leap'||e.scaling&&s.lab.scene==='ladder')){
    const dt=(e.vz+Math.sqrt(e.vz**2+2*p.gravity*e.z))/p.gravity
    const path=[]
    for(let i=0;i<=20;i++){
     const t=i*dt/20,x=clamp(e.x+e.knock*t,-9.9,9)
     path.push(project(x,e.y,Math.max(0,e.z+e.vz*t-p.gravity*t*t/2)+e.r))
    }
    const x=clamp(e.x+dt*e.knock,-9.9,9)
    stroke2d(path,e.shoved?'#a5520c':e.scaling?teal:'#23539b',1.7,[4,4])
    if(!e.scaling||chosen)circle(project(x,e.y),p.radius*(e.heavy?1.4:1),'#164585a6','#6495ed26')
   }
   if(e.air){
    const bottom=flat(e),a=tip(e)
    if(e.trail?.length>2&&(chosen||s.lab.scene==='flight'&&e.id%3===1)){
     stroke2d(e.trail.map(v=>screenPt(v)),chosen?'#573096':'#57309680',chosen?2.4:1.5,[4,3])
    }
    circle(bottom,Math.max(.15,e.r),'#334a7344','#25417148')
    stroke2d([bottom,a],'#20417455',1,[3,4])
   }
   if(e.shockUntil>s.t){
    const a=tip(e),d=Math.max(6,S*.51)
    polyline([offset(a,-d*.5,-d),offset(a,-d*.8,0),offset(a,-d*.26,-.16*d),offset(a,-d*.4,d*.7)],teal,ice)
   }
   if(e.bleedUntil>s.t){
    const a=tip(e,.28)
    for(const d of [-4,0,4])stroke2d([offset(a,d-3,3),offset(a,d+2,-3)],'#cb2156',1.8)
   }
   if(e.burnUntil>s.t)circle(flat(e),e.r+.16,copper,'#ffbf5c45',1.5)
   if(e.charge>.2&&!e.rammed&&Dynamics.speed(e)>=3&&s.lab.foes[e.k].motion.ram&&!e.air&&!e.flight&&!e.support){
    const a=tip(e),len=e.charge*S*1.7
    for(let i=-1;i<=1;i++){
     const b=offset(a,-S*.56,i*S*.16)
     stroke2d([offset(b,-len*(i?.68:1),0),b],i?'#ff9134':'#be4721',i?1.6:2.4)
    }
   }
  }
  for(const t of s.towers){
   if(t.silent)continue
   if(t.wall&&!t.hp)label2d(flat(t,.2),'×',milk,'center',14,copper)
   else if(t.wall&&t.rattle>s.t)circle(flat(t,.1),1.15,'#e36913','#f4aa3538')
  }
 }
 return {body,wall,model,marks}
})()
