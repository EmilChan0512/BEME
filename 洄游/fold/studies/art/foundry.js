'use strict'
// The workshop. The wall's uppermost surface is exactly spec.height.
// Pivot angles, alternating barrels, recoils and damage are from the real tower.
const Foundry=(()=>{
 const {jewel,plume,loft,compass}=Guardians
 const PI=Math.PI
 function strut(m,a,b,w,col,h=w,pen=.43){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)
  if(!len)return
  const frame=joint(m,a[0]+dx*.5,a[1]+dy*.5,a[2]+dz*.5,Math.atan2(dx,dy),Math.asin(dz/len))
  box(frame,w,len+.009,h,col,1,pen)
 }
 function wall(t,s){
  const h=t.spec.height,root=scaled(at(t.x,t.y,0),1,s.field.half/1.5,1),hp=t.hp/t.max
  const mode=s.lab.branches.wall
  const iron=hp>.33?'gold':'bronze',sash=hp>.33?(mode==='echo'?'lilac':mode==='spring'?'glass':'teal'):'red'
  box(joint(root,0,0,.085),.755,3.26,.17,'dark',.91,.68)
  box(joint(root,0,0,h*.48),.416,3.13,h*.918,'metal',1,.69)
  box(joint(root,0,0,h-.133),.586,3.21,.172,'dark',1,.65)
  box(joint(root,0,0,h-.081),.627,3.287,.063,iron,1,.37)
  for(let i=-3;i<=3;i++){
   const d=joint(root,0,i*.447,0)
   box(joint(d,0,0,h-.05),.526,.433,.064,i%2?sash:'blue',1,.34)
   box(joint(d,0,0,h-.014),.328,.084,.028,i%2?'gold':'glow',.71,0)
   if(h<=.78)continue
   const pilaster=joint(d,.216,0,.116)
   const size=h-.274
   box(joint(pilaster,0,0,size*.49),.073,.416,size*.984,'white',.98,.54)
   jewel(joint(pilaster,.043,0,.592*size),.337,size*.726,'dark',.25)
   jewel(joint(pilaster,.068,0,.593*size),.266,size*.64,i%2?'blue':sash,.16)
   if(i%2===0&&hp>.24)jewel(joint(pilaster,.162,0,.603*size),.103,.36*size,'glow',0)
   if(mode==='spring'&&i%2===0)jewel(joint(d,-.268,0,.52*h,0,0,-PI*.5),.29,.54,'glass')
   if(mode==='echo'&&i%2===0)arcModel(joint(d,.344,0,.53*h,0,0,PI*.5),.151,.037,'gold',8)
   if(h>=1.7){
    const cap=joint(pilaster,0,0,size-.23)
    box(cap,.168,.451,.075,iron,.92,.35)
    for(const j of [-1,1])strut(d,[.27,0,h-.25],[.27,.218*j,h-.633],.049,iron)
   }
  }
  for(const j of [-1,1]){
   const leg=joint(root,0,j*1.516,0),height=h*.79
   box(joint(leg,0,0,height*.532),.683,.452,height,'white',.755,.71)
   box(joint(leg,0,j*.214,height*.5),.26,.094,height*.96,sash,.76,.38)
   for(const z of [.067,.766])box(joint(leg,0,0,h*z),.74,.534,Math.min(.144,h*.14),iron,.9,.51)
   box(joint(leg,0,0,h*.862),.611,.505,.154*h,'blue',.546,.51)
   box(joint(leg,0,0,h*.951),.507,.362,h*.098,iron,.779,.5)
   if(h>1.3)compass(joint(leg,0,j*.292,h*.494,0,0,0),.174,iron,'glow')
  }
  for(let i=1;i<t.l;i++)box(joint(root,.252,0,.16+.085*i),.103,3.14,.063,iron,1,.23)
  if(hp<.74){
   const k=hp<.3?3:hp<.52?2:1
   for(let i=0;i<k;i++){
    const crack=joint(root,.351,(i-1)*.86,h-.17)
    for(let n=0;n<4;n++)strut(crack,[.01,sin(n*3.6+i)*.19,-n*h*.177],
     [.01,sin((n+1)*3.6+i)*.19,-(n+1)*h*.177],.051,'onyx')
   }
  }
 }
 function pedestal(m,h,level,trim='blue'){
  const cylinder=(z,w,v,c,top=1)=>disc(joint(m,0,0,z*h),w,w,v*h,c,8,top,.55)
  cylinder(.052,1.929,.105,'dark',.91)
  cylinder(.105,1.822,.045,'gold')
  cylinder(.179,1.761,.148,'metal',.76)
  cylinder(.465,1.461,.615,'white',.677)
  for(let i=0;i<8;i++){
   const side=joint(m,0,0,0,i*PI/4)
   if(i%2){
    const inlay=joint(side,0,-.549,.457*h,0,-.174)
    box(inlay,.328,.142,.607*h,'dark',.72,.32)
    jewel(joint(inlay,0,-.081,0),.181,.378*h,'glow',0)
   }else{
    const leg=joint(side,0,-.64,h*.37,0,-.211)
    box(leg,.294,.277,.546*h,trim,.72,.49)
    box(joint(leg,0,0,.131*h),.312,.303,.052*h,'gold',1,.34)
   }
  }
  cylinder(.743,1.196,.147,trim,1.16)
  cylinder(.829,1.455,.047,'gold')
  cylinder(.891,1.354,.108,'dark')
  cylinder(.953,1.586,.115,'white',.87)
  cylinder(.987,1.34,.05,'bronze')
  for(let i=0;i<level;i++)cylinder(.15+i*.066,1.67-i*.034,.032,i%2?'gold':'dark')
 }
 function rail(t,s,time){
  const m=at(t.x,t.y,0),tier=t.l-1,top=1.565+tier*.176,branch=s.lab.branches.rail
  const color=branch==='anchor'?'glass':branch==='tether'?'teal':'blue'
  pedestal(m,top,t.l,color)
  const idle=Math.atan2(-4,5-t.y)
  const theta=t.strikes?t.aim:idle+.069*sin(time*1.41)
  disc(joint(m,0,0,top+.093),.873,.873,.197,'dark',10)
  const swivel=joint(m,0,0,top+.266,theta,-.078)
  box(swivel,1.052,.97,.405,'dark',.82,.65)
  box(joint(swivel,0,-.088,.131),1.077,1.238,.124,'gold',.91,.51)
  for(let i=0;i<2;i++){
   const d=i?1:-1,kick=t.barrel===i?t.kick||0:0
   const rail=joint(swivel,.242*d,.04-kick*1.91,.223)
   box(rail,.316,1.85,.191,'bronze',.73,.69)
   box(joint(rail,0,.051,.089),.186,1.702,.091,'dark',.78,.48)
   box(joint(rail,0,-.721,.133),.398,.455,.233,color,.68,.55)
   for(const y of [.587,-.534])box(joint(rail,0,y,.059),.359,.092,.17,'gold',.93,.27)
   const bolt=joint(rail,0,.287,.181,0,-PI*.5)
   if(kick<.074){
    disc(bolt,.076,.076,1.719,'glow',6,1,.33)
    jewel(joint(bolt,0,0,.759),.208,.556,branch?'gold':'white',.34)
    if(branch==='anchor')box(joint(bolt,0,0,.63),.375,.081,.102,'blue',.52,.48)
   }
   const bow=joint(swivel,.284*d,.565,.258)
   const tip=[d*(.953+.059*tier),-.719+kick,.064]
   const joints=[[0,0,0],[d*.368,-.056,.032],[d*.691,-.341,.126],tip]
   for(let j=0;j<3;j++)strut(bow,joints[j],joints[j+1],.197-.026*j,j%2?'white':'gold',.184-.036*j,.55)
   const wing=joint(bow,d*.399,-.137,.1,d<0?PI:0,.028,1.406)
   plume(wing,.682,.231,'white')
   for(let j=0;j<tier;j++)plume(joint(wing,-.151-j*.13,-.09,.089,0,-.22,.188),.753-j*.052,.202,j?'gold':color)
   jewel(joint(bow,d*.439,-.141,.204),.222,.361,'glow')
   strut(bow,tip,[-.041*d,-1.19+kick*6.14,.091],.028,'hair',.028,0)
   if(branch==='tether')disc(joint(bow,d*.438,-.7,.092,0,0,PI*.5),.428,.428,.252,'teal',8)
  }
  compass(joint(swivel,0,-.622,.049,0,-.427),.318)
 }
 // Chimes, counterweights and the two flanking Gothic lancets all share one pivot.
 function bell(t,s,time){
  const m=at(t.x,t.y,0),mode=s.lab.branches.bell,tier=t.l-1
  const tint=mode==='hammer'?'copper':mode==='gather'?'teal':'blue'
  pedestal(m,.555,t.l,tint)
  const top=2.36+.127*tier
  for(let j of [-1,1]){
   const side=joint(m,j*.797,0,0)
   box(joint(side,0,0,top*.489),.235,.385,top*.636,'white',.69,.58)
   box(joint(side,0,-.179,top*.476),.092,.074,1.18,tint,.66,.3)
   for(let z of [.32,.761])box(joint(side,0,0,z*top),.352,.469,.125,'gold',.87,.46)
   strut(m,[j*.78,0,top*.78],[j*.1,0,top+.07],.173,'gold',.224)
   plume(joint(side,0,0,top*.746,j<0?PI:0,0,.16),.666+.115*tier,.214,'white')
   if(tier)plume(joint(side,j*.113,.044,top*.577,j<0?PI:0,0,.38),.731,.186,tint)
  }
  const swivel=joint(m,0,0,top-.118,0,.048*sin(time*2)+t.kick*3.1)
  disc(joint(swivel,0,0,-.265),.121,.121,.674,'bronze',7,1,.42)
  const body=joint(swivel,0,0,-.66-1.44*t.kick)
  loft(body,[[-.472,.686,.686],[-.374,.594,.594],[-.202,.442,.442],[.199,.361,.361],[.373,.226,.226],[.433,.061,.061]],12,'gold',.63)
  disc(joint(body,0,0,-.482),1.391,1.391,.118,'bronze',12,.95,.47)
  disc(joint(body,0,0,-.389),1.252,1.252,.056,'gold',12,.922,.33)
  disc(joint(body,0,0,-.085),.899,.899,.195,tint,12,.886,.5)
  jewel(joint(body,0,0,-.557),.355,.416,'dark')
  if(mode==='hammer'){
   const mallet=joint(m,0,0,top+.084,time*.3)
   box(mallet,1.311,.472,.327,'dark',.933)
   for(let j of [-1,1])box(joint(mallet,j*.451,0,0),.273,.508,.362,'gold',.899)
  }else{
   compass(joint(m,0,-.166,top+.099),.358)
   if(mode==='gather')arcModel(joint(body,0,0,-.285),.885,.081,'glow',16,2,time*2)
  }
 }
 // The number of docked blades also follows a custom blade count.
 function saw(t,s,time){
  const m=at(t.x,t.y,0),mode=s.lab.branches.saw
  const tint=mode==='bounce'?'teal':mode==='rotor'?'glass':'blue'
  const top=1.29+.088*t.l,spin=s.phase==='plan'?time*1.32:t.angle
  pedestal(m,top,t.l,tint)
  const head=joint(m,0,0,top+.122,spin)
  disc(head,.619,.619,.638,'dark',8,.819,.54)
  for(let j=0;j<2;j++){
   const wheel=joint(head,0,0,.36*j,-time*3.5*(1-2*j))
   const size=j?1.242:1.878
   shape(wheel,teeth,size,size,.114,j?'gold':'white',.53)
   disc(joint(wheel,0,0,.096),size*.716,size*.716,.152,j?'dark':tint,12,.844,.34)
   if(!j)for(let k=0;k<6;k++){
    const spoke=joint(wheel,0,0,0,k*PI/3)
    box(joint(spoke,0,.458,.159),.104,.328,.061,'gold',.772,.22)
   }
  }
  jewel(joint(head,0,0,.628),.473,.623,'glow')
  if(mode==='rotor')arcModel(joint(head,0,0,.602,0,.39),.669,.076,'gold',12,2,time)
  if(mode==='bounce')for(const j of [-1,1])plume(joint(head,.375*j,0,.474,j<0?PI:0,0,.45),.616,.173,'teal')
  const n=t.spec?.blades??(2+t.l)
  const deployed=new Set(s.shots.filter(q=>q.kind==='blade'&&q.base===t).map(q=>q.slot))
  for(let i=0;i<n;i++){
   if(deployed.has(i))continue
   const a=i*TAU/n+spin
   gear(t.x+cos(a)*1.45,t.y+sin(a)*1.45,.55+.086*sin(time*5+i),-a+.6,time)
  }
 }
 function mortar(t,s,time){
  const m=at(t.x,t.y,0),mode=s.lab.branches.mortar
  const trim=mode==='sticky'?'copper':mode==='pit'?'grape':'blue'
  pedestal(m,.787,t.l,trim)
  const heading=t.strikes?t.aim:Math.atan2(-4,5-t.y)
  const cradle=joint(m,0,0,.851,heading)
  for(const j of [-1,1]){
   box(joint(cradle,.635*j,0,.334),.238,1.028,.875,'white',.763,.58)
   const wheel=joint(cradle,.764*j,0,.576,0,0,j*PI*.5)
   disc(wheel,.734,.734,.163,'bronze',10,.845,.591)
   disc(joint(wheel,0,0,.091),.547,.547,.118,trim,10,.876,.424)
   jewel(joint(wheel,0,0,.155),.37,.35,'gold')
   if(t.l>1)plume(joint(cradle,.649*j,-.24,.552,0,.76,j*.062),.792,.233)
  }
  const tube=scaled(joint(cradle,0,0,.676-t.kick*.679,0,-.737-t.kick*.552),.86+(t.l-1)*.114)
  loft(tube,[[-.876,.212,.212],[-.627,.471,.471],[.39,.565,.565],[.74,.643,.643]],10,'dark',.573)
  disc(joint(tube,0,0,-.301),1.077,1.077,.389,trim,10,1,.459)
  for(const z of [-.501,-.028,.554,.831]){
   const d=z<0?1.104:1.344
   disc(joint(tube,0,0,z),d,d,z>.5?.123:.077,'gold',10,.962,.419)
  }
  disc(joint(tube,0,0,.688),1.284,1.284,.171,'white',10,1,.39)
  disc(joint(tube,0,0,.905),1.092,1.092,.045,'onyx',10,.89,.377)
  for(let k=0;k<5;k++){
   const rim=joint(tube,0,0,0,k*TAU/5)
   box(joint(rim,0,.529,.27,0,-.084),.109,.133,.515,'gold',.718,.35)
   if(mode==='pit')jewel(joint(rim,0,.627,.832),.183,.565,'white')
  }
  if(!t.kick)jewel(joint(tube,0,0,.907,time),.553,.589,mode==='sticky'?'ember':'glass')
 }
 function pod(t,s,time){
  const m=at(t.x,t.y,0),mode=s.lab.branches.pod
  const shade=mode==='arcnet'?'glass':mode==='seed'?'teal':'lilac'
  const z=1.143+.078*t.l
  pedestal(m,z,t.l,'teal')
  const stalk=joint(m,0,0,z+.077,time*.187)
  disc(stalk,.724,.724,.253,'gold',8,.766,.495)
  for(let i=0;i<6;i++){
   const ray=joint(stalk,0,0,0,i*PI/3)
   const open=.74+t.kick*2.29+.116*sin(time*2.1+i*.61)
   const cup=joint(ray,0,.162,.057,0,-open)
   plume(cup,.984,.493,i%2?shade:'white')
   if(t.l>1||mode==='seed')plume(joint(ray,0,.372,-.064,0,-1.446),.703,.349,'teal')
  }
  if(mode==='arcnet'){
   for(const j of [-1,1])jewel(joint(stalk,j*.302,0,1.072+.104*sin(time*3+j),time),.481,.813,'glass')
  }else jewel(joint(stalk,0,0,.878+.113*sin(time*3),time),.684,1.368,'glow')
 }
 function well(t,s,time){
  const m=at(t.x,t.y,0),mode=s.lab.branches.well
  const charge=clamp(t.charge/8),shade=mode==='forge'?'copper':mode==='magnet'?'grape':'teal'
  const z=.612+.074*t.l
  pedestal(m,z,t.l,shade)
  disc(joint(m,0,0,z+.035),1.228,1.228,.082,'dark',10,1,.376)
  const axis=joint(m,0,0,z+.637+.14*charge,time*.728,.392)
  arcModel(axis,.852,.116,'gold',16,1)
  arcModel(joint(axis,0,0,0,0,1.371),.731,.09,shade,14,1,time)
  for(let j=0;j<4;j++){
   const claw=joint(m,0,0,0,j*PI*.5+.488)
   box(joint(claw,0,.644,z+.133,0,-.277),.263,.237,.583,'white',.738,.58)
   const y=mode==='magnet'?.872:.717
   if(mode==='magnet')strut(claw,[0,.709,z+.33],[0,y,z+1.14],.171,'grape')
   jewel(joint(claw,0,y,z+(mode==='magnet'?1.12:.491)),.217,.38,shade)
  }
  jewel(joint(m,0,0,z+.639+.21*charge,-time*1.392),.493+.344*charge,.81+.512*charge,t.charge?'glow':'glass')
  if(mode==='forge'){
   const mark=joint(m,0,0,z+1.567,time*.368)
   for(let i=0;i<2;i++)box(joint(mark,0,0,0,i*PI/2),.223,.819,.139,'gold',.723,.44)
  }
 }
 const models={rail,bell,saw,mortar,pod,well}
 function tower(t,s,time){
  ;(models[t.k]||towerModel)(t,s,time)
 }
 return {wall,tower,strut}
})()
