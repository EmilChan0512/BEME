'use strict'
// The two editions share dry mono masters. The mix, space and dynamics are live.
const Chimes=(()=>{
 const pcm=LAB_AUDIO_BANK
 const key=typeof FoldProfile==='undefined'?'fold.bridge.lab.mix':FoldProfile+'mix',root=$('lab')
 const settings={master:65,steel:72,magic:79,ground:68,ui:54,air:24,mute:false}
 const labels={master:'总音量',magic:'技能',steel:'工事',ground:'碰撞',ui:'交互',air:'风声'}
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  for(const k of Object.keys(labels))if(Number.isFinite(saved?.[k]))settings[k]=clamp(saved[k],0,100)
  settings.mute=saved?.mute===true
 }catch{}
 // Hero quake is a different sound from a heavy enemy's footfall.
 const skillId=k=>k==='quake'?'mountain':k
 const skills=Object.fromEntries(Heroes.ids.flatMap(h=>Object.entries(Heroes.book[h].skills).map(([k,v])=>[skillId(k),v.name])))
 const groups={
  magic:{...skills,charge:'星能蓄力',meteor:'落星撞击',ice:'霜棺结冰',thaw:'冰棺碎裂',unseal:'拔剑',fall:'倒下',revive:'复起',spark:'机蜂射击',gate:'双门开启',bond:'共命连线',star:'星井升空',return:'回送'},
  steel:{bow:'弩弦',saw:'飞锯',mortar:'炮弹出膛',bell:'钟鸣',pod:'花舱',gear:'回收残片',blast:'炮弹爆炸',ricochet:'锯片反弹',arc:'电弧传导'},
  ground:{quake:'重踏',wall:'撞墙',crack:'墙体崩塌',hit:'受击',scatter:'击破',step:'脚步',land:'落地',clash:'碰撞',vault:'越墙',leak:'撞核'},
  ui:{tap:'切换',paper:'展开',equip:'装配',pick:'选英雄',place:'落位',upgrade:'升级',start:'开战',focus:'查看',flip:'换场',win:'试打结束'},
  air:{wind:'桥上风声'}
 }
 const names=Object.assign({},...Object.values(groups))
 const category=Object.fromEntries(Object.entries(groups).flatMap(([k,g])=>Object.keys(g).map(id=>[id,k])))
 const samples=new Map(),voices=new Set(),recent=new Map()
 let ctx,bus,limiter,state,wind,preview,charge,duck=0
 const volume=()=>document.hidden||slot.settings.muted||settings.mute?0:settings.master*.01
 function levels(){
  if(!ctx)return
  const t=ctx.currentTime
  bus.master.gain.setTargetAtTime(volume(),t,.01)
  for(const k of Object.keys(groups)){
   const scale=t<duck&&k!=='magic'?.38:1
   bus[k].gain.setTargetAtTime(settings[k]*.01*scale,t,t<duck?.014:.073)
  }
 }
 function init(){
  if(!audioContext||ctx)return
  ctx=audioContext;bus={}
  for(const k of Object.keys(labels))bus[k]=ctx.createGain()
  limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-12;limiter.ratio.value=10;limiter.knee.value=8;limiter.attack.value=.003;limiter.release.value=.17
  for(const k of Object.keys(groups))bus[k].connect(bus.master)
  bus.master.connect(limiter);limiter.connect(ctx.destination);levels()
 }
 function sample(id){
  if(samples.has(id))return samples.get(id)
  const raw=atob(pcm[id]),b=ctx.createBuffer(1,raw.length/2,24000),v=b.getChannelData(0)
  for(let i=0,j=0;i<v.length;i++,j+=2){
   const n=raw.charCodeAt(j)|raw.charCodeAt(j+1)<<8
   v[i]=(n>=32768?n-65536:n)/32768
  }
  samples.set(id,b)
  return b
 }
 function stop(v){
  if(!v||!voices.delete(v))return
  const now=ctx.currentTime
  v.gain.gain.setTargetAtTime(0,now,.004)
  v.src.stop(now+.025)
 }
 function hush(){
  for(const v of voices)stop(v)
  const wasPreview=preview
  state=wind=preview=charge=null;duck=0;recent.clear();levels()
  if(wasPreview)markPreview()
 }
 const gaps={bow:.112,saw:.23,mortar:.22,bell:.6,gear:.28,pod:.13,quake:.29,step:.24,hit:.145,scatter:.19,meteor:.075,
  wall:.18,ice:.26,crack:.58,blast:.21,clash:.17,land:.21,arc:.15,spark:.17,leak:.35,thaw:.23,return:.2,ricochet:.14}
 function emit(id,x=0,amp=1,demo=false,rate=1){
  const kind=category[id]
  if(!ctx||!volume()||!kind||!settings[kind]||ctx.state==='closed')return
  const now=ctx.currentTime,skill=Object.hasOwn(skills,id)
  if(!demo){
   if(now-(recent.get(id)??-1)<(gaps[id]??(skill?.27:.095)))return
   recent.set(id,now)
  }
  const important=demo||skill||id==='crack'||id==='charge'||id==='revive'
  if(voices.size>=16){
   const victim=Array.from(voices).find(v=>!v.important&&v!==wind)
   if(!victim)return
   stop(victim)
  }
  if(!demo&&skill){
   duck=now+Math.min(.72,sample(id).duration*.56)
   levels()
  }
  const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
  src.buffer=sample(id);src.loop=id==='wind'&&!demo
  if(!demo&&!src.loop)src.playbackRate.value=rate*(skill?1:1+.032*Math.sin(13*x+now*5))
  pan.pan.value=clamp(x*.064,-.65,.65)
  gain.gain.value=amp
  src.connect(gain);gain.connect(pan);pan.connect(bus[kind])
  const v={src,gain,important,id}
  voices.add(v)
  src.onended=()=>{
   voices.delete(v);src.disconnect();gain.disconnect();pan.disconnect()
   if(preview===v){preview=null;markPreview()}
  }
  src.start()
  return v
 }
 const basics={mage:'spark',guard:'hit',ranger:'bow',frost:'ice',smith:'gear',shade:'ricochet',oath:'clash'}
 const weapons={rail:'bow',bell:'bell',saw:'saw',pod:'pod',mortar:'mortar'}
 const contacts={breach:'wall',clash:'clash',shatter:'thaw',arc:'arc',ricochet:'ricochet',quake:'quake',vault:'vault'}
 const sigils={frost:'ice',gate:'gate',star:'star',bond:'bond'}
 function tick(s){
  if(state?.s!==s||!volume())return
  const h=s.hero,r=s.stats
  if(charge&&!h.wind){stop(charge);charge=null}
  if(h.wind?.from===s.t&&['nova','verdict','winter'].includes(h.wind.k)){
   const span=h.wind.end-s.t
   if(span>.12)charge=emit('charge',h.x,.48,false,clamp(sample('charge').duration*state.speed/span,.72,2.6))
  }
  for(const t of s.towers)if(t.strikes&&state.shots.get(t)!==t.strikes){
   state.shots.set(t,t.strikes)
   emit(weapons[t.k],t.x,t.k==='bell'?.51:.41)
  }
  if(state.wall){
   const w=state.wall
   if(state.hp>w.hp&&(w.hp<=0||s.t>=state.bite)){
    emit(w.hp>0?'hit':'crack',w.x,w.hp>0?.28:.91);state.bite=s.t+.41
   }
   state.hp=w.hp
  }
  if(r.killed>state.kills){emit('scatter',0,.22);state.kills=r.killed}
  if(r.scrap>state.scrap)emit('gear',0,.34)
  state.scrap=r.scrap
  if(r.leaks>state.leaks){emit('leak',7,.44);state.leaks=r.leaks}
  if(s.pile){
   if(r.casts>state.casts)emit(sigils[s.lab.rune],s.lab.magic.site,.69)
   if(r.returns>state.returns)emit('return',s.lab.magic.exitX,.42)
   state.casts=r.casts;state.returns=r.returns
   if(s.t>state.step){
    const walker=s.enemies.find(e=>e.hp&&!e.air&&!e.flight&&!e.stun&&!e.held&&!e.support&&e.momentum>.18)
    if(walker){emit('step',walker.x,.12);state.step=s.t+.41}
   }
  }
  for(const f of s.fx)if(f.age===0){
   if(f.kind==='heroFX'){
    const id=skillId(f.type)
    if(Object.hasOwn(skills,id))emit(id,f.x,.94)
    else if(id==='strike')emit('meteor',f.x,.53)
    else if(id==='basic')emit(basics[h.role],h.x,.23)
    else if(id==='spark')emit('spark',f.x,.24)
    else if(id==='unseal'||id==='revive'||id==='fall')emit(id,f.x,.76)
   }else if(f.kind==='smash')emit(f.mod?'land':'blast',f.x,f.mod?.4:.55)
   else if(contacts[f.kind])emit(contacts[f.kind],f.x,f.kind==='breach'?.68:.47)
  }
  if(s.phase==='won'){
   // Let the finishing blow ring out under the result cue.
   stop(wind);stop(charge);wind=charge=state=null
   duck=0;levels();emit('win',0,.5)
  }
 }
 function frame(s,live,speed){
  if(state&&state.s!==s)hush()
  if(!live||!volume()){
   if(state)hush()
   return
  }
  init()
  if(!ctx)return
  if(!state){
   const r=s.stats,wall=s.towers.find(t=>t.wall)
   state={s,wall,hp:wall?.hp,bite:0,step:s.t,kills:r.killed,scrap:r.scrap,leaks:r.leaks,casts:r.casts,returns:r.returns,
    shots:new WeakMap(s.towers.map(t=>[t,t.strikes]))}
  }
  state.speed=speed
  if(duck&&ctx.currentTime>=duck){duck=0;levels()}
  if(!wind&&settings.air)wind=emit('wind',0,.38)
 }
 function audition(id){
  wakeAudio();init()
  stop(preview);preview=emit(id,0,id==='wind'?.85:.81,true)
  markPreview()
 }
 function change(k,v){
  if(!Object.hasOwn(settings,k))return
  settings[k]=k==='mute'?!!v:clamp(Number(v),0,100)
  try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
  if(!volume())hush()
  levels()
 }
 const actions={labRun:'start',labRepeat:'start',labTower:'equip',labHero:'pick',heroLab:'pick',labLevel:'upgrade',labSide:'paper',
  labPrev:'flip',labNext:'flip',labPile:'flip',labBranch:'equip',heroUp:'equip',labReset:'flip',labFit:'focus',labFire:'tap',
  labFix:'place',labPin:'tap',labRecall:'flip',labRate:'tap',labSlow:'tap',labGate:'place',heroGo:'focus',labToggle:'paper',
  labSamples:'flip',heroApply:'equip',inspectLevel:'upgrade',inspectSilence:'tap',inspectEdit:'paper',inspectFocus:'focus',
  inspectHeal:'place',inspectLift:'vault',inspectCrack:'thaw'}
 function action(act,tower){
  interact(act==='inspectShot'?weapons[tower]:actions[act])
 }
 function interact(id){
  if(!id||!volume())return
  wakeAudio();init();emit(id,0,.47)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();levels()})

 const tabs={picks:'精选',heroes:'技能',field:'战场',controls:'交互'}
 let tab='picks',open=false
 const button=id=>'<button type="button" data-listen="'+id+'" aria-pressed="'+(preview?.id===id)+'">'+icon('go')+names[id]+'</button>'
 function library(){
  const row=(title,ids)=>'<section class="listenRow">'+(title?'<strong>'+title+'</strong>':'')+'<div class="voices">'+ids.map(button).join('')+'</div></section>'
  if(tab==='heroes')return Heroes.ids.map(id=>{
   const h=Heroes.book[id]
   return row(h.name+' · '+h.title,Object.keys(h.skills).map(skillId))
  }).join('')
  if(tab==='field')return row('工事',Object.keys(groups.steel))+row('碰撞与移动',Object.keys(groups.ground))+
   row('施法与状态',Object.keys(groups.magic).filter(id=>!Object.hasOwn(skills,id)))+row('环境',['wind'])
  if(tab==='controls')return row('',Object.keys(groups.ui))
  return row('英雄大招',Heroes.ids.map(id=>skillId(HeroDesk.signature[id])))+
   row('战场声响',['bow','quake','wall','ice','meteor','bell'])
 }
 function mixer(){
  return '<div class="mixDesk"><div class="mixTitle"><b>音效试听 · '+Object.keys(names).length+'</b>'+
   '<button type="button" data-sound-mute aria-pressed="'+settings.mute+'">'+icon(settings.mute?'mute':'sound')+(settings.mute?'已静音':'静音')+'</button></div>'+
   '<div class="soundTabs">'+Object.entries(tabs).map(([k,v])=>'<button type="button" data-sound-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+v+'</button>').join('')+'</div>'+
   '<div class="listenList">'+library()+'</div>'+
   Object.entries(labels).map(([k,v])=>'<label class="mixLine">'+v+'<input aria-label="'+v+'" type="range" min="0" max="100" data-gain="'+k+'" value="'+settings[k]+'"><output>'+settings[k]+'</output></label>').join('')+'</div>'
 }
 function panel(){
  return '<details class="labAudio"'+(open?' open':'')+'><summary>'+icon(settings.mute?'mute':'sound')+'声音</summary>'+mixer()+'</details>'
 }
 function markPreview(){
  for(const b of root.querySelectorAll('[data-listen]'))b.setAttribute('aria-pressed',String(preview?.id===b.dataset.listen))
 }
 root.addEventListener('toggle',e=>{
  if(!e.target.matches('.labAudio')||!e.target.isConnected)return
  open=e.target.open
  if(open){wakeAudio();init()}
  else stop(preview)
 },true)
 root.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const k=b.dataset.soundTab
  if(k){
   tab=k
   for(const el of root.querySelectorAll('[data-sound-tab]'))el.setAttribute('aria-pressed',String(el===b))
   root.querySelector('.listenList').innerHTML=library()
   const scroll=b.closest('.labScroll')
   if(scroll.clientHeight<340)b.closest('.soundTabs').scrollIntoView({block:'start'})
   stop(preview)
  }else if(b.hasAttribute('data-sound-mute')){
   change('mute',!settings.mute)
   b.setAttribute('aria-pressed',String(settings.mute))
   b.innerHTML=icon(settings.mute?'mute':'sound')+(settings.mute?'已静音':'静音')
   const top=root.querySelector('.labAudio summary,[data-studio=sound]')
   if(top)top.innerHTML=icon(settings.mute?'mute':'sound')+'声音'
  }else if(b.dataset.listen)audition(b.dataset.listen)
  else if(b.matches('.labHelp,[data-land],[data-closeup]'))interact('tap')
  else if(b.dataset.studio)stop(preview)
 })
 root.addEventListener('input',e=>{
  const k=e.target.dataset.gain
  if(!k)return
  change(k,e.target.valueAsNumber);e.target.nextElementSibling.textContent=e.target.value
 })
 return {init,settings,labels,change,frame,tick,hush,audition,panel,mixer,interact,action,output:()=>limiter,active:()=>voices.size}
})()
