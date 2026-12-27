'use strict'
const assert = require('node:assert/strict')
const {simulation} = require('../trials/engine.cjs')
const {TrialKit: K, TrialRun: R, Lab, Bridge, Magic} = simulation()
assert.ok(R, '需要一个由真实战斗帧推进、可回放的试炼')

const original = plan => {
  const s = Lab.create(K.config(plan))
  Bridge.start(s)
  let frame = 0
  while (s.phase === 'fight' && frame++ < 10800) Bridge.tick(s)
  return s
}
function same(run, expected) {
  const stats = Lab.results(expected), out = R.outcome(run)
  assert.deepEqual(Lab.results(run.s),stats)
  assert.deepEqual([out.wall,out.escaped,out.leaks,out.kills,out.damage,out.budget],
    [Bridge.on(expected,'wall').hp,stats.escaped,stats.leaks,stats.kills,stats.damage,stats.cost])
  assert.equal(out.alive+out.queued+out.escaped+out.kills,expected.lab.count)
  assert.equal(out.status, expected.phase==='fight'?'timeout':'finished')
}
function repeat(run) {
  const tape = JSON.parse(JSON.stringify(R.tape(run)))
  const replay = R.replay(tape)
  assert.deepEqual(R.tape(replay),tape)
  assert.deepEqual(R.outcome(replay),R.outcome(run))
  assert.deepEqual(replay.events,run.events)
  assert.deepEqual(Lab.results(replay.s),Lab.results(run.s))
  return tape
}
for (const wave of ['dense','sparse','charge','air']) {
  for (const parts of [[],['frost'],['anchor','frost'],['sticky'],['sticky','spring']]) {
    const p = K.fresh(wave,parts)
    const engine = original(p)
    const run = R.create(p)
    const other = R.create(K.swap(p))
    while (R.active(run)) {
      R.step(run,23)
      R.step(other,13)
    }
    same(run,engine)
    repeat(run)
    assert.deepEqual(R.outcome(run),R.outcome(R.finish(R.create(p))))
    assert.equal(run.frame,Math.round(run.s.t*60))
    assert.ok(run.events.every((e,i,a)=>e.frame>=0 && e.frame<=run.frame && (!i||a[i-1].frame<=e.frame)))
    const count = type => run.events.filter(e=>e.type===type).length
    assert.equal(count('crack'),engine.stats.shatters)
    assert.equal(count('cast'),engine.stats.casts)
    assert.equal(count('protect'),engine.stats.anchorIce)
    assert.equal(count('plant'),engine.stats.planted)
    assert.equal(count('trigger'),engine.stats.sticky)
    assert.equal(count('spring'),engine.stats.spring)
    assert.equal(count('leak'),Lab.results(engine).escaped)
    assert.ok(run.events.filter(e=>e.type==='leak').every(e=>
      e.id>0 && e.amount===engine.lab.foes[e.kind].hit && e.air===engine.lab.foes[e.kind].air))
    assert.equal(count('plant'),count('trigger')+count('lostBomb')+run.bombs.size)
    assert.ok(run.events.filter(e=>e.type==='trigger').every(e=>['wall','wallAir','land'].includes(e.source)))
    assert.ok(run.events.filter(e=>e.type==='spring').every(e=>e.velocity<0 && e.wall>0))
    assert.equal(run.events.filter(e=>e.type==='leak').reduce((n,e)=>n+e.amount,0),engine.stats.leaks)
    assert.equal(R.play(run,{type:'focus',id:0}),false)
  }
}
const firstIce = R.finish(R.create(K.fresh('dense',['anchor','frost'])))
assert.equal(firstIce.events.find(e=>e.type==='crack').source,'mortar')
assert.ok(firstIce.events.some(e=>e.type==='crack' && e.source==='shard'))
const dud = R.finish(R.create({...K.fresh('charge',['sticky']),tune:{sticky:.2}}))
assert.ok(dud.events.some(e=>e.type==='lostBomb' && e.reason==='expired'))
const wing = R.finish(R.create({...K.fresh('air'),tune:{railRange:1}}))
assert.equal(R.outcome(wing).airEscaped,wing.events.filter(e=>e.type==='leak'&&e.air).length)
assert.ok(R.outcome(wing).airEscaped>0)

