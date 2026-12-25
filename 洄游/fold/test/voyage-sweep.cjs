'use strict'
const assert=require('node:assert/strict')
const {B,E,G}=require('./voyage.cjs')
const orders={
 mine:'south back# east south+ near* west bend',
 valley:'south back# east south+ near* west bend',
 cargo:'west back# east near* south bend west+',
 delta:'left right foot west east bendL bendR left+ right+ foot+',
 coil:'foot right a2 center# blockR# b2 b4 inner left right+ foot+ right++',
 tide:'left right foot mid near north high east low left+ right+ mid+ foot+',
 rift:'foot right near a2 bend left sky1 a1 a3 a4 foot+ right+ near+',
 spire:'foot right near* mid center# east# sky1 deck1 end bend right+ mid+ near+ foot+ right++'
}
const gates={delta:[1],coil:[1],spire:[0,1],tide:[1],rift:[]}
const parse=code=>[code.replace(/[+#*]/g,''),code.endsWith('+')?'up':code.endsWith('#')?'wall':code.endsWith('*')?'bell':'rail']
const choose=(s,size,side)=>{
 const ids=E.routes(s)
 if(gates[s.map])return size===5?ids.at(-1):'spire'
 if(s.run.trail.length===1)return ids[size===3?2+Math.floor(side/2):side%2]
 return ids[side]
}
function shift(s){
 if(s.map==='tide'&&!s.shifted&&B.tideCount(s)>=6||s.map==='rift'&&!s.shifted&&s.wave<5&&s.t>6)B.shift(s)
}
function simulate(seed,origin,size,side){
 let s=E.start(seed,origin),seconds=0
 const restore=()=>{s=E.restore(JSON.parse(JSON.stringify(E.pack(s))));assert(s)}
 for(let n=0;n<5;n++){
  const order=orders[s.map].split(' ')
  if(n>0){
   assert(B.scheduleFor(s).some(([at])=>at>=30),'远征后续地图要有第二批增援')
   assert.deepEqual(B.scheduleFor(E.restore(E.pack(s))),B.scheduleFor(s))
  }
  if(gates[s.map])for(const i of gates[s.map])B.reserve(s,i)
  else s.policy=2
  do{
   while(order.length){
    const [slot,k]=parse(order[0])
    if(!(k==='up'?B.change(s,slot,k):B.build(s,slot,k)))break
    order.shift()
   }
   restore()
   if(s.map==='spire'&&s.wave===6){
    const boss=B.scheduleFor(s).filter(([,kind])=>kind==='king')
    assert.equal(boss.length,1)
    assert(boss[0][0]>30,'铁冕应在最后一批护卫中抵达')
   }
   assert(B.start(s))
   while(s.phase==='fight'&&s.t<160){shift(s);B.tick(s)}
   assert.notEqual(s.phase,'fight')
   seconds+=s.t
   E.finish(s)
   if(s.phase==='lost')return {failed:s.map+'/'+(s.wave+1),seed,origin}
   restore()
   if(s.phase==='won')break
   const levels=G.count(s)
   assert(G.take(s,G.options(s)[0]))
   assert.equal(G.count(s),levels+1)
  }while(s.phase==='plan')
  if(s.map==='spire'){
   assert.equal(s.run.step,'won')
   assert.equal(s.run.trail.length,size)
   assert.equal(new Set(s.run.trail.map(a=>a.map)).size,size)
   assert(!E.travel(s,'mine'))
   assert.equal(G.count(s),s.run.trail.reduce((sum,a)=>sum+a.waves-1,0))
   return {seed,origin,route:s.run.trail.map(a=>a.map).join('/'),skills:G.count(s),hp:s.hp,parts:s.money,seconds:Math.round(seconds)}
  }
  assert.equal(s.run.step,'gift')
  const offers=E.offers(s)
  assert.equal(new Set(offers).size,3)
  assert(offers.every(id=>!s.run.perks.includes(id)&&!!E.mods[id][3]===!!s.field))
  assert(E.pick(s,offers[0]));restore()
  const before=s.hp
  if(s.hp<=9&&s.money>=3){
   assert(E.trade(s,'repair'));assert.equal(s.hp,Math.min(12,before+4))
  }else assert(E.trade(s,'supply'))
  restore()
  const id=choose(s,size,side),cash=s.money+G.value(s,'campParts'),health=Math.min(12,s.hp+G.value(s,'campHeal'))
  s=E.travel(s,id)
  assert(s);assert.equal(s.money,cash+B.create(id).money)
  assert.equal(s.hp,health)
 }
 throw Error('route did not end')
}
module.exports={orders,gates,parse,choose,shift}
if(require.main===module){
 const n=Number(process.argv[2]||12)
 const results=Array.from({length:n},(_,i)=>simulate(i,['arc','forge','swarm'][i%3],3+Math.floor(i/2)%3,i%2+2*(Math.floor(i/6)%2)))
 console.table(results)
 for(const count of [3,4,5])assert(results.some(r=>r.route?.split('/').length===count),'无法完成 '+count+' 图路线')
 if(n>=12)assert(results.some(r=>r.route?.includes('tide')&&r.route.includes('rift')),'两张新地图应可在同一轮通关')
 console.log('完整远征',results.filter(r=>r.route).length,'/',n)
}
