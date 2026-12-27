'use strict'
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const entry=path.resolve(__dirname,'../trials/timing-study.cjs')
assert.ok(fs.existsSync(entry),'需要可复验的出手对照和原始数据')
const study=require(entry)
const {TrialTiming:T,TrialKit:K,TrialSupply:D,TrialChoice:C,TrialGrowth:G}=require('../trials/engine.cjs').simulation()
const ok=(hp,extra={})=>({result:{status:hp===null?'timeout':hp?'finished':'lost',coreLeft:hp},casts:[{}],attempts:[],...extra})
const planned=(a,b)=>({one:ok(b),three:ok(a)})
assert.equal(study.compare('wait',planned(17,1)).sign,1)
assert.equal(study.compare('wait',planned(0,0)).sign,0)
assert.equal(study.compare('wait',planned(4,null)).sign,null)
assert.equal(study.compare('wait',{one:ok(1),three:ok(14,{casts:[]})}).sign,null)
assert.equal(study.compare('autoEarly',{auto:ok(10),autoEarly:ok(12,{attempts:[{missed:'released'}]})}).sign,null)
assert.equal(study.compare('frontBack',{front:ok(10,{attempts:[{}]}),back:ok(12,{attempts:[{}]})}).sign,1)
assert.equal(study.compare('frontBack',{front:ok(10,{attempts:[{missed:'ended'}]}),back:ok(12,{attempts:[{}]})}).sign,null)
assert.ok(study.stable([0,1,1,1,-1]))
assert.ok(!study.stable([1,1,0,1,1]))
assert.ok(!study.stable([1,1,null,1,1]))
assert.ok(!study.stable([-1,-1,-1,0,-1]))
assert.ok(!study.stable([1,-1,1,-1,1]))
assert.ok(study.stable([null,-1,-1,-1,null]))
const records=study.run()
assert.deepEqual(records.seeds.map(s=>s.seed),[20,7])
for (const {seed,hand,prefix} of records.seeds) {
  const j=G.restore(prefix)
  assert.equal(j.options.seed,seed)
  assert.equal(j.options.supply,'free')
  assert.equal(j.options.profile,'expanded')
  assert.equal(G.phase(j),'pick')
  assert.deepEqual(G.hand(j),hand)
  assert.equal(G.core(j),18)
}
assert.equal(records.groups.length,4)
assert.equal(new Set(records.groups.map(g=>g.wave+g.side)).size,4)
let n=0
for (const group of records.groups) {
  assert.deepEqual(group.cells.map(c=>c.delta),C.offsets)
  for (const cell of group.cells) {
    assert.equal(Object.keys(cell.byPart).length,9)
    for (const id of ['none',...D.all]) {
      const options=cell.byPart[id], blank=K.fresh(group.wave,id==='none'?[]:[id])
      const plan=group.side==='甲'?blank:K.swap(blank)
      plan.tune=G.encounter(group.wave,1)
      if (cell.delta) plan.tune.spacing=+(K.waves[group.wave].spacing+cell.delta).toFixed(2)
      assert.deepEqual(Object.keys(options),T.rules(plan))
      for (const [rule,m] of Object.entries(options)) {
        assert.equal(m.rule,rule)
        assert.deepEqual(m.tape.plan,plan)
        assert.equal(m.tape.core,18)
        assert.equal(m.result.budget,17)
        assert.equal(m.result.frame,m.tape.frames)
        n++
      }
    }
    assert.deepEqual(Object.keys(cell.pairs),Object.keys(study.pairs))
    for (const [key,pair] of Object.entries(cell.pairs)) {
      const {a,b}=study.pairs[key]
      assert.deepEqual(pair.left,study.compare(key,cell.byPart[a]))
      assert.deepEqual(pair.right,study.compare(key,cell.byPart[b]))
      const x=pair.left.sign,y=pair.right.sign
      assert.equal(pair.opposite,x===null||y===null?null:x*y<0)
    }
    assert.ok(cell.best.base.hp>=0 || cell.best.base.hp===null)
    for (const id of ['tether','star']) assert.equal(cell.best[id].strict,
      cell.best[id].hp===null || cell.best.base.hp===null?null:cell.best[id].hp>cell.best.base.hp)
  }
}
assert.equal(n,780)
const doc=study.report(records)
assert.match(doc,/780/)
assert.match(doc,/待人工试玩/)
assert.doesNotMatch(doc,/NaN|undefined|\[object Object\]/)
assert.equal(fs.readFileSync(study.output,'utf8').replace(/\r\n/g,'\n'),doc,'观测结果发生变化，应先复查原因')
console.log('试炼场 · 2 局首手、20 组出手条件与 780 次自动战斗和回放复验一致，平局和未执行单列')
