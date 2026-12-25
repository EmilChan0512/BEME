'use strict'
const {B,E}=require('./voyage.cjs')
const assert=require('node:assert/strict')
const save=s=>JSON.parse(JSON.stringify(E.pack(s)))
const restore=s=>{const q=E.restore(save(s));assert(q);return q}
function draft(seed,origin='arc',perk=''){
 const s=E.start(seed,origin,perk)
 for(let i=0;i<3;i++){
  B.start(s);s.queue=[];B.tick(s)
  if(i<2)B.next(s)
 }
 assert(E.finish(s))
 return s
}
module.exports={draft}
if(require.main===module){
 const seen=new Set()
 for(let seed=0;seed<160;seed++){
  const s=draft(seed)
  for(const map of [s.map,'tide']){
   const weapons=seed%2?['saw','mortar']:[]
   const q={map,run:{...s.run,trail:[{map,deck:2,weapons}]}}
   const a=E.offers(q)
   assert.equal(a.length,3)
   assert.equal(typeof E.flip,'function','一轮奖励应有两组改装')
   assert(E.flip(q))
   const b=E.offers(q)
   assert.equal(new Set([...a,...b]).size,6)
   assert(E.flip(q))
   assert.deepEqual(E.offers(q),a)
   for(const k of [...a,...b]){
    assert.equal(!!E.mods[k][3],map==='tide')
    seen.add(k)
   }
  }
 }
 assert.equal(seen.size,36)
 for(const id of seen)if(!E.mods[id][3]){
  const s=draft(4,'forge',id)
  for(let i=0;i<2;i++){
   assert(!E.offers(s).includes(id))
   E.flip(s)
  }
 }
 const s=draft(0)
 const first=E.offers(s)
 E.flip(s)
 const backup=E.offers(s)
 const q=restore(s)
 assert.deepEqual(E.offers(q),backup)
 assert(!E.pick(q,first[0]))
 assert(E.pick(q,backup[0]))
 assert(!E.flip(q))
 assert(E.trade(q,'supply'))
 const next=restore(E.travel(q,'tide'))
 assert.deepEqual(next.run.perks,[backup[0]])
 const old=save(draft(0))
 delete old.run.trail[0].deck
 const prior=E.restore(old)
 assert.deepEqual(E.offers(prior),['pierce','sky','brace'])
 assert(E.pick(prior,'sky'))
 assert.deepEqual(restore(prior).run.perks,['sky'])
 const altered=save(prior)
 altered.run.trail[0].pick='rain';altered.run.perks=['rain']
 assert.equal(E.restore(altered),null)
 // Isolate a wave in the real simulator. All enemies, shots, damage, wall
 // contacts and earnings below run through the same fixed time step as play.
 function fight(perks,build=[],map='mine',hero=false){
  const a=B.create(map)
  a.run={perks,step:'battle',rewinds:3,weather:'calm'}
  a.money=50
  for(const [p,k] of build)assert(B.build(a,p,k))
  B.start(a);a.queue=[]
  if(!hero)a.hero.cd=999
  if(!hero&&!perks.includes('pollen'))B.on(a,'nest').cd=999
  return a
 }
 function add(a,x,y,k='ram',z=0){
  const e=B.spawn(a,k,z>0)
  Object.assign(e,{x,y,z,speed:0})
  return e
 }
 function shot(a,id){
  B.on(a,id).cd=0;B.tick(a)
 }
 {
  const a=fight(['barb','shatter'],[['south','rail']])
  const e=add(a,.33,5)
  for(let i=0;i<3;i++)shot(a,'south')
  assert(e.slow>1.7)
  const old=e.hp
  shot(a,'south')
  assert(Math.abs(old-e.hp-20*1.32*1.45)<.01,'倒刺弦应触发脆裂')
 }
 {
  const a=fight(['shower'],[['west','rail']])
  const u=add(a,-6,11,'wing',3),v=add(a,-5,10,'wing',3)
  B.tick(a)
  assert(u.hp<u.max&&v.hp<v.max)
 }
 {
  const a=fight(['rain'],[['south','rail']])
  const left=add(a,-3,4),right=add(a,3,4)
  for(let i=0;i<4;i++)shot(a,'south')
  assert.equal(right.hp,right.max)
  shot(a,'south')
  assert(right.hp<right.max&&left.hp<left.max)
 }
 {
  const a=fight(['pollen'])
  const e=add(a,-2,3)
  B.tick(a);assert(e.markUntil>a.t)
  assert.equal(e.max-e.hp,8)
  shot(a,'nest')
  assert.equal(e.max-e.hp,18)
 }
 {
  const a=fight(['skyBell'],[['near','bell']])
  const e=add(a,-2.3,7,'wing')
  B.tick(a);assert(e.hp<e.max&&e.stun>0)
 }
 {
  const a=fight(['chain'],[],'mine',true)
  B.on(a,'nest').cd=999
  const enemies=[1,2,3,4].map(x=>add(a,x,2))
  B.tick(a)
  assert.equal(enemies.filter(e=>e.hp<e.max).length,3)
 }
 {
  const a=fight(['dash'])
  const e=add(a,-6,9,'drum',3)
  assert(B.moveHero(a,{x:-6,y:9,z:3}))
  assert(e.stun>0&&e.hp<e.max)
  const hp=e.hp
  B.moveHero(a,{x:-3,y:9,z:3})
  assert.equal(e.hp,hp,'连续拖动不可绕过冷却')
 }
 {
  const a=fight(['burst','echoWall'],[['back','wall']])
  const t=B.on(a,'back'),e=add(a,0,5)
  t.hp=.1;B.tick(a)
  assert.equal(t.hp,68);assert(e.stun>0&&e.hp<e.max)
  t.hp=.1;e.stun=0;B.tick(a);assert.equal(t.hp,0)
  B.retry(a);B.start(a);a.queue=[]
  B.on(a,'back').hp=.1;add(a,0,5);B.tick(a)
  assert.equal(B.on(a,'back').hp,68)
 }
 {
  const a=fight(['storm'])
  const e=add(a,0,9,'wing',3)
  B.cut(a);assert.equal(e.hp,0)
  const f=fight(['storm'],[],'spire'),g=f.gates[0]
  const q=B.spawn(f,'drum',true,0)
  q.run=g.at-2.5;B.tick(f)
  assert(B.cut(f,0));assert(q.hp<q.max)
 }
 {
  const a=fight(['snare','cushion','salvage'],[['lip','wall']])
  const wall=B.on(a,'lip')
  wall.hp=50
  const e=add(a,0,9,'drum',3)
  add(a,0,9,'drum',3)
  B.cut(a)
  for(let i=0;i<45;i++)B.tick(a)
  assert.equal(a.stats.falls,2)
  assert(e.slow>1);assert(wall.hp>50)
  a.enemies=[];B.tick(a)
  assert.equal(a.money,47+4+3+1)
 }
 {
  const a=fight(['reserve','flawless'])
  B.tick(a)
  assert.equal(a.money,50+4+3+2+1)
  assert.equal(a.stats.modParts,3)
  const b=fight(['flawless'])
  b.hp=7;B.tick(b);assert.equal(b.hp,8)
 }
 {
  const a=fight(['alarm'])
  add(a,0,.5,'bud');const e=add(a,0,10)
  B.tick(a);assert(e.stun>1.5)
 }
 {
  const a=fight(['renew'])
  a.hp=1;add(a,0,.5);B.tick(a)
  assert.equal(a.hp,4);assert.equal(a.phase,'clear')
  B.next(a);B.start(a);a.queue=[];a.hp=1;add(a,0,.5);B.tick(a)
  assert.equal(a.phase,'lost')
  const b=fight(['renew'])
  add(b,0,.5,'king');B.tick(b)
  assert.equal(b.phase,'lost')
 }
 console.log('36 件改装均可抽取，选卡换组、旧档、联动及原有 18 件实战效果通过')
}
