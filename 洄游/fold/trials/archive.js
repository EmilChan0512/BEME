'use strict'
// A portable record exports just the chosen experiment. Results are derived
// from the recording. Player testimony is a separate, explicitly edited field.
const TrialArchive = (() => {
  const R=TrialRun, G=TrialGrowth, S=TrialSession
  const product='fold.trials', revision='three-tides.1'
  const labels={
    goal:'体验目标',hypothesis:'玩法假设',counter:'什么结果会推翻假设',prediction:'试玩前的预测',
    person:'试玩人',date:'试玩日期',action:'采取的行动和原因',quote:'玩家原话',
    observation:'与机器观测一致或相反的证据',basis:'判断依据与下一步',
  }
  const decisions={pending:'待定',iterate:'迭代',drop:'淘汰',accept:'接受'}
  const intent=['goal','hypothesis','counter','prediction']
  const notes=()=>({...Object.fromEntries(Object.keys(labels).map(id=>[id,''])),decision:'pending'})
  const keys=(data,list)=>!!data && typeof data==='object' && !Array.isArray(data) &&
    Object.keys(data).length===list.length && list.every(k=>Object.hasOwn(data,k))
  function review(data) {
    if (!keys(data,[...Object.keys(labels),'decision']) || typeof data.decision!=='string' ||
      !Object.hasOwn(decisions,data.decision)) throw Error('人工记录格式无效')
    for (const k in labels) {
      if (typeof data[k]!=='string' || data[k].length>(k==='person'?80:2000)) throw Error(labels[k]+'内容无效')
    }
    if (data.date && (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
      !Number.isFinite(Date.parse(data.date)) || new Date(data.date).toISOString().slice(0,10)!==data.date)) throw Error('试玩日期无效')
    if (data.decision!=='pending' && !data.basis.trim()) throw Error('请填写判断依据')
    if (data.decision==='accept' && ['person','date','action','quote'].some(k=>!data[k].trim())) {
      throw Error('接受方案前须填写真实试玩人、日期、行动、原话和判断依据')
    }
    return structuredClone(data)
  }
  function capture(state,comments=notes(),created=Date.now()) {
    const file=S.file(state)
    return {product,v:1,revision,created,mode:file.mode,
      scene:file.mode==='growth'?file.growth:file.range,notes:review(comments)}
  }
  function inspect(log) {
    if (!keys(log,['v','revision','product','created','mode','scene','notes']) ||
      log.v!==1 || log.product!==product || log.revision!==revision ||
      !Number.isSafeInteger(log.created) || log.created<0 || log.created>8640000000000000 ||
      !S.modes.includes(log.mode)) throw Error('未知记录版本或来源')
    review(log.notes)
    return log
  }
  function load(log) {
    inspect(log)
    const file=S.file(S.fresh())
    file.mode=log.mode
    file[log.mode==='growth'?'growth':'range']=log.scene
    return S.restore(file)
  }
  function apply(log,state) {
    const fresh=load(log), key=fresh.mode==='growth'?'growth':'range'
    return {...state,mode:fresh.mode,[key]:fresh[key]}
  }
  function annotate(log,comments) {
    inspect(log)
    const notes=review(comments)
    if (intent.some(k=>notes[k]!==log.notes[k])) throw Error('反馈不能改写事前记录')
    return {...log,notes}
  }
  function valid(log) {
    try { load(log);return true } catch { return false }
  }
  function tapes(log) {
    const list=log.mode==='growth'?[...log.scene.journey.rounds]:[]
    if (log.scene.run) list.push(log.scene.run)
    return list
  }
  function summary(log) {
    const state=load(log), game=state.mode==='growth'
    const {journey,run}=game?state.growth:state.range
    const result=run?R.outcome(run):journey?.rounds.at(-1)?.result
    const status=run?(R.active(run)?'paused':result.status):game?G.phase(journey):'deploy'
    const plan=game?G.plan(journey):state.range.plan
    return {status,plan,result,journey}
  }
  return {revision,labels,intent,decisions,notes,review,capture,inspect,load,valid,apply,annotate,tapes,summary}
})()
