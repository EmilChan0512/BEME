'use strict'
// A trial changes the choices for a fresh three-tide run. The only history
// is what we can reconstruct from completed recordings in the journal.
const TrialNext=(()=>{
  const D=TrialSupply, O=TrialOdds, G=TrialGrowth, L=TrialArchive
  function make(source,id,out,offer) {
    if (!D.base.includes(out) || !D.extras.includes(id)) throw Error('请选择试用件和换下的初始部件')
    const pack=[...D.base.filter(k=>k!==out),id]
    const o={...D.defaults(source.seed),course:D.course(source),profile:'packed',pack,trial:{id,offer}}
    if (!D.valid(o)) throw Error('试用设置无效')
    return o
  }
  function removed(o) {
    if (!D.valid(o) || !o.trial) throw Error('当前没有试用')
    return D.base.find(k=>!o.pack.includes(k))
  }
  function normal(o) {
    if (!D.valid(o)) throw Error('试用设置无效')
    const {trial,...options}=structuredClone(o)
    return options
  }
  function odds(o) {
    const first=O.distribution(o).reduce((sum,{hand,weight})=>sum+(hand.includes(o.trial.id)?weight:0),0)
    return {first:Math.min(1,first),old:O.measure(o,['anchor','frost'])}
  }
  function count(id,tape,result) {
    return id==='star'?tape.inputs.filter(e=>e.command.type==='drop').length:result.pullbacks
  }
  function progress(j) {
    const {trial}=j.options
    if (!trial) return null
    const id=trial.id
    const p={id,level:0,seen:null,taken:j.picks.indexOf(id)+1||null,triggered:null,achieved:null,count:0}
    for (const [index,{tape,result}] of j.rounds.entries()) {
      // Only inspect actually dealt hands. A failed defense earns no pick.
      if (index<2 && result.status==='finished' && !p.seen &&
        D.draw(j.options,j.picks.slice(0,index)).includes(id)) p.seen=index+1
      if (!tape.plan.parts.includes(id)) continue
      const n=count(id,tape,result)
      if (!n) continue
      p.count+=n
      p.triggered??=index+1
      if (result.status==='finished') p.achieved??=index+1
    }
    p.level=p.achieved?4:p.triggered?3:p.taken?2:p.seen?1:0
    return p
  }
  // Raw inputs can rule out a higher milestone but can never grant one.
  // In particular a star trial with no drop command cannot pass "taken".
  function ceiling(file,id) {
    const {rounds,picks}=file
    if (!Array.isArray(rounds) || !Array.isArray(picks) || rounds.length<2 ||
      rounds.length>3 || rounds.length!==picks.length+1) return 0
    if (!picks.includes(id)) return 1
    if (id==='star' && !rounds.some(t=>Array.isArray(t?.inputs) &&
      t.inputs.some(e=>e?.command?.type==='drop'))) return 2
    return rounds.length===2?3:4
  }
  function verify(log) {
    try {
      const j=L.load(log).growth.journey
      if (['won','lost','timeout'].includes(G.phase(j))) return progress(j).level
    } catch {}
    return 0
  }
  // The journal owns immutable record objects. Cache per record, never a
  // score for the whole list. Yield between full validations for the UI.
  function* scan(records,cache) {
    const best={star:0,tether:0}
    for (const log of records) {
      if (best.star===4 && best.tether===4) break
      if (log?.mode!=='growth' || log.scene?.run!==null) continue
      const file=log.scene.journey, id=file?.options?.trial?.id
      if (!D.extras.includes(id) || best[id]>=ceiling(file,id)) continue
      const known=cache?.has(log)
      const level=known?cache.get(log):verify(log)
      best[id]=Math.max(best[id],level)
      if (!known) {
        cache?.set(log,level)
        yield {...best}
      }
    }
    return best
  }
  function history(records) {
    const scanAll=scan(records)
    let result
    do { result=scanAll.next() } while (!result.done)
    return result.value
  }
  return {make,removed,normal,odds,count,progress,history,scan}
})()
