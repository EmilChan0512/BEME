'use strict'
const {B,E,G,F}=require('./voyage.cjs')
const {orders,gates,parse,shift}=require('./voyage-sweep.cjs')
const {reload}=require('./fortune.cjs')
const assert=require('node:assert/strict')
const defense='foot right mid left bend lower inner sky1 sky2 deck1 center# side# right+ foot+ left+ mid+ right++ foot++'
function clear(s){
 const order=(orders[s.map]||defense).split(' ')
 if(s.field)for(const i of (gates[s.map]||[0,1]))assert(B.reserve(s,i))
 else s.policy=2
 do{
  while(order.length){
   const [slot,k]=parse(order[0])
   if(!(k==='up'?B.change(s,slot,k):B.build(s,slot,k)))break
   order.shift()
  }
  assert(B.start(s))
  while(s.phase==='fight'&&s.t<160){shift(s);B.tick(s)}
  assert(['won','clear'].includes(s.phase),s.map+' '+s.wave+' '+s.phase)
  E.finish(s)
  s=reload(s)
  if(s.phase==='won')break
  assert(G.take(s,G.options(s)[0]))
  s=reload(s)
 }while(s.phase==='plan')
 return s
}
function win(){
 let s=E.start(0,'arc')
 for(const id of ['delta','spire']){
  s=clear(s)
  assert(!E.travel(s,'vault'))
  assert(E.pick(s,E.offers(s)[0]))
  assert(E.trade(s,s.hp<=9&&s.money>=3?'repair':'supply'))
  s=reload(E.travel(s,id))
 }
 s=clear(s)
 assert(E.canEnter(s))
 return s
}
module.exports={win,defense,clear}
if(require.main===module){
 const s=win()
 console.log('天梯井',s.hp,s.money,s.star,s.relics,s.run.perks)
 const next=reload(E.travel(s,'vault'))
 assert(!E.canEnter(next))
 assert.equal(next.run.trail.at(-1).map,'spire')
 assert.equal(next.run.trail.at(-1).failed,false)
 const loss=reload(next)
 loss.run.rewinds=0;loss.hp=1;B.start(loss)
 while(loss.phase==='fight')B.tick(loss)
 assert(E.finish(loss))
 assert.equal(reload(loss).run.step,'lost')
 assert.equal(loss.run.trail.at(-2).failed,false)
 const end=clear(next)
 assert.equal(end.run.step,'won')
 assert.equal(end.run.trail.length,4)
 assert(!E.canEnter(end))
 console.log('日蚀回廊通关',end.hp,end.money,end.run.trail.map(t=>t.map),G.count(end))
}
