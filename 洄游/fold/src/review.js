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
  if(game.arena&&m.outerKills&&!r.final)body+=sub('外圈击破 '+m.outerKills+' 个。'+(m.intercept?'截击奖励已计入战利品。':loss?'失守时不结算截击奖励。':'满 6 个可获得截击奖励。'))
  if(m.risk&&!loss)body+=sub(m.bounty?'引敌成功，额外获得 '+m.bounty+' 个零件。':'守住了引敌波次。浮核受损，未获额外零件。')
  if(canReview()){
    body+='<div class="actions">'+btn('watch',icon('go')+'回放本波','solid','start')+
      (m.impacts.length?btn('watch','看首次漏敌','line','leak'):'')+'</div>'
  }
  if(m.impacts.length){
    const at=m.impacts[0]
    body+=heading((loss?'防线失守':'敌人突破')+'　·　'+m.impacts.length+' 次')+
      sub('首次在 '+asClock(at.frame*dt)+'，来自'+laneName[at.lane]+'的'+foe[at.k].name+(at.ranged?'投矛命中浮核。':'撞击浮核。'))+
      '<div class="events breaches">'+m.impacts.map(a=>'<div class="row"><time>'+asClock(a.frame*dt)+'</time><strong>'+
        laneName[a.lane]+'</strong><span>'+foe[a.k].name+(a.ranged?' · 远射':'')+'</span><b>−'+a.damage+'</b></div>').join('')+'</div>'
  }
  body+=heading('各塔表现')+'<div class="contributions">'
  for(const t of rows){
    const tier=t.path?types[t.k].branches[t.path-1][0]:levelName[t.l-1]
    let stat='击破 '+t.kills
    if(t.k==='wall')stat='拦截 '+t.blocks+(t.volleys?' · 齐射击破 '+t.rodKills:'')
    if(t.k==='well')stat='井中 '+t.yield+' 零件'+(t.bursts?' · 震爆 '+t.bursts+' 次':'')
    body+='<div class="entry">'+icon(t.k)+'<div class="stretch"><h4>'+types[t.k].name+' '+tier+'</h4>'+
      '<small>'+(game.arena?laneName[quadrant(t.x,t.y)]:sideName(t.x))+'　·　'+stat+'</small></div>'+
      '<div class="amount"><strong>'+t.damage+'</strong> 伤害<i><em style="width:'+t.damage*100/peak+'%"></em></i></div></div>'
  }
  const support=m.killed-rows.reduce((n,t)=>n+t.kills,0)
  body+='</div>'+sub('接锯 '+m.catches+' 枚，收养 '+(m.tamed||0)+' 名花瓣兵。'+(support>0?'角色与浮核等额外击破 '+support+' 个。':''))
  if(m.parts){
    const basic=moneyFor(game.mode,m.index,game.arena)
    const interest=Math.max(0,m.parts-basic-m.well-m.bounty-(m.intercept||0))
    body+=heading('获得 '+m.parts+' 零件')+
      sub('守住本波 +'+basic+(m.intercept?'　外圈截击 +'+m.intercept:'')+(m.well?'　回收井 +'+m.well:'')+(m.bounty?'　引敌 +'+m.bounty:'')+(interest?'　复利 +'+interest:''))
  }
  if(canReview())body+=sub('回放中可以从任一刻试守。只保留最近一波录像，刷新或返回标题后仍可读战报。')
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
  toast('')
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

