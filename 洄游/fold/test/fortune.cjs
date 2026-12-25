'use strict'
const {B,E,G,F}=require('./voyage.cjs')
const assert=require('node:assert/strict')
const reload=s=>{const restored=E.restore(JSON.parse(JSON.stringify(E.pack(s))));assert(restored);return restored}
function session(seed=0){
 const s=E.start(seed,'arc')
 B.build(s,'south','rail')
 B.start(s)
 return s
}
function event(name){
 for(let seed=0;seed<500;seed++){
  const s=E.start(seed,'arc')
  if(F.plan(s).kind!==name)continue
  B.build(s,'south','rail');B.start(s)
  s.enemies=[];s.queue=[{at:120,k:'bud',upper:false}]
  s.t=s.luck.at
  B.tick(s)
  return s
 }
 throw Error('missing '+name)
}
const tick=(s,n)=>{for(let i=0;i<n;i++)B.tick(s)}
const kill=(s,e,t=B.on(s,'south'))=>B.hurt(s,e,1e8,t)
module.exports={session,event,kill,reload,tick}
if(require.main===module){
 assert(F,'缺少战场奇遇')
 const single=B.create()
 B.start(single);assert(!single.luck)
 const seen=new Set()
 for(let seed=0;seed<150;seed++){
  const s=E.start(seed,'arc'),kinds=[]
  for(let wave=0;wave<3;wave++){
   s.wave=wave
   const p=F.plan(s)
   assert.deepEqual(p,F.plan(s))
   if(p.kind){kinds.push(p.kind);seen.add(p.kind)}
  }
  assert(kinds.length>=1&&kinds.length<=3)
  assert.equal(new Set(kinds).size,kinds.length)
 }
 assert.equal(seen.size,6)
 {
  const s=event('gold'),e=s.enemies.find(e=>e.odd==='gold')
  assert(e&&e.hit===0);const cash=s.money
  assert(F.focus(s,e.id))
  kill(s,e);assert.equal(s.money,cash+4)
  kill(s,e);assert.equal(s.money,cash+4)
  assert.equal(reload(s).money,cash)
  assert(B.retry(s));assert.equal(s.money,cash)
  assert(B.start(s));assert.equal(s.luck.kind,'gold')
 }
 {
  const s=E.start(0,'arc')
  assert(B.build(s,'south','mortar'));B.start(s)
  for(const [x,y] of [[0,8],[.8,8],[0,12]]){
   Object.assign(B.spawn(s,'bud',false),{x,y,speed:0})
  }
  const scout=s.enemies.at(-1)
  scout.odd='gold'
  assert(F.focus(s,scout.id))
  B.tick(s)
  assert.equal(s.shots.find(q=>q.kind==='shell').ty,scout.y,'抛石台应优先轰击点选的逃兵')
 }
 {
  const s=E.start(0,'arc')
  s.run.skills.wallLife=4;s.run.perks.push('burst')
  assert(B.build(s,'back','wall'));B.start(s)
  s.hero.cd=B.on(s,'nest').cd=999
  const first=B.spawn(s,'bud',false),scout=B.spawn(s,'dart',false)
  Object.assign(first,{y:6,speed:0})
  Object.assign(scout,{y:7,speed:0,odd:'gold'})
  assert(F.focus(s,scout.id))
  B.tick(s)
  assert(scout.hp<scout.max&&first.hp===first.max,'移动要塞应优先射击点选的逃兵')
 }

 {
  const s=event('pact'),hp=s.hp
  tick(s,730)
  assert(!s.luck.pending&&!F.contract(s,true))
  assert.equal(s.hp,hp)
  assert.equal(s.relics.length,0)
 }
 {
  const s=event('pact')
  assert(F.contract(s,false));assert(!F.contract(s,true))
  assert(!s.stats.luck?.relic)
  const a=event('pact')
  assert(F.contract(a,true));assert(!F.contract(a,true))
  for(const e of a.enemies.slice())kill(a,e)
  assert.equal(a.relics.length,1)
  assert(E.mods[a.relics[0]][3])
  a.queue=[];B.tick(a)
  const q=reload(a);assert.deepEqual(q.relics,a.relics)
  assert(G.take(q,G.options(q)[0]))
  assert.deepEqual(reload(q).relics,a.relics)
 }
 {
  const s=event('meteor')
  tick(s,160);assert.equal(s.luck.stones.length,3)
  const cash=s.money
  for(const q of s.luck.stones.slice())assert(F.crack(s,q.id))
  assert.equal(s.money,cash+3)
  assert(!F.crack(s,1))
 }
 {
  const s=event('rush'),cash=s.money
  for(let i=0;i<10;i++)kill(s,B.spawn(s,'bud',false))
  assert.equal(s.money,cash+4)
 }
 {
  const s=event('escort'),cash=s.money
  tick(s,1200);assert.equal(s.money,cash+3)
 }
 {
  const s=event('breach'),e=s.enemies.find(e=>e.odd==='breach')
  assert(e);kill(s,e);assert.equal(s.relics.length,1)
 }
 {
  const s=session(),t=B.on(s,'south')
  for(let i=0;i<60;i++)kill(s,B.spawn(s,'bud',false))
  assert(F.chosen(s,t));assert(!reload(s).star)
  s.queue=[];B.tick(s)
  const q=reload(s);assert.deepEqual(q.star,s.star)
  assert(B.next(q));assert(B.change(q,'south','sell'))
  assert(!q.star.id);assert(B.build(q,'west','rail'));assert.equal(q.star.id,'west')
  assert(B.undo(q));assert(!q.star.id);assert(B.undo(q));assert.equal(q.star.id,'south')
 }
 console.log('金色逃兵、四种战场奇遇、契约抉择、天选之塔、回溯及存档通过')
}
