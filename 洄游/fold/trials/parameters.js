'use strict'
// Reuse the explanations and disclosure controls in the original physics lab.
// Here the actual time of effect can differ from that lab's sandbox.
const TrialParameters=(()=>{
  const K=TrialKit,R=TrialRun
  const overrides={
    hp:'主力每只的最大生命。不会改变混编敌种的生命。',
    aimed:'双弩对空或高差射击的单发基础伤害。地面平射不变。',
    railRange:'双弩能选中目标的最远距离，单位为格。',
    mortarRange:'抛石台能锁定地面目标的最远距离，单位为格。盲区大于射程时没有目标可选。',
    wellRange:'回收井能拾取残片的最远距离，单位为格。磁井还要求目标在范围内。',
    railDelay:'从开战算起，双弩最早能开第一箭的秒数。',
    mortarDelay:'从开战算起，抛石台最早能开始瞄准的秒数。',
    exitX:'敌人穿过入口后返回的道路坐标。出口坐标须小于阵心坐标减 0.25，先调整另一扇门可留出空间。',
  }
  function explanation(key) {
    const [,path]=K.controls[key], [kind,object,,field]=path.split('.')
    return overrides[key] || (kind==='towers'?LabHelp.describe(field,object):LabHelp.describe(key))
  }
  const timing={
    railRate:'下次装填时生效，不重算当前冷却。',mortarRate:'下次装填时生效，不重算当前冷却。',
    mortarVelocity:'下次锁定落点时生效，已发出的炮弹不变。',
    fuse:'下次锁定落点时生效，已开火的炮弹不变。',blast:'下次锁定落点时生效，已开火的炮弹不变。',
    aimed:'下一次仰射出手时生效。',sticky:'下次挂雷时生效，原来挂上的雷仍按原时限。',
    anchor:'下次命中时生效。',spring:'下次折墙扛住冲撞时生效。',tether:'下次收索时生效。',
    period:'从下次施法起计算冷却。',holdTime:'从下次施法起计算持续时间。',
    site:'影响法阵位置和后续目标筛选。',area:'下次施法时按新半径选择目标。',
    altitude:'影响下一帧仍在升空的目标。',plunge:'下次落星时采用新速度。',
    per:'下次消耗残片时生效。',forge:'下次铸补时生效。',magnet:'下次牵引时生效。',
    exitX:'下一只穿过入口的敌人按新坐标回送。',links:'下次连线时生效。',share:'后续命中按新比例传伤。',
    sticky:'下次附着时生效。',echo:'下次反射时生效。',pit:'下次开坑时生效。',seed:'下次长出藤蔓时生效。',
  }
  const display=n=>String(+n.toFixed(5))
  function detail(key) {
    const [,,min,max,step]=K.controls[key]
    const when=R.liveKeys.includes(key)?'战中可调 · '+(timing[key] || '后续判定采用新值。'):'仅布防时可调。'
    return explanation(key)+'<br>'+when+'<br>范围 '+min+' – '+max+'　步长 '+step
  }
  function row(key,base,parts,live) {
    const [label,,min,max,step]=K.controls[key]
    const n=display(base), gain=K.gain(parts,key)
    const off=live && !R.liveKeys.includes(key)?'disabled':''
    const attrs='min="'+min+'" max="'+max+'" value="'+n+'" '+off
    return '<div class="control" data-param="'+key+'"><div class="paramTitle"><label for="n-'+key+'">'+label+
      (gain?' <b>+'+gain+'</b>':'')+'</label><button type="button" class="labHelp" data-guide="'+key+
      '" aria-expanded="false" aria-controls="help-'+key+'" aria-label="'+label+'说明">?</button></div>'+
      '<input id="n-'+key+'" type="number" step="'+(step===1?'1':'any')+'" '+attrs+'>'+
      '<input type="range" aria-label="'+label+'" step="any" '+attrs+'>'+
      '<div class="labNote" id="help-'+key+'" hidden>'+detail(key)+
      '<div><output id="effective-'+key+'">生效值 '+display(base+gain)+'</output>'+
      '<button class="minor" data-default="'+key+'" '+off+'>还原此项</button></div></div></div>'
  }
  function defaults(plan,key) {
    const original={...plan,tune:{},parts:plan.parts.filter(id=>K.parts[id].stat!==key)}
    return K.value(K.config(original),key)
  }
  function snap(key,n) {
    const [,,min,max,step]=K.controls[key]
    return clamp(+(min+Math.round((n-min)/step)*step).toFixed(8),min,max)
  }
  function keyStep(e,apply) {
    const node=e.target, key=node.closest('[data-param]')?.dataset.param
    if (!key || node.type!=='range' || node.disabled || e.altKey || e.ctrlKey || e.metaKey) return
    const [,,min,max,step]=K.controls[key]
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,PageDown:-10,PageUp:10}[e.key]
    if (!delta) return
    e.preventDefault()
    apply(key,clamp(+(node.valueAsNumber+step*delta).toFixed(8),min,max))
  }
  return {row,defaults,snap,keyStep,display}
})()
