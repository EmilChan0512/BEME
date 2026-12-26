'use strict'
// An orthographic lens over a fixed world. The anchor under the cursor (or
// the midpoint of two fingers) stays still through a zoom, even in portrait.
const Lens=(()=>{
 let base,zoom=1,x=0,y=0,settling=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function fit(clear=false){
  if(clear){zoom=1;x=y=0;settling=false}
  const short=H<500,tall=H>W*1.16
  const camera=sceneRenderer?.camera
  const theta=tall?1.228:W/H<1.18?.47:camera?.yaw??.277
  A=cos(theta);B=sin(theta);C=tall?.792:short?.58:camera?.slope??.644;V=Math.sqrt(1-C*C)
  cx=cy=0;S=1
  const f=stage.field
  const pts=[...f.outline,...f.lamps,...stage.sites.flatMap(p=>[[p.x,p.y,2.85],[p.x,p.y,-.9]]),
   [-10,2.7,0],[-10,7.4,2.25],[11.65,7.3,2.4],[11.7,2.6,-.93],[10.5,5,3.5]]
   .map(p=>project(...p))
  const left=Math.min(...pts.map(p=>p[0]))-1.15,right=Math.max(...pts.map(p=>p[0]))+1.05
  const low=Math.min(...pts.map(p=>p[1]))-.64,high=Math.max(...pts.map(p=>p[1]))+1.18
  const head=short?47:tall?129:Math.min(109,H*.128),foot=short?58:tall?125:Math.min(125,H*.144)
  const w=W-(tall?14:short?30:W*.07),h=Math.max(90,H-head-foot)
  const scale=Math.min(w/(right-left),h/(high-low))
  base={cx:W*.5-scale*(left+right)*.5,cy:(H+head-foot)*.5-scale*(low+high)*.5,scale}
  apply()
 }
 function apply(){
  const dx=W*(zoom-1)*.52,dy=H*(zoom-1)*.52
  x=clamp(x,-dx,dx);y=clamp(y,-dy,dy)
  S=base.scale*zoom;scale0=base.scale;cx=base.cx*zoom+W*.5*(1-zoom)+x;cy=base.cy*zoom+H*.5*(1-zoom)+y
  $('recenter').hidden=zoom<1.01
  lastDraw=-1e3
 }
 function change(factor,u,v,dx=0,dy=0){
  settling=false
  const next=clamp(zoom*factor,1,2.65),k=next/zoom
  x+=dx+(x+W*.5-u)*(k-1)
  y+=dy+(y+H*.5-v)*(k-1)
  zoom=next;apply();Roster.projectUI()
 }
 function reset(){
  if(reduced.matches)change(1/zoom,W*.5,H*.5)
  else settling=true
 }
 function frame(sec){
  if(!settling)return
  const k=Math.exp(-sec*13)
  x*=k;y*=k;zoom=1+(zoom-1)*k
  if(zoom<1.006){zoom=1;x=y=0;settling=false}
  apply();Roster.projectUI()
 }
 return {fit,change,reset,frame,zoom:()=>zoom}
})()

