'use strict'
// Settlement has a short, non-interactive flourish. The outcome and any
// pending hand are saved before the next frame, even if the tab is closed.
const Interlude=(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const screen=$('curtain'),buttons=$('dialogActions')
 const star='<svg aria-hidden="true"><use href="#star"/></svg>'
 let echo=null
 function stars(count){
  return '<div class="laurel" role="img" aria-label="'+count+' 星">'+[2,1,3].map(n=>
   '<i class="'+(n<=count?'lit':'')+'" style="--n:'+n+'">'+star+'</i>').join('')+'</div>'
 }
 function record(value){
  const valid=Number.isInteger(value)&&value>0&&value<4
  $('record').hidden=!valid
  $('record').innerHTML=valid?stars(value):''
 }
 function grade(run,s){
  const cap=Crossing.capacity(run)
  return !s.hp?0:s.hp===cap?3:s.hp>=Math.ceil(cap/2)?2:1
 }
 function summary(run,s,practice){
  const wins=run.kills+s.stats.killed,cap=Crossing.capacity(run)
  const score=s.hp&&!practice?stars(grade(run,s)):''
  const stats='<div class="score"><span aria-label="击败 '+wins+'">'+Seals.icon('fallen')+wins+
   '</span><span aria-label="星核耐久 '+s.hp+' / '+cap+'">'+Seals.icon('health')+s.hp+'<small> / '+cap+'</small></span></div>'
  const medals=Crossing.keys.filter(id=>run.held.includes(id)).map(id=>{
   const n=Crossing.rank(run,id)
   return '<div class="relic" aria-label="'+Crossing.prizes[id].name+' × '+n+'">'+Rewards.picture(id)+(n>1?'<b>×'+n+'</b>':'')+'</div>'
  }).join('')
  return score+stats+(medals?'<div class="spoils">'+medals+'</div>':'')
 }
 function open({title,label,msg,mode,actions,close}){
  $('sound').inert=$('battle').inert=true
  screen.dataset.mode=mode
  screen.hidden=false
  screen.scrollTop=0
  $('badge').innerHTML=mode==='won'||mode==='lost'?'<i></i>':mode==='bag'?Seals.icon('cards'):star
  $('dialogKicker').textContent=label
  $('dialogTitle').textContent=title
  $('message').innerHTML=msg
  $('mixer').hidden=mode!=='pause'
  buttons.replaceChildren()
  for(const [label,go] of actions){
   const b=document.createElement('button')
   if(!buttons.children.length)b.className='primary'
   b.textContent=label
   b.onclick=()=>{
    if(screen.hidden||b.parentNode!==buttons)return
    $('sound').inert=$('battle').inert=false
    screen.hidden=true
    close();go()
   }
   buttons.append(b)
  }
  buttons.firstChild.focus({preventScroll:true})
 }
 function settle(s,go){
  if(reduced.matches){go();return}
  echo={time:0,go,win:!!s.hp}
  $('battle').inert=true
  $('battle').classList.add('settled')
  $('battle').classList.toggle('breach',!s.hp)
  const current=$('course').querySelector('.now')
  if(s.hp&&current){
   current.classList.add('won')
   current.innerHTML=Seals.icon('done')
  }
  Chimes.audition(s.hp?'ready':'loss')
 }
 function frame(sec){
  const a=echo
  a.time+=sec
  const t=clamp(a.time/.72)
  if(t>=1){
   echo=null
   $('battle').inert=false
   $('battle').classList.remove('settled','breach')
   a.go()
   return
  }
  // The star disperses around its actual position, even in portrait.
  const [x,y]=screenPt(stage.goal)
  const r=S*(.4+3.8*(1-(1-t)**3))
  const col=a.win?'#affbff':'#ff8877'
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=sin(t*Math.PI)
  ellipse2d([x,y],r,r,a.win?'#a1f9ff87':'#ff76427d',null,2)
  Firmament.flare([x,y],2.7*S,col,.86)
  for(let i=0;i<40;i++){
   const angle=i*2.4
   const reach=r*(.63+(i%11)*.1)
   const p=[x+cos(angle)*reach,y+sin(angle)*reach+(a.win?-1.7:2)*S*t*t]
   Firmament.compass(p,Math.min(6,S*.13)*(i%3+1)*.54,i%3?col:'#ffdb97',4,angle+t)
  }
  ctx.restore()
 }
 return {open,summary,grade,record,settle,frame,active:()=>!!echo}
})()
