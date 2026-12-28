'use strict'
const TrialsApp = (() => {
  const K=TrialKit, R=TrialRun, G=TrialGrowth, Store=TrialStorage
  const Field=TrialSurface, Hud=TrialHUD, Deal=TrialDeal
  const state=Store.read('session',TrialSession.restore,TrialSession.fresh)
  const growth=()=>state.mode==='growth'
  const branch=()=>growth()?state.growth:state.range
  const journey=()=>state.growth.journey
  const run=()=>branch().run
  const live=()=>!!run() && R.active(run())
  const onField=()=>!TrialReel.active() && !document.querySelector('dialog:modal')
  const plan=()=>growth()?G.plan(journey()):state.range.plan
  const speeds=[1,2,4,.5]
  let speed=1, paused=false, previous=0, debt=0, idle=0, savedAt=0, toastTimer
  function phase() {
    if (live()) return paused?'paused':'fight'
    if (growth()) return G.phase(journey())
    return run()?R.outcome(run()).status:'deploy'
  }
  function notice(message) {
    clearTimeout(toastTimer)
    $('notice').textContent=message
    toastTimer=setTimeout(()=>{ $('notice').textContent='' },2300)
  }
  function save() {
    Store.write('session',TrialSession.file(state))
    savedAt=run()?.frame??0
  }
  function pause(want=!paused) {
    if (!live()) return
    paused=want
    previous=debt=0
    if (paused) { Chimes.hush(); save() }
    Hud.state(app)
    lastDraw=-1e3
  }
  function draw() {
    Field.draw(idle)
    lastDraw=performance.now()
  }
  function fit() {
    cancelDrag()
    resize()
    if (TrialReel.active()) { TrialReel.fit();return }
    TrialRange.layout(app)
    Field.fit(true)
    draw()
  }
  function deal() {
    Deal.draw(journey(),(id,kept)=>{
      state.growth.journey=G.pick(journey(),id,kept)
      save()
      prepare()
    },()=>{
      const next=G.swapHand(journey())
      TrialJournal.checkpoint(app)
      state.growth.journey=next
      save()
      Chimes.interact('flip')
      deal()
    })
    TrialJournal.revealNote()
  }
  function resumeChoice(j,sameHand=false) {
    if (!growth() || live() || !['pick','deploy'].includes(G.phase(j))) return
    if (!sameHand) TrialJournal.checkpoint(app)
    state.growth.journey=j
    save()
    prepare()
    Chimes.interact('flip')
  }
  function prepare() {
    cancelDrag()
    Deal.close()
    previous=debt=0
    paused=live()
    const j=journey()
    if (run()) Field.set(run().s)
    else if (growth() && G.phase(j)!=='deploy') Field.set(R.replay(j.rounds.at(-1).tape).s)
    else {
      const s=Lab.create(K.config(plan()))
      if (growth()) s.hp=G.core(j)
      Field.set(s)
    }
    Hud.top(app)
    TrialRange.sync(app)
    Field.fit()
    draw()
    if (phase()==='pick') deal()
    else if (!live() && phase()!=='deploy') Deal.summary(growth()?j:null,run())
  }
  function start() {
    if (phase()!=='deploy') return
    cancelDrag()
    wakeAudio()
    branch().run=growth()?G.begin(journey()):R.create(plan())
    TrialWatch.launch(app)
    paused=false
    previous=debt=0
    Field.set(run().s)
    save()
    Hud.top(app)
    TrialRange.sync(app)
    Field.fit()
    Chimes.interact('start')
    draw()
  }
  function finish() {
    const r=run()
    if (!r || R.active(r)) return
    const end=R.outcome(r)
    if (growth()) {
      state.growth.journey=G.settle(journey(),r)
      state.growth.run=null
    }
    TrialJournal.capture(app,true)
    save()
    paused=false
    debt=previous=0
    Field.select()
    Hud.top(app)
    TrialRange.sync(app)
    draw()
    if (phase()==='pick') {
      Chimes.interact('flip')
      deal()
    } else {
      if (end.status==='lost') Chimes.interact('fall')
      Deal.summary(growth()?journey():null,r)
    }
  }
  function act(command) {
    if (!live() || !R.play(run(),command)) return false
    if (TrialWatch.check(run())) pause(true)
    save()
    if (command.type==='shatter') Chimes.interact('thaw')
    else if (command.type==='single') Chimes.interact(command.tower==='rail'?'bow':'mortar')
    else if (command.type!=='tune') Chimes.interact('tap')
    Hud.tick(app)
    lastDraw=-1e3
    return true
  }
  function select(id) {
    Field.select(id)
    Hud.commands(app)
    if (id) Chimes.interact('focus')
  }
  function target(id) {
    if (!live()) return
    if (id===stage.labFocus) id=0
    if (act({type:'focus',id})) {
      if (id) Chimes.interact('focus')
    }
  }
  function cycle(back=false) {
    if (!live()) return
    const command=TrialTiming.focus(run(),back)
    if (command) target(command.id)
  }
  function automatic() {
    if (!live() || stage.lab.rune==='none') return
    if (act({type:'auto',on:!stage.lab.magic.auto})) {
      Hud.commands(app)
      if (Field.tower()) notice(stage.lab.magic.auto?'自动施法已开':'已改为手动施法')
    }
  }
  function perform() {
    if (!live()) { start(); return }
    const action=Hud.spell(run())
    if (!action.enabled) return
    if (action.kind==='focus') {
      const lead=stage.enemies.reduce((a,e)=>!a || e.left<a.left?e:a,null)
      target(stage.labFocus?0:lead?.id)
    } else if (action.kind==='shatter') act({type:'shatter',id:action.id})
    else act({type:action.kind})
  }
  function move(tower,index) {
    if (phase()!=='deploy') return
    if (growth()) state.growth.journey=G.move(journey(),tower,index)
    else state.range.plan=K.move(plan(),tower,index)
    save()
    Chimes.interact('place')
    prepare()
  }
  function rally(x,y) {
    TrialRoster.aim(false)
    if (!stage.hero.role) return
    if (live()) act({type:'rally',x,y})
    else if (phase()==='deploy') {
      if (growth()) state.growth.journey=G.rally(journey(),x,y)
      else state.range.plan=K.rally(plan(),x,y)
      refresh()
    }
    Chimes.interact('place')
    lastDraw=-1e3
  }
  function retry() {
    TrialJournal.checkpoint(app)
    if (!live() && growth() && journey().rounds.length) state.growth.journey=G.retry(journey())
    branch().run=null
    Chimes.hush()
    save()
    prepare()
  }
  function restart(options) {
    const next=G.create(options)
    TrialJournal.checkpoint(app,{mode:'growth',skipFresh:true})
    state.growth={journey:next,run:null}
    state.mode='growth'
    updateHash()
    Chimes.hush()
    save()
    prepare()
  }
  function rechoose() {
    if (!growth() || phase()!=='deploy' || !journey().picks.length) return
    TrialJournal.checkpoint(app)
    state.growth.journey=G.rechoose(journey())
    save()
    prepare()
  }
  function updateHash() {
    if (location.hash!=='#'+state.mode) try { history.replaceState(null,'','#'+state.mode) } catch {}
  }
  function mode(id) {
    if (TrialReel.active() || !TrialSession.modes.includes(id)) return
    if (live()) pause(true)
    state.mode=id
    updateHash()
    save()
    prepare()
    if (!growth() && !live() && TrialRange.compact()) TrialRange.open(app)
  }
  function settings() {
    if (live()) pause(true)
    TrialPanels.setup(app)
  }
  function compare() { TrialPanels.compare(app) }
  function restore(next) {
    Chimes.hush()
    Object.assign(state,next)
    updateHash()
    refresh()
  }
  function refresh() {
    save()
    prepare()
  }
  function retune(p) {
    if (growth() || live() || !K.valid(p)) return
    state.range.plan=p
    Field.set(Lab.create(K.config(p)))
    Hud.top(app)
    save()
    lastDraw=-1e3
  }
  function oneFrame() {
    if (!live() || !paused) return
    R.step(run())
    TrialWatch.check(run())
    if (!live()) { finish(); return }
    save()
    Hud.tick(app)
    draw()
  }
  function frame(ms) {
    if (TrialReel.active()) {
      previous=0
      TrialReel.frame(ms)
      requestAnimationFrame(frame)
      return
    }
    const elapsed=previous?clamp((ms-previous)/1000,0,.25):0
    previous=ms
    if (document.hidden) { previous=0; requestAnimationFrame(frame); return }
    const advancing=live() && !paused && onField()
    if (advancing) {
      Chimes.frame(stage,true,speed)
      debt+=elapsed*speed
      const r=run()
      while (debt>=dt && R.active(r)) {
        R.step(r)
        Chimes.tick(stage)
        debt-=dt
        if (TrialWatch.check(r)) { pause(true);break }
      }
      if (!R.active(r)) finish()
      else {
        if (r.frame-savedAt>=60) save()
        Hud.tick(app)
      }
    } else if (stage.phase==='plan') idle+=elapsed
    if (ms-lastDraw >= (advancing?13:stage.phase==='plan'?65:1000)) {
      Field.draw(idle)
      lastDraw=ms
    }
    requestAnimationFrame(frame)
  }
  const app={state:()=>state,run,plan,journey,growth,live,phase,onField,refresh,restore,prepare,pause,cycle,automatic,
    speed:()=>speed,paused:()=>paused,start,select,target,act,move,rally,retry,restart,rechoose,mode,settings,compare,notice,save,draw,retune,resumeChoice}
  const cancelDrag=TrialControls.bind(app)
  $('heroLab').onclick=()=>{if (live()) pause(true)}
  $('labs').onclick=$('dealLabs').onclick=$('finishLabs').onclick=()=>TrialLabs.open(app)
  $('launch').onclick=perform
  $('watch').onclick=()=>TrialWatch.open(app)
  $('release').onclick=()=>target(0)
  $('exchange').onclick=()=>move('rail',plan().mortar)
  for (const k of ['rail','mortar']) $(k).onclick=()=>select(Field.tower()?.k===k?'':k)
  $('speed').onclick=()=>{
    speed=speeds[(speeds.indexOf(speed)+1)%speeds.length]
    Hud.state(app)
    Chimes.interact('tap')
  }
  $('pause').onclick=()=>pause()
  $('step').onclick=oneFrame
  $('recenter').onclick=()=>Field.fit(true)
  $('sound').onclick=()=>{
    const quiet=Chimes.settings.mute || !Chimes.settings.master
    if (!Chimes.settings.master) Chimes.change('master',65)
    Chimes.change('mute',!quiet)
    if (quiet) Chimes.interact('tap')
    Hud.audio()
  }
  $('retry').onclick=retry
  $('restart').onclick=()=>{
    if (growth()) restart(journey().options)
    else { retry(); start() }
  }
  $('prep').onclick=()=>{
    if (live()) { pause(true); TrialPanels.confirmRetry(app) }
    else if (growth()) settings()
    else TrialPanels.range(app)
  }
  $('settings').onclick=()=>{ if (live()) pause(true); TrialPanels.options(app) }
  $('records').onclick=()=>{ if (live()) pause(true); TrialPanels.records(app) }
  $('review').onclick=()=>TrialPanels.review(app)
  $('nextFinish').onclick=()=>TrialNextPanel.open(app)
  $('tracePast').onclick=$('traceFinish').onclick=()=>{
    const tape=growth()?journey().rounds.at(-1).tape:R.tape(run())
    TrialTracePanel.open(app,tape)
  }
  $('decision').onclick=$('fromFinish').onclick=()=>TrialChoicePanel.open(app)
  $('flipThreat').onclick=()=>{
    if (growth() && phase()==='pick' && journey().rounds.length===1) {
      resumeChoice(TrialChoice.other(journey()))
      $('flipThreat').focus({preventScroll:true})
    }
  }
  $('belt').onclick=e=>{
    const id=e.target.closest('[data-info]')?.dataset.info
    if (!id) return
    if (live()) {
      pause(true)
      TrialTracePanel.open(app,R.tape(run()),null,id)
    } else notice(K.parts[id].detail)
  }
  for (const button of document.querySelectorAll('[data-mode]')) button.onclick=()=>mode(button.dataset.mode)
  window.addEventListener('resize',fit)
  function invite() {
    const code=location.hash.slice('#play='.length)
    // Consume the invitation before showing it. Cancelling or refreshing
    // should return to the original mode without asking to restart again.
    updateHash()
    TrialCodePanel.invite(app,code)
  }
  function locationChanged() {
    const hash=location.hash.slice(1)
    if (hash.startsWith('play=')) return invite()
    if (TrialLabs.visit(app,hash)) { updateHash();return }
    mode(hash)
  }
  window.addEventListener('hashchange',locationChanged)
  document.addEventListener('visibilitychange',()=>{
    previous=0
    if (document.hidden && TrialReel.active()) TrialReel.pause()
    else if (document.hidden && live()) pause(true)
  })
  window.addEventListener('pagehide',()=>{ if (live()) pause(true); else save() })
  const requested=location.hash.slice(1)
  if (TrialSession.modes.includes(requested)) state.mode=requested
  resize()
  Hud.init()
  TrialRange.init(app)
  prepare()
  if (requested.startsWith('play=')) invite()
  else if (TrialLabs.visit(app,requested)) updateHash()
  document.body.dataset.ready='yes'
  requestAnimationFrame(frame)
  return app
})()
