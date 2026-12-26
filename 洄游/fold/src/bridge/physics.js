'use strict'
// All distances are on the lane, all time is simulation time. Nothing here uses
// the frame rate, wall clock or an unseeded random number.
const Dynamics=(()=>{
 const hpHit=(s,e,amount,t,id)=>{
  if(!e.hp||amount<=0)return
  s.stats[id]+=Math.min(amount,e.hp)
  const flash=e.flash
  Bridge.hurt(s,e,amount,t)
  if(id==='burnDamage'||id==='bleedDamage')e.flash=flash
 }
 const center=e=>e.z+(e.air?1.36:0)+e.r+.1
 const speed=e=>e.speed*(e.slow>0?(e.slowFactor??.45):1)
 const separation=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,center(a)-center(b))
 function before(s,e){
  e.lastX=e.x;e.lastY=e.y
  if(e.bomb?.until<=s.t)e.bomb=null
  if(s.trial.zones.length)Branches.traps(s,e)
  if(e.burnUntil>s.t)hpHit(s,e,e.burnSource.spec.burn*dt,e.burnSource,'burnDamage')
  if(e.shockUntil>s.t){
   e.stun=Math.max(e.stun,dt*2)
   s.stats.shockTime+=dt
  }
 }
 function after(s,e,from,damageWall,fx){
  if(!e.hp)return
  const p=s.lab.foes[e.k].motion,stats=s.stats
  const distance=s.field===Pile.arena&&!e.air?Math.hypot(e.x-e.lastX,e.y-e.lastY):Math.abs(e.run-from)
  const travel=e.run>from?distance:0
  e.momentum=e.stun>0||e.support||e.flight?0:Math.min(e.speed,travel/dt)
  if(e.bleedUntil>s.t)hpHit(s,e,e.bleedSource.spec.bleed*distance,e.bleedSource,'bleedDamage')
  if(!e.hp||e.flight||e.support){e.charge=0;return}
  if(e.air){
   const a=e.id*2.39996+s.t*TAU*p.flutter
   const amp=e.shockUntil>s.t?.16:1
   e.y=5+amp*p.sway*(.77*sin(a)+.23*sin(a*2.5+e.id))
   e.z=amp*p.bob*(.5+.76*sin(1.31*a+.5)+.23*cos(a*.65))
   e.heading=-Math.PI/2-.26*amp*cos(a)
   if(s.t>=(e.trailAt||0)){
    e.trailAt=s.t+.065
    const tail=e.trail??=[]
    tail.push({x:e.x,y:e.y,z:center(e)})
    if(tail.length>10)tail.shift()
   }
   return
  }
  if(e.stun>0){e.charge=0;return}
  e.charge=clamp((e.charge||0)+travel/p.runup)
  if(!e.heavy||travel<=0)return
  e.gait=(e.gait||0)+travel
  const beat=e.gait/p.stride
  e.bob=.12*Math.abs(sin(Math.PI*beat))
  if(Math.floor(beat)===Math.floor((e.gait-travel)/p.stride))return
  stats.steps++
  if(p.tremor<=0)return
  const foot={x:e.x,y:e.y+(stats.steps%2?1:-1)*Math.min(e.r,.65),z:0}
  if(s.t>=(s.nextStepFx||0)){
   fx(s,foot,'quake',.45,p.tremor,{seed:stats.steps})
   s.nextStepFx=s.t+.06
  }
  if(p.shove)for(const q of s.enemies){
   if(!q.hp||q.air||q.flight||q.heavy||s.t<q.rest)continue
   const d=dist(foot,q)
   if(d<p.tremor&&Pile.toss(s,q,true,p.shove*(1-.63*d/p.tremor))){
    q.knock=(q.x>e.x?1:-1)*q.vz*.32
    q.omega=Math.sign(q.knock)*Math.abs(q.omega)
   }
  }
  const w=s.towers.find(t=>t.wall)
  if(w.hp&&dist(foot,w)<p.tremor){
   const old=w.hp
   const force=p.quake*Pile.mass(s,e)*(1-.5*dist(foot,w)/p.tremor)
   stats.maxForce=Math.max(force,stats.maxForce||0)
   damageWall(s,w,force)
   stats.wallDamage+=old-w.hp;stats.quakes++
   w.rattle=s.t+.23
  }
 }
 function ram(s,e,w,damageWall,fx){
  Branches.trigger(s,e)
  const p=s.lab.foes[e.k].motion,stats=s.stats,v=speed(e)
  stats.contact??=s.t
  if(!p.ram||e.rammed||v<3||!(e.charge>.25))return
  // The available energy scales with the square of actual impact speed.
  const incoming=.5*Pile.mass(s,e)*v*v*p.ram*e.charge
  stats.maxForce=Math.max(incoming,stats.maxForce||0)
  const before=w.hp
  damageWall(s,w,incoming)
  stats.ramDamage+=before-w.hp;stats.rams++
  w.rattle=s.t+.32;e.rammed=true
  const broken=w.hp===0
  fx(s,w,'breach',.65,broken?2.6:1.45,{broken})
  if(broken){
   stats.breaches++;e.charge=0
   e.run+=Math.min(1.2,(incoming-before)/Math.max(1,incoming))
   Bridge.locate(s,e)
  }else{
   e.stun=.42;e.skid=-Math.min(11,v)*p.recoil;e.hops=0
   Branches.ram(s,e,w)
  }
 }
 // Resolve the closest contact on the path. Only closing bodies exchange
 // momentum. Speed loss bounds the chain and determines collision damage.
 function collide(s,e,fx){
  const p=s.lab.physics,v=e.skid
  if(!p.transfer||Math.abs(v)<1.8||s.t<e.nextHit)return
  const direction=Math.sign(v)
  let nearest=null,gap=Infinity
  for(const q of s.enemies){
   if(q===e||!q.hp||q.air||q.flight||q.support||s.t<q.nextHit)continue
   const ahead=(q.run-e.run)*direction,dy=Math.abs(e.y-q.y),r=e.r+q.r+.11
   if(ahead<=0||dy>=r)continue
   const d=ahead-Math.sqrt(r*r-dy*dy)
   if(d<gap&&d<=Math.abs(v)*dt){nearest=q;gap=d}
  }
  if(!nearest)return
  const q=nearest,u=q.stun>0?q.skid||0:0
  if((v-u)*direction<1.8)return
  const a=Pile.mass(s,e),b=Pile.mass(s,q),mu=a*b/(a+b)
  const impulse=(1+p.transfer)*mu*(v-u)
  e.skid-=impulse/a;q.skid=u+impulse/b
  q.stun=Math.max(q.stun,.24);q.charge=0;q.hops=(e.hops||0)+1
  e.nextHit=s.t+.08
  const power=.16*mu*(v-u)**2*p.impact
  hpHit(s,q,power,null,'collisionDamage')
  hpHit(s,e,power*.35,null,'collisionDamage')
  s.stats.collisions++;s.stats.series=Math.max(q.hops,s.stats.series)
  fx(s,{x:mix(q.x,e.x,.5),y:mix(q.y,e.y,.5),z:Math.min(q.r,e.r)},'clash',.27,.78,{direction})
 }
 function ring(s,t){
  s.shots.push({kind:'wave',base:t,x:t.x,y:t.y,z:0,age:0,radius:t.spec.range,
   speed:t.spec.pulse,hit:new Set(),power:t.spec.damage})
 }
 function wave(s,q){
  const t=q.base
  const r=Math.min(q.radius,q.age*q.speed)
  Branches.reflect(s,q,r)
  for(const e of s.enemies){
   if(!e.hp||!!(e.air||e.flight)!==(s.lab.branches.bell==='hammer')||q.hit.has(e.id)||dist(q,e)>r||dist(q,e)<r-q.speed*dt-e.r)continue
   q.hit.add(e.id)
   Branches.wave(s,q,e)
   Bridge.hurt(s,e,q.power,t)
   e.slow=Math.max(e.slow,t.spec.slow);e.slowFactor=1-t.spec.slowPct/100
   e.stun=Math.max(e.stun,t.spec.stun)
  }
  return r<q.radius
 }
 function projectile(s,t,e,power,start){
  const pod=t.k==='pod',v=t.spec.velocity
  const source={x:start.x,y:start.y,z:start.z}
  const duration=Math.hypot(dist(source,e),source.z-center(e))/v
  const lead=(!pod&&e.air?speed(e)*duration*t.spec.lead/100:0)
  const tx=e.x+lead,ty=e.y,tz=center(e)
  const travel=pod?duration:Math.hypot(source.x-tx,source.y-ty,source.z-tz)/v
  s.shots.push({kind:'direct',base:t,target:e,origin:source,...source,power,age:0,travel,tx,ty,tz,pod})
 }
 function arc(s,t,e,fx){
  const p=t.spec
  if(!p.chain)return
  const used=new Set([e])
  let prev=e
  for(let i=0;i<2;i++){
   let next=null,min=p.chain
   for(const q of s.enemies){
    if(!q.hp||used.has(q))continue
    const d=separation(prev,q)
    if(d<=min){next=q;min=d}
   }
   if(!next)break
   fx(s,{x:prev.x,y:prev.y,z:center(prev)},'arc',.24,0,{bx:next.x,by:next.y,bz:center(next)})
   next.shockUntil=s.t+p.jolt
   Bridge.hurt(s,next,t.spec.damage*(i?.45:.7),t)
   s.stats.arcs++;used.add(next);prev=next
  }
 }
 function directedHit(s,t,e,power,fx){
  if(!e.hp)return
  if(e.air)s.stats.airHits++
  if(Branches.arrow(s,t,e))return
  if(t.k==='rail')Pile.shove(s,e)
  else if(t.k==='pod'&&!s.lab.branches.pod){
   e.shockUntil=s.t+t.spec.jolt
   arc(s,t,e,fx)
  }
  Bridge.hurt(s,e,power,t)
 }
 function direct(s,q,fx){
  const e=q.target,a=q.origin,f=clamp(q.age/Math.max(dt,q.travel))
  if(!e.hp)return false
  if(q.pod){
   q.x=mix(a.x,e.x,f);q.y=mix(a.y,e.y,f)+sin(Math.PI*f)*.85
   q.z=mix(a.z,center(e),f)+4*f*(1-f)*1.45
  }else{
   q.x=mix(a.x,q.tx,f);q.y=mix(a.y,q.ty,f);q.z=mix(a.z,q.tz,f)
  }
  if(f<1)return true
  if(!q.pod&&Math.hypot(dist(e,q),center(e)-q.z)>e.r+q.base.spec.width+.12){
   s.stats.dodged++
   fx(s,q,'miss',.26,.36)
   return false
  }
  directedHit(s,q.base,e,q.power,fx)
  return false
 }
 function blast(s,q,e,fx){
  const p=q.base.spec
  const fraction=1-.62*dist(e,q)/q.radius
  if(e.flight||e.support){
   if(!e.flight)Pile.toss(s,e,false)
   e.vz=-Math.abs(e.vz)-p.gust*1.5
   s.stats.spikes++
  }else{
   const sign=e.x>=q.tx?1:-1
   e.skid=sign*p.gust*fraction/Pile.mass(s,e);e.hops=0
   if(e.skid)e.stun=Math.max(e.stun,.23)
  }
  if(p.burn){e.burnUntil=s.t+p.duration;e.burnSource=q.base}
  s.stats.blastHits++
  fx(s,e,'ember',.31,.44)
 }
 function launchSaw(s,t,e){
  const mode=s.lab.branches.saw
  s.shots.push({kind:'blade',mode,base:t,x:t.x,y:t.y,z:0,angle:t.aim,age:0,
   tx:e.x,ty:e.y,target:e,trail:[],hit:new Set(),power:t.spec.damage})
 }
 function sawHit(s,t,e,power){
  const p=t.spec
  Bridge.hurt(s,e,power,t)
  if(p.bleed){e.bleedUntil=s.t+p.duration;e.bleedSource=t}
 }
 const onLane=e=>e.hp>0&&!e.air&&e.z<=.3
 function nearest(s,q){
  let best=null,range=s.lab.tuning.jumpRange
  for(const e of s.enemies){
   if(!onLane(e)||q.hit.has(e.id))continue
   const d=dist(e,q)
   if(d<=range&&(!best||d<range)){range=d;best=e}
  }
  return best
 }
 function specialSaw(s,q){
  const t=q.base,p=s.lab.tuning,rotor=q.mode==='rotor'
  if(!rotor){
   if(!onLane(q.target))q.target=nearest(s,q)
   if(!q.target)return false
   q.tx=q.target.x;q.ty=q.target.y
  }
  if(!q.stationed){
   const dx=q.tx-q.x,dy=q.ty-q.y,d=Math.hypot(dx,dy)
   const step=t.spec.velocity*dt
   q.trail.push({x:q.x,y:q.y,z:.72})
   if(q.trail.length>(rotor?12:34))q.trail.shift()
   q.angle=Math.atan2(dx,dy)
   if(d>step){
    q.x+=dx*step/d;q.y+=dy*step/d
    return q.age<12
   }
   q.x=q.tx;q.y=q.ty
   if(rotor){q.stationed=true;q.start=s.t;q.next=s.t}
  }
  if(rotor){
   if(s.t-q.start>=p.rotor)return false
   if(q.next>s.t)return true
   q.next=s.t+p.cutInterval
   let cut=0
   for(const e of s.enemies)if(onLane(e)&&dist(q,e)<=t.spec.width+e.r){
    sawHit(s,t,e,q.power);cut++
   }
   if(cut){s.stats.rotor++;s.stats.rotorHits+=cut;q.spark=s.t}
   return true
  }
  q.hit.add(q.target.id)
  sawHit(s,t,q.target,q.power*p.jumpPower)
  const jumps=q.hit.size-1
  if(jumps){
   s.stats.bounce++
   s.stats.longestBounce=Math.max(s.stats.longestBounce,jumps)
  }
  s.fx.push({x:q.x,y:q.y,z:.72,kind:'ricochet',age:0,life:.52,r:.5})
  if(jumps>=p.bounce)return false
  q.target=nearest(s,q)
  return !!q.target
 }
 // Sweep the blade against relative enemy motion. Split the turn frame at
 // the far end so each leg has its own contact set, even on a very short throw.
 function sweep(s,q){
  const t=q.base
  const leg=q.leg??=Bridge.reach(t,s)/t.spec.velocity
  function segment(x,y,begin,end){
   const width=t.spec.width
   for(const e of s.enemies){
    if(!e.hp||e.air||e.z>.3||q.hit.has(e.id))continue
    const r=e.r+width,ex=e.x-e.lastX,ey=e.y-e.lastY
    const sx=q.x-e.lastX-ex*begin,sy=q.y-e.lastY-ey*begin
    const dx=x-q.x-ex*(end-begin),dy=y-q.y-ey*(end-begin)
    if(Math.abs(sx)>Math.abs(dx)+r||Math.abs(sy)>Math.abs(dy)+r)continue
    const f=clamp(-(sx*dx+sy*dy)/(dx*dx+dy*dy||1))
    if((sx+f*dx)**2+(sy+f*dy)**2>r*r)continue
    q.hit.add(e.id)
    sawHit(s,t,e,q.power)
   }
   q.x=x;q.y=y
  }
  let begin=clamp(1-q.age/dt)
  if(!q.back&&q.age>=leg){
   const turn=clamp(1-(q.age-leg)/dt)
   segment(q.tx,q.ty,begin,turn)
   q.hit.clear();q.back=true;begin=turn
  }
  const f=clamp(q.back?(q.age-leg)/leg:q.age/leg)
  if(q.back){
   const end=clamp(1-(q.age-2*leg)/dt)
   if(end>begin)segment(mix(q.tx,t.x,f),mix(q.ty,t.y,f),begin,end)
  }else segment(mix(q.ox,q.tx,f),mix(q.oy,q.ty,f),begin,1)
  return !q.back||f<1
 }
 return {before,after,ram,ring,wave,projectile,direct,directedHit,sweep,blast,center,speed,collide,launchSaw,specialSaw}
})()
