'use strict'
const TrialTracePanel=(()=>{
  const R=TrialRun, A=TrialArt, K=TrialKit, P=TrialPanels
  const labels={running:'战中暂停',finished:'战斗结束',lost:'星核失守',timeout:'达到时限'}
  const label=p=>p.hero?(p.parts.length?'英雄与强化实录':'英雄实录'):'强化实录'
  const explanations={
    anchor:'钉住地面目标时，若目标已冰封则护冰，放弃这次直击。两种情况分开记。',
    frost:'按整组冰封和自然解冻计次。破冰按破开的冰棺计数，包含碎片连爆。',
    spring:'折墙扛住冲撞后才可能反弹。冲撞次数与反弹次数可能不同。',
    flare:'只记双弩按仰射威力出手的次数。地面平射不计。实际伤害还会受命中与目标状态影响。',
    plate:'只记折墙还在、耐久首次降到 55 以内的时刻。直接破墙不计。不能由此推断卸下加固板的结果。',
    shock:'只记爆炸外侧新增 0.45 格里的目标。按发射时的半径计算，一弹可能命中多只。',
    star:'按成功释放的次数统计。一次落星可让多只敌人坠落。',
    tether:'收索后，前排向后移动超过 0.25 格才算实际回拉。只有收索动画不计。',
    sticky:'寄雷可能随敌人被击破、逃脱或超时而失效。尚未引爆的寄雷另计。',
    magnet:'残片足够才会启动。磁吸次数只表示装置发动。',
    forge:'有足够残片、折墙尚在且有损伤时才能铸补。',
  }
  function extra(id,b) {
    switch(id) {
      case 'plate': return '剩余折墙 '+Math.ceil(b.wall)+' / '+b.wallMax
      case 'spring': return '冲撞 '+b.rams+' 次'
      case 'star': return '敌人坠落 '+b.drops+' 次'
      case 'sticky': return '仍附着 '+b.bombs+' 枚'
      case 'forge': return '累计修墙 +'+Number(b.repair.toFixed(1))+'　消耗 '+b.spent+' 残片'
      case 'magnet': return '消耗 '+b.spent+' 残片　累计获得 '+b.found
      case 'frost': return '最高连爆 '+b.chain
      default: return ''
    }
  }
  function metric(m,prefix='') {
    const jump=(frame,point,text)=>'<button data-trace-at="'+frame+'" data-event-index="'+m[point+'Event']+'" data-point="'+point+
      '" aria-label="回看'+prefix+m.label+text+'，第 '+frame+' 帧">'+A.icon('play')+'<span>'+text+' '+(frame/60).toFixed(2)+' 秒</span></button>'
    return '<div class="traceRow" data-trace-key="'+m.key+'" data-count="'+m.n+'"><span>'+m.label+'</span><b>'+
      (m.n?m.n+' 次':'未触发')+'</b><div>'+(m.n?jump(m.at,'first','首次'):'')+
      (m.lastEvent!==m.firstEvent?jump(m.last,'last','末次'):'')+'</div></div>'
  }
  function section({id,metrics},b) {
    const info=extra(id,b)
    return '<section class="tracePart" data-trace-part="'+id+'" style="--tint:'+A.info[id][0]+'"><header>'+A.gem(id)+
      '<h3>'+K.parts[id].name+'</h3>'+(info?'<span>'+info+'</span>':'')+'</header>'+
      metrics.map(m=>metric(m)).join('')+'<p>'+(explanations[id]||K.parts[id].detail)+'</p></section>'
  }
  function heroReport(r,h) {
    if (!h) return ''
    const type=Heroes.book[h.id], short=n=>Number(n.toFixed(2))
    const support={repair:'修复折墙 '+short(h.repair),brace:'护盾吸收 '+short(h.absorbed),
      overdrive:'各塔累计节省装填 '+short(h.boosted)+' 秒'}
    const headline='<div id="heroTotals">'+Seals.face(h.id)+'<div><b>'+type.name+' · '+type.title+'</b>'+
      '<p>伤害 '+short(h.damage)+'　击破 '+h.kills+'　普攻 '+h.basic+'　倒下 '+h.down+' 次</p></div></div>'
    return headline+TrialTrace.hero(r).map(({skill,metrics})=>{
      const name=type.skills[skill].name, perf=h.performance[skill]
      const summary=support[skill]||'命中 '+perf.landed+' / '+h.casts[skill]+' 次　累计目标 '+perf.targets+'　伤害 '+short(perf.damage)
      const casting=!!(R.active(r) && r.s.hero.wind?.k===skill)
      const stopped=h.starts[skill]-h.casts[skill]-Number(casting)
      const status=(casting?'　起手中':'')+(stopped?'　未放出 '+stopped+' 次':'')
      const id='skill_'+skill, equipped=r.plan.parts.includes(id)
      return '<section class="tracePart heroTrace" data-hero-report="'+skill+'" style="--tint:'+type.light+'">'+
        '<header>'+Sigils.skill(skill)+'<h3>'+name+'</h3><span>'+(equipped?K.parts[id].name:'')+status+'</span></header>'+
        metrics.map(m=>metric(m,name)).join('')+'<p>'+summary+'</p></section>'
    }).join('')
  }
  function open(app,tape,back=null,focus='',position=0) {
    const r=R.replay(tape), b=R.outcome(r), rows=TrialTrace.read(r)
    const info=K.waves[tape.plan.wave].name+' · '+labels[b.status]+' · 第 '+r.frame+' 帧'
    const note=R.active(r)?'只显示暂停前已经发生的事。':'次数仅反映本潮实际发生的事。'
    if (focus) rows.sort((a,b)=>Number(b.id===focus)-Number(a.id===focus))
    const hero=heroReport(r,b.hero), parts=rows.map(row=>section(row,b)).join('')
    P.open(label(r.plan),'<div class="traceHead"><strong id="traceScope">'+info+'</strong>'+
      (back?'<button id="traceBack" class="minor">返回上页</button>':'')+'</div>'+
      '<p>'+note+'点时间回看当时画面。</p>'+(focus?parts+hero:hero+parts),'trace')
    if (back) $('traceBack').onclick=back
    $('sheetBody').scrollTop=position
    for (const button of document.querySelectorAll('[data-trace-at]')) button.onclick=()=>{
      const pos=$('sheetBody').scrollTop, at=Number(button.dataset.traceAt)
      P.close()
      TrialReel.open(app,tape,()=>{
        open(app,tape,back,focus,pos)
        const key=button.closest('[data-trace-key]').dataset.traceKey
        document.querySelector('[data-trace-key="'+key+'"] [data-point="'+button.dataset.point+'"]').focus({preventScroll:true})
      },at,'trace','e'+button.dataset.eventIndex)
    }
  }
  return {open,label}
})()
