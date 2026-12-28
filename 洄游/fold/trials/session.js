'use strict'
// Growth and the two views of the free range share no active battle state.
const TrialSession = (() => {
  const K = TrialKit, R = TrialRun, G = TrialGrowth
  const modes = ['growth','build','encounter']
  function fresh() {
    return {mode:'growth',growth:{journey:G.create(),run:null},
      range:{plan:K.fresh('dense',['anchor','frost']),run:null,baseline:null}}
  }
  function file({mode,growth,range}) {
    return {v:1,mode,growth:{journey:G.file(growth.journey),run:growth.run && R.tape(growth.run)},
      range:{plan:structuredClone(range.plan),baseline:structuredClone(range.baseline),run:range.run && R.tape(range.run)}}
  }
  function shape(data,keys) {
    return !!data && typeof data==='object' && !Array.isArray(data) && Object.keys(data).length===keys.length &&
      keys.every(k=>Object.hasOwn(data,k))
  }
  function restore(data) {
    if (!shape(data,['v','mode','growth','range']) || data.v!==1 || !modes.includes(data.mode) ||
      !shape(data.growth,['journey','run']) || !shape(data.range,['plan','baseline','run'])) throw Error('未知试炼场存档')
    const {mode,growth,range} = data
    const journey = G.restore(growth.journey)
    const active = growth.run===null ? null : R.replay(growth.run)
    if (active && (!G.matches(journey,active) || !R.active(active))) throw Error('成长进度与回放不匹配')
    if (!K.valid(range.plan) || (range.baseline!==null && !K.valid(range.baseline))) throw Error('对照场方案无效')
    const run = range.run===null ? null : R.replay(range.run)
    if (run && (run.core!==null || !K.same(range.plan,run.plan))) throw Error('对照场方案与回放不匹配')
    return {mode,growth:{journey,run:active},
      range:{plan:structuredClone(range.plan),baseline:structuredClone(range.baseline),run}}
  }
  return {modes,fresh,file,restore}
})()
