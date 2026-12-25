'use strict'
const assert=require('node:assert/strict')
const {B,E,G}=require('./voyage.cjs')
const reload=s=>E.restore(JSON.parse(JSON.stringify(E.pack(s))))
function clear(s){
 assert(B.start(s));s.queue=[];B.tick(s);E.finish(s)
}
function first(seed=0){
 const s=E.start(seed,'arc')
 assert(B.build(s,'south','rail'))
 assert(B.build(s,'back','wall'))
 clear(s)
 return s
}
if(require.main===module){
 const s=first()
 assert.equal(typeof G?.options,'function','非末波应有独立的强化奖励')
 const choices=G.options(s)
 assert.equal(choices.length,3)
 assert(choices.some(id=>['rail','wall'].includes(G.list[id].group)))
 assert.deepEqual(G.options(reload(s)),choices)
 assert(!G.take(s,'bogus'))
 assert(G.redraw(s))
 const page=G.options(s)
 assert.equal(new Set([...page,...choices]).size,6)
 assert(!G.redraw(s))
 assert.deepEqual(G.options(reload(s)),page)
 assert(!G.take(s,choices[0]))
 assert(G.take(s,page[0]))
 assert(!G.take(s,page[0]))
 assert.deepEqual(s.run.perks,[])
 assert.equal(G.rank(s,page[0]),1)
 assert.equal(s.phase,'plan')
 assert(B.start(s)&&B.retry(s))
 assert.equal(G.rank(reload(s),page[0]),1)
 clear(s)
 assert(!G.redraw(s))
 assert(G.take(s,G.options(s)[0]))
 clear(s)
 assert.deepEqual(G.options(s),[])
 assert.equal(s.run.step,'gift')
 assert(E.pick(s,E.offers(s)[0]))
 assert(E.trade(s,'supply'))
 const next=reload(E.travel(s,'cargo'))
 assert.deepEqual(next.run.skills,s.run.skills)
 assert.equal(G.count(next),2)
 assert.equal(G.count(E.start(0,'arc')),0)
 clear(next);assert(G.redraw(next))
 const bad=E.pack(next)
 for(const skills of [{unknown:1},{railPower:5},{railPower:3},{railPower:1.5},null,[]]){
  assert(!E.restore({...bad,run:{...bad.run,skills}}))
 }
 const old=E.pack(first())
 delete old.run.skills;delete old.run.redraw
 assert.deepEqual(G.options(E.restore(old)),choices)
 const cap=first()
 for(const id of choices)cap.run.skills[id]=4
 assert(G.options(cap).every(k=>!choices.includes(k)))
 const seen=new Set()
 for(let seed=0;seed<300;seed++){
  const q=E.start(seed,'arc')
  q.money=90
  for(const [id,k] of [['back','wall'],['south','rail'],['east','saw'],['west','bell'],['near','mortar']])assert(B.build(q,id,k))
  clear(q)
  for(let i=0;i<2;i++){
   const ids=G.options(q)
   assert.equal(new Set(ids).size,3)
   ids.forEach(id=>seen.add(id))
   if(!i)assert(G.redraw(q))
  }
 }
 assert.deepEqual([...seen].sort(),Object.keys(G.list).sort())
 assert.equal(G.count(B.create()),0)
 console.log(seen.size+' 项小强化，三选一、刷新、跨图、回溯、层数上限与旧档兼容通过')
}