const p = K.fresh('charge',['sticky','spring'])
const run = R.create(p)
p.parts.pop()
assert.deepEqual(run.plan.parts,['sticky','spring'])
assert.ok(R.play(run,{type:'hold',tower:'rail',on:true}))
assert.equal(R.play(run,{type:'hold',tower:'rail',on:true}),false)
assert.equal(R.play(run,{type:'single',tower:'rail'}),false)
R.step(run,100)
assert.equal(Bridge.on(run.s,'rail').strikes,0)
assert.equal(R.outcome(run).budget,17)
assert.ok(R.play(run,{type:'focus',id:run.s.enemies[0].id}))
assert.ok(R.play(run,{type:'single',tower:'rail'}))
assert.equal(Bridge.on(run.s,'rail').strikes,1)
assert.equal(R.play(run,{type:'single',tower:'rail'}),false,'不能连点绕过冷却')
assert.ok(R.play(run,{type:'tune',key:'railRate',value:2.34}))
assert.equal(Bridge.on(run.s,'rail').spec.rate,2.34)
assert.equal(R.tape(run).plan.tune.railRate,undefined)
assert.ok(R.play(run,{type:'hold',tower:'rail',on:false}))
const mid = repeat(run)
R.finish(run)
const tape = repeat(run)
assert.deepEqual(R.tape(R.replay(tape,100)),mid)
assert.deepEqual(R.outcome(R.finish(R.replay(mid))),R.outcome(run))

const frosty = R.create(K.fresh('dense',['anchor','frost']))
assert.ok(R.play(frosty,{type:'auto',on:false}))
assert.equal(R.play(frosty,{type:'cast'}),false)
while (R.active(frosty) && !(Magic.canCast(frosty.s) && Magic.targets(frosty.s).length>=3)) R.step(frosty)
assert.ok(R.play(frosty,{type:'cast'}))
const victim = frosty.s.seal.group[0]
assert.ok(R.play(frosty,{type:'shatter',id:victim.id}))
assert.equal(R.play(frosty,{type:'shatter',id:victim.id}),false)
assert.equal(frosty.events.find(e=>e.type==='crack').source,'manual')
assert.equal(frosty.events.find(e=>e.type==='cast').manual,true)
R.finish(frosty)
repeat(frosty)

const slow = {...K.fresh('dense'),tune:{count:120,spacing:4}}
const stalled = R.finish(R.create(slow))
assert.equal(stalled.frame,10800)
assert.ok(R.outcome(stalled).queued>0)
same(stalled,original(slow))
R.step(stalled,100)
assert.equal(stalled.frame,10800)
repeat(stalled)

const guard = R.create(K.fresh())
for (const command of [null, false, {type:'hold',tower:'wall',on:true},{type:'hold',tower:'rail',on:1},
  {type:'single',tower:'mortar'},{type:'focus',id:55},{type:'tune',key:'__proto__',value:1},
  {type:'tune',key:'wallHP',value:130},{type:'tune',key:'count',value:2},
  {type:'tune',key:'railRate',value:Infinity},{type:'cast',extra:true},{type:'auto',on:false}]) {
  assert.equal(R.play(guard,command),false)
}
assert.equal(R.tape(guard).inputs.length,0)
for (const bad of [null,[],{}, {...tape,v:0},{...tape,frames:-1},{...tape,frames:10801},{...tape,extra:1},
  {...tape,frames:tape.frames+1}, {...tape,inputs:tape.inputs.slice().reverse()},
  ...[null,{}, {at:0,command:{type:'shatter',id:23}}, {at:0,command:{type:'focus',id:42}},
    {at:-1,command:{type:'hold',tower:'rail',on:true}}].map(input=>({...tape,inputs:[input]}))]) {
  assert.throws(()=>R.replay(bad))
}
console.log('试炼场 · 逐帧与原战斗一致，记录施法、破冰、引爆、停火、单发、调参与超时，拒绝无效回放')
