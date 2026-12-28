'use strict'
// Reconstruct the real prefix before a choice. Alternate pressure tests only
// produce tapes. They must never be counted as rounds in a playable journey.
const TrialChoice = (() => {
  const D=TrialSupply, G=TrialGrowth, K=TrialKit, R=TrialRun
  const offsets=[-.02,-.01,0,.01,.02]
  const threats=['charge','air','dense']
  function snapshot(j,step) {
    if (!Number.isInteger(step) || step<1 || step>=G.total(j) || j.rounds[step-1]?.result.status!=='finished') {
      throw Error('尚未抵达这次选择')
    }
    const f=G.file(j)
    if (step===1) delete f.kept
    const target=f.rounds[step]?.plan || f
    return G.restore({...f,rail:target.rail,mortar:target.mortar,...G.postOf(target),rounds:f.rounds.slice(0,step),
      picks:f.picks.slice(0,step-1),reroll:f.reroll<=step?f.reroll:0})
  }
  function other(j) {
    if (G.phase(j)!=='pick' || j.rounds.length!==1) throw Error('只可在首潮后保持原手牌更换敌序')
    const f=G.file(j)
    f.options.course=D.course(j.options)==='charge'?'air':'charge'
    return G.restore(f)
  }
  function redraw(j) {
    if (G.phase(j)!=='pick') throw Error('需要待选的手牌')
    if (j.options.supply!=='reroll') return null
    const step=j.rounds.length
    if (j.reroll && j.reroll!==step) return {status:'earlier',step:j.reroll}
    // Predict only the size of the overlap. Do not deal the new hand.
    if (!j.reroll) return {status:'ready',step,fresh:Math.min(3,D.eligible(j.options,j.picks).length-3)}
    const current=G.hand(j), old=D.draw(j.options,j.picks)
    const added=current.filter(k=>!old.includes(k))
    return {status:'spent',step,old,current,fresh:added.length,added,
      kept:old.filter(k=>current.includes(k)),removed:old.filter(k=>!current.includes(k))}
  }
  function previousTable(j,wave,delta=0) {
    if (redraw(j)?.status!=='spent') throw Error('这一手未换牌')
    return {...table({...j,reroll:0},wave,delta),live:false}
  }
  function revisit(source,step) {
    if (source.reroll!==step || !source.rounds[step]) throw Error('请等换牌后的战斗结束再复试')
    const j=snapshot(source,step)
    if (redraw(j)?.status!=='spent') throw Error('无法回顾换牌')
    const last=j.rounds.at(-1).tape.plan
    return G.restore({...G.file(j),reroll:0,rail:last.rail,mortar:last.mortar,...G.postOf(last)})
  }
  // Looking back at the unreserved hand is only available once the last
  // battle has finished. Never leak an alternative card before a real pick.
  function keptHand(source) {
    if (source.options.supply!=='keep' || source.rounds.length!==G.total(source)) return null
    const owned=source.picks.slice(0,1)
    const natural=D.draw(source.options,owned)
    const actual=D.draw(source.options,owned,false,source.kept)
    return {actual,natural,removed:natural.find(id=>!actual.includes(id))||null}
  }
  function rekeep(source,kept) {
    if (!keptHand(source)) throw Error('请打完最后一潮再复试留牌')
    const file=G.file(source)
    file.picks.length=1
    file.rounds.length=2
    const {rail,mortar}=file.rounds[1].plan
    if (kept===null) delete file.kept
    else file.kept=kept
    return G.restore({...file,rail,mortar,...G.postOf(file.rounds[1].plan)})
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
  const threatsFor=j=>j.rounds.length>2?[...threats,'escort','siege']:threats
  function table(j,wave,delta=0,all=false) {
    if (!threatsFor(j).includes(wave) || !offsets.includes(delta)) throw Error('未知手牌对照条件')
    const hand=G.hand(j), core=G.core(j), step=j.rounds.length
    const {rail,mortar}=j
    const tune=wave==='dense'?{}:G.encounter(wave,step)
    if (delta) tune.spacing=+(K.waves[wave].spacing+delta).toFixed(2)
    const live=wave===G.plan(j).wave && !delta
    const cards=all?(G.extended(j)?D.eligible(j.options,j.picks):D.all.filter(k=>K.legal([...j.picks,k]))):hand
    const rows=[null,...cards].map(id=>{
      const parts=id?[...j.picks,id]:[...j.picks]
      const p={...G.plan(j),wave,parts,rail,mortar,tune:{...tune}}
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
  return {offsets,threats,threatsFor,snapshot,other,redraw,previousTable,revisit,keptHand,rekeep,simulate,table,best,disjoint}
})()
