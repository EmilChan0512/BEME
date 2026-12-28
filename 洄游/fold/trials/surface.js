'use strict'
// The bridge renderer and the trial host share CSS-pixel projection. All
// controls, inspection and art state live outside the saved battle inputs.
let stage,hold=null,lastDraw=-1e3,audioContext
const slot = {settings:{muted:false}}
const speedNumber=n=>Number(n.toFixed(3))
function wakeAudio() {
  if (Chimes.settings.mute) return
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  try {
    audioContext ??= new Audio()
    if (audioContext.state==='suspended') audioContext.resume().catch(()=>{})
  } catch {}
}
const Studio = {showing:()=>false,clock:(_,time)=>time}
const arenaUI = {}
const LabUI = {
  bounds:()=>{
    const b = $('fieldArea').getBoundingClientRect()
    return {left:b.left,top:b.top,bottom:H-b.bottom}
  },
  rangeTower:()=>TrialSurface.tower(),
  heroTab:()=>false,
}
const LabInspect = {current:()=>TrialSurface.enemy(),mark(){}}

const TrialSurface = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const target = {tower:''}
  const tower = ()=>target.tower && stage ? Bridge.on(stage,target.tower) : null
  // Focusing a foe is a recorded battle command, independent of inspecting a tower.
  const enemy = ()=>stage?.labFocus ? stage.enemies.find(e=>e.id===stage.labFocus && e.hp) : null
  let box,base,zoom=1,dx=0,dy=0
  function fit(clear=false) {
    if (clear) { zoom=1; dx=dy=0 }
    box = $('fieldArea').getBoundingClientRect()
    const ratio = box.width/Math.max(1,box.height)
    const yaw = ratio<.83 ? 1.275 : ratio<1.15 ? .76 : ratio<1.64 ? .47 : .257
    A=cos(yaw); B=sin(yaw); C=ratio<.83?.803:ratio>2.25?.555:.643
    V=Math.sqrt(1-C*C)
    cx=cy=0; S=1
    const points = []
    for (const p of Pile.pads) {
      points.push(screenPt(p,-1.22),screenPt(p,2.9))
    }
    for (const x of [-11.6,10.85]) for (const y of [3.3,6.7]) {
      points.push(project(x,y,-.7),project(x,y,2.5))
    }
    const xs = points.map(p=>p[0]), ys = points.map(p=>p[1])
    const left = Math.min(...xs)-.75, right = Math.max(...xs)+.75
    const top = Math.min(...ys)-.3, bottom = Math.max(...ys)+.56
    base={x:(left+right)/2,y:(top+bottom)/2,
      scale:Math.min(box.width/(right-left),box.height/(bottom-top))}
    apply()
  }
  function apply() {
    const mx = (zoom-1)*box.width*.56, my = (zoom-1)*box.height*.56
    dx=clamp(dx,-mx,mx); dy=clamp(dy,-my,my)
    scale0=base.scale
    S=base.scale*zoom
    cx=box.left+box.width/2-base.x*S+dx
    cy=box.top+box.height/2-base.y*S+dy
    $('recenter').hidden=zoom<=1.01
    lastDraw=-1e3
  }
  function focus(x,y,factor,mx=0,my=0) {
    const next = clamp(zoom*factor,1,2.55)
    const qx=x-(box.left+box.width/2+dx), qy=y-(box.top+box.height/2+dy)
    dx+=mx+qx*(1-next/zoom); dy+=my+qy*(1-next/zoom)
    zoom=next
    apply()
  }
  function select(id='') {
    target.tower=id
    lastDraw=-1e3
  }
  function set(s) {
    if (HeroDesk.aiming()) HeroDesk.aim(false)
    stage=s
    hold=null
    select()
  }
  function ring(index,active=false) {
    const [x,y]=screenPt(Pile.pads[index],.14)
    const size=clamp(S*.39,11,23)
    ctx.save()
    ctx.translate(x,y)
    ctx.fillStyle=active?'#ffdc8d':'#0d214be6'
    ctx.strokeStyle=active?'#fffbd4':'#9de3f3'
    ctx.lineWidth=active?2.4:1.2
    ctx.beginPath()
    ctx.arc(0,0,size,0,TAU)
    ctx.fill()
    ctx.stroke()
    ctx.font='bold '+Math.floor(size*1.12)+'px Georgia,serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle=active?'#0f2541':'#f5fcff'
    ctx.fillText(String(index+1),0,1)
    ctx.restore()
  }
  function draw(idle) {
    const time = stage.phase==='plan' ? (reduced.matches?0:idle) : stage.t
    bridgeScene(stage,time,arenaUI)
    if (stage.phase==='plan' && ['rail','mortar'].includes(target.tower)) {
      const current=stage.lab.tiles[target.tower], wave=TrialsApp.plan().wave
      Pile.pads.forEach((p,i)=>{
        if (TrialKit.available(wave,i)) ring(i,i===current || i===hold?.tile)
      })
    }
    const e=enemy()
    if (e) ellipse2d(Impacts.screen(stage,e,e.air?1.35:.1),S*.75,S*C*.75,'#fff4b0',null,2.1)
  }
  return {fit,focus,draw,set,select,tower,enemy,target,zoom:()=>zoom}
})()
