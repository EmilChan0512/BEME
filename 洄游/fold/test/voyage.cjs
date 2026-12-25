'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const source=['content','bridge/terrain','bridge/growth','bridge/fortune','bridge/rules','bridge/voyage'].map(file=>
 fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8')).join('\n')
const [B,E,G,F]=Function(source+';return [Bridge,Voyage,Growth,Fortune]')()
module.exports={B,E,G,F}
if(require.main===module){
 const saves=s=>JSON.parse(JSON.stringify(E.pack(s)))
 const load=s=>{const t=E.restore(saves(s));assert(t);return t}
 const fresh=()=>E.start(2,'arc')
 const start=fresh()
 assert.equal(start.hp,12)
 assert.equal(start.money,10)
 assert.equal(start.map,fresh().map)
 assert.deepEqual(new Set(Array.from({length:24},(_,i)=>E.start(i,'arc').map)),new Set(['mine','valley']))
 assert.equal(E.travel(start,'spire'),null)
 assert.equal(E.pick(start,'bows'),false)
 assert.equal(E.start(3,'nope'),null)
 assert.equal(E.start(3,'forge','fake'),null)
 const inherited=E.start(2,'forge','bows')
 assert.equal(inherited.money,7)
 assert.deepEqual(load(inherited).run.perks,['bows'])
 assert(B.build(start,'south','rail'))
 B.start(start)
 const restored=load(start)
 assert.equal(restored.phase,'plan')
 assert.equal(restored.money,6)
 assert(B.on(restored,'south'))
 // Lose the same wave four times. Refresh must never refill the retries.
 let lost=fresh()
 lost.hp=1
 for(let j=3;j>=0;j--){
  assert(B.start(lost))
  for(let i=0;lost.phase==='fight'&&i<7200;i++)B.tick(lost)
  assert.equal(lost.phase,'lost')
  E.finish(lost)
  lost=load(lost)
  assert.equal(lost.run.rewinds,j)
  assert.equal(lost.hp,0)
  assert.equal(B.retry(lost),j>0)
  if(j){assert.equal(lost.hp,1);lost=load(lost)}
 }
 assert.equal(lost.run.step,'lost')
 assert.equal(lost.run.trail.length,1)
 assert(!E.finish(lost))
 // Defend the real opening wave, then resolve its last wave with known finances.
 let s=fresh()
 B.build(s,'south','rail');B.build(s,'back','wall')
 s.policy=2;B.start(s)
 while(s.phase==='fight')B.tick(s)
 assert.equal(s.phase,'clear')
 const money=s.money
 s=load(s)
 assert(B.next(s))
 assert.equal(s.money,money)
 assert(!B.next(s))
 s.log.push({...s.log[0]});s.wave=2;s.hp=8;s.money=5
 B.start(s);s.queue=[];B.tick(s)
 assert.equal(s.phase,'won')
 assert(E.finish(s));assert(!E.finish(s));assert(!B.retry(s))
 const cash=s.money
 assert.equal(cash,5+s.stats.bonus)
 const options=E.offers(s)
 assert.equal(new Set(options).size,3)
 assert.deepEqual(E.offers(load(s)),options)
 assert(!E.pick(s,'fake'));assert(E.pick(s,options[0]));assert(!E.pick(s,options[1]))
 s=load(s)
 assert.equal(s.run.step,'camp')
 assert(!E.trade(s,'fake'))
 assert(E.trade(s,'supply'));assert(!E.trade(s,'supply'))
 s=load(s)
 assert.equal(s.run.step,'route')
 assert(!E.travel(s,s.map));assert(!E.travel(s,'spire'))
 assert(E.routes(s).includes('cargo'))
 const next=E.travel(s,'cargo')
 assert.equal(next.hp,8)
 assert.equal(next.money,s.money+7)
 assert.equal(next.origin,'arc')
 assert.deepEqual(next.run.perks,[options[0]])
 assert.equal(next.wave,0)
 assert(!B.on(next,'south'))
 assert.equal(next.log.length,0)
 assert.equal(next.run.trail.length,1)
 assert.equal(load(next).run.weather,next.run.weather)
 const bogus=saves(next)
 bogus.run.trail[0].map='spire'
 assert.equal(E.restore(bogus),null)
 assert.equal(E.restore({...saves(next),run:{...next.run,perks:['bogus']}}),null)
 assert.equal(E.restore({...saves(next),plan:{...saves(next).plan,hp:55}}),null)
 assert.equal(E.restore(null),null)
 // Damage and income upgrades must change the real simulation.
 function trial(origin,perk){
  const q=E.start(2,origin,perk)
  B.build(q,'south','rail');B.start(q);q.queue=[]
  const e=B.spawn(q,'ram',false);e.y=3.5;e.x=0
  B.tick(q);B.tick(q)
  return [q.hero.damage,B.on(q,'south').damage,B.on(q,'south').cd,B.on(q,'nest').damage]
 }
 const baseline=trial('forge','')
 assert(trial('arc','')[0]>baseline[0])
 assert(trial('swarm','')[3]>baseline[3])
 assert(trial('arc','')[2]>baseline[2])
 assert(trial('forge','bows')[1]>baseline[1])
 assert(trial('arc','pierce')[1]>baseline[1])
 const protect=E.start(2,'arc','guard')
 B.start(protect);protect.queue=[]
 for(let i=0;i<2;i++){const e=B.spawn(protect,'ram',false);e.y=.5}
 B.tick(protect)
 assert.equal(protect.hp,8)
 assert.equal(protect.stats.leaks,4)
 const rich=E.start(2,'arc','income')
 B.start(rich);rich.queue=[];B.tick(rich)
 assert.equal(rich.money,7+4+1+rich.stats.bonus)
 const mobile=fresh()
 B.start(mobile);mobile.queue=[]
 assert(B.moveHero(mobile,{x:-6,y:9,z:3}))
 B.tick(mobile)
 const continued=load(mobile)
 B.next(continued)
 assert.equal(continued.hero.z,3,'结算时刷新应保留上一波结束时的驻守位置')
 const invalid=saves(mobile)
 invalid.end.stats.crushed='坏数据'
 assert.equal(E.restore(invalid),null)
 for(const seed of Array.from({length:20},(_,i)=>i)){
  const camp=E.restore(saves(s))
  camp.run.step='camp';camp.run.seed=seed
  const [, ,dh,dm,dr]=E.deals(camp).risk
  camp.hp=4;camp.money=5;camp.run.rewinds=1
  assert(E.trade(camp,'risk'))
  assert.deepEqual([camp.hp,camp.money,camp.run.rewinds],[4+dh,5+dm,1+dr])
 }
 console.log('远征开局、角色特性、改装战效、跨图转移、结算幂等、限次回溯与断点校验通过')
}
