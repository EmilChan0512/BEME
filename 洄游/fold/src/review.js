'use strict'

function canReview(){
  return !!ui.tape&&game.phase!=='fight'&&game.report?.frames===ui.tape.frames&&ui.tape.frames>1
}
function reportLink(label='本波战报'){
  return game.report?.rows?btn('report',label+'　›','reportLink'):''
}
function showReport(parent=''){
  const m=game.report
  if(!m?.rows)return
  const r=runInfo(game.mode,m.index)
  const loss=game.phase==='lost'
  const rows=m.rows.slice().sort((a,b)=>b.damage-a.damage||b.blocks-a.blocks)
  const peak=Math.max(1,...rows.map(t=>t.damage))
  const barrier=rows.reduce((a,t)=>a+t.blocks,0)
  let body='<div class="results"><span>击破<strong>'+m.killed+'</strong></span><span>拦截<strong>'+barrier+'</strong></span>'+
    '<span>损失耐久<strong>'+m.lostHp+'</strong></span><span>战斗时间<strong>'+asClock(m.frames*dt)+'</strong></span></div>'
  if(m.absorbed||m.healed){
    const parts=[]
    if(m.absorbed)parts.push('钝甲抵挡 '+m.absorbed+' 点伤害')
    if(m.healed)parts.push('回收井补回 '+m.healed+' 点耐久')
    body+=sub(parts.join('，')+'。')
  }
  if(m.risk&&!loss)body+=sub(m.bounty?'引敌成功，额外获得 '+m.bounty+' 个零件。':'守住了引敌波次。浮核受损，未获额外零件。')
  if(canReview()){
    body+='<div class="actions">'+btn('watch',icon('go')+'回放本波','solid','start')+
      (m.impacts.length?btn('watch','看首次漏敌','line','leak'):'')+'</div>'
  }
  if(m.impacts.length){
    const at=m.impacts[0]
    body+=heading((loss?'防线失守':'敌人突破')+'　·　'+m.impacts.length+' 次')+
      sub('首次在 '+asClock(at.frame*dt)+'，来自'+laneName[at.lane]+'的'+foe[at.k].name+'撞击浮核。')+
      '<div class="events breaches">'+m.impacts.map(a=>'<div class="row"><time>'+asClock(a.frame*dt)+'</time><strong>'+
        laneName[a.lane]+'</strong><span>'+foe[a.k].name+'</span><b>−'+a.damage+'</b></div>').join('')+'</div>'
  }
  body+=heading('各塔表现')+'<div class="contributions">'
  for(const t of rows){
    const tier=t.path?types[t.k].branches[t.path-1][0]:levelName[t.l-1]
    let stat='击破 '+t.kills
    if(t.k==='wall')stat='拦截 '+t.blocks+(t.volleys?' · 齐射击破 '+t.rodKills:'')
    if(t.k==='well')stat='井中 '+t.yield+' 零件'+(t.bursts?' · 震爆 '+t.bursts+' 次':'')
    body+='<div class="entry">'+icon(t.k)+'<div class="stretch"><h4>'+types[t.k].name+' '+tier+'</h4>'+
      '<small>'+sideName(t.x)+'　·　'+stat+'</small></div>'+
      '<div class="amount"><strong>'+t.damage+'</strong> 伤害<i><em style="width:'+t.damage*100/peak+'%"></em></i></div></div>'
  }
  const support=m.killed-rows.reduce((n,t)=>n+t.kills,0)
  body+='</div>'+sub('接锯 '+m.catches+' 枚，收养 '+(m.tamed||0)+' 名花瓣兵。'+(support>0?'角色与浮核等额外击破 '+support+' 个。':''))
  if(m.parts){
    const basic=moneyFor(game.mode,m.index)
    const interest=Math.max(0,m.parts-basic-m.well-m.bounty)
    body+=heading('获得 '+m.parts+' 零件')+
      sub('守住本波 +'+basic+(m.well?'　回收井 +'+m.well:'')+(m.bounty?'　引敌 +'+m.bounty:'')+(interest?'　复利 +'+interest:''))
  }
  if(canReview())body+=sub('仅保留最近一波回放。刷新或返回标题后仍可查看战报。')
  modal('report',loss?'失守战报':r.name+' · 战报',body+btn('back','返回','solid fill bottom'),
    {parent,kicker:cnDay(r.day)+(r.short?'　/　速战':'　第 '+r.beat+' 波')})
}
function updateReview(){
  const v=ui.view
  if(!v)return
  $('seek').value=v.frame
  $('moment').textContent=asClock(v.frame*dt)+' / '+asClock(v.tape.frames*dt)
  $('reviewPlay').innerHTML=icon(v.paused?'go':'pause')
  $('reviewPlay').setAttribute('aria-label',v.paused?'播放':'暂停')
  $('reviewSpeed').textContent=rates[v.speed]+'×'
  const leak=v.s.impacts.at(-1)
  const past=leak&&v.frame-leak.frame<=100
  $('reviewHp').textContent='浮核 '+v.s.hp+(past?'　'+laneName[leak.lane]+' · '+foe[leak.k].name+' −'+leak.damage:'')
}
function beginReview(where){
  if(!canReview())return
  const parent=ui.parent
  clearSheet()
  clearGestures()
  $('field').hidden=true
  $('viewer').hidden=false
  ui.screen='review'
  const v=ui.view=Object.assign(openReplay(ui.tape),{
    parent,speed:0,paused:false,back:{...view},lastUpdate:-100,limit:ui.tape.frames-(game.phase==='lost'?0:1)
  })
  $('seek').max=v.limit
  $('viewerTitle').textContent=cnDay(v.s.info.day)+'　·　回放'
  if(where==='leak'&&game.report.impacts.length)seekReplay(v,Math.max(0,game.report.impacts[0].frame-155))
  fit()
  resetClock()
  updateReview()
}
function stopReview(){
  if(ui.screen!=='review')return
  const v=ui.view
  ui.view=null
  clearGestures()
  ui.screen='field'
  Object.assign(view,v.back)
  camera()
  $('field').hidden=false
  $('viewer').hidden=true
  resetClock()
  hud()
  showReport(v.parent)
}
function reviewFrame(ms,sec){
  const v=ui.view
  if(!v.paused&&!document.hidden){
    clockDebt+=sec*rates[v.speed]
    const n=Math.floor(clockDebt/dt)
    if(n){
      clockDebt-=n*dt
      seekReplay(v,Math.min(v.frame+n,v.limit))
      if(v.frame===v.limit){v.paused=true;updateReview()}
    }
  }
  if(ms-v.lastUpdate>92){
    v.lastUpdate=ms
    if(!v.paused)updateReview()
  }
  soundtrack(v.s)
  if(!document.hidden&&ms-lastDraw>=(v.paused?65:settings().low?32:13)){
    lastDraw=ms
    drawWorld(v.s,v.s.t,{decor:settings().decor,warnings:settings().warnings,calm:settings().calm,tips:false})
  }
}
function scrub(frame){
  const v=ui.view
  if(!v)return
  v.paused=true
  seekReplay(v,clamp(frame,0,v.limit))
  resetClock()
  updateReview()
}
$('seek').oninput=e=>scrub(+e.currentTarget.value)
Object.assign(actions,{
  report(){showReport(ui.modal)},
  watch:beginReview,
  endReview:stopReview,
  reviewPlay(){
    const v=ui.view
    if(!v)return
    if(v.frame>=v.limit)seekReplay(v,0)
    v.paused=!v.paused
    resetClock()
    updateReview()
  },
  reviewSpeed(){
    if(!ui.view)return
    ui.view.speed=(ui.view.speed+1)%rates.length
    updateReview()
  }
})
