'use strict'
const TrialHUD = (() => {
  const A=TrialArt, Field=TrialSurface, K=TrialKit, R=TrialRun, G=TrialGrowth
  const {icon} = A
  const show = (id,visible)=>{ $(id).hidden=!visible }
  const set = (id,value)=>{
    const el=$(id)
    if (el.textContent!==value) el.textContent=value
  }
  const label = (id,title)=>{
    $(id).title=title
    $(id).setAttribute('aria-label',title)
  }
  const unit = id=>Seals.titles[id]||'工事'
  function audio() {
    const quiet = Chimes.settings.mute || !Chimes.settings.master
    $('sound').innerHTML=icon(quiet?'mute':'sound')
    label('sound',quiet?'开启音效':'静音')
  }
  function init() {
    $('coreVital').querySelector('i').innerHTML=icon('health')
    $('wallVital').querySelector('i').innerHTML=icon('armor')
    $('settings').innerHTML=icon('setup')
    $('exchange').innerHTML=icon('swap')
    $('recenter').innerHTML=icon('fit')
    $('step').innerHTML=icon('frame')
    $('records').innerHTML=icon('journal')+'<span>记录</span>'
    audio()
  }
  function top(app) {
    const s=app.state(), playing=app.growth(), plan=app.plan(), j=s.growth.journey
    document.querySelectorAll('#modes [data-mode]').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.mode===s.mode))
    })
    show('coreVital',playing)
    const round=playing?Math.min(G.total(j)-1,j.rounds.length):0
    const header=playing?A.waves[round]+'　◆　共'+(G.total(j)===5?'五':'三')+'潮':s.mode==='build'?'构筑对照':'遭遇试验'
    document.querySelector('#modes [data-mode=growth]').textContent=G.total(j)===5?'五潮成长':'三潮成长'
    TrialRoster.hud(app)
    set('waveLine',header)
    set('waveName',K.waves[plan.wave].name)
    $('enemies').innerHTML=A.forecast(stage.lab)
    show('belt',plan.parts.length>0)
    $('belt').innerHTML=plan.parts.map(id=>{
      const text=K.parts[id].name+(app.live()?' · 暂停查看强化实录':'')
      return '<button data-info="'+id+'" aria-label="'+text+'" title="'+text+'。'+K.parts[id].detail+'">'+A.gem(id)+'</button>'
    }).join('')
    for (const k of ['rail','mortar']) {
      $(k).classList.remove('held')
      $(k).innerHTML=Seals.face(k)+'<span>'+unit(k)+'<small>'+String(plan[k]+1).padStart(2,'0')+' 号位</small></span>'
      label(k,unit(k)+' · '+(plan[k]+1)+' 号位')
    }
    show('exchange',!app.live())
    show('pause',app.live())
    show('clock',app.live())
    set('prep',app.live()?'重布':playing?'组局':'调参')
    commands(app)
    state(app)
  }
  function state(app) {
    const paused=app.paused(), live=app.live()
    document.body.dataset.phase=app.phase()
    document.body.dataset.mode=app.state().mode
    $('pause').innerHTML=icon(paused?'play':'pause')
    label('pause',paused?'继续':'暂停')
    show('step',live && paused)
    set('speed',app.speed()+'×')
    tick(app)
  }
  function commands(app) {
    const r=app.run(), t=Field.tower(), box=$('command')
    const live=app.live(), j=app.state().growth.journey
    for (const k of ['rail','mortar']) $(k).setAttribute('aria-pressed',String(t?.k===k))
    if (!live) {
      if (t) {
        const plan=app.plan()
        box.innerHTML='<label>移动'+unit(t.k)+' <select id="padList" aria-label="新塔位">'+
          Pile.pads.map((_,i)=>'<option value="'+i+'" '+(t.k && plan[t.k]===i?'selected ':'')+
            (K.available(plan.wave,i)?'':'disabled')+'>'+(i+1)+' 号位'+(i===plan[t.k==='rail'?'mortar':'rail']?' · 对调':'')+
            '</option>').join('')+'</select></label><button class="icon" id="clearUnit" aria-label="取消选择">'+icon('close')+'</button>'
        $('padList').onchange=e=>app.move(t.k,Number(e.target.value))
        $('clearUnit').onclick=()=>app.select('')
      } else if (app.growth()) {
        box.innerHTML=(j.picks.length?'<button id="undoPick" class="minor">'+icon('back')+'改选</button>':'')+
          '<button id="seedInfo" title="分享或输入组局码" aria-haspopup="dialog" aria-label="局号 '+j.options.seed+'，分享或输入组局码">'+icon('seed')+'<span>局号 '+j.options.seed+'</span></button>'+
          TrialPanels.hint(app)
        if ($('undoPick')) $('undoPick').onclick=app.rechoose
        $('seedInfo').onclick=()=>TrialCodePanel.open(app)
        if ($('quickGuide')) $('quickGuide').onclick=()=>TrialPanels.guide(app)
      } else box.innerHTML='<button id="bench" class="minor">'+icon('cards')+'对照</button>'
    } else if (t) {
      box.innerHTML='<button class="minor" id="toggleHold"></button><button class="minor" id="single">单发</button>'+
        '<button class="icon" id="clearUnit" aria-label="取消选择">'+icon('close')+'</button>'
      $('toggleHold').onclick=()=>{
        if (app.act({type:'hold',tower:t.k,on:!r.held[t.k]})) commands(app)
      }
      $('single').onclick=()=>app.act({type:'single',tower:t.k})
      $('clearUnit').onclick=()=>app.select('')
      set('toggleHold',(r.held[t.k]?'恢复':'停火')+' · '+unit(t.k))
    } else if (stage.lab.rune!=='none') {
      box.innerHTML='<button class="minor" id="automatic"></button>'
      $('automatic').onclick=app.automatic
      $('automatic').setAttribute('aria-pressed',String(stage.lab.magic.auto))
      $('automatic').title='切换自动施法 · A'
      set('automatic',stage.lab.magic.auto?'自动施法 · 开':'自动施法 · 关')
    } else box.innerHTML='<span>点敌人集火 · 点工事控火</span>'
    if ($('bench')) $('bench').onclick=app.compare
    tick(app)
  }
  function spell(r) {
    if (stage.lab.rune==='none') {
      return {name:stage.labFocus?'取消集火':'集火前锋',enabled:stage.enemies.length>0,kind:'focus'}
    }
    const action=TrialTiming.release(r)
    if (action?.type==='drop') return {name:'落星',enabled:true,kind:'drop'}
    if (action?.type==='shatter') return {name:'破冰 #'+action.id,enabled:true,kind:'shatter',id:action.id}
    const wait = Math.max(stage.seal.next,stage.seal.until)-stage.t
    const targets=wait>0?[]:Magic.targets(stage)
    const enabled=Magic.canCast(stage,false,targets)
    const name=wait>0?(Math.ceil(wait*10)/10).toFixed(1)+' 秒':
      !enabled?'等入阵':stage.lab.rune==='gate'?'开门':
      ({star:'升空 ',bond:'连线 ',frost:'冰封 '})[stage.lab.rune]+targets.length+' 只'
    return {name,enabled,kind:'cast'}
  }
  function tick(app) {
    TrialRoster.tick()
    const r=app.run(), live=app.live(), wall=Bridge.on(stage,'wall')
    if (app.growth()) {
      const j=app.journey()
      if (j.options.trial) set('waveLine',TrialNextPanel.status(j,r))
      set('coreHP',stage.hp+' / '+G.capacity)
      $('coreFill').style.width=100*stage.hp/G.capacity+'%'
      $('coreVital').classList.toggle('critical',stage.hp<=6)
    }
    set('wallHP',Math.ceil(wall.hp)+' / '+wall.max)
    $('wallFill').style.width=100*wall.hp/wall.max+'%'
    $('wallVital').classList.toggle('critical',wall.hp<wall.max*.28)
    const action = live ? spell(r) : {name:'迎战',enabled:true,kind:'start'}
    const btn=$('launch')
    if (btn.dataset.title!==action.name) {
      btn.dataset.title=action.name
      btn.innerHTML='<span>'+action.name+'</span>'+icon(action.kind==='start'?'play':action.kind==='focus'?'target':'magic')
    }
    btn.disabled=!action.enabled
    TrialWatch.tick(app)
    const e=live && Field.enemy()
    show('release',!!e)
    if (e) {
      const text=foe[e.k].name+' #'+e.id+' · '+Math.ceil(e.hp)+' / '+e.max
      set('targetHP',text)
      $('release').setAttribute('aria-label','取消集火 · '+text)
    }
    if (!live) return
    set('clockTime',(app.paused()?'已暂停　':'')+(r.frame/60).toFixed(1)+' 秒')
    set('clockCounts','余敌 '+(stage.queue.length+stage.enemies.length)+'　漏伤 '+stage.stats.leaks)
    if ($('single')) {
      const key=Field.target.tower, ready=R.ready(r,key), cd=Field.tower()?.cd||0
      $('single').disabled=!ready
      set('single',ready?'单发':!r.held[key]?'先停火':cd>0?(Math.ceil(cd*10)/10).toFixed(1)+' 秒':'等入射程')
    }
    for (const id of ['rail','mortar']) $(id).classList.toggle('held',r.held[id])
  }
  return {init,top,state,commands,tick,spell,audio}
})()
