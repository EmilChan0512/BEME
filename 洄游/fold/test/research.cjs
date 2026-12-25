'use strict'
const assert=require('node:assert/strict')
const {B,E}=require('./voyage.cjs')
const {clear}=require('./secret.cjs')
const {orders}=require('./voyage-sweep.cjs')
const {reload}=require('./fortune.cjs')
function place(s,slot,kind){
 assert(B.build(s,slot,kind))
 assert(B.change(s,slot,'up'))
 assert(B.change(s,slot,'up'))
 return B.on(s,slot)
}
function bellRun(){
 let s=clear(E.start(1,'arc'))
 assert(E.pick(s,'echo')&&E.trade(s,'supply'))
 s=E.travel(s,'coil')
 place(s,'foot','bell')
 return s
}
function finalPair(s){
 const saved=orders.spire
 try{
  orders.spire='foot near* right foot+ near+ foot+ near+ mid center# east# sky1 deck1 end bend right+ mid+ right++'
  return clear(s)
 }finally{orders.spire=saved}
}
module.exports={bellRun,finalPair}
if(require.main===module){
 const x=B.create('mine')
 assert(B.build(x,'south','rail')&&B.change(x,'south','sell'))
 assert.equal(x.money,7)
 let s=E.start(1,'arc')
 s.money=30
 place(s,'south','bell')
 assert(B.change(s,'south','sell'))
 assert.equal(s.money,29,'远征主动拆塔少退一件')
 assert.equal(s.research.bell,3)
 assert(B.undo(s))
 assert.equal(s.money,11)
 assert(B.undo(s))
 assert.equal(s.research.bell,2)
 assert(B.change(s,'south','up'))
 assert(B.change(s,'south','sell'))
 s=reload(s)
 assert.equal(s.research.bell,3)
 const bad=E.pack(s);bad.research.bell=4
 assert.equal(E.restore(bad),null)
 assert(!E.start(1,'arc').research.bell)
 s=bellRun()
 assert.equal(s.research.bell,3)
 const old=E.pack(s);delete old.research
 assert.equal(E.restore(old).research.bell,3)
 assert(B.change(s,'foot','sell'))
 s=clear(s)
 assert(E.pick(s,E.offers(s)[0])&&E.trade(s,'supply'))
 s=reload(E.travel(s,'spire'))
 assert.equal(s.research.bell,3)
 assert(!s.towers.some(t=>t.k==='bell'))
 assert(B.build(s,'near','bell'))
 assert.equal(B.on(s,'near').l,1)
 assert(!E.blessed(s,B.on(s,'near')))
 assert(B.change(s,'near','up')&&B.change(s,'near','up'))
 assert(E.blessed(s,B.on(s,'near')))
 assert.deepEqual(E.witness(s),{})
 const f=E.start(1,'arc','bows')
 f.money=55
 const bow=place(f,'south','rail'),bell=place(f,'near','bell')
 assert(!E.blessed(f,bell)&&E.blessed(f,bow))
 f.run.perks.push('echo')
 assert(B.start(f))
 f.queue=[]
 for(let n=0;n<8;n++)Object.assign(B.spawn(f,'bud',false),{x:bow.x,y:4+n*.21,speed:0,hp:1000,max:1000})
 B.tick(f)
 assert.deepEqual(f.stats.feats,{rail:true,bell:true})
 assert.deepEqual(E.witness(f),{})
 f.phase='lost'
 assert.deepEqual(E.witness(f),{})
 f.phase='clear'
 assert.deepEqual(E.witness(f),{bell:{clue:true,story:true},rail:{clue:true,story:true}})
 f.phase='won';f.run.step='gift'
 assert(!E.witness(f).bell.portrait)
 f.run.step='camp';assert.deepEqual(E.witness(f),{})
 f.map='spire';f.run.step='won'
 assert(E.witness(f).bell.portrait&&E.witness(f).rail.portrait)
 f.towers=f.towers.filter(t=>t!==bell)
 assert(!E.witness(f).bell)
 f.map='vault';assert(!E.witness(f).rail.portrait)
 // A fresh archive can see both angels in one four-map voyage without an inherited mod.
 let fresh=E.start(14,'arc')
 for(const [map,mod] of [['valley','echo'],['delta','bows'],['spire','frost']]){
  fresh=clear(fresh)
  assert(E.pick(fresh,mod)&&E.trade(fresh,'supply'))
  fresh=reload(E.travel(fresh,map))
 }
 const marks=E.witness(finalPair(fresh))
 for(const k of ['bell','rail'])assert.deepEqual(marks[k],{clue:true,portrait:true,story:true})
 console.log('研究、拆除与撤销、旧档、重建、双赐福、专属成就、种子 14 无传承通关通过')
}
