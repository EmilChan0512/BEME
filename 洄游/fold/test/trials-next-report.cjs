'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const entry=path.join(__dirname,'../trials/next-study.cjs')
assert.ok(fs.existsSync(entry),'需要复核两种试用件、所有换出项和首手保留的影响')
const {run,report,output}=require(entry)
const {TrialSupply:D,TrialNext:N,TrialGrowth:G,TrialRun:R}=require('../trials/engine.cjs').simulation()
const data=run()
assert.equal(data.pairs.length,12)
assert.equal(new Set(data.pairs.map(p=>p.id+'_'+p.out)).size,12)
for (const {id,out,random,reserve,replaced,slots,common,lostRoute,gainedRoute,examples} of data.pairs) {
  assert.ok(D.base.includes(out) && D.extras.includes(id))
  for (const [offer,study] of Object.entries({random,reserve})) {
    const o=N.make(D.defaults(),id,out,offer)
    assert.equal(study.n,4096)
    assert.deepEqual(study.model,N.odds(o))
    assert.equal(study.model.old.reason,['anchor','frost'].includes(out)?'missing':'')
    assert.ok(Math.abs(study.seen/study.n-study.model.first)<.03)
    assert.ok(Math.abs(study.complete/study.n-study.model.old.complete)<.03)
    if (study.model.old.reason) assert.equal(study.complete,0)
  }
  assert.equal(reserve.seen,reserve.n)
  assert.equal(common,3*random.seen+2*(random.n-random.seen))
  assert.equal(slots.length,3)
  assert.ok(slots.every(n=>n>0))
  assert.equal(slots.reduce((a,b)=>a+b,0),random.n-random.seen)
  assert.equal(Object.values(replaced).reduce((a,b)=>a+b,0),random.n-random.seen)
  assert.ok(!replaced[id] && !replaced[out])
  assert.equal(random.complete-lostRoute+gainedRoute,reserve.complete)
  for (const [key,n] of Object.entries({lost:lostRoute,gained:gainedRoute})) {
    const seed=examples[key]
    if (!n) { assert.equal(seed,null);continue }
    assert.ok(Number.isInteger(seed) && seed>=0 && seed<4096)
    const got=offer=>{
      const o=N.make(D.defaults(seed),id,out,offer)
      const first=['anchor','frost'].find(k=>D.draw(o,[]).includes(k))
      return !!first && D.draw(o,[first]).includes(first==='anchor'?'frost':'anchor')
    }
    assert.equal(got('random'),key==='lost')
    assert.equal(got('reserve'),key==='gained')
  }
  assert.ok(reserve.model.old.complete<=random.model.old.complete+1e-8)
}
assert.equal(data.runs.length,16)
assert.equal(new Set(data.runs.map(e=>[e.o.seed,e.o.course,e.o.trial.id,e.o.trial.offer].join())).size,16)
let checks=0, noOffer=0, lostAfterPull=0, noPull=0, early=0
for (const {o,hand,prefix,battles} of data.runs) {
  const j=G.restore(prefix)
  const {id,offer}=o.trial
  assert.deepEqual(o,j.options)
  assert.equal(N.removed(o),'plate')
  assert.ok([4,20].includes(o.seed) && ['charge','air'].includes(o.course))
  assert.deepEqual(hand,G.hand(j))
  assert.equal(j.rounds[0].tape.inputs.length,0)
  assert.equal(j.rounds[0].result.budget,17)
  assert.equal(G.core(j),18)
  if (!hand.includes(id)) {
    assert.equal(offer,'random')
    assert.equal(o.seed,4)
    assert.equal(battles.length,0)
    noOffer++
    continue
  }
  const pick=G.pick(j,id)
  assert.deepEqual([...new Set(battles.map(b=>b.side))],['甲','乙'])
  const rules=id==='star'?['auto','oneEarly']:['auto','front','back']
  for (const side of ['甲','乙']) assert.deepEqual(battles.filter(b=>b.side===side).map(b=>b.rule),rules)
  for (const {side,rule,tape,result,progress} of battles) {
    const restored=G.settle(side==='甲'?pick:G.swap(pick),R.replay(tape))
    assert.deepEqual(result,restored.rounds[1].result)
    assert.deepEqual(progress,N.progress(restored))
    assert.equal(result.budget,17)
    if (id==='star' && rule==='auto') {
      assert.equal(progress.level,2)
      assert.equal(tape.inputs.length,0)
    } else if (id==='star' && progress.count>0) early++
    if (id==='tether') {
      assert.equal(progress.count,result.pullbacks)
      if (result.tether && !result.pullbacks) noPull++
      if (result.pullbacks && result.status==='lost') lostAfterPull++
    }
    checks++
  }
}
assert.equal(noOffer,4)
assert.equal(checks,60)
assert.ok(early>0 && noPull>0 && lostAfterPull>0)
const doc=report(data)
for (const text of ['待人工试玩','未出现','缺牌','失守','主动落星','回拉','0 至 4095',
  '52.5%','46.5%','55.5%','48.0%','测算','不计']) assert.ok(doc.includes(text),text)
assert.equal(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n'),doc)
console.log('试炼场 · 24 组各 4096 局发牌，16 个固定首手、4 组未出现和 60 场第二潮实战逐帧复验通过')
