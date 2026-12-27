'use strict'
// Each observation is an isolated fight. The controller sees only the same
// frame, focus order, live targets and active seal available to a player.
const TrialTiming=(()=>{
  const R=TrialRun, K=TrialKit
  const labels={
    auto:'原自动',off:'不施法',one:'见一只',three:'等三只',
    autoEarly:'原自动 · 半秒后',oneEarly:'见一只 · 半秒后',threeEarly:'等三只 · 半秒后',
    front:'集火前排',back:'集火后排',
  }
  const missed={ended:'战斗已结束',released:'已无可释放的目标',noTarget:'当时没有目标'}
  function rules(plan) {
    if (!K.valid(plan)) throw Error('出手试验方案无效')
    return plan.parts.some(id=>K.parts[id].slot==='rune')?Object.keys(labels):['auto','front','back']
  }
  function settings(rule) {
    if (!Object.hasOwn(labels,rule)) throw Error('未知的出手方式')
    const focus=rule==='front'||rule==='back'
    const need=rule.startsWith('one')?1:rule.startsWith('three')?3:0
    return {need,manual:!!need||rule==='off',after:rule.endsWith('Early')?30:0,
      key:focus?'frame':'none',frame:focus?120:0}
  }
  function focus(r,back=false) {
    const list=r.s.enemies.filter(e=>e.hp).sort((a,b)=>a.id-b.id)
    if (!list.length) return null
    const at=list.findIndex(e=>e.id===r.s.labFocus)
    const index=at<0?(back?list.length-1:0):(at+(back?-1:1)+list.length)%list.length
    return at===index?null:{type:'focus',id:list[index].id}
  }
  function release(r) {
    const s=r.s
    if (s.lab.rune==='star' && s.seal.group.some(e=>e.hp && e.orbit)) return {type:'drop'}
    const ice=s.enemies.filter(e=>e.iced && e.hp)
    if (!ice.length) return null
    const e=ice.find(q=>q.id===s.labFocus)||ice[0]
    return {type:'shatter',id:e.id}
  }
  function measure(plan,core,rule) {
    if (!rules(plan).includes(rule)) throw Error('当前部件无法执行这组操作')
    const r=R.create(plan,core), s=r.s, attempts=[], casts=[]
    const {need,after,manual,key,frame}=settings(rule)
    let cursor=0
    const pending=[]
    function play(command) {
      if (!R.play(r,command)) throw Error('第 '+r.frame+' 帧出手失败 · '+command.type)
    }
    if (manual) play({type:'auto',on:false})
    if (key==='frame') pending.push({at:frame,type:'focus'})
    function observe() {
      for (;cursor<r.events.length;cursor++) {
        const e=r.events[cursor]
        if (e.type!=='cast') continue
        casts.push({at:e.frame,targets:e.targets,manual:e.manual})
        if (after) pending.push({at:e.frame+after,type:e.rune==='star'?'drop':'shatter',start:s.seal.start})
      }
    }
    function attempt({at,type,start}) {
      if (!R.active(r)) { attempts.push({at,type,missed:'ended'});return }
      const c=type==='focus'?focus(r,rule==='back'):start===s.seal.start?release(r):null
      if (!c || c.type!==type) {
        attempts.push({at,type,missed:type==='focus'?'noTarget':'released'})
        return
      }
      play(c)
      attempts.push({at,...c})
    }
    while (R.active(r)) {
      R.step(r)
      observe()
      if (pending[0]?.at===r.frame) attempt(pending.shift())
      if (need && R.active(r) && Magic.ready(s)) {
        const targets=Magic.targets(s)
        if (targets.length>=need && Magic.canCast(s,false,targets)) {
          play({type:'cast'})
          observe()
        }
      }
    }
    for (const task of pending) attempt(task)
    return {rule,casts,attempts,tape:R.tape(r),result:R.outcome(r)}
  }
  function direction(a,b) {
    const health=({result:r})=>r.status==='finished'?r.coreLeft:r.status==='lost'?0:null
    const x=health(a),y=health(b)
    return x===null || y===null ? null : Math.sign(x-y)
  }
  return {rules,labels,settings,missed,focus,release,measure,direction}
})()
