'use strict'
const assert=require('node:assert/strict')
const B=require('./bridge.cjs')
const fresh=()=>B.create('cargo')
const advance=(s,n)=>{for(let i=0;i<n&&s.phase==='fight';i++)B.tick(s)}
const halt=()=>{
 const s=fresh()
 B.start(s)
 s.queue=[{at:100,upper:false,k:'bud'}]
 return s
}
assert.equal(B.waveCount(fresh()),5)
assert.equal(B.waveCount(B.create('mine')),3)
for(const map of ['mine','valley']){
 const s=B.create(map)
 assert(!B.dismantle(s))
 B.start(s)
 assert(!B.releaseCargo(s))
}
{
 const s=halt()
 assert(!B.dismantle(s))
 assert(B.releaseCargo(s))
 assert(!B.releaseCargo(s))
 advance(s,23)
 assert.equal(s.cargo,'moving')
 assert(!s.crate)
 advance(s,50)
 assert(s.crate.hp>0)
 const enemy=B.spawn(s,'bud',false)
 enemy.y=s.crate.y+.75
 advance(s,36)
 assert(enemy.y>s.crate.y)
 assert(s.crate.hp<s.crate.max)
 assert(B.cut(s))
 assert(!B.releaseCargo(s))
 s.enemies=[];s.queue=[]
 B.tick(s)
 assert.equal(s.money,11)
 assert.equal(s.stats.bonus,0)
 assert(B.retry(s))
 assert.equal(s.money,7)
 assert(!s.crate&&!s.open)
 assert.equal(s.cargo,'loaded')
}
{
 const s=halt()
 assert(B.cut(s))
 assert.equal(s.cargo,'moving')
 advance(s,80)
 assert(s.crate)
 s.queue=[];B.tick(s)
 assert(B.next(s))
 assert(!s.open&&!s.crate)
 assert.equal(s.cargo,'loaded')
}
{
 const s=halt()
 const thief=B.spawn(s,'wing',true)
 thief.x=B.exit
 B.tick(s)
 assert.equal(s.cargo,'stolen')
 assert(!B.releaseCargo(s))
 assert(B.cut(s))
 assert(!s.crate)
 s.queue=[];B.tick(s)
 assert.equal(s.money,11)
 assert(B.next(s))
 assert.equal(s.cargo,'loaded')
 assert(!s.open)
}
{
 const s=fresh()
 for(let i=0;i<4;i++){
  B.start(s)
  s.queue=[]
  B.tick(s)
  assert.equal(s.stats.bonus,1)
  B.next(s)
 }
 assert.equal(s.money,27)
 assert(B.dismantle(s))
 assert.equal(s.money,30)
 assert(!B.dismantle(s))
 assert(B.undo(s))
 assert(!s.open&&!s.scrapped&&s.money===27)
}
{
 const s=fresh()
 assert(B.dismantle(s))
 assert(B.build(s,'south','rail'))
 assert(B.undo(s)&&s.scrapped&&s.open)
 assert.equal(s.money,10)
 B.start(s)
 assert(!B.cut(s)&&!B.releaseCargo(s))
 s.queue=[]
 const roller=B.spawn(s,'drum',true)
 roller.x=-1.88
 advance(s,65)
 assert(!roller.upper&&roller.z===0)
 assert(B.retry(s)&&s.open&&s.scrapped&&s.money===10)
 B.start(s)
 s.queue=[]
 // Isolate the destination from our pod and the pilot's interception.
 s.towers=[];s.hero.cd=99
 const wing=B.spawn(s,'wing',true)
 wing.x=0
 advance(s,20)
 assert(wing.y<9&&wing.z<3)
 advance(s,650)
 assert.equal(s.hp,10)
 assert.equal(s.stats.bonus,0)
 assert(B.next(s))
 assert(s.open&&s.scrapped&&!B.dismantle(s)&&s.money===14)
 assert(!B.undo(s))
}
{
 const s=halt()
 s.towers=[];s.hero.cd=99
 const thief=B.spawn(s,'wing',true)
 thief.x=B.cable(0).x
 B.tick(s)
 assert.equal(s.cargo,'stolen')
 assert.equal(s.enemies.length,0)
 const next=B.spawn(s,'drum',true)
 next.x=B.cable(0).x
 B.tick(s)
 assert(next.riding&&!next.upper)
 for(let i=0;next.riding&&i<240;i++){
  const {x,y,z}=next
  B.tick(s)
  assert(Math.hypot(next.x-x,next.y-y,next.z-z)<.16,'滑索位置连续')
 }
 assert(!next.riding&&next.z===0)
 advance(s,450)
 assert.equal(s.hp,9)
}
{
 const s=halt()
 s.towers=[];s.hero.cd=99
 B.releaseCargo(s)
 const e=B.spawn(s,'drum',true)
 e.x=B.cable(0).x
 advance(s,235)
 assert(!e.riding&&e.y>s.crate.y&&s.crate.hp<s.crate.max)
}
{
 const s=halt()
 assert(B.releaseCargo(s))
 advance(s,61)
 const boss=B.spawn(s,'crown',true)
 boss.x=0
 assert(B.cut(s))
 advance(s,36)
 assert.equal(s.stats.falls,1)
 assert.equal(s.crate.hp,15,'落点附近的货箱也会被重甲砸伤')
}
for(const tactic of ['hold','auto','scrap']){
 const s=fresh()
 if(tactic==='scrap')assert(B.dismantle(s))
 if(tactic==='auto')s.policy=2
 const orders=['west rail','back wall','east rail','near bell','south rail','bend rail','west up']
 for(let i=0;i<5;i++){
  while(orders.length){
   const [id,k]=orders[0].split(' ')
   if(!(k==='up'?B.change(s,id,'up'):B.build(s,id,k)))break
   orders.shift()
  }
  B.start(s)
  advance(s,90*60)
  assert.equal(s.phase,i===4?'won':'clear',tactic+' '+(i+1))
  if(i!==4)assert(B.next(s))
 }
 if(tactic==='hold')assert(s.log.filter(w=>w.bonus).length>=3)
 if(tactic==='auto')assert(s.log.some(w=>w.crushed))
 if(tactic==='scrap')assert(s.log.every(w=>!w.bonus&&w.cargo==='gone'))
}
console.log('悬仓完整五波守仓、自动收桥、拆仓通关与放货、截货、滑索、跨波账目通过')
