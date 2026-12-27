'use strict'
const path=require('node:path'), fs=require('node:fs')
const {TrialGrowth:G,TrialSupply:D,TrialChoice:C,TrialRun:R,TrialKit:K}=require('./engine.cjs').simulation()
const {profiles}=require('./supply-study.cjs')
const output=path.join(__dirname,'evidence/growth.md')
const fight=j=>G.settle(j,R.finish(G.begin(j)))
const arrangements=j=>j.rounds.slice(1).map(r=>r.tape.plan.rail===4?'甲':'乙').join('')
const success=j=>G.phase(j)==='won'
function enumerate(o) {
  const paths=[]
  function walk(j) {
    if (G.phase(j)!=='pick') { paths.push(j);return }
    const drafts=G.canSwapHand(j)?[j,G.swapHand(j)]:[j]
    for (const draft of drafts) for (const id of G.hand(draft)) {
      const next=G.pick(draft,id)
      const a=next.rail===4?next:G.swap(next)
      walk(fight(a))
      walk(fight(G.swap(a)))
    }
  }
  walk(fight(G.create(o)))
  return paths
}
function summary(paths) {
  const wins=paths.filter(success)
  const n=predicate=>wins.filter(predicate).length
  const wanted=['anchor','frost']
  return {won:wins.length,lost:paths.filter(j=>G.phase(j)==='lost').length,
    timeout:paths.filter(j=>G.phase(j)==='timeout').length,
    withoutPair:n(j=>!wanted.every(id=>j.picks.includes(id))),
    neither:n(j=>!wanted.some(id=>j.picks.includes(id))),
    stats:n(j=>j.picks.every(k=>K.parts[k].stat)),
    ways:new Set(wins.map(arrangements)).size,full:n(j=>G.core(j)===G.capacity)}
}
function missingSeed() {
  for (let seed=0;seed<=255;seed++) {
    const o=D.defaults(seed)
    if (!D.draw(o,[]).includes('frost')) continue
    const hand=D.draw(o,['frost'])
    if (hand.includes('shock') && hand.includes('flare') && !hand.includes('anchor')) return seed
  }
  throw Error('固定局号范围内未出现目标手牌')
}
function direction(row) {
  const [a,b]=row.options.map(x=>x.result)
  if (a.status==='timeout'||b.status==='timeout'||a.status==='lost' && b.status==='lost') return null
  return Math.sign(a.coreLeft-b.coreLeft)
}
function position(seed) {
  const j=fight(G.create({...D.defaults(seed),course:'air'}))
  const next=fight(G.pick(j,'frost'))
  const tests=C.offsets.map(delta=>{
    const table=C.table(next,'charge',delta)
    const a=table.rows.find(row=>row.id==='shock')
    const b=table.rows.find(row=>row.id==='flare')
    const third=table.rows.find(row=>row.id && row!==a && row!==b)
    const left=direction(a), right=direction(b)
    const opposite=left===null||right===null?null:left*right<0
    const covered=third.options.every(({result:r},i)=>r.status==='finished' &&
      [a,b].every(row=>row.options[i].result.status!=='timeout' && r.coreLeft>=row.options[i].result.coreLeft))
    return {table,third:third.id,left,right,opposite,covered}
  })
  return {seed,hand:G.hand(j),tests}
}
function run() {
  const j=fight(G.create())
  const switches=C.offsets.map(offset=>{
    const charge=C.table(j,'charge',offset,true), air=C.table(j,'air',offset,true)
    return {offset,charge,air,disjoint:C.disjoint(charge,air)}
  })
  const runs=[]
  for (const base of Object.values(profiles)) for (const supply of Object.keys(D.supplies)) {
    for (const course of ['charge','air']) {
      const o={...base,seed:4,supply,course}
      runs.push({o,paths:enumerate(o)})
    }
  }
  return {switches,position:[4,missingSeed()].map(position),runs}
}
const report=data=>require('./growth-report.cjs')({G,D,K,summary,arrangements},data)
if (require.main===module) {
  const data=run()
  if (process.argv.includes('--json')) {
    process.stdout.write(JSON.stringify(data)+'\n')
  } else {
    const doc=report(data)
    if (process.argv.includes('--check')) {
      if (fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n')!==doc) throw Error('成长复验记录有变化')
    } else fs.writeFileSync(output,doc)
    console.log('成长 · 同牌换敌、两种末潮手牌与 18 组局内成长路径',output)
  }
}
module.exports={enumerate,summary,direction,run,report,output}
