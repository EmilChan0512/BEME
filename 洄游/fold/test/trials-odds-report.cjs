'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const study=path.join(__dirname,'../trials/supply-study.cjs')
assert.ok(fs.existsSync(study),'需要用真实发牌器按连续局号复核规则枚举')
const {profiles,rows,report,sample,output}=require(study)
const {TrialSupply:D,TrialOdds:O}=require('../trials/engine.cjs').simulation()
const target=['anchor','frost']
const one={...D.defaults(4),supply:'free'}
assert.deepEqual(sample(one,4,1,false),{count:1,first:1,complete:1,rerollFirst:0,rerollSecond:0})
assert.deepEqual(sample(one,4,1,true),{count:1,first:1,complete:1,rerollFirst:0,rerollSecond:0})
for (const n of [0,1.3,-1,2**32]) assert.throws(()=>sample(one,1,n,false))
assert.throws(()=>sample(one,-1,2,false))
assert.throws(()=>sample(one,0xffffffff,2,false))
const cases=rows()
assert.equal(cases.length,18)
assert.deepEqual(profiles.packed.pack,['anchor','frost','spring','flare','star','tether'])
for (const {o,ordered,theory,actual} of cases) {
  assert.deepEqual(theory,O.measure(o,target,ordered))
  assert.equal(actual.count,65536)
  assert.ok(actual.first>=actual.complete)
  assert.ok(actual.rerollFirst+actual.rerollSecond<=actual.count)
  for (const key of ['first','complete','rerollFirst','rerollSecond']) {
    assert.ok(Math.abs(actual[key]/actual.count-theory[key])<.012,o.profile+' · '+o.supply+' · '+key)
  }
  if (o.supply!=='reroll') assert.equal(actual.rerollFirst+actual.rerollSecond,0)
  if (o.supply==='guided') assert.equal(actual.complete,actual.first)
  // Seed input is independent of the chosen route and the active game.
  const a=sample({...o,course:'air'},0,73,ordered)
  const b=sample({...o,course:'charge'},73,65536-73,ordered)
  for(const key in a) assert.equal(a[key]+b[key],actual[key])
}
const doc=report(cases)
assert.match(doc,/待人工试玩/)
assert.match(doc,/局号/)
assert.match(doc,/13 种/)
assert.match(doc,/0\.0%/)
assert.match(doc,/18\.8%/)
assert.match(doc,/56\.3%/)
assert.equal(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n'),doc)
console.log('试炼场 · 18 组各 65,536 个局号，实际发牌与组合计算、条件分母及可复跑报告通过')
