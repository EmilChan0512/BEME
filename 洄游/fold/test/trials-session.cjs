'use strict'
const assert = require('node:assert/strict')
const {TrialKit:K,TrialRun:R,TrialGrowth:G,TrialSession:S} = require('../trials/engine.cjs').simulation()
assert.ok(S,'需要区分三潮和自由对照场的可恢复记录')
const json = x=>JSON.parse(JSON.stringify(x))
function copy(s) {
  const file = json(S.file(s))
  const recovered = S.restore(file)
  assert.deepEqual(S.file(recovered),file)
  for (const lane of ['growth','range']) {
    if (!s[lane].run) assert.equal(recovered[lane].run,null)
    else {
      assert.deepEqual(R.outcome(recovered[lane].run),R.outcome(s[lane].run))
      assert.deepEqual(recovered[lane].run.events,s[lane].run.events)
    }
  }
  return recovered
}
let s = copy(S.fresh())
assert.equal(s.mode,'growth')
assert.equal(G.phase(s.growth.journey),'deploy')
assert.equal(s.range.baseline,null)
s.growth.run = G.begin(s.growth.journey)
R.step(s.growth.run,132)
assert.ok(R.play(s.growth.run,{type:'hold',tower:'rail',on:true}))
s = copy(s)
s.mode='build'
s.range.baseline=K.fresh('dense')
s.range.plan=K.fresh('charge',['sticky','spring'])
s.range.run=R.create(s.range.plan)
R.step(s.range.run,242)
s = copy(s)
R.finish(s.range.run)
s = copy(s)
assert.equal(s.growth.run.frame,132)
assert.ok(s.growth.run.held.rail)
s.growth.journey=G.settle(s.growth.journey,R.finish(s.growth.run))
assert.throws(()=>S.restore(json(S.file(s))))
s.growth.run=null
copy(s)
const valid = S.file(s)
for (const edit of [
  f=>f.mode='__proto__',f=>f.v=12,f=>f.range.plan.wave='air',f=>f.growth.run=f.range.run,
  f=>f.range.baseline=1,f=>f.range.run.frames++,f=>f.range.run.inputs=[{at:0,command:{type:'cast'}}],
  f=>f.range={plan:f.range.plan},f=>f.growth=null,f=>f.extra={},f=>f.range.extra=true,
]) {
  const bad = json(valid)
  edit(bad)
  assert.throws(()=>S.restore(bad),String(edit))
}
const another = S.fresh()
another.range.plan.tune.count=24
assert.deepEqual(S.fresh().range.plan.tune,{})
const raw = S.file(another)
raw.range.plan.parts.length=0
assert.ok(another.range.plan.parts.length>0)
assert.deepEqual(S.file(s),valid)
console.log('试炼场 · 独立保留三潮与对照场进度，恢复手动指令并拒绝错配存档')
