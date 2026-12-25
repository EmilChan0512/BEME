'use strict'
const BranchArt=(()=>{
 const copper='#ac490c',gold='#ffdd85',blue='#1748a4',cyan='#96faff',green='#037354'
 const tip=(e,z=0)=>project(e.x,e.y,Dynamics.center(e)+z)
 const along=(a,b,f)=>[mix(a[0],b[0],f),mix(a[1],b[1],f)]
 function strand(line,color,light){
  stroke2d(line,color,4);stroke2d(line,light,1.65)
 }
 function bead(p,size,c,fill){
  const d=Math.max(2,S*size)
  ellipse2d(p,d,d,c,fill,1.6)
 }
 function arrow(a,b,color,light){
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)
  if(l<1)return
  const d=Math.min(l*.37,S*.23)/l
  strand([a,b],color,light)
  strand([offset(b,d*(-dx-dy),d*(dx-dy)),b,offset(b,d*(-dx+dy),d*(-dx-dy))],color,light)
 }
 function floor(s,g){
  if(!s.trial?.zones.length)return
  g.save()
  for(const q of s.trial.zones.slice(-28)){
   const pit=q.id==='pit',r=q.r
   g.globalAlpha=clamp((q.until-s.t)*3)*.94
   g.fillStyle=pit?'#58627a':'#64d58b40'
   g.strokeStyle=pit?'#9a633d':green;g.lineWidth=.05
   g.beginPath()
   for(let i=0;i<24;i++){
    const a=i*TAU/24,d=pit?r*(i%2?.91:1):r
    g.lineTo(q.x+d*cos(a),q.y+d*sin(a))
   }
   g.closePath();g.fill();g.stroke()
   if(pit){
    g.fillStyle='#333c57';g.beginPath();g.arc(q.x,q.y+.06*r,r*.79,0,TAU);g.fill()
    g.strokeStyle='#fedf94';g.beginPath();g.arc(q.x,q.y,.89*r,.2,Math.PI-.2);g.stroke()
   }else for(let i=0;i<6;i++){
    const a=i*TAU/6+q.x
    g.beginPath();g.moveTo(q.x,q.y)
    g.quadraticCurveTo(q.x+r*cos(a+.72)*.72,q.y+r*sin(a+.72)*.72,q.x+r*cos(a),q.y+r*sin(a))
    g.stroke()
   }
  }
  g.restore()
 }
 function line(s,q,id){
  const arc=id==='net',pull=id==='snap'
  const a=tip(q.u,arc?.12:q.u.r+.58),b=tip(q.v,arc?.12:q.v.r+.58)
  const color=arc?blue:pull?'#aa2821':'#6e3919',light=arc?cyan:pull?'#fff5b0':gold
  const f=arc?0:pull?clamp((s.t-q.until+.56)/.56):clamp((s.t-q.start)/.48)
  const points=Array.from({length:17},(_,i)=>{
   const p=along(a,b,i/16)
   if(arc&&i&&i<16)p[1]+=S*.16*sin(43*i+s.t*56)
   else if(!pull&&!arc)p[1]+=.54*S*(1-f)*sin(i*Math.PI/16)
   return p
  })
  if(pull)ctx.globalAlpha=clamp((q.until-s.t)/.2)
  if(!arc){
   for(const [e,p,x,y] of [[q.u,a,q.x,q.y],[q.v,b,q.bx,q.by]]){
    const body=tip(e)
    if(pull){
     const from=project(x,y,Dynamics.center(e))
     if(Math.abs(from[0]-body[0])>S*.24)arrow(from,body,color,light)
    }
    strand([body,p],color,light)
    ellipse2d(body,(e.r+.13)*S,(e.r+.13)*S*.56,color,null,3)
    ellipse2d(body,(e.r+.13)*S,(e.r+.13)*S*.56,light,null,1.25)
   }
   if(pull)stroke2d(points,'#ff7e3d96',9)
  }
  strand(points,color,light)
  bead(a,arc?.13:.18,color,light);bead(b,arc?.13:.18,color,light)
  if(!arc&&Math.hypot(a[0]-b[0],a[1]-b[1])>38){
   const theta=Math.atan2(b[1]-a[1],b[0]-a[0])
   for(const sign of [-1,1]){
    const p=points[8-sign*Math.round(5-4*f)]
    ctx.save();ctx.translate(...p);ctx.rotate(theta+(sign<0?Math.PI:0))
    const d=clamp(S*.23,4,12)
    strand([[-d,-d],[0,0],[-d,d]],color,light);ctx.restore()
   }
  }
  if(arc)bead(along(a,b,(s.t*2)%1),.11,blue,'white')
  ctx.globalAlpha=1
 }
 function marks(s){
  if(!s.trial?.enabled)return
  ctx.save()
  const a=s.trial
  for(const id of ['rope','net','snap']){
   const q=a[id]
   if(q&&q.until>s.t)line(s,q,id)
  }
  for(const e of s.enemies){
   if(e===a.hook)bead(tip(e,e.r+.56),.16,copper,gold)
   if(e.trapEnd>s.t&&e.trap==='pit'){
    const p=tip(e,e.r+.32)
    strand([offset(p,-S*.24,-S*.2),p,offset(p,S*.24,-S*.2)],copper,gold)
   }
   if(e.bomb){
    const p=tip(e,e.r+.4),r=Math.max(5,S*.235)
    stroke2d([tip(e),p],'#702738',2)
    ellipse2d(p,r,r,'#511937','#cc2453',1.7)
    ctx.beginPath();ctx.arc(...p,r*.73,-Math.PI/2,-Math.PI/2+TAU*clamp((e.bomb.until-s.t)/s.lab.tuning.sticky))
    ctx.strokeStyle='#fff3be';ctx.lineWidth=2.8;ctx.stroke()
    bead(offset(p,.5*r,-r),.08,copper,'#ffe887')
   }
   if(e.pinned>s.t){
    const p=tip(e),foot=screenPt(e)
    ellipse2d(foot,S*.54,S*C*.54,blue,'#90e8ff5c',2)
    strand([offset(p,-.3*S,-.78*S),foot],blue,cyan)
    strand([offset(p,-.44*S,-.61*S),offset(p,-.08*S,-.72*S)],blue,cyan)
   }
   if(e.seeded){
    const p=tip(e,e.r+.26)
    for(const d of [-1,1]){
     ctx.beginPath();ctx.ellipse(p[0]+d*.11*S,p[1],.15*S,.07*S,d*-.65,0,TAU)
     ctx.fillStyle='#b3ff7c';ctx.fill();ctx.strokeStyle=green;ctx.lineWidth=1.6;ctx.stroke()
    }
    stroke2d([p,offset(p,0,S*.24)],green,2)
   }
   if(e.trapEnd>s.t&&e.trap==='seed'){
    const p=tip(e)
    for(let i=0;i<2;i++)ellipse2d(offset(p,0,i*S*.14),S*(e.r+.11),S*.18,green,'#68fb882b',2)
   }
  }
  for(const q of s.fx){
   if(q.kind!=='branch')continue
   const f=q.age/q.life,p=screenPt(q),id=q.branch
   ctx.globalAlpha=clamp(1.35*(1-f))
   if(id==='magnet'||id==='forge'){
    const well=screenPt(Bridge.on(s,'well'),1.1)
    const end=id==='forge'?screenPt(Bridge.on(s,'wall'),1.6):p
    if(id==='forge'&&q.x!==Bridge.on(s,'wall').x)continue
    if(id==='magnet'&&q.x===Bridge.on(s,'well').x)continue
    const color=id==='forge'?green:blue
    stroke2d([well,end],color,2,[5,4])
    for(let j=0;j<4;j++)bead(along(well,end,((id==='forge'?f:1-f)+j*.25)%1),.1,color,id==='forge'?'#d2ff9a':cyan)
    if(id==='forge'){
     const u=offset(end,0,-S*(.34+f))
     strand([offset(u,0,-.25*S),offset(u,0,.25*S)],green,'#d2ff9a')
     strand([offset(u,-.25*S,0),offset(u,.25*S,0)],green,'#d2ff9a')
    }
   }else if(id==='hammer')arrow(offset(p,0,-S*.52),offset(p,0,S*.6*f),blue,'#fffac7')
   else if(id==='spring')arrow(p,offset(p,-S*(.6+1.68*f),-.1*S),copper,gold)
   else if(id==='gather')arrow(p,offset(p,S*(.45+f)*Math.sign(Bridge.on(s,'bell').x-q.x),0),blue,cyan)
   else if(id==='arcnet'){
    const d=S*(.12+.25*f)
    for(const sign of [-1,1])strand([offset(p,d,-d*sign),offset(p,-d,d*sign)],blue,cyan)
   }
  }
  ctx.restore()
 }
 return {floor,marks}
})()
