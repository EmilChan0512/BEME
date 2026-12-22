'use strict'
const slot={settings:{volume:43,muted:false,music:0}}
const arenaUI={rate:1,peek:false,pick:null,hover:null,paused:false,ghost:null}
let stage=Bridge.create(),hold=null,debt=0,lastFrame=0,elapsed=0,lastDraw=-1e3
const popup=$('dialog')
const active=()=>stage.phase==='fight'&&!arenaUI.paused&&!popup.open&&!document.hidden
const planMode=()=>stage.phase==='plan'
const policies=['手动收桥','重甲到桥','桥下挤满']
const paramKey='fold.bridge.checkpoint.v1'
function saveStage(){
 try{
  if(!planMode()&&stage.phase!=='fight')return
  // Only remember the build, never mid-flight sprites or campaign data.
  const p=planMode()?stage:stage.before
  const towers=p.towers.map(t=>[t.id,t.k,t.l])
  const {x,y,z}=p.hero
  localStorage.setItem(paramKey,JSON.stringify({map:stage.map,wave:stage.wave,money:p.money,
    hp:p.hp,mine:p.mine,towers,hero:{x,y,z},policy:p.policy,log:stage.log}))
 }catch{}
}
function restoreStage(){
 try{
  const data=JSON.parse(localStorage.getItem(paramKey))
  const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
  if(!data||!Object.hasOwn(Bridge.maps,data.map)||!valid(data.wave,2)||!valid(data.policy,2)||
   !valid(data.money,32)||!valid(data.hp,12)||!data.hp||!valid(data.mine,6)||!Array.isArray(data.log)||data.log.length!==data.wave)return
  if(data.log.some(w=>!valid(w.killed,200)))return
  const s=Bridge.create(data.map)
  s.money=90
  for(const [id,k,l] of data.towers){
   if(!valid(l,3)||!l)return
   const t=Bridge.on(s,id)
   if(t?(!t.fixed||k!==t.k):!Bridge.build(s,id,k))return
   for(let i=1;i<l;i++)if(!Bridge.change(s,id,'up'))return
  }
  if(!Bridge.moveHero(s,{x:data.hero.x,y:data.hero.y,z:data.hero.z}))return
  Object.assign(s,{money:data.money,hp:data.hp,mine:data.mine,log:data.log,wave:data.wave,policy:data.policy,history:[],fx:[]})
  stage=s
 }catch{}
}
function dismiss(){
 arenaUI.pick=null;arenaUI.hover=null;arenaUI.preview=null
 $('options').hidden=true
}
function fitStage(){
 dismiss()
 Object.assign(view,{zoom:1,x:0,y:0})
 bridgeCamera()
}
function syncStage(){
 const s=stage,plan=planMode(),fight=s.phase==='fight'
 $('mapName').innerHTML=icon('swap')+Bridge.maps[s.map]+icon('down')
 $('meter').innerHTML='<span title="浮核耐久">'+icon('core')+s.hp+'</span><span title="零件">'+icon('part')+s.money+'</span>'
 $('go').innerHTML=plan?icon('go')+'开战':arenaUI.paused?icon('go')+'继续':icon('pause')+'暂停'
 $('go').disabled=!plan&&!fight
 $('reverse').hidden=!plan
 $('resetWave').hidden=!fight
 $('reverse').disabled=!s.history.length
 $('see').setAttribute('aria-pressed',String(arenaUI.peek))
 $('see').title=arenaUI.peek?'恢复桥面':'查看桥下'
 $('rate').textContent=arenaUI.rate+'×'
 $('mute').innerHTML=icon(slot.settings.muted?'mute':'sound')
 $('mute').setAttribute('aria-label',slot.settings.muted?'开启声音':'静音')
 $('waveName').textContent='第 '+(s.wave+1)+' / 3 波　'+Bridge.names[s.wave]
 $('forecast').textContent=plan?['滚筒 · 芽群','浮翼 · 滚筒 · 撞角','冠轮 · 浮翼 · 撞角'][s.wave]:s.stats.killed+' 击破'
 $('remaining').hidden=plan
 if(!plan){
  const total=Bridge.scheduleFor(s).reduce((n,g)=>n+g[2],0)
  $('remaining').firstElementChild.style.width=(100*(1-(s.queue.length+s.enemies.length)/total))+'%'
 }
 const trigger=$('trigger'),ready=s.enemies.some(Bridge.aboard)
 trigger.innerHTML=plan?icon('settings')+policies[s.policy]+icon('down'):s.open?icon('check')+'已收桥':icon('down')+'收桥'+(W>800?'　B':'')
 trigger.disabled=s.open||(!plan&&!fight)
 trigger.className=plan?'':s.open?'':'live'+(ready?' ready':'')
 const target=s.map==='mine'?s.mine?'保住矿站，每波 +3 零件':'矿站已毁，守住浮核':'井边每 4 份残片 +1 零件'
 $('readout').textContent=plan?target:arenaUI.paused?'已暂停':s.open?'坠落 '+s.stats.falls+'　砸杀 '+s.stats.crushed:ready?'桥上有重甲　桥下 '+s.enemies.filter(Bridge.below).length+' 只':policies[s.policy]
 $('guide').textContent=plan?s.wave===0?(s.history.length?'守住浮核。重甲走到蓝线时，收桥砸向桥下。':'点 ＋ 建塔，点横栏筑墙。拖动弥可换层。'):s.wave===1?'浮翼能飞过缺口。让弥上桥，或在高台架弩。':'冠轮会压垮薄墙。点已建的塔可以升级。':
  s.open?'滚筒落地后转向浮核，下一波桥面复位。':ready?'现在收桥，重甲会砸伤下方的敌人和折墙。':'每波可收桥一次。重甲会从缺口掉到地面。'
}
function placeOptions(){
 if(!arenaUI.pick)return
 const el=$('options'),p=Bridge.pad(stage,arenaUI.pick)
 const [x,y]=screenPt(p)
 const w=el.offsetWidth,h=el.offsetHeight
 let left=x-w/2,top=y+33
 if(top+h>H-61)top=y-h-(Bridge.on(stage,p.id)?S*2:31)
 if(top<51||H<395){
  left=x<W/2?x+27:x-w-27
  top=clamp(y-h/2,48,H-h-50)
 }
 el.style.left=clamp(left,9,W-w-10)+'px'
 el.style.top=clamp(top,9,H-h-9)+'px'
}
const towerInfo={
 rail:['平射贯穿整队，优先瞄准重甲。','双臂加速，重甲伤害提高。','三阶连弩，射速和威力进一步提高。'],
 bell:['震伤并减速同层地面敌军。','震荡更快，伤害提高。','每次震荡附带短暂眩晕。'],
 pod:['三名花瓣兵自动拦截漏网之敌。','花瓣兵射速与伤害提高。','花瓣兵以最高射速集火。'],
 wall:['拦住同层来敌。每波免费修复。','墙体加宽，耐久提高至 188。','重型折墙，耐久 278。'],
 well:['井边击杀普怪得 1 份残片，重甲得 3 份。每 4 份换 1 零件，每波最多 4 个。']
}
function showOptions(id){
 const p=Bridge.pad(stage,id),t=Bridge.on(stage,id)
 if(!p||!planMode())return
 arenaUI.pick=id
 const title=(p.z?'上层':'地面')+'　'+(t?types[t.k].name+'  '+['Ⅰ','Ⅱ','Ⅲ'][t.l-1]:p.wall?'拦截位':'塔位')
 let desc=t?towerInfo[t.k][t.l-1]:p.wall?p.id==='lip'?'能堵住芽群。离落点近，收桥时也会被砸。':'拦住同层来敌，每波免费修复。':
  p.z?'弩可平射桥面、俯射露天敌人。震钟只打同层。':'弩可贯穿桥底。震钟能减速地面敌人。'
 if(t?.k==='rail'&&p.z)desc+=' 桥板挡住正下方。'
 let line=''
 if(t){
  if(t.l<3&&t.k!=='well'){
   const cost=types[t.k].cost[t.l]
   line+=btn('up',icon('up')+'升级 '+price(cost),'solid',id,cost>stage.money)
   desc+=' 下级'+(t.l===2?' · ':'　')+towerInfo[t.k][t.l]
  }
  if(!t.fixed)line+=btn('sell','拆回 '+price(types[t.k].cost.slice(0,t.l).reduce((a,b)=>a+b,0)),'plain',id)
 }else{
  for(const k of Bridge.allowed(p)){
   const cost=types[k].cost[0]
   line+=btn('build',icon(k)+(k==='rail'?'双弩':types[k].name)+price(cost),k==='bell'?'plain':'solid',k,cost>stage.money)
  }
 }
 const el=$('options')
 el.innerHTML='<div class="bar"><h3>'+title+'</h3>'+btn('close',icon('close'),'close','',false,'关闭')+'</div><p>'+desc+'</p><div class="row">'+line+'</div>'
 el.hidden=false;placeOptions()
}
function panel(title,body,closable=true){
 dismiss();hold=null;arenaUI.ghost=null
 $('pane').innerHTML='<div class="bar"><h2>'+title+'</h2>'+(closable?btn('close',icon('close'),'close','',false,'关闭'):'')+'</div>'+body
 if(!popup.open)popup.showModal()
}
function mapsPanel(){
 panel('断桥 · 选择关卡','<p>两关各有 3 波。选择地图会从第一波重新开始，七日战局单独保存。</p>'+
  btn('map','01　高架矿场'+icon('arrow'),'fill solid','mine')+sub('滚筒撞矿后离场。保住矿站，每波多 3 个零件。')+
  btn('map','02　回收谷'+icon('arrow'),'fill line','valley')+sub('上层敌人会沿长坡折返。让它们在井边落地，击杀换零件。'))
}
function helpPanel(){
 panel('守过三波','<p>浮核耐久归零就会失守。每波结算 4 个零件，剩余零件可留到下一波。点地图名切换关卡。</p>'+
 '<p><b>布防</b>　点 ＋ 选择双弩或震钟，横栏可筑墙。塔位的蓝线显示可攻击的路线。双弩平射贯穿，俯射只命中一个。点塔可升级或全价拆回。</p>'+
 '<p><b>收桥</b>　重甲经过蓝色接缝之间时收桥，可以砸伤下方的敌人和墙。之后的重甲也会落下。浮翼能飞过缺口。下一波桥面复位。</p>'+
 '<p><b>弥</b>　拖动她到桥面或地面，自动攻击附近同层敌人。换层后有短暂冷却。缺口不能驻守。</p>'+
 sub('空格 开战或暂停　B 收桥　X 倍速　Z 撤销　F 复位。拖空地平移，滚轮或双指缩放。眼睛图标可看桥下。')+
 btn('close','继续','solid fill'))
}
function policyPanel(){
 panel('收桥时机','<p>每波只能收一次。自动收桥前仍可手动操作。</p>'+
 policies.map((label,i)=>btn('policy',(stage.policy===i?icon('check'):'')+label,'fill '+(stage.policy===i?'solid':'line'),i)+
 sub(['战中点「收桥」或按 B，也可以暂停后收桥。','首只重甲抵达桥心时收桥。','重甲到桥心且桥下至少有 3 只敌人时收桥。'][i])).join(''))
}
function resultPanel(){
 const s=stage,w=s.phase==='won',lost=s.phase==='lost',m=s.map==='mine',st=s.stats
 const title=lost?'浮核失守':w?Bridge.maps[s.map]+' · 守住了':'第 '+(s.wave+1)+' 波守住了'
 let reason=lost?(st.falls?'收桥后，滚筒会转向浮核。试着在落点后架一面墙，再用地面双弩贯穿。':'可以在内圈增设双弩，或等芽群聚到桥下再收桥。'):
  w?'三波共击破 '+[...s.log,st].reduce((sum,a)=>sum+a.killed,0)+' 只来敌，浮核剩余 '+s.hp+' / 12。':
  '基础 +4　'+(m?(s.mine?'守矿 +3':'矿站失守 +0'):'回收 +'+st.bonus)+'　下波可用 '+s.money+' 零件'
 panel(title,'<div class="score"><span>击破 '+st.killed+'</span><span>砸杀 '+st.crushed+'</span><span>漏伤 '+st.leaks+'</span></div><p>'+reason+'</p>'+
 (lost?'':sub('本波 '+(s.open?'收桥，'+st.falls+' 只重甲坠落':'留桥')+'。'+(m?(s.mine?'矿站耐久 '+s.mine+' / 6':'矿站已毁'):'收集 '+st.scrap+' 份残片')))+
 '<div class="row">'+btn('maps','换地图','text')+btn('retry','重试本波',lost?'solid':'plain')+
 (lost?'':w?btn('map',m?'试试回收谷':'试试高架矿场','solid',m?'valley':'mine'):btn('next','下一波'+icon('arrow'),'solid'))+'</div>',false)
}
function closePanels(){
 dismiss()
 if(popup.open)popup.close()
 if(!planMode()&&stage.phase!=='fight')resultPanel()
}
function action(act,arg){
 const s=stage
 if(act==='close'){closePanels();return}
 if(act==='help'){helpPanel();return}
 if(act==='maps'){mapsPanel();return}
 if(act==='map'){
  stage=Bridge.create(arg);arenaUI.paused=false;arenaUI.peek=false;fitStage()
 }else if(act==='trigger'){
  if(planMode()){policyPanel();return}
  if(!Bridge.cut(s))return
 }else if(act==='retry'&&!popup.open){
  panel('重新布防','<p>回到这一波开战前，撤销本波的战斗结果。</p><div class="row">'+btn('close','取消','plain')+btn('retry','重新布防','solid')+'</div>');return
 }else if(act==='retry'){
  Bridge.retry(s);arenaUI.paused=false;debt=0
 }else if(act==='next'){
  Bridge.next(s);arenaUI.paused=false
 }else if(act==='policy')s.policy=Number(arg)
 else if(act==='undo')Bridge.undo(s)
 else if(act==='fit')fitStage()
 else if(act==='see')arenaUI.peek=!arenaUI.peek
 else if(act==='mute'){
  slot.settings.muted=!slot.settings.muted;wakeAudio();audioEngine?.levels(slot.settings)
 }else if(act==='rate')arenaUI.rate=arenaUI.rate===8?1:arenaUI.rate*2
 else if(act==='go'){
  if(planMode()){Bridge.start(s);arenaUI.paused=false;playSound('go');debt=0}
  else if(s.phase==='fight')arenaUI.paused=!arenaUI.paused
 }else if(act==='build'||act==='sell'||act==='up'){
  const ok=act==='build'?Bridge.build(s,arenaUI.pick,arg):Bridge.change(s,arg,act)
  if(ok)playSound('buy')
 }
 closePanels();syncStage()
 if(!['mute','see','fit','rate'].includes(act))saveStage()
}
function stageHit(x,y){
 let best=null,distance=Infinity
 for(const p of stage.slots){
  const t=Bridge.on(stage,p.id)
  const [u,v]=screenPt(p),h=t?S*(p.wall?1.12:1.94)*V:0
  const d=Math.hypot(u-x,clamp(y,v-h,v)-y)
  if(d<Math.max(17,S*(t?.87:.73))&&d<distance){best=p.id;distance=d}
 }
 return best
}
function heroPosition(x,y){
 const [u,v]=unproject(x,y+S*V*deck)
 const high=Math.abs(v-bridgeY)<=Bridge.half+.23&&u>=-11&&u<=8.68
 if(high&&Math.abs(u)<Bridge.gap)return null
 if(high)return {x:clamp(u,-10.85,8.48),y:clamp(v,7.7,10.3),z:deck}
 const [a,b]=unproject(x,y)
 return a>=-10.6&&a<=10.6&&b>=-.9&&b<=18.6?{x:a,y:b,z:0}:null
}
const pointers=new Map()
let pinch=null
function zoomAt(scale,x,y){
 const q=clamp(scale,.7,2.65),factor=q/view.zoom
 view.x+=(x-cx)*(1-factor)
 view.y+=(y-cy)*(1-factor)
 view.zoom=q;bridgeCamera();dismiss()
}
function span(){
 const [a,b]=pointers.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,r:Math.hypot(a.x-b.x,a.y-b.y)}
}
function clearStageInput(){
 pointers.clear();pinch=null;hold=null;arenaUI.ghost=null
}
document.addEventListener('pointerdown',wakeAudio,{capture:true})
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]')
 if(b&&!b.disabled)action(b.dataset.act,b.dataset.arg)
})
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0||popup.open)return
 const {clientX:x,clientY:y,pointerId:id}=e
 canvas.setPointerCapture(id)
 pointers.set(id,{x,y})
 if(pointers.size>=2){
  pinch=span();hold=null;arenaUI.ghost=null;dismiss();return
 }
 const [hx,hy]=screenPt(stage.hero,1)
 const hero=Math.hypot(x-hx,y-hy)<Math.max(16,S*.95)
 hold={x,y,id,hero,moved:false,vx:view.x,vy:view.y}
 dismiss()
})
canvas.addEventListener('pointermove',e=>{
 const {clientX:x,clientY:y,pointerId:id}=e
 if(pointers.has(id))pointers.set(id,{x,y})
 if(pinch&&pointers.size>=2){
  const a=span()
  zoomAt(view.zoom*a.r/Math.max(pinch.r,1),a.x,a.y)
  pinch=a;return
 }
 if(!hold){
  if(e.pointerType!=='touch'&&planMode()&&!arenaUI.pick){
   arenaUI.hover=stageHit(x,y)
   canvas.style.cursor=arenaUI.hover?'pointer':'grab'
  }
  return
 }
 if(hold.id!==id)return
 if(Math.hypot(x-hold.x,y-hold.y)>5)hold.moved=true
 if(!hold.moved)return
 if(hold.hero)arenaUI.ghost=heroPosition(x,y)
 else{
  view.x=clamp(hold.vx+x-hold.x,-W*.86,W*.86)
  view.y=clamp(hold.vy+y-hold.y,-H*.86,H*.86)
  bridgeCamera()
 }
})
function releaseStage(e){
 pointers.delete(e.pointerId)
 if(pointers.size<2)pinch=null
 if(!hold||hold.id!==e.pointerId)return
 const down=hold
 hold=null;arenaUI.ghost=null
 if(e.type!=='pointerup'||popup.open)return
 if(down.moved&&down.hero){
  const p=heroPosition(e.clientX,e.clientY)
  if(p&&Bridge.moveHero(stage,p)){
   playSound('guide');syncStage()
   if(planMode())saveStage()
  }
 }else if(!down.moved){
  const id=stageHit(down.x,down.y)
  if(planMode()&&id)showOptions(id)
  else if(stage.phase==='fight'&&!stage.open){
   const [x,y]=project(0,bridgeY,deck)
   if(Math.hypot(x-down.x,y-down.y)<S*1.43)action('trigger')
  }
 }
}
for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,releaseStage)
canvas.addEventListener('wheel',e=>{
 e.preventDefault()
 zoomAt(view.zoom*Math.exp(-e.deltaY*.0011),e.clientX,e.clientY)
},{passive:false})
popup.addEventListener('cancel',e=>{e.preventDefault();closePanels()})
window.addEventListener('keydown',e=>{
 if(popup.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 const k={Space:'go',KeyB:'trigger',KeyF:'fit',KeyX:'rate',KeyZ:'undo',Escape:'close'}[e.code]
 if(!k)return
 e.preventDefault();wakeAudio();action(k)
})
function resizeStage(){clearStageInput();resize();fitStage();syncStage()}
window.addEventListener('resize',resizeStage)
window.addEventListener('blur',clearStageInput)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&stage.phase==='fight'){arenaUI.paused=true;syncStage()}
 audioEngine?.levels(slot.settings,document.hidden);lastFrame=0
})
function bridgeFrame(ms){
 const sec=lastFrame?Math.min(.15,(ms-lastFrame)*.001):0
 lastFrame=ms
 const run=active()
 if(run){
  // Preserve a few frames for the first impact even at 8×.
  const impact=stage.flash>0&&stage.stats.falls===1&&stage.stats.crushed>0
  debt+=sec*(impact?Math.min(arenaUI.rate,1.5):arenaUI.rate)
  while(debt>=dt&&stage.phase==='fight'){
   Bridge.tick(stage);debt-=dt
  }
  for(const key of stage.sounds)playSound(key)
  stage.sounds.length=0
  if(stage.phase!=='fight'){
   debt=0;clearStageInput();syncStage();resultPanel()
  }else if(ms-lastMeters>84){
   lastMeters=ms
   syncStage()

  }
 }else if(planMode()&&!popup.open)elapsed+=sec
 if(!document.hidden&&ms-lastDraw>=(run||hold?15:32)){
  lastDraw=ms
  bridgeScene(stage,planMode()?elapsed:stage.t,arenaUI)
 }
 requestAnimationFrame(bridgeFrame)
}
$('options').addEventListener('pointerover',e=>{arenaUI.preview=e.target.closest('[data-act=build]')?.dataset.arg})
$('options').addEventListener('pointerleave',()=>{arenaUI.preview=null})
let lastMeters=0
for(const [id,key,text] of [['reverse','undo','撤销 (Z)'],['fitView','fit','视角复位 (F)'],['see','eye','查看桥下'],['resetWave','reset','本波重布'],['help','tip','玩法与快捷键']]){
 $(id).innerHTML=icon(key);$(id).title=text
}
$('resetWave').hidden=true
restoreStage();resizeStage()
requestAnimationFrame(bridgeFrame)
