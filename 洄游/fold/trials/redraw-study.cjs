'use strict'
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const {TrialSupply:D,TrialGrowth:G,TrialRun:R,TrialKit:K,TrialSetupCode:C}=require('./engine.cjs').simulation()
const {profiles}=require('./supply-study.cjs')
const output=path.join(__dirname,'evidence/redraw.md')
const policies={never:'不用',early:'先换',late:'后换',rescue:'有损再换'}
const contrasts={when:['early','late'],early:['early','never'],late:['late','never'],rescue:['rescue','never']}
const map=(obj,fn)=>Object.fromEntries(Object.keys(obj).map(key=>[key,fn(key)]))
const value=result=>result.status==='finished'?result.coreLeft:0
function choose(options,reverse) {
  if (!options.length || options.some(x=>x.result.status==='timeout')) return null
  return options.reduce((a,b)=>{
    if (value(a.result)!==value(b.result)) return value(a.result)>value(b.result)?a:b
    if (a.swapped!==b.swapped) return a.swapped?b:a
    return reverse?a.slot>b.slot?a:b:a.slot<b.slot?a:b
  })
}
function compare(a,b) {
  if ([a,b].some(x=>x.status==='timeout')) return null
  return Math.sign((a.status==='won'?a.left:0)-(b.status==='won'?b.left:0))
}
const shifted=(a,b)=>[...a.positions].some((v,i)=>b.positions[i] && v!==b.positions[i])

// Only deployment and entry HP go into the core. The dealer, the previous
// rounds and the policy are never read by the simulation or its cache.
function book() {
  const fights=new Map()
  let verified=0
  function fight(j) {
    const plan=G.plan(j), core=G.core(j)
    const id=JSON.stringify([plan,core])
    if (!fights.has(id)) {
      const round=G.settle(j,R.finish(G.begin(j))).rounds.at(-1)
      const replay=R.replay(round.tape)
      assert.deepEqual(R.outcome(replay),round.result)
      assert.deepEqual(R.tape(replay),round.tape)
      verified++
      fights.set(id,round)
    }
    return fights.get(id)
  }
  // The six alternatives of a given visible hand share no future draws.
  // Cache a card's two outcomes across different hands and seed numbers.
  const cards=new Map()
  function evaluate(j,hand,reverse) {
    const key=[G.order(j)[j.rounds.length],G.core(j),j.rail,j.mortar,...j.picks].join('/')
    const items=[]
    for (const [slot,id] of hand.entries()) {
      const part=key+'/'+id
      if (!cards.has(part)) {
        const picked=G.pick(j,id)
        cards.set(part,[fight(picked),fight(G.swap(picked))])
      }
      const choices=cards.get(part)
      for (const [i,round] of choices.entries()) items.push({id,slot,swapped:i===1,round,result:round.result})
    }
    return choose(items,reverse)
  }
  const start=fight(G.create())
  return {start,evaluate,total:()=>fights.size,verified:()=>verified}
}
function play(o,policy,reverse,cache) {
  if (!D.valid(o) || o.supply!=='reroll' || !Object.hasOwn(policies,policy)) throw Error('换牌对照条件无效')
  let j={...G.create(o),rounds:[cache.start]}, positions='', repeated=0, immediate=null
  const turns=[]
  function result(status) {
    return {status,positions,left:G.core(j),spent:j.reroll,repeated,immediate,turns,journey:j}
  }
  while (G.phase(j)==='pick') {
    const step=j.rounds.length, old=G.hand(j)
    const before=cache.evaluate(j,old,reverse)
    if (!before) return result('timeout')
    let pick=before, hand=old
    if (G.canSwapHand(j) && (policy==='early' && step===1 || policy==='late' && step===2 ||
      policy==='rescue' && value(before.result)<G.core(j))) {
      j=G.swapHand(j)
      hand=G.hand(j)
      repeated=hand.filter(id=>old.includes(id)).length
      pick=cache.evaluate(j,hand,reverse)
      if (!pick) return result('timeout')
      immediate=Math.sign(value(pick.result)-value(before.result))
    }
    const p=pick.round.tape.plan
    const side=p.rail===4?'甲':'乙'
    positions+=side
    turns.push({old,hand,id:pick.id,side,left:pick.result.coreLeft,
      before:before.result.coreLeft,spent:j.reroll===step})
    const picked=G.pick(j,pick.id)
    j={...picked,rail:p.rail,mortar:p.mortar,rounds:[...picked.rounds,pick.round]}
  }
  return result(G.phase(j))
}
const tally=()=>({better:0,equal:0,worse:0,unknown:0})
const sign=direction=>direction===null?'unknown':direction>0?'better':direction<0?'worse':'equal'
function statistics() {
  return {runs:map(policies,()=>({won:0,lost:0,timeout:0,full:0,spent:[0,0,0],repeat:[0,0,0,0]})),
    pairs:map(contrasts,()=>({...tally(),changed:0})),rescue:tally()}
}
function record(stats,paths) {
  for (const [id,row] of Object.entries(paths)) {
    const counts=stats.runs[id]
    counts[row.status]++
    if (row.status==='won' && row.left===G.capacity) counts.full++
    counts.spent[row.spent]++
    if (row.spent) counts.repeat[row.repeated]++
  }
  if (paths.rescue.spent) stats.rescue[sign(paths.rescue.immediate)]++
  for (const [id,[first,second]] of Object.entries(contrasts)) {
    const a=paths[first], b=paths[second], dir=compare(a,b)
    stats.pairs[id][sign(dir)]++
    if (dir && shifted(a,b)) stats.pairs[id].changed++
  }
}
function example(options,rows) {
  const paths=map(rows,id=>{
    const {journey,...run}=rows[id]
    const file=G.file(journey)
    const restored=G.restore(file)
    assert.deepEqual(restored,journey)
    return {...run,file}
  })
  return {options,code:C.encode(options),paths}
}
function run() {
  const cache=book(), groups=[], examples={}
  for (const [profile,base] of Object.entries(profiles)) for (const course of ['charge','air']) {
    for (const [start,count] of [[0,256],[256,3840]]) {
      const group={profile,course,start,count,left:statistics(),right:statistics(),stable:{early:0,late:0}}
      for (let seed=start;seed<start+count;seed++) {
        const o={...base,seed,course,supply:'reroll'}
        const left=map(policies,k=>play(o,k,false,cache))
        const right=map(policies,k=>play(o,k,true,cache))
        record(group.left,left)
        record(group.right,right)
        const direction=compare(left.early,left.late)
        if (direction && direction===compare(right.early,right.late) &&
            shifted(left.early,left.late) && shifted(right.early,right.late)) {
          const key=direction>0?'early':'late'
          group.stable[key]++
          if (!start && !examples[key]) examples[key]=example(o,left)
        }
        if (!start && !examples.rescue && compare(left.rescue,left.never)===-1) examples.rescue=example(o,left)
      }
      groups.push(group)
    }
  }
  return {groups,examples,fights:cache.total(),verified:cache.verified()}
}
const report=data=>require('./redraw-report.cjs')({D,K,policies,contrasts},data)
if (require.main===module) {
  const data=run()
  if (process.argv.includes('--json')) process.stdout.write(JSON.stringify(data)+'\n')
  else {
    const doc=report(data)
    if (process.argv.includes('--check')) {
      if (fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n')!==doc) throw Error('换牌对照记录有变化')
    } else fs.writeFileSync(output,doc)
    console.log('换牌对照 · '+data.fights+' 个独立战斗，结果见 '+output)
  }
}
module.exports={choose,compare,shifted,play,book,policies,run,report,output}
