'use strict'
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {TrialSupply:D,TrialGrowth:G,TrialOdds:O,TrialKit:K,TrialRun:R,TrialSetupCode:C}=require('./engine.cjs').simulation()
const {profiles}=require('./supply-study.cjs')
const output=path.join(__dirname,'evidence/keep.md')
const pair=['anchor','frost']
function availability(base) {
  const free={...base,supply:'free'}, keep={...base,supply:'keep'}
  const result={profile:base.profile,n:4096,first:0,held:0,added:0,free:0,keep:0,
    expectedFree:O.measure(free,pair).complete,expectedKeep:O.measure(keep,pair).complete}
  for (let seed=0;seed<result.n;seed++) {
    const natural={...free,seed,course:'charge'}, o={...keep,seed,course:'charge'}, air={...o,course:'air'}
    const first=D.draw(o,[])
    assert.deepEqual(first,D.draw(natural,[]))
    assert.deepEqual(first,D.draw(air,[]))
    const pick=pair.find(id=>first.includes(id))
    if (!pick) continue
    result.first++
    const other=pair.find(id=>id!==pick), held=first.includes(other)?other:null
    const original=D.draw(natural,[pick]), actual=D.draw(o,[pick],false,held)
    assert.deepEqual(original,D.draw(o,[pick]))
    assert.deepEqual(actual,D.draw(air,[pick],false,held))
    const has=original.includes(other), got=actual.includes(other)
    if (held) result.held++
    if (has) result.free++
    if (got) result.keep++
    if (held && !has) {
      result.added++
      assert.deepEqual(actual.filter((id,i)=>id!==original[i]),[other])
    } else assert.deepEqual(actual,original)
  }
  return result
}
// Only the entry core and the complete battle plan are shared. Recalculate
// the actual deal and the cost of excluding another card on each branch.
function battles() {
  const cache=new Map()
  let replays=0
  function round(j) {
    const key=JSON.stringify([G.core(j),G.plan(j)])
    if (!cache.has(key)) {
      const r=G.settle(j,R.finish(G.begin(j))).rounds.at(-1)
      const replay=R.replay(r.tape)
      assert.deepEqual(R.tape(replay),r.tape)
      assert.deepEqual(R.outcome(replay),r.result)
      replays++
      cache.set(key,r)
    }
    return cache.get(key)
  }
  function settle(j) {return {...j,rounds:[...j.rounds,round(j)]}}
  function final(j) {
    const hand=G.hand(j), cells=[]
    for (const part of hand) {
      const picked=G.pick(j,part)
      for (const side of ['甲','乙']) {
        const r=round(side==='甲'?picked:G.swap(picked)).result
        cells.push({part,side,value:r.status==='timeout'?null:r.status==='lost'?0:r.coreLeft})
      }
    }
    const best=cells.some(c=>c.value===null)?null:Math.max(...cells.map(c=>c.value))
    const sides=best>0?[...new Set(cells.filter(c=>c.value===best).map(c=>c.side))]:[]
    return {hand,cells,best,sides}
  }
  return {settle,final,count:()=>({fights:cache.size,replays})}
}
function compare(course,run) {
  const stats={course,tried:0,earlyLost:0,earlyTimeout:0,branches:0,same:0,up:0,down:0,flat:0,unknown:0,disjoint:0,examples:{}}
  for (let seed=0;seed<256;seed++) {
    const o={...D.defaults(seed),course,supply:'keep'}
    const start=run.settle(G.create(o))
    assert.equal(G.phase(start),'pick')
    for (const first of G.hand(start)) {
      stats.tried++
      const pick=G.pick(start,first)
      const next=run.settle(pick)
      if (G.phase(next)==='lost') { stats.earlyLost++;continue }
      if (G.phase(next)==='timeout') { stats.earlyTimeout++;continue }
      const a=run.final(next)
      const options=D.keepable(o,first)
      assert.equal(options.length,2)
      for (const kept of options) {
        const alternate=run.settle(G.pick(start,first,kept))
        assert.deepEqual(alternate.rounds,next.rounds)
        const b=run.final(alternate)
        const changed=b.hand.filter((id,i)=>id!==a.hand[i])
        assert.deepEqual(changed,a.hand.includes(kept)?[]:[kept])
        stats.branches++
        const key=a.best===null||b.best===null?'unknown':!changed.length?'same':
          b.best>a.best?'up':b.best<a.best?'down':'flat'
        const sample={code:C.encode(o),first,kept,left:G.core(next),a,b}
        stats[key]++
        stats.examples[key]??=sample
        if (a.sides.length && b.sides.length && !a.sides.some(v=>b.sides.includes(v))) {
          stats.disjoint++
          stats.examples.disjoint??=sample
        }
      }
    }
  }
  return stats
}
function study() {
  const supply=Object.values(profiles).map(availability)
  const run=battles(), groups=['charge','air'].map(c=>compare(c,run))
  return {supply,groups,...run.count()}
}
const report=data=>require('./keep-report.cjs')({K,D,O},data)
if (require.main===module) {
  const data=study(), text=report(data)
  if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output,'utf8').replaceAll('\r\n','\n'),text)
  else fs.writeFileSync(output,text)
  console.log(output)
}
module.exports={study,report,output}
