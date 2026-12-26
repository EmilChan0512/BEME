'use strict'
// One seal per physics trial. Casts follow simulation ticks, including in instant runs.
const Magic=(()=>{
 const names={none:'无',gate:'回环双门',frost:'霜棺连爆',star:'重力星井',bond:'共命红线'}
 const params={
  site:['阵心 · 格',-8,7,.05],area:['法阵半径',.5,6,.1],period:['施法间隔 · 秒',.5,15,.1],
  holdTime:['持续 · 秒',.2,8,.1],exitX:['出口 · 格',-9,5,.05],
  threshold:['破冰所需伤害',1,200,1],breakPower:['碎冰伤害',0,200,1],shardRadius:['碎冰半径',.1,5,.1],
  altitude:['升空高度',.8,6,.1],plunge:['下坠初速',0,16,.1],
  share:['传伤比例 %',0,100,1],links:['连接上限',2,10,1]
 }
 const extra={gate:['exitX'],frost:['threshold','breakPower','shardRadius'],star:['altitude','plunge'],bond:['share','links']}
 function defaults(k){
  const site={gate:3.85,frost:-1.6,star:-.7,bond:-2.25}[k]??0
  return {auto:true,site,area:k==='bond'?4.2:3.1,period:k==='gate'?3.6:4.1,holdTime:k==='star'?1.25:2.6,
   exitX:-4.8,threshold:10,breakPower:22,shardRadius:1.7,altitude:4.4,plunge:7,share:45,links:6}
 }
 function init(s){
  s.seal={until:0,next:0,group:[],bursts:[],echoes:new Map()}
  Object.assign(s.stats,{casts:0,returns:0,airReturns:0,frozen:0,shatters:0,chainPeak:0,frostDamage:0,
   grabs:0,drops:0,bound:0,echoes:0,sharedDamage:0})
 }
 const distance=(p,e)=>Math.hypot(e.x-p.site,e.y-5)
 function targets(s){
  const p=s.lab.magic,k=s.lab.rune
  const list=s.enemies.filter(e=>e.hp>0&&distance(p,e)<=p.area&&
   (k!=='star'||!e.air&&!e.plunging)&&(k!=='gate'||!e.returned&&e.x<=p.site))
  if(k==='bond'){
   list.sort((a,b)=>Number(b.id===s.labFocus)-Number(a.id===s.labFocus)||distance(p,a)-distance(p,b))
   list.length=Math.min(list.length,p.links)
  }
  return list
 }
 function ready(s){
  return !!(s.seal&&s.phase==='fight'&&s.lab.rune!=='none'&&s.t>=s.seal.next&&s.t>=s.seal.until)
 }
 function release(s){
  const a=s.seal
  for(const e of a.group){
   e.iced=false;e.linked=false
   if(e.orbit){
    e.orbit=false
    if(e.hp&&e.flight){
     e.plunging=true;e.vz=-s.lab.magic.plunge;e.knock*=.18;e.omega*=.5
     s.stats.drops++
    }
   }
  }
  a.group=[];a.until=0
 }
 function canCast(s,automatic=false,list=targets(s)){
  const p=s.lab.magic,k=s.lab.rune
  if(!ready(s))return false
  if(k==='gate')return p.exitX<p.site-.25&&(!automatic||list.some(e=>e.x>=p.site-Math.min(1.1,p.area)))
  if(list.length<(k==='bond'?2:1))return false
  return !automatic||list.length>=(k==='bond'?Math.min(4,p.links):4)||!s.queue.length||list.some(e=>e.x>=p.site)
 }
 function cast(s,automatic=false){
  if(!ready(s))return false
  const p=s.lab.magic,k=s.lab.rune,a=s.seal,list=targets(s)
  if(!canCast(s,automatic,list))return false
  a.until=s.t+p.holdTime;a.next=s.t+p.period;a.start=s.t
  s.stats.casts++
  a.group=k==='gate'?[]:list
  for(const e of a.group){
   if(k==='frost'){
    e.iced=true;e.charge=0;s.stats.frozen++
   }else if(k==='bond'){
    e.linked=true;s.stats.bound++
   }else if(k==='star'){
    if(e.lane)e.lane=e.file=0
    e.orbit=true;e.flight=true;e.jammed=false;e.scaling=false
    e.support=null;e.tier=0;e.shoved=false;e.knock=0;e.vz=0;e.charge=0
    e.spin=0;e.omega=2.5/Pile.mass(s,e);e.bob=0
    s.stats.grabs++
   }
  }
  return true
 }
 function tick(s){
  const a=s.seal
  if(a.until&&s.t>=a.until)release(s)
  if(s.lab.magic.auto)cast(s,true)
 }
 function move(s,e){
  if(!e.orbit)return false
  // Damped motion about the well. A solid wall separates the two sides.
  const p=s.lab.magic,wall=Bridge.on(s,'wall'),m=Pile.mass(s,e)
  const angle=e.id*2.4+(s.t-s.seal.start)*4.2
  const desired=p.site+10+.76*cos(angle)
  const z=p.altitude/m+.48*sin(angle*.6)
  e.knock+=((desired-e.run)*50/m-e.knock*10)*dt
  e.vz+=((z-e.z)*43/m-e.vz*8)*dt
  const next=clamp(e.run+e.knock*dt,.1,s.field.lanes[0].length)
  e.run=!wall.hp?next:e.run<wall.run?Math.min(wall.run-.1,next):Math.max(wall.run+.1,next)
  const lift=Math.max(0,e.z+e.vz*dt)
  Bridge.locate(s,e);e.z=lift;e.y=5+.72*sin(angle)
  e.spin+=e.omega*dt
  return true
 }
 function gate(s,e){
  if(s.seal.until<=s.t||e.returned||e.support||!e.hp)return
  const p=s.lab.magic
  if(p.exitX>=p.site-.25||e.lastX>=p.site||e.x<p.site||Math.abs(e.y-5)>p.area)return
  const {y,z}=e
  for(const q of s.enemies)if(q.support===e)Pile.toss(s,q,false)
  if(e.lane)e.lane=e.file=0
  e.run=Math.max(.1,e.run-(p.site-p.exitX));Bridge.locate(s,e)
  e.y=y;e.z=z;e.lastX=e.x;e.lastY=e.y;e.returned=true;e.jammed=false;e.charge=0;e.trail=[]
  s.stats.returns++;if(e.flight||e.air)s.stats.airReturns++
  s.seal.warp=s.t
 }
 function crack(s,e){
  e.iced=false
  s.seal.bursts.push({x:e.x,y:e.y,z:Dynamics.center(e)})
 }
 function hit(s,e,damage,source){
  if(damage<=0)return
  const a=s.seal
  if(e.iced&&(damage>=s.lab.magic.threshold||source==='impact'||source==='shard'))crack(s,e)
  if(e.linked&&source!=='echo'){
   const amount=Math.min(e.hp,damage)*s.lab.magic.share/100
   if(!amount)return
   e.struck=s.t
   for(const q of a.group)if(q!==e&&q.hp&&q.linked)a.echoes.set(q,(a.echoes.get(q)||0)+amount)
  }
 }
 function deal(s,e,power,source,stat){
  if(!e.hp||!power)return
  s.stats[stat]+=Math.min(power,e.hp)
  Bridge.hurt(s,e,power,null,source)
 }
 function flush(s,fx){
  const a=s.seal,p=s.lab.magic
  // Break each crystal at most once. Neighbours append new bursts to this queue.
  for(const q of a.bursts){
   s.stats.shatters++
   fx(s,q,'shatter',.44,p.shardRadius)
   for(const e of s.enemies){
    if(Math.hypot(e.x-q.x,e.y-q.y,Dynamics.center(e)-q.z)<=p.shardRadius)
     deal(s,e,p.breakPower,'shard','frostDamage')
   }
  }
  s.stats.chainPeak=Math.max(s.stats.chainPeak,a.bursts.length)
  a.bursts.length=0
  for(const [e,n] of a.echoes)if(e.hp){
   s.stats.echoes++;e.echoAt=s.t
   deal(s,e,n,'echo','sharedDamage')
  }
  a.echoes.clear()
 }
 return {names,params,extra,defaults,init,ready,targets,canCast,cast,tick,move,gate,release,hit,crack,flush}
})()
