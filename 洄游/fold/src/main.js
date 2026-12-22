'use strict'

let lastFrame=null,clockDebt=0,animTime=0,lastMeters=0,lastDraw=-Infinity
function resetClock(){
  lastFrame=null
  lastDraw=-Infinity
  clockDebt=0
}
function frame(ms){
  const now=lastFrame==null?ms:lastFrame
  const sec=Math.max(0,Math.min(.18,(ms-now)*.001))
  lastFrame=ms
  if(ui.screen==='review'){
    reviewFrame(ms,sec)
    requestAnimationFrame(frame)
    return
  }
  const live=ui.screen==='field',s=live?game:cover
  const prefs=settings()
  const victory=live&&s.phase==='won'&&ui.modal==='result'
  const active=live&&s.phase==='fight'&&!frozen()
  if(active){
    const speed=ui.aim?.16:rates[ui.rate],hp=s.hp,manual=s.hero.manual,outer=Math.min(12,s.outerKills)
    keyboardPilot(sec*speed)
    clockDebt+=sec*speed
    while(clockDebt>=dt&&s.phase==='fight'){
      captureStep(s,ui.tape)
      clockDebt-=dt
    }
    animTime=s.t
    if(ui.aim&&(s.phase!=='fight'||!s.towers[ui.aim.i]?.hp))clearGestures()
    if(s.phase!=='fight'){
      clockDebt=0
      phaseChange()
    }else if(s.hp!==hp||s.hero.manual!==manual||Math.min(12,s.outerKills)!==outer)hud()
    else if(ms-lastMeters>=82){
      progress()
      lastMeters=ms
    }
  }else if((victory||!frozen())&&!prefs.calm)animTime+=sec
  soundtrack(s)
  if(s.sounds.length)s.sounds.length=0
  const rate=active?(prefs.low?30:72):frozen()&&!victory?12:30
  if(!document.hidden&&ms-lastDraw>=1000/rate-.89){
    lastDraw=ms
    drawWorld(s,animTime,{...ui,setup:ui.screen==='setup',screen:victory?'victory':live?'field':'title',decor:prefs.decor,warnings:prefs.warnings,calm:prefs.calm,tips:prefs.tips})
  }
  requestAnimationFrame(frame)
}
resize()
syncEffects()
titleView()
if(slot.recovered)toast('已从本机备份恢复最近一次记录。',3200)
else if(slot.volatile)toast('当前浏览器无法保存。可在设置中导出存档。',4300)
requestAnimationFrame(frame)
