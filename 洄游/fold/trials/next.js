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
  function history(records) {
    const best={star:0,tether:0}
    for (const log of records) {
      if (log?.mode!=='growth' || !log.scene?.journey?.options?.trial || log.scene.run!==null) continue
      let j
      try { j=L.load(log).growth.journey } catch { continue }
      if (!['won','lost','timeout'].includes(G.phase(j))) continue
      const p=progress(j)
      best[p.id]=Math.max(best[p.id],p.level)
    }
    return best
  }
  return {make,removed,normal,odds,count,progress,history}
})()
