'use strict'
const slot={settings:{volume:43,muted:false,music:0}}
const arenaUI={rate:1,peek:false,pick:null,hover:null,paused:false,ghost:null}
let stage=Bridge.create(),hold=null,debt=0,lastFrame=0,elapsed=0,lastDraw=-1e3
const popup=$('dialog')
const active=()=>stage.phase==='fight'&&!arenaUI.paused&&!popup.open&&!document.hidden
const planMode=()=>stage.phase==='plan'
const policies=['手动收桥','重甲到桥','桥下挤满']
const paramKey='fold.bridge.checkpoint.v1'
const mapKey=map=>paramKey+'.'+map
function readSave(map){
 try{
  const data=JSON.parse(localStorage.getItem(mapKey(map))||localStorage.getItem(paramKey))
  if(data?.map===map)return data
 }catch{}
}
function initialMap(){
 const hash=location.hash.slice(1)
 if(Object.hasOwn(Bridge.maps,hash))return hash
 try{
  const map=localStorage.getItem(paramKey+'.last')||JSON.parse(localStorage.getItem(paramKey))?.map
  if(Object.hasOwn(Bridge.maps,map))return map
 }catch{}
 return 'mine'
}
function saveStage(){
 try{
  if(!planMode()&&stage.phase!=='fight')return
  // Only remember the build, never mid-flight sprites or campaign data.
  const p=planMode()?stage:stage.before
  const towers=p.towers.map(t=>[t.id,t.k,t.l])
  const {x,y,z}=p.hero
  localStorage.setItem(mapKey(stage.map),JSON.stringify({map:stage.map,wave:stage.wave,money:p.money,scrapped:p.scrapped,
    hp:p.hp,mine:p.mine,mines:p.mines,preset:p.preset,towers,hero:{x,y,z},policy:p.policy,log:stage.log}))
  localStorage.setItem(paramKey+'.last',stage.map)
 }catch{}
}
function restoreStage(map){
 stage=Bridge.create(map)
 try{
  const data=readSave(map)
  const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
  if(!data||!valid(data.wave,Bridge.waveCount(stage)-1)||!valid(data.policy,2)||
   !valid(data.money,stage.field?100:32)||!valid(data.hp,12)||!data.hp||!valid(data.mine,6)||!Array.isArray(data.log)||data.log.length!==data.wave)return
  if(data.log.some(w=>!valid(w.killed,200)))return
  const s=Bridge.create(data.map)
  if(s.field){
   if(!Array.isArray(data.mines)||data.mines.length!==2||!data.mines.every(v=>valid(v,8)))return
   s.mines=data.mines
   if(Array.isArray(data.preset))for(const id of data.preset)Bridge.reserve(s,id)
  }
  if(data.scrapped&&!Bridge.dismantle(s))return
  s.money=160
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
function cargoMeters(s,plan,ready){
 const last=s.wave===Bridge.waveCount(s)-1
 const stock=last?'最后一波 · 可放货挡敌':'守住货箱，下波 +1 零件'
 const status={loaded:stock,stolen:'货已被抢 · 敌军沿索下滑',moving:'货箱下滑中',gone:'仓已拆 · 桥面不再复位',
  landed:s.crate?.hp?'货箱耐久 '+Math.ceil(s.crate.hp)+' / '+s.crate.max:'货箱已破'}
 $('readout').textContent=(arenaUI.paused?'暂停 · ':'')+status[s.cargo]
 $('guide').textContent=s.scrapped?'重甲从缺口落地，浮翼会俯冲向浮核。':
  plan?['点 ＋ 建塔，横栏筑墙。收桥会把货箱放到桥下。','浮翼能越墙抢货。拖弥上桥，或在高台架弩。','冠轮会砸坏货箱。可以先放货，让弩多射几轮。','货箱一空，桥上来敌就会顺索滑向浮核。','最后一波，放货或拆仓都能补强地面防线。'][s.wave]:
  ready?'桥上有重甲，桥下 '+s.enemies.filter(Bridge.below).length+' 只。收桥可砸伤落点附近的敌人。':
  s.open?'重甲坠落 '+s.stats.falls+'　砸杀 '+s.stats.crushed+(last?'':'　下波桥面复位'):
  s.cargo==='loaded'?'放货挡住地面敌人。收桥也会放货，重甲随即落下。':
  s.cargo==='moving'?'货箱落地时会震退附近的地面敌人。':'守住浮核。空索上的敌人会滑到桥下。'
}
function fieldMeters(s,plan,fight){
 const f=s.field,g=s.gates[Bridge.pickGate(s)]
 const order=s.preset.length?'预约 '+s.preset.map(i=>'①②③'[i]).join(''):policies[s.policy]
 const ready=g&&s.enemies.some(e=>Bridge.overGate(e,g))
 const down=g?s.enemies.filter(e=>Bridge.underGate(e,g)).length:0
 const trigger=$('trigger')
 trigger.disabled=!s.remaining||(!plan&&!fight)
 trigger.className=plan||!g?'':'live'+(ready?' ready':'')
 trigger.innerHTML=plan?icon('settings')+order+icon('down'):g?icon('down')+'收桥 '+(g.id+1)+(W>800?'　B':''):icon('check')+'已收桥'
 const reward=s.map==='delta'?'矿站 +'+Bridge.fieldBonus(s):s.map==='coil'?'回收 +'+Bridge.fieldBonus(s):'坠落 +'+Bridge.fieldBonus(s)
 $('readout').textContent=(arenaUI.paused?'暂停 · ':'')+(plan?f.income+'　可收 '+f.cuts+' 桥':reward+'　余 '+s.remaining+' 次')
 $('guide').textContent=plan?s.preset.length?'已'+order+'，重甲抵达时自动收桥。再点编号可取消。':f.tip:ready?'桥 '+(g.id+1)+' 上有重甲，下方 '+down+' 只。点桥面编号收桥。':
  s.remaining?'点桥面编号或按数字键收桥。B 收起推荐的桥。':'坠落 '+s.stats.falls+' 次　砸杀 '+s.stats.crushed+' 只'
}
function previewFoes(s){
 const incoming=new Set(Bridge.scheduleFor(s).map(a=>a[1]))
 // Reserve room for elites even if they enter halfway through the wave.
 return ['king','crown','wing','drum','ram','dart','bud'].filter(k=>incoming.has(k)).slice(0,3).map(k=>foe[k].name).join(' · ')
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
 $('waveName').textContent='第 '+(s.wave+1)+' / '+Bridge.waveCount(s)+' 波　'+Bridge.waveName(s)
 $('forecast').textContent=plan?previewFoes(s):s.stats.killed+' 击破'
 $('remaining').hidden=plan
 if(!plan){
  const total=Bridge.scheduleFor(s).reduce((n,g)=>n+g[2],0)
  $('remaining').firstElementChild.style.width=(100*(1-(s.queue.length+s.enemies.length)/total))+'%'
 }
 const trigger=$('trigger'),ready=s.enemies.some(Bridge.aboard)
 trigger.innerHTML=s.scrapped?icon('check')+'永久断桥':plan?icon('settings')+policies[s.policy]+icon('down'):s.open?icon('check')+'已收桥':icon('down')+'收桥'+(W>800?'　B':'')
 trigger.disabled=s.open||(!plan&&!fight)
 trigger.className=plan?'':s.open?'':'live'+(ready?' ready':'')
 const cargo=$('cargoAction')
 cargo.hidden=s.cargo!=='loaded'||(!plan&&!fight)
 if(!cargo.hidden){
  cargo.textContent=plan?'拆仓 +3':W>710?'放货　C':'放货'
  cargo.className=plan?'':'live'
  cargo.title=plan?'拆除悬仓，立即获得 3 零件':'沿索放下货箱，临时挡住地面来敌 (C)'
 }
 if(s.field){fieldMeters(s,plan,fight);return}
 if(s.map==='cargo'){cargoMeters(s,plan,ready);return}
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
 const title=(p.z===6?'顶层':p.z?'高架':'地面')+'　'+(t?types[t.k].name+'  '+['Ⅰ','Ⅱ','Ⅲ'][t.l-1]:p.wall?'拦截位':'塔位')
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
 popup.classList.remove('atlas')
 dismiss();hold=null;arenaUI.ghost=null
 $('pane').innerHTML='<div class="bar"><h2>'+title+'</h2>'+(closable?btn('close',icon('close'),'close','',false,'关闭'):'')+'</div>'+body
 if(!popup.open)popup.showModal()
}
function mapDiagram(id){
 const field=Terrains.maps[id]
 // A small plan view gives each entry the silhouette of its playable map.
 const routes=field?field.tracks.slice(0,field.arrivals[0].length):[
  id==='valley'?[[-12,9,3],[9,9,3],[9,3],[0,0]]:[[-12,9,3],[10,9,3]],[[0,19],[0,0]]]
 if(id==='cargo')routes.push([[9,8],[0,6.65]])
 const gates=field?.gates||[{x:0,y:9}]
 const viewBox=field?'-24 -35 48 38':'-14 -21 28 24'
 return '<svg class="mapSketch" aria-hidden="true" viewBox="'+viewBox+'">'+
  routes.map(line=>'<polyline points="'+line.map(([x,y])=>x+','+(-y)).join(' ')+'" class="'+(line[0][2]?'high':'low')+'"/>').join('')+
  gates.map(g=>'<circle cx="'+g.x+'" cy="'+(-g.y)+'" r="'+(field?1.7:1.12)+'"/>').join('')+
  '<path d="M0 -2 L2 0 0 2 -2 0Z"/></svg>'
}
function mapsPanel(){
 const notes={mine:'守住矿站，每波多 3 个零件。',valley:'上层敌人沿坡折返。在井边击杀换零件。',cargo:'留货赚零件，放货挡敌，或拆仓让桥永久断开。'}
 const entries=Object.keys(Bridge.maps).map((id,i)=>{
  const current=id===stage.map,wave=current?stage.wave:readSave(id)?.wave
  const prefix=current?'当前':Number.isInteger(wave)?'继续':''
  const tag=prefix?prefix+' · 第 '+(wave+1)+' 波':Bridge.waveCount({map:id})+' 波'
  const map=Terrains.maps[id]
  return btn('map',mapDiagram(id)+'<strong>0'+(i+1)+'　'+Bridge.maps[id]+'</strong><span>'+tag+'</span><small>'+(map?.note||notes[id])+'</small>','entry'+(current?' here':''),id)
 })
 panel('断桥 · 选择关卡','<p>每张图单独保存。切回来时，从该波布防继续。</p><div class="atlasGrid">'+entries.join('')+'</div>'+
  '<div class="row">'+btn('restart','重开「'+Bridge.maps[stage.map]+'」','line')+'</div>')
 popup.classList.add('atlas')
}
function helpPanel(){
 const f=stage.field
 const income={delta:'矿站有 8 点耐久，每座每波多给 2 个零件。上层敌军撞矿后离场。矿站失守后，后续敌军会从矿井滑到内侧，直扑浮核。',coil:'回收井附近击杀敌人可以得残片，重甲 3 份，普通敌人 1 份。每 4 份换 1 个零件，最多 4 个。',spire:'第一次坠落后有蓝环的重甲再次落地时，冲击范围扩大。每坠落 2 次、每砸杀 4 只，各得 1 个零件。每波最多 4 个。'}[stage.map]
 panel(Bridge.maps[stage.map]+' · 守过 '+Bridge.waveCount(stage)+' 波','<p>浮核耐久归零就会失守。每波过后有 '+Bridge.income(stage)+' 个零件，剩余零件可留到下一波。</p>'+
 (f?'<p><b>地形</b>　'+f.tip+income+'</p><p><b>收桥</b>　每波最多收 '+f.cuts+' 座。布防时点编号可预约，首只重甲到桥心时自动收桥。预约跨波保留，再点取消。战中点桥面编号或按数字键指定一座，B 收起推荐桥。重甲落下会伤及下层敌人和墙。浮翼可飞越缺口。放大地图后可点小地图移动镜头。</p>':'')+
 (stage.map==='cargo'?'<p><b>悬仓</b>　守住货箱，下波多 1 个零件。战中点箱子或按 C，放货到桥下挡敌。收桥会同时放货。首只抵达仓库的敌人会抢走货物，空仓之后的来敌会沿索滑下。</p><p><b>拆仓</b>　布防时换 3 个零件，余下各波桥面永久断开，浮翼从缺口俯冲，不再补货。</p>':'')+
 '<p><b>布防</b>　点 ＋ 选择双弩或震钟，横栏可筑墙。塔位的蓝线显示可攻击的路线。双弩平射贯穿，俯射只命中一个。点塔可升级或全价拆回。</p>'+
 (f?'':'<p><b>收桥</b>　重甲经过蓝色接缝之间时收桥，可以砸伤下方的敌人和墙。之后的重甲也会落下。浮翼能飞过缺口。除非拆仓，下一波桥面复位。</p>')+
 '<p><b>弥</b>　拖动她到桥面或地面，自动攻击附近同层敌人。换层后有短暂冷却。缺口不能驻守。</p>'+
 sub('空格 开战或暂停　B 收桥　X 倍速　Z 撤销　F 复位。拖空地平移，滚轮或双指缩放。眼睛图标可看桥下。')+
 btn('close','继续','solid fill'))
}
function policyPanel(){
 panel('收桥时机','<p>每波可收 '+(stage.field?.cuts||1)+' 座桥。自动收桥前仍可手动操作。</p>'+
 (stage.field?sub('布防时也可以直接点桥面编号预约。选择下列通用模式会清空预约。'):'')+
 policies.map((label,i)=>btn('policy',((!stage.preset?.length&&stage.policy===i)?icon('check'):'')+label,'fill '+((!stage.preset?.length&&stage.policy===i)?'solid':'line'),i)+
 sub(['战中点「收桥」或按 B，也可以暂停后收桥。','首只重甲抵达桥心时收桥。','重甲到桥心且桥下至少有 3 只敌人时收桥。'][i])).join(''))
}
function resultPanel(){
 const s=stage,w=s.phase==='won',lost=s.phase==='lost',m=s.map==='mine',st=s.stats
 const title=lost?'浮核失守':w?Bridge.maps[s.map]+' · 守住了':'第 '+(s.wave+1)+' 波守住了'
 const cargo=s.map==='cargo',all=[...s.log,st]
 const label={loaded:'保住货箱',stolen:'货箱被抢',moving:'已放货',landed:'已放货',gone:'已拆仓'}[s.cargo]
 const payout=s.field?(s.map==='delta'?'守矿 +':'回收 +')+st.bonus:m?(s.mine?'守矿 +3':'矿站失守 +0'):cargo?label+' +'+st.bonus:'回收 +'+st.bonus
 const reason=lost?(s.field?s.field.tip:s.scrapped?'浮翼从缺口俯冲。可以在左侧高台部署双弩，再用震钟减慢桥下的地面敌人。':
  st.falls?'收桥后，滚筒会转向浮核。试着在落点后架一面墙，再用地面双弩贯穿。':
  cargo?'试试在左侧高台建双弩，桥下用震钟拖住敌人。危急时可以放货堵路。':'可以在内圈增设双弩，或等芽群聚到桥下再收桥。'):
  w?Bridge.waveCount(s)+' 波共击破 '+all.reduce((sum,a)=>sum+a.killed,0)+' 只来敌，浮核剩余 '+s.hp+' / 12。':
  '基础 +'+Bridge.income(s)+'　'+payout+'　下波可用 '+s.money+' 零件'
 const info=s.field?(s.map==='delta'?'双矿耐久 '+s.mines.join(' / '):s.map==='coil'?'井边收集 '+st.scrap+' 份残片':'坠落 '+st.falls+' 次，连坠 '+st.chain+' 次') :cargo?(w?'共守住 '+all.filter(a=>a.cargo==='loaded').length+' 箱，放下 '+all.filter(a=>['landed','moving'].includes(a.cargo)).length+' 箱，被抢 '+all.filter(a=>a.cargo==='stolen').length+' 箱。':
  s.scrapped?'悬仓已拆，下一波仍是断桥。':'下波补货，桥面复位。'):m?(s.mine?'矿站耐久 '+s.mine+' / 6':'矿站已毁'):'收集 '+st.scrap+' 份残片'
 const ids=Object.keys(Bridge.maps),next=ids[(ids.indexOf(s.map)+1)%ids.length]
 panel(title,'<div class="score"><span>击破 '+st.killed+'</span><span>砸杀 '+st.crushed+'</span><span>漏伤 '+st.leaks+'</span></div><p>'+reason+'</p>'+
 (lost?'':sub((s.field?'收桥 '+(s.field.cuts-s.remaining)+' 座。':cargo&&w?'':'本波 '+(s.open?(s.scrapped?'断桥':'收桥')+'，'+st.falls+' 只重甲坠落':'留桥')+'。')+info))+
 '<div class="row">'+btn('maps','换地图','text')+btn('retry','重试本波',lost?'solid':'plain')+
 (lost?'':w?btn('map','前往'+Bridge.maps[next],'solid',next):btn('next','下一波'+icon('arrow'),'solid'))+'</div>',false)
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
 if(act==='restart'){
  panel('重开'+Bridge.maps[s.map],'<p>回到第一波，清除这张图的布防进度。其他地图不受影响。</p><div class="row">'+btn('close','取消','plain')+btn('fresh','重开本图','solid')+'</div>');return
 }
 if(act==='map'||act==='fresh'){
  if(act==='map'&&arg===s.map){closePanels();return}
  if(act==='fresh')stage=Bridge.create(s.map)
  else restoreStage(arg)
  try{history.replaceState(null,'','#'+stage.map)}catch{}
  arenaUI.paused=false;arenaUI.peek=false;debt=0;clearStageInput();fitStage()
 }else if(act==='cargo'){
  if(s.cargo!=='loaded')return
  if(planMode()){
   panel('拆除悬仓','<p>立即获得 <b>3 个零件</b>。本关剩下的波次不再补货，桥面永久断开。重甲落到桥下，浮翼会从缺口俯冲。</p>'+sub('本次布防期间可按 Z 撤销。')+
    '<div class="row">'+btn('close','保留','plain')+btn('dismantle','拆仓 +3','solid')+'</div>');return
  }
  if(!Bridge.releaseCargo(s))return
 }else if(act==='dismantle'){
  if(Bridge.dismantle(s))playSound('buy')
 }else if(act==='trigger'){
  if(s.scrapped)return
  if(planMode()){policyPanel();return}
  if(!Bridge.cut(s,arg===undefined?undefined:Number(arg)))return
 }else if(act==='retry'&&!popup.open){
  panel('重新布防','<p>回到这一波开战前，撤销本波的战斗结果。</p><div class="row">'+btn('close','取消','plain')+btn('retry','重新布防','solid')+'</div>');return
 }else if(act==='retry'){
  Bridge.retry(s);arenaUI.paused=false;debt=0
 }else if(act==='next'){
  Bridge.next(s);arenaUI.paused=false
 }else if(act==='policy'){
  s.policy=Number(arg)
  if(s.field)s.preset=[]
 }else if(act==='reserve')Bridge.reserve(s,arg)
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
function gateHit(x,y){
 if(!stage.field||!stage.remaining)return null
 let best=null,distance=Infinity
 for(const g of stage.gates){
  const [u,v]=gatePosition(g),d=Math.hypot(u-x,v-y)
  if(!g.open&&d<Math.max(13,S*1.28)&&d<distance){best=g;distance=d}
 }
 return best
}
function cargoHit(x,y){
 if(stage.cargo!=='loaded')return false
 const [u,v]=screenPt(Bridge.cable(0),.75)
 return Math.hypot(x-u,y-v)<Math.max(14,S*1.03)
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
 if(stage.field){
  for(const z of [6,3,0]){
   const [a,b]=unproject(x,y+S*V*z),p={x:a,y:b,z}
   if(Bridge.stand(stage,p))return p
  }
  return null
 }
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
 const q=clamp(scale,.7,stage.field?4:2.65),factor=q/view.zoom
 view.x+=(x-cx)*(1-factor)
 view.y+=(y-cy)*(1-factor)
 view.zoom=q;bridgeCamera();dismiss()
}
function span(){
 const [a,b]=pointers.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,r:Math.hypot(a.x-b.x,a.y-b.y)}
}
function panOverview(x,y){
 const box=overviewBox()
 const u=(x-box.x)/box.w,v=(y-box.y)/box.h
 if(u<0||v<0||u>1||v>1)return false
 view.x=(.5-u)*W*view.zoom;view.y=(.5-v)*H*view.zoom
 bridgeCamera();dismiss()
 return true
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
 if(stage.field&&view.zoom>=1.32&&panOverview(x,y))return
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
  if(e.pointerType!=='touch'&&!arenaUI.pick){
   arenaUI.hover=planMode()?stageHit(x,y):null
   canvas.style.cursor=(arenaUI.hover||cargoHit(x,y)||gateHit(x,y))?'pointer':'grab'
  }
  return
 }
 if(hold.id!==id)return
 if(Math.hypot(x-hold.x,y-hold.y)>5)hold.moved=true
 if(!hold.moved)return
 if(hold.hero)arenaUI.ghost=heroPosition(x,y)
 else{
  const limit=stage.field?Math.max(.86,view.zoom*.55):.86
  view.x=clamp(hold.vx+x-hold.x,-W*limit,W*limit)
  view.y=clamp(hold.vy+y-hold.y,-H*limit,H*limit)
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
  if(cargoHit(down.x,down.y)){action('cargo');return}
  const id=stageHit(down.x,down.y)
  const g=gateHit(down.x,down.y)
  if(g){
   const distance=p=>{const [x,y]=p;return Math.hypot(x-down.x,y-down.y)}
   if(!planMode()||!id||distance(gatePosition(g))<distance(screenPt(Bridge.pad(stage,id)))){
    action(planMode()?'reserve':'trigger',g.id);return
   }
  }
  if(planMode()&&id)showOptions(id)
  else if(!stage.field&&stage.phase==='fight'&&!stage.open){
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
 if(stage.field&&['Digit1','Digit2','Digit3'].includes(e.code)){
  e.preventDefault();action(planMode()?'reserve':'trigger',Number(e.code.at(-1))-1);return
 }
 const k={Space:'go',KeyC:'cargo',KeyB:'trigger',KeyF:'fit',KeyX:'rate',KeyZ:'undo',Escape:'close'}[e.code]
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
restoreStage(initialMap());resizeStage();saveStage()
window.addEventListener('hashchange',()=>{
 const map=location.hash.slice(1)
 if(Object.hasOwn(Bridge.maps,map)&&map!==stage.map)action('map',map)
})
requestAnimationFrame(bridgeFrame)
