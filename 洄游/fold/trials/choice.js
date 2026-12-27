'use strict'
// Reconstruct the real prefix before a choice. Alternate pressure tests only
// produce tapes. They must never be counted as rounds in a playable journey.
const TrialChoice = (() => {
  const D=TrialSupply, G=TrialGrowth, K=TrialKit, R=TrialRun
  const offsets=[-.02,-.01,0,.01,.02]
  const threats=['charge','air','dense']
  function snapshot(j,step) {
    if (![1,2].includes(step) || j.rounds[step-1]?.result.status!=='finished') {
      throw Error('尚未抵达这次选择')
    }
    const f=G.file(j)
    const {rail,mortar}=f.rounds[step]?.plan || f
    return G.restore({...f,rail,mortar,rounds:f.rounds.slice(0,step),
      picks:f.picks.slice(0,step-1),reroll:f.reroll<=step?f.reroll:0})
  }
  function other(j) {
    if (G.phase(j)!=='pick' || j.rounds.length!==1) throw Error('只可在首潮后保持原手牌更换敌序')
    const f=G.file(j)
    f.options.course=D.course(j.options)==='charge'?'air':'charge'
    return G.restore(f)
  }
  function best(rows) {
    const choices=rows.filter(row=>row.id)
    if (choices.some(row=>row.options.some(x=>x.result.status==='timeout'))) return []
    const left=choices.map(row=>Math.max(0,...row.options.map(x=>
      x.result.status==='finished'?x.result.coreLeft:0)))
    const max=Math.max(...left)
    return max>0?choices.filter((_,i)=>left[i]===max).map(row=>row.id):[]
  }
  function simulate(plan,core) {
    const r=R.finish(R.create(plan,core)),first={}
    for (const event of r.events) first[event.type]??=event
    return {plan,result:R.outcome(r),first,tape:R.tape(r)}
  }
  function table(j,wave,delta=0,all=false) {
    if (!threats.includes(wave) || !offsets.includes(delta)) throw Error('未知手牌对照条件')
    const hand=G.hand(j), core=G.core(j), step=j.rounds.length
    const {rail,mortar}=j
    const tune=wave==='dense'?{}:G.encounter(wave,step)
    if (delta) tune.spacing=+(K.waves[wave].spacing+delta).toFixed(2)
    const live=wave===G.plan(j).wave && !delta
    const cards=all?D.all.filter(k=>K.legal([...j.picks,k])):hand
    const rows=[null,...cards].map(id=>{
      const parts=id?[...j.picks,id]:[...j.picks]
      const p={...K.fresh(wave,parts),rail,mortar,tune:{...tune}}
      return {id,options:[simulate(p,core),simulate(K.swap(p),core)]}
    })
    const winners=best(rows.filter(r=>hand.includes(r.id)))
    return {hand,wave,live,step,core,rail,mortar,delta,owned:[...j.picks],rows,best:winners}
  }
  function disjoint(a,b) {
    if (!['step','core','rail','mortar','delta'].every(key=>a[key]===b[key]) ||
      a.owned.join()!==b.owned.join() || a.hand.join()!==b.hand.join()) throw Error('请先对齐手牌、塔位和星核')
    if (!a.best.length || !b.best.length) return null
    return a.best.every(id=>!b.best.includes(id))
  }
  return {offsets,threats,snapshot,other,simulate,table,best,disjoint}
})()
