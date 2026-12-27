'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const file=path.join(__dirname,'../trials/growth-study.cjs')
assert.ok(fs.existsSync(file),'需要同牌换敌和跨潮转向的可重复样本与反例')
const {TrialGrowth:G,TrialSupply:D,TrialChoice:C,TrialKit:K}=require('../trials/engine.cjs').simulation()
const {run,summary,report,direction,output}=require(file)
const data=run()
assert.equal(data.switches.length,5)
assert.deepEqual(data.switches.map(x=>x.offset),C.offsets)
for (const {charge,air,disjoint} of data.switches) {
  assert.equal(disjoint,true)
  assert.deepEqual(charge.hand,['anchor','plate','frost'])
  assert.deepEqual(air.hand,charge.hand)
  assert.deepEqual(charge.best,['anchor'])
  assert.deepEqual(air.best,['frost'])
  for (const table of [charge,air]) {
    assert.equal(table.core,18)
    assert.deepEqual(table.rows.map(row=>row.id),[null,...D.all])
    for (const {id,options} of table.rows) {
      const [a,b]=options
      assert.deepEqual(a.plan.parts,id?[id]:[])
      assert.deepEqual(K.swap(a.plan),b.plan)
      assert.equal(a.tape.inputs.length+b.tape.inputs.length,0)
      assert.equal(a.result.budget,17)
      assert.equal(b.result.budget,17)
    }
  }
}
assert.equal(data.position.length,2)
assert.deepEqual(data.position.map(v=>v.seed),[4,14])
for(const {seed,tests} of data.position) {
  assert.equal(tests.length,5)
  assert.deepEqual(tests.map(v=>v.opposite),[true,true,true,true,null])
  assert.equal(tests[2].covered,true)
  assert.ok(tests[2].table.hand.includes(seed===4?'anchor':'plate'))
}
for (let seed=0;seed<14;seed++) {
  const o=D.defaults(seed), hand=D.draw(o,['frost'])
  assert.ok(!D.draw(o,[]).includes('frost') || !hand.includes('flare') || !hand.includes('shock') || hand.includes('anchor'))
}
const opts=(...states)=>({options:states.map(n=>({result:{coreLeft:n,status:n<0?'timeout':n?'finished':'lost'}}))})
assert.equal(direction(opts(9,0)),1)
assert.equal(direction(opts(0,1)),-1)
assert.equal(direction(opts(0,0)),null)
assert.equal(direction(opts(9,9)),0)
assert.equal(direction(opts(17,-1)),null)
assert.equal(data.runs.length,18)
const unique=new Set()
for (const {o,paths} of data.runs) {
  const key=[o.profile,o.supply,o.course].join('.')
  assert.ok(!unique.has(key))
  unique.add(key)
  const seen=new Set()
  const total=summary(paths)
  assert.equal(total.won+total.lost+total.timeout,paths.length)
  assert.ok(total.ways<=4)
  for (const j of paths) {
    assert.deepEqual(j.options,o)
    assert.ok(['won','lost','timeout'].includes(G.phase(j)))
    const id=j.picks.join('.')+'-'+j.reroll+'-'+j.rounds.map(r=>r.tape.plan.rail).join('.')
    assert.ok(!seen.has(id),'重复路径 '+key+' '+id)
    seen.add(id)
    assert.equal(j.rounds.length,j.picks.length+1)
    if(j.rounds.length<3) assert.notEqual(G.phase(j),'won')
    for(const [i,{tape:t,result:r}] of j.rounds.entries()) {
      assert.equal(t.core,i?j.rounds[i-1].result.coreLeft:G.capacity)
      assert.equal(r.coreStart,t.core)
      assert.equal(r.budget,17)
      assert.equal(t.inputs.length,0)
      assert.deepEqual(t.plan.parts,j.picks.slice(0,i))
      if(i) assert.ok(D.draw(o,j.picks.slice(0,i-1),j.reroll===i).includes(j.picks[i-1]))
    }
  }
  if (o.supply==='reroll') {
    assert.deepEqual(new Set(paths.map(j=>j.reroll)),new Set([0,1,2]))
  } else assert.ok(paths.every(j=>!j.reroll))
  if (o.profile==='starter' && o.supply==='free') {
    assert.equal(paths.length,o.course==='charge'?36:31)
    assert.ok(total.won>0 && total.lost>0)
    assert.ok(total.neither>0 && total.withoutPair>0)
    assert.equal(total.ways,4)
    for (const j of paths.filter((_,i)=>i%7===0)) assert.deepEqual(G.restore(G.file(j)),j)
  }
}
const actual=report(data)
assert.match(actual,/待人工试玩/)
assert.match(actual,/扩散弹/)
assert.match(actual,/加固板/)
assert.match(actual,/不可判/)
assert.equal(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n'),actual,'请保留可复现的成长对照结果')
console.log('试炼场 · 五档同牌换敌、缺目标的布防复验、真实失守停止与十八组跨潮分支验证通过')
