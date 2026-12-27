'use strict'
// Compare only the common recorded interval. A different seed, hand or
// starting core is context, not evidence for a timing advantage.
const TrialPair=(()=>{
  const L=TrialArchive, R=TrialRun, K=TrialKit, S=TrialStudy, D=TrialSupply, G=TrialGrowth
  const equal=(a,b)=>{
    if (a===b) return true
    if (!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b)) return false
    const keys=Object.keys(a)
    return keys.length===Object.keys(b).length && keys.every(k=>Object.hasOwn(b,k) && equal(a[k],b[k]))
  }
  function first(a,b,limit,inputs=false) {
    const at=e=>(inputs?e?.at:e?.frame)??Infinity
    for (let i=0;i<Math.max(a.length,b.length);i++) {
      const frame=Math.min(at(a[i]),at(b[i]))
      if (frame>limit) return null
      if (equal(a[i],b[i])) continue
      const one=e=>at(e)!==frame?null:inputs?e.command:e
      return {frame,left:one(a[i]),right:one(b[i])}
    }
    return null
  }
  function read(log,selection) {
    const info=L.summary(log), j=info.journey, tapes=L.tapes(log)
    const options=tapes.map((tape,index)=>({index,label:(j?'第 '+(index+1)+' 潮 · ':'')+K.waves[tape.plan.wave].name}))
    if (info.status==='deploy') options.push({index:-1,label:(j?'第 '+(tapes.length+1)+' 潮 · ':'')+'布防方案'})
    const index=selection===undefined?options.at(-1).index:selection
    if (!options.some(o=>o.index===index)) throw Error('找不到所选潮次')
    const tape=index<0?null:tapes[index], r=tape?R.replay(tape):null
    const plan=tape?tape.plan:info.plan, tide=j?(index===-1?tapes.length:index)+1:null
    const core=tape?(tape.core??null):j?G.core(j):null
    let context=null
    if (j) {
      const o=j.options, reroll=j.reroll<tide?j.reroll:0
      const hand=tide>1?D.draw(o,j.picks.slice(0,tide-2),reroll===tide-1,tide===3?j.kept:null):[]
      context={tide,seed:o.seed,course:D.courses[D.course(o)],profile:D.profiles[o.profile],
        pool:D.pool(o).map(k=>K.parts[k].name).join('、'),supply:D.supplies[o.supply],
        trial:o.trial?K.parts[o.trial.id].name+' · '+D.offers[o.trial.offer]:'无试用',
        kept:o.supply!=='keep'?'无此规则':tide===1?'尚未选择':j.kept?K.parts[j.kept].name:'未留',
        reroll:reroll?'第 '+reroll+' 手':'未换',hand:hand.map(k=>K.parts[k].name).join('、')||'未发牌',
        pick:tide>1?K.parts[j.picks[tide-2]].name:'无'}
    }
    return {index,options,tape,plan,core,context,result:r?R.outcome(r):null,events:r?.events||[]}
  }
  const labels={tide:'潮次',seed:'局号',course:'敌序',profile:'解锁对照',pool:'候选池',supply:'供给',trial:'局间试用',reroll:'换牌',kept:'留给第二手',hand:'本手候选',pick:'本手领取'}
  function compare(a,b,i,j) {
    const left=read(a,i), right=read(b,j)
    if (!!left.context!==!!right.context) throw Error('三潮与自由对照场模式不同，不能混算')
    const differences=S.diff(left.plan,right.plan), context=[]
    if (left.core!==right.core) differences.unshift({key:'core',label:'开战星核',before:left.core,after:right.core})
    if (left.context) for (const [key,label] of Object.entries(labels)) {
      const before=left.context[key], after=right.context[key]
      if (before!==after) context.push({key,label,before,after})
    }
    const result={left,right,differences,context,limit:null,input:null,event:null,reason:'plan',shift:null}
    if (!left.tape||!right.tape) return result
    const limit=result.limit=Math.min(left.tape.frames,right.tape.frames)
    result.input=first(left.tape.inputs,right.tape.inputs,limit,true)
    result.event=first(left.events,right.events,limit)
    if ([left,right].some(s=>!['finished','lost'].includes(s.result.status))) result.reason='unfinished'
    else if (differences.length) result.reason='opening'
    else if (context.length) result.reason='context'
    else {
      result.reason=result.input?'inputs':'same'
      result.shift=right.result.leaks-left.result.leaks
    }
    return result
  }
  return {compare}
})()
