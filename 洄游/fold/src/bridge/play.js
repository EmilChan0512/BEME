'use strict'
const slot={settings:{volume:43,muted:false,music:0}}
const arenaUI={rate:1,peek:false,pick:null,hover:null,paused:false,ghost:null}
let stage=Bridge.create(),hold=null,debt=0,lastFrame=0,elapsed=0,lastDraw=-1e3
const popup=$('dialog')
const trialMaps=Object.keys(Bridge.maps).filter(id=>id!=='vault')
const active=()=>stage.phase==='fight'&&!arenaUI.paused&&!popup.open&&!document.hidden
const planMode=()=>stage.phase==='plan'
const policies=['手动收桥','重甲到桥','桥下挤满']
const paramKey=typeof FoldProfile==='undefined'?'fold.bridge.checkpoint.v1':FoldProfile+'checkpoint'
const mapKey=map=>paramKey+'.'+map
function readSave(map){
 try{
  const data=JSON.parse(localStorage.getItem(mapKey(map))||localStorage.getItem(paramKey))
  if(data?.map===map)return data
 }catch{}
}
function initialMap(){
 const hash=location.hash.slice(1)
 if(trialMaps.includes(hash))return hash
 try{
  const map=localStorage.getItem(paramKey+'.last')||JSON.parse(localStorage.getItem(paramKey))?.map
  if(trialMaps.includes(map))return map
 }catch{}
 return 'mine'
}
function saveStage(){
 if(stage.lab)return
 if(stage.run){VoyageUI.save();return}
 try{
  if(!planMode()&&stage.phase!=='fight')return
  localStorage.setItem(mapKey(stage.map),JSON.stringify(Bridge.checkpoint(stage)))
  localStorage.setItem(paramKey+'.last',stage.map)
 }catch{}
}
function restoreStage(map){
 const data=readSave(map)
 stage=data&&data.money<=(Terrains.maps[map]?100:32)&&Bridge.restore(data)||Bridge.create(map)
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
function cargoMeters(s){
 const status={loaded:s.wave===Bridge.waveCount(s)-1?'已装载':'守货 +1',stolen:'失窃',moving:'下滑中',gone:'已拆仓',
  landed:s.crate?.hp?'货箱 '+Math.ceil(s.crate.hp)+' / '+s.crate.max:'货箱已破'}
 $('readout').textContent=(arenaUI.paused?'暂停 · ':'')+status[s.cargo]
}
function fieldMeters(s,plan,fight){
 const f=s.field,g=s.gates[Bridge.pickGate(s)]
 const order=s.preset.length?'预约 '+s.preset.map(i=>'①②③'[i]).join(''):policies[s.policy]
 const ready=g&&s.enemies.some(e=>Bridge.overGate(e,g))
 const trigger=$('trigger')
 trigger.disabled=!s.remaining||(!plan&&!fight)
 trigger.className=plan||!g?'':'live'+(ready?' ready':'')
 trigger.innerHTML=plan?icon('settings')+order+icon('down'):g?icon('down')+'收桥 '+(g.id+1)+(W>800?'　B':''):icon('check')+'已收桥'
 const reward=({delta:'矿站',coil:'回收',spire:'坠落',rift:'星屑',tide:'倒潮',vault:'碎冕'}[s.map])+' +'+Bridge.fieldBonus(s)
 $('readout').textContent=(arenaUI.paused?'暂停 · ':'')+(plan?f.income+'　可收 '+f.cuts+' 桥':reward+'　余 '+s.remaining+' 次')
 if(s.map==='tide'||s.map==='rift')Oddities.meter(s,fight)
}
function previewFoes(s){
 const incoming=new Set(Bridge.scheduleFor(s).map(a=>a[1]))
 // Reserve room for elites even if they enter halfway through the wave.
 return ['king','crown','wing','drum','ram','dart','bud'].filter(k=>incoming.has(k)).slice(0,3).map(k=>foe[k].name).join(' · ')
}
function syncStage(){
 if(stage.lab){LabUI.meter();return}
 const s=stage,plan=planMode(),fight=s.phase==='fight'
 $('devControls').hidden=!plan&&!fight
 $('devPower').textContent='×'+Bridge.strength(s)
 $('meter').classList.toggle('boosted',s.boostHP>0)
 $('shiftAction').hidden=true
 VoyageUI.meter()
 FortuneUI.hud(s)
 if(fight&&arenaUI.pick&&$('liveTower'))$('liveTower').textContent=battleInfo(Bridge.on(s,arenaUI.pick))
 $('mapName').innerHTML=icon('swap')+Bridge.maps[s.map]+icon('down')
 $('meter').innerHTML='<span title="浮核耐久">'+icon('core')+s.hp+'</span><span title="零件">'+icon('part')+s.money+'</span>'
 $('go').innerHTML=plan?icon('go')+'开战':arenaUI.paused?icon('go')+'继续':icon('pause')+'暂停'
 $('go').disabled=!plan&&!fight
 $('reverse').hidden=!plan
 $('resetWave').hidden=!fight
 $('resetWave').disabled=!!s.run&&!s.run.rewinds
 $('reverse').disabled=!s.history.length
 $('see').setAttribute('aria-pressed',String(arenaUI.peek))
 $('see').title=arenaUI.peek?'恢复桥面':'查看桥下'
 $('rate').textContent=(fight?FortuneUI.rate(s,arenaUI.rate):arenaUI.rate)+'×'
 $('mute').innerHTML=icon(slot.settings.muted?'mute':'sound')
 $('mute').setAttribute('aria-label',slot.settings.muted?'开启声音':'静音')
 $('waveName').textContent='第 '+(s.wave+1)+' / '+Bridge.waveCount(s)+' 波　'+Bridge.waveName(s)
 $('forecast').textContent=plan?previewFoes(s):s.stats.killed+' 击破'
 $('remaining').hidden=plan
 if(!plan){
  const total=Bridge.scheduleFor(s).reduce((n,g)=>n+g[2],0)
  $('remaining').firstElementChild.style.width=(100*clamp(1-(s.queue.length+s.enemies.length)/total))+'%'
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
 if(s.map==='cargo'){cargoMeters(s);return}
 const target=s.map==='mine'?s.mine?'矿站 +3':'矿站已毁':'残片 4 → 零件 1'
 $('readout').textContent=plan?target:arenaUI.paused?'暂停':s.open?'坠落 '+s.stats.falls+'　砸杀 '+s.stats.crushed:ready?'桥下 ×'+s.enemies.filter(Bridge.below).length:policies[s.policy]
}
function placeOptions(){
 if(!arenaUI.pick)return
 const el=$('options'),p=Bridge.pad(stage,arenaUI.pick)
 const [x,y]=screenPt(p)
 const w=el.offsetWidth,h=el.offsetHeight
 const right=x<W/2
 let left=x-w/2,top=y+33
 if(W>760){
  const gap=Math.max(52,S*2.4)
  left=right?Math.max(x+gap,W-w-28):Math.min(x-w-gap,28)
  top=clamp(y-h*.44,99,Math.max(99,H-h-72))
 }else if(top+h>H-61)top=y-h-(Bridge.on(stage,p.id)?S*2:31)
 if(top<51||H<395){
  left=right?x+27:x-w-27
  top=clamp(y-h/2,48,H-h-50)
 }
 el.style.left=clamp(left,9,W-w-10)+'px'
 el.style.top=clamp(top,9,H-h-9)+'px'
}
const towerInfo={
 saw:['锯片往返各切一次，只打同层地面敌人。','四枚锯片，发射间隔缩短。','五枚锯片，发射间隔进一步缩短。'],
 mortar:['轰击同层或低处的地面敌群，近处 4.5 格为盲区。','炮弹伤害提高，装填加快。','落点附带短暂眩晕。'],
 rail:['平射贯穿整队，优先瞄准重甲。','双臂加速，重甲伤害提高。','三阶连弩，射速和威力进一步提高。'],
 bell:['震伤并减速同层地面敌军。','震荡更快，伤害提高。','每次震荡附带短暂眩晕。'],
 pod:['三名花瓣兵自动拦截漏网之敌。','花瓣兵射速与伤害提高。','花瓣兵以最高射速集火。'],
 wall:['拦住同层来敌。每波免费修复。','墙体加宽，基础耐久 188。','重型折墙，基础耐久 278。'],
 well:['井边击杀普怪得 1 份残片，重甲得 3 份。每 4 份换 1 零件，每波最多 4 个。']
}
const speedNumber=n=>Number(n.toFixed(3))
function towerStats(t){
 const s=stage,num=n=>Number(n.toFixed(2))
 if(t.k==='wall'){
  const factor=s.run?.perks.includes('brace')?.55:1
  return '耐久 '+t.max+'　受击 '+num((100+Growth.value(s,'wallGuard'))*factor)+'%　受砸 '+
   (s.run?.perks.includes('cushion')?'修复 40':num((100+Growth.value(s,'wallCrash'))*factor)+'%')
 }
 if(t.k==='well')return '回收半径 '+num(Bridge.reach(t,s))+' 格　区域增伤 '+Growth.value(s,'wellVulnerable')+'%'
 const kind={saw:'每片',rail:'平射',mortar:'爆炸',bell:'震荡',pod:'每针'}[t.k]
 const multiplier=Bridge.attackRate(s,t),interval=Bridge.interval(t)
 const base=kind+' '+num(Bridge.baseDamage(t)*Bridge.power(s,t))+'　间隔 '+num(interval/multiplier)+' 秒　射程 '+num(Bridge.reach(t,s))
 const detail={saw:'锯片半径 '+num(Bridge.bladeRadius(s)),mortar:'爆炸半径 '+num(Bridge.blastRadius(s)),
  rail:'贯穿半宽 '+num(.29+Growth.value(s,'railWidth')),bell:'减速 '+num(1.38+Growth.value(s,'bellSlow'))+' 秒',
  pod:'收尾增伤 '+Growth.value(s,'podFinish')+'%'}
 const speed=multiplier>1?'<br>攻速 '+speedNumber(1/interval)+'（+'+num((multiplier-1)*100)+'%）→ '+speedNumber(multiplier/interval)+'/s':''
 const forge=Bridge.forgeCovers(s,t)?'<br>岑 · 同层双弩攻速 +'+Bridge.forge.boost+'%':''
 return base+speed+forge+'<br>'+detail[t.k]
}
function battleInfo(t){
 if(t.wall)return '本波　耐久 '+Math.ceil(t.hp)+' / '+t.max
 if(t.k==='well')return '本波　残片 '+stage.stats.scrap
 return '本波　伤害 '+Math.round(t.damage)+'　击破 '+t.kills+'　开火 '+t.strikes
}
function showOptions(id){
 const p=Bridge.pad(stage,id),t=Bridge.on(stage,id)
 if(!p||!planMode()&&(!t||stage.phase!=='fight'))return
 arenaUI.pick=id
 const title=(t?types[t.k].name+'  '+['Ⅰ','Ⅱ','Ⅲ'][t.l-1]:p.wall?'拦截位':'塔位')+'　Z '+p.z
 let desc=t?.k==='bell'&&Fortune.has(stage,'skyBell')?'天音 · 对空':''
 if(t&&Fortune.chosen(stage,t))desc='<b>'+FortuneUI.title(stage.star)+' · '+stage.star.kills+' 击破</b><br>'+FortuneUI.trait(stage.star)
 else if(t&&stage.run&&Fortune.titles[t.k]&&t.total)desc+=' 击破 '+t.total
 if(t&&Fortune.evolved(stage,t.k))desc+='<br><b>'+Fortune.evolutions[t.k][0]+'</b>　'+Fortune.evolutions[t.k][3]
 let line=''
 if(!planMode()){
  line='<p id="liveTower">'+battleInfo(t)+'</p>'
 }else if(t){
  if(t.l<3&&t.k!=='well'){
   const cost=types[t.k].cost[t.l]
   line+=btn('up',icon('up')+'升级 '+price(cost),'solid',id,cost>stage.money)
  }
  if(!t.fixed)line+=btn('sell','拆回 '+price(Bridge.refund(stage,t)),'plain',id,false,stage.run?'拆回 '+Bridge.refund(stage,t)+' 零件，损耗 1 件':'')
  if(stage.run)line+=btn('research','研究树','line',t.k)
 }else{
  for(const k of Bridge.allowed(p)){
   const cost=types[k].cost[0]
   const label={rail:'双弩',bell:'震钟',saw:'飞锯',mortar:'抛石台'}
   const style={rail:'贯穿对空',bell:'范围减速',saw:'往返切割',mortar:'远程轰炸'}
   if(stage.star?.k===k&&!stage.star.id)style[k]='★ '+Fortune.titles[k]
   const title=p.wall?'折墙':'<span>'+label[k]+'<small>'+style[k]+'</small></span>'
   line+=btn('build',icon(k)+title+price(cost),p.wall?'solid':'',k,cost>stage.money)
  }
 }
 const el=$('options')
 el.innerHTML='<div class="bar"><h3>'+title+'</h3>'+btn('close',icon('close'),'close','',false,'关闭')+'</div>'+
  (Voyage.blessed(stage,t)?ResearchUI.veil(t.k):'')+(desc?'<p>'+desc+'</p>':'')+
  (t?'<p class="towerStats">'+towerStats(t)+'</p>':'')+'<div class="row'+(t||p.wall?'':' towerGrid')+'">'+line+'</div>'
 el.hidden=false;placeOptions()
}
function panel(title,body,closable=true){
 popup.classList.remove('atlas','journey')
 dismiss();hold=null;arenaUI.ghost=null
 $('pane').innerHTML='<div class="bar"><h2 id="panelTitle" tabindex="-1"></h2>'+(closable?btn('close',icon('close'),'close','',false,'关闭'):'')+'</div>'+body
 $('panelTitle').textContent=title
 if(!popup.open)popup.showModal()
 popup.scrollTop=0;$('panelTitle').focus({preventScroll:true})
}
function mapDiagram(id){
 const field=Terrains.maps[id]
 if(id==='spire')return '<svg class="mapSketch" aria-hidden="true" viewBox="0 0 48 44"><polyline points="2,4 37,4 37,22 44,22 44,39 19,39" class="high"/><polyline points="4,20 21,20 21,39" class="low"/><path d="M12 4V20M29 4V39" stroke="currentColor" stroke-dasharray="2 2"/><circle cx="12" cy="4" r="2"/><circle cx="21" cy="20" r="2"/><circle cx="29" cy="4" r="2"/></svg>'
 // A small plan view gives each entry the silhouette of its playable map.
 const routes=field?(id==='tide'?field.tracks.slice(0,2):id==='delta'?field.tracks.slice(0,4):field.tracks):[
  id==='valley'?[[-12,9,3],[9,9,3],[9,3],[0,0]]:[[-12,9,3],[10,9,3]],[[0,19],[0,0]]]
 if(id==='cargo')routes.push([[9,8],[0,6.65]])
 const gates=field?.gates||[{x:0,y:9}]
 const viewBox=id==='tide'?'-24 -23 48 38':field?'-24 -35 48 38':'-14 -21 28 24'
 return '<svg class="mapSketch" aria-hidden="true" viewBox="'+viewBox+'">'+
  routes.map(line=>'<polyline points="'+line.map(([x,y])=>x+','+(-y)).join(' ')+'" class="'+(line[0][2]?'high':'low')+'"/>').join('')+
  gates.map(g=>'<circle cx="'+g.x+'" cy="'+(-g.y)+'" r="'+(field?1.7:1.12)+'"/>').join('')+
  (id==='tide'?'<circle cx="0" cy="0" r="15" fill="none" style="stroke:currentColor;stroke-width:1.4"/><path d="M0 -8V0L6 4" fill="none" stroke="currentColor" stroke-width="2"/>':
    id==='rift'?'<path d="M-4 -24Q11 -36 19 -9" fill="none" stroke="currentColor" stroke-dasharray="2 1"/><circle cx="-4" cy="-24" r="3"/><circle cx="19" cy="-9" r="3"/><circle cx="1" cy="-15" r="2.8"/>':'')+
  '<path d="M0 -2 L2 0 0 2 -2 0Z"/></svg>'
}
function mapsPanel(){
 const notes={mine:'矿站 · 每波 +3',valley:'折返坡 · 残片回收',cargo:'悬仓 · 放货 / 拆仓'}
 const entries=trialMaps.map((id,i)=>{
  const current=!stage.run&&id===stage.map,wave=current?stage.wave:readSave(id)?.wave
  const prefix=current?'当前':Number.isInteger(wave)?'继续':''
  const tag=prefix?prefix+' · 第 '+(wave+1)+' 波':Bridge.waveCount({map:id})+' 波'
  const map=Terrains.maps[id]
  return btn('map',mapDiagram(id)+'<strong>0'+(i+1)+'　'+Bridge.maps[id]+'</strong><span>'+tag+'</span><small>'+(map?.note||notes[id])+'</small>','entry'+(current?' here':''),id)
 })
 panel((presentation.title||'断桥')+' · 选择关卡','<div class="atlasGrid">'+entries.join('')+'</div>'+
  '<div class="row">'+(stage.run?'':btn('restart','重开「'+Bridge.maps[stage.map]+'」','line'))+
   btn('labOpen',icon('tool')+'实验室','line')+btn(stage.run?'close':'voyage',stage.run?'返回远征':VoyageUI.label(),'solid')+'</div>')
 popup.classList.add('atlas')
}
function helpPanel(){
 const f=stage.field
 const income={delta:'矿站有 8 点耐久，每座每波多给 2 个零件。上层敌军撞矿后离场。矿站失守后，后续敌军会从矿井滑到内侧，直扑浮核。',coil:'回收井附近击杀敌人可以得残片，重甲 3 份，普通敌人 1 份。每 4 份换 1 个零件，最多 4 个。',spire:'第一次坠落后有蓝环的重甲再次落地时，冲击范围扩大。每坠落 2 次、每砸杀 4 只，各得 1 个零件。每波最多 4 个。'}[stage.map]
 panel(Bridge.maps[stage.map]+' · 守过 '+Bridge.waveCount(stage)+' 波','<div class="storySlip"><b>沿途</b><span>'+Letters.maps[stage.map]+'</span></div><p>浮核耐久归零就会失守。每波过后有 '+Bridge.income(stage)+' 个零件，剩余零件可留到下一波。</p>'+
 (f?'<p><b>地形</b>　'+f.tip+(income||Oddities.help[stage.map])+'</p><p><b>收桥</b>　每波最多收 '+f.cuts+' 座。布防时点编号可预约，首只重甲到桥心时自动收桥。预约跨波保留，再点取消。战中点桥面编号或按数字键指定一座，B 收起推荐桥。重甲落下会伤及下层敌人和墙。浮翼可飞越缺口。放大地图后可点小地图移动镜头。</p>':'')+
 (stage.map==='cargo'?'<p><b>悬仓</b>　守住货箱，下波多 1 个零件。战中点箱子或按 C，放货到桥下挡敌。收桥会同时放货。首只抵达仓库的敌人会抢走货物，空仓之后的来敌会沿索滑下。</p><p><b>拆仓</b>　布防时换 3 个零件，余下各波桥面永久断开，浮翼从缺口俯冲，不再补货。</p>':'')+
 '<p><b>布防</b>　点 ＋ 建塔，横栏筑墙。蓝线显示射界。双弩贯穿对空，震钟减速，飞锯往返切割。抛石台有 4.5 格盲区，搭配折墙留住敌群。点塔查看属性、升级或拆回。'+
 (stage.run?'主动拆塔少退 1 个零件，布防时按 Z 撤销没有损耗。</p><p><b>研究树 · U</b>　首次升级会留下本轮研究记录，换图后花零件从Ⅰ级重新建塔。某些改装会让Ⅲ级塔的介绍里浮现虚影。守过一波留下线索，在天梯井末波带着它获胜，返航后展开「授艺图鉴」。':'拆塔全额返还零件。')+'</p>'+
 (stage.run?'<p><b>成长</b>　非末波过后选一项强化，每图能重抽一次。强化叠加到 4 层，同类塔共享。过图可拿大改装，带飞锯或抛石台守住末波可获得对应的专属候选。</p>':'')+
 (f?'':'<p><b>收桥</b>　重甲经过蓝色接缝之间时收桥，可以砸伤下方的敌人和墙。之后的重甲也会落下。浮翼能飞过缺口。除非拆仓，下一波桥面复位。</p>')+
 '<p><b>'+formations[stage.origin].title+'</b>　拖到桥面或地面，自动攻击附近同层敌人。换层后有短暂冷却。缺口不能驻守。</p>'+
 (stage.run?'<p>'+Voyage.pilots[stage.origin]+' '+VoyageUI.danger(stage.map)+'</p>':'')+
 sub('空格 开战或暂停　B 收桥　X 倍速　Z 撤销　F 复位。拖空地平移，滚轮或双指缩放。眼睛图标可看桥下。')+
 FieldBook.book(stage.map)+btn('close','继续','solid fill'))
}
function policyPanel(){
 const choices=['手动　B','重甲抵达','重甲抵达 ＋ 桥下 ≥ 3']
 const booked=stage.preset?.length
 panel('收桥时机', (booked?sub('切换后取消预约 '+stage.preset.map(i=>'①②③'[i]).join('')):'')+
  choices.map((label,i)=>btn('policy',(!booked&&stage.policy===i?icon('check'):'')+label,'fill '+(!booked&&stage.policy===i?'solid':'line'),i)).join(''))
}
function resultPanel(){
 if(stage.run){VoyageUI.result();return}
 const s=stage,w=s.phase==='won',lost=s.phase==='lost',m=s.map==='mine',st=s.stats
 const title=lost?'浮核失守':w?Bridge.maps[s.map]+' · 守住了':'第 '+(s.wave+1)+' 波守住了'
 const cargo=s.map==='cargo',all=[...s.log,st]
 const label={loaded:'保住货箱',stolen:'货箱被抢',moving:'已放货',landed:'已放货',gone:'已拆仓'}[s.cargo]
 const payout=s.field?(s.map==='delta'?'守矿 +':'回收 +')+st.bonus:m?(s.mine?'守矿 +3':'矿站失守 +0'):cargo?label+' +'+st.bonus:'回收 +'+st.bonus
 const reason=lost?'第 '+(s.wave+1)+' / '+Bridge.waveCount(s)+' 波　'+Bridge.waveName(s):
  w?Bridge.waveCount(s)+' 波共击破 '+all.reduce((sum,a)=>sum+a.killed,0)+' 只来敌，浮核剩余 '+s.hp+' / '+Bridge.maxHP(s)+'。':
  '基础 +'+Bridge.income(s)+'　'+payout+'　下波可用 '+s.money+' 零件'
 const info=s.field?(s.map==='tide'?'倒潮折返 '+(st.turned||0)+' 只':s.map==='rift'?'近门重甲 '+(st.stars||0)+' 只':s.map==='delta'?'双矿耐久 '+s.mines.join(' / '):s.map==='coil'?'井边收集 '+st.scrap+' 份残片':'坠落 '+st.falls+' 次，连坠 '+st.chain+' 次') :cargo?(w?'共守住 '+all.filter(a=>a.cargo==='loaded').length+' 箱，放下 '+all.filter(a=>['landed','moving'].includes(a.cargo)).length+' 箱，被抢 '+all.filter(a=>a.cargo==='stolen').length+' 箱。':
  s.scrapped?'悬仓已拆，下一波仍是断桥。':'下波补货，桥面复位。'):m?(s.mine?'矿站耐久 '+s.mine+' / 6':'矿站已毁'):'收集 '+st.scrap+' 份残片'
 const ids=trialMaps,next=ids[(ids.indexOf(s.map)+1)%ids.length]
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
 if(LabUI.action(act,arg)||VoyageUI.action(act,arg))return
 if(act==='acceptDeal'||act==='declineDeal'){
  if(Fortune.contract(s,act==='acceptDeal')){saveStage();syncStage()}
  return
 }
 if(act==='enemyPower'||act==='baseHP'){
  if(Bridge.devBoost(s,act)){saveStage();syncStage();playSound('buy')}
  return
 }
 if(act==='shift'){if(Bridge.shift(s))syncStage();return}
 if(act==='close'){closePanels();return}
 if(act==='help'){helpPanel();return}
 if(act==='maps'){mapsPanel();return}
 if(act==='restart'){
  panel('重开'+Bridge.maps[s.map],'<p>回到第一波，清除这张图的布防进度。其他地图不受影响。</p><div class="row">'+btn('close','取消','plain')+btn('fresh','重开本图','solid')+'</div>');return
 }
 if(act==='map'||act==='fresh'){
  if(act==='map'&&!s.run&&arg===s.map){closePanels();return}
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
  if(s.run&&!s.run.rewinds)return
  panel('重新布防','<p>回到这一波开战前，撤销本波的战斗结果。'+(s.run?'消耗 1 次回溯，当前剩余 '+s.run.rewinds+' 次。':'')+'</p><div class="row">'+btn('close','取消','plain')+btn('retry','重新布防','solid')+'</div>');return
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
  else if(s.phase==='fight'){
   arenaUI.paused=!arenaUI.paused
   if(arenaUI.pick){syncStage();saveStage();return}
  }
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
  if(stage.phase==='fight'&&!t)continue
  const [u,v]=screenPt(p),h=t?S*(p.wall?1.6:t.k==='rail'?2.25+.33*(t.l-1):2.28)*V:0
  const d=Math.hypot(u-x,clamp(y,v-h,v)-y)
  if(d<Math.max(17,S*(t?.87:.73))&&d<distance){best=p.id;distance=d}
 }
 return best
}
function heroPosition(x,y){
 if(stage.field){
  for(const z of Bridge.floors(stage)){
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
function labDrop(x,y){
 let tile=-1,best=Math.max(S*1.6,17)
 for(const [i,p] of stage.field.pads.entries()){
  const [a,b]=screenPt(p)
  const d=Math.hypot(x-a,y-b)
  if(d<best){best=d;tile=i}
 }
 return tile
}
document.addEventListener('pointerdown',wakeAudio,{capture:true})
// Freeze the simulation on press, even when a tap spans a HUD refresh.
// Keyboard and assistive activation still use the button's native click.
document.addEventListener('pointerdown',e=>{
 if(e.isPrimary&&e.button===0&&e.target.closest('button[data-act=labPause]:enabled'))LabUI.action('labPause')
})
document.addEventListener('click',e=>{
 if(e.target.closest('#labEntry')){e.preventDefault();LabUI.enter();return}
 const b=e.target.closest('button[data-act]')
 if(b?.dataset.act==='labPause'&&e.detail>0)return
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
 const item=stage.lab?LabInspect.hit(stage,x,y):null
 const hero=stage.lab?item?.kind==='hero'||HeroDesk.aiming():Math.hypot(x-hx,y-hy)<Math.max(16,S*.95)
 hold={x,y,id,hero,moved:false,vx:view.x,vy:view.y,item}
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
  if(stage.hero.role&&HeroDesk.aiming()){
   arenaUI.ghost=HeroDesk.destination(x,y);lastDraw=-1e3;return
  }
  if(e.pointerType!=='touch'&&!arenaUI.pick){
   arenaUI.hover=stageHit(x,y)
   canvas.style.cursor=(arenaUI.hover||stage.lab&&LabInspect.hit(stage,x,y)||cargoHit(x,y)||gateHit(x,y))?'pointer':'grab'
  }
  return
 }
 if(hold.id!==id)return
 if(Math.hypot(x-hold.x,y-hold.y)>5)hold.moved=true
 if(!hold.moved)return
 if(stage.hero.role&&hold.hero){
  arenaUI.ghost=HeroDesk.destination(x,y);lastDraw=-1e3
 }else if(stage.pile&&hold.item?.kind==='tower'&&!hold.item.unit.wall){
  hold.tile=labDrop(x,y);lastDraw=-1e3
 }else if(hold.hero)arenaUI.ghost=heroPosition(x,y)
 else{
  const limit=stage.field?Math.max(.86,view.zoom*.55):.86
  view.x=clamp(hold.vx+x-hold.x,-W*limit,W*limit)
  view.y=clamp(hold.vy+y-hold.y,-H*limit,H*limit)
  bridgeCamera()
  if(stage.lab)lastDraw=-1e3
 }
})
function releaseStage(e){
 pointers.delete(e.pointerId)
 if(pointers.size<2)pinch=null
 if(!hold||hold.id!==e.pointerId)return
 const down=hold
 hold=null;arenaUI.ghost=null
 if(e.type!=='pointerup'||popup.open)return
 if(down.moved&&stage.hero.role&&down.hero){
  LabUI.moveHero(HeroDesk.destination(e.clientX,e.clientY))
 }else if(down.moved&&stage.pile&&down.tile!==undefined){
  LabUI.place(down.item.unit.k,labDrop(e.clientX,e.clientY));lastDraw=-1e3
 }else if(down.moved&&down.hero){
  const p=heroPosition(e.clientX,e.clientY)
  if(p&&Bridge.moveHero(stage,p)){
   playSound('guide');syncStage()
   if(planMode())saveStage()
  }
 }else if(!down.moved){
  if(stage.lab){LabUI.pick(stageHit(down.x,down.y),down.item,down.x,down.y);return}
  if(FortuneUI.tap(stage,down.x,down.y)){syncStage();return}
  if(cargoHit(down.x,down.y)){action('cargo');return}
  const id=stageHit(down.x,down.y)
  const g=gateHit(down.x,down.y)
  if(g){
   const distance=p=>{const [x,y]=p;return Math.hypot(x-down.x,y-down.y)}
   if(!id||distance(gatePosition(g))<distance(screenPt(Bridge.pad(stage,id)))){
    action(planMode()?'reserve':'trigger',g.id);return
   }
  }
  if(id)showOptions(id)
  else if(!stage.field&&stage.phase==='fight'&&!stage.open){
   const [x,y]=project(0,bridgeY,deck)
   if(Math.hypot(x-down.x,y-down.y)<S*1.43)action('trigger')
  }
 }
}
for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,releaseStage)
// A canvas tap is handled on pointerup. Its compatibility click can otherwise
// hit a button in the menu that just opened under the same finger.
canvas.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false})
canvas.addEventListener('wheel',e=>{
 e.preventDefault()
 zoomAt(view.zoom*Math.exp(-e.deltaY*.0011),e.clientX,e.clientY)
},{passive:false})
popup.addEventListener('cancel',e=>{e.preventDefault();closePanels()})
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(stage.lab){
  if(e.code==='Escape'&&HeroDesk.aiming()){HeroDesk.aim(false);return}
  if(stage.hero.role&&!e.target.closest('input,select')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
   const p=stage.hero.home
   e.preventDefault()
   LabUI.moveHero(Pile.rally(stage.lab.scene,p.x+(e.code==='ArrowLeft'?-.5:e.code==='ArrowRight'?.5:0),
    p.y+(e.code==='ArrowDown'?-.5:e.code==='ArrowUp'?.5:0)))
   return
  }
  if(e.code==='Escape'){if(LabInspect.current())LabInspect.command('inspectClose');else LabUI.leave();return}
  if(e.target.closest('input,select,button')&&e.code!=='KeyL')return
  const act={Space:stage.phase==='fight'?'labPause':'labRun',KeyL:'labExit',KeyR:'labRepeat',KeyX:'labRate',KeyF:'labFit'}[e.code]
  if(act){e.preventDefault();LabUI.action(act)}
  return
 }
 if(e.code==='KeyL'&&!e.target.closest('input,select')){e.preventDefault();LabUI.enter();return}
 if(popup.open)return
 if(stage.field&&['Digit1','Digit2','Digit3'].includes(e.code)){
  e.preventDefault();action(planMode()?'reserve':'trigger',Number(e.code.at(-1))-1);return
 }
 const k={Space:'go',KeyT:'shift',KeyR:'voyage',KeyU:stage.run?'research':null,KeyC:'cargo',KeyB:'trigger',KeyF:'fit',KeyX:'rate',KeyZ:'undo',Escape:'close'}[e.code]
 if(!k)return
 e.preventDefault();wakeAudio();action(k)
})
function resizeStage(){clearStageInput();resize();fitStage();syncStage();if(stage.lab&&LabInspect.current())LabInspect.place()}
window.addEventListener('resize',resizeStage)
window.addEventListener('blur',clearStageInput)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&stage.phase==='fight'){arenaUI.paused=true;syncStage()}
 audioEngine?.levels(slot.settings,document.hidden);lastFrame=0
})
function bridgeFrame(ms){
 const sec=lastFrame?Math.min(.15,(ms-lastFrame)*.001):0
 lastFrame=ms
 if(stage.lab){LabUI.frame(sec,ms);requestAnimationFrame(bridgeFrame);return}
 const run=active()
 if(run){
  // Preserve a few frames for the first impact even at 8×.
  const impact=stage.flash>0&&stage.stats.falls===1&&stage.stats.crushed>0
  debt+=sec*FortuneUI.rate(stage,impact?Math.min(arenaUI.rate,1.5):arenaUI.rate)
  while(debt>=dt&&stage.phase==='fight'){
   Bridge.tick(stage);debt-=dt
  }
  for(const key of stage.sounds)playSound(key)
  stage.sounds.length=0
  if(stage.phase!=='fight'){
   if(stage.run){Voyage.finish(stage);saveStage()}
   debt=0;clearStageInput();syncStage();resultPanel()
  }else if(ms-lastMeters>84){
   lastMeters=ms
   syncStage()

  }
 }else if(planMode()&&!popup.open){
  elapsed+=sec
  if(stage.discovery&&ms>stage.discovery.until){stage.discovery=null;FortuneUI.hud(stage)}
 }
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
restoreStage(initialMap());resizeStage()
if(!LabUI.openHash()){
 if(location.hash==='#run'||!location.hash&&VoyageUI.wasPlaying())VoyageUI.enter()
 else saveStage()
}
window.addEventListener('hashchange',()=>{
 const map=location.hash.slice(1)
 if(LabUI.openHash())return
 if(stage.lab)LabUI.leave()
 if(map==='run')VoyageUI.enter()
 if(trialMaps.includes(map)&&(stage.run||map!==stage.map))action('map',map)
})
requestAnimationFrame(bridgeFrame)
