'use strict'
const FieldBook=(()=>{
 const L=Letters
 const threats={
  bud:'成群涌向浮核，直路上容易被双弩贯穿。',
  dart:'跑得快，留一座震钟守住内圈。',
  ram:'重甲，撞墙伤害高。让双弩对准它的来路。',
  drum:'沿高架碾过来，断桥后会掉到地面。',
  wing:'越过折墙和桥面缺口。用高处的双弩拦截。',
  crown:'重甲，坠落时波及的范围比滚筒更大。',
  king:'天梯井的铁冕撞上浮核会造成 12 点伤害。'
 }
 const note=str=>'<span class="inscription">'+esc(str)+'</span>'
 const reply=id=>'<span class="reply">'+esc(L.mods[id][1])+'</span>'
 function slip(id){
  return id?'<b>传承 · '+Voyage.mods[id][0]+'</b><div>'+note(L.mods[id][0])+reply(id)+'</div>':
   '<b>交班簿</b><span>'+L.opening+'</span>'
 }
 function victory(s){
  const id=s.map==='vault'?'coldBlade':s.run.trail.find(a=>a.pick&&!Voyage.mods[a.pick][3])?.pick
  return id?'<div class="storySlip">'+slip(id)+'</div>':''
 }
 function page(group,title,entries){
  return '<details'+(group==='crew'?' open':'')+'><summary>'+title+'<span>'+pad(entries.length)+'</span></summary>'+
   entries.map(([id,name,tip])=>{
    const picture=group==='maps'?mapDiagram(id):'<canvas aria-hidden="true" width="184" height="184" data-figure="'+id+'"></canvas>'
    return '<div class="fieldEntry">'+picture+'<div><b>'+name+'</b><div>'+tip+'</div>'+note(L[group][id])+'</div></div>'
   }).join('')+'</details>'
 }
 function book(current){
  const sites=current==='vault'?[...trialMaps,'vault']:trialMaps
  const count=Object.keys(L.crew).length+Object.keys(L.towers).length+Object.keys(threats).length+sites.length
  return '<details class="fieldBook"><summary>'+icon('pilot')+'守桥图鉴 · '+count+' 则</summary>'+
    page('crew','值夜人',[['core','浮核','护送它抵达天梯井，耐久归零就会失守。'],
     ...Object.entries(Voyage.pilots).map(([id,tip])=>[id,formations[id].title+' · '+formations[id].name,tip])])+
    page('towers','桥防工事',Object.keys(L.towers).map(id=>[id,types[id].name,towerInfo[id][0]]))+
    page('foes','来敌',Object.entries(threats).map(([id,tip])=>[id,foe[id].name,tip]))+
    page('maps','沿途',sites.map(id=>[id,Bridge.maps[id],Bridge.waveCount({map:id})+' 波']))+'</details>'
 }

 // Make stills on demand with the battle meshes. The scene keeps its camera
 // and its WebGL context, even when the book is opened mid-wave.
 const cache=new Map()
 function draw(id){
  const c=document.createElement('canvas')
  c.width=c.height=184
  const old=[S,A,B,C,V,cx,cy,ground,shadow]
  try{
   A=cos(.63);B=sin(.63);C=.53;V=Math.sqrt(1-C*C)
   S=42;cx=cy=0;ground=rgb('e4e9fa');shadow=rgb('abb9eb')
   const time=id==='wing'?.62:1.42
   const s={phase:'fight',t:1.15,shots:[],origin:'arc'}
   if(id==='core')heart(s,time)
   else if(Object.hasOwn(formations,id)){
    pilot({origin:id,hero:{x:0,y:0,wave:0,aim:0}},time,true)
   }else if(Object.hasOwn(types,id)){
    const t={k:id,x:0,y:0,z:0,face:'front',l:1,hp:112,max:112,erect:0,aim:-.2,kick:0,charge:8,barrel:0,angle:.28}
    towerModel(t,s,time)
    if(id==='pod')for(let i=0;i<3;i++)blossom({...Bridge.petal(t,i,time),slot:i,open:.68,aim:.5,flash:0},time)
   }else foeModel({k:id,x:0,y:0,id:1,heading:0,flash:0,roll:.38,entry:0,tier:0,spike:0},time,true)
   // Shorten the long battlefield shadow so small silhouettes remain legible.
   for(let i=0;i<shadows.n;i+=6){
    shadows.data[i]*=.60
    if(id==='wing')shadows.data[i]-=S*.45
   }
   const layers=[faces,shadows,lines]
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
   for(const {data,n} of layers)for(let i=0;i<n;i+=6){
    x0=Math.min(x0,data[i]);x1=Math.max(x1,data[i])
    y0=Math.min(y0,data[i+1]);y1=Math.max(y1,data[i+1])
   }
   const k=110/Math.max(x1-x0,y1-y0)
   for(const {data,n} of layers)for(let i=0;i<n;i+=6){
    data[i]=64+(data[i]-(x0+x1)/2)*k
    data[i+1]=64+(data[i+1]-(y0+y1)/2)*k
   }
   flushSoftware(faces.n,c.getContext('2d'),128,128)
   return c
  }finally{
   faces.n=shadows.n=lines.n=0
   ;[S,A,B,C,V,cx,cy,ground,shadow]=old
  }
 }
 $('dialog').addEventListener('toggle',e=>{
  const book=e.target.closest('.fieldBook')
  if(!e.target.open||!book?.open&&!e.target.closest('.modBook'))return
  const summary=e.target.firstElementChild
  if(summary.getBoundingClientRect().bottom+160>$('dialog').getBoundingClientRect().bottom)
   summary.scrollIntoView({block:'start'})
  if(!book)return
  for(const c of book.querySelectorAll('details[open] canvas[data-figure]')){
   const id=c.dataset.figure
   if(presentation.figure?.(c,id))continue
   if(!cache.has(id))cache.set(id,draw(id))
   c.getContext('2d').drawImage(cache.get(id),0,0)
   c.removeAttribute('data-figure')
  }
 },true)
 return {book,note,reply,slip,victory}
})()
