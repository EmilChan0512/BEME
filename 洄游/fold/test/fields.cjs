'use strict'
const assert=require('node:assert/strict')
const B=require('./bridge.cjs')
const maps=['delta','coil','spire']
function empty(id){
 const s=B.create(id)
 B.start(s);s.towers=[];s.hero.cd=200
 s.queue=[{at:200,k:'bud',lane:0}]
 return s
}
const step=(s,n)=>{for(let i=0;i<n;i++)B.tick(s)}
for(const id of maps){
 const s=B.create(id),f=s.field
 assert(f,'missing '+id)
 assert(B.waveCount(s)>=5)
 assert(f.lanes.length>=3&&s.slots.length>=24)
 assert.equal(s.slots.length,new Set(s.slots.map(p=>p.id)).size)
 for(const g of f.gates){
  const a=B.point(f.lanes[g.from],g.at),b=B.point(f.lanes[g.to],g.landing)
  assert(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<.01&&a.z>b.z)
  assert(!B.moveHero(s,a),'hinge cannot be occupied')
 }
 for(const route of f.lanes){
  const q=empty(id),e=B.spawn(q,'drum',false,route.id)
  step(q,6000)
  assert(!e.hp,'open path '+id+route.id)
 }
 for(const wave of f.waves)for(const [at,k,n,lane] of wave){
  assert(at>=0&&k&&n>0&&f.lanes[lane])
 }
}
{
 const s=empty('delta')
 assert(B.cut(s,1)&&!B.cut(s,0))
 assert.deepEqual(s.gates.map(g=>g.open),[false,true])
 assert.equal(B.pickGate(s),-1,'spent controls show no suggested gate')
 const a=B.spawn(s,'drum',true,0),b=B.spawn(s,'drum',true,1)
 step(s,1100)
 assert(!a.hp&&b.z===0)
 assert.deepEqual(s.mines,[5,8])
 assert(B.retry(s))
 assert.deepEqual(s.mines,[8,8])
 assert(s.gates.every(g=>!g.open))
}
{
 const s=empty('delta')
 s.mines[0]=0
 const e=B.spawn(s,'drum',true,0)
 step(s,760)
 assert(e.z===0&&e.lane===4&&e.y<15)
 step(s,800)
 assert.equal(s.hp,9)
}
{
 const s=empty('spire')
 const e=B.spawn(s,'crown',true,0)
 assert(B.cut(s,0)&&B.cut(s,1)&&!B.cut(s,2))
 step(s,1080)
 assert.equal(s.stats.falls,2)
 assert.equal(s.stats.chain,1)
 assert.equal(e.z,0)
 assert.equal(e.lane,2)
 assert(e.hp>0)
}
{
 const s=empty('coil')
 const fly=B.spawn(s,'wing',true,0)
 assert(B.cut(s,0))
 step(s,590)
 assert(fly.z===3&&fly.lane===0)
}
{
 const s=B.create('delta')
 assert(B.reserve(s,0))
 assert(B.reserve(s,1))
 assert.deepEqual(s.preset,[1])
 assert(B.undo(s))
 assert.deepEqual(s.preset,[0])
 assert(B.reserve(s,1))
 B.start(s)
 assert(!B.reserve(s,0))
 step(s,1050)
 assert(!s.gates[0].open&&s.gates[1].open)
 assert(B.retry(s))
 assert.deepEqual(s.preset,[1])
}
{
 const s=B.create('spire')
 assert(B.moveHero(s,{x:-11,y:19,z:24}))
 assert(B.moveHero(s,{x:-5,y:28,z:12}))
 assert(!B.moveHero(s,{x:0,y:0,z:24}))
 const mid={k:'rail',x:-5,y:13.08,z:12}
 assert(!B.canHit(s,mid,{x:-5,y:19,z:24,hp:1}))
 assert(!B.canHit(s,mid,{x:-5,y:11,z:0,hp:1}))
 B.start(s);B.cut(s,1)
 assert(B.canHit(s,mid,{x:-5,y:11,z:0,hp:1}))
}
for(const [id,keys,plan] of [
 ['delta',[1],'left right foot west east bendL bendR left+ right+'],
 ['coil',[],'foot right a2 center# blockR# b2 b4 inner left right+ foot+'],
 ['coil',[1],'foot right a2 center# blockR# b2 b4 inner left right+ foot+'],
 ['spire',[0,1],'foot right near* mid center# east# sky1 deck1 end bend right+ mid+ near+ foot+'],
 ['spire',[1,2],'foot right near* mid center# east# sky1 deck1 end bend right+ mid+ near+ foot+']
]){
 const s=B.create(id),orders=plan.split(' ')
 for(const k of keys)assert(B.reserve(s,k))
 do{
  while(orders.length){
   const code=orders[0],slot=code.replace(/[+#*]/,'')
   if(!(code.endsWith('+')?B.change(s,slot,'up'):B.build(s,slot,code.endsWith('#')?'wall':code.endsWith('*')?'bell':'rail')))break
   orders.shift()
  }
  const before=s.money
  B.start(s);step(s,120*60)
  assert.equal(s.phase,s.wave+1===B.waveCount(s)?'won':'clear',id+' '+keys+' '+s.wave)
  if(s.phase==='clear')assert.equal(s.money,before+6+s.stats.bonus)
  if(!keys.length)assert(!s.stats.falls)
 }while(B.next(s))
}
console.log('大地图路径、双矿、飞越、射界、收桥预约、撤销、连坠与五种通关路线通过')