const Orders=(()=>{
 const pointers=new Map(),carry=$('carry')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let start=null,drag=null,focus=null,hover=null
 let guideEnd=null,firstMark=null,transfer=null,clock=0
 function guide(finish){
  if(!reduced.matches){guideEnd=finish;firstMark=null}
 }
 function dismiss(){
  if(guideEnd)guideEnd()
  guideEnd=null
 }
 function place(from,to){
  if(!reduced.matches)transfer={from,to,start:clock}
 }
 function rangeTower(k){
  if(k!=='rail'&&k!=='mortar')return null
  const unit=Bridge.on(stage,k)
  if(drag!==k||!focus)return unit
  return {...focus,previewUnit:{...unit,x:focus.x,y:focus.y,z:focus.z}}
 }
 const hitButton=e=>e.target.closest('[data-command],.site')
 const point=e=>[e.clientX,e.clientY]
 const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
 const midpoint=([a,b])=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
 const plan=()=>stage.phase==='plan'
 function under(p){
  // Hit the full silhouette, including the foot of the pedestal when zoomed.
  const covers=(q,height)=>{
   const [x,y]=screenPt(q),radius=Math.max(17,S*.82)
   return Math.hypot(x-p[0],p[1]-clamp(p[1],y-height*V*S,y))<=radius
  }
  if(covers(stage.hero,2.16))return 'mage'
  for(const k of ['rail','mortar']){
   const t=Bridge.on(stage,k)
   if(covers(t,1.86))return k
  }
  return ''
 }
 function floor(p,loose=false){
  const [x,y]=unproject(...p),q=Crossing.ground(x,y)
  if(Math.hypot(x-q.x,y-q.y)>(loose?2.35:1.18))return null
  return loose?q:Crossing.station(q.x,q.y)
 }
 function cleanup(){
  start=null;drag=null;focus=null;hover=null;arenaUI.ghost=null
  Roster.focus(-1);carry.hidden=true
  $('launch').classList.remove('aim')
  $('battle').classList.remove('drag')
  lastDraw=-1e3
 }
 function cancel(){
  pointers.clear()
  guideEnd=transfer=null
  cleanup()
 }
 function down(e){
  if(!Game.active()||e.button!==0)return
  if(Premiere.finish()&&e.target===canvas){e.preventDefault();return}
  const b=hitButton(e)
  if(!b&&e.target!==canvas)return
  dismiss()
  e.preventDefault()
  const p=point(e)
  pointers.set(e.pointerId,p)
  document.body.setPointerCapture(e.pointerId)
  if(pointers.size>1){cleanup();return}
  const tile=b?.dataset.tile
  const unit=b?.dataset.command||(!b&&Game.selected!=='mage'?under(p):'')
  if(unit==='launch'&&!plan()&&!Crossing.ready(stage)){cleanup();return}
  start={unit,p,tile:tile===undefined?null:Number(tile),selected:Game.selected}
  if(unit==='launch'&&!plan()&&Crossing.ready(stage)){
   focus=Crossing.aim(stage)
   $('launch').classList.add('aim')
  }
 }
 function move(e){
  const old=pointers.get(e.pointerId),p=point(e)
  if(!old){
   if(e.pointerType==='mouse'&&Game.active()&&!pointers.size&&e.target===canvas){
    const next=under(p)
    canvas.style.cursor=next?'pointer':Lens.zoom()>1?'grab':'crosshair'
    if(next!==hover){hover=next;lastDraw=-1e3}
   }
   return
  }
  e.preventDefault()
  if(pointers.size===2){
   const before=[...pointers.values()],prev=midpoint(before)
   pointers.set(e.pointerId,p)
   const after=[...pointers.values()],now=midpoint(after)
   Lens.change(distance(...after)/Math.max(1,distance(...before)),...prev,now[0]-prev[0],now[1]-prev[1])
   return
  }
  pointers.set(e.pointerId,p)
  if(!start||pointers.size!==1)return
  if(!drag){
   if(distance(start.p,p)<(e.pointerType==='mouse'?5:8))return
   const id=start.unit
   if(id==='launch')drag=focus?'nova':'ignore'
   else if((id==='rail'||id==='mortar')&&!plan())drag='ignore'
   else if(start.tile!==null&&['rail','mortar'].includes(start.selected))drag=start.selected
   else if(!plan()&&!id&&['rail','mortar'].includes(start.selected))drag=Lens.zoom()>1?'pan':'ignore'
   else drag=id||start.selected||(Lens.zoom()>1?'pan':'mage')
   if(['mage','rail','mortar'].includes(drag)){
    Game.select(drag,false)
    carry.innerHTML=Seals.face(drag)
    $('battle').classList.add('drag')
   }
  }
  if(drag==='ignore')return
  if(drag==='pan'){Lens.change(1,...p,p[0]-old[0],p[1]-old[1]);return}
  if(drag==='nova'){
   focus=floor(p,true)
   $('launch').classList.toggle('aim',!!focus)
  }else{
   carry.hidden=false
   carry.style.transform='translate3d('+p[0]+'px,'+p[1]+'px,0)'
   if(drag==='mage')focus=arenaUI.ghost=floor(p)
   else{
    const i=Roster.near(...p)
    focus=stage.field.pads[i]||null
    Roster.focus(i)
   }
   carry.classList.toggle('invalid',!focus)
  }
  lastDraw=-1e3
 }
 function up(e){
  if(!pointers.delete(e.pointerId)||!start||pointers.size)return
  const {tile,unit}=start,p=point(e)
  const mode=drag
  cleanup()
  if(!Game.active())return
  if(mode==='ignore'||mode==='pan')return
  if(mode==='mage'){
   const q=floor(p)
   if(q)Game.order(q)
   else Game.select('',false)
  }else if(mode==='nova'){
   const q=floor(p,true)
   if(q)Game.perform(q)
  }else if(mode){
   const i=Roster.near(...p)
   if(i>=0)Game.tile(i)
   else Game.select('',false)
  }else if(unit==='launch')Game.perform()
  else if(tile!==null)Game.tile(tile)
  else if(unit)Game.select(unit)
  else if(LabUI.rangeTower())Game.select('',false)
  else{
   const q=floor(p)
   if(q)Game.order(q)
   else Game.select('',false)
  }
 }
 function reticle(q,r,color,t,fire){
  const [u,v]=screenPt(q,.1),size=Math.max(12,r*S)
  ctx.save()
  ctx.lineWidth=2
  ellipse2d([u,v],size,size*C,color,color+(fire?'38':'15'),1.6,!fire)
  for(let i=0;i<4;i++){
   const a=t*.65+i*TAU*.25
   const pt=(ang,k)=>[u+cos(ang)*size*k,v+C*sin(ang)*size*k]
   stroke2d([pt(a-.11,1.06),pt(a,.89),pt(a+.11,1.06)],color,2.3)
  }
  if(fire){
   const glow=7+sin(t*8)
   for(const e of stage.enemies){
    if(!e.hp||dist(e,q)>r)continue
    const center=screenPt(e,e.air?1.8:e.heavy?2.15:1.05)
    Firmament.compass(center,glow*.74,'#fff5ca',4,t*.52,'#be5d1a')
   }
   const a=7+sin(t*8)*2
   stroke2d([[u-a,v],[u+a,v]],'#fff6d0',2)
   stroke2d([[u,v-a],[u,v+a]],'#fff6d0',2)
  }
  ctx.restore()
 }
 function trail(from,to,f,alpha){
  const [x,y]=screenPt(from,1.08),[u,v]=screenPt(to,.23)
  const h=clamp(Math.hypot(u-x,v-y)*.31,26,106)
  const pt=k=>[mix(x,u,k),mix(y,v,k)-4*h*k*(1-k)]
  ctx.save()
  ctx.globalAlpha=alpha
  const line=Array.from({length:25},(_,i)=>pt(i/24))
  stroke2d(line,'#15294dc9',3.2,[4,5])
  stroke2d(line,'#fff4bd',1.4,[4,5])
  const p=pt(f),radius=clamp(S*.26,5,13)
  Firmament.flare(p,2.3*radius,'#ffb648',.88)
  Firmament.compass(p,radius,'#fffae4',4,0,'#efac49')
  ctx.restore()
 }
 function guidance(t){
  if(!guideEnd||Premiere.arriving()||!plan())return
  if(firstMark===null)firstMark=t
  const age=t-firstMark
  if(age>6){dismiss();return}
  if(age<1.4||age>4.2)return
  // A single demonstration traces one legal move. It never changes the
  // formation, interrupts play, or persists after a direct command.
  const f=clamp((age-1.7)/1.65),fade=clamp(Math.min((age-1.4)*4,(4.2-age)*2))
  const a=Bridge.on(stage,'rail'),b=stage.sites.find(p=>!stage.towers.some(t=>!t.silent&&dist(t,p)<.25))
  if(!b)return
  const k=clamp(S,18,47)
  const p=screenPt(b)
  ctx.save();ctx.globalAlpha=fade
  ellipse2d(p,k,k*C,'#ffd995','#ffd77e27',1.7)
  const r=k*.33
  stroke2d([offset(p,-r,0),offset(p,r,0)],'#ffe7a1',2)
  stroke2d([offset(p,0,-r),offset(p,0,r)],'#ffe7a1',2)
  ctx.restore()
  trail(a,b,f*f*(3-2*f),fade)
 }
 function marks(t){
  clock=t
  guidance(t)
  if(transfer){
   const k=clamp((t-transfer.start)/.51)
   if(k>=1)transfer=null
   else trail(transfer.from,transfer.to,1-(1-k)**3,(1-k*k)*.9)
  }
  if(!drag&&start?.unit==='launch'&&focus&&Crossing.ready(stage))focus=Crossing.aim(stage)
  if(focus){
   if(start?.unit==='launch')reticle(focus,Heroes.profile(stage).skills.nova.radius,'#ffdf7c',t,true)
   else if(drag==='mage')reticle(focus,Heroes.profile(stage).reach,'#e8baff',t,false)
   else if(drag){
    const from=Bridge.on(stage,drag)
    if(dist(from,focus)>.1)trail(from,focus,reduced.matches?.5:(t*1.38)%1,.92)
   }
  }else if(hover&&!start&&!Game.selected){
   const q=hover==='mage'?stage.hero:Bridge.on(stage,hover)
   ellipse2d(screenPt(q),S*1.13,S*C*1.13,'#ffe1a6','#ffd98622',1.4)
  }
 }
 function init(){
  for(const k of ['mage','rail','mortar'])$(k).onclick=e=>{if(!e.detail)Game.select(k)}
  $('launch').onclick=e=>{if(!e.detail)Game.perform()}
  $('recenter').onclick=Lens.reset
  document.addEventListener('pointerdown',down)
  document.addEventListener('pointermove',move)
  document.addEventListener('pointerup',up)
  document.addEventListener('pointercancel',cancel)
  window.addEventListener('blur',cancel)
  canvas.addEventListener('pointerleave',()=>{hover=''})
  document.addEventListener('wheel',e=>{
   if(!Game.active())return
   dismiss()
   Premiere.finish()
   e.preventDefault()
   const delta=e.deltaY*(e.deltaMode===1?14:1)
   Lens.change(Math.exp(-clamp(delta,-165,165)*(e.ctrlKey?.012:.0024)),...point(e))
  },{passive:false})
 }
 return {init,cancel,marks,guide,dismiss,place,rangeTower,busy:()=>!!start,
  animating:()=>!!guideEnd||!!transfer,aiming:()=>start?.unit==='launch'&&!plan()&&!!focus}
})()
