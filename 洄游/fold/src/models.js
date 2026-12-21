'use strict'
// Mesh assemblies. Animations use the same positions and timers as the combat simulation.
const teeth=solid(Array.from({length:36},(_,i)=>{
 const a=i*TAU/36,r=i%3===1?.5:.395
 return [cos(a)*r,sin(a)*r]
}),1,0,false)
function gear(x,y,z,a,t,flying=false){
 const m=at(x,y,z,a,1.18+.3*sin(a),0)
 const rotor=joint(m,0,0,0,t*8)
 shape(rotor,teeth,.73,.73,.092,'white',.83)
 disc(joint(m,0,0,.064),.29,.29,.068,'metal',8,.74,.6)
 disc(joint(m,0,0,-.064),.28,.28,.068,'metal',8,1,.6)
 if(flying)box(joint(rotor,0,0,0),.065,.28,.18,'dark',1,.4)
}
function diamond(m,w,h,col){
 disc(joint(m,0,0,-h*.25,0,Math.PI),w,w,h*.5,col,4,.018,1)
 disc(joint(m,0,0,h*.25),w,w,h*.5,col,4,.018,1)
}
function heart(s,t){
 const m=at(0,0,0)
 box(joint(m,0,0,.135),1.97,1.97,.27,'white',.85)
 box(joint(m,0,0,.32),1.43,1.43,.13,'metal')
 for(let i=0;i<4;i++){
  const b=joint(m,0,0,0,i*TAU/4)
  box(joint(b,0,.77,.68),.65,.4,.99,'white',.76,1,.48)
  box(joint(b,0,.94,1.23,-.16),.51,.29,.17,'white')
 }
 diamond(joint(m,0,0,1.63+.095*sin(t*2.3),t*.66),1.28,1.86,s.pain>.16?'light':'blue')
}
function saw(t,s,time){
 const m=at(t.x,t.y,0)
 box(joint(m,0,0,.13),1.48,1.48,.26,'metal',.94)
 // Join the two frusta at exactly one shared rim instead of crossing their walls.
 const rim=1.48*.94
 box(joint(m,0,0,1.1575),rim,rim,1.795,'white',.72/rim)
 box(joint(m,0,0,2.08),.71,.71,.18,'dark')
 for(let i=0;i<4;i++){
  const r=joint(m,0,0,0,i*TAU/4)
  box(joint(r,0,.379,1.98),.26,.3,.99,'white',.94,1,-.3)
  box(joint(r,0,.196,2.4),.23,.3,.17)
 }
 for(let i=0;i<2+t.l;i++){
  if(s.shots.some(q=>q.kind==='blade'&&q.base===t&&q.slot===i))continue
  const a=i*TAU/(2+t.l)+(s.phase==='plan'||s.phase==='gift'?time*1.32:t.angle)
  gear(t.x+cos(a)*1.45,t.y+sin(a)*1.45,.55+.086*sin(time*5+i),-a+.6,time)
 }
}
function wall(t,s,time){
 if(!t.hp)return
 const n=3+t.l
 for(let j=-n;j<=n;j++){
  const i=j+n
  const f=s.phase==='plan'||s.phase==='gift'?0:clamp((s.t-t.erect-.026*i)/.51)
  const k=f*f*(3-2*f),spin=(i%3-1)*1.07+.53
  const x=t.x+mix(Math.round(j/3)*1.17+.13*cos(spin),j*.392,k)
  const y=t.y+mix(.12*sin(spin),0,k)
  const z=mix(.53+.072*(i%3),.845,k)+sin(k*Math.PI)*.84
  const a=spin*(1-k),p=(i%3===1?1.18:-.99)*(1-k)
  const m=at(x,y,z,a,p,(1-k)*.19)
  const spent=Math.abs(j)>(wallAmmo(t)-1)/2
  box(spent?joint(m,0,0,-.57):m,.37,.4,spent?.54:1.68,spent?'metal':'white',1,.9)
  if(spent)continue
  if(branch(t,1)&&i%2===0)disc(joint(m,0,.32,.17,0,-Math.PI/2),.31,.29,.45,'metal',5,.09)
  if(branch(t,2))box(joint(m,0,0,.41),.385,.426,.087,'blue',1,.42)
  if(t.l>1)box(joint(m,0,0,.51),.38,.42,.105,'metal',1,.5)
 }
}
function towerModel(t,s,time){
 if(t.k==='wall')return wall(t,s,time)
 if(t.k==='saw')saw(t,s,time)
 const m=at(t.x,t.y,0)
 if(t.k==='rail'){
  box(joint(m,0,0,.5),1.52,1.52,1,'white',.68)
  box(joint(m,0,0,1.345),1.06,1.06,.78,'white',.63)
  disc(joint(m,0,0,1.8),.64,.64,.24,'dark',8)
  const r=joint(m,0,0,1.99,s.phase==='plan'?.32*sin(time*1.3):t.aim,-.11)
  for(let i=0;i<2;i++){
   const b=joint(r,i?.222:-.222,.16-(i===t.barrel?t.kick*1.95:0),0)
   box(b,.28,1.58,.33)
   box(joint(b,0,.798,0),.18,.02,.2,'dark')
   box(joint(b,0,-.33,.23),.21,.39,.16,'metal')
   if(energized(s,t))box(joint(b,0,.29,.176),.178,.79,.036,'violet',1,.52)
  }
  box(joint(r,0,-.39,.03),1.28,.26,.25,'metal')
 }else if(t.k==='pod'){
  box(joint(m,0,0,.18),1.5,1.5,.36,'white',.89)
  box(joint(m,0,-.29,.78),1.37,1.05,1.14,'metal',.81)
  box(joint(m,0,.33,.8,0,-.71),1.14,1.72,.155,'white')
  for(let j of [-1,1]){
   box(joint(m,j*.584,-.17,.945),.34,1.17,1.49,'white',.87,1,-.15)
   box(joint(m,j*.58,.5,.89,0,-.71),.28,1.55,.36,'white')
  }
  box(joint(m,0,-.61,1.61),1.42,.31,.28)
  disc(joint(m,0,-.067,1.32),.62,.62,.4,'white',8,.56)
 }else if(t.k==='well'){
  disc(joint(m,0,0,.167),1.62,1.62,.33,'white',8,.83)
  disc(joint(m,0,0,.36),1.12,1.12,.23,'dark',8)
  for(let j=0;j<4;j++){
   const rib=joint(m,0,0,0,j*TAU/4)
   box(joint(rib,0,.53,.613),.43,.36,.77,'white',.72,1,.33)
   box(joint(rib,0,.646,1.054,0,.6),.316,.43,.188,'metal')
  }
  const amount=t.charge/wellCap(t)
  diamond(joint(m,0,0,.975+.065*sin(time*3)+amount*.3,time*1.4),.52+amount*.37,.78+amount*.37,t.charge?'lime':'metal')
  if(amount>=1)arcModel(joint(m,0,0,1.4,0,.23),.64,.044,'glow',13,1,time*2)
 }else if(t.k==='bell'){
  box(joint(m,0,0,.15),1.54,1.54,.3,'white',.83)
  for(let i=0;i<4;i++){
   const arm=joint(m,0,0,0,i*TAU/4)
   box(joint(arm,0,.636,.9),.44,.29,1.78,'white',.75,1,.68)
  }
  const z=1.56+sin(2*time)*.1-t.kick*1.93
  disc(joint(m,0,0,z),1.26,1.26,.92,'white',8,.64,1)
  disc(joint(m,0,0,z-.48),1.25,1.25,.15,'dark',8)
  disc(joint(m,0,0,z+.64),.37,.37,.44,'metal',8)
 }
 if(t.l>=2)for(let j of [-1,1]){
  const emblem=joint(m,.65*j,0,.52,0,0,-.23*j)
  box(emblem,.1,.67,.106,'blue',1,.42)
  if(t.path)box(joint(emblem,0,0,.148),.104,.49,.098,t.path===1?'blue':'lime',1,.46)
 }
 if(t.disable>0)diamond(joint(m,0,0,2.75,time*3),.43,.6,'violet')
}
function chrysalis(a,time){
 const age=a.life-a.left,k=1-a.left/a.life
 const size=clamp(age*4.7)
 const m=scaled(at(a.x,a.y,.6+.1*sin(time*3),time*1.16),size)
 diamond(joint(m,0,0,.14,time*2.4),.62,.89,'glow')
 for(let i=0;i<5;i++){
  const ph=joint(m,0,0,0,TAU*i/5)
  const f=joint(ph,0,.37+.18*k,.081,0,-.26+.96*k)
  disc(f,.555,.374,1.28,i%2?'violet':'grape',5,.55)
  diamond(joint(f,0,.031,.655),.23,.39,'lilac')
 }
 arcModel(joint(m,0,0,.22,0,.47),1.034,.058,'white',15,1,-time*2)
}
function blossom(u,time){
 const f=u.open,m=at(u.x,u.y,.36+.062*sin(time*4+u.slot),u.aim)
 disc(m,.42,.42,.37,'metal',7,.94,.6)
 for(let j=0;j<5;j++){
  const stem=joint(m,0,0,-.07,j*TAU/5+time*.32)
  const leaf=joint(stem,0,.19+f*.183,.133+f*.026,0,-.14-f*.99)
  disc(leaf,.28,.245,.5,u.guest&&j%2?'lilac':'white',5,.28,.83)
 }
 disc(joint(m,0,0,.207),.318,.318,.164,u.flash>0?'light':f>.5?'glow':'white',7,.61,.63)
}
function roller(m,time,flash,boss){
 const color=flash?'lilac':'violet',w=boss?3.65:2.66,r=boss?1.02:.689
 const shaft=joint(m,0,0,0,0,-time,Math.PI/2)
 disc(shaft,r*2,r*2,w,color,12,1,.91)
 for(let i of [-1,1]){
  disc(joint(shaft,0,0,i*w*.49),r*2.11,r*2.11,.21,flash?'violet':'grape',12)
  disc(joint(shaft,0,0,i*w*.544),r*1.13,r*1.13,.16,color,8)
  disc(joint(shaft,0,0,i*w*.58),r*.46,r*.46,.17,'metal',6)
 }
 for(let i=0;i<6;i++){
  const a=joint(shaft,0,0,0,TAU*i/6)
  for(let j=-1;j<=1;j++){
   disc(joint(a,0,r+.08,j*w*.331,0,-Math.PI/2),.225,.225,boss?.41:.29,'white',5,.12,.6)
  }
 }
 if(boss){
  for(let j of [-1,1])box(joint(m,j*1.03,.11,1.12,0,.18,-.28*j),.44,.5,.96,'grape',.55)
  box(joint(m,0,.11,1.28,0,.18),.55,.52,1.28,'grape',.58)
 }
}
function foeModel(e,time,battle){
 const flash=e.flash>.041,k=e.k,s=foe[k].r
 const stride=sin(time*9+e.id*7)
 const scale=1-.73*clamp(e.entry/.28)
 if(k==='drum'||k==='king'||k==='crown'){
  const boss=k==='king'||k==='crown'
  const m=scaled(at(e.x,e.y,(s+.14)*scale,e.heading),scale*(k==='crown'?.82:1))
  roller(m,e.roll+(battle?0:sin(time*1.25)*.15),flash,boss)
  if(k==='king'){
   for(let j of [-1,1]){
    const rim=joint(m,j*1.796,0,0,0,0,Math.PI/2)
    arcModel(rim,1.37,.121,'grape',12,2,j*time*2)
   }
   diamond(joint(m,0,-.35,1.92,time*1.1),.61,.87,'glow')
  }
  return
 }
 const m=scaled(at(e.x,e.y,(s+.071*stride+.07+(k==='wing'?1.36:0))*scale,e.heading+.09*stride),scale)
 if(k==='wing'||k==='gale'){
  const boss=k==='gale',body=scaled(m,boss?2.14:1)
  diamond(joint(body,0,0,0,time),.62,.91,flash?'light':boss?'grape':'lime')
  for(let j of [-1,1]){
   const arm=joint(body,j*.2,.013,0,0,-.1,-j*stride*.71)
   for(let i=0;i<(boss?3:2);i++){
    const wing=joint(arm,j*(.35-i*.052),.27*i,.075,-j*(.29+.09*i),0,j*Math.PI*.5)
    disc(wing,.183,.412,.86-i*.117,flash?'light':i===0?'violet':'grape',5,.09)
   }
  }
  if(boss)arcModel(joint(body,0,0,.62),.731,.072,'lilac',16,2,time*1.2)
 }else if(k==='ram'){
  disc(joint(m,0,0,0,0,Math.PI*.5),1.13,.94,1.36,flash?'lilac':'violet',6,.89)
  for(let j of [-1,1]){
   const plate=joint(m,j*.486,-.29,.062,0,Math.PI*.57)
   disc(plate,.434,.46,.93,'grape',5,.58)
   disc(joint(plate,0,0,.566),.261,.318,.466,'white',5,.04)
  }
  box(joint(m,0,-.612,.07),.41,.182,.12,'glow')
 }else if(k==='ward'){
  disc(joint(m,0,0,-.08),.79,.79,.48,'grape',7,.65)
  diamond(joint(m,0,0,.42,time*1.3),.51,.8,flash?'light':'glow')
  arcModel(joint(m,0,0,.32,0,.22),.61,.107,'violet',10,1,time*1.34)
 }else if(k==='nest'){
  diamond(joint(m,0,0,.24,time),1.87,2.27,'glow')
  for(let i=0;i<9-e.tier;i++){
   const ph=joint(m,0,0,0,TAU*i/(9-e.tier)+time*.27)
   const plate=joint(ph,0,.825,.21,0,.29+sin(time*1.4)*.14)
   disc(plate,.784,.625,1.87,flash?'lilac':i%2?'grape':'violet',5,.67)
   disc(joint(plate,0,0,1.1),.48,.4,.77,'lilac',5,.094)
  }
 }else if(k==='dart'){
  const cap=joint(m,0,0,0,0,Math.PI/2+.06*stride)
  disc(cap,.76,.67,1.14,flash?'light':'lime',5,.05,.87)
  for(let j of [-1,1]){
    const fin=joint(m,j*.246,.194,.038,-.23*j,.15)
    box(fin,.178,.684,.189,'grape',.61,.73)
  }
  if(e.spike===1)box(joint(m,0,.66,0),.068,.89,.067,'glow',1,0)
 }else if(k==='split'){
  for(let j of [-1,1]){
   const a=joint(m,.24*j,0,0,0,-.16,j*(.13+.09*stride))
   disc(a,.68,.94,.82,flash?'light':'violet',5,.49)
   disc(joint(a,0,.12,.48),.22,.4,.33,'grape',4,.06)
  }
  diamond(joint(m,0,-.32,.02),.48,.47,'glow')
 }else{
  const r=1,col=flash?'light':'lime'
  if(k==='seed'){
   // A freshly split bud still carries a shard of the violet shell.
   disc(joint(m,0,0,-.046),.6,.61,.42,col,5,.73,.83)
   disc(joint(m,0,.12,.17,0,-.46,.14*stride),.29,.49,.32,flash?'light':'grape',5,.13)
   diamond(joint(m,0,-.245,-.015),.18,.22,'glow')
   return
  }
  disc(m,.77*r,.81*r,.6*r,col,6,.6,.87)
  for(let j of [-1,1]){
   const wing=joint(m,j*.31*r,-.09*r,.065,0,.46+j*stride*.18,-j*.32)
   box(wing,.2*r,.67*r,.315*r,col,.72,.89)
  }
  box(joint(m,0,-.314*r,0),.31*r,.15*r,.15*r,'dark')
  disc(joint(m,0,.2*r,.318*r,0,-.44),.235*r,.31*r,.33*r,col,4,.14)
 }
}
