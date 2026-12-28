'use strict'
const TrialDeal = (() => {
  const K=TrialKit, G=TrialGrowth, A=TrialArt
  const reward=$('reward'), result=$('result')
  let busy=false
  // A reward cannot be silently declined by Escape or a tap outside the panel.
  for (const el of [reward,result]) el.addEventListener('cancel',e=>e.preventDefault())
  function describe(open) {
    $('cardInfo').hidden=!open
    $('explain').setAttribute('aria-expanded',String(open))
    $('explain').textContent=open?'收起效果':'查看效果'
  }
  function cost(j) {
    const r=TrialChoice.redraw(j)
    if (!r) return ''
    if (r.status==='earlier') return '换牌已在第'+'一二三四'[r.step-1]+'手用掉'
    if (r.status==='spent') return '换牌已用 · 新换入 '+r.fresh+' 件'+(r.kept.length?' · 重复 '+r.kept.length+' 件':'')
    if (r.step===1) return '换牌全局一次 · 可留到第'+(G.total(j)===5?'四':'二')+'手'
    return '现在换牌 · 新候选 '+r.fresh+' 件 · 重复 '+(3-r.fresh)+' 件'
  }
  function draw(j,choose,swap) {
    busy=false
    const plan=G.plan(j), step=j.rounds.length, hand=G.hand(j), previous=j.rounds.at(-1).result
    $('waveClear').textContent=A.waves[step-1]+'守住　·　'+(previous.leaks?'星核 −'+previous.leaks:'未漏敌')
    $('nextFoes').innerHTML='<span>'+A.waves[step]+'　'+K.waves[plan.wave].name+'</span>'+A.forecast(K.config(plan))
    $('flipThreat').hidden=step!==1
    $('dealNote').hidden=true
    $('trialDeal').textContent=TrialKeepPanel.note(j) || TrialNextPanel.note(j,hand)
    $('trialDeal').hidden=!$('trialDeal').textContent
    const prior=j.rounds.at(-1).tape.plan
    $('tracePast').hidden=!prior.parts.length && !prior.hero
    $('hand').innerHTML=hand.map(A.card).join('')
    if (step===2 && j.kept) {
      const kept=$('hand').querySelector('[data-card="'+j.kept+'"]')
      kept.setAttribute('aria-label','留牌 · '+kept.getAttribute('aria-label'))
      kept.classList.add('kept')
    }
    $('cardInfo').innerHTML=hand.map(id=>'<p><b>'+K.parts[id].name+'</b>'+K.parts[id].detail+'</p>').join('')
    describe(false)
    $('explain').onclick=()=>describe($('cardInfo').hidden)
    $('replace').hidden=!G.canSwapHand(j)
    $('replace').innerHTML=A.icon('shuffle')+'换牌 · 1'
    $('redrawNote').textContent=cost(j)
    $('redrawNote').hidden=!$('redrawNote').textContent
    $('replace').setAttribute('aria-describedby','redrawNote')
    $('replace').onclick=()=>{ if (!busy) swap() }
    $('hand').onclick=e=>{
      const button=e.target.closest('button[data-card]')
      if (busy || !button || !hand.includes(button.dataset.card)) return
      TrialKeepPanel.offer(j,button.dataset.card,kept=>{
        if (busy || !button.isConnected || !reward.open) return
        busy=true
        button.classList.add('taken')
        Chimes.interact('pick')
        choose(button.dataset.card,kept)
      })
    }
    if (!reward.open) reward.showModal()
    $('hand').querySelector('button').focus({preventScroll:true})
  }
  function summary(j,run) {
    const last=j?j.rounds.at(-1).result:TrialRun.outcome(run)
    const done=last.status==='finished', timeout=last.status==='timeout'
    const title=timeout?'达到时限':!done?'星核失守':j?TrialSupply.lengthName(j.options)+'守成':'测算结束'
    const line=(name,value)=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>'
    $('outcomeStage').textContent=j ? '局号 '+j.options.seed+'　·　'+A.waves[j.rounds.length-1] : K.waves[run.plan.wave].name
    $('outcomeTitle').textContent=title
    $('outcomeArt').innerHTML=(j?j.picks:run.plan.parts).map(id=>A.gem(id)).join('')
    const all=j?j.rounds.map(v=>v.result):[last]
    const sum=k=>all.reduce((n,r)=>n+r[k],0)
    $('score').innerHTML='<dl>'+
      (j?line('星核耐久',G.core(j)+' / '+G.capacity):line('剩余墙',Math.ceil(last.wall)+' / '+last.wallMax))+
      line('漏伤',sum('leaks'))+line('逃脱',sum('escaped'))+line('击破',sum('kills'))+
      line('用时',sum('seconds').toFixed(1)+' 秒')+'</dl>'+
      (timeout?'<p>场上 '+last.alive+'　待出 '+last.queued+'　不计入胜负</p>':'')+
      (j?'<ol>'+j.rounds.map(({result:r,tape:t},i)=>'<li><span>'+A.waves[i]+' · '+K.waves[t.plan.wave].name+
        '</span><b>漏伤 '+r.leaks+'</b></li>').join('')+'</ol>':'')
    $('retry').textContent=j?'重布本潮':'返回布防'
    $('fromFinish').hidden=!j?.picks.length
    $('nextFinish').hidden=!j
    const lastPlan=(j?j.rounds.at(-1).tape:run).plan
    $('traceFinish').hidden=!lastPlan.parts.length && !lastPlan.hero
    $('traceFinish').textContent=TrialTracePanel.label(lastPlan)
    $('nextResult').hidden=!j?.options.trial
    $('nextResult').textContent=j?TrialNextPanel.note(j):''
    $('restart').textContent=j?'同种子再来':'再次试打'
    if (!result.open) result.showModal()
  }
  function close() {
    if (reward.open) reward.close()
    if (result.open) result.close()
  }
  return {draw,summary,close}
})()
