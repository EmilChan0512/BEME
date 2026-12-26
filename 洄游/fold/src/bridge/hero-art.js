'use strict'
// World-space silhouettes and spell geometry use the same clock, launch
// points, radii, and impact order as the simulation.
const HeroArt=(()=>{
 const def=s=>Heroes.book[s.hero.role]
 function model(s,time){
  const h=s.hero,id=h.role,col=def(s).tone
  const a=-Math.atan2(B,A),t=s.t
  const m=at(h.x,h.y,.04,a)
  if(!h.hp){
   disc(joint(m,0,0,.09),1,1,.16,'metal',8)
   diamond(joint(m,0,0,.62+.14*sin(3*t),t),.52,.8,col)
   return
  }
  const style={mage:'arc',guard:'forge',ranger:'swarm',frost:'arc',smith:'swarm',shade:'forge',oath:'arc'}
  pilot({hero:h,origin:style[id]},time,S>30,1.08)
  const lift=h.wind?.24:.08*h.wave,hand=joint(m,.56,-.19,1+lift,0,-.11)
  if(id==='mage'){
   const brim=joint(m,0,.06,1.92,0,-.16,.09)
   disc(brim,1.96,1.84,.085,'grape',12,.94)
   disc(joint(brim,0,0,.08),1.1,1.1,.14,'gold',10,.87)
   disc(joint(brim,0,0,.43,0,0,-.18),1,1,.68,'violet',9,.27)
   diamond(joint(brim,-.105,0,.87,t),.19,.38,'gold')
   disc(hand,.1,.1,2.1,'gold',6)
   arcModel(joint(hand,.05,0,1.22,0,1.3),.38,.075,'gold',12,2,time*1.4)
   diamond(joint(hand,.05,0,1.22,time),.37,.59,'grape')
  }else if(id==='guard'){
   const plate=joint(m,-.45,-.45,1,0,.18)
   disc(joint(plate,0,0,0,0,1.57),1.2,1.48,.2,'gold',6,.89)
   disc(joint(plate,0,-.12,0,0,1.57),.95,1.21,.16,'blue',6,.85)
   diamond(joint(plate,0,-.25,0),.35,.68,'gold')
   box(hand,.1,.1,1.62,'metal')
   box(joint(hand,0,0,.68),.68,.44,.4,'gold')
  }else if(id==='ranger'){
   arcModel(joint(hand,.27,0,.03,0,1.39),.84,.088,'aqua',18,9,1.54)
   box(joint(hand,.26,0,0),.045,.045,1.65,'white')
   for(const d of [-1,1])diamond(joint(m,d*.48,.13,1.98,0,0,d*.39),.19,.82,'aqua')
  }else if(id==='frost'){
   for(let i=-2;i<=2;i++)diamond(joint(m,i*.2,-.12,1.97-.045*Math.abs(i),0,0,.2*i),.22,.91-.15*Math.abs(i),'aqua')
   for(let i=0;i<3;i++){
    const u=i*TAU/3+time*.87
    diamond(joint(m,.94*cos(u),.78*sin(u),1.26+.24*sin(u*3),u),.23,.72,'glass')
   }
  }else if(id==='smith'){
   const gear=joint(hand,.04,0,.47,time,1.36)
   shape(gear,teeth,.9,.9,.16,'gold')
   box(joint(hand,0,0,-.06),.18,.19,1.1,'dark')
   for(const j of [-1,1])box(joint(m,.38*j,.13,1.75),.34,.46,.55,'gold')
  }else if(id==='shade'){
   for(const d of [-1,1]){
    diamond(joint(m,d*.84,-.21,.84+lift,0,.16,d*1.07),.26,1.36,'lilac')
    box(joint(m,d*.61,-.17,.71,0,.16,d*1.07),.46,.12,.11,'grape')
   }
   box(joint(m,0,-.4,1.18),.94,.28,.2,'grape')
  }else{
   const sword=joint(hand,.09,0,.23,0,0,h.unsealed?.27:2.94)
   diamond(joint(sword,0,0,.4),.37,1.98,h.unsealed?'light':'blue')
   box(joint(sword,0,0,-.28),.78,.16,.09,'gold')
   arcModel(joint(m,0,0,2.14+.05*sin(t*2)),.59,.063,'gold',16)
  }
  for(const z of h.zones)if(z.k==='swarm')for(let i=0;i<z.p.count;i++){
   const q=Heroes.drone(z,i,t),u=at(q.x,q.y,q.z,t*2)
   diamond(u,.53,.59,'gold')
   for(const d of [-1,1])box(joint(u,d*.37,0,.05,0,0,.58*sin(46*t)),.43,.24,.07,'white')
  }
 }
 function floor(s,g){
  const h=s.hero,c=def(s).color
  g.save()
  if(LabUI.heroTab()||LabInspect.current()===h||HeroDesk.aiming()){
   const reachColor=h.role==='smith'?cobalt:c
   g.lineWidth=.036;g.strokeStyle=reachColor+'ac';g.setLineDash([.1,.13])
   g.beginPath();g.arc(h.x,h.y,Heroes.profile(s).reach,0,TAU);g.stroke()
   g.fillStyle=reachColor+'0b';g.fill()
   if(h.role==='oath'&&!h.unsealed){
    const x=Heroes.profile(s).skills.verdict.line
    g.lineWidth=.08;g.beginPath();g.moveTo(x,3.35);g.lineTo(x,6.65);g.stroke()
   }
   g.setLineDash([])
  }
  for(const z of h.zones){
   if(z.k==='swarm')continue
   g.save();g.translate(z.x,z.y)
   const r=z.p.radius,age=s.t-z.at
   g.fillStyle=c+'24';g.strokeStyle=c;g.lineWidth=.055
   g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.stroke()
   g.rotate(age*(z.k==='vortex'?3:.6))
   const spokes=z.k==='winter'?6:8
   for(let i=0;i<spokes;i++){
    g.beginPath()
    if(z.k==='vortex'){g.moveTo(.2*r,0);g.quadraticCurveTo(.62*r,0,.55*r,.76*r)}
    else{
     g.moveTo(r*.58,0);g.lineTo(r*.98,0)
     for(const j of [-1,1]){g.moveTo(.8*r,0);g.lineTo(.68*r,.13*r*j)}
    }
    g.stroke();g.rotate(TAU/spokes)
   }
   g.restore()
  }
  g.restore()
 }
 const pts=(n,f)=>Array.from({length:n+1},(_,i)=>f(TAU*i/n,i))
 const ray=(a,b,color,light,width=4)=>{
  stroke2d([a,b],color,width);stroke2d([a,b],light,width*.45)
 }
 function glow(p,r,c){
  if(r<=0)return
  const grad=ctx.createRadialGradient(...p,0,...p,r)
  grad.addColorStop(0,'#fff');grad.addColorStop(.22,c+'ef');grad.addColorStop(1,c+'00')
  ctx.fillStyle=grad;ctx.fillRect(p[0]-r,p[1]-r,r*2,r*2)
 }
 function star(p,r,c,light,n=4,angle=0){
  const poly=pts(n*2,(a,i)=>offset(p,cos(a+angle)*r*(i%2?.32:1),sin(a+angle)*r*(i%2?.32:1)))
  stroke2d(poly,c,1.6);ctx.fillStyle=light;ctx.fill()
 }
 function ring(p,r,c,fill=null,w=1.5){ellipse2d(p,r*S,r*S*C,c,fill,w)}
 function sky(s,q,r,h,progress=1){
  const t=s.t,c='#49209b',gold='#ffdd8d'
  const mid=project(q.x,q.y,h),size=r*S
  const at=(a,d,z=h)=>project(q.x+cos(a)*d*r,q.y+sin(a)*d*r,z)
  ctx.save()
  ctx.globalAlpha*=progress
  const tint=ctx.createRadialGradient(...mid,0,...mid,size)
  tint.addColorStop(0,'#3d177ee6');tint.addColorStop(.6,'#431b9dcf');tint.addColorStop(1,'#37218266')
  ring(mid,r,c,tint,3)
  ring(mid,r*.98,gold,null,1.4)
  ring(mid,r*.86,gold,null,1)
  for(let j=0;j<2;j++){
   const sign=j?-1:1
   const path=pts(6,a=>at(a+t*sign*.62+j*Math.PI/6,.82))
   stroke2d(path,j?'#d5b1ff':gold,1.3)
   for(let i=0;i<3;i++)stroke2d([path[i*2],path[(i*2+2)%6]],'#f9eaffbc',1.2)
  }
  for(let i=0;i<48;i++){
   const a=i*TAU/48-t*.34
   if(i%6===0){
    const top=at(a,.93)
    star(top,clamp(size*.067,3,16),c,gold)
    stroke2d([top,at(a,.93,.2)],'#9765ef62',1.6,[5,5])
   }else stroke2d([at(a,.89),at(a,.94)],'#ffedbbd1',1.1)
  }
  ring(mid,.39*r,'#f6ddff',null,2)
  ring(mid,.31*r,gold,null,1.4)
  glow(mid,size*.33,'#aa77ff')
  star(mid,size*.28,'#fff2bd','#fffbe9',8,t*.52)
  ctx.restore()
 }
 function comet(s,z,i,f){
  const u=Heroes.meteor(z,i)
  const path=k=>project(mix(z.x,u.x,k),mix(z.y,u.y,k),5.5*(1-k*k)+.17)
  const p=path(f),v=path(Math.max(0,f-.47)),r=S*(.1+.25*f)
  const dx=p[0]-v[0],dy=p[1]-v[1],d=Math.hypot(dx,dy)||1
  const side=(n,m=1)=>offset(p,n*dy/d*r*m,-n*dx/d*r*m)
  // Converging markers use the actual upcoming impact and blast radius.
  const ground=project(u.x,u.y,.15)
  if(f>.15){
   const aim=z.p.blast
   ring(ground,aim,'#ffc974c9',null,1.8)
   for(let j=0;j<4;j++){
    const a=j*TAU/4+s.t*1.5
    const mark=k=>project(u.x+aim*cos(a)*k,u.y+aim*sin(a)*k,.15)
    ray(mark(1.06),mark(.82),'#904677','#fff3b5',2.8)
   }
  }
  for(const [color,m] of [['#bb76f8a8',1.52],['#ffba49',.94],['#fff5cf',.52]]){
   ctx.beginPath();ctx.moveTo(...v);ctx.lineTo(...side(1,m));ctx.lineTo(...side(-1,m));ctx.closePath()
   ctx.fillStyle=color;ctx.fill()
  }
  glow(p,S*.67,'#f79f42');star(p,r,'#ac4609','#fffbd3',6,s.t+i)
 }
 // Radial effects share the actual world-space centre and radius. The
 // fragments have a ballistic lift; no random draws during a paused frame.
 function burst(f,u){
  const r=f.r,at=(a,m,z=.12)=>project(f.x+r*m*cos(a),f.y+r*m*sin(a),z)
  const phase=Math.sqrt(u),lift=4*u*(1-u)
  const face=(p,tint,edge)=>{
   stroke2d([...p,p[0]],edge,1.25)
   ctx.fillStyle=tint;ctx.fill()
  }
  if(f.type==='dance'){
   for(let i=0;i<2;i++){
    const angle=i*Math.PI+u*TAU*1.25
    const edge=n=>Array.from({length:17},(_,j)=>at(angle-j*.14,1-n*sin(j*Math.PI/16)*.23,.7+.36*sin(j*.18)))
    const outer=edge(0),inner=edge(1)
    face([...outer,...inner.reverse()],'#db195bbb','#911140')
    stroke2d(outer,'#fff1e5',2)
    star(outer[0],S*.21,'#90123e','#fffdf1',4,angle)
   }
  }else if(f.type==='quake'){
   for(let i=0;i<9;i++){
    const a=i*TAU/9
    const crack=[at(a,.12),at(a-.13,.34),at(a+.12,.6),at(a-.06,.71),at(a,.57+.43*phase)]
    stroke2d(crack,'#803c23',Math.max(1.8,S*.075))
    stroke2d(crack,'#ffe28a',1)
    const v=.42+phase*.57,z=.13+lift*(i%3*.61+.45)
    const p=at(a,v,z),b=at(a,v)
    ellipse2d(b,S*.14,S*.055,'#421b1226','#421b1226')
    const scale=S*(.07+(i%4)*.021),angle=i+5*u
    const rock=pts(5,w=>offset(p,scale*cos(w+angle),scale*1.1*sin(w+angle)))
    face(rock,'#b46536','#733a20')
    face([rock[0],rock[1],rock[2],rock[4]],'#ffc26a','#f9df9c')
   }
  }else{
   const shatter=f.type==='shatter'
   if(!shatter){
    stroke2d(pts(6,a=>at(a,.97)),'#1977a9',2.5)
    for(let i=0;i<6;i++){
     const a=i*TAU/6
     ray(at(a,.14),at(a,.96),'#44a1d9','#ffffff',4)
     stroke2d([at(a+.23,.82),at(a,.62),at(a-.23,.82)],'#ecffff',2)
    }
   }
   for(let i=0;i<(shatter?18:12);i++){
    const a=shatter?i*2.4:i*TAU/12,m=shatter?(.13+phase*.84)*(.64+i%4*.12):.97
    const z=shatter?.22+lift*(.4+i%4*.53):.14
    const height=shatter?.31+lift*.21:.24+(i%2?.75:1.64)*Math.sin(u*Math.PI)
    const tip=at(a,m+(shatter?.18:.055),z+height)
    const foot=at(a,m,z),mid=at(a,m+.04,z+.35*height)
    for(const side of [-1,1]){
     const e=offset(mid,side*S*Math.min(shatter?.074:.16,r*.14),0)
     face([foot,e,tip],side<0?'#5debffcb':'#f0ffffe6','#3387ba')
    }
   }
  }
 }
 function spell(s,f,h,d){
  const t=s.t,k=f.type,u=f.age/f.life,a=screenPt(f),o=f.start&&screenPt(f.start),p=project(f.x,f.y,.11),r=f.r
  const c=d.color,l=d.light
  ctx.save();ctx.globalAlpha=clamp(1.45-u*1.45)
  if(k==='nova'){
   ctx.globalAlpha=clamp((f.life-f.age)/.48)
   sky(s,f,r,5.65)
   ring(p,r,c,'#7f49f01c',2)
   const z=h.zones.find(z=>z.k==='nova'&&Math.abs(z.at-t+f.age)<dt*.5)
   if(z){
    const next=z.next-t
    for(let i=z.index;i<z.p.count;i++){
     const v=1-(next+(i-z.index)*z.p.gap)/.69
     if(v>0)comet(s,z,i,Math.min(1,v))
    }
   }
  }else if(k==='strike'){
   const b=project(f.x,f.y,.24)
   glow(b,S*r*(1-u*.52),'#ff9f40')
   ring(b,r*(.24+.76*Math.sqrt(u)),'#943880','#ffc3691e',2)
   ring(b,r*(.24+.76*Math.sqrt(u))-.01,'#fff3a3',null,1)
   for(let i=0;i<10;i++){
    const v=i*2.4,x=f.x+r*Math.sqrt(u)*cos(v),y=f.y+r*Math.sqrt(u)*sin(v),z=4*u*(1-u)*(.55+i%4*.36)
    star(project(x,y,z),Math.max(2,S*.12),'#be473e','#fff6af',4,v)
   }
  }else if(k==='verdict'){
   const x=.4,z=6.5*(1-clamp(u*4))
   const base=project(x,5,z),tip=project(x,5,z+6.3)
   glow(base,S*3,'#ffcc4f')
   const blade=[base,offset(tip,-.5*S,.94*S),offset(tip,.5*S,.94*S),base]
   stroke2d(blade,c,4);ctx.fillStyle='#fff6c8';ctx.fill()
   ray(offset(tip,-1.7*S,.94*S),offset(tip,1.7*S,.94*S),c,l,9)
   ray(tip,offset(tip,0,.94*S),c,'#ffc042',8)
   star(tip,.46*S,c,l,6)
   for(const j of [-1,1]){
    const end=project(x+j*9.6*clamp(u*2.2),5,.41)
    ray(project(x,5,.41),end,'#efa9319c','#fffdf6',S*.48)
    for(let i=0;i<11;i++)star(offset(end,-j*i*.87*S,Math.sin(i*18)*.22*S),.12*S,'#a06323',l)
   }
  }else if(k==='ray'){
   ray(o,a,c+'55',l+'88',Math.max(4,S*r*1.5));ray(o,a,c,'#fff',4)
  }else if(k==='repair'||k==='overdrive'||k==='seal'||k==='cull'||k==='dance'){
   ray(o,a,c,l,5)
   if(k==='dance')burst(f,u)
   if(k==='repair')for(let i=0;i<3;i++){
    const mark=offset(a,(i-1)*S*.46,-S*(.35+u*1.8+(i%2)*.4))
    for(const [x,y] of [[0,.18],[.18,0]])ray(offset(mark,-x*S,-y*S),offset(mark,x*S,y*S),'#156951','#7effbc',4.5)
   }
   star(a,S*.5,c,l,k==='repair'?4:6,t)
  }else if(['basic','ice','chain','bashHit','spark','arrow','sealHit','slice'].includes(k)){
   const width=k==='basic'?3:5
   if(k==='chain'){
    const v=pts(10,(_,i)=>[mix(o[0],a[0],i/10),mix(o[1],a[1],i/10)+(i===0||i===10?0:S*.21*sin(41*i+t*70))])
    stroke2d(v,c,5);stroke2d(v,l,2)
   }else ray(o,a,c,l,width)
   star(a,S*.2,c,l,4,t*2)
  }else{
   const r1=r*(.31+.69*Math.sqrt(u))
   ring(p,r1,c,c+'1d',2)
   ring(p,r1*.93,l,null,2)
   if(k==='shatter'||k==='quake'||k==='winter')burst(f,u)
  }
  ctx.restore()
 }
 function marks(s,ghost){
  const h=s.hero,t=s.t,base=screenPt(h),d=def(s),c=d.color,l=d.light
  ctx.save()
  const r=Math.max(.64,8/S)
  ring(base,r,c,c+'24',2.5);ring(base,r*.9,'white',null,1.5)
  if(ghost||HeroDesk.aiming()||dist(h,h.home)>.06){
   const dest=screenPt(ghost||h.home)
   stroke2d([base,dest],c,2.1,[6,4])
   ring(dest,.53,c,l,2.5)
   const v=offset(dest,0,-S*.93)
   ray(dest,v,c,'#fff');stroke2d([v,offset(v,.46*S,.17*S),offset(v,0,.36*S),v],c,2);ctx.fillStyle=c;ctx.fill()
  }
  if(h.wind){
   const f=clamp((t-h.wind.from)/Math.max(dt,h.wind.end-h.wind.from)),q=Heroes.aimPoint(s),k=h.wind.k
   const b=Heroes.profile(s),p=b.skills[k],r=p.radius||.83
   const a=k==='overdrive'?base:project(q.x,q.y,.1)
   if(k==='pierce'){
    const {dx,dy}=h.wind.q
    const pt=(u,v)=>project(h.x+dx*u*b.reach-dy*v*p.width,h.y+dy*u*b.reach+dx*v*p.width,.17)
    const band=[pt(0,-1),pt(1,-1),pt(1,1),pt(0,1),pt(0,-1)]
    stroke2d(band,c,1.5);ctx.fillStyle=c+'26';ctx.fill()
    ray(pt(0,0),pt(f,0),c,l,3)
   }else if(k==='verdict'){
    for(const e of s.enemies)if(e.hp){
     const rune=project(e.x,e.y,Dynamics.center(e)+e.r+.37)
     star(rune,S*(.12+.16*f),c,'#ffea8b',4)
     stroke2d([rune,offset(rune,0,-S*3*f)],'#e5a443ab',2)
    }
   }else{
    ring(a,r,c,c+'1f',1.8);ring(a,r*f,c,null,2.7)
    if(h.wind.q.r){
     const u=screenPt(q),radius=S*(h.wind.q.r+.25)
     for(let j=0;j<4;j++){
      const v=j*TAU/4+f*1.2
      const at=(m,w)=>offset(u,radius*m*cos(w),radius*m*sin(w))
      stroke2d([at(1.2,v-.21),at(.92,v),at(1.2,v+.21)],c,2.3)
     }
    }
   }
   if(k==='nova'){
    sky(s,q,r*(.24+.76*f),5.65,f)
    for(let i=0;i<p.count;i++){
     const left=h.wind.end-t+i*p.gap
     if(left>=.69)break
     comet(s,{...q,p},i,clamp(1-left/.69))
    }
   }
   stroke2d([screenPt(h,1.68),screenPt(q)],c,1.6,[5,5])
  }
  for(const z of h.zones){
   if(z.k==='vortex'){
    for(let i=0;i<4;i++){
     const path=pts(26,a=>{
      const r=(1-.82*a/TAU)*z.p.radius,v=a+i*Math.PI*.5+t*4
      return project(z.x+r*cos(v),z.y+r*sin(v),a*.15)
     })
     stroke2d(path,c+'92',3);stroke2d(path,l,1.25)
    }
   }
   if(z.k==='winter')for(let i=0;i<24;i++){
    const a=i*2.31+t*.5,r=z.p.radius*(.22+.77*(i%6)/5)
    star(project(z.x+cos(a)*r,z.y+sin(a)*r,2.9-((t*1.8+i*.7)%2.9)),S*.115,c,'white',5,a)
   }
  }
  for(const e of s.enemies){
   const a=project(e.x,e.y,Dynamics.center(e))
   if(e.held)ray(screenPt(h,1),a,c,l,3)
   if(e.wounded>t||e.branded>t)star(offset(a,0,-S*.54),S*.18,c,l,4)
   if(e.frostUntil>t||e.netUntil>t){
    const path=pts(6,v=>offset(a,S*(e.r+.19)*sin(v),S*(e.r+.32)*cos(v)))
    stroke2d(path,c,1.8);ctx.fillStyle=c+'44';ctx.fill()
    for(let i=0;i<3;i++)stroke2d([path[i],path[i+3]],l,1.3)
   }
  }
  if(h.boostEnd>t)for(const k of h.boosted){
   const tower=Bridge.on(s,k)
   if(!Heroes.overdriveBonus(s,tower))continue
   const a=screenPt(tower,1.6)
   stroke2d([screenPt(h,1.3),a],c,2,[5,6]);star(a,S*.27,c,l,6,t)
  }
  if(h.shield>0){
   const a=screenPt(h,.9)
   ellipse2d(a,S*1.07,S*1.1,c,'#ffcc4e44',2.5)
   ellipse2d(a,S*1.02,S*1.05,'#fff',null,1.5)
  }
  for(const f of s.fx)if(f.kind==='heroFX')spell(s,f,h,d)
  const above=screenPt(h,h.hp?(h.role==='mage'?3.23:2.69):1.36)
  if(s.phase==='fight')conditionBar(above,h.hp/h.max,c)
  if(h.wind||!h.hp)label2d(offset(above,0,-14),HeroDesk.mode(s),milk,'center',12,c)
  ctx.restore()
 }
 return {floor,model,marks}
})()
