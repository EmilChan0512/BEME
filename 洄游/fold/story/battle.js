'use strict'
// The wave strip, forecast and cast clock read actual packs, units and timers.
// During a fight, changing the meters must not replace focused controls.
const Roster=(()=>{
 const units=['mage','rail','mortar']
 const {face,icon,titles}=Seals
 const paths=['bud','wing','crown']
 const rosette='<svg class="spark" viewBox="0 0 80 80"><use href="#star"/></svg>'
 const arrow='<svg viewBox="0 0 48 48"><path fill="currentColor" d="M13 5 42 24 13 43l6-19z"/><path fill="#fffbd9" d="M20 14 35 24 20 34l4-10z"/></svg>'
 let padList=[],lastHP=-1,action='',previousLeft=-1
 let lastBoss=-1,lastLock=-1
 function init(){
  $('pause').innerHTML=icon('pause')
  $('deal').innerHTML=icon('cards')
  $('recenter').innerHTML=icon('fit')
  $('sigil').innerHTML=face('crown')
  for(const id of units){
   const node=$(id)
   node.innerHTML=face(id)+'<span class="inscription"></span>'+(id==='mage'?'<b id="revive" hidden></b>':'')
   node.dataset.command=id
  }
  $('launch').dataset.command='launch'
 }
 function prepare(r,practice,rate){
  const plan=stage.phase==='plan'
  $('battle').classList.toggle('practice',practice)
  $('battle').classList.toggle('live',!plan)
  $('boss').hidden=true
  lastBoss=lastLock=-1
  $('speed').textContent=rate+'×'
  $('deal').hidden=!plan||!practice
  $('front').setAttribute('aria-label',practice?'试战':'第 '+(r.wave+1)+' 波，'+Crossing.waves[r.wave].title)
  $('course').innerHTML=(practice?[1]:[0,1,2]).map(n=>{
   const past=n<r.wave
   return '<span class="wave '+(past?'won':n===r.wave?'now':'later')+'">'+
    (past?icon('done'):face(paths[n]))+'<i></i></span>'
  }).join('')
  $('forecast').hidden=!plan
  const packs=Crossing.waves[r.wave].packs,types=[...new Set(packs.map(p=>p[1]))]
  $('forecast').innerHTML=types.map(k=>{
   const n=packs.reduce((sum,p)=>sum+(p[1]===k?p[2]:0),0)
   return '<span aria-label="'+foe[k].name+' '+n+'">'+face(k)+'<b>'+n+'</b></span>'
  }).join('')
  $('insignia').innerHTML=plan?arrow:rosette
  $('launch').setAttribute('aria-label',plan?(practice?'开始试战':'迎战第 '+(r.wave+1)+' 波'):'天穹星落。点按自动瞄准，拖动指定落点')
  for(const id of units){
   const u=$(id)
   const buffs=Crossing.keys.filter(k=>r.held.includes(k)&&Crossing.prizes[k].targets.includes(id))
   u.querySelector('.inscription').innerHTML=buffs.map(k=>icon(Crossing.prizes[k].stat)).join('')
   u.setAttribute('aria-label',titles[id]+(id==='mage'?'，选择驻点':plan?'，点击或拖动换防':'，查看射程'))
  }
  $('lifePanel').setAttribute('aria-valuemax',Crossing.capacity(r))
  $('health').parentNode.style.setProperty('--segments',Math.min(30,Crossing.capacity(r)))
  Rewards.belt(r)
  lastHP=-1;action='';previousLeft=-1
  tick(r)
 }
 function tick(r){
  const hp=stage.hp,plan=stage.phase==='plan'
  if(hp!==lastHP){
   if(lastHP>hp&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    $('lifePanel').animate([{filter:'brightness(1.8)',transform:'translateX(-5px)'},{transform:'translateX(3px)'},{transform:'none'}],310)
    $('shade').animate([{boxShadow:'inset 0 0 80px #ff4f386c'},{boxShadow:'inset 0 0 0 #ff4f3800'}],470)
   }
   const max=Crossing.capacity(r)
   $('life').innerHTML=hp+'<small> / '+max+'</small>'
   $('health').style.width=100*hp/max+'%'
   $('lifePanel').setAttribute('aria-valuenow',hp)
   $('lifePanel').classList.toggle('danger',hp<=max*.34)
   lastHP=hp
  }
  const left=plan?stage.lab.count:stage.queue.length+stage.enemies.length
  if(left!==previousLeft){
   $('remaining').style.setProperty('--portion',left/stage.lab.count)
   $('remaining').setAttribute('aria-label','余敌 '+left)
   previousLeft=left
  }
  // Give the last opponent the wave strip, without covering more play area.
  const boss=!plan&&r.wave===2&&stage.enemies.find(e=>e.k==='crown'&&e.hp>0)
  if(boss&&boss.hp!==lastBoss){
   const b=$('boss')
   if(b.hidden){
    b.hidden=false
    b.setAttribute('aria-valuemax',boss.max)
    $('announce').textContent='冠轮入场'
   }
   b.style.setProperty('--health',clamp(boss.hp/boss.max))
   b.setAttribute('aria-valuenow',Math.ceil(boss.hp))
   lastBoss=boss.hp
  }else if(!boss&&lastBoss>=0){
   lastBoss=-1
   $('boss').hidden=true
  }
  const h=stage.hero,lock=!plan&&!h.hp?Math.max(1,Math.ceil(h.lock-stage.t)):0
  if(lock!==lastLock){
   $('revive').textContent=lock||''
   $('revive').hidden=!lock
   $('mage').classList.toggle('fallen',!!lock)
   $('mage').setAttribute('aria-label',lock?'法师，'+lock+' 秒后复起':'法师，选择驻点')
   if(lock===0&&lastLock>0)announce('mage')
   lastLock=lock
  }
  const wait=plan?0:Math.max(0,stage.hero.ready.nova-stage.t)
  const duration=stage.stats.heroCasts?.nova?Heroes.profile(stage).skills.nova.cooldown:4
  const state=plan?'go':Crossing.invoking(stage)?'casting':Crossing.ready(stage)?'ready':'waiting'
  const b=$('launch')
  if(state!==action){
   if(state==='ready')$('announce').textContent='天穹星落就绪'
   b.dataset.state=action=state
   b.setAttribute('aria-disabled',state==='casting'||state==='waiting')
  }
  const text=lock?'':wait?String(Math.ceil(wait)):''
  if($('countdown').textContent!==text)$('countdown').textContent=text
  b.style.setProperty('--ready',(state==='casting'?0:clamp(1-wait/duration))*360+'deg')
 }
 function select(r,k){
  for(const id of units){
   $(id).classList.toggle('active',id===k)
   $(id).setAttribute('aria-pressed',id===k)
  }
  const root=$('pads')
  root.replaceChildren();padList=[]
  if(stage.phase!=='plan')return
  const placing=k==='rail'||k==='mortar'
  for(const i of Crossing.sites){
   const unit=r.rail===i?'rail':r.mortar===i?'mortar':''
   if(!placing&&!unit)continue
   const b=document.createElement('button')
   b.className='site'+(unit?' occupied':'')+(placing?' lit':'')+(k&&unit===k?' origin':'')
   b.dataset.tile=i
   if(unit)b.dataset.command=unit
   if(placing)b.innerHTML=icon(k===unit?'done':unit?'swap':'more')
   b.setAttribute('aria-label',placing?'移到塔位 '+(i+1):'调动'+titles[unit])
   b.onclick=e=>{if(!e.detail)Game.tile(i)}
   root.append(b)
   padList.push({b,i,unit})
  }
  projectUI()
 }
 function projectUI(){
  if(stage.phase!=='plan')return
  for(const {b,i,unit} of padList){
   const [x,y]=screenPt(stage.field.pads[i],unit?1.08:.06)
   b.style.left=x+'px';b.style.top=y+'px'
   b.hidden=x<2||x>W-2||y<2||y>H-2
  }
 }
 function near(x,y){
  let best=Math.max(30,S*1.54),index=-1
  for(const {b,i,unit} of padList){
   const pos=screenPt(stage.field.pads[i],unit?.84:0)
   const d=Math.hypot(x-pos[0],y-pos[1])
   if(!b.hidden&&d<best){best=d;index=i}
  }
  return index
 }
 function focus(i){
  for(const q of padList)q.b.classList.toggle('hot',i===q.i)
 }
 function announce(id){
  const n=$(id)
  if(n&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   n.animate([{filter:'brightness(1.55)',scale:'1.15'},{filter:'brightness(1)',scale:'1'}],370)
 }
 return {init,prepare,tick,select,projectUI,near,focus,announce}
})()
