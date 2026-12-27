'use strict'
// Adapter for the shared battle renderer. No developer panels, storage or
// campaign dialogue are mounted by this entry point.
const slot={settings:{muted:false}}
let audioContext
function wakeAudio(){
 if(Chimes.settings.mute)return
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 try{
  audioContext??=new Audio()
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{})
 }catch{}
}
Pile.arena.architecture=CrossingArchitecture
let stage,hold=null,lastDraw=-1e3
const LabInspect={current:()=>null,mark(){}}
const HeroDesk={aiming:()=>false,signature:{mage:'nova'}}
const Studio={showing:()=>false,clock:(_,t)=>t}
const arenaUI={objective(s,t){
 const {x,y}=s.goal,base=at(x,y,.22)
 for(const [z,w,col] of [[0,2.34,'dark'],[.18,2.22,'gold'],[.28,2.04,'blue'],[.44,1.61,'gold']])
  disc(joint(base,0,0,z),w,w,.22,col,8,.91)
 for(let i=0;i<6;i++){
  const m=joint(base,0,0,0,i*TAU/6)
  box(joint(m,.92,0,.77,0,.17),.28,.32,1.14,'gold',.45)
  diamond(joint(m,1,0,1.42),.24,.45,'glow')
 }
 const center=joint(base,0,0,1.73+.16*sin(t*2),t*.68)
 diamond(center,1.47,2.55,s.pain>0?'red':'glass')
 for(let j=0;j<2;j++){
  const m=joint(center,0,0,0,0,j?.82:-.82)
  for(let i=0;i<24;i++){
   const rim=joint(m,0,0,0,i*TAU/24)
   box(joint(rim,1.13,0,0),.059,.31,.066,'gold')
   if(i%6===0)diamond(joint(rim,1.13,0,0),.21,.33,'glow')
  }
 }
}}
const LabUI={
 bounds:()=>({left:8,top:H<500?46:W<650?112:84,bottom:H<500?50:W<650?164:108}),
 rangeTower:()=>Orders.rangeTower(Game.selected),
 heroTab:()=>Game.selected==='mage'
}
const Game=(()=>{
 const prefix=typeof FoldProfile==='undefined'?'fold.crossing.v1.':FoldProfile
 const key=prefix+'save',seen=prefix+'seen',guided=prefix+'guided'
 const record=prefix+'stars',memory=new Map()
 const parts=['cinema','home','battle'],screen=id=>!$(id).hidden
 const ui={selected:''}
 let blessing=null
 let run,practice=false,rate=1,paused=false,previous=0,debt=0,idle=0,cinemaTime=0,holdShot=false
 const blocked=()=>screen('rewards')||screen('curtain')
 function load(id){
  if(memory.has(id))return memory.get(id)
  try{return JSON.parse(localStorage.getItem(id))}catch{return null}
 }
 function save(id,value){
  try{
   if(value)localStorage.setItem(id,JSON.stringify(value));else localStorage.removeItem(id)
   memory.delete(id)
  }catch{memory.set(id,value?JSON.parse(JSON.stringify(value)):null)}
 }
 function checkpoint(){if(!practice)save(key,run)}
 function scene(id){
  Premiere.finish()
  for(const p of parts)$(p).hidden=p!==id
  $('shade').hidden=id!=='battle'
  document.body.dataset.screen=id
  paused=false;previous=0;debt=0;lastDraw=-1e3;ui.selected=''
  Chimes.hush()
  syncAudio()
 }
 function home(){
  scene('home')
  if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  const r=load(key)
  Interlude.record(load(record))
  $('enter').textContent=Crossing.valid(r)?'继续守桥　·　第 '+(r.wave+1)+' 波':'进入第一关'
 }
 function start(test,arrival=false){
  practice=test
  const prior=load(key)
  run=!practice&&Crossing.valid(prior)?prior:Crossing.fresh()
  if(practice)run.wave=1
  rate=1
  scene('battle');prepare()
  if(!practice&&!run.offer&&!run.wave&&!load(guided))Orders.guide(()=>save(guided,true))
  if(practice||run.offer)reward()
  else if(arrival){
   if(!Crossing.valid(prior))Premiere.arrive()
   Chimes.audition('focus')
  }
 }
 function active(){return screen('battle')&&!blocked()&&!paused&&!Interlude.active()}
 function prepare(keepCamera=false){
  Premiere.finish()
  Orders.cancel()
  stage=Crossing.prepare(run)
  Accents.reset(stage,run)
  ui.selected='';blessing=null;debt=0;lastDraw=-1e3
  Lens.fit(keepCamera!==true)
  Roster.prepare(run,practice,rate)
  Roster.select(run,'')
  draw()
 }
 function perform(point){
  if(!active())return
  Premiere.finish()
  if(stage.phase==='plan'){
   Orders.dismiss()
   if(!Crossing.begin(stage,run))return
   checkpoint()
   Chimes.audition('start');previous=0
   Roster.prepare(run,practice,rate)
   select('',false)
  }else if(Crossing.cast(stage,point)){
   Roster.announce('launch')
   Roster.tick(run)
  }
 }
 function reward(){
  Orders.cancel()
  Crossing.deal(run)
  checkpoint()
  Rewards.open({run,practice,
   onReturn:home,onClaim(id){
    if(!practice)run.wave++
    checkpoint()
    prepare()
    return ()=>{
     if(!matchMedia('(prefers-reduced-motion:reduce)').matches)blessing={prize:Crossing.prizes[id],start:idle}
     $('launch').focus({preventScroll:true})
    }
   }})
 }
 function dialog(title,msg,actions,mode='menu'){
  Premiere.finish()
  Orders.cancel();paused=true;Chimes.hush()
  const label=practice?'奖励演武':(presentation.title||'星环渡')+'　·　第 '+(run.wave+1)+' 波'
  Interlude.open({title,mode,msg,actions,label,
   close(){paused=false;previous=0;lastDraw=-1e3}})
 }
 function reset(){
  run=Crossing.fresh()
  if(practice)run.wave=1
  checkpoint();prepare()
 }
 function defaults(){
  const {x,y,rail,mortar}=Crossing.fresh()
  Object.assign(run,{x,y,rail,mortar})
  checkpoint();prepare()
 }
 function confirmReset(back){
  dialog('重新开始？','将清空本局波次和强化。',[['保留进度',back],['重新开始',reset]])
 }
 function pause(){
  if(!active())return
  const actions=[['继续',()=>{}],['本波重布',prepare]]
  if(practice)actions.push(['清空强化',reset])
  else actions.push(['重开第一关',()=>confirmReset(pause)])
  actions.push(['返回标题',home])
  dialog('暂停','',actions,'pause')
  Chimes.audition('pause')
 }
 function recap(){
  const win=stage.phase==='won'
  const actions=practice?[['再抽一次',()=>{prepare();reward()}],['调整布防',prepare],['清空强化',reset]]:
   win?[['再战一次',reset]]:[['本波重布',prepare],['恢复初始阵型',defaults],['重开第一关',()=>confirmReset(recap)]]
  actions.push(['返回标题',home])
  dialog(win?'守桥成功':'星核破碎',Interlude.summary(run,stage,practice),actions,win?'won':'lost')
 }
 function result(){
  Chimes.hush();Orders.cancel()
  const win=stage.phase==='won'
  if(!practice&&win&&run.wave<Crossing.waves.length-1){
   run.kills+=stage.stats.killed;run.hp=stage.hp
   run.x=stage.hero.home.x;run.y=stage.hero.home.y
   Crossing.deal(run)
   checkpoint()
   Interlude.settle(stage,reward);return
  }
  if(win&&!practice){
   const prior=load(record)
   save(record,Math.max(Number.isInteger(prior)&&prior<=3?prior:0,Interlude.grade(run,stage)))
   save(key,null)
  }
  Interlude.settle(stage,()=>{
   recap()
   if(win)Chimes.audition('win')
   else if(matchMedia('(prefers-reduced-motion:reduce)').matches)Chimes.audition('loss')
  })
 }
 function select(k,toggle=true){
  Orders.dismiss()
  Premiere.finish()
  ui.selected=toggle&&ui.selected===k?'':k
  Roster.select(run,ui.selected);lastDraw=-1e3
 }
 function tile(i){
  if(!active()||stage.phase!=='plan')return
  const k=ui.selected
  if(k!=='rail'&&k!=='mortar'){
   if(i===run.rail||i===run.mortar)select(i===run.rail?'rail':'mortar')
   return
  }
  if(i===run[k]){select('',false);return}
  const prior=run[k]
  if(!Crossing.move(run,k,i))return
  checkpoint();prepare(true)
  Orders.place(stage.field.pads[prior],stage.field.pads[i])
  Roster.announce(k)
  Chimes.audition('equip',Bridge.on(stage,k))
 }
 function order(p){
  if(!active()||Crossing.invoking(stage)||!Heroes.order(stage,p.x,p.y))return
  Orders.dismiss()
  if(stage.phase==='plan'){run.x=p.x;run.y=p.y;checkpoint()}
  select('',false);Roster.announce('mage');Chimes.audition('mark',p)
 }
 function toggleAudio(){
  const mute=Chimes.settings.mute||!Chimes.settings.master||screen('cinema')&&!audioContext
  if(!Chimes.settings.master)Chimes.change('master',65)
  Chimes.change('mute',!mute)
  if(!Chimes.settings.mute)Chimes.audition('tap')
  syncAudio()
 }
 function syncAudio(){
  const mute=Chimes.settings.mute||!Chimes.settings.master||screen('cinema')&&!audioContext
  for(const b of [$('sound'),$('modalSound')]){
   b.setAttribute('aria-label',mute?'开启声音':'静音')
   b.setAttribute('aria-pressed',mute)
   b.innerHTML=Seals.icon(mute?'mute':'sound')
  }
  $('loudness').value=Chimes.settings.master
 }
 $('loudness').oninput=e=>{
  Chimes.change('master',e.target.valueAsNumber)
  if(Chimes.settings.mute)Chimes.change('mute',false)
  syncAudio()
 }
 $('loudness').onchange=()=>Chimes.audition('tap')
 $('modalSound').onclick=toggleAudio
 $('sound').onclick=toggleAudio
 $('pause').onclick=pause
 $('speed').onclick=()=>{rate=rate===1?2:1;$('speed').textContent=rate+'×';Chimes.audition('tap')}
 $('bag').onclick=()=>dialog('本局强化',Rewards.inventory(run),[['返回战场',()=>{}]],'bag')
 $('deal').onclick=reward
 $('practice').onclick=()=>start(true)
 $('enter').onclick=()=>start(false,true)
 $('skip').innerHTML=Seals.icon('skip')
 function intro(){
  scene('cinema')
  const demo={...Crossing.fresh(),wave:1}
  stage=Crossing.prepare(demo)
  stage.preview=true
  Crossing.begin(stage,demo)
  holdShot=false;cinemaTime=0
  Premiere.freeze(false);Premiere.movie(0);draw()
 }
 function skip(){
  save(seen,true)
  home()
 }
 $('freeze').onclick=()=>{
  holdShot=!holdShot
  Premiere.freeze(holdShot)
  previous=0
 }
 $('skip').onclick=skip
 $('replay').onclick=intro
 function draw(){
  const time=stage.phase==='plan'?idle:stage.t
  bridgeScene(stage,time,arenaUI)
  if(screen('battle')){
   Accents.draw(stage,time)
   Orders.marks(idle)
  }
  const [u,v]=screenPt(stage.goal)
  ctx.save();ctx.globalCompositeOperation='lighter'
  const g=ctx.createRadialGradient(u,v,0,u,v,S*1.8)
  g.addColorStop(0,'#77feff99');g.addColorStop(1,'#409eff00')
  ctx.fillStyle=g;ctx.fillRect(u-2*S,v-2*S,4*S,4*S);ctx.restore()
  if(blessing){
   const {prize,start}=blessing
   const t=clamp((idle-start)/1.4),fade=Math.min(1,(1-t)*2.3)
   ctx.save()
   for(const k of prize.targets){
    const q=k==='mage'?stage.hero:k==='core'?stage.goal:Bridge.on(stage,k)
    const [x,y]=project(q.x,q.y)
    ctx.globalAlpha=fade
    const r=Math.max(22,S*1.52)*(1-(1-t)**7)
    ellipse2d([x,y],r,r*C,prize.color,prize.color+'26',2)
    const h=2.8*S*(1+t)
    const wash=ctx.createLinearGradient(x,y,x,y-h)
    wash.addColorStop(0,prize.color+'88');wash.addColorStop(1,prize.color+'00')
    ctx.globalCompositeOperation='lighter';ctx.fillStyle=wash
    ctx.fillRect(x-r*.66,y-h,r*1.32,h)
    for(let i=0;i<24;i++){
     const a=i*2.4+2*t,d=((i*.357+t)%1)
     ctx.globalAlpha=fade*sin(d*Math.PI)
     ctx.fillStyle=prize.color
     const px=x+r*cos(a)*.72,py=y-h*d*.89+C*r*.6*sin(a)
     ctx.fillRect(px-1,py-3.5,2,7);ctx.fillRect(px-3,py-1,6,2)
    }
   }
   ctx.restore()
   if(t>=1)blessing=null
  }
 }
 function frame(ms){
  requestAnimationFrame(frame)
  const sec=previous?Math.min(.15,(ms-previous)/1000):0
  previous=ms
  const preview=screen('cinema')
  if(document.hidden)return
  if(screen('home')){
   if(sceneRenderer?.home){
    idle+=sec
    if(lastDraw<0||ms-lastDraw>(sceneRenderer.idleMs??59)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     ctx.clearRect(0,0,W,H)
     sceneRenderer.home(idle);lastDraw=ms
    }
   }
   return
  }
  if(paused||blocked()||preview&&holdShot)return
  idle+=sec
  if(Interlude.active()){
   draw();Interlude.frame(sec);return
  }
  const live=stage.phase==='fight'
  if(!preview){Premiere.fly(sec);Lens.frame(sec)}
  if(preview){
   cinemaTime+=sec
   if(cinemaTime>=Premiere.duration){skip();return}
   Premiere.movie(cinemaTime)
  }
  if(live){
   Chimes.frame(stage,true,preview?1:rate)
   debt+=sec*(preview?1:Orders.aiming()?.18:rate)
   while(debt>=dt&&stage.phase==='fight'){
    if(preview)Premiere.step(stage)
    else{Crossing.tick(stage);Accents.tick(stage)}
    Chimes.tick(stage)
    debt-=dt
   }
   stage.sounds.length=0
   if(!preview)Roster.tick(run)
  }
  if(ms-lastDraw>(live||blessing||Orders.animating()?14:sceneRenderer?.idleMs??59)||stage.phase==='won'||stage.phase==='lost'){
   draw();lastDraw=ms
  }
  if(!preview&&live&&stage.phase!=='fight')result()
 }
 function fit(){
  Premiere.finish()
  resize()
  if(screen('home'))lastDraw=-1e3
  if(!stage)return
  if(screen('cinema'))Premiere.movie(cinemaTime)
  else if(screen('battle')){Orders.cancel();Lens.fit(true);Roster.projectUI()}
  else return
  draw()
 }
 window.addEventListener('resize',fit)
 function activateAudio(e){
  // Before the first gesture autoplay is silent. The speaker glyph is
  // also the unlock button, so it must not mute that very first gesture.
  if(e.target.closest?.('#sound,#modalSound'))return
  if(!audioContext||audioContext.state==='suspended'){
   wakeAudio()
   syncAudio()
  }
 }
 document.addEventListener('pointerdown',activateAudio,{capture:true})
 document.addEventListener('visibilitychange',()=>{
  previous=0
  if(document.hidden&&screen('battle')&&!blocked()&&stage.phase==='fight')pause()
 })
 document.addEventListener('keydown',e=>{
  if(e.repeat||Interlude.active())return
  activateAudio(e)
  if(screen('cinema')&&e.code==='Space'&&!e.target.matches('button:focus-visible')){
   e.preventDefault();$('freeze').click();return
  }
  if(screen('rewards')){
   if(['1','2','3'].includes(e.key))Rewards.pick(+e.key-1)
   return
  }
  if(active()&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
   if(e.key==='Escape'&&Orders.busy()){Orders.cancel();select('',false);return}
   if(e.code==='Space'&&!e.target.matches('button:focus-visible')){e.preventDefault();perform();return}
   if(e.key==='f')Lens.reset()
   if(e.key==='x')$('speed').click()
   if(['1','2','3'].includes(e.key))select(['mage','rail','mortar'][Number(e.key)-1])
  }
  if(e.key!=='Escape')return
  if(Premiere.finish())return
  if(screen('cinema'))skip()
  else if(screen('curtain')){
   if(!['won','lost'].includes($('curtain').dataset.mode))$('dialogActions').firstChild.click()
  }
  else if(screen('battle'))ui.selected?select(ui.selected):pause()
 })
 function boot(){
  Roster.init();Orders.init();syncAudio();fit()
  if(location.hash==='#rewards'||!location.hash&&document.body.dataset.entry==='rewards')start(true)
  else if(location.hash==='#first')start(false)
  else if(location.hash==='#intro'||!load(seen)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)intro()
  else home()
  requestAnimationFrame(frame)
 }
 return Object.assign(ui,{boot,perform,select,tile,order,active})
})()
Game.boot()
