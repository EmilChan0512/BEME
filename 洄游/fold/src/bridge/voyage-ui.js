'use strict'
const VoyageUI=(()=>{
 const E=Voyage,G=Growth,key=typeof FoldProfile==='undefined'?'fold.bridge.voyage.v1':FoldProfile+'voyage',archive=key+'.archive'
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 let memory=null,unsaved=false
 const library=new Set((Array.isArray(read(archive))?read(archive):[]).filter(k=>Object.hasOwn(E.mods,k)&&!E.mods[k][3]))
 const angelKey=key+'.angels',records={},stored=read(angelKey)
 for(const k of Object.keys(E.blessings)){
  const a=stored?.[k]
  if(a?.clue===true)records[k]={clue:true,portrait:a.portrait===true,story:a.story===true}
 }
 function collect(s){
  const lines=[]
  for(const [k,entry] of Object.entries(E.witness(s))){
   const prior=records[k]||{}
   const added=['clue','story','portrait'].filter(id=>entry[id]&&!prior[id])
   if(!added.length)continue
   records[k]={...prior,...entry}
   lines.push(G.groups[k][0]+' · '+added.map(id=>({clue:'新线索',story:'成就故事',portrait:'完整画像'})[id]).join('、'))
  }
  s.newPages=lines
 }
 const news=s=>s.newPages?.length?'<div class="newPages">'+icon('book')+'授艺图鉴　'+s.newPages.join('　')+'</div>':''
 const done=r=>['won','lost'].includes(r.step)
 const wasPlaying=()=>{try{return localStorage.getItem(paramKey+'.last')==='run'}catch{return false}}
 const available=()=>memory||read(key)
 const label=()=>available()?'继续远征':'多图远征'
 function save(){
  if(!stage.run)return
  memory=E.pack(stage)
  collect(stage)
  if(stage.run.step==='won')for(const id of stage.run.perks)if(!E.mods[id][3])library.add(id)
  if(stage.run.step==='won'&&stage.map==='vault')for(const id of ['coldBlade','quake'])library.add(id)
  try{
   localStorage.setItem(key,JSON.stringify(memory))
   localStorage.setItem(paramKey+'.last','run')
   if(Object.keys(records).length)localStorage.setItem(angelKey,JSON.stringify(records))
   if(stage.run.step==='won')localStorage.setItem(archive,JSON.stringify([...library]))
   unsaved=false
  }catch{unsaved=true}
 }
 function show(title,content,close=false){
  const warn=unsaved?'<p class="vWarning">本机无法写入存档。关闭或刷新页面会丢失本次进度。</p>':''
  panel(title,warn+content,close)
  popup.classList.add('journey')
 }
 function meter(){
  const r=stage.run,b=$('expedition')
  b.hidden=!r&&stage.phase!=='plan'
  const n=r?r.trail.length+Number(r.step==='battle'):0
  const name=r?(unsaved?'未保存':'远征 '+n):label()
  if(b.dataset.label!==name){
   b.dataset.label=name
   b.innerHTML=icon(r?'book':'pin')+name
  }
  $('mapName').title=r?'远征路线与改装':'切换地图'
 }
 const replaceHash=hash=>{try{history.replaceState(null,'','#'+hash)}catch{}}
 function openStage(s){
  stage=s
  replaceHash('run')
  arenaUI.paused=false;arenaUI.peek=false;debt=0
  clearStageInput();fitStage();save();syncStage();closePanels()
 }
 function enter(){
  if(stage.run){journal();return}
  const previous=available(),s=E.restore(previous)
  if(s)openStage(s)
  else setup(!!previous)
 }
 // The dashed branches are optional stops. The first node updates with the seed.
 function chart(){
  let contours=''
  for(let i=0;i<12;i++){
   const w=i*9
   contours+='<path d="M '+(-5+w)+' -5 Q '+(32+w)+' 24 '+(21+w)+' 48 T '+(62+w)+' 118 M '+(505-w)+' -4 Q '+(427-w)+' 48 '+(483-w)+' 64 T '+(473-w)+' 138"/>'
  }
  return '<div class="vChart"><svg viewBox="0 0 500 104" aria-hidden="true" preserveAspectRatio="none"><g fill="none" stroke="#ffffff29">'+contours+
   '</g><g fill="none" stroke="white" stroke-width="1.6"><path d="M50 49H112L152 23H196L243 49H294L341 74H375L452 49"/>'+
   '<path d="M112 49H243 M294 49H452" stroke-dasharray="5 5" opacity=".7"/></g>'+
   [ [50,49],[174,23],[265,49],[358,74],[452,49] ].map(([x,y],i)=>'<g transform="translate('+x+' '+y+')"><path fill="'+(i===4?'#ffc9ee':'white')+'" d="M0 -8 8 0 0 8 -8 0Z"/><circle fill="#102db4" r="3"/></g>').join('')+
   '</svg><b id="firstStop"></b><b>支线</b><b>稀有改装</b><b>绕行</b><b>天梯井</b></div>'
 }
 function setup(broken=false){
  const crew=Object.keys(E.pilots).map(id=>
   '<label><input type="radio" name="crew" value="'+id+'" '+(id==='arc'?'checked':'')+'><span>'+icon(id)+'<b>'+formations[id].title+' · '+formations[id].name+'</b><em>'+E.pilots[id]+'</em></span></label>').join('')
  const inherited=library.size?'<label class="vInherit">传承<select id="inheritMod"><option value="">多带 3 个零件</option>'+
   [...library].map(id=>'<option value="'+id+'">'+E.mods[id][0]+' · '+E.mods[id][1]+'</option>').join('')+'</select></label>':''
  show((presentation.title||'断桥')+' · 多图远征',chart()+
   '<div class="vCrew" role="radiogroup" aria-label="选择领队">'+crew+'</div>'+
   '<div class="vSeed"><label>种子 <input id="voyageSeed" inputmode="numeric" maxlength="10" autocomplete="off"></label>'+btn('roll',icon('swap'),'line','',false,'随机种子')+inherited+'</div>'+
   '<div id="departure" class="sub" aria-live="polite"></div><div id="departureStory" class="storySlip" aria-live="polite"></div>'+
   (broken?'<p class="vWarning">旧远征存档无法读取。出发会覆盖此槽，单图进度保留。</p>':'')+
   '<div class="row">'+btn('close',stage.run?'返回':'单图试守','text')+btn('labOpen',icon('tool')+'实验室','line')+btn('depart','开始远征'+icon('arrow'),'solid')+'</div>'+
   ResearchUI.archive(records)+FieldBook.book()+modBook([])+skillBook(),true)
  const input=$('voyageSeed')
  input.oninput=preview
  if($('inheritMod'))$('inheritMod').onchange=preview
  reroll()
 }
 function preview(){
  const value=$('voyageSeed').value
  const ok=/^\d{1,10}$/.test(value)&&Number(value)<=4294967295
  $('firstStop').textContent=ok?Bridge.maps[E.opening(Number(value))]:'起点'
  $('departure').textContent=ok?'浮核 12　零件 '+($('inheritMod')?.value?7:10)+'　回溯 3 次　·　自动保存':'请输入 0 至 4294967295 的整数'
  const story=$('departureStory'),legacy=$('inheritMod')?.value||''
  if(story.dataset.legacy!==legacy){story.dataset.legacy=legacy;story.innerHTML=FieldBook.slip(legacy)}
  popup.querySelector('[data-act=depart]').disabled=!ok
 }
 function reroll(){$('voyageSeed').value=Math.floor(Math.random()*1000000);preview()}
 const danger=map=>{
  const weather=E.weather[E.hazard(stage.run.seed,map)]
  const threat=map==='vault'?'全军耐久 +78%，双冕来袭':map==='spire'?'全军耐久 +28%，铁冕撞核即失守':Terrains.maps[map]?'全军耐久 +12%':''
  return [weather,threat].filter(Boolean).join(' · ')
 }
 const stats=()=>'<div class="vStats"><span>'+icon('core')+'浮核 '+stage.hp+'/'+Bridge.maxHP(stage)+'</span><span>'+icon('part')+'零件 '+stage.money+'</span><span>'+icon('undo')+'回溯 '+stage.run.rewinds+'</span></div>'
 const trip=()=>{
  const r=stage.run
  const maps=r.trail.map(a=>a.map)
  if(r.step==='battle')maps.push(stage.map)
  return '<div class="vTrail">'+maps.map(id=>'<b>'+Bridge.maps[id]+'</b>').join(icon('arrow'))+'</div>'
 }
 const foot=()=>'<div class="row">'+btn('trials','单图试守','text')+btn('journal','远征手记','line')+'</div>'
 function modRow(id,state='',catalog=false){
  const [name,desc,symbol,rare]=E.mods[id]
  const story=catalog?FieldBook.note(Letters.mods[id][0])+(library.has(id)?FieldBook.reply(id):''):''
  return '<div class="vMod'+(rare?' rare':'')+'">'+icon(symbol)+'<b>'+name+
   (rare?'<em>稀有</em>':'')+'</b><span>'+desc+(state?'<strong>'+state+'</strong>':'')+story+'</span></div>'
 }
 function modBook(owned){
  return '<details class="modBook"><summary>'+icon('book')+'改装图鉴 · '+Object.keys(E.mods).length+' 件</summary>'+
   sub('对岸回信　'+library.size+' / '+Object.keys(E.mods).filter(id=>!E.mods[id][3]).length+'　·　带普通改装通关，下一班就能读到回信。')+
   Object.entries(E.groups).map(([label,ids])=>'<details><summary>'+label+'　'+ids.length+'</summary>'+
    (['飞锯','抛石台'].includes(label)?sub('守住末波时场上有该塔，才会出现专属改装。'):'')+
    ids.map(id=>modRow(id,owned.includes(id)?'本轮已装配':library.has(id)?'已解锁传承':'',true)).join('')+'</details>').join('')+'</details>'
 }
 const modList=()=>FortuneUI.held(stage).map(id=>modRow(id,stage.relics?.includes(id)?'战场奇遇':'')).join('')
 function skillBook(){
  return '<details class="modBook skillBook"><summary>'+icon('tool')+'强化图鉴 · '+Object.keys(G.list).length+' 项</summary>'+
   sub('每个非末波结束时三选一，每项最多 4 层。全队指领队和攻击塔。')+
   Object.entries(G.groups).map(([group,[label,symbol]])=>'<details><summary>'+icon(symbol)+label+'</summary>'+
    Object.entries(G.list).filter(([,a])=>a.group===group).map(([id,a])=>
     '<div class="skillLine"><span>'+a.label+(a.note?'<small>'+a.note+'</small>':'')+FieldBook.note(Letters.skills[id])+'</span><b>每层 '+G.format(id,1)+'</b></div>').join('')+
    '</details>').join('')+'</details>'
 }
 function ranks(n,next){
  return '<span class="ranks" aria-hidden="true">'+Array.from({length:G.max},(_,i)=>
   '<i class="'+(i<n?'full':next&&i===n?'add':'')+'"></i>').join('')+'</span>'
 }
 function learned(){
  const s=stage,ids=Object.keys(s.run.skills)
  if(!ids.length)return ''
  return '<div class="learned">'+ids.map(id=>{
   const a=G.list[id],[name,symbol]=G.groups[a.group],n=G.rank(s,id)
   return '<div class="skillLine">'+icon(symbol)+'<span>'+name+' · '+a.label+'</span>'+ranks(n,false)+'<b>'+G.format(id,n)+'</b></div>'
  }).join('')+'</div>'
 }
 function training(s){
  const r=s.run,next={map:s.map,field:s.field,marches:s.marches,wave:s.wave+1}
  const counts=[0,0,0]
  for(const [,k,n] of Bridge.scheduleFor(next))counts[foe[k].air?2:foe[k].heavy?1:0]+=n
  const preview=counts.map((n,i)=>n?['轻兵','重甲','浮翼'][i]+' '+n:'').filter(Boolean).join('　')
  const cards=G.options(s).map(id=>{
   const a=G.list[id],[name,symbol]=G.groups[a.group],n=G.rank(s,id)
   const amount=s.towers.filter(t=>t.k===a.group).length
   const note=FortuneUI.recipeHint(s,id)?'似乎在和某件改装共鸣…':a.note||({well:'回收谷与回环堰生效',pod:'每张地图的花舱',all:'领队和所有攻击塔',hero:formations[s.origin].title+' · 本轮持续'})[a.group]||
    (amount?'场上 '+amount+' 座 · 同类共享':'本轮持续')
   return btn('train',icon(symbol)+'<span><b>'+name+' · '+a.label+'</b><small>'+note+'</small></span>'+
    '<span class="skillValue"><strong>'+(n?G.format(id,n)+' → ':'')+G.format(id,n+1)+'</strong>'+ranks(n,true)+'</span>'+
    icon('arrow'),'trainCard',id)
  }).join('')
  return '<div class="waveIntel"><b>下一波 · '+Bridge.waveName(next)+'</b><span>'+preview+'</span></div>'+
   '<div class="modHead"><h3>波间强化 · 三选一</h3>'+
   btn('redraw',icon('swap')+(r.redraw<0?'免费重抽 1/1':'本图已重抽'),'line small','',r.redraw>=0,'每图可重抽一次，替换当前三项')+'</div>'+
   '<div class="vChoices">'+cards+'</div><div class="trainFoot"><span>每项上限 4 层</span>'+
   btn('research','研究树','text small')+btn('journal','手记 · '+G.count(s)+' 层','text small')+'</div>'
 }
 function triggers(waves){
  const counts=FortuneUI.held(stage).map(id=>[id,waves.reduce((n,w)=>n+(w.procs?.[id]||0),0)])
  const labels=counts.filter(([,n])=>n).map(([id,n])=>E.mods[id][0]+' ×'+n)
  return labels.length?sub('触发　'+labels.join('　')):''
 }
 function journal(){
  const s=stage,r=s.run
  const h=s.hero,num=n=>Number(n.toFixed(2))
  show('远征手记 · '+formations[s.origin].title,trip()+stats()+
   btn('research',icon('tool')+'塔种研究树　'+icon('arrow'),'openTree')+
   sub('种子 '+r.seed+'　·　'+E.pilots[s.origin])+
   sub('领队伤害 '+num(Bridge.baseDamage(h)*Bridge.power(s,h))+'　间隔 '+num(Bridge.interval(h)/Bridge.attackRate(s,h))+' 秒　射程 '+num(Bridge.reach(h,s))+' 格')+
   '<p><b>'+Bridge.maps[s.map]+'</b>　'+danger(s.map)+(s.marches?'。本图每波都有第二批增援。':'。')+'</p>'+
   '<div class="storySlip"><b>沿途</b><span>'+Letters.maps[s.map]+'</span></div>'+
   FortuneUI.discoveries(s)+FortuneUI.log(s)+
   '<h3>大改装 · '+FortuneUI.held(s).length+' 件</h3>'+(modList()||sub('守完第一张地图后，从两组候选里任选一件。'))+
   '<h3>波间强化 · '+G.count(s)+' 层</h3>'+(learned()||sub('每个非末波结束后，从三项强化中选一项。'))+
   FieldBook.book(s.map)+modBook(FortuneUI.held(s))+skillBook()+
   sub('每图重新布防，未花的零件全部随行。失守或战时重布消耗 1 次回溯。战斗中退出会回到本波布防。')+
   '<div class="row">'+btn('trials','单图试守','text')+btn('newRun','重新出发','line')+btn('close','返回远征','solid')+'</div>',true)
 }
 function gift(){
  const s=stage,a=s.run.trail.at(-1)
  const cards=E.offers(s).map(id=>{
   const [name,desc,symbol,rare]=E.mods[id]
   const other=E.partner(id,FortuneUI.held(s))
   const link=other?'<em class="modLink">可搭配「'+E.mods[other][0]+'」</em>':''
   return btn('pickMod',icon(symbol)+'<b>'+name+'<em class="modType">'+E.category(id)+'</em></b><span>'+desc+link+'</span>'+icon('arrow'),'vPick modCard'+(rare?' rare':''),id)
  }).join('')
  show(Bridge.maps[s.map]+' · 守住了',stats()+sub('击破 '+a.kills+'　砸杀 '+a.crushed+'　末波地形收益 +'+a.payout+' 零件')+
   news(s)+FortuneUI.summary(s.stats.luck)+triggers([...s.log,s.stats])+
   '<div class="modHead"><h3>'+(s.field?'稀有':'普通')+'改装 · 六选一</h3>'+
   btn('flipMods',icon('swap')+(a.second?'回到第一组':'看第二组'),'line small')+'</div>'+
   '<div class="vChoices">'+cards+'</div>'+foot())
 }
 function camp(){
  const event=E.encounter(stage)
  const options=Object.entries(E.deals(stage)).map(([id,[name,desc]])=>{
   const ok=E.canTrade(stage,id)
   return btn('deal',icon(id==='supply'?'part':id==='risk'?'swap':'core')+'<b>'+name+'</b><span>'+desc+'</span>'+icon(ok?'arrow':'lock'),'vPick',id,!ok)
  }).join('')
  show('途中 · '+event[0],stats()+sub('已装配「'+E.mods[stage.run.perks.at(-1)][0]+'」')+
   FortuneUI.discoveries(stage)+'<p>'+event[1]+'</p><div class="vChoices">'+options+'</div>'+foot())
 }
 function route(){
  const s=stage,r=s.run
  const notes={mine:'矿站 · 每波 +3',valley:'折返坡 · 残片回收',cargo:'悬仓 · 守货 / 断桥'}
  const targets=E.routes(s).map(id=>{
   const f=Terrains.maps[id]
   const why=id==='spire'?'终战':f?r.trail.length===1?'捷径 · 稀有改装':s.field?'绕行 · 再得稀有改装':'稀有改装':'普通改装'
   return btn('travel',mapDiagram(id)+'<b>'+Bridge.maps[id]+'　'+Bridge.waveCount({map:id})+' 波</b><strong>'+why+'</strong><span>'+
    (f?.note||notes[id])+'</span><span>'+danger(id)+'</span><em>入场 '+(s.money+(f?.budget||7)+G.value(s,'campParts'))+' 零件</em>','vRoute',id)
  }).join('')
  show('选择下一站',trip()+stats()+
   sub('改装 ×'+FortuneUI.held(s).length+'　强化 ×'+G.count(s)+
    (G.value(s,'campHeal')?'　入场修复 +'+Math.min(Bridge.maxHP(s)-s.hp,G.value(s,'campHeal')):''))+
   '<div class="vChoices'+(E.routes(s).length===4?' junction':'')+'">'+targets+'</div>'+foot())
 }
 function ending(){
  const s=stage,r=s.run,win=r.step==='won'
  const sum=k=>r.trail.reduce((n,a)=>n+a[k],0)
  const rows=r.trail.map(a=>'<div class="vReport"><b>'+Bridge.maps[a.map]+'</b><span>'+(a.failed?'失守':a.waves+' 波')+'</span><span>'+a.kills+' 击破</span><span>'+(a.pick?E.mods[a.pick][0]:a.failed?'—':'铁冕落败')+'</span></div>').join('')
  const hidden=s.map==='vault'
  const portal=E.canEnter(s)?'<div class="secretDoor"><b>'+icon('badge')+' 日蚀之门已开启</b><p>追加挑战 · 3 波。带上整套构筑迎战双冕，守住可解锁「寒刃」「震地弹」传承。主线胜利已经保留。</p>'+
   btn('travel','进入日蚀回廊'+icon('arrow'),'solid','vault')+'</div>':''
  show(hidden?(win?'日蚀终结 · 双冕落幕':'回廊失守 · 主线已通关'):win?'远征完成 · 铁冕坠落':'远征结束 · 浮核失守',stats()+portal+
   '<p>'+formations[s.origin].title+'　·　种子 '+r.seed+'　·　守住 '+sum('waves')+' 波，击破 '+sum('kills')+'，砸杀 '+sum('crushed')+'。</p>'+rows+
   news(s)+ResearchUI.archive(records,!!s.newPages?.length)+(win?FieldBook.victory(s):'')+
   '<details class="modBook"><summary>本轮强化 · '+G.count(s)+' 层</summary>'+learned()+'</details>'+
   FortuneUI.log(s)+sub(hidden?(win?'额外解锁「寒刃」和「震地弹」传承。':'本次追加挑战结束。主线通关的传承仍然保留。'):win?'本轮普通改装已加入传承。下轮可用 3 个开局零件换一件。':'回溯已用完。可以用相同种子重走这条路线。')+
   '<div class="row">'+btn('trials','单图试守','text')+btn('journal','手记','line')+btn('newRun','再来一轮'+icon('arrow'),'solid')+'</div>')
 }
 function result(){
  const s=stage,r=s.run
  if(r.step!=='battle'){({gift,camp,route,won:ending,lost:ending})[r.step]();return}
  const lost=s.phase==='lost',a=s.stats
  const note=lost?'回溯会恢复开战时的耐久和零件，可以重新布防。':
   '基础 +'+Bridge.income(s)+'　地形 +'+a.bonus+(a.modParts?'　改装 +'+a.modParts:'')+
    (a.heal?'　修复 +'+a.heal:'')+'　下波可用 '+s.money+' 零件'
  show(Bridge.maps[s.map]+' · '+(lost?'浮核失守':'第 '+(s.wave+1)+' 波守住了'),stats()+
   '<p>击破 '+a.killed+'　砸杀 '+a.crushed+'　漏伤 '+a.leaks+(a.guarded?'　格挡 '+a.guarded:'')+'</p>'+sub(note)+triggers([a])+news(s)+
   (lost?'<div class="row">'+btn('journal','远征手记','line')+btn('retry','回溯本波 · 消耗 1 次','solid')+'</div>':FortuneUI.summary(a.luck)+training(s)))
 }
 function action(act,arg){
  if(act==='voyage'||act==='maps'&&stage.run){enter();return true}
  if(act==='trials'){mapsPanel();return true}
  if(act==='roll'){reroll();return true}
  if(act==='depart'){
   const legacy=$('inheritMod')?.value||''
   if(legacy&&!library.has(legacy))return true
   const next=E.start(Number($('voyageSeed').value),popup.querySelector('input[name=crew]:checked').value,legacy)
   if(next)openStage(next)
   return true
  }
  if(!stage.run)return false
  if(act==='research'||act==='branch'){
   const k=arg||Object.keys(E.blessings).find(id=>Fortune.has(stage,E.blessings[id]))||'rail'
   if(act==='branch'){
    popup.querySelector('.branchTree').outerHTML=ResearchUI.tree(stage,k)
    popup.querySelector('[data-act=branch][aria-pressed=true]').focus({preventScroll:true})
   }else show('本轮研究树',ResearchUI.tree(stage,k)+
    '<div class="row">'+btn('journal','远征手记','line')+btn('close','返回','solid')+'</div>',true)
   return true
  }
  if(act==='redraw'){
   if(G.redraw(stage)){save();result()}
   return true
  }
  if(act==='train'){
   const before=Fortune.unlocked(stage)
   if(G.take(stage,arg)){
    FortuneUI.evolution(stage,before)
    arenaUI.paused=false
    playSound('buy');save();syncStage();closePanels()
   }
   return true
  }
  if(act==='next')return true
  if(act==='flipMods'){
   if(E.flip(stage)){save();gift();popup.querySelector('[data-act=flipMods]').focus({preventScroll:true})}
   return true
  }
  if(act==='journal'){journal();return true}
  if(act==='newRun'){
   if(done(stage.run))setup()
   else show('重新出发？','<p>开始新远征会覆盖当前路线和布防。已解锁的传承和单图试守进度保留。</p>'+
    '<div class="row">'+btn('close','返回远征','line')+btn('prepare','选择新领队','solid')+'</div>',true)
   return true
  }
  if(act==='prepare'){setup();return true}
  if(act==='travel'){
   const next=E.travel(stage,arg)
   if(next)openStage(next)
   return true
  }
  if(act==='pickMod'||act==='deal'){
   const before=Fortune.unlocked(stage)
   if(act==='pickMod'?E.pick(stage,arg):E.trade(stage,arg)){
    FortuneUI.evolution(stage,before)
    playSound('buy');save();syncStage();result()
   }
   return true
  }
  return false
 }
 return {meter,action,enter,save,wasPlaying,label,result,danger}
})()
