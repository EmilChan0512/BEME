'use strict'
// Spellbook. Geometry is evaluated every frame, including single steps and
// seeking. No timers, DOM-dependent coordinates or random changes when paused.
const HeroArt=(()=>{
 const {flare,arc,compass,prism,at,circ,line,points,polygon,rgb,pixel}=Firmament
 const g=ctx,PI=Math.PI,ice='#a5f5ff',white='#fffde7',gold='#ffce73',deep='#16153b'
 const range=(p,r,c,w,b)=>circ(p,S*r,c,w,b,C)
 const aim=q=>project(q.x,q.y,.111)
 const source=h=>sceneRenderer?.hand?.()||Guardians.source()||screenPt(h,1.38)
 function beam(path,c,w=3){
  const d=pixel()
  line(path,c+'3e',w*d*2.03);line(path,c,w*d*.88);line(path,white,Math.max(.68,w*d*.33))
 }
 function label(p,text,c){
  const fs=W<630?10:12
  g.save()
  g.font='600 '+fs+'px "Segoe UI","Microsoft YaHei",sans-serif'
  const [x,y]=p,w=g.measureText(text).width*.5+8,h=fs*.78
  polygon([[x-w-3,y],[x-w,y-h],[x+w,y-h],[x+w+3,y],[x+w,y+h],[x-w,y+h]],'#0d1a31f5',c,.89)
  label2d(p,text,white,'center',12,'#101c34')
  g.restore()
 }
 function route(h,ghost,c){
  const dest=screenPt(ghost||h.home),base=screenPt(h)
  const dim=Math.max(11,S*.52)
  const v=offset(dest,0,-dim*1.82)
  line([base,dest],'#101834a8',3.4,[4,4])
  line([base,dest],white,1.2,[4,4])
  circ(dest,dim,c,1.7,'#111d3d4f',C)
  circ(dest,dim*.71,white,1,null,C)
  line([dest,v],deep,3.7);line([dest,v],gold,1.8)
  polygon([v,offset(v,.89*dim,dim*.25),offset(v,.62*dim,dim*.48),offset(v,.85*dim,dim*.75),offset(v,0,dim*.65)],deep,c,1.32)
  compass(offset(v,.32*dim,.37*dim),dim*.26,gold)
  compass(v,dim*.224,white)
 }
 function wind(s,h,c){
  const t=s.t,q=Heroes.aimPoint(s),k=h.wind.k,origin=source(h)
  const f=clamp((t-h.wind.from)/Math.max(dt,h.wind.end-h.wind.from))
  const b=Heroes.profile(s),p=b.skills[k],r=p.radius||.83
  const a=k==='overdrive'?screenPt(h):aim(q),u=pixel()
  if(k==='pierce'){
   const {dx,dy}=h.wind.q
   const pt=(d,e)=>project(h.x+dx*d*b.reach-dy*e*p.width,h.y+dy*d*b.reach+dx*e*p.width,.17)
   polygon([pt(0,-1),pt(1,-1),pt(1,1),pt(0,1)],c+'28',c,u)
   beam([origin,pt(f,0)],c,1.7)
  }else if(k==='verdict'){
   const descent=clamp(1-(h.wind.end-t)/.212)
   if(descent>0)judgement(s,0,descent)
   for(const e of s.enemies)if(e.hp){
    const rune=project(e.x,e.y,Dynamics.center(e)+e.r+.37)
    compass(rune,S*(.13+.19*f),gold,4,0,'#92430a')
    line([rune,offset(rune,0,-S*3*f)],'#ffce7c95',u)
   }
  }else{
   range(a,r,c+'d9',u,c+'14')
   arc(a,r*S*.96,r*S*C*.96,-PI/2,-PI/2+f*TAU,white,1.45*u)
   if(h.wind.q.r){
    const center=screenPt(q),radius=S*(h.wind.q.r+.31)
    for(let j=0;j<4;j++){
     const v=j*PI/2+f*1.2
     const mark=[at(center,v-.2,radius*1.17),at(center,v,radius*.91),at(center,v+.2,radius*1.17)]
     line(mark,deep,u*2.21);line(mark,c,u*1.17)
    }
   }
  }
  if(k==='nova'){
   if(!sceneRenderer?.nova)Firmament.vault(s,q,r,f)
   // The first zone tick lands one simulation step after release.
   Firmament.shower(s,{...q,p},h.wind.end+dt,0)
  }
  const aimPt=screenPt(q)
  if(Math.hypot(aimPt[0]-origin[0],aimPt[1]-origin[1])>S*1.3){
   line([origin,aimPt],c+'bb',u,[3,6])
   compass(rgb(origin,aimPt,f),S*.105,white)
  }
  flare(origin,S*(.28+.512*f),c,.71)
  compass(origin,S*(.116+.27*f),white,8,t*.53)
 }
 function vortex(z,t){
  const r=z.p.radius,age=t-z.at,u=pixel()
  g.save();g.globalAlpha*=clamp(Math.min((z.p.time-age)*4,.94))
  const center=aim(z)
  flare(center,r*S*.469,'#b24df9',.52)
  for(let i=0;i<3;i++){
   const pos=(v,w)=>{
    const a=6.38*v+i*TAU/3+t*3.41,rho=(.993-.846*v+w*.075*sin(PI*v))*r
    return project(z.x+cos(a)*rho,z.y+sin(a)*rho,.076+v*.914)
   }
   const edge=points(33,v=>pos(v,0))
   polygon(edge.concat(points(33,v=>pos(1-v,1))),'#b570ef63')
   line(edge,'#754ee67a',2.58*u);line(edge,'#edd8ff',u*.91)
   const q=pos((t*1.42+i*.361)%1,0)
   compass(q,S*.122,white)
  }
  for(let i=0;i<11;i++){
   const phase=(age*1.39+i*.827)%1,a=i*2.4+phase*3.77,d=r*(.99-.69*phase)
   const p=project(z.x+d*cos(a),z.y+d*sin(a),phase*.74)
   compass(p,S*.073,white)
  }
  g.restore()
 }
 function beamHit(s,h,f,tone){
  const v=clamp(f.age/f.life),k=f.type,p=Impacts.endpoint(s,f.victim,f)
  let from=Impacts.endpoint(s,f.fromUnit,f.start)
  // Chained beams start at the victim of the last hit. Only move the
  // caster end of the first segment to the hand or weapon attachment.
  if(!f.fromUnit&&k!=='spark'&&dist(f.start,h)<.048)from=source(h)
  const u=pixel(),toward=Math.atan2(p[1]-from[1],p[0]-from[0]),d=Math.hypot(p[0]-from[0],p[1]-from[1])
  if(k==='chain'||k==='spark'){
   const n=Math.round(clamp(d/(S*.38),4,19))
   const bolt=points(n,(a,i)=>at(rgb(from,p,a),toward+PI/2,S*.157*sin(PI*a)*sin(19.16*i+f.age*51)))
   beam(bolt,tone,k==='chain'?2.68:1.89)
   if(k==='chain')for(let i=0;i<3;i++){
    const q=bolt[Math.floor((n-1)*((i/3+v)%1))]
    prism(q,S*.103,'#d593ff',white,1,v*TAU)
   }
  }else if(k==='ray'){
   const w=S*f.r
   const plane=(phase,offset)=>at(rgb(from,p,phase),toward+PI*.5,w*offset)
   const fog=g.createLinearGradient(...from,...p)
   fog.addColorStop(0,'#6afec9a6');fog.addColorStop(.43,'#43f2bd57');fog.addColorStop(1,'#87fff32d')
   polygon([from,plane(.12,-.46),plane(1,-.58),plane(1,.58),plane(.12,.46)],fog)
   beam([from,p],tone,4.9)
   for(let i=0;i<5;i++){
    const v1=(i/5+f.age*1.454)%1
    for(const j of [-1,1])line([plane(v1-.063,.45*j),plane(v1,0),plane(v1-.033,.27*j)],white,u)
    flare(plane(v1,0),S*.4,tone,.32)
   }
   for(let j=0;j<3;j++){
    g.save();g.translate(...plane(.14+j*.314,0));g.rotate(toward)
    circ([0,0],w*.217,white,u,null,3.38)
    g.restore()
   }
  }else if(k==='slice'){
   const a=toward+.68
   const tip=at(p,a,S*(.36+v*.52))
   polygon([at(p,a+PI,S*.79),at(p,a+PI/2,S*.126),tip,at(p,a-PI/2,S*.074)],white,tone,u)
  }else{
   const start=rgb(from,p,clamp(v*1.6-.71))
   beam([start,p],tone,k==='ice'?3.8:2.1)
   if(k==='arrow'||k==='ice')polygon([p,at(p,toward+PI+.23,.45*S),at(p,toward+PI-.23,.45*S)],white,tone,u)
  }
  flare(p,S*(.57-.22*v),tone,.47)
  compass(p,S*(.215-.09*v),white,4,toward+.28,deep)
 }
 function judgement(s,v,descent=1){
  const t=s.t,p=project(.4,5,.32),blade=project(.4,5,.32+6.14*(1-descent*descent))
  g.save()
  g.globalAlpha*=clamp(descent*2.4)
  const u=pixel(),P=(x,y)=>offset(blade,S*x,-S*y)
  const color='#fcd277'
  // A forged three-facet blade descends from the same seal as the paladin's mask.
  const lineEnd=9.6*clamp(.16+v*3.4)
  if(descent===1)for(const j of [-1,1]){
   const pt=x=>project(.4+x*j,5,.4)
   const end=pt(lineEnd),edge=[pt(0),end]
   const light=g.createLinearGradient(...p,...end)
   light.addColorStop(0,'#ffcf7c87');light.addColorStop(1,'#ffec8152')
   line(edge,light,S*.4)
   beam(edge,color,3.3)
   const tip=pt(lineEnd+.367)
   flare(tip,S*.61,'#ffda52',.42)
   compass(tip,S*.36,white,4)
   for(let i=0;i<11;i++){
    const drop=(t*2.3+i*.33)%1
    const x=.4+j*(lineEnd-.325)*i/10
    const rune=project(x,5+sin(i*4)*.56,.07+drop*(i%3*.618+.51))
    compass(rune,.144*S*(1-drop),white)
   }
  }
  const halo=P(0,4.53)
  flare(halo,S*2.39,'#ffa64c',.39)
  circ(halo,S*1.537,'#ffdf99d9',u,'#ffbd4733')
  circ(halo,S*1.384,'#fff7c9d9',u*.66)
  for(let i=0;i<16;i++){
   const a=i*PI/8+t*.38
   line([at(halo,a,1.43*S),at(halo,a,(i%4?1.52:1.71)*S)],white,u)
   if(!(i%4))compass(at(halo,a,1.71*S),.146*S,gold,4)
  }
  for(const d of [-1,1]){
   for(let i=0;i<4;i++){
    const tip=P(d*(2.47-.188*i),5.44-.465*i)
    const fan=[P(.15*d,4.68),P(d*(1.42-.28*i),4.49-.24*i),tip,P(1.31*d,4.73-.24*i)]
    polygon(fan,i%2?'#ffbf5ab3':'#fff2accf',gold,u*.724)
   }
   polygon([P(0,0),P(.377*d,3.67),P(.236*d,4.32),P(0,4.81)],d>0?'#f3c068':'#fffeec','#fff0bd',1.03*u)
   polygon([P(0,.42),P(.165*d,3.22),P(0,4.31)],d>0?'#d98f45':'#efb24a')
   polygon([P(0,4.09),P(d*.86,4.53),P(d*1.549,4.72),P(d*1.275,4.351),P(.46*d,4.005),P(0,3.41)],d>0?'#fece73':'#fff4bc','#f6bd5c',u*.94)
  }
  line([P(0,.83),P(0,5.83)],white,u)
  polygon([P(-.072,4.32),P(.066,4.32),P(.128,5.51),P(-.13,5.51)],deep,gold,u)
  prism(P(0,5.76),S*.43,gold,white)
  circ(P(0,4.16),.366*S,'#ffd25f',u*1.81,'#38244d')
  prism(P(0,4.16),S*.464,gold,white)
  flare(P(0,4.16),S*.569,'#ffc355',.77)
  if(descent===1){
   const k=clamp(v*2.59)
   flare(p,S*(1.12-.4*k),'#ffb348',.62)
   range(p,1+3*k,'#ffdc6d',u)
   compass(p,S*.425,white,8)
  }
  g.restore()
 }
 function fracture(f,v){
  const u=pixel(),r=f.r,p=aim(f),k=Math.sqrt(v),winter=f.type==='winter'
  const ground=(a,m,z=.1)=>project(f.x+cos(a)*m*r,f.y+sin(a)*m*r,z)
  if(f.type==='quake'){
   for(let i=0;i<9;i++){
    const a=i*TAU/9
    const q=[ground(a,.12),ground(a-.14,.34),ground(a+.17,.53),ground(a-.04,.676),ground(a,.63+.37*k)]
    line(q,'#3f1930',3.2*u);line(q,'#ffdf8a',u)
    const v0=.4+k*.62
    const rock=ground(a,v0,.143+4*v*(1-v)*(.44+i%3*.463))
    const points5=points(5,m=>at(rock,TAU*m+v*4,S*(.079+i%4*.019)))
    polygon(points5,'#ad573e','#6e2b28',u)
    polygon(points5.slice(1,4),'#ffdd90')
   }
   range(p,r*(.69+.31*k),gold,u*1.37,'#ffb6521a')
   return
  }
  range(p,r*(winter?1:k),ice,u*1.33,'#60ccf819')
  const n=winter?12:18
  for(let i=0;i<n;i++){
   const a=winter?i*TAU/n:i*2.4
   const m=winter?.975:(.139+k*.81)*(.573+.136*(i%4)),z=winter?.16:.18+4*v*(1-v)*(.26+i%4*.416)
   const h=winter?.26+sin(PI*v)*(i%2?.85:1.87):.517
   const point=ground(a,m+(winter?.088:.198),z+h),bottom=ground(a,m,z)
   const sz=Math.min(winter?.192:.083,r*.154)*S
   const mid=rgb(point,bottom,.687),side=offset(mid,-sz,0),right=offset(mid,sz,0)
   polygon([point,side,bottom,right],'#8fdaffb8','#dafdf9',u*.915)
   polygon([point,side,bottom],'#267dd3b8');line([bottom,point],white,u*.743)
   compass(point,u*3.27,white)
  }
 }
 function freeze(s,e,p,stun,c){
  const u=pixel(),r=S*(e.r+.17)
  if(stun){
   const a=.53+s.t*.7
   const shape=points(6,v=>at(p,v*TAU+a,r))
   line(shape,c+'cd',u*1.052)
   line([shape[0],shape[2],shape[4],shape[0]],c,u)
   for(let i=0;i<3;i++)compass(shape[i*2],S*.12,white,4)
   return
  }
  const wedge=[offset(p,0,-r*1.28),offset(p,r*.81,-r*.346),offset(p,r*.89,r*.621),offset(p,.23*r,r*1.03),offset(p,-.86*r,.69*r),offset(p,-r*.91,-.394*r)]
  polygon(wedge,'#9de4ff42',ice,u*.95)
  polygon([wedge[0],wedge[1],wedge[2],rgb(wedge[0],wedge[3],.85)],'#82efff61')
  line([wedge[3],wedge[4],wedge[5],wedge[0]],'#d5ffff',u*.865)
  compass(wedge[1],u*3,white)
 }
 function bladeDance(f,v){
  const r=f.r*S,p=screenPt(f,.08),u=pixel()
  for(let j=0;j<2;j++){
   const angle=PI*j+v*TAU*1.22
   const edge=k=>points(23,m=>at(p,angle-2.54*m,r*(1-.232*k*sin(PI*m)),.61))
   const blade=edge(0)
   polygon([...blade,...edge(1).reverse()],'#d61555d4','#ffa0b4',u*.95)
   line(blade,white,u*1.31)
   arc(p,r*1.1,r*.684,angle-2.13,angle-.19,'#eb477dbb',u)
   compass(blade[0],S*.233,white,4,angle)
   flare(blade[0],S*.515,'#ff337e',.67)
  }
 }
 const projectiles=new Set(['basic','ice','chain','bashHit','spark','arrow','sealHit','slice','ray'])
 function spell(s,f,h,tone){
  if(f.type==='bleed')return
  const k=f.type,v=clamp(f.age/f.life),u=pixel(),p=screenPt(f),a=aim(f),t=s.t
  g.save();g.globalAlpha=clamp(1.43*(1-v))
  if(k==='nova'){
   g.globalAlpha=clamp((f.life-f.age)/.43)
   if(!sceneRenderer?.nova)Firmament.vault(s,f,f.r)
   const z=h.zones.find(z=>z.k==='nova'&&Math.abs(z.at-t+f.age)<dt*.5)
   if(z)Firmament.shower(s,z,z.next,z.index)
  }else if(k==='strike')Firmament.impact(s,f,v)
  else if(k==='verdict')judgement(s,v)
  else if(projectiles.has(k))beamHit(s,h,f,tone)
  else if(k==='dance')bladeDance(f,v)
  else if(k==='winter'||k==='shatter'||k==='quake')fracture(f,v)
  else if(k==='repair'||k==='overdrive'||k==='seal'||k==='cull'){
   const tip=k==='repair'||k==='overdrive'?project(f.x,f.y,1.25):p
   const start=k==='cull'?screenPt(f.start):source(h)
   const col=k==='repair'?'#65ffce':tone
   beam([start,tip],col,1.7)
   for(let j=0;j<3;j++){
    const q=offset(tip,(j-1)*S*.421,-S*(.22+v*1.2+(j%2)*.32))
    if(k==='repair')for(const [x,y] of [[0,.129],[.129,0]])beam([offset(q,-x*S,-y*S),offset(q,x*S,y*S)],col)
    else compass(q,.142*S,white)
   }
   prism(tip,S*.33,col,white,1,v*PI)
  }else if(k!=='pierce'){
   const r=f.r*(.32+.68*Math.sqrt(v))
   range(a,r,tone,1.31*u,tone+'17')
   if(k==='swarm'||k==='vow'||k==='brace'||k==='unseal'||k==='revive'){
    for(let j=0;j<8;j++){
     const angle=j*PI/4+v*.965
     const mark=at(a,angle,r*S,C)
     compass(mark,S*.162,tone,4)
     line([mark,offset(mark,0,-S*.621*sin(PI*v))],tone,u)
    }
   }
  }
  g.restore()
 }
 function marks(s,ghost){
  const h=s.hero,t=s.t,c=Orrery.style(h.role).color,u=pixel(),base=screenPt(h)
  g.save()
  const origin=source(h)
  if(h.role==='mage'&&h.hp>0){
   flare(origin,.33*S,ice,.53)
   compass(origin,S*.135,white,4,t*.341)
  }
  if(h.wind)wind(s,h,c)
  for(const z of h.zones){
   if(z.k==='vortex')vortex(z,t)
   if(z.k==='winter'){
    for(let i=0;i<26;i++){
     const a=i*2.31+t*.5,r=z.p.radius*(.198+.126*(i%7)),m=(t*.689+i*.236)%1
     const p=project(z.x+cos(a)*r,z.y+sin(a)*r,3.1-3.1*m)
     compass(p,S*(i%2?.128:.076),white,6,a,ice)
    }
   }
  }
  for(const e of s.enemies){
   const a=Impacts.screen(s,e,Dynamics.center(e)-e.z)
   if(e.held)beam([origin,a],gold,2)
   if(e.wounded>t||e.branded>t)compass(offset(a,0,-S*(e.r+.176)),S*.158,c,4,0,deep)
   if(e.frostUntil>t||e.netUntil>t)freeze(s,e,a,e.netUntil>t,c)
  }
  if(h.boostEnd>t)for(const k of h.boosted){
   const tower=Bridge.on(s,k)
   if(!Heroes.overdriveBonus(s,tower))continue
   const a=screenPt(tower,1.6)
   line([origin,a],c,1.36*u,[4,6]);prism(a,S*.261,c,white)
  }
  if(h.shield>0){
   const a=screenPt(h,1.33)
   circ(a,S*1.15,c,1.39*u,'#ffcc4e21',1.03)
   for(let j=0;j<8;j++){
    const b=t*.44+j*PI/4
    arc(a,S*1.1,S*1.131,b,b+.61,white,u)
    compass(at(a,b,1.151*S,1.029),S*.087,white)
   }
  }
  for(const f of s.fx)if(f.kind==='heroFX')spell(s,f,h,c)
  Firmament.marks(s,base,0,sceneRenderer?.effects?.target||c)
  if(ghost||HeroDesk.aiming()||dist(h,h.home)>.06)route(h,ghost,c)
  const above=screenPt(h,h.hp?({mage:3.46,oath:3.42,frost:3.31}[h.role]||3.18):1.41)
  if(s.phase==='fight')conditionBar(above,h.hp/h.max,h.hp/h.max<.31?'#ff866b':'#76efd2')
  if(h.wind||!h.hp)label(offset(above,0,-14),HeroDesk.mode(s),c)
  g.restore()
 }
 return {floor:Firmament.floor,model:Guardians.model,marks}
})()
