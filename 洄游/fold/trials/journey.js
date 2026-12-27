'use strict'
// Three isolated encounters. Keep only verifiable inputs on disk. Carry the
// actual surviving core into each new Lab, never a client-provided score.
const TrialGrowth = (() => {
  const D = TrialSupply, K = TrialKit, R = TrialRun
  const capacity = 18
  function create(options=D.defaults(4)) {
    if (!D.valid(options)) throw Error('试炼设置无效')
    const {rail,mortar} = K.fresh()
    return {options:structuredClone(options),rounds:[],picks:[],reroll:0,rail,mortar}
  }
  function phase(j) {
    const last = j.rounds.at(-1)?.result
    if (last?.status==='timeout') return 'timeout'
    if (last?.status==='lost') return 'lost'
    if (j.rounds.length===3) return 'won'
    return j.rounds.length>j.picks.length ? 'pick' : 'deploy'
  }
  const core = j=>j.rounds.at(-1)?.result.coreLeft ?? capacity
  function order(j) {
    return D.course(j.options)==='charge'?['dense','charge','air']:['dense','air','charge']
  }
  function encounter(wave,stage) {
    if (stage===0 && wave==='dense') return {count:18,hp:74,spacing:.28}
    if (stage===1 && wave==='charge') return {count:11}
    if (stage===1 && wave==='air') return {count:26}
    if (stage===2 && wave==='charge') return {count:12,hp:210}
    if (stage===2 && wave==='air') return {count:30,hp:130}
    throw Error('未知潮次')
  }
  function plan(j) {
    if (['won','lost','timeout'].includes(phase(j))) return structuredClone(j.rounds.at(-1).tape.plan)
    const stage = j.rounds.length, wave = order(j)[stage]
    return {...K.fresh(wave,j.picks),rail:j.rail,mortar:j.mortar,tune:encounter(wave,stage)}
  }
  function slots(j,rail,mortar) {
    if (!Number.isInteger(rail) || !Number.isInteger(mortar) || !Pile.pads[rail] ||
      !Pile.pads[mortar] || rail===mortar) throw Error('布防无效')
    return {...j,rail,mortar}
  }
  function move(j,tower,index) {
    if (phase(j)!=='deploy') throw Error('只能在布防时移动工事')
    const p = K.move(plan(j),tower,index)
    return slots(j,p.rail,p.mortar)
  }
  const swap = j=>move(j,'rail',j.mortar)
  function hand(j) {
    if (phase(j)!=='pick') throw Error('当前没有待领取的强化')
    return D.draw(j.options,j.picks,j.reroll===j.rounds.length,j.kept)
  }
  const canSwapHand = j=>phase(j)==='pick' && j.options.supply==='reroll' && !j.reroll
  function swapHand(j) {
    if (!canSwapHand(j)) throw Error('没有可用的换牌次数')
    return {...j,reroll:j.rounds.length}
  }
  function pick(j,id,kept=null) {
    if (!hand(j).includes(id)) throw Error('只能领取当前三件中的一件')
    if (kept!==null) {
      if (j.picks.length || !D.keepable(j.options,id).includes(kept)) throw Error('只能保留首手中其余可用的一件')
      return {...j,picks:[id],kept}
    }
    return {...j,picks:[...j.picks,id]}
  }
  function rechoose(j) {
    if (phase(j)!=='deploy' || !j.picks.length) throw Error('无可回退的选择')
    const next={...j,picks:j.picks.slice(0,-1)}
    if (!next.picks.length) delete next.kept
    return next
  }
  function begin(j) {
    if (phase(j)!=='deploy') throw Error('请先完成布防和选择')
    return R.create(plan(j),core(j))
  }
  function matches(j,r) {
    return phase(j)==='deploy' && r.core===core(j) && K.same(plan(j),r.plan)
  }
  function settle(j,r) {
    if (!matches(j,r) || R.active(r)) throw Error('此场战斗无法用于当前潮次的结算')
    const round = {tape:R.tape(r),result:R.outcome(r)}
    return {...j,rounds:[...j.rounds,round]}
  }
  function retry(j) {
    if (!j.rounds.length) throw Error('没有可重布的潮次')
    const last = j.rounds.at(-1).tape.plan
    const index = j.rounds.length-1
    const next={...j,rounds:j.rounds.slice(0,index),picks:j.picks.slice(0,index),
      reroll:j.reroll>index?0:j.reroll,rail:last.rail,mortar:last.mortar}
    if (!next.picks.length) delete next.kept
    return next
  }
  function file(j) {
    const {options,picks,reroll,rail,mortar} = j
    const kept=j.kept?{kept:j.kept}:{}
    return structuredClone({v:1,options,picks,reroll,rounds:j.rounds.map(r=>r.tape),rail,mortar,...kept})
  }
  function restore(data) {
    if (!data || typeof data!=='object' || Array.isArray(data) || data.v!==1 ||
      Object.keys(data).length!==(Object.hasOwn(data,'kept')?8:7) || !D.valid(data.options) || ![0,1,2].includes(data.reroll) ||
      !Array.isArray(data.rounds) || data.rounds.length>3 ||
      !Array.isArray(data.picks) || data.picks.length>2) throw Error('试炼记录格式无效')
    if (Object.hasOwn(data,'kept') && (!data.picks.length || !D.all.includes(data.kept))) throw Error('留牌记录无效')
    let j = create(data.options)
    for (const tape of data.rounds) {
      if (!K.valid(tape?.plan) || tape.v!==2 || phase(j)!=='deploy') throw Error('战斗记录顺序无效')
      j = slots(j,tape.plan.rail,tape.plan.mortar)
      j = settle(j,R.replay(tape))
      if (phase(j)==='pick') {
        if (data.reroll===j.rounds.length) j = swapHand(j)
        if (j.picks.length<data.picks.length) j = pick(j,data.picks[j.picks.length],j.picks.length?null:data.kept)
      }
    }
    if (j.picks.length!==data.picks.length || j.reroll!==data.reroll) throw Error('选择与进度不符')
    if (['won','lost','timeout'].includes(phase(j)) &&
      (j.rail!==data.rail || j.mortar!==data.mortar)) throw Error('结算塔位不符')
    return slots(j,data.rail,data.mortar)
  }
  return {capacity,create,phase,core,order,encounter,plan,move,swap,hand,canSwapHand,
    swapHand,pick,rechoose,begin,matches,settle,retry,file,restore}
})()
