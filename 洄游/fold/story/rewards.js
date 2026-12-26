'use strict'
const Rewards=(()=>{
 const C=Crossing,box=$('rewards'),hand=$('hand'),toolbar=$('testActions')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const value=(id,n)=>(n>0?'+':'')+n+C.prizes[id].unit
 const picture=id=>{
  const custom=presentation.reward?.(id)
  if(custom!=null)return custom
  const i=C.keys.indexOf(id)
  return '<span class="art" aria-hidden="true" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*94+'%"></span>'
 }
 const owned=r=>C.keys.filter(k=>r.held.includes(k))
 const stat=(p,n)=>'<span class="stat">'+Seals.icon(p.stat)+'<strong>+'+n+(p.unit==='%'?'%':'')+'</strong></span>'
 const targets=p=>'<span class="recipients">'+p.targets.map(Seals.face).join('')+'</span>'
 function inventory(r){
  return owned(r).map(id=>{
   const p=C.prizes[id]
   return '<div class="item" style="--accent:'+p.color+'">'+picture(id)+targets(p)+stat(p,C.bonus(r,id))+
    '<span class="sr">'+p.name+'，'+p.label+'</span></div>'
  }).join('')
 }
 function belt(r){
  const visible=r.held.slice(-2)
  $('bag').innerHTML=[0,1].map(i=>'<span class="relic">'+(visible[i]?picture(visible[i]):'<svg><use href="#star"/></svg>')+'</span>').join('')+
   '<b class="'+(r.held.length>2?'':'sr')+'">× '+r.held.length+'</b>'
  $('bag').disabled=!r.held.length
  $('bag').setAttribute('aria-label','本局强化 '+r.held.length+' 件')
 }
 function card(r,id,i,practice){
  const p=C.prizes[id],before=C.bonus(r,id)
  const detail=p.name+'，'+p.label+' '+value(id,p.step)+(before?'，叠加后 '+value(id,before+p.step):'')
  const note=practice?'<span class="annotation"><b>'+p.name+'</b>'+p.label+' '+value(id,p.step)+'</span>':''
  return '<div class="deal" style="--i:'+i+';--accent:'+p.color+'">'+
   '<button class="card" data-id="'+id+'" aria-label="'+detail+'" aria-keyshortcuts="'+(i+1)+'">'+
    '<span class="arch"><span class="orbit"></span><span class="prize">'+picture(id)+'</span>'+
    '<span class="divider"></span>'+stat(p,p.step)+targets(p)+
    '<span class="jewel"></span>'+note+'</span></button></div>'
 }
 let picking=false,session
 function open({run,practice,onClaim,onReturn}){
  session={run,practice,onClaim,onReturn}
  box.hidden=false
  $('battle').inert=true
  $('sound').inert=true
  toolbar.hidden=!practice
  $('explain').setAttribute('aria-pressed','false')
  box.classList.remove('annotated')
  picking=false
  show()
 }
 function show(){
  const {run,practice}=session
  $('choiceTip').textContent='三选一，本局持续生效，可叠加。可按 1 到 3 选择。'
  hand.innerHTML=C.deal(run).map((k,i)=>card(run,k,i,practice)).join('')
  hand.className=''
  hand.querySelector('button').focus({preventScroll:true})
  Chimes.audition('flip')
 }
 function close(){
  box.hidden=true
  hand.replaceChildren()
  $('battle').inert=false
  $('sound').inert=false
  session=null
 }
 function claimSpark(origin){
  for(let j=0;j<24;j++){
   const spark=document.createElement('i')
   spark.className='glint'
   origin.append(spark)
   const angle=j*TAU/24,reach=origin.clientWidth*(.55+(j%4)*.093)
   spark.animate([{opacity:0},{opacity:1,offset:.15},{opacity:0,transform:'translate('+cos(angle)*reach+'px,'+sin(angle)*reach+'px) rotate(135deg) scale(.3)'}],
    {duration:510+j%4*55,easing:'ease-out'})
  }
 }
 // Deliver the actual relic to the recipients printed on the seal.
 function fly(el,id){
  const art=el.querySelector('.art'),a=art.getBoundingClientRect()
  const size=a.width
  for(const unit of C.prizes[id].targets){
   const point=unit==='mage'?stage.hero:unit==='core'?stage.goal:Bridge.on(stage,unit)
   const [u,v]=screenPt(point,unit==='core'?0:1.4)
   const x=u-a.left-size/2,y=v-a.top-size/2
   const spark=art.cloneNode()
   document.body.append(spark)
   Object.assign(spark.style,{position:'fixed',top:a.top+'px',left:a.left+'px',width:size+'px',height:size+'px',zIndex:30,pointerEvents:'none'})
   spark.animate([
    {transform:'scale(1)',opacity:1},
    {transform:'translate('+x*.42+'px,'+(y*.42-58)+'px) scale(.78)',offset:.42},
    {transform:'translate('+x+'px,'+y+'px) scale(.27)',filter:'brightness(1.8)',opacity:1}
   ],{duration:515,easing:'cubic-bezier(.48,0,.17,1)'}).onfinish=()=>spark.remove()
  }
 }
 function pick(i){
  const el=hand.children[i],id=el?.querySelector('button')?.dataset.id
  if(!session||!el||picking||!C.claim(session.run,id))return
  picking=true
  const {run,onClaim}=session
  // Commit first, so that closing the tab during the flight cannot reroll.
  const finish=onClaim(id)
  Chimes.audition('pick',i)
  el.classList.add('chosen')
  hand.className='picked'
  $('choiceTip').textContent='已获得'+C.prizes[id].name+'，'+C.prizes[id].label+' '+value(id,C.bonus(run,id))
  for(const button of box.querySelectorAll('button'))button.setAttribute('aria-disabled','true')
  if(!reduced.matches)claimSpark(el.querySelector('.prize'))
  setTimeout(()=>{
   if(!reduced.matches)fly(el,id)
   box.classList.add('leaving')
   setTimeout(()=>{
    box.classList.remove('leaving')
    for(const button of box.querySelectorAll('button'))button.removeAttribute('aria-disabled')
    close()
    finish()
    if(!reduced.matches)$('bag').animate([{filter:'brightness(3)'},{filter:'brightness(1)'}],450)
   },reduced.matches?0:510)
  },reduced.matches?180:535)
 }
 for(const [id,glyph] of Object.entries({redeal:'refresh',shuffle:'shuffle',explain:'info',leave:'back'}))$(id).innerHTML=Seals.icon(glyph)
 hand.onclick=e=>{
  const el=e.target.closest('button')?.parentNode
  if(el)pick([...hand.children].indexOf(el))
 }
 hand.onkeydown=e=>{
  const i=[...hand.querySelectorAll('button')].indexOf(document.activeElement)
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault()
  const n=(i+(['ArrowLeft','ArrowUp'].includes(e.key)?2:1))%3
  hand.children[n].querySelector('button').focus()
 }
 $('redeal').onclick=()=>{if(!picking)show()}
 $('shuffle').onclick=()=>{
  if(picking)return
  const {run}=session,old=run.offer
  run.offer=null
  C.deal(run)
  if(run.offer.every(k=>old.includes(k)))run.offer[2]=C.keys.find(k=>!old.includes(k))
  show()
 }
 $('explain').onclick=()=>{
  if(!picking)$('explain').setAttribute('aria-pressed',box.classList.toggle('annotated'))
 }
 $('leave').onclick=()=>{
  if(picking)return
  const back=session.onReturn
  close();back()
 }
 return {open,pick,belt,inventory,picture}
})()
