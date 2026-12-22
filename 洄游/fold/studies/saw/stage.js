'use strict'
const grid=$('grid'),sky=$('ground'),bg=sky.getContext('2d'),switches=document.querySelector('.switch')
const serial=document.querySelector('.serial')
serial.textContent='A　—　D'
const letters='ABCD'
const icon=(d)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const cards=studies.map((s,i)=>{
  const el=document.createElement('button'),choice=document.createElement('button')
  el.className='plate'
  el.setAttribute('aria-label',letters[i]+' '+s.name+'，放大或返回')
  el.innerHTML='<span class="letter">'+letters[i]+'</span><span class="open">'+icon('M5 10V5h5m4 14h5v-5M5 14v5h5m4-14h5v5')+'</span><div class="copy"><div class="title">'+s.name+'</div><div class="caption">'+s.caption+'</div></div>'
  choice.innerHTML='<span class="idx">'+letters[i]+'</span>'
  choice.setAttribute('aria-label',s.name)
  for(const c of [el,choice]){
    c.style.setProperty('--tint','#'+s.tint)
    c.style.setProperty('--line','#'+s.haze+'a1')
  }
  grid.append(el);switches.append(choice)
  choice.onclick=()=>select(i)
  return el
})
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let paused=reduced.matches,focusIndex=-1,t=0,rotation=.27,high=false,pan=null,last=0,rects=[]
function cameraFor(i){
  const r=rects[i],w=r.width,h=r.height,solo=focusIndex>=0
  S=Math.min(w/(high?4.36:4.25),h*(solo&&w>h?.187:.161))*(high?.78:1)
  C=high?.683:.307;V=Math.sqrt(1-C*C)
  A=cos(rotation);B=sin(rotation)
  cx=r.x+w/2
  cy=r.y+h*(solo&&w>h?.484:.447)+S*V*(high?1.22:1.56)
}
function clip(g,r){
  g.save();g.beginPath();g.rect(r.x,r.y,r.width,r.height);g.clip()
}
function mist(g,x,y,rx,ry,tone,alpha){
  g.save();g.translate(x,y);g.scale(rx,ry)
  const gradient=g.createRadialGradient(0,0,0,0,0,1)
  gradient.addColorStop(0,'#'+tone);gradient.addColorStop(.45,'#'+tone+'5a');gradient.addColorStop(1,'#'+tone+'00')
  g.globalAlpha=alpha;g.fillStyle=gradient;g.fillRect(-1,-1,2,2)
  g.restore()
}
function loop(g,x,y,rx,ry,color,size,start=0,end=TAU){
  g.beginPath();g.ellipse(x,y,rx,ry,0,start,end)
  g.strokeStyle=color;g.lineWidth=size;g.stroke()
}
function stroke(g,x,y,u,v,color,width=1){
  g.strokeStyle=color;g.lineWidth=width
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
}
function stage(i){
  const r=rects[i],s=studies[i],rand=seeded(7254+i),h=r.height,w=r.width
  cameraFor(i)
  const mid=cy-1.85*S*V
  clip(bg,r)
  bg.fillStyle=['#100f0f','#11090b','#100e0c','#071114'][i]
  bg.fillRect(r.x,r.y,w,h)
  const aura=['7a6257','8b2228','924617','336678'][i]
  mist(bg,cx,mid,3.15*S,3.59*S,aura,.52)
  mist(bg,cx,mid-1.02*S,1.69*S,1.76*S,s.haze,.61)
  bg.globalCompositeOperation='screen'
  const scatter=()=>rand()+rand()+rand()-1.5
  for(let j=0;j<110;j++){
    const x=cx+scatter()*2.5*S,y=mid+scatter()*2.25*S
    bg.save();bg.translate(x,y);bg.rotate(-.4+scatter()*.5)
    mist(bg,0,0,S*(.38+rand()*1.69),S*(.047+rand()*.32),aura,rand()*.096)
    bg.restore()
  }
  bg.globalCompositeOperation='source-over'
  if(i===0||i===3){
    const aY=cy-2.52*S*V,R=S*(i===0?1.37:1.27)
    for(const k of [1,1.05,1.49])loop(bg,cx,aY,R*k,R*k,'#'+s.tint+'37',D*.69)
    for(let n=0;n<96;n++){
      const a=TAU*n/96,f=n%8?1.057:1.146
      stroke(bg,cx+R*cos(a),aY+R*sin(a),cx+f*R*cos(a),aY+f*R*sin(a),'#'+s.tint+'57',D*.62)
    }
  }
  for(let j=0;j<68;j++){
    const x=cx+scatter()*2.71*S,y=r.y+rand()*h*.56
    stroke(bg,x,y,x+S*(i===3?-.2:0),y-S*rand()*2.76,'#'+s.tint+(j%9?'07':'17'),(.4+rand())*D)
  }
  mist(bg,cx,cy,S*2.77,S*.74,'040304',.92)
  for(const k of [1.22,1.9,1.975]){
    loop(bg,cx,cy,k*S,k*S*C,'#'+s.tint+'51',D*.66)
  }
  for(let j=0;j<72;j++){
    const a=TAU*j/72,radius=(j%3?1.93:1.859)*S
    stroke(bg,cx+radius*cos(a),cy+radius*C*sin(a),cx+S*1.975*cos(a),cy+S*1.975*C*sin(a),'#'+s.tint+'6c',.69*D)
  }
  for(let n=0;n<800;n++){
    const x=(rand()-.5)*5,y=(rand()-.5)*3
    const size=S*rand()**4*.058
    bg.fillStyle=n%4?'#0006':'#'+s.tint+'38'
    bg.fillRect(cx+x*S,cy+y*S*C,size,size*.47)
  }
  mist(bg,cx,cy,1.53*S,C*.99*S,'010101',.94)
  const image=bg.getImageData(Math.floor(r.left),Math.floor(r.top),Math.ceil(w),Math.ceil(h))
  const px=image.data
  for(let q=0;q<px.length;q+=4){
    const v=(rand()-.5)*10
    px[q]+=v;px[q+1]+=v;px[q+2]+=v
  }
  bg.putImageData(image,Math.floor(r.left),Math.floor(r.top))
  bg.restore()
}
function lights(i){
  cameraFor(i)
  const r=rects[i],s=studies[i],rand=seeded(1234+i)
  clip(ctx,r)
  ctx.globalCompositeOperation='lighter'
  const glow=(x,y,z,rad,a,c=s.light)=>mist(ctx,...project(x,y,z),S*rad,S*rad,c,a)
  const p=.78+.16*sin(t*2.63)
  for(let j=0;j<3;j++){
    const a=j*TAU/3+t*.64+.46
    glow(sin(a)*1.54,cos(a)*1.54,.66+.113*sin(t*2.26+j*3.7),.413,.25)
    const phi=a+rotation-Q
    if(sin(phi-.35)>-.3)loop(ctx,cx,cy-.66*V*S,1.54*S,C*1.54*S,'#'+s.light+'96',.85*D,phi-.66,phi-.123)
  }
  if(!i){
    glow(0,0,2.54,.688,.23*p);glow(0,-.706,1.56,.55,.37*p)
  }else if(i===1){
    glow(0,0,2.25,1.54,.21);glow(0,-.898,2.25,.56,.39*p)
  }else if(i===2){
    glow(0,-.837,1.715,.878,.55*p)
    for(const j of [-1,1])glow(j*.658,.19,2.948,.48,.28*p)
  }else{
    glow(0,0,2.59,1.21,.67*p)
    for(let j=0;j<3;j++){
      const a=t*.68+TAU*j/3
      glow(.24*cos(a),.28*sin(a),2.68+.37*sin(a*4),.47,.42*p)
    }
  }
  for(let n=0;n<163;n++){
    const f=(rand()+t*(.02+rand()*.088))%1
    const x=cx+S*((rand()-.5)*4.47+.074*sin(t*.74+n))
    const y=cy+S*(.45-4.78*f)
    const b=rand(),radius=D*(.3+.97*b*b)
    ctx.globalAlpha=sin(f*P)*(.28+rand()*.65)*(.79+.21*sin(t*3.33+n*2.1))
    ctx.fillStyle='#'+(b>.51?s.tint:s.light)
    if(n%9===0)mist(ctx,x,y,6*radius,6*radius,s.light,.21)
    ctx.fillRect(x,y,radius,(i===2?2.8:1.29)*radius)
  }
  ctx.restore()
}
function render(){
  ctx.clearRect(0,0,W,H)
  mistModels.gallery()
  for(let i=0;i<4;i++){
    if(cards[i].hidden)continue
    cameraFor(i);useMaterials(studies[i])
    towerStudy(i,t);lights(i)
  }
  flush()
}
function arrange(){
  D=Math.min(2,Math.max(1.3,devicePixelRatio),2340/innerWidth,2340/innerHeight)
  W=Math.round(innerWidth*D);H=Math.round(innerHeight*D)
  for(const c of [canvas,overlay,sky]){
    if(c.width!==W)c.width=W
    if(c.height!==H)c.height=H
  }
  rects=cards.map(c=>{
    const {x,y,width,height}=c.getBoundingClientRect()
    return {x:x*D,y:y*D,width:width*D,height:height*D,left:x*D,top:y*D}
  })
  bg.clearRect(0,0,W,H)
  for(let i=0;i<4;i++)if(!cards[i].hidden)stage(i)
  render()
}
function select(n){
  focusIndex=n
  const solo=n>=0
  grid.classList.toggle('focus',solo)
  cards.forEach((el,k)=>{
    el.hidden=solo&&k!==n
    switches.children[k].setAttribute('aria-pressed',String(n===k))
  })
  $('all').hidden=switches.hidden=!solo;serial.hidden=solo
  $('hint').textContent=solo?'拖动旋转　·　点塔返回':'左右拖动同步旋转　·　点塔放大'
  arrange()
}
function pauseSwitch(){
  $('pause').innerHTML=icon(paused?'M7 5v14l12-7Z':'M8 5v14M16 5v14')
  $('pause').setAttribute('aria-label',paused?'播放动画':'暂停动画')
}
$('pause').onclick=()=>{paused=!paused;pauseSwitch()}
$('angle').onclick=()=>{
  high=!high
  $('angle').querySelector('span').textContent=high?'近景视角':'战场视角'
  arrange()
}
$('all').onclick=()=>select(-1)
cards.forEach((el,i)=>{
  el.onpointerdown=e=>{
    if(pan||e.button!==0)return
    el.setPointerCapture(e.pointerId)
    pan={id:e.pointerId,x:e.clientX,start:rotation,moved:false}
  }
  el.onpointermove=e=>{
    if(pan?.id!==e.pointerId)return
    const dx=e.clientX-pan.x
    if(!pan.moved&&Math.abs(dx)<5)return
    pan.moved=true
    rotation=pan.start+dx*TAU/Math.max(300,el.offsetWidth)
    render()
  }
  el.onpointercancel=el.onlostpointercapture=e=>{if(pan?.id===e.pointerId)pan=null}
  el.onpointerup=e=>{
    if(pan?.id!==e.pointerId)return
    const click=!pan.moved
    pan=null
    if(click)select(focusIndex===i?-1:i)
  }
  el.onclick=e=>{if(!e.detail)select(focusIndex===i?-1:i)}
})
window.addEventListener('keydown',e=>{
  if(e.key==='Escape')select(-1)
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault()
    select((focusIndex<0?0:focusIndex+(e.key==='ArrowRight'?1:3))%4)
  }else if(/^[a-d]$/i.test(e.key))select(letters.indexOf(e.key.toUpperCase()))
})
function frame(ms){
  if(!paused&&!pan&&!document.hidden&&ms-last>32){
    t+=Math.min(.08,(ms-last)*.001);last=ms;render()
  }
  requestAnimationFrame(frame)
}
window.addEventListener('resize',arrange)
window.addEventListener('blur',()=>{pan=null})
pauseSwitch()
arrange()
requestAnimationFrame(frame)
