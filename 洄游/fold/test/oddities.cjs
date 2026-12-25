'use strict'
const assert=require('node:assert/strict')
const {B,E}=require('./voyage.cjs')
const step=(s,n)=>{for(let i=0;i<n;i++)B.tick(s)}
function isolated(map){
 const s=B.create(map)
 assert(s.field,'缺少 '+map+' 地形')
 assert(B.start(s))
 s.queue=[{at:240,k:'bud',lane:0}];s.towers=[];s.hero.cd=240
 return s
}
{
 const s=isolated('tide')
 const group=Array.from({length:6},()=>B.spawn(s,'bud',false,1))
 for(const e of group)e.run=60
 step(s,3)
 const p=group.map(e=>[e.x,e.y])
 assert(B.shift(s))
 assert(!B.shift(s))
 assert.equal(B.fieldBonus(s),2)
 for(const g of s.gates)assert.equal(g.to,2)
 step(s,1)
 group.forEach((e,i)=>{
  assert.equal(e.lane,2)
  assert(Math.hypot(e.x-p[i][0],e.y-p[i][1])<.2,'换向不能瞬移')
 })
 const before=B.spawn(s,'drum',true,0)
 assert(B.cut(s,0))
 step(s,440)
 assert.equal(before.lane,2)
 assert.equal(before.z,0)
 step(s,4000)
 assert(group.every(e=>!e.hp),'潮道不能无限循环')
 assert(B.retry(s))
 assert(!s.shifted&&s.gates[0].to===1)
 B.start(s);s.queue=[];step(s,1)
 assert(B.next(s))
 assert.equal(s.gates[0].to,2,'下波自然反向')
 assert(B.scheduleFor(s).some(a=>a[3]===2))
}
for(const short of [false,true]){
 const s=isolated('rift')
 if(short){assert(B.shift(s));assert(!B.shift(s))}
 const roller=B.spawn(s,'drum',true,0)
 for(let i=0;i<1500&&roller.lane===0;i++)B.tick(s)
 assert.equal(roller.lane,short?4:1)
 assert.equal(roller.z,short?0:3)
 assert.equal(B.fieldBonus(s),short?1:0)
 assert(B.shift(s),'星门冷却后可再次切换')
 step(s,4000)
 assert(!roller.hp&&s.hp===9)
}
for(const map of ['tide','rift']){
 const s=B.create(map)
 for(const g of s.gates){
  const p=B.point(s.field.lanes[g.to],g.landing)
  assert(Math.hypot(p.x-g.x,p.y-g.y)<.01&&p.z<g.z)
 }
 assert.equal(new Set(s.slots.map(q=>q.id)).size,s.slots.length)
 const r=E.start(0,'arc')
 r.run.step='route';r.run.trail=[{map:'mine'},{map:'cargo'}]
 const q=E.travel(r,map)
 assert(q&&q.field&&B.scheduleFor(q).every(a=>q.field.lanes[a[3]]))
}
const {orders,gates,parse,shift}=require('./voyage-sweep.cjs')
for(const id of ['tide','rift']){
 const s=B.create(id),plan=orders[id].split(' ')
 for(const k of gates[id])B.reserve(s,k)
 do{
  while(plan.length){
   const [p,k]=parse(plan[0])
   if(!(k==='up'?B.change(s,p,k):B.build(s,p,k)))break
   plan.shift()
  }
  B.start(s)
  while(s.phase==='fight'&&s.t<160){shift(s);B.tick(s)}
  console.log(id,s.wave+1,s.phase,s.hp,s.stats.bonus)
  assert.equal(s.phase,s.wave+1===B.waveCount(s)?'won':'clear')
 }while(B.next(s))
}
console.log('潮汐换向、反向坠落、星门两出口、冷却、奖励、路径与远征接入通过')
