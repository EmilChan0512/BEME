'use strict'
const TrialReel = (() => {
  const K=TrialKit, R=TrialRun, Field=TrialSurface, A=TrialArt
  const origin={manual:'手动',shard:'碎冰',rail:'双弩',mortar:'抛石',collision:'碰撞',
    impact:'落地',sticky:'寄雷',wall:'接触折墙',wallAir:'空中撞墙',land:'着地',other:'未明'}
  const lost={killed:'被击破',escaped:'逃脱',expired:'超时',gone:'离场'}
  const unit={rail:'双弩',mortar:'抛石台'}
  function describe(e) {
    const id=e.id?' #'+e.id:''
    switch (e.type) {
      case 'cast': return (e.manual?'手动':'自动')+K.parts[e.rune].name+' · '+e.targets.length+' 只'
      case 'drop': return (e.manual?'提前':'定时')+'落星 · '+e.count+' 只'
      case 'thaw': return '自然解冻 · '+e.targets.length+' 只'
      case 'pin': return '锚箭钉住'+id
      case 'protect': return '锚箭护冰'+id
      case 'crack': return (origin[e.source]||'未明')+'破冰'+id
      case 'tether': return '牵索收拢 #'+e.targets.join(' 与 #')
      case 'plant': return '挂上寄雷'+id
      case 'trigger': return origin[e.source]+'引爆'+id
      case 'spring': return '反弹'+id+' · 横向速度 '+e.velocity.toFixed(1)
      case 'ram': return '冲撞'+id+' · 剩余墙 '+Math.ceil(e.wall)
      case 'blast': return '寄雷爆炸 · 命中 '+e.hits+' 只'
      case 'lostBomb': return '寄雷失效'+id+' · '+lost[e.reason]
      case 'breach': return '折墙倒塌'
      case 'leak': return foe[e.kind].name+id+' 越线 · 漏伤 '+e.amount
      case 'heavy': return '重甲越过中线'+id
      case 'forge': return '铸补 +'+e.amount.toFixed(1)+' · 花费 '+e.spent
      case 'magnet': return '磁吸'+id+' · 花费 '+e.spent
      default: return '战场事件'
    }
  }
  function command(c) {
    switch (c.type) {
      case 'tune': return K.controls[c.key][0]+' → '+c.value
      case 'hold': return unit[c.tower]+(c.on?'停火':'恢复')
      case 'single': return unit[c.tower]+'单发'
      case 'focus': return c.id?'集火 #'+c.id:'取消集火'
      case 'auto': return c.on?'启用自动施法':'关闭自动施法'
      case 'cast': return '主动施法'
      case 'drop': return '提前落星'
      case 'shatter': return '手动破冰 #'+c.id
    }
  }
  let current=null
  const active=()=>current!==null
  function controls() {
    const button=$('playReel')
    button.innerHTML=A.icon(current.playing?'pause':'play')
    button.setAttribute('aria-label',current.playing?'暂停':'播放')
    $('rateReel').textContent=current.rate+'×'
  }
  function pause() {
    if (!current) return
    current.playing=false
    current.last=0
    current.fraction=0
    controls()
  }
  function fit() {
    Field.fit(true)
    Field.draw(0)
  }
  function seek(frame) {
    const v=current, r=v.reader.seek(frame)
    v.at=frame
    if (stage!==r.s) Field.set(r.s)
    const b=R.outcome(r)
    $('seek').value=frame
    $('atFrame').textContent=frame+' / '+v.reader.frames+' 帧'
    $('reelStats').textContent='墙 '+Math.ceil(b.wall)+'　漏伤 '+b.leaks+'　逃脱 '+b.escaped+
      (b.coreLeft===null?'':'　星核 '+b.coreLeft)
    $('frameBack').disabled=!frame
    $('frameNext').disabled=frame===v.reader.frames
    const latest=v.entries.findLast(e=>e.frame<=frame)
    const text=latest && latest.frame+60>=frame ?
      v.entries.filter(e=>e.frame===latest.frame).map(e=>e.text).join('　·　'):''
    $('reelEvent').textContent=(frame/60).toFixed(2)+' 秒'+(text?'　'+text:'')
    $('reelEvent').title=text
    const selected=v.entries.findIndex(e=>e.frame===frame)
    $('eventJump').selectedIndex=selected+1
    Field.draw(0)
  }
  function jump(frame) {
    pause()
    seek(frame)
  }
  function toggle() {
    if (current.playing) { pause();return }
    if (current.at===current.reader.frames) seek(0)
    current.playing=true
    controls()
  }
  function exit() {
    const {app,back}=current
    current=null
    delete document.body.dataset.replaying
    $('reel').hidden=true
    $('game').hidden=false
    $('rangeDesk').inert=false
    app.prepare()
    back()
  }
  function open(app,tape,back,at=0,source='record') {
    const reader=R.reader(tape), p=tape.plan
    const entries=[
      ...reader.events.map(e=>({frame:e.frame,text:describe(e)})),
      ...reader.inputs.map(e=>({frame:e.at,text:'操作 · '+command(e.command)})),
    ].sort((a,b)=>a.frame-b.frame)
    current={app,back,reader,entries,at:0,rate:1,last:0,fraction:0,playing:false}
    Chimes.hush()
    TrialDeal.close()
    $('game').hidden=true
    $('rangeDesk').inert=true
    $('reel').hidden=false
    document.body.dataset.replaying='yes'
    $('reelTitle').textContent=K.waves[p.wave].name+(source==='machine'?' · 测算回放':' · 回放')
    $('exitReel').textContent=['machine','pair'].includes(source)?'返回对照':source==='observe'?'返回观察':'返回记录'
    $('seek').max=reader.frames
    $('frameBack').innerHTML=A.icon('previous')
    $('frameNext').innerHTML=A.icon('frame')
    $('playReel').disabled=!reader.frames
    $('eventJump').replaceChildren(new Option('按事件跳转',''))
    for (const e of entries) $('eventJump').add(new Option('第 '+e.frame+' 帧 · '+e.text,String(e.frame)))
    $('eventJump').onchange=e=>{ if (e.target.value!=='') jump(Number(e.target.value)) }
    $('seek').oninput=e=>jump(e.target.valueAsNumber)
    $('playReel').onclick=toggle
    $('exitReel').onclick=exit
    $('frameBack').onclick=()=>jump(current.at-1)
    $('frameNext').onclick=()=>jump(current.at+1)
    $('toEnd').onclick=()=>jump(reader.frames)
    $('rateReel').onclick=()=>{
      current.rate=current.rate===4?.25:current.rate*2
      controls()
    }
    for (const [key,type] of Object.entries({firstCrack:'crack',firstTrigger:'trigger',wallDown:'breach',firstLeak:'leak'})) {
      const first=reader.events.find(e=>e.type===type)
      $(key).hidden=!first
      $(key).onclick=()=>{ if (first) jump(first.frame) }
    }
    Field.set(reader.seek(0).s)
    fit()
    jump(at)
    $('exitReel').focus({preventScroll:true})
  }
  function frame(ms) {
    const v=current
    if (!v.playing || document.hidden) return
    if (v.last) v.fraction+=clamp((ms-v.last)/1000,0,.25)*60*v.rate
    v.last=ms
    const beats=Math.floor(v.fraction)
    if (beats) {
      v.fraction-=beats
      seek(Math.min(v.reader.frames,v.at+beats))
      if (v.at>=v.reader.frames) pause()
    }
  }
  document.addEventListener('keydown',e=>{
    if (!current || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('input,select')) return
    if (e.key==='Escape') { e.preventDefault();exit() }
    else if (e.key==='ArrowLeft') { e.preventDefault();jump(Math.max(0,current.at-(e.shiftKey?60:1))) }
    else if (e.key==='ArrowRight') { e.preventDefault();jump(Math.min(current.reader.frames,current.at+(e.shiftKey?60:1))) }
  })
  return {active,open,fit,frame,pause,describe,command}
})()
