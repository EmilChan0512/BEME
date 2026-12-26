'use strict'
// Lab only. A support chain is attached to one file of the lane. Air travel
// uses distance along that same lane and a fixed gravity step, no new aiming axis.
function createPile(design={}){
 const home={bell:3,saw:11,rail:5,mortar:12,pod:2,well:8}
 const pads=Array.from({length:14},(_,i)=>({x:(i%7-3)*2.85,y:i<7?7.65:2.35,z:0}))
 function place(c,k,i){
  if(!Object.hasOwn(home,k)||!Number.isInteger(i)||!pads[i])return
  const other=Object.keys(home).find(id=>c.tiles[id]===i)
  if(other)c.tiles[other]=c.tiles[k]
  c.tiles[k]=i
 }
 function layout(c){
  const f=map(c)
  return f.slots.map(q=>q.wall?{...q}:{...q,...f.pads[c.tiles[q.id]]})
 }
 const course=(pads,tracks,half)=>Terrains.layout({
  name:'物理实验室',cuts:0,theta:.16,heights:[0],pads,half,
  tracks,links:[],arrivals:[[]],
  plots:Object.entries(home).map(([k,i])=>[k,pads[i].x,pads[i].y]),
  blocks:[['wall',0,tracks.length>1?(design.wall??2.85):2.85,5]]
 })
 const field=course(pads,[[[-10,5],[9,5]]],1.5)
 // Keep the fourteen saved mount indices. The middle pair on the island
 // covers either road, with a second pair beyond the outer parapet.
 const arenaPads=(design.pads||[[-8.2,12.95],[-5.75,14.75],[-5.65,8.5],[-2.85,8.5],
  [-2.7,14.75],[4.9,8.5],[8.8,8.5],
  ...[-8.55,-5.95,-3.35,-.75,1.95,5.35,8.85].map(x=>[x,1.55])]).map(([x,y])=>({x,y,z:0}))
 const loop=design.loop||[[-10,5.6],[-9.1,6.25],[-7.9,10.25],[-6.45,11.55],[-5.4,11.95],
  [-3.1,11.95],[-2.05,11.55],[-.6,10.25],[.6,6.25],[1.5,5.6]]
 const arena=course(arenaPads,[[[-10,5],[11.5,5]],loop],2.25)
 arena.sideHalf=1.85
 // Cross-sections of the gallery, flared at each turn. The first and
 // last sections overlap the main deck so the two ramps have open mouths.
 arena.sections=loop.slice(1,-1).map(([x,y],i)=>{
  const dx=[0,-1.32,-.64,0,0,.64,1.32,0][i]
  const dy=arena.sideHalf
  return [[x+dx,y+dy],[x-dx,y-dy]]
 })
 arena.sections[0]=[[-10.14,7.1],[-7.1,7.1]]
 arena.sections[arena.sections.length-1]=design.mouth||[[2.28,7.1],[-1.4,7.1]]
 if(design.name)Object.assign(arena,{name:design.name,dials:design.dials,lamps:design.lamps})
 arena.outline=[...arena.sections.map(q=>q[0]),...arena.sections.map(q=>q[1]).reverse()]
 const map=c=>c.scene==='heroes'?arena:field
 const side=arena.lanes[1],join=loop.at(-1)[0],east=arena.tracks[0][1][0]
 // Physics (wall, recoil and portals) measures eastward progress from -10.
 // Convert to arc length for walking, targeting and the remaining distance.
 function arc(x){
  const q=side.segments.find(q=>x<=q.x+q.a*q.size)||side.segments.at(-1)
  return q.start+(x-q.x)/q.a
 }
 // Interpolate the local normal at bends. Offsetting by world Y alone
 // would squeeze the files together on the two steeper ramps.
 const normals=loop.map((_,i)=>{
  const a=side.segments[i-1],b=side.segments[i]
  if(!a||!b)return [0,1]
  const scale=1+a.a*b.a+a.b*b.b
  return [-(a.b+b.b)/scale,(a.a+b.a)/scale]
 })
 function route(d,file=0){
  if(d>=side.length)return {x:join+d-side.length,y:loop.at(-1)[1]+file,along:join+d-side.length}
  const i=side.segments.findIndex(q=>d<=q.end),q=side.segments[i]
  const k=(d-q.start)/q.size,[nx,ny]=normals[i],[mx,my]=normals[i+1]
  const x=q.x+q.a*(d-q.start),y=q.y+q.b*(d-q.start)
  return {x:x+file*mix(nx,mx,k),y:y+file*mix(ny,my,k),along:x,heading:q.heading}
 }
 function position(e){
  const x=e.run-10
  if(x>=join){
   e.lane=0;e.file+=loop.at(-1)[1]-5
   return
  }
  const d=arc(x),p=route(d,e.file)
  Object.assign(e,{x:p.x,y:p.y,z:0,heading:p.heading,upper:false,left:side.length-d+east-join})
  return true
 }
 const ahead=(e,d)=>route(arc(e.run-10)+d,e.file)
 function rally(scene,x,y){
  const wide=scene==='heroes'
  x=clamp(x,-9.5,wide?east-1:8)
  const top=wide&&x<join?Math.max(8,route(arc(x)).y+1):8
  return {x,y:clamp(y,2,top),z:0}
 }
 // Leave a little space at the merge. Wide creatures use fewer files.
 const room=e=>Math.max(0,(e.lane?1.5:arena.half-.14)-e.r)
 function enter(e){
  if(e.air)return
  const files=e.lane?[0,-.95,.95]:[0,-1.6,.8,-.8,1.6]
  const index=e.lane?Math.floor(e.id/3):e.id-1
  e.file=clamp(files[index%files.length],-room(e),room(e))
 }
 // Test the swept body in world space so both approaches yield at the
 // junction. Overlapping arrivals can separate, oldest first.
 function advance(s,e,step){
  if(!step)return 0
  const near=[]
  for(const q of s.enemies){
   if(q===e||!q.hp||q.air||q.flight||q.support)continue
   const x=q.x-e.x,y=q.y-e.y,r=e.r+q.r+.08
   if(Math.abs(x)>r+step*2||Math.abs(y)>r+step*2)continue
   // Resolve crossing traffic in a stable order. Two moving bodies must
   // never both yield to one another at the fork or the merge.
   const stopped=q.stun>0||q.iced||q.held||q.pinned>s.t||q.trapEnd>s.t||!q.speed
   if(!stopped&&(q.run<e.run||q.run===e.run&&q.id>e.id))continue
   near.push({x,y,r})
  }
  const d=e.lane?arc(e.run-10):0
  const free=(dx,dy)=>{
   const len=dx*dx+dy*dy
   for(const q of near){
    const dot=q.x*dx+q.y*dy
    if(dot<0||!dot&&(q.x||q.y))continue
    const t=clamp(dot/len)
    if((q.x-t*dx)**2+(q.y-t*dy)**2<q.r*q.r)return false
   }
   return true
  }
  const p=e.lane?route(d+step,e.file):{x:e.x+step,y:e.y}
  if(free(p.x-e.x,p.y-e.y))return e.lane?p.along-(e.run-10):step
  // Keep the chosen passing side until forward movement is possible.
  // A fully occupied cross-section still queues behind the front line.
  const first=e.pass||(e.id%2?1:-1),max=room(e)
  for(const dir of [first,-first]){
   const file=clamp(e.file+dir*step,-max,max)
   if(file===e.file)continue
   const q=e.lane?route(d,file):{x:e.x,y:5+file}
   if(!free(q.x-e.x,q.y-e.y))continue
   e.pass=dir;e.file=file
   return 0
  }
  return 0
 }
 const kinds=field.slots.map(p=>p.id)
 const scenes={
  pile:['堆叠坍塌','bud',54,.15,['bell','saw','rail'],130,2.85],
  stomp:['重踏震地','king',3,3.8,[],1400,1.6],
  charge:['蓄力破墙','ram',4,1.7,[],310,6.8],
  flight:['浮翼闪避','wing',18,.46,['rail'],85,2.7],
  mortar:['榴弹爆风','bud',38,.22,['mortar'],100,1.67],
  shock:['电弧传导','wing',28,.34,['pod'],68,2.12],
  cut:['回旋裂伤','dart',38,.18,['saw'],88,2.46],
  relay:['重力连击','drum',12,.61,['bell','mortar','rail'],260,2.6],
  convoy:['巨兽开道','bud',16,.39,[],66,1.82],
  domino:['连环碰撞','dart',34,.13,['mortar'],110,2.85],
  leap:['借力越墙','dart',7,1.9,['bell'],120,7.5],
  ladder:['搭梯翻墙','bud',24,.18,['saw'],65,2.85],
  gate:['回环双门','dart',7,1.9,['bell'],135,7.5],
  frost:['霜棺连爆','bud',32,.21,['mortar'],135,2.3],
  star:['重力星井','bud',35,.23,[],65,2.4],
  bond:['共命红线','bud',32,.24,['rail'],90,2.15],
  ...Branches.scenes,
  heroes:['英雄演武','bud',46,.34,['rail'],115,2.45]
 }
 const mass=(s,e)=>s.lab.physics.mass*(e.heavy?1.65:1)
 function start(s){
  Magic.init(s)
  Branches.init(s)
  if(s.lab.heroes.id)Heroes.init(s)
  for(const t of s.towers)if(!t.wall)t.cd=s.lab.delays[t.k]??0
  Object.assign(s.stats,{climbs:0,peak:0,lifts:0,pushes:0,slams:0,impacts:0,collapses:0,impactDamage:0})
  Object.assign(s.stats,{scene:s.lab.scene,steps:0,quakes:0,rams:0,breaches:0,ramDamage:0,wallDamage:0,
   dodged:0,airHits:0,burnDamage:0,bleedDamage:0,blastHits:0,arcs:0,shockTime:0,spikes:0,
   tossed:0,collisions:0,collisionDamage:0,series:0,maxForce:0,vaults:0,scaled:0,catches:0})
 }
 // Feet rest on the support. A light climber can pull up one radius past its feet.
 function canScale(e,w){
  return e.support&&!e.heavy&&e.stun<=0&&e.run<w.run&&w.run-e.run<=e.r+1.12&&e.z+e.r>=w.spec.height
 }
 function scaleWall(s,e,w){
  // Aim for the crest. An airborne hit can still send this unit back.
  const g=s.lab.physics.gravity,rise=Math.max(0,w.spec.height-e.z)+.35
  const time=Math.sqrt(2*rise/g)
  e.flight=true;e.scaling=true;e.vz=time*g;e.knock=(w.run-e.run)/time
  e.spin=0;e.omega=2.8;e.shoved=false;e.momentum=0
  e.support=null;e.tier=0;e.jammed=false
 }
 function toss(s,e,up=true,quake=0){
  if(!e.hp||e.air||e.flight)return false
  const m=mass(s,e),force=quake||Bridge.on(s,'bell').spec.lift
  if(up&&!force)return false
  const distance=dist(s.towers[0],e)
  const impulse=quake||(up?force*clamp(1.15-distance*.085,.72,1.1):0)
  e.flight=true;e.vz=impulse/m;e.knock=up?-(.12+.035*e.file)*impulse/m:-.46
  if(up&&!quake&&!e.support)e.knock+=s.lab.physics.inertia*(e.momentum||0)
  e.momentum=0
  e.spin=0;e.omega=-(up?3.7+e.file:1.3)/m
  e.support=null;e.tier=0;e.shoved=false;e.jammed=false
  if(quake)s.stats.tossed++
  else if(up)s.stats.lifts++
  else s.stats.collapses++
  return true
 }
 // Any killing blow removes the support immediately, including paused single shots.
 function unstack(s,base){
  let bottom=base
  while(bottom){
   const rider=s.enemies.find(e=>e.hp&&e.support===bottom)
   if(!rider||!toss(s,rider,false))break
   rider.lostSupport=s.t
   bottom=rider
  }
 }
 function shove(s,e){
  if(!e.flight||e.shoved||!e.hp)return
  const impulse=Bridge.on(s,'rail').spec.push/mass(s,e)
  if(!impulse)return
  e.knock-=impulse;e.omega-=impulse*.47;e.shoved=true;s.stats.pushes++
 }
 function impact(s,e,fx){
  Branches.trigger(s,e)
  e.plunging=false
  e.flight=false;e.scaling=false;e.z=0;e.stun=Math.max(e.stun,.38);e.rest=s.t+.64
  const {radius,impact}=s.lab.physics
  const r=radius*(e.heavy?1.4:1),power=Math.round(.14*impact*mass(s,e)*e.vz**2)
  e.spin=0;e.skid=e.knock*.33;e.land=s.t;e.hops=0
  s.stats.slams++
  for(const q of s.enemies){
   if(!power||!q.hp||q===e||q.air||q.flight||q.support||dist(e,q)>r)continue
   s.stats.impactDamage+=Math.min(q.hp,power)
   Bridge.hurt(s,q,power,null,'impact')
   q.stun=Math.max(q.stun,.17);s.stats.impacts++
  }
  s.stats.impactDamage+=Math.min(e.hp,Math.ceil(power*.55))
  if(power)Bridge.hurt(s,e,Math.ceil(power*.55),null,'impact')
  if(e.relaunch){e.relaunch=false;e.air=true;e.skid=0}
  if(s.t>=(s.ringTime||0)){
   fx(s,e,'smash',.32,r,{mod:true})
   s.ringTime=s.t+.065
  }
 }
 function move(s,e,fx,damageWall){
  if(e.orbit)return Magic.move(s,e)
  if(e.air)return false
  const wall=s.towers.find(t=>t.wall),cap=s.lab.physics.stackLimit
  if(e.support){
   const q=e.support
   if(!q.hp||q.flight||q.air||!wall.hp||e.tier>=cap)toss(s,e,false)
   else{
    const f=clamp((s.t-e.mount)/.27)
    e.run=mix(e.from,q.run,f)
    Bridge.locate(s,e)
    e.z=q.z+(e.r+q.r+.16)*f+.28*sin(Math.PI*f)
    if(!e.iced&&s.t-e.mount>=.42&&canScale(e,wall)&&!s.enemies.some(a=>a.hp&&a.support===e))scaleWall(s,e,wall)
    return true
   }
  }
  if(e.flight){
   const g=s.lab.physics.gravity
   const z=e.z+e.vz*dt-.5*g*dt*dt
   const elapsed=z<=0?clamp((e.vz+Math.sqrt(e.vz*e.vz+2*g*e.z))/g,0,dt):dt
   const next=clamp(e.run+e.knock*elapsed,.1,s.field.lanes[0].length)
   if(wall.hp&&(wall.run-e.run)*(wall.run-next)<=0&&e.run!==next&&e.run!==wall.run){
    const at=(wall.run-e.run)/e.knock
    const h=e.z+e.vz*at-.5*g*at*at
    if(h>=wall.spec.height){
     if(e.knock>0){
      s.stats.vaults++
      if(e.scaling)s.stats.scaled++
     }
     fx(s,{x:wall.x,y:e.y,z:h},'vault',.36,.9)
    }else{
     Branches.trigger(s,e)
     const force=.5*mass(s,e)*e.knock**2*s.lab.physics.impact
     const hp=wall.hp
     damageWall(s,wall,force,true)
     s.stats.catches++;s.stats.wallDamage+=hp-wall.hp
     s.stats.maxForce=Math.max(s.stats.maxForce,force)
     wall.rattle=s.t+.25
     if(wall.hp)e.knock*=-.38
     fx(s,wall,'breach',.32,1.1,{broken:!wall.hp})
    }
   }
   e.vz-=g*elapsed;e.run=clamp(e.run+e.knock*elapsed,.1,s.field.lanes[0].length);e.spin+=e.omega*elapsed
   Bridge.locate(s,e);e.z=Math.max(0,z)
   if(z<=0)impact(s,e,fx)
   return true
  }
  if(e.stun>0&&Math.abs(e.skid)>.04){
   Dynamics.collide(s,e,fx)
   if(!e.hp)return true
   const limit=wall.hp&&e.run<wall.run?wall.run-.05:s.field.lanes[0].length
   e.run=clamp(e.run+e.skid*dt,.1,limit);e.skid*=Math.exp(-s.lab.physics.drag*dt)
   Bridge.locate(s,e);return true
  }
  e.skid=0;e.hops=0
  if(e.lane||cap<2||!wall.hp||e.stun>0||s.t<e.rest||wall.run-e.run>5.4||e.run>wall.run)return false
  let base
  for(const q of s.enemies){
   if(q===e||!q.hp||q.air||q.flight||q.support||q.lane!==e.lane||q.file!==e.file||q.run<=e.run)continue
   if(q.run-e.run>q.r+e.r+.17+e.speed*dt||q.run>=wall.run)continue
   if(!base||q.run<base.run)base=q
  }
  if(!base||wall.run-base.run>base.r+.45&&!base.jammed)return false
  // A moving column must not mount another column and bypass the height cap.
  if(s.enemies.some(q=>q.hp&&q.support===e))return false
  e.jammed=true
  // Riders have one support and one free position above them.
  let top=base
  for(let i=1;i<cap;i++){
   const rider=s.enemies.find(q=>q.hp&&q.support===top)
   if(!rider)break
   top=rider
  }
  const tier=(top.tier||0)+1
  if(tier>=cap||e.heavy&&!top.heavy||top.support&&(s.t-top.mount<.27||canScale(top,wall)))return false
  e.support=top;e.from=e.run;e.mount=s.t;e.tier=tier
  s.stats.climbs++;s.stats.peak=Math.max(s.stats.peak,tier+1)
  return true
 }
 return {field,map,arena,enter,position,advance,ahead,rally,kinds,scenes,start,move,toss,shove,unstack,mass,pads,home,place,layout}
}
const Pile=createPile()
