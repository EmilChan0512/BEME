'use strict'

const heldKeys=new Set()
function targetAt(x,y,activeOnly=false){
  let best=null,d=Infinity
  const test=(i,X,Y,z,radius)=>{
    const [u,v]=project(X,Y,z)
    const r=Math.hypot(x-u,y-v)
    if(r<Math.max(game.arena?11:15,S*radius)&&r<d){d=r;best=i}
  }
  game.towers.forEach((t,i)=>{
    if(activeOnly&&!(t.k==='wall'&&t.hp>0||t.k==='well'))return
    if(t.k==='wall'){
      const f=facing(t)
      for(let j=-t.l-3;j<=t.l+3;j++)for(const z of [.15,.68,1.27,1.64+(t.l-1)*.29])test(i,t.x+f.y*j*.392,t.y-f.x*j*.392,z,.4)
    }else{
      for(const z of [.18,.77,1.29,1.82])test(i,t.x,t.y,z,.715)
      if(t.k==='saw'||t.k==='rail')test(i,t.x,t.y,2.2,.54)
      if(t.l>1)test(i,t.x,t.y,t.l===2?2.35:2.76,.68)
    }
  })
  return best
}
let zoneTimer=0
function showSites(ms=2450){
  if(ui.screen!=='field'||game.phase!=='plan')return
  clearTimeout(zoneTimer)
  ui.zone=true
  hud()
  zoneTimer=setTimeout(()=>{if(ui.zone){ui.zone=false;hud()}},ms)
}
function pilotAt(x,y){
  const h=game.hero
  return [.21,.77,1.27].some(z=>{
    const [u,v]=project(h.x,h.y,z)
    return Math.hypot(x-u,y-v)<Math.max(game.arena?11:14,S*.48)
  })
}
function tapGround(x,y,floorOnly=false){
  if(ui.modal||ui.screen!=='field')return
  const [a,b]=unproject(x,y)
  if(game.phase==='fight'){
    const pod=huskAt(game,x,y)
    if(pod&&guide(game,pod.x,pod.y)){hud();return}
    const target=ui.paused&&enemyAt(x,y)
    if(target)return examine(target)
    const i=targetAt(x,y,true)
    if(i!=null){
      const t=game.towers[i]
      if(ui.paused)return toast('继续战斗后即可发射',1000)
      if(!commandRelease(game,ui.tape,i))toast(t.k==='wall'?'墙杆正在拼合':'没有可用的碎片',900)
      hud()
    }else if(guide(game,a,b))hud()
    else toast('点阵地内的空地移动角色',1000)
    return
  }
  if(game.phase!=='plan')return
  if(ui.stationing){
    if(pilotAt(x,y)){actions.dismiss();return}
    if(change(()=>station(game,a,b)))toast('驻守生效　·　每波自动就位',1550)
    else toast('选一块能站立的空地',900)
    return
  }
  if(ui.moving==null&&!ui.selected&&!floorOnly&&pilotAt(x,y))return actions.setPost()
  const i=floorOnly?null:targetAt(x,y)
  if(ui.moving!=null){
    if(i===ui.moving){actions.dismiss();return}
    if(!change(()=>move(game,ui.moving,a,b)))toast('留些间距，换块空地',950)
  }else if(i!=null)showDrawer({i})
  else if(ui.selected)actions.dismiss()
  else if(Math.hypot(a,b)<1.44)coreShop()
  else if(room(game,a,b,'rail')||room(game,a,b,'wall'))showDrawer({x:a,y:b})
  else {
    showSites()
    toast('点浅色区域建塔，长按可挑选位置',1680)
  }
}
function fit(){
  // A screen transition can precede the pending DOM resize event.
  if(W!==innerWidth||H!==innerHeight)resize()
  Object.assign(view,{x:0,y:0,zoom:1})
  camera((ui.view?.s||game).arena);locate()
}
function zoom(x,y,k){
  const f=clamp(view.zoom*k,view.arena?.48:.71,view.arena?4.6:2.74)/view.zoom
  view.x+=(x-W/2-view.x)*(1-f)
  view.y+=(y-H/2-view.y)*(1-f)
  view.zoom*=f
  camera();locate()
}
const fingers=new Map()
let drag=null,pinch=0,canvasUp=null
function cancelAim(){
  if(!ui.aim)return
  ui.aim=null
  drag=null
  canvas.style.cursor='grab'
  if(ui.screen==='field')hud()
}
function stopPilotDrag(cancel){
  if(!ui.pilotDrag)return
  const {previous}=ui.pilotDrag
  ui.pilotDrag=null
  if(cancel&&game.phase==='fight'&&previous.owner===game.hero){
    Object.assign(game.hero,{manual:previous.manual,tx:previous.tx,ty:previous.ty})
  }
  canvas.style.cursor='grab'
  if(ui.screen==='field'&&!ui.modal)hud()
}
function steerPilot(x,y){
  const [u,v]=unproject(x,y)
  const plan=game.phase==='plan',h=game.hero
  const first=!ui.pilotDrag
  if(first){
    clearDrawer()
    heldKeys.clear()
    ui.pilotDrag={previous:{owner:h,manual:h.manual,tx:h.tx,ty:h.ty}}
    canvas.style.cursor='grabbing'
  }
  const point=ui.pilotDrag,was=point.ok
  point.x=u;point.y=v
  point.ok=plan?canStation(game,u,v):guide(game,u,v,false)
  if(first||point.ok!==was)hud()
}
function clearGestures(){
  stopPilotDrag(true)
  fingers.clear()
  cancelAim()
  pinch=0;drag=null;ui.cursor=null;ui.placing=false
}
function aimAt(i,x,y){
  const t=game.towers[i]
  if(!t||t.hp<=0||ui.modal||ui.paused||game.phase!=='fight')return clearGestures()
  const [u,v]=unproject(x,y)
  const entered=!ui.aim
  ui.aim={i,x:u,y:v}
  canvas.style.cursor='crosshair'
  if(entered)hud()
}
canvas.addEventListener('pointerdown',e=>{
  if(!['field','review'].includes(ui.screen)||ui.modal||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,[e.clientX,e.clientY])
  if(fingers.size===1){
    const i=ui.screen==='field'&&game.phase==='fight'&&!ui.paused?targetAt(e.clientX,e.clientY,true):null
    const wall=game.towers[i]?.k==='wall'?i:null
    const pilot=ui.screen==='field'&&ui.moving==null&&pilotAt(e.clientX,e.clientY)
    drag={x:e.clientX,y:e.clientY,ox:view.x,oy:view.y,moved:false,wall,pilot}
    if(pilot)return
    if(ui.screen==='field'&&game.phase==='plan'&&!ui.selected&&!ui.stationing){
      const current=drag
      setTimeout(()=>{
        if(drag!==current||drag.moved||ui.modal||game.phase!=='plan'||ui.screen!=='field')return
        ui.placing=true
        ui.cursor=unproject(current.x,current.y)
        showSites()
        hud()
      },335)
    }
  }else{stopPilotDrag(true);cancelAim();drag=null;pinch=0;ui.placing=false}
})
canvas.addEventListener('pointermove',e=>{
  if(!['field','review'].includes(ui.screen)||ui.modal)return
  const x=e.clientX,y=e.clientY
  if(!fingers.size){
    if(ui.screen==='review'){canvas.style.cursor='grab';return}
    if(ui.moving==null&&pilotAt(x,y)){ui.cursor=null;canvas.style.cursor='grab';return}
    const i=targetAt(x,y,game.phase==='fight')
    ui.cursor=i==null||ui.moving!=null||ui.stationing?unproject(x,y):null
    canvas.style.cursor=i!=null||ui.paused&&enemyAt(x,y)||huskAt(game,x,y)||game.phase==='plan'&&pilotAt(x,y)?'pointer':game.phase==='plan'?'crosshair':'grab'
    return
  }
  if(!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,[x,y])
  ui.cursor=null
  if(fingers.size===2){
    const [[u,v],[a,b]]=[...fingers.values()],len=Math.hypot(a-u,b-v)
    if(pinch&&len)zoom((a+u)/2,(b+v)/2,len/pinch)
    pinch=len
  }else if(drag){
    if(ui.placing){ui.cursor=unproject(x,y);return}
    const dx=x-drag.x,dy=y-drag.y
    if(drag.moved||Math.hypot(dx,dy)>7){
      drag.moved=true
      if(drag.pilot)return steerPilot(x,y)
      if(drag.wall!=null)return aimAt(drag.wall,x,y)
      canvas.style.cursor='grabbing'
      view.x=clamp(drag.ox+dx,-W*view.zoom,W*view.zoom)
      view.y=clamp(drag.oy+dy,-H*view.zoom,H*view.zoom)
      camera();locate()
    }
  }
})
function finishPointer(e){
  if(!fingers.has(e.pointerId))return
  fingers.delete(e.pointerId)
  if(e.type==='pointerup')canvasUp={x:e.clientX,y:e.clientY,at:e.timeStamp}
  if(drag?.pilot&&e.type==='pointerup'&&(drag.moved||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)){
    steerPilot(e.clientX,e.clientY)
  }
  if(ui.pilotDrag){
    const {x,y,ok}=ui.pilotDrag
    const release=e.type==='pointerup'&&!ui.modal
    stopPilotDrag(!release||!ok)
    if(release){
      if(!ok)toast(game.phase==='plan'?'这里不能驻守，已放回原处':'目标超出活动范围',1250)
      else if(game.phase==='plan')change(()=>station(game,x,y))
      else guide(game,x,y)
    }
  }else if(ui.aim){
    const i=ui.aim.i
    if(e.type==='pointerup'&&!ui.modal&&!ui.paused&&game.phase==='fight'){
      const [x,y]=unproject(e.clientX,e.clientY)
      if(!commandRelease(game,ui.tape,i,{x,y}))toast(game.t<game.towers[i].erect+.8?'拼合后才能发射':'已取消集火',820)
    }
    cancelAim()
  }else if(ui.placing){
    ui.placing=false
    if(e.type==='pointerup'&&drag)tapGround(e.clientX,e.clientY,true)
    hud()
  }else if(e.type==='pointerup'&&drag&&!drag.moved)tapGround(e.clientX,e.clientY)
  drag=null;ui.cursor=null;pinch=0
}
canvas.onpointercancel=canvas.onpointerup=finishPointer
canvas.onlostpointercapture=e=>{if(fingers.has(e.pointerId))clearGestures()}
canvas.onpointerleave=()=>ui.cursor=null
canvas.onwheel=e=>{
  if(!['field','review'].includes(ui.screen)||ui.modal)return
  e.preventDefault()
  if(ui.aim||drag?.pilot)return
  zoom(e.clientX,e.clientY,Math.exp(-e.deltaY*.0011))
}
canvas.oncontextmenu=e=>{
  e.preventDefault()
  if(ui.screen!=='field'||ui.modal)return
  if(drag?.pilot)return clearGestures()
  if(ui.placing)return
  if(ui.aim)return cancelAim()
  if(game.phase==='fight')actions.recall()
  else actions.dismiss()
}
function keyboardPilot(dtSeconds){
  if(ui.pilotDrag||!heldKeys.size||ui.screen!=='field'||game.phase!=='fight'||frozen())return
  const active=(a,b)=>Number(heldKeys.has(a)||heldKeys.has(b))
  const x=active('KeyD','ArrowRight')-active('KeyA','ArrowLeft')
  const y=active('KeyS','ArrowDown')-active('KeyW','ArrowUp')
  if(!x&&!y)return
  const h=game.hero
  if(!h.manual){h.manual=true;hud()}
  const step=Math.max(.13,Math.min(1,dtSeconds*7))/Math.hypot(x,y)
  if(game.arena){
    const a=h.x+(A*x+B*y)*step,b=h.y+(B*x-A*y)*step
    const scale=Math.max(1,Math.hypot(a,b)/postRadius)
    h.tx=a/scale;h.ty=b/scale
    return
  }
  h.tx=clamp(h.x+(A*x+B*y)*step,-6,6)
  h.ty=clamp(h.y+(B*x-A*y)*step,-.2,10.3)
}
function trapFocus(e){
  const list=[...$('sheet').querySelectorAll('button:enabled,input:not([hidden]),summary')]
  if(!list.length)return
  if(e.shiftKey&&[list[0],$('sheet')].includes(document.activeElement)){
    e.preventDefault();list.at(-1).focus()
  }else if(!e.shiftKey&&document.activeElement===list.at(-1)){
    e.preventDefault();list[0].focus()
  }
}
document.addEventListener('pointerdown',()=>{canvasUp=null;wakeAudio()},{capture:true})
document.addEventListener('click',e=>{
  // Touch browsers can retarget the compatibility click to a newly opened drawer.
  // A new physical press clears the guard immediately, even for fast repeated taps.
  if(canvasUp&&e.detail&&e.timeStamp-canvasUp.at<800&&Math.hypot(canvasUp.x-e.clientX,canvasUp.y-e.clientY)<16){
    canvasUp=null
    e.preventDefault()
    return
  }
  const el=e.target.closest('button[data-act]')
  if(el&&!el.disabled){
    const a=el.dataset.act
    if(actions[a]){
      if(!['start','mute','build','upgrade','gift','repair','expand','play','overwrite','retry'].includes(a))playSound('ui')
      actions[a](el.dataset.arg)
    }
  }else if(e.target===$('veil'))back()
})
document.addEventListener('input',e=>{
  const key=e.target.dataset.audio
  if(key==='volume'||key==='music'){
    settings()[key]=Number(e.target.value)
    audioEngine?.levels(settings())
  }
})
document.addEventListener('change',e=>{
  if(e.target.dataset.audio){playSound('ui');writeSlot()}
})
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  wakeAudio()
  if(ui.modal){
    if(ui.modal==='inspect'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
      e.preventDefault();actions.rotate(e.key==='ArrowRight'?1:-1)
    }
    if(e.key==='Tab')trapFocus(e)
    if(e.key==='Escape'&&!e.repeat)back()
    return
  }
  if(ui.screen==='review'){
    if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
      e.preventDefault()
      scrub(ui.view.frame+120*(e.code==='ArrowRight'?1:-1))
    }
    if(e.repeat)return
    if(e.code==='Escape')stopReview()
    if(e.code==='Space'){e.preventDefault();actions.reviewPlay()}
    if(e.code==='KeyF')fit()
    if(e.code==='KeyX')actions.reviewSpeed()
    return
  }
  if(drag?.pilot){
    if(e.code==='Escape')clearGestures()
    e.preventDefault()
    return
  }
  if(ui.aim){
    if(e.code==='Escape')cancelAim()
    e.preventDefault()
    return
  }
  if(ui.screen==='setup'){
    if(e.code==='Escape')titleView()
    if(e.key==='Enter'&&e.target.id==='seed')actions.play()
    return
  }
  if(ui.screen!=='field')return
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].includes(e.code)){
    if(game.phase==='fight'){e.preventDefault();heldKeys.add(e.code)}
    return
  }
  if(e.repeat)return
  switch(e.code){
    case 'Space':e.preventDefault();start();break
    case 'Escape':ui.moving!=null||ui.stationing||ui.selected?actions.dismiss():actions.menu();break
    case 'KeyF':fit();break
    case 'KeyZ':actions.undo();break
    case 'KeyG':showSites(4500);break
    case 'KeyC':actions.setPost();break
    case 'KeyX':actions.speed();break
    case 'KeyR':actions.recall();break
    case 'KeyI':actions.forecast();break
    case 'KeyB':actions.core();break
    case 'Equal':zoom(W*.5,H*.5,1.16);break
    case 'Minus':zoom(W*.5,H*.5,.86);break
  }
})
window.addEventListener('keyup',e=>heldKeys.delete(e.code))
window.addEventListener('blur',()=>{heldKeys.clear();clearGestures()})
window.addEventListener('resize',()=>{
  clearGestures()
  resize();fit()
  if(ui.screen==='field')hud()
})
document.addEventListener('visibilitychange',()=>{
  clearGestures()
  resetClock()
  if(document.hidden&&ui.view){ui.view.paused=true;updateReview()}
  if(document.hidden&&ui.screen==='field'&&game.phase==='fight'){
    ui.paused=true;hud()
  }
  heldKeys.clear()
  audioEngine?.levels(settings(),document.hidden)
})
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  if(ui.screen==='field')checkpoint()
  ui.paused=true
  toast('图形设备已暂停，恢复后将从最近布防重新载入。',9000)
})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
