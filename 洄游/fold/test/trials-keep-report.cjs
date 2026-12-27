'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {TrialSupply:D,TrialGrowth:G,TrialSetupCode:C,TrialRun:R,TrialKit:K}=require('../trials/engine.cjs').simulation()
const file=require('node:path').resolve(__dirname,'../trials/keep-study.cjs')
assert.ok(fs.existsSync(file),'需要可复算不留与两种留牌的相同首选末潮对照')
const {study,report,output}=require(file)
const data=study()
assert.equal(data.supply.length,3)
for (const [i,s] of data.supply.entries()) {
  assert.equal(s.n,4096)
  assert.ok(s.keep<=s.first && s.first<=s.n)
  assert.equal(s.free+s.added,s.keep)
  assert.ok(s.held<=s.keep && s.held>=s.added)
  assert.ok(Math.abs(s.expectedFree-[.48,9/28,.6][i])<1e-10)
  assert.ok(Math.abs(s.expectedKeep-[.56,.375,.65][i])<1e-10)
}
assert.equal(data.groups.length,2)
assert.ok(data.fights>10 && data.fights===data.replays)
for (const g of data.groups) {
  assert.equal(g.tried,256*3)
  assert.equal((g.tried-g.earlyLost-g.earlyTimeout)*2,g.branches)
  assert.equal(g.same+g.up+g.down+g.flat+g.unknown,g.branches)
  assert.ok(g.disjoint<=g.up+g.down+g.flat)
  for (const [reason,sample] of Object.entries(g.examples)) {
    assert.ok(g[reason])
    const {code,first,kept,left,a,b}=sample
    const o=C.decode(code)
    assert.equal(o.course,g.course)
    assert.equal(o.supply,'keep')
    assert.ok(o.seed<256)
    function play(j) {return G.settle(j,R.finish(G.begin(j)))}
    const deal=play(G.create(o))
    const after=play(G.pick(deal,first,kept))
    assert.equal(G.core(after),left)
    assert.ok(G.hand(after).includes(kept))
    for (const [j,result] of [[play(G.pick(deal,first)),a],[after,b]]) {
      assert.deepEqual(G.hand(j),result.hand)
      assert.deepEqual(G.restore(G.file(j)),j)
      const table=[]
      for (const part of result.hand) for (const side of ['甲','乙']) {
        const deploy=G.pick(j,part)
        const end=play(side==='乙'?G.swap(deploy):deploy)
        const value=G.phase(end)==='won'?G.core(end):G.phase(end)==='timeout'?null:0
        table.push({part,side,value})
      }
      assert.deepEqual(table,result.cells)
      if (result.best!==null) assert.equal(result.best,Math.max(...table.map(t=>t.value)))
    }
    if (reason==='disjoint') assert.ok(!a.sides.some(side=>b.sides.includes(side)))
    if (reason==='up') assert.ok(a.best<b.best)
    if (reason==='down') assert.ok(a.best>b.best)
    if (reason==='same') assert.deepEqual(a.hand,b.hand)
    if (reason==='flat') assert.notDeepEqual(a.hand,b.hand)
  }
  for (const k of ['same','up','down','flat','disjoint']) assert.equal(!!g.examples[k],g[k]>0)
}
assert.equal(fs.readFileSync(output,'utf8').replaceAll('\r\n','\n'),report(data))
console.log('留牌观测 · 三组各 4,096 个局号、双敌序、两种首手留牌与自然对照，首例独立核对实际三潮和六种末潮选择通过')
