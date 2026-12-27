'use strict'
const assert = require('node:assert/strict')
const {Lab,Bridge,Magic,TrialKit:K,TrialRun:R} = require('../trials/engine.cjs').simulation()
const plan = K.fresh('air')
const original = K.config(plan)
for (const id of ['flare','plate','shock','star','tether']) {
  const p = {...plan,parts:[id]}
  assert.ok(K.valid(p),'必须能带入实战的部件 '+id)
  const expected = structuredClone(original)
  if (id==='flare') expected.towers.rail[0].aimed+=12
  if (id==='plate') expected.towers.wall[1].hp+=55
  if (id==='shock') expected.towers.mortar[0].blast+=.45
  if (id==='star') Object.assign(expected,{rune:'star',magic:Magic.defaults('star')})
  if (id==='tether') expected.branches.rail=id
  assert.deepEqual(K.config(p),expected)
  assert.ok(Lab.valid(expected))
  const r = R.finish(R.create(p))
  assert.deepEqual(Lab.results(r.s),Lab.measure(expected))
  assert.equal(R.outcome(r).budget,17)
  assert.deepEqual(R.replay(R.tape(r)).events,r.events)
  if (id==='tether') assert.equal(r.events.filter(e=>e.type==='tether').length,r.s.stats.tether)
  if (id==='star') {
    assert.ok(r.s.stats.drops>0)
    assert.equal(r.events.filter(e=>e.type==='drop').reduce((total,e)=>total+e.count,0),r.s.stats.drops)
  }
}
for (const items of [['anchor','tether'],['frost','star'],['plate','plate'],['flare','flare']]) {
  assert.equal(K.valid({...plan,parts:items}),false)
}
for (const items of [['plate','spring'],['anchor','flare'],['shock','star'],['tether','star']]) {
  assert.ok(K.valid({...plan,parts:items}))
  assert.deepEqual(K.config({...plan,parts:items}),K.config({...plan,parts:items.slice().reverse()}))
}
const tuned = {...plan,parts:['plate','shock'],tune:{wallHP:210,blast:2.35}}
const edit = R.create(tuned)
assert.equal(Bridge.on(edit.s,'wall').hp,265)
assert.ok(Math.abs(Bridge.on(edit.s,'mortar').spec.blast-2.8)<1e-8)
assert.ok(R.play(edit,{type:'tune',key:'blast',value:2.5}))
assert.equal(Bridge.on(edit.s,'mortar').spec.blast,2.95)
assert.equal(R.play(edit,{type:'tune',key:'blast',value:2.5}),false)
assert.equal(K.config({...tuned,parts:[]}).towers.mortar[0].blast,2.35)
assert.equal(Lab.valid(K.config({...tuned,tune:{wallHP:1200,blast:6}})),true)
assert.deepEqual(K.config(plan),original)

const star = R.create(K.fresh('dense',['star','flare']))
assert.equal(R.play(star,{type:'drop'}),false)
while (R.active(star) && !star.s.seal.group.some(e=>e.orbit && e.hp)) R.step(star)
const next = star.s.seal.next
assert.ok(R.play(star,{type:'drop'}))
assert.equal(star.s.seal.next,next)
assert.equal(R.play(star,{type:'drop'}),false)
assert.equal(R.play(star,{type:'cast'}),false)
assert.ok(star.events.some(e=>e.type==='drop' && e.manual && e.count>0))
R.finish(star)
assert.deepEqual(R.replay(R.tape(star)).events,star.events)

const lost = R.create(K.fresh('charge'),5)
assert.equal(lost.s.hp,5)
assert.equal(R.play(lost,{type:'tune',key:'railRate',value:5}),false)
assert.equal(R.play(lost,{type:'hold',tower:'rail',on:true}),true)
R.finish(lost)
assert.equal(lost.s.phase,'lost')
assert.equal(R.outcome(lost).status,'lost')
assert.equal(R.outcome(lost).coreLeft,0)
assert.equal(R.outcome(lost).coreStart,5)
assert.equal(R.outcome(lost).leaks,6)
assert.ok(R.outcome(lost).alive+R.outcome(lost).queued>0)
const tape = R.tape(lost)
assert.equal(tape.core,5)
assert.deepEqual(R.outcome(R.replay(tape)),R.outcome(lost))
for (const core of [-1,2.5,0,10000,NaN,'1',false]) {
  assert.throws(()=>R.create(plan,core))
  assert.throws(()=>R.replay({...tape,core}))
}
assert.throws(()=>R.replay({...tape,core:null}))
assert.throws(()=>R.replay({...tape,v:1}))
assert.equal(R.outcome(R.create(plan)).coreLeft,null)
console.log('试炼场 · 三种数值对照、星井手动落星、牵索、星核失守与限额回放通过')
