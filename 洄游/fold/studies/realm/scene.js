'use strict'
const prefKey='fold.realm.study.v1'
let selected=-1
try{
  const v=localStorage.getItem(prefKey)
  if(['0','1','2','3','4'].includes(v))selected=+v
}catch{}
let which=selected<0?4:selected
let mono=false,topDown=false,clean=false,clock=.34,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
let bed,hue,aux,enemy,paints={},lastTime=0
const asIcon=(path)=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
const ids='ABCDE',buttons=realms.map((realm,k)=>{
  const b=document.createElement('button')
  b.dataset.theme=ids[k]
  b.style.setProperty('--color','#'+realm.inks[1])
  b.innerHTML='<i>'+ids[k]+'</i>'+studies[k].name
  b.onclick=()=>changeRealm(k)
  $('themes').appendChild(b)
  return b
})
function updatePick(){
  buttons.forEach((b,i)=>{
    b.classList.toggle('preferred',i===selected)
    b.setAttribute('aria-pressed',String(which===i))
  })
  const yes=which===selected
  $('pick').setAttribute('aria-pressed',String(yes))
  $('pick').innerHTML=asIcon(yes?'m4 12 5 5L20 6':'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z')+
    (yes?'已选 '+ids[which]+' · '+studies[which].name:'标为首选')
}
function changeRealm(n){
  which=n
  const realm=realms[n]
  ;[bed,hue,aux,enemy]=realm.inks
  for(const [i,role] of ['bed','main','secondary','enemy'].entries())document.documentElement.style.setProperty('--'+role,'#'+realm.inks[i])
  $('place').textContent=realm.place
  $('sigil').innerHTML='<path d="'+realm.sigil+'"/>'
  $('letter').textContent=ids[n]+'　/　'+realm.title
  $('idx').textContent='0'+(n+1)+'　—　05'
  $('title').innerHTML=studies[n].name+'<span>'+realm.kind+'</span>'
  $('story').textContent=realm.feel
  $('palette').innerHTML=roles.map((role,k)=>'<div class="swatch"><i style="--tone:#'+realm.inks[k]+'"></i><b>'+realm.names[k]+'</b><span>'+role+'</span><code>#'+realm.inks[k]+'</code></div>').join('')
  $('traits').innerHTML=['造型','地貌','光效'].map((k,i)=>'<dt>'+k+'</dt><dd>'+[realm.structure,realm.land,realm.motion][i]+'</dd>').join('')
  updatePick();setColors();arrange()
}
function setColors(){
  useMaterials(studies[which])
  for(const f of ['saw','main','hero','ally','rim','enemy'])paints[f]=swatchFor(which,f)
  $('mix').setAttribute('aria-pressed',String(mono))
  $('mix').innerHTML=asIcon('M8 4a8 8 0 1 0 8 0M12 7v14M5 10a7 7 0 0 1 14 0')+(mono?'恢复双色':'同色对照')
  document.querySelector('.legend').innerHTML=['主攻','支援','来敌'].map((v,i)=>'<span><i></i>'+v+'</span>').join('')+(mono?'　同色预览':'')
  document.querySelector('.legend').style.setProperty('--secondary','#'+(mono?hue:aux))
}
function toolsView(){
  $('angle').setAttribute('aria-pressed',String(topDown))
  $('angle').innerHTML=asIcon('M2 9l10-6 10 6-10 6zM2 14l10 6 10-6')+(topDown?'近景':'俯视')
  $('freeze').innerHTML=asIcon(paused?'M7 4v16l12-8Z':'M8 5v14M16 5v14')
  $('freeze').setAttribute('aria-label',paused?'播放':'暂停')
  $('hud').innerHTML=asIcon('M3 10V4h6m6 0h6v6M3 15v5h6m6 0h6v-5M9 12h6')+(clean?'显示界面':'净景')
  $('hud').setAttribute('aria-pressed',String(clean))
  $('meters').hidden=clean
}
$('pick').onclick=()=>{
  selected=selected===which?-1:which
  try{
    if(selected>=0)localStorage.setItem(prefKey,String(which))
    else localStorage.removeItem(prefKey)
  }catch{$('pick').title='浏览器限制本地存储，首选仅本页有效'}
  updatePick()
}
$('mix').onclick=()=>{mono=!mono;setColors();drawScene()}
$('freeze').onclick=()=>{paused=!paused;toolsView()}
$('angle').onclick=()=>{topDown=!topDown;toolsView();arrange()}
$('hud').onclick=()=>{clean=!clean;toolsView()}
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const k=ids.indexOf(e.key.toUpperCase())
  if(k>=0)changeRealm(k)
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault()
    changeRealm((which+(e.key==='ArrowLeft'?4:1))%5)
  }
})
function arrange(){
  const r=$('scene').getBoundingClientRect()
  D=Math.min(gl?Math.max(1.6,devicePixelRatio):1.1,2.5,2000/r.width,1580/r.height)
  W=Math.max(1,Math.round(r.width*D))
  H=Math.max(1,Math.round(r.height*D))
  for(const c of [scenery,canvas,overlay]){
    if(c.width!==W)c.width=W
    if(c.height!==H)c.height=H
  }
  A=1;B=0;C=topDown?.805:.529;V=Math.sqrt(1-C*C)
  S=Math.min(W/16.18,H/(topDown?13.78:10.77))*(topDown?.87:1)
  cx=W*.469;cy=H*(topDown?.505:.53)
  drawGround()
  drawScene()
}
function rainfall(t){
  const c=ctx,rand=seeded(5927)
  const rain=mono?hue:aux
  const [x,y]=seats[2]
  const [a,b]=project(x-.492,y,1.58+.05*sin(t*2.4))
  for(let i=0;i<231;i++){
    const f=(rand()+t*(.54+rand()*.44))%1
    const u=rand()*(W+S)-f*S,v=f*H
    const length=S*(.07+rand()**2*.35)
    if(Math.abs(u-a)<S*1.27&&v>b&&v<b+S*(V*1.7+C))continue
    path(c,[[u,v],[u+.11*length,v-length]],lit(i%5?hue:rain,rand()*.28+.065),.015*S)
  }
  for(let i=0;i<36;i++){
    const [u,v]=polar(i*2.4,1.56+rand()*4.5)
    const k=(t*.94+rand())%1
    ringLine(c,...project(x-.49+u,y+v),k*S*.236,k*S*C*.236,lit(rain,.36*(1-k)),.016*S)
  }
  for(const side of [-1,1]){
    const f=(t*1.07+(side+1)*.23)%1
    const x=a+side*1.16*S,y=b+side*.177*V*S
    const drop=(V*(1.58-side*.177)+C*.295)*S
    if(f<.7){
      const k=f/.7
      pool(c,x,y+drop*k*k,.047*S,(.049+.084*k)*S,rain,.96)
    }else{
      const k=(f-.7)/.3
      ringLine(c,x,y+drop,S*.39*k,S*C*.39*k,lit(rain,.76*(1-k)),S*.024)
    }
  }
  // The large bubbles drift at the sides, clear of the play space.
  for(let i=0;i<47;i++){
    const r=(i<9?.21+rand()*.32:.031+rand()**3*.164)*S
    const f=(rand()+(.013+.029*rand())*t)%1
    const u=(i<9?i%2?.035+rand()*.088:.92+rand()*.066:rand())*W+S*.111*sin(i+t*.71)
    const v=(1-f)*(H+2*r)-r
    const tone=i%3?hue:rain
    const film=c.createRadialGradient(u,v,0,u,v,r)
    film.addColorStop(0,lit(hue,.051))
    film.addColorStop(.7,lit(tone,.078))
    film.addColorStop(1,lit(tone,.31))
    c.beginPath();c.arc(u,v,r,0,TAU);c.fillStyle=film;c.fill()
    ringLine(c,u,v,r,r,lit(tone,.51),S*.012)
    ringLine(c,u,v,r*.86,r*.86,lit('ffffff',.69),r*.082,3.59,4.3)
    ringLine(c,u,v,r*.92,r*.92,lit(rain,.64),r*.059,.32,1.53)
    pool(c,u-r*.54,v-r*.632,r*.31,r*.26,'fff9ff',.83)
    pool(c,u+r*.31,v+r*.61,r*.45,r*.37,hue,.46)
  }
}
function streaks(t){
  const c=ctx
  const aid=mono?hue:aux
  const glow=(x,y,z,k,tone,v)=>pool(c,...project(x,y,z),k*S,k*S,tone,v)
  c.save();c.globalCompositeOperation='lighter'
  const pulse=.5+.5*sin(t*(which===1?4:1.7))
  glow(0,0,1.56,1.39,hue,.32+.18*pulse)
  const spot=(i,...rest)=>glow(seats[i][0],seats[i][1],...rest)
  spot(0,2.27,1.41,hue,.19+.133*pulse)
  spot(2,2.114,1.06,aid,.33)
  spot(3,1.91,1.01,aid,.224)
  spot(1,2.047,.864,hue,.178)
  for(let j=0;j<patrols.length;j++){
    const p=patrols[j],[x,y]=idle(p,t)
    const nest=p[2]==='nest'
    glow(x,y,p[2]==='wing'?1.79:nest?1.39:.46,nest?2.25:.84,enemy,nest?.32:.19)
    if(nest)glow(x,y,2.381,.894,enemy,.33)
  }
  for(let i=0;i<3;i++){
    const [x,y]=project(seats[0][0],seats[0][1],.668)
    const a=t*.62+1.03-.215+i*TAU/3-Q
    if(sin(a-.41)>.013)ringLine(c,x,y,S*1.589,S*C*1.589,lit(hue,.66),.022*S,a-.83,a-.19)
  }
  const energy=(from,to,f,tone)=>{
    const [x,y]=project(...from),[u,v]=project(...to)
    const point=j=>[mix(x,u,j),mix(y,v,j)-sin(j*P)*S*.27]
    if(f<.78){
      const q=f/.78
      for(let k=0;k<8;k++){
        const n=Math.max(0,q-.042*k),end=Math.max(0,n-.043)
        path(c,[point(end),point(n)],lit(tone,.85-k*.099),S*(.052-.0042*k))
      }
      pool(c,...point(q),.315*S,.315*S,tone,.68)
      pool(c,...point(q),.075*S,.075*S,'fffeea',.94)
    }else{
      const k=(f-.78)/.22
      const rand=seeded(211)
      pool(c,u,v,.83*S,.83*S,tone,.75*(1-k))
      for(let j=0;j<17;j++){
        const a=TAU*rand()
        const l=S*rand()*(.16+k*.824)
        const dx=l*cos(a),dy=l*sin(a)+(which===3?-1:which===2?.85:0)*k*k*S*.56
        path(c,[[u+dx*.76,v+dy*.75],[u+dx,v+dy]],lit(which===1?enemy:tone,.89*(1-k)),S*.032)
      }
      if(!which)for(const j of [0,1])path(c,[[u-(1-j)*S*.53,v-j*S*.6],[u+(1-j)*S*.53,v+j*S*.6]],lit(tone,1-k),S*.028)
    }
  }
  energy([seats[1][0]+1.37,seats[1][1]-.26,2.17],[...idle(patrols[0],t),.95],(t*.665+.139)%1,hue)
  energy([seats[3][0],seats[3][1],1.79],[...idle(patrols[6],t),1.62],(t*.522+.61)%1,aid)
  const rand=seeded(677)
  for(let i=0;i<179;i++){
    const f=(t*(.022+rand()*.08)+rand())%1
    const x=rand()*W+.162*S*sin(i+t*.81),y=H*(1-f)
    const radius=rand()**3*S*.023+D*.19
    const tone=i%4===1?aid:hue
    if(i%7===0)pool(c,x,y,radius*4,radius*4,tone,sin(P*f)*.34)
    c.fillStyle=lit(tone,sin(f*P)*(.24+rand()*.52))
    c.fillRect(x,y,radius,radius*(which===2?2.34:1.27))
  }
  if(which===4)rainfall(t)
  if(which>=3)for(const [x,y,r] of seats.slice(0,6)){
    const d=(.21*t+x*.67+17)%1
    ringLine(c,...project(x,y),S*r*(1+d),S*C*r*(1+d),lit(hue,(1-d)*.37),.012*S)
  }
  c.restore()
}
function drawScene(){
  ctx.clearRect(0,0,W,H)
  mistModels.gallery()
  drawMiniatures(clock)
  flush()
  streaks(clock)
}
function advance(ms){
  if(!document.hidden&&!paused&&ms-lastTime>(gl?33:67)){
    clock+=Math.min(.079,(ms-lastTime)*.001)
    lastTime=ms
    drawScene()
  }
  requestAnimationFrame(advance)
}
toolsView()
changeRealm(which)
new ResizeObserver(arrange).observe($('scene'))
requestAnimationFrame(advance)
