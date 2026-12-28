'use strict'
const LabUI=(()=>{
 const key=typeof FoldProfile==='undefined'?'fold.bridge.lab.v1':FoldProfile+'lab'
 const root=$('lab'),L=Lab,I=LabInspect
 const fmt=n=>Number(n.toFixed(3))
 let c=L.defaults(),side='tower',speed=2,previous=null,prior=null,storing=true,computing=false
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(L.valid(saved)&&saved.map!=='pile')c=saved
 }catch{}
 const spec=()=>c.towers[c.tower][c.level-1]
 const foeId=()=>side==='guest'&&c.guest||c.enemy
 function group(id){
  if(['count','spacing','every'].includes(id))return c
  if(id==='opening')return {opening:c.delays[c.tower]}
  if(id==='stackLimit'||side==='physics')return c.physics
  if(Branches.params[id])return c.tuning
  if(side==='tower')return spec()
  if(side==='magic')return c.magic
  const q=c.foes[foeId()]
  return q.motion&&Object.hasOwn(q.motion,id)?q.motion:q
 }
 const branch=()=>side==='tower'&&c.branches?.[c.tower]||Branches.book[c.scene]&&c.branches[Branches.book[c.scene][0]]
 const enchanted=()=>c.map==='pile'&&c.rune!=='none'
 const showHero=()=>side==='hero'||c.scene==='heroes'&&!(side==='magic'&&enchanted())&&!branch()
 let standard=c,slow=false,lastScene='pile'
 const presets=new Map()
 const baselines=new Map()
 const events={
  gate:['回送','returns'],frost:['碎冰','shatters'],star:['升空','grabs'],bond:['传伤','echoes'],
  ladder:['翻墙','scaled'],
  pile:['坍塌','collapses'],stomp:['重踏','steps'],charge:['冲撞','rams'],
  flight:['闪避','dodged'],mortar:['爆炸','blastHits'],shock:['传导','arcs'],
  cut:['裂伤','bleedDamage'],relay:['砸落','spikes'],convoy:['掀飞','tossed'],domino:['碰撞','collisions'],leap:['越墙','vaults']
 }
 function cue(){
  if(showHero())return HeroDesk.cue(c)
  if(enchanted()&&!c.magic.auto)return ['入阵','ready']
  const id=branch()
  if(id==='anchor'&&c.rune==='frost'&&side==='tower')return ['护冰','anchorIce']
  if(id&&side!=='magic')return [Branches.book[id][2],id]
  if(enchanted()&&(side==='magic'||Magic.extra[c.scene]))return events[c.rune]
  if(Branches.book[c.scene])return ['入场','entry']
  if(Magic.extra[c.scene])return ['接触','contact']
  if(c.scene==='ladder'&&!c.guest){
   const q=c.foes[c.enemy],cap=c.physics.stackLimit
   const reach=(cap-1)*(q.r*2+.16)+q.r
   if(cap===1||q.heavy||q.air)return ['接触','contact']
   if(reach<Bridge.on(stage,'wall').spec.height)return ['堆满','peak']
  }
  return events[c.scene]
 }
 function defaultSide(){
  if(c.scene==='heroes'||c.heroes?.id)return 'hero'
  if(c.map!=='pile'||Branches.book[c.scene])return 'tower'
  if(enchanted())return 'magic'
  if(c.scene==='convoy'&&c.guest)return 'guest'
  if(['convoy','stomp','charge','flight'].includes(c.scene))return 'enemy'
  return ['ladder','mortar','shock','cut'].includes(c.scene)?'tower':'physics'
 }
 let seek=null
 try{
  const id=Branches.sceneID(localStorage.getItem(key+'.lastScene'))
  if(id&&Object.hasOwn(Pile.scenes,id))lastScene=id
 }catch{}
 function settings(id){
  if(presets.has(id))return presets.get(id)
  try{
   const legacy={rotor:'sever',bounce:'wire'}[id]
   const raw=localStorage.getItem(key+'.scene.'+id)??(legacy?localStorage.getItem(key+'.scene.'+legacy):null)
   const saved=L.upgrade(JSON.parse(raw))
   if(L.valid(saved)&&saved.scene===id)return saved
  }catch{}
  return L.pileDefaults(id)
 }
 function save(){
  const comparison=root.querySelector('.heroCompare[open]')
  if(comparison)comparison.open=false
  if(c.map==='pile'){lastScene=c.scene;presets.set(c.scene,c)}
  else standard=c
  try{
   localStorage.setItem(key+(c.map==='pile'?'.scene.'+c.scene:''),JSON.stringify(c))
   if(c.map==='pile')localStorage.setItem(key+'.lastScene',c.scene)
   storing=true
  }catch{storing=false}
 }
 function section(title,attrs,scope,open=true){
  if(!attrs.length)return ''
  return '<details class="physical"'+(open?' open':'')+'><summary>'+title+'<small>'+scope+'</small></summary>'+attrs.map(control).join('')+'</details>'
 }
 function physicsEditor(){
  const forces=section('受力与落地',['stackLimit','gravity','mass','inertia','impact','radius'],'全场共用')
  const slide=section('滑行与碰撞',['transfer','drag'],'全场共用')
  return '<p class="labScope">在「'+(c.guest?'混编':foe[c.enemy].name)+'」调重踏、冲撞和飞行。选工事可调声波、弹道和异常效果。</p>'+
   (c.scene==='domino'?slide+forces:forces+slide)+'<div class="labExtras">'+btn('labReset',icon('reset')+'还原物理参数','small')+'</div>'
 }
 function motionEditor(){
  const id=foeId(),q=c.foes[id],name=foe[id].name
  const stomp=section('重踏震地',L.motion.stomp,!q.air&&q.heavy?name:'需地面重甲',!q.air&&q.heavy)
  const charge=section('助跑冲撞',L.motion.charge,q.air?'需地面行进':'需移速 ≥ 3 格/秒',!q.air&&q.speed>=3)
  const flight=section('飞行轨迹',L.motion.flight,q.air?name:'需开启飞行',q.air)
  return q.air?flight+stomp+charge:q.heavy&&c.scene!=='charge'?stomp+charge+flight:charge+stomp+flight
 }
 function towerEffects(path){
  const titles={bell:'声波',rail:'瞄准与击退',mortar:'弹道与爆风',pod:'电弧',saw:'裂伤'}
  const omit={gather:['lift'],hammer:['lift'],seed:['chain','jolt'],arcnet:['chain'],pit:['burn','duration','gust'],sticky:['burn','duration','gust']}
  const ids=(L.effects[c.tower]||[]).filter(k=>!omit[path]?.includes(k))
  return section(ids.length===1&&ids[0]==='arc'?'炮弹轨迹':titles[c.tower],ids,Growth.groups[c.tower][0]+' · '+['','Ⅰ','Ⅱ','Ⅲ'][c.level]+'级')
 }
 const select=(key,items,label)=>'<select data-choice="'+key+'" aria-label="'+label+'">'+Object.entries(items).map(([k,v])=>
  '<option value="'+k+'"'+(String(c[key])===k?' selected':'')+'>'+v+'</option>').join('')+'</select>'
 function control(id){
  const value=group(id)[id]
  const tower=side==='tower'&&c.tower,help=LabHelp.describe(id,tower)
  if(typeof value==='boolean'){
   const name={air:'飞行',heavy:'重甲',auto:'自动施放'}[id]
   return LabHelp.check(id,name,help,'<input type="checkbox" data-param="'+id+'" '+(value?'checked':'')+'>')
  }
  const [title,min,max,step]=L.limits(c.tower,id)
  const name=id==='hp'&&!tower?'生命':id==='duration'?(tower==='saw'?'裂伤时长 · 秒':'灼烧时长 · 秒'):title
  const rng={hp:Math.max(500,foe[foeId()].hp*2),damage:250,rate:10,range:24,bite:150,hit:80,speed:6,velocity:100,count:60,cost:30}[id]||max
  const data=' data-param="'+id+'" aria-label="'+name+'" aria-describedby="help-'+id+'" min="'+min+'" value="'+fmt(value)+'"'
  return LabHelp.row(id,name,help,'<input type="range"'+data+' max="'+Math.min(max,Math.max(value,rng))+'" step="'+step+'">'+
   '<input type="number"'+data+' max="'+max+'" step="'+(step===1?'1':'any')+'">')
 }
 function mounts(){
  return '<div class="mounts">'+stage.field.pads.map((p,i)=>{
   const k=Object.keys(c.tiles).find(k=>c.tiles[k]===i)
   const label='塔位 '+(i+1)+(k?' · '+Growth.groups[k][0]:'')
   return '<button data-act="labPlace" data-arg="'+i+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+(k===c.tower)+'">'+(k?icon(k):'·')+'</button>'
  }).join('')+'</div>'
 }
 function magicEditor(){
  const choice='<div class="labChoice spellChoice">'+select('rune',Magic.names,'法阵')+(enchanted()?control('auto'):'')+'</div>'
  if(!enchanted())return choice
  const fields=['site',...Magic.extra[c.rune],'area','period','holdTime']
  return choice+fields.map(control).join('')+'<div class="labExtras">'+btn('labReset',icon('reset')+'还原法阵','small')+'</div>'
 }
 function branches(){
  const id=c.branches[c.tower]
  const choices=['',...Branches.choices(c.tower)]
  return '<div class="labBranches">'+choices.map(k=>selectBtn('labBranch',k,k?Branches.book[k][1]:'原型',k===id)).join('')+'</div>'+
   (id?'<div class="branchTuning">'+Branches.fields(id).map(control).join('')+'</div>':'')
 }
 function edit(){
  if(side==='hero')return HeroDesk.editor(c)
  if(side==='magic')return magicEditor()
  if(side==='physics')return physicsEditor()
  const tower=side==='tower'
  const enemies=Object.fromEntries(Object.keys(c.foes).map(k=>[k,foe[k].name+(L.main.includes(k)?'':' · 基础靶')]))
  const fire=c.tower==='well'?c.muted?.well?'回收':'停收':c.muted?.[c.tower]?'开火':'停火'
  const headings=tower?(stage.pile?'<b>'+Growth.groups[c.tower][0]+'</b>'+(c.tower!=='wall'?btn('labFire',fire,'small'):btn('labFix','修复','small')):select('tower',Object.fromEntries(Object.keys(c.towers).map(k=>[k,Growth.groups[k][0]])),'塔种'))+
   '<div class="labLevels">'+c.towers[c.tower].map((_,i)=>selectBtn('labLevel',i+1,['Ⅰ','Ⅱ','Ⅲ'][i],c.level===i+1)).join('')+'</div>':
   select('enemy',enemies,'主敌')+(stage.pile?select('guest',{'':'＋ 混编',...enemies},'混编敌人'):'')
  const mixed=!tower&&c.guest?control('every')+'<div class="mixSelect">'+['enemy','guest'].map(k=>selectBtn('labSide',k,foe[c[k]].name,k===side)).join('')+'</div>':''
  const data=tower?spec():c.foes[foeId()]
  const path=tower&&c.branches?.[c.tower]
  const unused=path&&c.tower==='saw'?['blades','delay','spread',...(path==='bounce'?['width']:[])]:path&&c.tower==='well'?['cap']:[]
  const attrs=Object.keys(data).filter(k=>typeof data[k]==='number'&&!unused.includes(k)&&!(stage.pile&&tower&&L.effects[c.tower]?.includes(k)))
  if(stage.pile&&tower&&c.tower==='wall'){
   attrs.splice(attrs.indexOf('height'),1)
   attrs.unshift('height','stackLimit')
  }
  let editor='<div class="labChoice">'+headings+'</div>'+mixed
  if(!tower){
   editor+='<div class="labFlags">'+control('air')+control('heavy')+'</div>'
   if(stage.pile)editor+='<p class="labScope">'+foe[foeId()].name+' · 同种敌人共用参数，每只独立触发。</p><div id="labMotion">'+motionEditor()+'</div>'
  }else if(stage.pile){
   editor+=branches()
   if(c.tower!=='wall')editor+=mounts()+(c.tower==='well'?'':control('opening'))+towerEffects(path)
  }
  const extra=tower&&c.tower!=='well'&&!stage.pile?LabHelp.check('support','辅助双弩',LabHelp.describe('support'),'<input type="checkbox" data-choice="support" '+(c.support?'checked':'')+'>'):''
  return editor+attrs.map(control).join('')+'<div class="labExtras">'+extra+
   btn('labReset',icon('reset')+(stage.pile&&!tower?'还原'+foe[foeId()].name:'还原'),'small')+'</div>'
 }
 function panelUI(){
  const m=stage.field
  const active=Heroes.book[stage.hero.role]
  root.style.setProperty('--hero',active?.color||'#5731a1')
  root.classList.toggle('withHero',!!active)
  root.classList.toggle('editingHero',side==='hero')
  root.style.setProperty('--spell',MagicArt.ink(c.rune))
  const lanes=Object.fromEntries(m.lanes.map(l=>[l.id,'线 '+(l.id+1)+' · Z '+(l.nodes[0][2]||0)]))
  if(c.map==='tide')delete lanes[2]
  const options=Object.fromEntries(L.slots(c).map((p,i)=>[p.id,'位 '+pad(i+1)+' · Z '+fmt(p.z)]))
  root.innerHTML='<section id="labDesk"><header>'+icon('tool')+'<b>'+(stage.pile?(side==='hero'?'英雄实验室':'物理实验室'):'实验室')+'</b>'+
   btn('heroLab',icon('pilot')+'英雄','small heroOpen','',false,'英雄演武')+
   btn('labPile',icon('swap')+(stage.pile?'返回靶场':'物理实验室'),'small labSwitch')+btn('labExit',icon('close'),'small','',false,'退出实验室')+'</header>'+
   '<div class="labScroll">'+
   (typeof FoldAppearance==='undefined'?'<a id="trialEntry" target="_blank" rel="noopener" href="折阵·试炼场.html#'+
    (active?'roster/'+stage.hero.role:'labs')+'">'+(active?active.name+' · '+active.title:'全部实验室')+'<span>试炼场 ↗</span></a>':'')+
   (stage.pile?'<div class="scenePicker">'+btn('labPrev','‹','small','',false,'上一个场景')+select('scene',Object.fromEntries(Object.entries(Pile.scenes).map(([k,v],i)=>[k,pad(i+1)+'　'+v[0]])),'物理场景')+btn('labNext','›','small','',false,'下一个场景')+'</div>'+
    Chimes.panel()+'<div class="pileStrip">'+Pile.kinds.map(k=>selectBtn('labTower',k,icon(k)+Growth.groups[k][0]+(c.muted[k]?'':'<i></i>'),k===c.tower)).join('')+btn('labSamples','分支试验','small','',false,'跳至分支试验')+'</div>':
    '<div class="labMap">'+select('map',Object.fromEntries(Object.entries(L.maps).map(([k,v])=>[k,v.name])),'地图')+
    select('lane',lanes,'来敌线路')+select('slot',options,'塔位')+'</div>'+Chimes.panel())+
   (m.gates.length?'<div class="labGates">'+icon('down')+m.gates.map(g=>selectBtn('labGate',g.id,'①②③'[g.id],c.preset.includes(g.id))).join('')+'</div>':'')+
   '<div class="labWave">'+control('count')+control('spacing')+'</div>'+
   '<nav>'+selectBtn('labSide','tower',icon(c.tower)+Growth.groups[c.tower][0],side==='tower')+
   selectBtn('labSide','enemy',icon('alert')+(c.guest?'混编':foe[c.enemy].name),side==='enemy'||side==='guest')+
   (stage.pile?selectBtn('labSide','physics',icon('settings')+'物理',side==='physics')+selectBtn('labSide','magic','✧ 法阵',side==='magic')+
    selectBtn('labSide','hero',icon('pilot')+'英雄',side==='hero'):'')+'</nav>'+
   '<div id="labEdit">'+edit()+'</div>'+
   '<div class="labFiles">'+btn('labExport',icon('download')+'导出','small')+btn('labImport',icon('upload')+'导入','small')+
   btn('labAll','全部还原','small')+'<input type="file" id="labFile" accept=".json" hidden></div></div>'+
   '<div class="labActions">'+btn('labRun',icon('go')+'试打','solid')+(stage.pile?btn('labCue','跳至'+cue()[0],'line'):'')+btn('labInstant','即时测算','line')+'</div></section>'+
   (enchanted()?btn('labCast','施放','labCast'):'')+
   '<div class="labToolbar">'+btn('labToggle',icon('settings'),'small','',false,'调参面板')+
   btn('labPause',icon('pause'),'small','',false,'暂停')+btn('labRepeat',icon('reset'),'small','',false,'重测')+
   (stage.pile?selectBtn('labSlow','','¼×',slow)+btn('labStep','▸│','small','',false,'单帧 · 1/60 秒'):'')+
   btn('labRate',speed+'×','small')+btn('labFit',icon('fit'),'small','',false,'复位视角')+
   '<span id="labTime"></span>'+btn('labExit',icon('close'),'small','',false,'退出实验室')+'</div>'+HeroDesk.strip(stage)+'<section id="labReport" aria-live="off"></section>'
  for(const b of root.querySelectorAll('[data-act=labBranch]')){
   const id=b.dataset.arg
   b.title=id?Branches.book[id][3]:'恢复原型'
  }
  $('labFile').onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   try{
    if(file.size>100000)throw Error()
    const next=L.upgrade(JSON.parse(await file.text()))
    if(!L.valid(next))throw Error()
    if(!previous)return
    c=next;side=defaultSide();slow=false;reset(true)
   }catch{root.querySelector('[data-act=labImport]').textContent='文件无效'}
  }
  meter()
 }
 function score(r){
  const id=branch()
  if(id&&side!=='magic'){
   const also={anchor:['护冰',r.anchorIce],tether:['拉回',r.pullbacks],gather:['碰撞',r.collisions],
    hammer:['落地伤害',r.impactDamage],rotor:['命中',r.rotorHits],bounce:['最多连跳',r.longestBounce],
    sticky:['命中',r.trapHits],pit:['总停顿/秒',r.pitTime],seed:['漏怪',r.escaped],arcnet:['电伤',r.netDamage],
    spring:['碰撞',r.collisions],echo:['回声命中',r.reflectedHits],magnet:['消耗残片',r.spent],forge:['修复',r.patchHP]}
   const [label,n]=also[id]
   return [[Branches.book[id][2],r[id]||0],[label,n||0],id==='seed'?['墙耐久',Math.ceil(Bridge.on(stage,'wall').hp)]:['漏怪',r.escaped]]
  }
  if(Branches.book[c.scene]&&!(side==='magic'&&enchanted()))return [['墙耐久',Math.ceil(Bridge.on(stage,'wall').hp)],['零件',r.parts],['漏怪',r.escaped]]
  const values={
   gate:[['回送',r.returns],['空中回送',r.airReturns],['越墙',r.vaults]],
   frost:[['碎冰',r.shatters],['连爆峰值',r.chainPeak],['冰爆伤害',r.frostDamage]],
   star:[['升空',r.grabs],['砸落',r.drops],['落地伤害',r.impactDamage]],
   bond:[['连结',r.bound],['回声',r.echoes],['传递伤害',r.sharedDamage]],
   ladder:[['最高层',r.peak],['翻墙',r.scaled],['漏怪',r.escaped]],
   pile:[['堆叠',r.climbs],['击飞',r.lifts],['翻墙',r.scaled]],
   charge:[['冲撞',r.rams],['撞伤',r.ramDamage],['破墙',r.breaches]],
   stomp:[['重踏',r.steps],['震墙',r.quakes],['震伤',r.wallDamage]],
   flight:[['命中',r.airHits],['闪避',r.dodged],['漏怪',r.escaped]],
   mortar:[['爆风命中',r.blastHits],['灼烧',r.burnDamage],['漏怪',r.escaped]],
   cut:[['裂伤',r.bleedDamage],['坍塌',r.collapses],['漏怪',r.escaped]],
   shock:[['传导',r.arcs],['麻痹 / 秒',r.shockTime],['漏怪',r.escaped]],
   convoy:[['掀飞',r.tossed],['波及',r.impacts],['落地伤害',r.impactDamage]],
   domino:[['碰撞',r.collisions],['最长连撞',r.series],['碰撞伤害',r.collisionDamage]],
   leap:[['越墙',r.vaults],['撞回',r.catches],['空中击退',r.pushes]],
   relay:[['击飞',r.lifts],['砸落',r.spikes],['落地伤害',r.impactDamage]]
  }
  const key=enchanted()&&(side==='magic'||Magic.extra[c.scene])?c.rune:c.scene
  return values[key].map(([k,n])=>[k,n||0])
 }
 function readouts(s,r){
  if(showHero())return HeroDesk.readouts(s,r)
  const fields=[['DPS',r.dps],[s.towers.length>1?'总伤害':'伤害',r.damage],['击破',r.kills],['漏怪',r.escaped],['漏伤',r.leaks]]
  const wall=s.pile&&Bridge.on(s,'wall'),siege=['stomp','charge'].includes(c.scene)
  if(siege)fields.splice(0,3,['墙耐久',Math.ceil(wall.hp)],['首次接触',r.contact?+r.contact.toFixed(1)+' s':'—'],['通过',r.escaped])
  if(c.scene==='ladder')fields.splice(0,2,['墙高',fmt(wall.spec.height)+' 格'],['墙耐久',Math.ceil(wall.hp)])
  if(s.pile)fields.splice(3,2,...score(r))
  else if(c.tower==='well')fields.push(['零件',r.parts])
  else if(c.tower==='wall')fields.push(['耐久',r.remaining])
  else fields.push(['开火',r.shots])
  return fields
 }
 function spellButton(s){
  const el=root.querySelector('[data-act=labCast]')
  if(!el)return
  el.hidden=s.phase!=='fight'
  if(el.hidden)return
  const a=s.seal,active=a.until>s.t,drop=active&&c.rune==='star'
  const time=x=>Math.max(0,x-s.t).toFixed(1)+'s'
  const list=Magic.targets(s)
  el.disabled=computing||!drop&&!Magic.canCast(s,false,list)
  const label=drop?'砸落 · '+time(a.until):active?'持续 '+time(a.until):!Magic.ready(s)?'冷却 '+time(a.next):
   el.disabled?'等待入阵':c.rune==='gate'?'开门':'施放 ×'+list.length
  el.textContent=Magic.names[c.rune]+'　'+label
 }
 function meter(){
  I.refresh()
  HeroDesk.meter(stage)
  const s=stage,r=L.results(s),f=s.phase==='fight'
  const wall=s.pile&&Bridge.on(s,'wall'),siege=['stomp','charge'].includes(c.scene)
  const fields=readouts(s,r),ref=baselines.get(c.scene)
  const showRef=ref&&!f,done=s.phase==='won'||s.phase==='limit'
  const format=v=>typeof v==='number'?Number(v.toFixed(1)):v
  const last=prior?.result
  const mode=showHero()?'':branch()
  const title=showHero()?icon('pilot')+(s.hero.role?HeroDesk.heroTitle(s.hero):'空位'):mode?icon(Branches.book[mode][0])+Branches.book[mode][1]:s.pile?icon(c.tower)+(Branches.book[c.scene]?'原型':Pile.scenes[c.scene][0]):icon(c.tower)+Growth.groups[c.tower][0]+['',' Ⅰ',' Ⅱ',' Ⅲ'][c.level]
  $('labReport').innerHTML='<div class="labTitle">'+title+' × '+(c.guest?'混编':foe[c.enemy].name)+' · '+c.count+
   '<i title="总造价">'+icon('part')+r.cost+'</i><span>'+(storing?'':'未保存　')+(f?arenaUI.paused?'已暂停':seek?'定位中':computing?'测算中':'试打中':s.phase==='plan'?'就绪':s.phase==='limit'?'时间上限':'结束')+'</span>'+
   (showRef?btn('labRecall','恢复参数','small'):'')+(s.pile&&(done||showRef)?btn('labPin',ref?'取消对照':'设为对照','small'):'')+'</div>'+
   '<div class="labFigures">'+fields.map(([name,v])=>'<div>'+name+'<b>'+format(v)+'</b>'+(showRef?'<small>'+format(ref.fields.find(([key])=>name===key)?.[1]??'—')+'</small>':'')+'</div>').join('')+'</div>'+
   (showRef?'':s.pile?'<div class="lastLab">'+(enchanted()?Magic.names[c.rune]+'　施放 '+(r.casts||0)+'　漏怪 '+r.escaped:c.scene==='ladder'?'上限 '+c.physics.stackLimit+' 层　堆叠 '+(r.climbs||0)+'　坍塌 '+(r.collapses||0):siege?'峰值冲击 '+Number((r.maxForce||0).toFixed(1))+'　击破 '+r.kills+'　总伤害 '+Math.round(r.damage):
    (r.peak?'最高 '+r.peak+' 层　坍塌 '+r.collapses+'　':'')+'墙 '+Math.ceil(wall.hp)+'　击退 '+(r.pushes||0)+'　波及 '+(r.impacts||0))+'　漏伤 '+r.leaks+'</div>':
    last?'<div class="lastLab">上次　'+prior.label+'　'+Number(last.dps.toFixed(1))+' DPS　击破 '+last.kills+'　漏 '+last.escaped+'</div>':'')
  $('labTime').textContent=s.t.toFixed(s.pile?2:1)+' s'
  if(showHero()&&!showRef)root.querySelector('.lastLab').textContent=HeroDesk.footer(s)
  if(mode&&!showRef){
   const active=Object.values(c.branches).filter(Boolean).map(id=>Branches.book[id][1])
   root.querySelector('.lastLab').textContent=active.join(' × ')+(enchanted()?' × '+Magic.names[c.rune]:'')+'　墙 '+Math.ceil(wall.hp)+'　漏伤 '+r.leaks
  }
  if(s.pile)root.querySelector('[data-act=labCue]').textContent='跳至'+cue()[0]
  spellButton(s)
  const control=root.querySelector('[data-act=labPause]')
  control.disabled=!f
  const label=arenaUI.paused?'继续':'暂停'
  if(control.title!==label){
   control.title=label;control.setAttribute('aria-label',label)
   control.innerHTML=icon(arenaUI.paused?'go':'pause')
  }
  root.querySelector('[data-act=labRate]').setAttribute('aria-pressed',!slow)
  root.querySelector('[data-act=labSlow]')?.setAttribute('aria-pressed',slow)
  if(!f||arenaUI.paused)lastDraw=-1e3
 }
 function reset(redraw=false){
  Chimes.hush()
  I.clear()
  if(HeroDesk.aiming())HeroDesk.aim(false)
  computing=false;seek=null
  if(stage.lab&&!stage.pile&&stage.phase==='won'&&stage.t>0){
   const old=stage.lab
   prior={label:Growth.groups[old.tower][0]+['','Ⅰ','Ⅱ','Ⅲ'][old.level]+' / '+foe[old.enemy].name,result:L.results(stage)}
  }
  const refit=!stage.lab||stage.map!==c.map||stage.pile&&stage.field!==Pile.map(c)
  stage=L.create(c);if(!stage.pile)c.slot=stage.towers[0].id
  arenaUI.paused=false;arenaUI.peek=false;arenaUI.rate=speed
  clearStageInput();dismiss();debt=0
  if(refit)fitStage()
  save()
  if(redraw)panelUI()
  else meter()
 }
 function openHash(){
  if(location.hash==='#lab'){enter();return true}
  const hero=location.hash.match(/^#heroes(?:\/([a-z]+))?$/)
  if(hero){
   enter(true,'heroes')
   const id=Heroes.ids.includes(hero[1])?hero[1]:c.heroes.id||'mage'
   action('labHero',id,false)
   return true
  }
  const match=location.hash.match(/^#physics(?:\/([a-z]+))?$/)
  if(!match)return false
  const id=Branches.sceneID(match[1])
  enter(true,Object.hasOwn(Pile.scenes,id)?id:lastScene)
  return true
 }
 function enter(physics=false,scene=lastScene){
  if(previous){
   if(!!stage.pile!==physics)action('labPile','',false)
   if(physics&&c.scene!==scene)choose('scene',scene)
   return
  }
  c=physics?settings(scene):standard
  side=defaultSide();slow=false
  previous={stage,ui:{...arenaUI},view:{...view},dialog:popup.open,scroll:popup.scrollTop}
  if(popup.open)popup.close()
  document.body.classList.add('testing')
  root.hidden=false;root.classList.remove('folded')
  reset(true)
 }
 function leave(){
  Chimes.hush()
  I.clear()
  HeroDesk.aim(false)
  const priorState=previous
  computing=false
  previous=null;root.hidden=true;document.body.classList.remove('testing')
  stage=priorState.stage
  clearStageInput();Object.assign(arenaUI,priorState.ui)
  Object.assign(view,priorState.view);dismiss();bridgeCamera();syncStage()
  debt=0;lastFrame=0
  if(location.hash==='#lab'||/^#(?:physics|heroes)(?:\/|$)/.test(location.hash))history.replaceState(null,'','#'+(stage.run?'run':stage.map))
  if(priorState.dialog){popup.showModal();popup.scrollTop=priorState.scroll}
 }
 function step(){
  Bridge.tick(stage)
  if(stage.t>=180&&stage.phase==='fight')stage.phase='limit'
 }
 const metric=id=>id.startsWith('wind:')?stage.stats.heroStarts[id.slice(5)]:
  id.startsWith('hero:')?stage.stats.heroCasts[id.slice(5)]:stage.stats[id]||0
 // Keep pause, retuning and exit responsive even for very slow, dense volleys.
 function batch(){
  const until=performance.now()+12
  do{
   step()
   if(seek){
    if(seek.id==='ready'?Magic.canCast(stage,true):seek.id==='entry'?stage.t>seek.before+1:metric(seek.id)>seek.before&&--seek.after<=0){
     seek=null;computing=false;arenaUI.paused=true;stage.sounds.length=0
     meter();return
    }
   }
  }while(stage.phase==='fight'&&performance.now()<until)
  if(seek&&stage.phase!=='fight')seek=null
  if(seek){stage.sounds.length=0;return}
  stage.fx.length=0;stage.sounds.length=0
  if(stage.phase!=='fight')stage.shots.length=0
  computing=stage.phase==='fight'
 }
 function run(instant){
  const flags=stage.towers.map(t=>[t.l,!!t.silent])
  reset();Bridge.start(stage)
  if(!stage.pile)stage.towers.forEach((t,i)=>{
   t.l=flags[i][0];t.silent=flags[i][1];t.spec=stage.lab.towers[t.k][t.l-1]
  })
  stage.luck=null
  if(instant)batch()
  if(innerWidth<800&&innerHeight<640){root.classList.add('folded');fitStage()}
  meter()
 }
 function choose(k,v){
  if(k==='rune'){c.rune=v;c.magic=Magic.defaults(v);side='magic';reset(true);return}
  if(k==='scene'){c=settings(v);HeroDesk.seek('');side=defaultSide();reset(true);return}
  if(k==='guest'||k==='enemy')side=k==='guest'&&v?'guest':'enemy'
  if(k==='tower'&&stage.pile){selectTower(v);return}
  if(k==='support')c[k]=v
  else if(k==='lane')c.lane=Number(v)
  else c[k]=v
  if(k==='tower')c.level=Math.min(c.level,c.towers[c.tower].length)
  if(k==='map'){c.lane=0;c.slot=c.map==='bench'?'t01':'foot';c.preset=[]}
  if(k==='tower'||k==='map'){
   const place=L.slots(c)
   if(!place.some(p=>p.id===c.slot))c.slot=place.find(p=>p.id==='t01'||p.id==='foot')?.id||place[0].id
  }
  reset(true)
 }
 function editStrategy(){
  if(!['plan','fight'].includes(stage.phase)){reset(true);return}
  const panel=$('labEdit'),scroll=panel.closest('.labScroll')
  const opened=Array.from(panel.querySelectorAll('details[open]'),el=>el.dataset.heroSkill?'[data-hero-skill="'+el.dataset.heroSkill+'"]':'.'+el.className)
  const top=scroll.scrollTop,focus=document.activeElement?.dataset
  const selector=focus?.heroEnabled?'[data-hero-enabled="'+focus.heroEnabled+'"]':focus?.act==='heroUp'?'[data-act=heroUp][data-arg="'+focus.arg+'"]':null
  Heroes.strategy(stage,c.heroes.builds[c.heroes.id])
  if(seek||computing){seek=null;computing=false;arenaUI.paused=true}
  panel.innerHTML=edit()
  for(const q of opened)panel.querySelector(q).open=true
  if(selector)panel.querySelector(selector)?.focus({preventScroll:true})
  scroll.scrollTop=top
  save();meter();lastDraw=-1e3
 }
 function action(act,arg,audible=true){
  if(act==='labOpen'){enter();return true}
  if(!stage.lab)return false
  if(act.startsWith('inspect')){
   const q=I.current()
   I.command(act,arg)
   if(q)Chimes.action(act,q.k)
   return true
  }
  if(['labInstant','labStep','labCue'].includes(act))Chimes.hush()
  switch(act){
   case 'heroLab':
    if(c.scene!=='heroes')choose('scene','heroes')
    side='hero';panelUI();break
   case 'labHero':
    if(!stage.pile||arg!==''&&!Heroes.ids.includes(arg))break
    side='hero';c.heroes.id=arg;HeroDesk.seek('')
    reset(true);break
   case 'heroApply':{
    const id=stage.hero.role
    if(!id||c.scene==='heroes')break
    c.heroes.builds[id]=structuredClone(settings('heroes').heroes.builds[id])
    reset(true);focusEditor();break
   }
   case 'heroInfo':
    if(stage.hero.role)pick(null,{kind:'hero',unit:stage.hero})
    break
   case 'heroGo':
    if(stage.hero.role){
     if(I.current())I.clear(true)
     HeroDesk.aim(!HeroDesk.aiming());meter()
    }
    break
   case 'heroUp':{
    const a=c.heroes.builds[c.heroes.id].order,i=a.indexOf(arg)
    if(i>0){
     a.splice(i,1);a.splice(i-1,0,arg)
     editStrategy()
    }
    break
   }
   case 'labPin':
    if(baselines.has(c.scene))baselines.delete(c.scene)
    else baselines.set(c.scene,{fields:readouts(stage,L.results(stage)),config:structuredClone(c)})
    meter();break
   case 'labRecall':
    c=structuredClone(baselines.get(c.scene).config);side=defaultSide();reset(true);break
   case 'labCue':{
    if(stage.phase!=='fight')run(false)
    I.clear();arenaUI.paused=false;debt=0
    const id=cue()[1]
    const after={peak:20,scaled:14,hammer:2,tether:16,bounce:17,'hero:nova':19,'hero:verdict':10,'hero:winter':13,'hero:swarm':14}
    seek={id,before:id==='entry'?stage.t:id==='peak'?c.physics.stackLimit-1:metric(id),
     after:id.startsWith('wind:')?1:id==='grabs'?Math.min(40,c.magic.holdTime*45):after[id]||6}
    computing=true;batch();meter();break
   }
   case 'labPile':
    c=stage.pile?standard:settings(lastScene)
    slow=false;side=defaultSide();reset(true);break
   case 'labCast':
    if(stage.phase!=='fight'||!enchanted()||computing)break
    if(c.rune==='star'&&stage.seal.until>stage.t)Magic.release(stage)
    else Magic.cast(stage)
    meter();break
   case 'labFire':silence(Bridge.on(stage,c.tower));if(I.current())I.render();break
   case 'labFix':{
    const t=Bridge.on(stage,'wall');t.hp=t.max;meter();break
   }
   case 'labSlow':slow=!slow;meter();break
   case 'labStep':
    if(stage.phase!=='fight')run(false)
    computing=false;seek=null;I.manual();arenaUI.paused=true;debt=0;step();meter();break
   case 'labTower':selectTower(arg);break
   case 'labPrev':case 'labNext':{
    const ids=Object.keys(Pile.scenes)
    choose('scene',ids[(ids.indexOf(c.scene)+(act==='labNext'?1:-1)+ids.length)%ids.length]);break
   }
   case 'labSamples':choose('scene',c.branches[c.tower]||Branches.choices(c.tower)[0]);break
   case 'labBranch':
    if(arg===c.branches[c.tower])break
    c.branches[c.tower]=arg
    if(arg)c.muted[c.tower]=false
    reset(true);focusEditor();break
   case 'labPlace':place(c.tower,Number(arg));break
   case 'labExit':leave();break
   case 'labToggle':root.classList.toggle('folded');fitStage();if(I.current())I.place();break
   case 'labFit':fitStage();break
   case 'labGate':{
    const id=Number(arg)
    if(c.preset.includes(id))c.preset=c.preset.filter(i=>i!==id)
    else c.preset=[...c.preset,id].slice(-L.maps[c.map].cuts)
    reset(true);break
   }
   case 'labSide':side=arg;panelUI();focusEditor();break
   case 'labLevel':level(stage.pile?Bridge.on(stage,c.tower):stage.towers[0],Number(arg));break
   case 'labRun':case 'labRepeat':case 'labInstant':run(act==='labInstant');break
   case 'labPause':
    if(stage.phase!=='fight')break
    I.manual();computing=false;seek=null;debt=0;lastFrame=0
    arenaUI.paused=!arenaUI.paused;if(arenaUI.paused)Chimes.hush();meter();break
   case 'labRate':if(slow)slow=false;else speed=speed===8?1:speed*2;arenaUI.rate=speed;root.querySelector('[data-act=labRate]').textContent=speed+'×';meter();break
   case 'labReset':
    if(side==='hero')c.heroes.builds[c.heroes.id]=Heroes.build(c.heroes.id)
    else if(side==='magic')c.magic=Magic.defaults(c.rune)
    else if(side==='physics')c.physics=L.pileDefaults(c.scene).physics
    else if(side==='tower'){
     c.towers[c.tower][c.level-1]=(stage.pile?L.pileDefaults(c.scene):L.defaults()).towers[c.tower][c.level-1]
     const id=c.branches?.[c.tower]
     if(id)for(const k of Branches.fields(id))c.tuning[k]=Branches.defaults()[k]
    }
    else c.foes[foeId()]=(stage.pile?L.pileDefaults(c.scene):L.defaults()).foes[foeId()]
    reset(true);break
   case 'labAll':
    if(arg!=='confirm'){
     const b=root.querySelector('[data-act=labAll]');b.dataset.arg='confirm';b.textContent='确认还原'
    }else{c=stage.pile?L.pileDefaults(c.scene):L.defaults();side=defaultSide();reset(true)}
    break
   case 'labExport':{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(c,null,2)],{type:'application/json'}))
    const stem=presentation.exportStem
    const name=stem?stem+'-'+(stage.pile?c.scene:'preset'):'折阵-'+(stage.pile?Pile.scenes[c.scene][0]:'实验参数')
    link.download=name+'.json'
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);break
   }
   case 'labImport':$('labFile').click();break
  }
  if(audible&&!computing&&!seek)Chimes.action(act)
  return true
 }
 root.addEventListener('toggle',e=>{
  if(e.target.matches('.heroCompare'))HeroDesk.compare(c,e.target)
 },true)
 root.addEventListener('change',e=>{
  const el=e.target,k=el.dataset.choice
  if(el.hasAttribute('data-hero-wave')){
   if(HeroDesk.switchWave(c,el.value))reset(true)
   return
  }
  if(el.hasAttribute('data-hero-cue')){HeroDesk.seek(el.value);meter();return}
  if(el.hasAttribute('data-hero-phase')){HeroDesk.phase(el.value);meter();return}
  if(el.dataset.heroBoss){
   c.heroes.builds[c.heroes.id].skills[el.dataset.heroBoss].vsBoss=el.checked
   editStrategy();return
  }
  if(el.dataset.heroEnabled){
   c.heroes.builds[c.heroes.id].skills[el.dataset.heroEnabled].on=el.checked
   editStrategy();return
  }
  if(k)choose(k,el.type==='checkbox'?el.checked:el.value)
 })
 function update(e){
  const el=e.target,id=el.dataset.param
  if(el.dataset.heroParam){
   if(el.type==='number'&&e.type==='input')return
   HeroDesk.update(c,stage,el)
   if(stage.phase==='fight'||stage.phase==='plan'){save();meter();lastDraw=-1e3}
   else reset()
   return
  }
  if(!id)return
  const range=el.type==='range',toggle=el.type==='checkbox'
  if(!range&&!toggle&&e.type==='input')return
  const row=group(id)
  let v=el.valueAsNumber
  if(!toggle){
   const [,lo,hi,step]=L.limits(c.tower,id)
   v=Number.isFinite(v)?clamp(step===1?Math.round(v):v,lo,hi):row[id]
   for(const input of root.querySelectorAll('[data-param="'+id+'"]')){
    if(input.type==='range'&&Number(input.max)<v)input.max=v
    input.value=fmt(v)
   }
  }else v=el.checked
  if(row[id]===v)return
  row[id]=v
  if(stage.pile&&toggle&&(id==='heavy'||id==='air'))$('labMotion').innerHTML=motionEditor()
  if(id==='opening'){
   const t=Bridge.on(stage,c.tower)
   stage.lab.delays[c.tower]=c.delays[c.tower]=v
   if(!t.strikes&&stage.phase==='fight')t.cd=Math.max(0,v-stage.t)
   save();meter();return
  }
  if(row===c.tuning){
   if(!['plan','fight'].includes(stage.phase)){reset();return}
   stage.lab.tuning[id]=v;save();meter();return
  }
  if(row===c.magic){
   if(c.rune==='gate'){
    c.magic.exitX=Math.min(c.magic.exitX,fmt(c.magic.site-.3))
    for(const input of root.querySelectorAll('[data-param=exitX]'))input.value=c.magic.exitX
   }
   if(!['plan','fight'].includes(stage.phase)){reset();return}
   Object.assign(stage.lab.magic,c.magic)
   const a=stage.seal
   if(a?.start!==undefined){
    if(id==='period')a.next=a.start+v
    if(id==='holdTime'&&a.until){
     a.until=a.start+v
     if(a.until<=stage.t)Magic.release(stage)
    }
   }
   save();meter();return
  }
  if(['count','spacing','every'].includes(id)||!['plan','fight'].includes(stage.phase)){
   reset()
   const wave=root.querySelector('.heroWave')
   if(wave)wave.outerHTML=HeroDesk.waveEditor(c)
   return
  }
  // Update the current experiment without losing the target, clock or cooldown.
  if(side==='physics'||id==='stackLimit'){
   stage.lab.physics[id]=v
  }else if(row===c.foes[foeId()].motion){
   stage.lab.foes[foeId()].motion[id]=v
  }else if(side==='enemy'||side==='guest'){
   stage.lab.foes[foeId()][id]=v
   for(const e of stage.enemies){
    if(e.k!==foeId())continue
    if(id==='hp'){e.hp=e.hp/e.max*v;e.max=v}
    else if(id==='air'&&stage.pile){
     e.air=v;e.orbit=false;e.plunging=false;e.relaunch=false;e.flight=false;e.scaling=false;e.support=null;e.tier=0;e.z=0;e.bob=0
     Bridge.locate(stage,e)
    }else e[id]=v
   }
   const preview=I.current()
   if(preview?.preview&&preview.k===foeId())preview[id]=v
  }else{
   const target=stage.lab.towers[c.tower][c.level-1],old=target[id]
   target[id]=v
   for(const t of stage.towers)if(t.spec===target){
    if(id==='hp'){t.hp=t.hp/t.max*v;t.max=v}
    if(id==='rate'&&t.cd>0&&(!stage.pile||t.strikes))t.cd*=old/v
   }
  }
  save();meter()
 }
 root.addEventListener('input',update);root.addEventListener('change',update)
 // Play the confirmation after the edit, since changing scenes resets all audio.
 root.addEventListener('change',e=>{
  if(e.target.matches('select'))Chimes.interact(e.target.dataset.choice==='scene'?'flip':'tap')
  else if(e.target.type==='checkbox')Chimes.interact('tap')
 })
 function moveHero(p){
  if(!p||!Heroes.order(stage,p.x,p.y))return
  Chimes.interact('place')
  if(stage.phase==='plan'){c.heroes.x=p.x;c.heroes.y=p.y;save()}
  computing=false;seek=null;HeroDesk.aim(false)
  if(I.current())I.clear(true)
  meter();lastDraw=-1e3
 }
 function pick(id,item,x,y){
  if(HeroDesk.aiming()&&Number.isFinite(x)){moveHero(HeroDesk.destination(x,y));return}
  if(item){
   Chimes.interact('focus')
   computing=false;seek=null
   const t=item.unit
   if(item.kind==='hero'){side='hero';panelUI()}
   else if(item.kind!=='tower'){side=c.guest===t.k?'guest':'enemy';panelUI()}
   else if(stage.pile||t===stage.towers[0]){
    side='tower'
    if(stage.pile){
     c.slot=c.tower=t.k;c.level=t.l
     Object.assign(stage.lab,{slot:t.k,tower:t.k,level:t.l});save()
    }
    panelUI()
   }
   I.open(item);return
  }
  if(I.current()){I.clear(true);meter();return}
  if(stage.hero.role&&side==='hero'&&Number.isFinite(x)){moveHero(HeroDesk.destination(x,y));return}
  if(side==='magic'&&enchanted()&&Number.isFinite(x)){
   const [u,v]=unproject(x,y)
   if(Math.abs(v-5)<=stage.field.half&&u>=-10&&u<=stage.field.tracks[0][1][0]){
    const field=root.querySelector('[data-param=site][type=range]')
    field.value=Math.round(u*20)/20
    field.dispatchEvent(new Event('input',{bubbles:true}))
   }
   return
  }
  if(stage.pile)return
  if(stage.phase!=='fight'&&L.slots(c).some(p=>p.id===id))choose('slot',id)
 }
 function selectTower(k){
  side='tower';c.slot=c.tower=k;c.level=c.levels[k]
  Object.assign(stage.lab,{slot:k,tower:k,level:c.level})
  if(I.current())I.open({kind:'tower',unit:Bridge.on(stage,k)})
  save();panelUI();focusEditor()
 }
 function focusEditor(){
  const scroller=root.querySelector('.labScroll'),nav=root.querySelector('nav')
  if(scroller.clientHeight<410)scroller.scrollTop=nav.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop
 }
 function place(k,i){
  if(!stage.pile||k==='wall'||i===c.tiles[k])return
  Pile.place(c,k,i)
  Chimes.interact('place')
  Object.assign(stage.lab.tiles,c.tiles)
  stage.slots=Pile.layout(c)
  for(const p of stage.slots)if(!p.wall)Object.assign(Bridge.on(stage,p.id),{x:p.x,y:p.y})
  const tiles=root.querySelector('.mounts')
  if(tiles)tiles.outerHTML=mounts()
  if(I.current())I.place()
  save();meter()
 }
 function editUnit(q,tower){
  if(q===stage.hero){
   I.clear();side='hero';root.classList.remove('folded');panelUI();bridgeCamera();focusEditor();return
  }
  if(stage.pile&&tower)selectTower(q.k)
  side=tower?'tower':c.guest===q.k?'guest':'enemy'
  root.classList.remove('folded');panelUI();bridgeCamera()
  $('labEdit').scrollIntoView({block:'nearest'})
  if(W<800||H<=480)I.clear()
  else I.place()
 }
 function level(t,n){
  if(!t||t.k==='well'||!c.towers[t.k][n-1])return
  const ratio=t.max?t.hp/t.max:1
  t.l=n;t.spec=stage.lab.towers[t.k][n-1]
  if(t.wall){t.max=t.spec.hp;t.hp=t.max*ratio}
  else if(!stage.pile||t.strikes)t.cd=Math.min(t.cd,Bridge.interval(t))
  if(stage.pile){
   stage.lab.levels[t.k]=c.levels[t.k]=n
   c.slot=c.tower=stage.lab.slot=stage.lab.tower=t.k
  }
  if(stage.pile||t===stage.towers[0])c.level=stage.lab.level=n
  save();panelUI();if(I.current())I.render()
 }
 function silence(t){
  t.silent=!t.silent
  if(stage.pile){c.muted[t.k]=stage.lab.muted[t.k]=t.silent;save();panelUI()}
 }
 function frame(sec,ms){
  const active=stage.phase==='fight'&&!arenaUI.paused&&!document.hidden
  Chimes.frame(stage,active&&!computing&&!seek,slow?.25:speed)
  if(active){
   if(computing)batch()
   else{
    debt+=sec*(slow?.25:speed)
    while(debt>=dt&&stage.phase==='fight'){step();Chimes.tick(stage);debt-=dt}
   }
   stage.sounds.length=0
   if(ms-lastMeters>100||stage.phase!=='fight'){meter();lastMeters=ms}
  }
  if(ms-lastDraw>=(computing?150:active?15:stage.phase==='plan'?65:180)&&!document.hidden){
   elapsed+=.065
   bridgeScene(stage,stage.phase==='plan'?elapsed:stage.t,arenaUI);lastDraw=ms
  }
 }
 function bounds(){
  const folded=root.classList.contains('folded')
  if(W>=800)return {left:folded?18:Math.min(380,Math.max(320,W*.265))+25,top:stage.hero.role?(!folded&&W<=1040?131:87):72,bottom:122}
  if(H<=480)return {left:folded?10:Math.min(300,W*.85)+4,top:folded?52:10,bottom:90}
  return {left:8,top:stage.hero.role?108:55,bottom:folded?92:Math.min(378,H*.48)+96}
 }
 function rangeTower(){
  if(side==='hero')return null
  const q=I.current()
  if(q)return stage.towers.includes(q)?q:null
  return stage.pile?side==='tower'?Bridge.on(stage,c.tower):null:stage.towers[0]
 }
 return {action,enter,openHash,leave,pick,frame,meter,bounds,editUnit,level,silence,rangeTower,place,moveHero,heroTab:()=>side==='hero'}
})()
