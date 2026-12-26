'use strict'
// node test/crossing-mage.cjs
const assert=require('node:assert/strict')
const {Crossing:C,Bridge,Heroes,dt}=require('../story/build.cjs').simulation()
const initial=C.fresh(),plan=C.prepare(initial)
const wall=Bridge.on(plan,'wall'),core=plan.goal
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function onDeck(p){
 assert(distance(p,C.ground(p.x,p.y))<.001)
 assert(Math.abs(p.x-wall.x)>=.85-1e-8)
 assert(distance(p,core)>=1.6-1e-8)
}
for(let x=-11;x<12;x+=.22)for(let y=1;y<16;y+=.25){
 const p=C.station(x,y)
 onDeck(p)
 assert(distance(p,C.station(p.x,p.y))<1e-8)
 assert(C.valid({...initial,x:p.x,y:p.y}))
}

// Saves on old, targetable paving still load, without touching their offers.
for(const {x,y} of [wall,C.ground(core.x,core.y)]){
 const run={...initial,x,y,wave:1,hp:3,held:['sand'],offer:['core','tome','shield']}
 const original=structuredClone(run)
 assert(C.valid(run))
 const s=C.prepare(run)
 onDeck(s.hero)
 assert.equal(distance(s.hero,s.hero.home),0)
 assert.equal(s.hp,3)
 assert.deepEqual(run,original)
 assert(distance({x,y},C.ground(x,y))<1e-8)
}
assert(!C.valid({...initial,x:-.5,y:8.5}))

function fight(t=0){
 const s=C.prepare(initial)
 assert(C.begin(s,initial))
 while(s.t<t&&s.phase==='fight')C.tick(s)
 return s
}
// Cross the opening and both sides of the wall. Every rendered simulation
// step must have a foothold, even when a destination is right on the edge.
{
 const s=fight(),h=s.hero
 for(const [x,y] of [[-2,12.82],[7,5],[4.7,5],[9.7,6.6],[-9.2,7.5]]){
  assert(Heroes.order(s,x,y))
  const start=s.t
  while(h.state==='move'&&s.phase==='fight'&&s.t-start<5){
   const before={x:h.x,y:h.y}
   C.tick(s)
   onDeck(h)
   assert(distance(before,h)<5,'jumped across an entire bend')
  }
  assert(distance(h,{x,y})<.001)
  assert.notEqual(h.state,'move')
 }
}

// A cast during a long move stops immediately, without changing the magical
// target to the nearest legal mage station. Cooldown and hits stay shared.
for(const target of [wall,C.ground(core.x,core.y)]){
 const s=fight(4),h=s.hero
 assert(Heroes.order(s,-8,5))
 C.tick(s)
 const at={x:h.x,y:h.y},t=s.t
 assert.equal(h.state,'move')
 assert(C.cast(s,target))
 assert(!C.cast(s))
 C.tick(s)
 assert.equal(h.wind?.k,'nova')
 assert.equal(h.move,0)
 assert(distance(h,at)<.001&&distance(h,h.home)<.001)
 const limit=t+Heroes.profile(s).skills.nova.cast+2*dt
 while(s.t<limit&&s.phase==='fight')C.tick(s)
 assert.equal(s.stats.heroCasts.nova,1)
 assert(distance(h.zones.find(z=>z.k==='nova'),target)<.001)
 assert(!C.cast(s))
}

// Queue behind an automatic spell, then take lethal contact damage on its
// next frame. Revival must not spend a cooldown on a stale request.
{
 const s=fight(4),h=s.hero
 const e=s.enemies.find(q=>!q.air&&!q.flight&&!q.support&&!q.iced&&
  !(q.stun>0||q.pinned>s.t||q.trapEnd>s.t))
 const p=C.station(e.x,e.y)
 Object.assign(h,{x:p.x,y:p.y,hp:.01})
 Heroes.windUp(s,'vortex',p,'test')
 assert(C.cast(s))
 assert(s.pendingStar)
 C.tick(s)
 assert.equal(h.state,'down')
 assert.equal(s.pendingStar,null)
 assert(!C.cast(s))
 while(s.phase==='fight'&&!h.hp&&s.t<15)C.tick(s)
 assert(h.hp>0)
 assert.equal(s.stats.heroStarts.nova,0)
 assert(C.ready(s))
}
console.log('法师驻点、旧档兼容、跨桥、移动急停、星落落点与复起清理通过')
