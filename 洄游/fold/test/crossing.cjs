'use strict'
// node test/crossing.cjs
const assert=require('node:assert/strict')
const {simulation,engine}=require('../story/build.cjs')
const {Crossing:C,Bridge:B,Heroes,Pile}=simulation()

// No story from the field book or laboratory storage is included.
assert(!/fold\.bridge\.|工房十三个人|花名册|const Letters=/.test(engine))

function advance(run,play,record){
 const s=C.prepare(run)
 assert(C.begin(s,run))
 assert(!C.begin(s,run))
 assert.equal(s.queue.length,s.lab.count)
 const paths=new Set(s.queue.map(x=>x.lane))
 assert.deepEqual([...paths].sort(),run.wave?[0,1]:[0])
 for(const q of s.queue)if(s.lab.foes[q.k].air)assert.equal(q.lane,0)
 while(s.t<120&&s.phase==='fight'){
  if(play&&C.ready(s)){
   const tip=C.aim(s)
   assert(Number.isFinite(tip.x)&&Number.isFinite(tip.y))
   assert(C.cast(s))
   assert(!C.cast(s))
  }
  C.tick(s)
  if(record)record(s)
 }
 assert(['won','lost'].includes(s.phase))
 if(s.phase==='won')assert.equal(s.queue.length+s.enemies.length,0)
 return s
}

// All six effects must change the actual battle state, stack additively and
// leave an unrelated run untouched. No unearned claims or re-rolls on reload.
const initial=C.fresh()
const baseline=C.config(initial)
assert(C.valid(initial))
for(const id of C.keys){
 const run=C.fresh(),n=C.prizes[id].step
 for(let i=1;i<=2;i++){
  const ids=C.keys.filter(k=>k!==id)
  run.offer=[ids[0],id,ids[1]]
  assert(C.valid(run))
  assert(!C.claim(run,ids[2]))
  assert(!C.begin(C.prepare(run),run))
  const copy=structuredClone(run)
  assert.deepEqual(C.deal(copy),run.offer)
  assert(C.claim(run,id))
  assert(!C.claim(run,ids[0]))
  run.wave++
  assert(C.valid(run))
  assert.equal(C.bonus(run,id),n*i)
  const s=C.prepare(run)
  const spec=k=>B.on(s,k).spec,base=k=>baseline.towers[k][0]
  const scale=1+n*i/100
  if(id==='bolts')for(const k of ['damage','aimed'])assert.equal(spec('rail')[k],base('rail')[k]*scale)
  if(id==='shield')assert.equal(B.on(s,'wall').hp,baseline.towers.wall[1].hp+n*i)
  if(id==='tome')for(const k of ['vortex','nova','prism'])
   assert.equal(Heroes.profile(s).skills[k].power,baseline.heroes.builds.mage.skills[k].power*scale)
  if(id==='core')assert.equal(s.hp,initial.hp+n*i)
  if(id==='sand')for(const k of ['rail','mortar'])assert.equal(spec(k).rate,base(k).rate*scale)
  if(id==='shell')assert.equal(spec('mortar').blast,base('mortar').blast+n*i)
  assert.deepEqual(C.config(initial),baseline)
 }
}
const offers=new Set()
let seed=31
for(let n=0;n<300;n++){
 const r=C.fresh()
 const ids=C.deal(r,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
 assert.equal(new Set(ids).size,3)
 assert(C.valid(r))
 offers.add(ids.slice().sort().join(','))
}
assert.equal(offers.size,20)
for(const bad of [{offer:['sand','tome','sand']},{wave:3},{wave:1},{hp:-1},{hp:80},
 {rail:initial.mortar},{x:NaN},{y:25},{held:['fake']},{offer:['shell','shield','missing']}])
 assert(!C.valid({...initial,...bad}))

// All pairings of the deployed units use the intended two distinct mounts.
for(const a of C.sites)for(const b of C.sites)if(a!==b){
 const r=C.fresh()
 C.move(r,'rail',a);C.move(r,'mortar',b)
 const s=C.prepare(r)
 for(const [k,index] of [['rail',a],['mortar',b]]){
  const t=B.on(s,k),p=s.field.pads[index]
  assert.deepEqual([t.x,t.y,t.silent],[p.x,p.y,false])
 }
 assert(C.move(r,'rail',b))
 assert.deepEqual([r.rail,r.mortar],[b,a])
}
for(let x=-10;x<12;x+=.35)for(let y=2;y<15;y+=.55){
 const p=C.ground(x,y)
 const q=Pile.rally('heroes',p.x,p.y)
 assert.equal(p.x,q.x);assert.equal(p.y,q.y)
}

// A manual target must reach the same release/impact path as the hero's other
// abilities. The auto-aim command and manual reticle share one cooldown.
const test=C.prepare(initial)
C.begin(test,initial)
assert(!C.cast(test))
while(test.t<4.1)C.tick(test)
assert(C.cast(test,{x:.25,y:5}))
assert(!C.cast(test))
while(!test.stats.heroCasts.nova&&test.t<6)C.tick(test)
assert.equal(test.stats.heroCasts.nova,1)
const effect=test.hero.zones.find(z=>z.k==='nova')
assert.deepEqual([effect.x,effect.y],[.25,5])
assert(!C.cast(test))
while(test.t<8)C.tick(test)
assert.equal(test.stats.heroMeteors,Heroes.profile(test).skills.nova.count)
assert(!C.cast(test))

const f=advance(initial,false)
assert.equal(f.hp,initial.hp,'a beginner can clear the first wave without casting')
assert.equal(f.stats.heroCasts.nova,0)
const stats=[]
let unstopped=0,won=0
for(const active of [false,true])for(const first of C.keys){
 const r=C.fresh()
 const give=k=>{
  r.offer=[k,...C.keys.filter(q=>q!==k).slice(0,2)]
  C.claim(r,k);r.wave++
 }
 give(first)
 const second=advance(r,active)
 assert(second.hp>0||!active)
 r.hp=second.hp
 for(const last of C.keys){
  const end=structuredClone(r)
  end.offer=[last,...C.keys.filter(q=>q!==last).slice(0,2)]
  C.claim(end,last);end.wave++
  const s=r.hp?advance(end,active):second
  if(active){won+=s.hp>0?1:0;stats.push(s.t)}
  else if(s.hp)unstopped++
 }
}
assert.equal(won,36)
assert(unstopped<won)
console.log('六项强化、20 种候选、换防、指定落点与读档校验通过')
console.log('默认布防，36 种强化顺序，不施法通关 '+unstopped+' 组，星落就绪即点通关 '+won+' 组')
console.log('末波用时 '+Math.min(...stats).toFixed(1)+' – '+Math.max(...stats).toFixed(1)+' 秒')
