'use strict'
// 天穹星落. The upper dial is ornamental. Acquisition, projected paths, next
// blast radius and impact are all drawn from Heroes' live data in simulation time.
const Firmament=(()=>{
 const PI=Math.PI,g=ctx
 const wing='#fff0bb',shine='#ffffe7',gilt='#ffc36a',night='#231345'
 const circ=(p,r,c,w=1,b=null,sy=1)=>ellipse2d(p,r,r*sy,c,b,w)
 const at=(p,a,r,sy=1)=>[p[0]+cos(a)*r,p[1]+sin(a)*r*sy]
 const rgb=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
 const points=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
 const line=stroke2d
 const pixel=()=>clamp(S*.032,.78,2.4)
 function polygon(shape,c,stroke,w=1){
  g.beginPath();g.moveTo(...shape[0]);for(const p of shape.slice(1))g.lineTo(...p);g.closePath()
  g.fillStyle=c;g.fill()
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 }
 function flare(p,r,c,a=1){
  if(r<=0)return
  const d=g.createRadialGradient(...p,0,...p,r)
  d.addColorStop(0,c);d.addColorStop(.29,c+'9c');d.addColorStop(1,c+'00')
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=a
  g.fillStyle=d;g.fillRect(p[0]-r,p[1]-r,r*2,r*2);g.restore()
 }
 function compass(p,r,c=shine,star=4,a=0,rim=null){
  if(r<=0)return
  const q=points(2*star,(_,i)=>at(p,i*PI/star+a,r*(i%2?.205:star===8&&i%4?.58:1)))
  polygon(q,c,rim,Math.min(1.1,r*.094))
 }
 function prism(p,r,c,accent,sy=1,a=0){
  for(let i=0;i<8;i++){
   const alpha=i*PI/4+a
   const head=at(p,alpha,i%2?r*.64:r,sy)
   const l=at(p,alpha-PI/8,r*.241,sy)
   const u=at(p,alpha+PI/8,r*.241,sy)
   polygon([p,l,head],accent);polygon([p,head,u],c)
  }
 }
 function arc(p,r,h,a,b,c,w=1){
  if(!r||!h)return
  g.beginPath();g.ellipse(...p,r,h,0,a,b)
  g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function dial(p,r,sy,t,c,minor=false){
  const unit=pixel(),n=minor?32:72
  circ(p,r,c,unit,null,sy);circ(p,r*.894,c,unit*.83,null,sy)
  for(let j=0;j<n;j++){
   if(minor&&j%2)continue
   const a=j*TAU/n+t
   if(!minor&&j%6===0){
    const q=at(p,a,r*.954,sy)
    const pts=[at(p,a,r*.866,sy),at(p,a+.047,r*.953,sy),at(p,a,r*1.074,sy),at(p,a-.047,r*.953,sy)]
    polygon(pts,'#461d6a',c,unit*.77)
    compass(q,r*.055,shine,4,a)
   }else line([at(p,a,r*(j%3?.95:.909),sy),at(p,a,r*.985,sy)],c,unit*.75)
  }
 }
 // A pair of inked wings unfolding behind the floating mechanism.
 function feathers(p,r,t,f){
  const u=pixel()
  for(const j of [-1,1]){
   g.save();g.translate(...p);g.scale(j,1)
   const a=.12*(1-f)+.029*sin(t*2.65)
   g.rotate(a)
   const ink=(x,y)=>[r*x,r*y]
   for(let i=5;i>=0;i--){
    const k=i/5,len=1.66-.46*k*k
    const start=ink(.67-.084*k,-.217+.299*k)
    const tip=ink(len,-.493+.186*i+.034*sin(t*4-i*.4))
    const base=ink(.762,.117+.066*i)
    g.beginPath();g.moveTo(...start)
    g.bezierCurveTo(...ink(.88,-.358+.38*k),...ink(1.17,-.307+.55*k),...tip)
    g.bezierCurveTo(...ink(len-.185,-.185+.15*i),...ink(1.07,-.054+.51*k),...base)
    g.closePath()
    const fade=g.createLinearGradient(...start,...tip)
    fade.addColorStop(0,'#211345');fade.addColorStop(.52,i%2?'#7146b7':'#a282dc')
    fade.addColorStop(1,i%2?'#fbe7cf':'#ffffed')
    g.fillStyle=fade;g.fill();g.lineWidth=u*.78;g.strokeStyle='#ffd790ea';g.stroke()
    g.beginPath();g.moveTo(...base)
    g.quadraticCurveTo(...ink(1.05,-.111+.105*i),...tip)
    g.strokeStyle='#fff1c5d9';g.lineWidth=u*.66;g.stroke()
    if(i<4){
     const q=ink(1.08,-.24+.12*i)
     g.beginPath();g.moveTo(...ink(.85,.016+.06*i))
     g.quadraticCurveTo(...q,...ink(1.268,-.221+.103*i))
     g.quadraticCurveTo(...ink(1.158,-.029+.139*i),...ink(.85,.171+.045*i))
     g.fillStyle='#7350b775';g.fill();g.stroke()
    }
   }
   g.restore()
  }
 }
 function vault(s,q,r,f=1){
  const t=s.t,base=project(q.x,q.y,.08),scale=S*r
  const m=project(q.x,q.y,5.73),u=pixel()
  const sy=.505,R=Math.min(scale,S*4.28)*(.43+.57*(1-(1-f)**3))
  const near=R<83
  g.save();g.globalAlpha*=clamp(.15+f*1.36)
  // Fine shafts establish the distance to the floor without hiding actors below.
  for(let j=0;j<10;j++){
   const a=TAU*j/10+t*.343
   const start=at(m,a,R*.88,sy),end=at(base,a,scale*.95,C)
   const beam=g.createLinearGradient(...start,...end)
   beam.addColorStop(0,j%2?'#ffd9977a':'#b3acff80')
   beam.addColorStop(1,'#c383ff00')
   line([start,end],beam,u*.74)
   if(j%2===0)polygon([at(m,a-.09,R*.88,sy),at(m,a+.09,R*.88,sy),end],beam)
   const k=(t*.63+j*.416)%1
   compass(rgb(start,end,k),u*(1+sin(k*PI)*2.3),wing)
  }
  flare(m,R*1.48,'#7137ed',.51)
  feathers(m,R,t,f)
  const d=g.createRadialGradient(...m,0,...m,R)
  d.addColorStop(0,'#6d41c9');d.addColorStop(.52,'#251565f7');d.addColorStop(.87,'#331967fa');d.addColorStop(1,'#100e42')
  circ(m,R*1.024,night,3*u,d,sy)
  circ(m,R*1.029,gilt,.94*u,null,sy)
  circ(offset(m,0,3*u),R*1.012,'#fde5a573',1.18*u,null,sy)
  dial(m,R,sy,-t*.222,wing,near)
  circ(m,R*.873,'#ffbf71b9',.73*u,null,sy)
  // The rose window: eight overlapping lancets filled with stained glass.
  for(let j=0;j<8;j++){
   const a=TAU*j/8+t*.32
   const pos=(delta,size)=>at(m,a+delta,R*size,sy)
   const l=pos(-.426,.453),h=pos(.426,.453),tip=pos(0,.845)
   g.beginPath();g.moveTo(...l)
   g.quadraticCurveTo(...pos(-.357,.69),...tip)
   g.quadraticCurveTo(...pos(.357,.69),...h)
   g.lineTo(...pos(0,.266));g.closePath()
   g.fillStyle=j%2?'#aa54ff4d':'#468cfe44';g.fill()
   g.strokeStyle=j%2?'#fff0a6df':'#d8ccffdc';g.lineWidth=.87*u;g.stroke()
   if(!near)line([pos(-.39,.473),pos(0,.766),pos(.39,.473)],'#ceabffbb',.69*u)
   const stone=pos(0,.669)
   compass(stone,R*.066,j%2?wing:'#b6faff',4,a)
   if(!near)for(let k=0;k<3;k++)circ(pos((k-1)*.107,.61-Math.abs(k-1)*.02),.83*u,wing,.48*u,wing)
  }
  for(let j=0;j<4;j++){
   const a=t*.58+j*PI*.5
   arc(m,.52*R,.52*R*sy,a,a+1.37,wing,1.31*u)
   const v=at(m,a,R*.52,sy)
   circ(v,R*.047,wing,1.01*u,'#3f1b69')
   compass(v,.04*R,shine,4)
  }
  circ(m,R*.412,'#bca1ff',u,'#170f3dbb',sy)
  circ(m,R*.372,gilt,u,null,sy)
  // Inclined rings around the source.
  g.save();g.translate(...m)
  for(const i of [-1,1]){
   g.save();g.rotate(i*.268+.091*sin(t))
   circ([0,0],R*1.162,i<0?'#ffd574b5':'#c3b5ffb2',u*.72,null,.32)
   const spark=at([0,0],i*t*.671+4.42,R*1.162,.32)
   flare(spark,R*.11,'#ffcc88',.69)
   compass(spark,R*.065,shine)
   g.restore()
  }
  g.restore()
  flare(m,R*.59,'#cb7bff',.66)
  prism(m,R*(.383+.029*sin(t*9)),shine,'#ffb339',.91,.08*sin(t*2))
  flare(m,R*.261,'#ffdf77',.86)
  compass(m,R*.151,shine,8)
  // Suspended north needle and star linked to the dial.
  const north=offset(m,0,-R*sy)
  line([north,offset(north,0,-R*.239)],wing,u*.89)
  compass(north,R*.115,wing,8,0,night)
  const tip=offset(north,0,-R*.198)
  flare(tip,R*.174,'#ebb7ff',.68)
  compass(tip,R*.076,shine)
  for(let j=0;j<(near?19:42);j++){
   const a=2.4*j+.17*t,z=(j*.387+t*.27)%1
   const q=at(m,a,R*(1.07+z*.44),.526)
   compass(q,R*(.006+.015*sin(PI*z)),j%2?'#ffe9a8':'#cdb1ff')
  }
  g.restore()
 }
 // Preview one blast at a time. The gilded ring is always the next impact,
 // even if the caster overlaps two storms or this volley skips a render frame.
 function shower(s,z,next,index){
  const t=s.t,p=z.p,u=pixel()
  const ground=project(z.x,z.y,.08)
  circ(ground,S*p.radius,'#dbabffaf',1.12*u,null,C)
  if(index>=p.count)return
  const target=Heroes.meteor(z,index)
  const q=project(target.x,target.y,.098),size=p.blast*S
  const incoming=clamp(1-(next-s.t)/.69)
  if(incoming>0){
   circ(q,size,'#481b3cde',2.14*u,null,C)
   circ(q,size,'#ffdf74',1.27*u,null,C)
   for(let j=0;j<4;j++){
    const a=PI*j/2+t*.92
    const pt=(r,v)=>at(q,v,size*r,C)
    arc(q,size*.965,size*.965*C,a-.171,a+.171,shine,1.38*u)
    polygon([pt(1.1,a-.053),pt(.88,a),pt(1.1,a+.053)],gilt,night,u*.59)
   }
  }
  // Back-to-front meteors, pending even in the last moments of windup.
  for(let i=p.count-1;i>=index;i--){
   const v=1-(next-t+(i-index)*p.gap)/.69
   if(v>0)meteor(s,z,i,clamp(v))
  }
 }
 function meteor(s,z,index,f){
  const end=Heroes.meteor(z,index),t=s.t,u=pixel(),d=index%2?1:-1
  const path=v=>{
   const arc=sin(v*PI)
   const x=mix(z.x,end.x,v)+d*arc*(.24+(index%3)*.205)
   return project(x,mix(z.y,end.y,v)+.12*arc,5.73-5.56*v*v)
  }
  const head=path(f),R=S*(.051+.331*f),a=path(Math.max(0,f-.097))
  const angle=Math.atan2(a[1]-head[1],a[0]-head[0])+PI/2
  const tail=(v,k=0)=>{
   const phase=clamp(f-.61*v)
   const width=Math.pow(1-v,.86)*R*k*(.93+.091*sin(v*21+t*28))
   return at(path(phase),angle,width)
  }
  const wedge=(w,c,k=0)=>{
   const side=j=>points(10,v=>tail(v,j*w+k))
   polygon([...side(-1),...side(1).reverse()],c)
  }
  const gradient=g.createLinearGradient(...head,...tail(1))
  gradient.addColorStop(0,'#ff964eaf');gradient.addColorStop(.34,'#e9609fcc');gradient.addColorStop(1,'#a670fc42')
  wedge(1.44,gradient);wedge(.798,'#ffac55ee');wedge(.391,'#fff0a1');wedge(.156,shine)
  for(let i=0;i<8;i++){
   const k=(t*1.91+i*.387)%1
   const p=tail(k,(i%2?1:-1)*(1.29+i*.161))
   line([p,tail(k+.075*(1-k),(i%2?1:-1)*(1.31+i*.16))],i%2?gilt:wing,u*.733)
   if(i%2)compass(p,R*(1-k)*.37,shine)
  }
  flare(head,R*3.17,'#ff8b37',.66)
  compass(head,R*1.42,shine,4,angle*.14,'#ec8a3b')
  prism(head,R*1.16,'#fff9d2','#f7ad35',.96,t*.73)
  flare(head,R*.85,'#ffd763',.77)
 }
 // The wave lights the stone BEFORE the depth-tested units. Only the sparks
 // thrown into the air are composited above the victims.
 function landing(c,f){
  const k=clamp(f.age/f.life),r=f.r,a=Math.sqrt(k),d=r*(.13+.87*a)
  c.save()
  c.translate(f.x,f.y)
  c.globalAlpha=clamp(1.56*(1-k))
  const glow=c.createRadialGradient(0,0,0,0,0,d*1.17)
  glow.addColorStop(0,'#ffffd4');glow.addColorStop(.28,'#ffb341d4')
  glow.addColorStop(.62,'#ff673780');glow.addColorStop(.85,'#ffe4a6a6');glow.addColorStop(1,'#ff782600')
  c.fillStyle=glow;c.fillRect(-1.2*d,-1.2*d,2.4*d,2.4*d)
  c.lineWidth=.074;c.strokeStyle='#ff8737'
  c.beginPath();c.arc(0,0,d,0,TAU);c.stroke()
  c.lineWidth=.038;c.strokeStyle=shine;c.stroke()
  // A short irregular split in the paving, followed by molten seams.
  c.save()
  Orrery.clipDeck(c,stage.field,f.x,f.y)
  c.rotate(f.x*2.41+f.y)
  for(let j=0;j<9;j++){
   c.rotate(TAU/9)
   const reach=d*(.92+.224*sin(j*4.7)),width=(j%3+1)*.026
   c.beginPath();c.moveTo(.06,0);c.lineTo(.31*reach,-width)
   c.lineTo(.54*reach,.072);c.lineTo(.74*reach,-.071);c.lineTo(reach,0)
   c.strokeStyle='#732941ca';c.lineWidth=.074;c.stroke()
   c.strokeStyle=j%2?shine:wing;c.lineWidth=.028;c.stroke()
  }
  c.restore()
  c.globalAlpha*=clamp(1.48-3*k)
  c.rotate(.36)
  for(let j=0;j<8;j++){
   c.rotate(PI/4)
   c.beginPath();c.moveTo(.01,-r*.046);c.lineTo(r*(j%2?.38:.64)*(1-.53*a),0)
   c.lineTo(.01,r*.046);c.closePath()
   c.fillStyle=shine;c.fill()
  }
  c.restore()
 }
 function impact(s,f,phase){
  const u=pixel(),p=project(f.x,f.y,.17),a=Math.sqrt(phase)
  const center=(angle,radius,height=0)=>project(f.x+f.r*radius*cos(angle),f.y+f.r*radius*sin(angle),height+.149)
  const r=Math.min(f.r,2.5)*S
  g.save()
  g.globalAlpha*=clamp((1-phase)*1.4)
  // Keep a narrow vertical remnant of the falling ray for the contact frame.
  const energy=clamp(1-phase*4.7)
  if(energy>0){
   const sun=offset(p,0,-r*.09)
   const w=.082*r*energy
   const tip=offset(sun,0,-r*energy*1.17)
   const cut=g.createLinearGradient(...tip,...sun)
   cut.addColorStop(0,'#ffd36700');cut.addColorStop(1,'#fffbde')
   polygon([tip,offset(sun,-w,0),offset(sun,0,w),offset(sun,w,0)],cut)
   flare(sun,r*.51,'#ff922d',energy*.5)
   prism(sun,r*energy*.205,shine,'#ffc654',1.33,.06)
  }
  for(let j=0;j<14;j++){
   const v=j*2.4+f.x*.24,high=.31+(j%5)*.42
   const q=center(v,(.74+.083*(j%5))*a,high*4*phase*(1-phase))
   const prev=center(v,(.74+.083*(j%5))*a*.88,high*4*phase*(1-phase)*.79)
   line([prev,q],j%2?gilt:'#ffa46f',.96*u)
   compass(q,clamp(S*(j%3===0?.103:.054),1,9),j%2?wing:shine,4,v)
  }
  g.restore()
 }
 function floor(s,c){
  const h=s.hero,color=Orrery.style(h.role).color,t=s.t,r=Heroes.profile(s).reach
  const effects=sceneRenderer?.effects||{}
  c.save()
  const loop=(x,y,r,stroke,w,fill)=>{
   c.beginPath();c.arc(x,y,r,0,TAU)
   if(fill){c.fillStyle=fill;c.fill()}
   c.lineWidth=w;c.strokeStyle=stroke;c.stroke()
  }
  if(LabUI.heroTab()||LabInspect.current()===h||HeroDesk.aiming()){
   c.setLineDash([.107,.14]);c.lineWidth=.037
   const dim=s.phase==='fight'&&!HeroDesk.aiming()
   const reachColor=effects.reach||(h.role==='smith'?'#81e2e9':color)
   loop(h.x,h.y,r,reachColor+(dim?'8a':'cc'),Math.max(.031,1.06/S),reachColor+(dim?'04':'0b'))
   if(h.role==='oath'&&!h.unsealed){
    const x=Heroes.profile(s).skills.verdict.line
    c.strokeStyle=wing;c.lineWidth=.078;c.beginPath();c.moveTo(x,3.35);c.lineTo(x,6.65);c.stroke()
   }
   c.setLineDash([])
  }
  const home=Math.max(.688,8/S)
  loop(h.x,h.y,home,effects.outline||'#130f26',effects.width??.105,effects.fill||color+'38')
  loop(h.x,h.y,home,effects.rim||color,effects.rimWidth??.068)
  loop(h.x,h.y,home*.859,shine,.038)
  for(const z of h.zones){
   if(z.k==='swarm')continue
   if(z.k==='vortex'&&h.zones.some(o=>o.k==='nova'))continue
   const r=z.p.radius,vortex=z.k==='vortex',winter=z.k==='winter'
   c.save();c.translate(z.x,z.y)
   const tint=c.createRadialGradient(0,0,0,0,0,r)
   tint.addColorStop(0,effects[z.k]||(vortex?'#140727dd':winter?'#77dbffc5':'#452a97bb'))
   tint.addColorStop(.6,color+'26');tint.addColorStop(1,color+'67')
   loop(0,0,r,color,.039,tint)
   c.rotate((t-z.at)*(vortex?3:.41))
   const n=winter?6:8
   for(let i=0;i<n;i++){
    c.beginPath()
    if(vortex){c.moveTo(.14*r,0);c.quadraticCurveTo(.62*r,0,.55*r,.76*r)}
    else{
     c.moveTo(.18*r,0);c.lineTo(.98*r,0)
     for(const j of [-1,1]){c.moveTo(.81*r,0);c.lineTo(.64*r,.12*r*j)}
    }
    c.rotate(TAU/n);c.strokeStyle=i%2?color:'#ffe9b5b5';c.lineWidth=.052;c.stroke()
   }
   c.restore()
  }
  for(const f of s.fx)if(f.kind==='heroFX'&&f.type==='strike')landing(c,f)
  c.restore()
 }
 function marks(s,p,r,c){
  g.save()
  const u=pixel(),R=S*Math.max(.688,8/S)
  arc(p,R,R*C,0,PI,c,2.06*u)
  arc(p,R*.88,R*C*.88,0,PI,shine,u)
  for(let j of [-1,1])compass(offset(p,j*R,0),3.89*u,wing,4,0,night)
  const tip=offset(p,0,R*C)
  compass(tip,4.12*u,wing,4,0,night)
  g.restore()
 }
 return {vault,shower,impact,floor,marks,flare,arc,compass,prism,at,circ,line,points,polygon,rgb,pixel}
})()
