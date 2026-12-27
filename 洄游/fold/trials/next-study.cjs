'use strict'
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path')
const {TrialNext:N,TrialGrowth:G,TrialSupply:D,TrialTiming:T,TrialRun:R,TrialKit:K,TrialOdds:O}=require('./engine.cjs').simulation()
const output=path.join(__dirname,'evidence/next.md')
const target=['anchor','frost']
const total=4096
function pair(id,out) {
  const start=D.defaults(0)
  const trials=['random','reserve'].map(offer=>N.make(start,id,out,offer))
  const samples=trials.map(o=>({n:total,seen:0,complete:0,model:N.odds(o)}))
  const slots=[0,0,0],replaced={},examples={lost:null,gained:null}
  let common=0, lostRoute=0, gainedRoute=0
  for (let seed=0;seed<total;seed++) {
    const [a,b]=trials.map(o=>({...o,seed}))
    const [natural,held]=[D.draw(a,[]),D.draw(b,[])]
    assert.deepEqual(natural,D.draw(N.normal(a),[]))
    assert.ok(held.includes(id))
    if (natural.includes(id)) assert.deepEqual(held,natural)
    else {
      const slot=held.indexOf(id)
      slots[slot]++
      const before=natural[slot]
      replaced[before]=(replaced[before]||0)+1
      const expected=[...natural]
      expected[slot]=id
      assert.deepEqual(held,expected)
    }
    for (const k of natural) if (held.includes(k)) {
      common++
      assert.deepEqual(D.draw(a,[k]),D.draw(b,[k]))
    }
    const got=[natural,held].map((hand,i)=>{
      if (hand.includes(id)) samples[i].seen++
      const first=target.find(k=>hand.includes(k))
      if (!first) return false
      const other=target.find(k=>k!==first)
      if (!D.draw(i?b:a,[first]).includes(other)) return false
      samples[i].complete++
      return true
    })
    if (got[0] && !got[1]) { lostRoute++;examples.lost??=seed }
    if (got[1] && !got[0]) { gainedRoute++;examples.gained??=seed }
  }
  return {id,out,random:samples[0],reserve:samples[1],slots,replaced,common,lostRoute,gainedRoute,examples}
}
function fixed(id,seed,course,offer) {
  const o=N.make({...D.defaults(seed),course},id,'plate',offer)
  const j=G.create(o), first=G.settle(j,R.finish(G.begin(j)))
  const hand=G.hand(first), prefix=G.file(first), battles=[]
  if (hand.includes(id)) {
    const picked=G.pick(first,id)
    for (const side of ['甲','乙']) {
      const start=side==='甲'?picked:G.swap(picked)
      for (const rule of (id==='star'?['auto','oneEarly']:['auto','front','back'])) {
        const {tape,result,attempts}=T.measure(G.plan(start),G.core(start),rule)
        const end=G.settle(start,R.replay(tape))
        assert.deepEqual(end.rounds[1],{tape,result})
        const progress=N.progress(end)
        assert.deepEqual(N.progress(G.restore(G.file(end))),progress)
        battles.push({side,rule,tape,result,attempts,progress})
      }
    }
  }
  return {o,prefix,hand,battles}
}
function run() {
  const pairs=[], runs=[]
  for (const id of D.extras) {
    for (const out of D.base) pairs.push(pair(id,out))
    for (const seed of [4,20]) for (const course of ['charge','air']) {
      const a=fixed(id,seed,course,'random'), b=fixed(id,seed,course,'reserve')
      assert.deepEqual(a.prefix.rounds,b.prefix.rounds)
      // Report identical fights only once, after checking the complete tapes.
      const earlier=runs.find(r=>r.o.course===course && r.o.trial.id===id && r.battles.length)
      if (earlier) assert.deepEqual(earlier.battles,b.battles)
      if (a.hand.includes(id)) {
        assert.deepEqual(a.hand,b.hand)
        assert.deepEqual(a.battles,b.battles)
      }
      runs.push(a,b)
    }
  }
  return {pairs,runs}
}
const report=data=>require('./next-report.cjs')({K,O,T,D,N},data)
if (require.main===module) {
  const data=run()
  if (process.argv.includes('--json')) process.stdout.write(JSON.stringify(data)+'\n')
  else {
    const doc=report(data)
    if (process.argv.includes('--check')) {
      assert.ok(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n')===doc,'局间成长观测有变化')
    } else fs.writeFileSync(output,doc)
    console.log('局间试用 · 首手机会、换出成本、实战触发与失守复验',output)
  }
}
module.exports={run,report,pair,fixed,output}
