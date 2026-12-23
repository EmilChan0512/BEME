'use strict'
function fieldCamera(f){
 const portrait=H>W*1.15,short=H<500
 const theta=portrait?1.44:f.theta
 A=cos(theta);B=sin(theta)
 C=portrait?.84:.705;V=Math.sqrt(1-C*C)
 const points=[...f.slots,...f.lanes.flatMap(l=>l.nodes.map(([x,y,z=0])=>({x,y,z}))),{x:0,y:-1.6,z:0}]
 const sx=points.map(p=>A*p.x+B*p.y),sy=points.map(p=>C*(B*p.x-A*p.y)-V*p.z)
 const x0=Math.min(...sx)-1.9,x1=Math.max(...sx)+1.9,y0=Math.min(...sy)-2.65,y1=Math.max(...sy)+1.4
 const top=short?72:portrait?116:99,bottom=short?52:portrait?130:77
 scale0=Math.min((W-(portrait?16:short?55:88))/(x1-x0),(H-top-bottom)/(y1-y0))
 S=scale0*view.zoom
 cx=W/2-S*(x0+x1)/2+view.x;cy=(H+top-bottom)/2-S*(y0+y1)/2+view.y
}
function fieldPier(m,h){
 if(h<.8)return
 for(const d of [-1,1]){
  const leg=joint(m,d*.96,0,0)
  roadPiece(joint(leg,0,0,-h+.13),.7,.8,.26,'dark')
  roadPiece(joint(leg,0,0,-h*.5),.42,.5,h-.34)
  roadPiece(joint(leg,0,0,-.44),.64,.74,.42,'metal')
  roadPiece(joint(leg,0,0,-.57),.66,.76,.16,'blue')
  if(h>4){
   roadPiece(joint(leg,-d*.29,0,-1.12,0,0,d*.5),.22,.4,1.73,'metal')
   roadPiece(joint(leg,0,0,-h+.6),.58,.6,.7,'metal')
  }
 }
 roadPiece(joint(m,0,0,-.33),2.67,.68,.28,'dark')
}
function fieldSpan(q,start,end){
 const len=end-start
 if(len<.05)return
 const h=(end+start)*.5-q.start
 const m=at(q.x+h*q.a,q.y+h*q.b,q.z+h*q.c,q.heading, -Math.asin(q.c))
 roadPiece(joint(m,0,0,-.145),2.57,len,.28,'metal',.7)
 roadPiece(joint(m,0,0,.014),2.54,len,.065,'white',.55)
 for(const d of [-1,1]){
  roadPiece(joint(m,d*1.235,0,.05),.098,len,.068,q.c?'blue':'dark',.45)
  if(q.c)for(let i=-2;i<=2;i++)roadPiece(joint(m,d*.975,i*len/6,.056),.38,.14,.04,'blue',0)
 }
}
function fieldHinge(g,glass){
 const base=at(g.x,g.y,g.z,g.heading),gap=Terrains.gap
 for(const d of [-1,1]){
  const hinge=joint(base,0,d*gap,-.105,0,-d*1.43*clamp(g.age/.4))
  if(!glass||g.open){
   roadPiece(joint(hinge,0,-d*gap/2,0),2.56,gap-.025,.2,'metal')
   for(const i of [-1,0,1])roadPiece(joint(hinge,i*.85,-d*gap/2,.129),.82,gap-.04,.06,'white',.5)
   roadPiece(joint(hinge,0,-d*(gap-.16),.17),2.55,.25,.07,'blue',.6)
  }
  for(const i of [-1,1]){
   const m=joint(hinge,i*1.28,0,.01,0,0,Math.PI/2)
   shape(m,mesh(8),.51,.51,.29,'dark',.66,false)
   shape(joint(m,0,0,i*.15),mesh(8),.34,.34,.085,'blue',.57,false)
  }
 }
}
function fieldGlass(s,g,opt){
 return !g.open&&(opt.peek||s.enemies.some(e=>Bridge.underGate(e,g))||s.hero.z===g.floor&&dist(s.hero,g)<1.95)
}
function fieldModel(s,time,opt){
 const f=s.field
 for(const q of f.spans){
  let from=q.start
  const gates=s.gates.filter(g=>g.from===q.lane&&g.at>q.start&&g.at<q.end).sort((a,b)=>a.at-b.at)
  const support=run=>{
   const p=Bridge.point(f.lanes[q.lane],run)
   fieldPier(at(p.x,p.y,p.z,q.heading),p.z)
  }
  for(const g of gates){
   fieldSpan(q,from,g.at-Terrains.gap)
   from=g.at+Terrains.gap
   for(const d of [-1,1])support(g.at+d*2.5)
   fieldHinge(g,fieldGlass(s,g,opt))
  }
  fieldSpan(q,from,q.end)
  if(q.start===0)support(.92)
  if(q.z>0&&q.c===0){
   support(q.end-.85)
   for(let x=q.start+9;x<q.end-5;x+=9)
    if(gates.every(g=>Math.abs(g.at-x)>5.9))support(x)
  }
 }
 // Cap each right-angle bend, including the exposed corner of a ramp.
 for(const l of f.lanes)for(const [x,y,z] of l.nodes.slice(1,-1)){
  if(!z)continue
  const hub=at(x,y,z)
  roadPiece(joint(hub,0,0,-.092),2.66,2.66,.29,'metal')
  roadPiece(joint(hub,0,0,.08),2.59,2.59,.06,'white',.6)
  shape(joint(hub,0,0,.124),mesh(8),.64,.64,.061,'blue',.65,false)
  shape(joint(hub,0,0,.17),mesh(8),.3,.3,.052,'white',.46,false)
 }
 for(const p of s.slots)if(!p.wall&&p.z){
  platform(p.x,p.y,p.z,2.43,2.45)
  roadPiece(at(p.x,p.y,p.z-.46),1.54,1.54,.51,'metal')
  roadPiece(at(p.x,p.y,p.z-.75),1.02,1.02,.14,'blue')
 }
 if(s.map==='delta')for(let i=0;i<2;i++){
  const l=f.lanes[i],p=Bridge.point(l,l.length-.98)
  raised(p.z,()=>mineModel({mine:s.mines[i]},time,p))
 }
}
function fieldPreview(s,time){
 for(const lane of s.field.lanes){
  const wave=Bridge.scheduleFor(s).find(a=>a[3]===lane.id)
  if(!wave)continue
  const k=wave[1],group=k==='bud'||k==='dart'
  for(const d of group?[-1,0,1]:[0]){
   const p=Bridge.point(lane,d?1.35:.58)
   p.x+=cos(p.heading)*d*.96;p.y-=sin(p.heading)*d*.96
   raised(p.z,()=>foeModel({...p,k,entry:0,id:3,roll:0,flash:0},time,false))
  }
 }
}
function fieldReach(s,p,tower){
 for(const l of s.field.lanes){
  if(s.map==='delta'&&s.mines[l.id-4])continue
  let chain=[]
  const stroke=()=>{
   if(chain.length>1)stroke2d(chain,cobalt+'af',clamp(S*.21,3,8))
   chain=[]
  }
  for(let i=0;i<l.length;i+=.3){
   const q=Bridge.point(l,i)
   if(tower.k==='well'?!q.z&&dist(q,tower)<=4.65:Bridge.canHit(s,tower,{...q,hp:1}))chain.push(screenPt(q,.135))
   else stroke()
  }
  stroke()
 }
}
function fieldRoute(l,peek,plan){
 for(const q of l.segments){
  const start=q.start===0?2.12:q.start
  const end=q.end===l.length?q.end-1.45:q.end
  if(end<start+.2)continue
  const a=screenPt(Bridge.point(l,start),.105),b=screenPt(Bridge.point(l,end),.105)
  const u=b[0]-a[0],v=b[1]-a[1],r=Math.hypot(u,v)||1
  const color=peek?violet+'d8':violet+(q.z?'83':'9f')
  if(plan||peek||!q.z)stroke2d([a,b],plan||peek?color:violet+'49',peek?1.65:1.22,[3,6])
  if(!plan&&!peek)continue
  const n=Math.max(1,Math.floor(r/95))
  for(let i=0;i<n;i++){
   const dx=u/r*clamp(S*.25,3,7),dy=v/r*clamp(S*.25,3,7)
   const p=offset(a,(i+.48)*u/n,(i+.48)*v/n)
   stroke2d([offset(p,-dx-dy,dx-dy),p,offset(p,-dx+dy,-dx-dy)],violet,1.85)
  }
 }
}
function gatePosition(g){
 return screenPt(g,.21)
}
function fieldMarks(s,plan,opt){
 const f=s.field
 for(const lane of f.lanes)if(!s.mines[lane.id-4]||s.map!=='delta')fieldRoute(lane,opt.peek,plan)
 if(plan){
  for(const lane of f.lanes){
   const start=Bridge.point(lane,0)
   const list=Bridge.scheduleFor(s).filter(a=>a[3]===lane.id)
   if(!list.length)continue
   const text=list.some(a=>a[1]==='king')?'铁冕':list.some(a=>a[1]==='crown')?'冠轮':start.z===6?'顶层':start.z?'高架':'地面'
   const count=list.reduce((n,g)=>n+g[2],0)
   const a=offset(screenPt(start,lane.high?3.26:2.68),0,-8)
   if(a[0]<-25||a[0]>W+25)continue
   a[0]=clamp(a[0],32,W-32);a[1]=Math.max(H<510?55:96,a[1])
   const small=S<14
   if(small&&H>W&&lane.id===1&&s.map==='delta')a[1]=screenPt(start)[1]+20
   label2d(a,small?'×'+count:text+' ×'+count,violet,'center',12)
  }
 }
 for(const g of s.gates){
  const a=gatePosition(g),b=project(g.x,g.y,g.floor+.03)
  const ready=s.enemies.some(e=>Bridge.overGate(e,g))
  if(fieldGlass(s,g,opt)){
   const lane=f.lanes[g.from]
   for(const d of [-1,1]){
    const edges=[-1,1].map(i=>{
     const p=Bridge.point(lane,g.at+i*Terrains.gap)
     p.x+=cos(g.heading)*d*1.25;p.y-=sin(g.heading)*d*1.25
     return screenPt(p)
    })
    stroke2d(edges,'#ffffffc9',1.5,[4,4])
   }
  }
  const booked=s.preset.includes(g.id)&&!g.open&&s.remaining
  if(opt.peek||ready||g.open&&g.age<.78||plan&&booked){
   if(plan&&booked){
    const l=f.lanes[g.to],at=g.landing
    const route=[]
    for(let i=at;i<Math.min(l.length,at+7.5);i+=.2)route.push(screenPt(Bridge.point(l,i),.12))
    stroke2d(route,cobalt+'9e',clamp(.13*S,2,6))
   }
   const r=S*(s.enemies.some(e=>e.carried&&Bridge.overGate(e,g))?3.09:2.36)
   ellipse2d(b,r,r*C,violet+'c7',violet+'14',1.4,true)
   stroke2d([a,b],violet,1.4,[3,4])
  }
  if(!g.open&&s.remaining){
   const hot=booked||ready&&!plan
   const r=clamp(S*.63,9,17)
   ellipse2d(a,r,r,hot?milk:cobalt,hot?cobalt:milk,1.9)
   if(ready)ellipse2d(a,r+3,r+3,violet,null,2)
   ctx.font='bold '+Math.round(r*1.24)+'px Segoe UI,sans-serif'
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.fillStyle=hot?milk:cobalt;ctx.fillText(String(g.id+1),a[0],a[1]+.65)
  }
 }
 if(s.map==='delta')for(let i=0;i<2;i++){
  const l=f.lanes[i],p=Bridge.point(l,l.length-.98),hp=s.mines[i]
  const a=screenPt(p,2.76)
  if(S<14)conditionBar(offset(a,0,-2),hp/8,cobalt)
  else label2d(offset(a,0,-4),hp?'矿 '+hp+'/8':'失守',hp?cobalt:violet,'center',12)
 }
 for(const e of s.enemies)if(e.carried&&e.z>0){
  const a=screenPt(e,.1)
  ellipse2d(a,S*1.21,S*1.21*C,cobalt,null,2.25)
 }
 if(s.map==='coil'){
  const t=Bridge.on(s,'well')
  label2d(offset(screenPt(t),0,Math.max(14,S*1.08)),plan?'回收井':'回收 +'+Bridge.fieldBonus(s),cobalt)
 }
}
// Only appear when zoomed in. The viewport frame doubles as a quick pan target.
function overviewBox(){
 const w=clamp(W*.14,98,170),h=w*.64
 return {x:W-w-(W<800?12:28),y:H<510?81:115,w,h}
}
function overview(s){
 if(view.zoom<1.32)return
 const {x,y,w,h}=overviewBox(),m=view.zoom
 const pt=p=>{
  const [u,v]=screenPt(p)
  return [x+w*(.5+(u-W/2-view.x)/m/W),y+h*(.5+(v-H/2-view.y)/m/H)]
 }
 ctx.save()
 ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
 ctx.fillStyle='#f5f5f6e0';ctx.fillRect(x,y,w,h)
 for(const l of s.field.lanes)if(!s.mines[l.id-4]||s.map!=='delta')stroke2d(l.nodes.map(([x,y,z])=>pt({x,y,z})),l.high?dark:'#858590',l.high?2:1.3)
 for(const e of s.enemies){
  const [u,v]=pt(e)
  ctx.fillStyle=violet;ctx.fillRect(u-1.5,v-1.5,3,3)
 }
 for(const g of s.gates)if(!g.open)ellipse2d(pt(g),2.74,2.74,cobalt,cobalt)
 ctx.strokeStyle=cobalt;ctx.lineWidth=1.2
 ctx.strokeRect(x+w*(.5-(.5+view.x/W)/m),y+h*(.5-(.5+view.y/H)/m),w/m,h/m)
 ctx.restore()
}
