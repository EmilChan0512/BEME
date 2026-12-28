'use strict'
// The strip only presents the decisions made by Heroes. No cast command.
const HeroDesk=(()=>{
 const H=Heroes
 const phases={watch:'驻守',attack:'普攻',move:'移动',cast:'吟唱',recover:'收势',return:'折返',down:'复起'}
 const signature={mage:'nova',guard:'quake',ranger:'pierce',frost:'winter',smith:'swarm',shade:'dance',oath:'verdict'}
 let seekKey='',seekPhase='release',aiming=false
 const waves={
  mixed:['混编',{enemy:'bud',guest:'ram',every:5,count:46,spacing:.34}],
  air:['空袭',{enemy:'wing',guest:'dart',every:6,count:38,spacing:.24}],
  rush:['冲锋',{enemy:'ram',guest:'bud',every:4,count:18,spacing:.55}],
  swarm:['密集',{enemy:'bud',guest:'drum',every:10,count:60,spacing:.14}],
  chief:['重敌',{enemy:'king',guest:'',count:3,spacing:3}]
 }
 function waveId(c){
  return Object.keys(waves).find(k=>Object.entries(waves[k][1]).every(([f,v])=>c[f]===v))||''
 }
 function waveEditor(c){
  const id=waveId(c)
  const label=q=>foe[q.enemy].name+(q.guest?' + '+foe[q.guest].name:'')+' × '+q.count
  return '<div class="heroSeek heroWave"><label for="heroWave">'+icon('alert')+'敌群</label><select id="heroWave" data-hero-wave aria-label="敌群">'+
   (id?'':'<option disabled selected value="">自定　'+label(c)+'</option>')+
   Object.entries(waves).map(([k,[name,q]])=>'<option value="'+k+'"'+(id===k?' selected':'')+'>'+name+'　'+label(q)+'</option>').join('')+'</select></div>'
 }
 function switchWave(c,id){
  if(c.scene!=='heroes'||!Object.hasOwn(waves,id))return false
  Object.assign(c,waves[id][1])
  return true
 }
 const fmt=v=>Number(v.toFixed(3))
 const heroTitle=h=>H.book[h.role].title+' · '+H.book[h.role].name
 const cueKey=c=>{
  const b=c.heroes.builds[c.heroes.id]
  if(!b)return ''
  return [seekKey,signature[c.heroes.id],...b.order].find(k=>b.skills[k]?.on)||''
 }
 function cue(c){
  const k=cueKey(c)
  return k?[H.book[c.heroes.id].skills[k].name,(seekPhase==='wind'?'wind:':'hero:')+k]:['入场','entry']
 }
 function controls(id,slot,values){
  return Object.entries(values).filter(([k,v])=>typeof v==='number').map(([k,value])=>{
   const [name,min,max,step]=H.bounds(id,k,slot)
   const label=slot?H.book[id].skills[slot].name+' · '+name:name
   const key='hero-'+slot+'-'+k
   const attrs=' data-hero-param="'+k+'" data-skill="'+slot+'" aria-label="'+label+'" aria-describedby="help-'+key+'" min="'+min+'" value="'+fmt(value)+'"'
   const top={power:slot?280:100,hp:700,shield:400,heal:400,bleed:85}[k]||max
   return LabHelp.row(key,name,LabHelp.hero(id,slot,k),'<input type="range"'+attrs+' max="'+Math.max(top,value)+'" step="'+step+'">'+
    '<input type="number"'+attrs+' max="'+max+'" step="'+(step===1?1:'any')+'">',label)
  }).join('')
 }
 const comparison='<details class="heroCompare"><summary>同波对比 <span>初始驻点</span></summary><div></div></details>'
 // Simulate independent copies in short slices. Never seek or replace the
 // visible stage. Discard pending work when editing or leaving the panel.
 function compare(c,panel){
  const root=panel.querySelector('div')
  if(!panel.open){root.replaceChildren();return}
  const q=structuredClone(c),ids=['',...H.ids]
  root.innerHTML='<table aria-busy="true"><thead><tr><th>英雄</th><th>伤害</th><th>墙耐久</th><th>漏怪</th><th>漏伤</th><th>秒</th></tr></thead><tbody>'+
   ids.map(id=>'<tr data-role="'+id+'"'+(id===c.heroes.id?' class="active"':'')+'><th>'+(H.book[id]?.title||'空位')+'</th><td colspan="5">…</td></tr>').join('')+
   '</tbody></table>'
  const table=root.firstElementChild
  panel.scrollIntoView({block:panel.offsetHeight<panel.closest('.labScroll').clientHeight?'nearest':'start'})
  let i=0,s
  function run(){
   if(!panel.open||!table.isConnected||$('lab').hidden)return
   const until=performance.now()+5
   if(!s){
    q.heroes.id=ids[i]
    s=Lab.create(q);Bridge.start(s)
   }
   while(s.phase==='fight'&&s.t<180&&performance.now()<until)Bridge.tick(s)
   if(s.phase!=='fight'||s.t>=180){
    const r=Lab.results(s),row=table.tBodies[0].rows[i]
    const values=[Math.round(r.heroDamage||0),Math.ceil(Bridge.on(s,'wall').hp),r.escaped,r.leaks,r.elapsed.toFixed(1)]
    row.deleteCell(1)
    for(const v of values)row.insertCell().textContent=v
    if(s.phase==='fight'){
     row.cells[0].textContent+=' *'
     if(!table.caption)table.createCaption().textContent='* 180 秒截点'
    }
    s=null;i++
   }
   if(i<ids.length)requestAnimationFrame(run)
   else table.setAttribute('aria-busy','false')
  }
  requestAnimationFrame(run)
 }
 function overdriveInfo(s){
  const v=H.profile(s).skills.overdrive
  return v.on?'超频　半径 '+fmt(v.radius)+' 格　攻速 +'+fmt(v.boost)+'%　持续 '+fmt(v.time)+' 秒':'超频已停用'
 }
 function editor(c){
  const id=c.heroes.id,b=c.heroes.builds[id],def=H.book[id]
  const list=(c.scene==='heroes'?waveEditor(c):'')+'<div class="heroList">'+[...H.ids,''].map(k=>{
   const q=H.book[k]
   const label=q?q.name+' · '+q.title:'空位'
   return '<button data-act="labHero" data-arg="'+k+'" data-hero-name="'+(q?.name||'')+'" style="--badge:'+(q?.color||'#5c6b86')+'" aria-pressed="'+(k===id)+'" aria-label="'+label+'" title="'+label+'">'+icon(q?.icon||'close')+(q?.title||'空位')+'</button>'
  }).join('')+'</div>'
  if(!id)return list+comparison+(c.scene!=='heroes'?btn('heroLab',icon('pilot')+'英雄演武','line'):'')
  const key=cueKey(c)
  const skills=b.order.map((k,i)=>{
   const v=b.skills[k],d=def.skills[k],name=d.name
   return '<div class="heroSkillRow">'+
    '<details data-hero-skill="'+k+'"><summary><b>'+name+'</b><span data-hero-reason="'+k+'"></span><em data-hero-total="'+k+'"></em></summary>'+
    '<div class="heroRule">'+d.when+'</div><div class="heroOutcome"></div>'+
    ('vsBoss' in v?LabHelp.check('boss-'+k,'首领可单独触发','即使目标数不足，只要范围内有首领，也可以对它施放这项技能。','<input type="checkbox" data-hero-boss="'+k+'"'+(v.vsBoss?' checked':'')+'>'):'')+
    controls(id,k,v)+'</details>'+
    '<div class="heroPriority">'+btn('heroUp',icon('up'),'small',k,i===0,'提高'+name+'优先级')+
    '<input type="checkbox" aria-label="启用'+name+'" data-hero-enabled="'+k+'"'+(v.on?' checked':'')+'></div></div>'
  }).join('')
  return list+'<div class="heroBio"><b>'+def.name+' · '+def.trait+'</b><span>'+def.rule+'</span></div>'+
   (id==='smith'?'<div id="overdriveInfo"></div>':'')+
   '<div class="heroLabels"><b>自动技能</b><span>状态</span><span>次数</span><span>优先 / 启用</span></div>'+skills+
   '<details class="heroBase"><summary>基础属性 · '+def.trait+'</summary>'+controls(id,'',b)+'</details>'+
   '<div class="heroSeek"><label for="heroMoment">'+icon('clock')+'事件定位</label><select id="heroMoment" data-hero-cue aria-label="定位技能"'+(!key?' disabled':'')+'>'+
    (key?b.order.filter(k=>b.skills[k].on).map(k=>'<option value="'+k+'"'+(k===key?' selected':'')+'>'+def.skills[k].name+'</option>').join(''):'<option>入场</option>')+'</select>'+
    '<select data-hero-phase aria-label="暂停时机"'+(!key?' disabled':'')+'><option value="wind"'+(seekPhase==='wind'?' selected':'')+'>起手</option><option value="release"'+(seekPhase==='release'?' selected':'')+'>出手</option></select></div>'+
   '<details class="heroLog"><summary>决策记录</summary><div id="heroHistory"></div></details>'+comparison+
   '<div class="labExtras">'+(c.scene!=='heroes'?btn('heroApply','套用演武参数','line','',false,'从英雄演武复制'+def.name+'的参数与技能顺序'):'')+btn('labReset',icon('reset')+'还原'+def.name,'small')+'</div>'
 }
 function strip(s){
  const h=s.hero,d=H.book[h.role]
  if(!d)return ''
  return '<section id="heroStrip"><div class="heroTop">'+
   btn('heroInfo',icon(d.icon)+d.name,'heroName','',false,'查看'+d.name)+
   '<div class="heroHealth"><b id="heroMode"></b><span id="heroHP"></span><i></i></div>'+
   btn('heroGo',icon('pin')+'移动','heroMove','',false,'选择驻点')+'</div>'+
   '<div class="heroTimers">'+H.profile(s).order.map(k=>'<div data-hero-time="'+k+'"><span>'+d.skills[k].name+'</span><b></b><i></i></div>').join('')+'</div></section>'
 }
 function reason(s,k){
  const h=s.hero,v=H.profile(s).skills[k],wait=h.ready[k]-s.t
  if(!v.on)return '停用'
  if(s.phase==='won'||s.phase==='limit'){
   if(!s.stats.heroCasts[k])return s.stats.heroStarts[k]?'已中止':'未触发'
   const effect={brace:s.stats.heroAbsorb,repair:s.stats.heroRepair,overdrive:s.stats.heroBoost}[k]
   if(effect!==undefined)return effect?'已生效':'无收益'
   return s.stats.heroPerformance[k].landed?'已命中':'未命中'
  }
  return h.wind?.k===k?'准备中':h.state==='down'?'倒下':wait>0?wait.toFixed(1)+'s':h.state==='move'?'移动':
   s.phase==='plan'?'就绪':h.state==='return'?'折返':h.reasons[k]==='冷却'?'就绪':h.reasons[k]||(h.wind?'等待':'就绪')
 }
 function mode(s){
  const h=s.hero,t=s.t
  if(h.state==='down')return '复起 '+Math.max(0,h.lock-t).toFixed(1)+'s'
  if(h.wind)return H.book[h.role].skills[h.wind.k].name+' '+Math.max(0,h.wind.end-t).toFixed(1)+'s'
  if(h.role==='oath'&&h.state==='watch')return h.unsealed?'已拔剑':'封剑'
  return phases[h.state]
 }
 function meter(s){
  const el=$('heroStrip'),h=s.hero
  if(!el||!h.role)return
  const p=H.profile(s),t=s.t
  const info=$('overdriveInfo')
  if(info)info.textContent=overdriveInfo(s)
  $('heroMode').textContent=mode(s)
  $('heroHP').textContent=Math.ceil(h.hp)+' / '+h.max+(h.shield?' +'+Math.ceil(h.shield):'')
  el.querySelector('.heroHealth i').style.width=clamp(h.hp/h.max)*100+'%'
  const go=el.querySelector('[data-act=heroGo]')
  go.setAttribute('aria-pressed',aiming)
  go.disabled=!['plan','fight'].includes(s.phase)
  for(const k of p.order){
   const chip=el.querySelector('[data-hero-time="'+k+'"]'),v=p.skills[k],cast=h.wind?.k===k
   const wait=Math.max(0,h.ready[k]-t)
   chip.querySelector('b').textContent=!v.on?'关':cast?'◆':wait>0?wait.toFixed(1):'✓'
   const prog=cast?(t-h.wind.from)/(h.wind.end-h.wind.from||dt):1-wait/v.cooldown
   chip.querySelector('i').style.width=(v.on?100*clamp(prog):0)+'%'
   chip.classList.toggle('casting',cast)
   const state=document.querySelector('[data-hero-reason="'+k+'"]')
   if(state){
    state.textContent=reason(s,k)
    document.querySelector('[data-hero-total="'+k+'"]').textContent=s.stats.heroCasts[k]
    const r=s.stats.heroPerformance[k]
    const summary=k==='brace'?'吸收 '+Math.round(s.stats.heroAbsorb):k==='repair'?'修复 '+Math.round(s.stats.heroRepair):
     k==='overdrive'?'加速 '+s.stats.heroBoost.toFixed(2)+' s':'命中 '+r.hits+' 次　目标 '+r.targets+'　伤害 '+fmt(r.damage)+(s.stats.heroCasts[k]>r.landed?'　未中 '+(s.stats.heroCasts[k]-r.landed):'')
    const stopped=s.stats.heroStarts[k]-s.stats.heroCasts[k]-Number(cast)
    state.closest('details').querySelector('.heroOutcome').textContent=summary+(stopped?'　中止 '+stopped:'')
   }
  }
  const log=$('heroHistory')
  if(log){
   log.innerHTML=h.history.map(e=>'<div><time>'+e.t.toFixed(2)+'s</time><strong>'+H.book[h.role].skills[e.k].name+'</strong><span>'+e.reason+'</span><span>'+(e.units.size?'命中 '+e.units.size+' 只':'—')+'</span></div>').join('')||'—'
  }
 }
 function readouts(s,r){
  const active=s.hero.role
  return [['英雄伤害',active?r.heroDamage:0],['技能',active?r.heroSkills:0],['倒下',active?r.heroDown:0],
   ['墙耐久',Math.ceil(Bridge.on(s,'wall').hp)],['击破',r.kills],['漏怪',r.escaped]]
 }
 function footer(s){
  const r=s.stats,h=s.hero
  if(!h.role)return '空位'
  const special={mage:'落星 '+r.heroMeteors,guard:'拦截 '+r.heroBlocked.toFixed(1)+'s',ranger:'缚翼 '+(r.heroCasts.net||0),
   frost:'冰封 '+r.heroFrozen,smith:'修复 '+Math.round(r.heroRepair)+'　加速 '+r.heroBoost.toFixed(1)+'s',
   shade:'汲血 '+Math.round(r.heroHealing),oath:h.unsealed?'已拔剑':'封剑'}
  return '普攻 '+h.strikes+'　'+special[h.role]+'　'+(h.why||'')+'　'+h.history.slice(0,3).map(q=>H.book[h.role].skills[q.k].name).join(' ‹ ')
 }
 function update(c,s,el){
  const k=el.dataset.heroParam,key=el.dataset.skill,id=c.heroes.id
  const b=c.heroes.builds[id],p=H.profile(s)
  const dest=key?b.skills[key]:b,tmp=key?p.skills[key]:p
  const [,lo,hi,step]=H.bounds(id,k,key)
  const prev=dest[k],n=el.valueAsNumber
  const v=Number.isFinite(n)?clamp(step===1?Math.round(n):n,lo,hi):prev
  // Several skills have a radius. Match the input pair by skill and field,
  // independent of the wrapper used for labels and help text.
  const pair='input[data-skill="'+key+'"][data-hero-param="'+k+'"]'
  for(const node of $('labEdit').querySelectorAll(pair)){
   if(node.type==='range'&&v>Number(node.max))node.max=v
   node.value=fmt(v)
  }
  if(v===prev)return
  dest[k]=tmp[k]=v
  const h=s.hero
  if(k==='hp'){h.hp=h.hp/h.max*v;h.max=v}
  if(k==='cooldown'&&h.ready[key]>s.t)h.ready[key]=s.t+(h.ready[key]-s.t)*v/prev
  if(k==='rate'&&h.basicAt>s.t)h.basicAt=s.t+(h.basicAt-s.t)*prev/v
  if(k==='revive'&&h.state==='down')h.lock=s.t+(h.lock-s.t)*v/prev
  if(k==='cast'&&h.wind?.k===key)h.wind.end=h.wind.from+v
 }
 function aim(on){
  aiming=on
  if(!on)arenaUI.ghost=null
  if(stage?.hero.role)meter(stage)
  canvas.style.cursor=on?'crosshair':''
 }
 const destination=(x,y)=>{
  const [a,b]=unproject(x,y)
  return Pile.rally(stage.lab.scene,Math.round(a*20)/20,Math.round(b*20)/20)
 }
 return {signature,editor,strip,meter,cue,heroTitle,readouts,footer,mode,reason,update,destination,aim,waveEditor,switchWave,compare,overdriveInfo,
  aiming:()=>aiming,seek:k=>{seekKey=k},phase:v=>{seekPhase=v}}
})()
