'use strict'
// Pointer coordinates always refer to the projection used for this draw,
// including a zoomed or portrait board.
const TrialControls = (() => {
  const field = TrialSurface
  const pointers = new Map()
  const distance = (p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
  const centre = (p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2]
  const screen = e=>[e.clientX,e.clientY]
  const tileAt = p=>{
    let best = -1, margin = Math.max(22,S*1.12)
    Pile.pads.forEach((q,i)=>{
      const d = distance(screenPt(q),p)
      if (d<margin && TrialKit.available(TrialsApp.plan().wave,i)) {
        best=i
        margin=d
      }
    })
    return best
  }
  function unitAt(p,units,pivot,reach) {
    let best=null, radius=Math.max(20,S*reach)
    for (const u of units) {
      const d = Math.min(...pivot(u).map(q=>distance(p,q)))
      if (d<radius) { best=u; radius=d }
    }
    return best
  }
  function allyAt(p) {
    const units=stage.towers.filter(t=>!t.silent && ['rail','mortar'].includes(t.k))
    if (stage.hero.role) units.push(stage.hero)
    return unitAt(p,units,u=>u===stage.hero?[screenPt(u,1),screenPt(u,2)]:
      [screenPt(u),screenPt(u,1),screenPt(u,2)],.97)
  }
  const enemyAt = p=>unitAt(p,stage.enemies.filter(e=>e.hp),
    e=>[Impacts.screen(stage,e,e.air?1.72:e.r)],.77)
  function bind(app) {
    function abandon(start) {
      if (start?.canDrag && start.moved && field.target.tower===start.unit.k && !app.live()) {
        app.select(start.previous)
      }
    }
    function cancel() {
      pointers.clear()
      arenaUI.ghost=null
      abandon(hold)
      hold=null
      canvas.style.cursor=''
    }
    function press(e) {
      if (e.button!==0 || !app.onField() || pointers.size>=2) return
      const p=screen(e)
      pointers.set(e.pointerId,p)
      canvas.setPointerCapture(e.pointerId)
      if (pointers.size===2) { abandon(hold); arenaUI.ghost=null;hold=null; return }
      const enemy=app.live()?enemyAt(p):null
      const unit=enemy?null:allyAt(p)
      const hero=stage.hero.role && (HeroDesk.aiming() || unit===stage.hero)
      hold={from:p,unit,enemy,hero:!!hero,previous:field.target.tower,moved:false,canDrag:!hero && !!unit && !app.live()}
    }
    function drag(e) {
      const p=screen(e), prev=pointers.get(e.pointerId)
      if (!prev) {
        if (!hold && e.pointerType==='mouse') canvas.style.cursor=allyAt(p)||enemyAt(p)?'pointer':field.zoom()>1?'grab':''
        return
      }
      const before=[...pointers.values()]
      pointers.set(e.pointerId,p)
      if (pointers.size===2) {
        const after=[...pointers.values()], a=centre(...before), b=centre(...after)
        field.focus(...a,distance(...after)/Math.max(1,distance(...before)),b[0]-a[0],b[1]-a[1])
        return
      }
      if (!hold || (!hold.moved && distance(p,hold.from)<6)) return
      if (hold.hero) {
        arenaUI.ghost=HeroDesk.destination(...p)
        lastDraw=-1e3
      } else if (hold.canDrag) {
        if (!hold.moved) app.select(hold.unit.k)
        hold.item={kind:'tower',unit:hold.unit}
        hold.tile=tileAt(p)
        lastDraw=-1e3
      } else field.focus(...prev,1,p[0]-prev[0],p[1]-prev[1])
      hold.moved=true
      canvas.style.cursor='grabbing'
    }
    function lift(e) {
      if (!pointers.delete(e.pointerId)) return
      const start=hold, p=screen(e)
      hold=null
      arenaUI.ghost=null
      canvas.style.cursor=''
      if (!start || !app.onField() || e.type==='pointercancel') { abandon(start); return }
      if (start.hero) {
        if (!start.moved && !HeroDesk.aiming()) return TrialRoster.orders(app)
        const {x,y}=HeroDesk.destination(...p)
        app.rally(x,y)
        return
      }
      if (start.moved) {
        const at=tileAt(p)
        if (start.canDrag && at>=0 && !app.live()) app.move(start.unit.k,at)
        else abandon(start)
        return
      }
      if (start.enemy) {
        app.target(start.enemy.id)
        return
      }
      const selected=field.tower(), at=tileAt(p)
      if (!app.live() && selected && at>=0 && at!==stage.lab.tiles[selected.k]) {
        app.move(selected.k,at)
      } else app.select(start.unit?.k===selected?.k?'':start.unit?.k||'')
    }
    canvas.addEventListener('pointerdown',press)
    canvas.addEventListener('pointermove',drag)
    canvas.addEventListener('pointerup',lift)
    canvas.addEventListener('pointercancel',lift)
    canvas.addEventListener('lostpointercapture',e=>{ if (pointers.has(e.pointerId)) cancel() })
    window.addEventListener('blur',cancel)
    canvas.addEventListener('wheel',e=>{
      if (!app.onField()) return
      e.preventDefault()
      const delta=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?H:1)
      field.focus(...screen(e),Math.exp(-clamp(delta,-165,165)*.0021))
    },{passive:false})
    document.addEventListener('keydown',e=>{
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || e.isComposing ||
        e.target.closest?.('input,textarea,select,[contenteditable]')) return
      const key=e.key.toLowerCase()
      if ($('sheet').open || $('rangeDesk').matches(':modal')) return
      if ($('reward').open) {
        if (['1','2','3'].includes(key)) {
          e.preventDefault()
          $('hand').querySelectorAll('button')[Number(key)-1]?.click()
        }
        return
      }
      if (!app.onField()) return
      const focus=e.target.closest?.('button')
      if (focus && key===' ' && focus.matches(':focus-visible')) return
      const action={
        ' ':()=>app.live()?app.pause():app.start(),
        '1':()=>$('rail').click(),'2':()=>$('mortar').click(),
        'x':()=>$('speed').click(),'f':()=>field.fit(true),'h':()=>$('roster').click(),
        'r':()=>{ if (stage.hero.role) TrialRoster.aim(!HeroDesk.aiming()) },
        'q':()=>$('launch').click(),'.':()=>{if (!$('step').hidden) $('step').click()},
        'a':app.automatic,'e':()=>app.cycle(e.shiftKey),'t':()=>$('watch').click(),
        'escape':()=>{
          if (HeroDesk.aiming()) TrialRoster.aim(false)
          else if (field.tower()) app.select('')
          else if (field.enemy()) app.target(0)
          else if (app.live()) app.pause()
        },
      }[key]
      if (typeof action==='function') { e.preventDefault(); action() }
    })
    return cancel
  }
  return {bind}
})()