// Practice starts from the seventh morning of a legal seed-2 formation.
// Keep 11 parts unspent for a specialization or two more buildings.
function fortLesson(){
  const s=newRun({mode:'rush',seed:2})
  s.index=6;s.money=11;s.sites=1
  s.owned=['quiver','repair','frost','bloom','shell','bank']
  s.towers=[
    makeTower('saw',-2.55,4.25,2),makeTower('wall',0,10.3,2),makeTower('pod',2.7,2.1,2),
    makeTower('rail',-5.9,0,3,1),makeTower('rail',0,-5.9,3,1),
    makeTower('rail',5.9,0,2),makeTower('rail',0,5.9,2),
    makeTower('mortar',-2.4,-2.2,2),makeTower('pod',2.6,-2.1,2),makeTower('rail',0,2.6,2),
    makeTower('wall',0,-10.3,2),makeTower('wall',10.3,0,2),makeTower('wall',-10.3,0,2),
    makeTower('bell',-2.45,8.46,2),makeTower('saw',2.51,-8.3,2)
  ]
  prepare(s)
  return s
}
function trioLesson(){
  const s=newRun({mode:'rush',seed:4})
  s.index=4;s.money=5;s.hp=12
  s.owned=['frost','bloom','quiver','repair']
  s.intel=[5]
  s.towers=[
    makeTower('wall',0,9.45),makeTower('wall',9.45,0),
    makeTower('rail',0,4.55,2),makeTower('rail',4.55,0,2),
    makeTower('saw',-2.6,3.6),makeTower('pod',2.7,2.1),
    makeTower('rail',-4.3,0,2),makeTower('pod',-2.7,-2.3),
    makeTower('rail',0,-4.55,2),makeTower('mortar',2.43,-2.18,2),
    makeTower('wall',0,-9.45),makeTower('wall',-9.45,0)
  ]
  prepare(s)
  return s
}
const lessons={
  trio:{title:'异种试守',plan:trioLesson,at:0,skill:'正面折跃，右翼棱盾带着缀星。五个零件够造一座震钟，先守哪边？',short:'一座震钟守哪边？'},
  fort:{title:'四面合围',plan:fortLesson,at:0,skill:'接管第七日的 15 座建筑，试试三级专精，再守住四面来敌。',short:'点二级塔选专精'},

  blade:{title:'最后六秒',seed:7,sell:2,at:22,skill:'点地面接管弥，让飞锯回程穿过敌群。',short:'点地面改变飞锯回程'},
  wall:{title:'九杆齐发',seed:4,sell:0,at:3,skill:'等滚筒贴住折墙，点墙齐射。别等到墙杆全被撞碎。',short:'滚筒靠近时点墙齐射'}
}
function beginLesson(key){
  if(ui.screen!=='title'||ui.modal!=='manual'||!Object.hasOwn(lessons,key))return
  const l=lessons[key]
  const original=l.plan?l.plan():newRun({mode:'rush',seed:l.seed,arena:false})
  if(!l.plan)sell(original,l.sell)
  begin(original)
  const tape=openTape(original)
  original.silent=true
  while(original.phase==='fight')captureStep(original,tape)
  ui.practice={campaign:game,lesson:l,original,tape,at:Math.round(l.at/dt),rate:ui.rate,position:{...view}}
  ui.screen='field'
  $('intro').hidden=true
  fit()
  ui.practice.position={...view}
  repeatPractice()
}
// A fork receives its own simulation. The campaign, tape, local save and viewer stay untouched.
function beginPractice(){
  const v=ui.view
  if(!v||ui.practice||ui.screen!=='review')return
  v.paused=true
  const at=v.s.phase==='fight'&&!v.s.wait?v.frame:Math.max(0,v.frame-300)
  ui.practice={original:game,viewer:v,at,tape:ui.tape,position:{...view},rate:ui.rate}
  ui.view=null
  ui.tape=null
  ui.screen='field'
  $('field').hidden=false
  $('viewer').hidden=true
  repeatPractice()
}
function repeatPractice(){
  const p=ui.practice
  if(!p)return
  if(p.lesson?.plan){
    ui.rate=0
    toast('')
    enterField(deserialize(p.tape.start))
    return
  }
  const v=openReplay(p.tape)
  game=seekReplay(v,p.at)
  $('field').hidden=false
  canvas.style.cursor='grab'
  heldKeys.clear()
  clearGestures()
  clearSheet()
  toast('')
  Object.assign(view,p.position)
  camera()
  animTime=game.t
  ui.rate=0
  ui.paused=true
  resetClock()
  hud()
  toast(p.lesson?p.lesson.title+'　·　点继续开始':'试守从 '+asClock(p.at*dt)+' 开始，点继续接管',2000)
}
function practiceMenu(){
  const l=ui.practice.lesson
  modal('practiceMenu',l?l.title:'试守中',sub(l?l.skill+'试守不影响存档。':'离开后回到原录像。这里的操作和结果不会写入战局。')+
    '<div class="stack">'+btn('back','返回试守'+icon('arrow'),'solid')+
    btn('repeatPractice',l?.plan?'重置试守阵地':'重试 '+asClock(ui.practice.at*dt)+' 这一刻')+
    btn('endPractice',(l?'返回玩法':'返回原录像')+icon('back'))+'</div>')
}
function practiceResult(){
  const p=ui.practice,first=p.original.report,second=game.report
  const row=(key,a,b)=>'<div class="practiceScore"><span>'+key+'</span><b>'+a+'</b><b>'+b+'</b></div>'
  const loss=game.phase==='lost',wasLost=p.original.phase==='lost'
  const title=loss?'浮核失守':wasLost?'守回来了':'试守成功'
  const delta=first.lostHp-second.lostHp
  $('field').hidden=true
  toast('')
  const summary=delta?'浮核比原来'+(delta>0?'少':'多')+'受到 '+Math.abs(delta)+' 点伤害。':'浮核受到的伤害与原来相同。'
  modal('practiceEnd',title,sub(p.lesson&&loss?p.lesson.skill:summary+'试守不会改变原战局。')+
    row('本波',p.lesson?.plan?'原阵':'原局','试守')+row('结果',wasLost?'失守':'守住',loss?'失守':'守住')+
    row('损失耐久',first.lostHp,second.lostHp)+row('击破',first.killed,second.killed)+
    row('接锯',first.catches,second.catches)+(p.lesson?row('射墙',p.original.record.walls,game.record.walls):row('收养',first.tamed||0,second.tamed||0))+
    '<div class="actions">'+btn('repeatPractice','再试一次','line')+btn('endPractice',p.lesson?'返回玩法':'返回录像','solid')+'</div>',
    {lock:true,kicker:'试守　/　'+asClock(p.at*dt)+' 起'})
}
function endPractice(){
  const p=ui.practice
  if(!p)return
  clearGestures()
  heldKeys.clear()
  clearSheet()
  toast('')
  if(p.lesson){
    ui.undo=[]
    game=p.campaign
    ui.practice=null
    ui.rate=p.rate
    titleView()
    manual()
    return
  }
  game=p.original
  ui.rate=p.rate
  ui.paused=false
  ui.view=p.viewer
  ui.tape=p.tape
  ui.practice=null
  ui.screen='review'
  $('field').hidden=true
  $('viewer').hidden=false
  Object.assign(view,p.position)
  camera()
  resetClock()
  updateReview()
}
Object.assign(actions,{lesson:beginLesson,practice:beginPractice,repeatPractice,endPractice})
