'use strict'

// Use the same models as combat. Small catalogue illustrations are rasterized just
// once. Inspecting a model must not move the battlefield or create another GL context.
const portraits=new Map()
let exhibitSurface
function showModel(c,k,angle,large=false,tier=0){
  const old=[S,A,B,C,V,cx,cy]
  const w=large?460:134,h=large?254:134
  const target=c.getContext('2d')
  try{
    if(materials.cloud)mistModels.gallery()
    A=cos(angle);B=sin(angle);C=.54;V=Math.sqrt(1-C*C)
    S=large?80:42;cx=0;cy=0
    const time=['wing','gale'].includes(k)?.6185:1.42
    if(Object.hasOwn(types,k)){
      const t={...makeTower(k,0,0,Math.min(3,tier+1),Math.max(0,tier-1)),hp:112,max:112,erect:0,aim:-.2,kick:0,charge:8,barrel:0,disable:0,angle:.28}
      towerModel(t,{phase:'fight',t:1.15,shots:[],origin:'arc'},time)
      if(k==='pod'){
        for(const j of [-1,1])blossom({x:j*.96,y:.89,aim:j*.28,flash:0,slot:1,open:j>0?1:.29},time)
      }
    }else if(k==='husk')chrysalis({x:0,y:0,life:4.1,left:2.4},time)
    else foeModel({k,x:0,y:0,id:1,heading:0,flash:0,roll:.38,entry:0,tier:0,spike:0},time,true)
    if(materials.cloud){
      exhibitSurface=rasterMist(mistModels.order(),target,w,h,exhibitSurface,true)
      return
    }
    if(k==='wing'){
      // Keep the detached shadow within the thumbnail while showing the wings from above.
      for(let j=0;j<shadows.n;j+=6)shadows.data[j]-=S*.91
    }
    const layers=[faces,shadows,lines]
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
    for(const {data,n} of layers)for(let i=0;i<n;i+=6){
      left=Math.min(left,data[i]);right=Math.max(right,data[i])
      top=Math.min(top,data[i+1]);bottom=Math.max(bottom,data[i+1])
    }
    const scale=Math.min(w/(right-left),h/(bottom-top))*(large?.82:.87)
    for(const {data,n} of layers)for(let i=0;i<n;i+=6){
      data[i]=w*.5+(data[i]-(left+right)*.5)*scale
      data[i+1]=h*.5+(data[i+1]-(top+bottom)*.5)*scale
    }
    exhibitSurface=flushSoftware(faces.n,target,w,h,exhibitSurface)
  }finally{
    shadows.n=faces.n=lines.n=0
    ;[S,A,B,C,V,cx,cy]=old
  }
}
function modelThumb(k){
  return btn('inspect','<canvas data-model="'+k+'" width="252" height="252"></canvas>','modelThumb',k,false,'旋转查看'+(types[k]||foe[k]).name)
}
function renderThumbs(){
  for(const c of $('sheet').querySelectorAll('[data-model]')){
    const k=c.dataset.model
    if(!portraits.has(k)){
      const thumb=document.createElement('canvas')
      thumb.width=thumb.height=252
      showModel(thumb,k,.61)
      portraits.set(k,thumb)
    }
    c.getContext('2d').drawImage(portraits.get(k),0,0)
  }
}
function rotateModel(angle){
  if(ui.modal!=='inspect'||!ui.exhibit)return
  ui.exhibit.angle=angle
  showModel($('sculpt'),ui.exhibit.key,angle,true,ui.exhibit.tier)
}
function inspectModel(k){
  if(ui.modal!=='archive')return
  const tower=ui.tab==='towers'&&Object.hasOwn(types,k)
  if(!tower&&(ui.tab!=='enemies'||!slot.book.seen.includes(k)))return
  const d=tower?types[k]:foe[k]
  const group=tower?d.tag:d.boss?'审判者':d.special?'可收养':d.air?'飞行':d.heavy?'重甲':'地面'
  const metric=tower?'造价 '+d.cost[0]+' 零件':d.boss?'不可漏过':d.special?'阵地侧翼':'撞击伤害 '+d.hit
  const pos=$('sheet').scrollTop
  modal('inspect',d.name,
    '<canvas id="sculpt" aria-label="'+d.name+'模型，左右拖动旋转" width="1840" height="1016"></canvas>'+
    '<div class="bar orbit">'+btn('rotate',icon('reset'),'',-1,false,'向左旋转')+
    sub('左右拖动查看　·　方向键旋转')+btn('rotate',icon('reset'),'',1,false,'向右旋转')+'</div>'+
    (tower?'<div class="options tiers">'+['Ⅰ','Ⅱ',...d.branches.map(b=>'Ⅲ '+b[0])].map((label,i)=>
      selectBtn('tier',i,label,i===0)).join('')+'</div><p class="emphasis" id="tierNote">'+d.level[0]+'</p>':'')+
    (tower||d.special?'':'<div class="options ranks">'+Array.from({length:7},(_,n)=>selectBtn('enemyLevel',n+1,n+1,n===0)).join('')+
      '</div><div id="enemyStats"></div>')+
    '<p class="lead">'+(tower?d.desc:d.tip)+'</p>',
    {parent:'archive',kicker:group+'　/　'+metric})
  ui.exhibit={key:k,angle:.61,pos,tier:0}
  if($('enemyStats'))actions.enemyLevel('1')
  const c=$('sculpt')
  rotateModel(.61)
  let press
  c.onpointerdown=e=>{
    c.setPointerCapture(e.pointerId)
    press={id:e.pointerId,angle:ui.exhibit.angle,x:e.clientX}
  }
  c.onpointermove=e=>{
    if(press?.id===e.pointerId)rotateModel(press.angle+TAU*(e.clientX-press.x)/c.clientWidth)
  }
  c.onpointerup=c.onpointercancel=()=>{press=null}
}
Object.assign(actions,{inspect:inspectModel,enemyLevel(value){
  const n=+value
  const stats=monsterStats(ui.exhibit.key,{arena:true,mode:'rush',index:n-1})
  for(const b of $('sheet').querySelectorAll('[data-act="enemyLevel"]'))b.setAttribute('aria-pressed',b.dataset.arg===value)
  $('enemyStats').innerHTML='<span class="caption">Lv.'+n+'　/　普通难度 · 基础属性</span>'+profileGrid(stats)
},tier(value){
  const i=Number(value),ex=ui.exhibit,d=types[ex.key]
  ex.tier=i
  for(const button of $('sheet').querySelectorAll('[data-act="tier"]'))button.setAttribute('aria-pressed',button.dataset.arg===value)
  $('tierNote').textContent=i<2?d.level[i]:d.branches[i-2][1]
  rotateModel(ex.angle)
},rotate(dir){rotateModel(ui.exhibit.angle+Number(dir)*Math.PI/6)}})
