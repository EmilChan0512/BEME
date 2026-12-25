'use strict'
// Presentation controls live outside Lab's shared balance data and exports.
const Studio=(()=>{
 const root=$('lab')
 let panel=''
 function mixer(){
  const m=Chimes.settings
  const demos={bow:'弩弦',quake:'脚步',wall:'撞墙',ice:'结冰',meteor:'落星',bell:'钟鸣'}
  return '<div class="voices">'+Object.entries(demos).map(([k,v])=>'<button data-listen="'+k+'">'+icon('go')+v+'</button>').join('')+'</div>'+
   Object.entries(Chimes.labels).map(([k,v])=>'<label class="mixLine">'+v+'<input aria-label="'+v+'" type="range" min="0" max="100" data-gain="'+k+'" value="'+m[k]+'"><output>'+m[k]+'</output></label>').join('')+
   '<button data-sound-mute aria-pressed="'+m.mute+'">'+icon(m.mute?'mute':'sound')+(m.mute?'已静音':'静音')+'</button>'
 }
 let last=null,phase='',idle=0,close=false
 const ending=s=>s.phase==='won'||s.phase==='limit'
 function portrait(){
  const id=stage.hero.role
  if(!id)return chooseHero()
  return '<div class="poseDetail"><b data-pose-name>'+Heroes.book[id].name+' · '+Guardians.actions[id]+'</b>'+
   '<button data-closeup aria-pressed="'+close+'" '+(stage.phase==='fight'?'disabled':'')+'>'+icon('eye')+'特写</button></div>'
 }
 const chooseHero=()=>'<div class="poseDetail">'+btn('labSide',icon('pilot')+'选择英雄','small','hero')+'</div>'
 function frame(s,sec){
  if(!s.pile||!s.hero.role||s.phase==='fight'){
   if(close||last&&panel==='pose'){if(close)zoom(false);refresh()}
   last=null;return
  }
  if(s!==last||phase!==s.phase){
   last=s;phase=s.phase;idle=0
   if(close)focusHero()
   if(panel==='pose')refresh()
  }else if(!document.hidden){
   idle+=sec
   if(close&&view.zoom===1)focusHero()
  }
 }
 function focusHero(){
  const b=LabUI.bounds()
  view.zoom=clamp(Math.min((W-b.left)/5.3,(H-b.top-b.bottom)/4.9)/scale0,1,4)
  view.x=view.y=0;bridgeCamera()
  const [x,y]=screenPt(stage.hero,1.63)
  view.x=(b.left+W)/2-x;view.y=(b.top+H-b.bottom)/2-y
  bridgeCamera()
 }
 function zoom(on){
  close=!!(on&&stage.hero.role&&stage.phase!=='fight')
  if(close){LabInspect.clear();HeroDesk.aim(false);focusHero()}
  else fitStage()
 }
 function realms(){
  return '<div class="studioGrid">'+Object.entries(Realms.labels).map(([id,label])=>
   '<button data-land="'+id+'" aria-pressed="'+(id===Realms.id())+'">'+label+'</button>').join('')+'</div>'
 }
 const tabs={sound:['sound','声音',mixer],pose:['pilot','身姿',portrait],realm:['pin','地图',realms]}
 function markup(){
  return '<div class="studio"><div class="studioBar">'+Object.entries(tabs).map(([id,[glyph,label]])=>
   '<button data-studio="'+id+'" aria-controls="studioEdit" aria-expanded="'+(panel===id)+'">'+icon(id==='sound'&&Chimes.settings.mute?'mute':glyph)+label+'</button>').join('')+
   '</div><div id="studioEdit"'+(!panel?' hidden':'')+'>'+(panel?tabs[panel][2]():'')+'</div></div>'
 }
 function refresh(focus){
  const el=root.querySelector('.studio')
  if(!el)return
  el.outerHTML=markup()
  if(focus)root.querySelector(focus)?.focus({preventScroll:true})
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||!stage.pile)return
  if(b.dataset.studio){
   const id=b.dataset.studio
   panel=panel===id?'':id
   if(panel==='pose'||close)zoom(panel==='pose')
   if(panel==='sound'){wakeAudio();Chimes.init()}
   refresh('[data-studio="'+id+'"]')
  }else if(b.dataset.land){
   Realms.choose(b.dataset.land);refresh('[data-land="'+b.dataset.land+'"]')
  }else if(b.hasAttribute('data-closeup')){
   zoom(!close);refresh('[data-closeup]')
  }else if(b.hasAttribute('data-sound-mute')){
   Chimes.change('mute',!Chimes.settings.mute);refresh('[data-sound-mute]')
  }else if(b.dataset.listen)Chimes.audition(b.dataset.listen)
 })
 root.addEventListener('input',e=>{
  const k=e.target.dataset.gain
  if(!k)return
  Chimes.change(k,e.target.valueAsNumber);e.target.nextElementSibling.textContent=e.target.value
 })
 function dismissPortrait(){
  if(!close)return false
  zoom(false);refresh();return true
 }
 return {markup,frame,ending,dismissPortrait,showing:s=>close&&s.pile&&s.hero.role&&s.phase!=='fight',clock:(s,t)=>s===last&&phase===s.phase?idle:t}
})()
