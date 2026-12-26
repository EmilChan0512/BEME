'use strict'
// Guardians of the orrery. Local axes are +X to the hero's right, -Y forward, +Z up.
// Never advance an animation here: gait, recovery and wind all sample the simulation.
const Guardians=(()=>{
 const PI=Math.PI
 let source=null
 const garment={
  mage:  ['grape','hair','violet','porcelain','gold'],
  guard: ['red','bronze','bronze','tan','gold'],
  ranger:['teal','pine','teal','tan','gold'],
  frost: ['glass','icehair','glass','porcelain','white'],
  smith: ['dark','copper','gold','porcelain','bronze'],
  shade: ['onyx','onyx','red','porcelain','red'],
  oath:  ['white','white','blue','porcelain','gold']
 }
 // Off-axis rings allow a bent crown and the widening folds of a skirt.
 function loft(m,rings,n,col,pen=.55){
  const pts=[],sides=[],edges=[],count=rings.length
  const open=pen>0
  const index=(row,k)=>row*n+((k+n)%n)
  for(let i=0;i<count;i++){
   const [z,rx,ry,x=0,y=0,wave=0]=rings[i]
   for(let k=0;k<n;k++){
    const a=(k+.5)*TAU/n
    pts.push([x+sin(a)*rx,y-cos(a)*ry,z+wave*sin(3*a)])
    if(i){
     sides.push([index(i-1,k),index(i-1,k+1),index(i,k+1),index(i,k)])
     if(open){
      const side=index(i-1,k)
      edges.push([index(i-1,k),index(i,k),side,index(i-1,k-1)])
      edges.push([index(i-1,k),index(i-1,k+1),side,i===1?(count-1)*n+1:index(i-2,k)])
      if(i===count-1)edges.push([index(i,k),index(i,k+1),side,(count-1)*n])
     }
    }
   }
  }
  sides.push(Array.from({length:n},(_,i)=>index(count-1,i)),Array.from({length:n},(_,i)=>n-1-i))
  shape(m,{pts,sides,edges},1,1,1,col,pen,false)
 }
 // A pair of tapering vanes. Unlike a screen-space stroke each side turns with its stem.
 function plume(m,len,width,tint='white',rim='gold'){
  loft(m,[[0,.018,.021],[len*.24,width*.41,.052],[len*.61,width*.53,.056,width*.14],[len,.012,.013,width*.91]],6,tint,.55)
  const quill=joint(m,0,-.041,0,0,0,.14)
  disc(joint(quill,0,0,len*.35),.032,.033,len*.81,rim,5,.39,.27)
 }
 function jewel(m,w,h,col,pen=.42){
  profile(m,w,w,h,col,[[-.5,.014],[.04,.5],[.5,.014]],5,pen)
 }
 function compass(m,r,col='gold',center='light'){
  for(let i=0;i<4;i++){
   const h=(i%2?.51:1)*r
   const o=joint(m,0,0,0,0,0,i*PI*.25)
   profile(o,.41*r,.23*r,h*2,col,[[-.5,.013],[0,.45],[.5,.013]],4,.36)
  }
  if(center)jewel(joint(m,0,-r*.12,0),r*.4,r*.59,center,0)
 }
 function wand(hand,time,lift,aimed){
  // Extend the tip forward during a directed cast so it clears the brim.
  const [pitch,roll]=aimed?[1.28,.34]:[.08,-.25]
  const pole=joint(hand,-.055,0,0,0,.05+pitch*lift,-.436+roll*lift)
  disc(joint(pole,0,0,.11),.085,.085,1.97,'bronze',7,1,.48)
  disc(joint(pole,0,0,.51),.059,.098,1.12,'gold',5,1,0)
  for(const z of [-.78,.83,.95])disc(joint(pole,0,0,z),.152,.152,.085,'gold',6,1,.39)
  jewel(joint(pole,0,0,-.91),.117,.26,'gold')
  const focus=joint(pole,0,0,1.31,-.29,-.26)
  source=focus
  const plane=joint(focus,0,0,0,0,PI*.5)
  arcModel(plane,.324,.065,'gold',16,2,time*.71)
  arcModel(joint(plane,0,0,0,.61,.4),.224,.038,'gold',12,3,-time)
  compass(joint(focus,0,-.04,.02,0,0,time*.61),.24,'glow','light')
  for(const j of [-1,1]){
   jewel(joint(focus,j*.33,0,.01),.084,.18,'light')
   plume(joint(focus,j*.23,0,-.18,j<0?PI:0,0,.99),.39,.116,'white')
  }
  jewel(joint(focus,0,0,.36),.104,.22,'gold')
 }
 function chapeau(m,t){
  const w=sin(t*2.67)
  const hat=joint(m,0,.01,.36,.05,.1+.018*w,-.125)
  const brim=(z,r)=>[z,1.097*r,.961*r,0,0,.056*r]
  loft(hat,[brim(-.06,.956),brim(-.031,1),brim(.04,.997),brim(.095,.59)],16,'grape',.55)
  loft(hat,[brim(-.035,1.008),brim(.003,1.013),brim(.024,1.004)],16,'gold',.12)
  loft(hat,[[.075,.622,.53],[.21,.536,.472],[.43,.427,.361,.018],[.677,.259,.2,.099,.03],[.846,.145,.119,.26,.03],[.91,.093,.063,.46,.015],[.85+.05*w,.016,.015,.73]],12,'grape')
  loft(hat,[[.087,.642,.563],[.136,.611,.544],[.25,.53,.475,.005]],12,'violet')
  for(const [z,r] of [[.098,.641],[.256,.532]])loft(hat,[[z,r,r*.89],[z+.025,r-.011,r*.89-.01]],12,'gold',.12)
  const knot=joint(hat,.38,-.402,.235,-.59,.12,-.11)
  plume(joint(knot,0,.01,0,0,.4,.55),.97,.27,'hair')
  plume(joint(knot,.06,.04,-.014,0,.43,.86),.87,.275,'white')
  plume(joint(knot,.09,0,-.03,0,.34,1.2),.65,.21,'hair')
  compass(joint(knot,0,-.08,0),.235,'gold','glow')
  const tassel=joint(hat,-.78,-.61,.01,0,-.085,.13*sin(t*3))
  disc(joint(tassel,0,0,-.15),.027,.027,.35,'gold',5,1,0)
  compass(joint(tassel,0,0,-.35),.141)
  jewel(joint(hat,.739,.01,.78+.05*w),.105,.19,'gold')
 }
 function features(m,id,t,detail,rest){
  const [,hair,iris,skin]=garment[id]
  const closed=Math.max(rest,Math.pow(Math.max(0,cos(t*1.94+.5)),105))
  profile(joint(m,0,-.028,-.02),1.036,.773,.925,skin,
    [[-.48,.106],[-.38,.29],[-.21,.43],[.055,.5],[.297,.45],[.424,.246]],12,.56)
  for(const j of [-1,1]){
   const eye=joint(m,j*.19,-.394,-.045,-j*.35),v=1-.953*closed
   inset(eye,0,-.012,.005,.157,.196*v,'onyx')
   if(v>.35){
    inset(eye,0,-.024,-.012,.116,.147*v,iris)
    inset(eye,0,-.033,.01,.073,.129*v,'onyx')
    inset(eye,-.022,-.043,.042,.042,.045,'light')
    if(detail){
     inset(eye,.023,-.041,-.051,.032,.022,'light')
     if(id!=='guard')inset(eye,j*.123,.014,-.084,.097,.037,'blush')
    }
   }
   const angle=id==='guard'||id==='shade'?-.31*j:-.093*j
   box(joint(eye,.014*j,-.038,.07*v,0,0,angle),.19,.024,.029,'onyx',1,0)
   box(joint(eye,j*.098,-.036,.094*v,0,0,-j*.57),.063,.015,.026,'onyx',1,0)
   box(joint(eye,0,-.021,.157,0,0,angle),.143,.02,.024,id==='guard'?'red':'onyx',1,0)
   if(id==='guard'){
    box(joint(eye,j*.09,-.04,.116,0,0,j*.29),.019,.018,.168,'white',1,0)
    for(let k=0;k<3;k++)box(joint(m,j*(.14+.033*k),-.28+.032*k,-.329+.02*k,0,.31,.4),.02,.04,.072,'bronze',1,0)
   }
  }
  if(id==='shade'){
   disc(joint(m,0,-.09,-.285),.81,.684,.219,'red',10,1.18,.48)
   return
  }
  box(joint(m,0,-.361,-.218),.073,.036,.02,'onyx',1,0)
  if(id==='frost')jewel(joint(m,0,-.453,.166),.073,.137,'blue')
 }
 function tresses(m,id,t,step){
  const [,hair]=garment[id],w=sin(t*2.75)
  const long=id==='mage'||id==='frost'
  profile(joint(m,0,.104,.089),1.19,1.024,1.084,hair,
   [[-.46,.32],[-.245,.456],[.026,.51],[.249,.457],[.413,.298],[.491,.112]],12,.6)
  for(const j of [-1,1]){
   for(let n=0;n<3;n++){
    const length=long?1.07+n*.142:(id==='guard'?.38:.57)+.061*n
    const lock=joint(m,j*(.48-n*.12),-.02+n*.163,.19,-j*.11,PI+.14+n*.072+.069*w,-j*(.15+.061*n)-step*.22)
    loft(lock,[[-.044,.161,.16],[length*.38,.2,.145,0,.015],[length*.74,.139,.103,-j*.06,0],[length,.009,.01,j*(.027+.08*w),-.065]],6,hair,.4)
   }
   const cheek=joint(m,.456*j,-.267,.173,-.11*j,PI-.14,j*(id==='guard'?.1:.013))
   const h=long?.76:id==='guard'?.27:.56
   loft(cheek,[[-.14,.14,.154],[.16,.145,.152],[h*.73,.112,.107],[h,.011,.01,-j*.068]],7,hair,.43)
   if(long){
    jewel(joint(m,j*.55,-.332,-.241),.093,.23,'gold')
    jewel(joint(m,j*.55,-.332,-.321),.061,.134,'glow')
   }
  }
  for(let i=-2;i<=2;i++){
   const lock=joint(m,.182*i,-.405+i*i*.033,.303,-i*.22,PI-.23,-.29+.08*i)
   const h=[.55,.32,.458,.26,.54][i+2]*(id==='guard'?.53:1)
   disc(lock,.327,.206,h,hair,6,.061,.46)
  }
 }
 function gown(m,id,t,stride,step){
  const [base,,accent,,rim]=garment[id]
  const skirt=id==='mage'||id==='frost'||id==='oath'
  const sway=.055*sin(t*2.07)+.05*stride
  for(const d of [-1,1]){
   const hip=joint(m,d*.167,0,.445,0,d*step*.59)
   disc(joint(hip,0,0,-.162),.206,.206,.337,'onyx',7,1,.59)
   box(joint(hip,0,-.066,-.304),.249,.377,.212,'dark',.81,.59)
   box(joint(hip,0,-.067,-.31),.265,.393,.051,rim,.98,.39)
  }
  const body=joint(m,0,0,.799+sin(t*2.56)*.019+.036*Math.abs(step),0,.06*stride)
  // Fitted surcoat, gold piping and a two-layer, billowing train.
  disc(body,.585,.481,.583,base,9,.92,.55)
  const hem=skirt?-.575:-.449
  loft(body,[[hem,.531,.416,sway,.06,.039],[-.29,.409,.335],[-.04,.283,.23]],12,base)
  loft(body,[[hem-.012,.54,.431,sway,.061,.04],[hem+.052,.532,.422,sway,.057,.036]],12,rim,.39)
  loft(body,[[hem+.066,.522,.41,sway,.058,.032],[hem+.161,.473,.384,.5*sway,.04,.022]],12,accent,.2)
  disc(joint(body,0,0,-.094),.642,.534,.092,'dark',10,.935,.43)
  inset(body,0,-.287,-.09,.137,.115,'gold')
  for(const d of [-1,1]){
   const edge=joint(body,.192*d,-.244,.004,0,-.25,d*.136)
   box(edge,.039,.032,.406,rim,1,.21)
   const cape=joint(body,.161*d,.211,.17,0,-.37-stride*.16,-d*(.45+sway))
   const span=(skirt?1:.84)+stride*.2
   loft(cape,[[-span,.128,.031,d*sway,-.211,-.116],[-span*.72,.276,.078,.025,-.126],[-.21,.273,.122],[.085,.166,.15]],8,id==='guard'?'red':base)
  }
  disc(joint(body,0,0,.194),.757,.635,.18,accent,10,1.04,.48)
  disc(joint(body,0,0,.132),.757,.641,.046,rim,10,1.04,.22)
  compass(joint(body,0,-.368,.107,0,-.47),.146,rim,'glow')
  return body
 }
 function arms(body,id,lift,t,step,p){
  const [base,,accent,,rim]=garment[id],hands=[]
  for(const j of [-1,1]){
   const reach=j>0?p.right:p.left
   const shoulder=joint(body,.287*j,0,.141,-j*p.fold,-.42-.78*lift-step*j*.26-1.29*reach,-j*(.55+.07*sin(t*2.5)+lift*.66+.12*reach))
   const elbow=joint(shoulder,0,0,-.245,0,-.77)
   disc(joint(shoulder,0,0,-.08),.347,.34,.301,id==='guard'||id==='oath'?'white':base,8,.814,.51)
   disc(joint(shoulder,0,0,-.115),.358,.35,.063,rim,8,1,.35)
   disc(joint(elbow,0,0,-.069),.287,.291,.258,accent,8,.86,.53)
   disc(joint(elbow,0,0,-.179),.29,.305,.09,rim,8,.981,.29)
   oval(joint(elbow,0,-.014,-.247),.215,.187,.216,'dark',7)
   const hand=joint(elbow,0,-.025,-.279)
   hands.push([...hand.slice(0,3),...body.slice(3)])
  }
  return hands
 }
 const actions={mage:'拨星',guard:'试盾',ranger:'放隼',frost:'凝花',smith:'唤蜂',shade:'抛刃',oath:'守礼'}
 function pose(s,t){
  const h=s.hero,id=h.role,end=s.phase==='won'||s.phase==='limit'
  const p={left:0,right:0,yaw:0,nod:0,lean:0,fold:0,rest:0,u:0,k:0,knock:0,end}
  if(!h.hp||!end&&s.phase!=='plan')return p
  const u=clamp(t%5.8/3.8),k=sin(PI*u)**2
  p.u=u;p.k=k
  if(end){
   // A brief salute, or catch one's breath after a close call.
   const bow=sin(PI*clamp(t/2.1))**2
   p.lean=bow*((h.hp<.32*h.max||s.stats.leaks) ? .41 : .21)
   p.rest=bow;p.left=bow*(id==='guard'?.74:.2);p.right=bow*(id==='oath'?.95:.46)
   p.fold=.85*bow;p.nod=bow*.31;p.k=0
   return p
  }
  p.right=.8*k;p.yaw=-.46*k;p.nod=-.18*k
  if(id==='mage'){p.right+=.12*sin(4*PI*u)*k;p.lean=.11*k}
  if(id==='guard'){
   p.knock=k*Math.pow(Math.max(0,cos(PI*(u-.44)*12)),4)
   p.left=.56*k;p.right=.41*k-.31*p.knock;p.fold=.46*k;p.yaw=.45*k;p.nod=.23*k
  }
  if(id==='ranger'){p.yaw=-.69*k;p.nod=-.32*k;p.right=.95*k}
  if(id==='frost'){p.rest=k;p.right=.9*k;p.left=.71*k;p.nod=.24*k;p.yaw=0;p.fold=.29*k}
  if(id==='smith'){p.yaw=-.57*k;p.nod=k*(.17+.18*cos(7*PI*u));p.left=.29*k;p.right=.53*k}
  if(id==='shade'){p.right=.38*k;p.nod=-.38*k;p.yaw=-.51*k}
  if(id==='oath'){p.yaw=0;p.left=.89*k;p.right=.82*k;p.lean=.18*k;p.fold=1.03*k;p.nod=.43*k}
  return p
 }
 // Companions are attached to the hand in model space, never added as units.
 function keepsake(id,p,right,left,body,t){
  const {u,k}=p
  if(k<.012)return
  if(id==='mage'){
   for(let i=0;i<5;i++){
    const a=u*TAU*1.6+i*TAU/5
    const star=joint(right,k*(.42+.69*cos(a)),-.37+.24*sin(a),.2+k*(.51+.62*sin(a)),0,-.5,a)
    compass(star,k*(i?.124:.23),i%2?'glow':'gold','light')
   }
  }else if(id==='guard'&&p.knock>.08){
   for(let i=-2;i<=2;i++)jewel(joint(left,-.41+i*.28,-.52,.48+p.knock*(.63-.07*i*i),0,0,i*.42),.123*p.knock,.31*p.knock,'light')
  }else if(id==='ranger'){
   const air=sin(PI*clamp((u-.22)/.61))**2
   const bird=joint(right,.24+air*1.14,-.17,.15+.99*air+.035*sin(t*17),.32-1.23*air)
   const b=scaled(bird,clamp(k*4))
   oval(b,.38,.59,.37,'teal',7)
   oval(joint(b,0,-.2,.17),.31,.31,.32,'white',7)
   jewel(joint(b,0,-.365,.129,0,1.42),.154,.26,'gold')
   for(const j of [-1,1])for(let i=0;i<3;i++)
    plume(joint(b,.14*j,.102*i,.04,j>0?0:PI,-.22,1.24+.69*sin(t*14)*air+i*.12),.71-i*.087,.22,i?'teal':'white')
  }else if(id==='frost'){
   const flower=joint(body,0,-1.12,.39+.09*k,0,-.6,t*.51)
   for(let i=0;i<6;i++){
    const branch=joint(flower,0,0,0,0,0,i*PI/3)
    jewel(joint(branch,0,0,.37*k),.118*k,.79*k,'glow')
    for(const j of [-1,1])jewel(joint(branch,.101*j*k,0,.44*k,0,0,j*.82),.085*k,.39*k,'white')
   }
   compass(flower,.25*k,'glass')
  }else if(id==='smith'){
   const bee=joint(right,.45+.45*cos(2*TAU*u),-.25+.21*sin(2*TAU*u),.69+.33*sin(3*TAU*u),.44+2.18*u)
   brassBee(scaled(bee,clamp(3*k)*1.24),t)
  }else if(id==='oath'){
   for(let i=0;i<8;i++){
    const a=t*.63+i*PI/4
    jewel(joint(body,1.14*cos(a),1.14*sin(a),.42+.34*sin(a)+.71*k,a),.082*k,.32*k,'gold')
   }
  }
 }
 // Star Crossing supplies a core objective. Keep the lab's portrait poses.
 function mageHeading(s){
  const h=s.hero
  if(!s.goal||s.phase!=='fight'||h.role!=='mage'||h.move)return
  // Track the active spell, then hold its release point through the follow-through.
  // The model faces local -Y, while the simulation measures aim from +Y.
  const released=h.state==='recover'&&h.wave>0
  const q=h.wind?Heroes.aimPoint(s):released?h.history[0]?.place:null
  if(q&&dist(h,q)>.001)return Math.atan2(h.x-q.x,h.y-q.y)
  if(h.wind||h.strikes||h.history.length)return h.aim+Math.PI
 }
 function model(s,time){
  source=null
  const h=s.hero,id=h.role,plan=s.phase==='plan'
  if(plan||s.phase==='won'||s.phase==='limit')time=Studio.clock(s,time)
  const p=pose(s,time)
  if(!h.hp){
   const m=at(h.x,h.y,0,-Math.atan2(B,A),-.23)
   disc(joint(m,0,0,.07),1,1,.14,'dark',8)
   compass(joint(m,0,0,.75+.09*sin(time*2.8),0,0,time*.35),.51,'gold','light')
   return
  }
  const travel=h.move||0,step=travel*sin(h.walk||0)
  const heading=mageHeading(s),aimed=heading!=null
  const facing=plan?-1:clamp(A*sin(h.aim)+B*cos(h.aim),-1,1)
  const turn=heading??-Math.atan2(B,A)-(.265+travel*.48)*facing
  const cast=h.wind?clamp((s.t-h.wind.from)/Math.max(dt,h.wind.end-h.wind.from)):0
  const lift=h.wind?.29+.69*sin(cast*PI*.5):clamp((h.wave||0)/.38)
  const root=at(h.x,h.y,.02,turn,p.lean)
  const body=gown(root,id,time,travel,step)
  const yaw=aimed?0:p.yaw-.084*facing+.034*sin(time*1.64)
  const pitch=aimed?-.17:p.nod-.435
  const head=joint(body,0,-.056,.692+.04*lift,yaw,pitch-.08*lift,.029*cos(time*1.919)+step*.031)
  const [left,right]=arms(body,id,lift,time,step,p)
  source=left
  if(id!=='oath'){
   features(head,id,time,S>25,p.rest)
   tresses(head,id,time,travel)
  }
  if(id==='mage'){
   chapeau(head,time)
   wand(left,time,lift,aimed)
   const orb=joint(right,0,-.19,.163+.22*lift+.064*cos(2*time),time)
   jewel(orb,.201,.32,'glow')
   arcModel(joint(orb,0,0,0,0,.35),.168,.035,'gold',8)
  }else kit[id](head,body,left,right,time,lift,h.unsealed,p)
  keepsake(id,p,right,left,body,time)
  for(const z of h.zones)if(z.k==='swarm')for(let i=0;i<z.p.count;i++){
   const q=Heroes.drone(z,i,s.t)
   brassBee(at(q.x,q.y,q.z,-2.1*(s.t-z.at)-i*TAU/z.p.count),s.t)
  }
 }
 function bulwark(head,body,left,right,t,lift,open,p){
  for(let i=-3;i<=3;i++){
   const u=joint(head,.146*i,.05,.424,-i*.4,.46,.212*i+.17)
   loft(u,[[-.31,.21,.19],[.06,.185,.18],[.42-.05*Math.abs(i),.02,.014,.055,.12]],6,'copper')
  }
  for(const j of [-1,1]){
   const plate=joint(body,j*.431,-.033,.097,0,.015,-j*.31)
   profile(plate,.622,.698,.41,'gold',[[-.43,.41],[.01,.53],[.49,.224]],8)
   disc(joint(plate,0,0,-.135),.695,.707,.138,'white',8,.74,.67)
  }
  const shield=joint(left,-.064,-.229,.049,-.47,-.395-lift*.14,.056)
  for(const [w,off,c] of [[1.13,0,'gold'],[1.02,-.081,'red'],[.795,-.114,'dark']]){
   const base=joint(shield,0,off,0)
   loft(base,[[-w*.69,.031,.064],[-w*.397,w*.388,.084],[w*.37,w*.52,.092],[w*.56,w*.3,.086],[w*.61,.056,.074]],8,c)
  }
  compass(joint(shield,0,-.262,.07),.312,'gold','red')
  for(const j of [-1,1])jewel(joint(shield,j*.32,-.168,.35),.065,.141,'white')
  const hammer=joint(right,.066,0,0,0,-.027,.24+lift*.52-.81*p.k-.84*p.knock)
  disc(hammer,.114,.114,1.452,'dark',7)
  const headpiece=joint(hammer,0,0,.655,.51)
  box(headpiece,.812,.466,.413,'gold',.9,.7)
  for(const j of [-1,1])box(joint(headpiece,j*.317,0,0),.207,.505,.482,'metal')
  jewel(joint(headpiece,0,-.235,0),.168,.252,'red')
 }
 function longbow(head,body,left,right,t,lift){
  const hood=joint(head,0,.231,.148)
  loft(hood,[[-.486,.525,.459],[-.181,.652,.534],[.154,.639,.584],[.389,.538,.505],[.541,.097,.098,0,.425]],12,'teal')
  for(const j of [-1,1]){
   const edge=joint(head,.413*j,-.235,.19,-j*.62,.21,-j*.61)
   disc(edge,.22,.251,.782,'pine',8,1.13,.47)
   disc(joint(edge,0,-.126,0),.041,.052,.784,'gold',5,1,0)
  }
  const brooch=joint(head,.421,-.325,.21,-.36)
  for(let i=0;i<2;i++)plume(joint(brooch,0,.052*i,0,0,.526,.34+i*.34),.922-i*.091,.251,'white')
  compass(joint(brooch,0,-.071,0),.171)
  const bow=joint(left,-.106,-.148,.085,-.25,-.273,.16-lift*.42)
  source=bow
  const string=joint(bow,.17,0,0)
  for(const j of [-1,1]){
   let grip=joint(bow,0,0,0,0,0,j<0?PI:0)
   for(let i=0;i<4;i++){
    const u=joint(grip,0,0,0,0,0,[-.49,.81,.39,.251][i]*j)
    disc(joint(u,0,0,.223/2),.117,.139,.271,i%2?'teal':'gold',6,.76,.48)
    grip=joint(u,0,0,.235)
   }
   jewel(joint(grip,0,0,.034),.102,.312,'glow')
   const angle=(j<0?PI:0)+j*(.065-.311*lift)
   box(joint(string,.025+.135*lift,0,j*.397,0,0,angle),.019,.033,.857,'white',1,0)
  }
  const arrow=joint(bow,.203,-.048,.048,0,0,-1.58)
  disc(arrow,.046,.046,1.43,'white',5,1,.28)
  jewel(joint(arrow,0,0,.722),.189,.363,'glow')
  for(let i=0;i<3;i++){
   const quiver=joint(body,.52+.08*i,.26,.39,.25,.23,.32)
   disc(quiver,.067,.067,1.18,'gold',5)
   jewel(joint(quiver,0,0,.551+.071*i),.141,.395,'teal')
  }
 }
 function diadem(head,body,left,right,t,lift){
  const band=joint(head,0,-.045,.31)
  disc(band,1.197,1.065,.081,'white',12,1,.371)
  for(let i=-3;i<=3;i++){
   const a=i*.493
   const tip=joint(band,.481*sin(a),-.447*cos(a),i%2?.215:.256,-a,0,.21*i)
   jewel(tip,i===0?.27:.203,i===0?.965:i%2?.583:.71,i%2?'white':'glass')
   jewel(joint(tip,0,-.095,-.13),.091,.226,'glow')
  }
  for(const j of [-1,1]){
   const hand=j>0?right:left
   for(let i=0;i<3;i++)oval(joint(body,(.275+.068*i)*j,-.254,.172-.066*i),.31,.251,.271,'hair',6,.33)
   jewel(joint(hand,0,-.08,.25+.071*sin(t*2),t,0,j*.31),.32,.673,'glow')
   for(let i=0;i<2;i++){
    const out=joint(body,j*(.889+.13*i),.26, .235+.41*i+.116*sin(t*2.84+i+j)+lift*.27,t*.64,0,j*.135)
    jewel(out,.237,i===0?.453:.645,'glass')
   }
  }
 }
 function machinist(head,body,left,right,t,lift){
  const bun=joint(head,-.285,.15,.631,.61)
  oval(bun,.81,.76,.64,'copper',10)
  disc(joint(bun,0,-.11,-.231),.571,.67,.129,'dark',8)
  const goggles=joint(head,0,-.035,.278,0,-.12,-.113)
  disc(goggles,1.14,1.07,.19,'bronze',12)
  for(const j of [-1,1]){
   const lens=joint(goggles,.225*j,-.44,.016,-.34*j,PI*.5)
   disc(lens,.48,.48,.136,'gold',10,1,.61)
   disc(joint(lens,0,0,.079),.359,.359,.056,'dark',10)
   disc(joint(lens,0,0,.104),.284,.284,.041,'teal',10,1,.47)
   disc(joint(lens,-.064,.064,.129),.102,.086,.016,'light',6,1,0)
   box(joint(head,.552*j,.003,-.017),.211,.44,.377,'gold',.71,.63)
  }
  const wrench=joint(left,0,0,0,0,0,-.35-.63*lift)
  box(wrench,.152,.147,1.21,'metal')
  const gear=joint(wrench,0,0,.617,-.22,1.27)
  shape(joint(gear,0,0,0,t*1.58),teeth,.857,.86,.16,'gold',.54)
  disc(joint(gear,0,0,.064),.469,.469,.071,'dark',8)
  disc(joint(gear,0,0,.117),.285,.285,.084,'glow',6)
  const gauntlet=joint(right,.051,0,0,0,1.22)
  disc(gauntlet,.49,.49,.381,'bronze',8)
  disc(joint(gauntlet,0,0,.212),.391,.391,.116,'gold',8)
  disc(joint(gauntlet,0,0,.271),.233,.233,.066,'glow',8)
 }
 function twin(head,body,left,right,t,lift,open,p){
  const tail=joint(head,.236,.188,.493,.21,.737,.21+.16*sin(t*3.51))
  loft(tail,[[-.21,.121,.122],[0,.184,.228],[.291,.27,.263,.017,.144],[.37,.214,.204,.181,.318],[.52,.014,.035,.796,.623]],8,'onyx')
  disc(tail,.562,.467,.141,'red',9,.75,.49)
  for(const j of [-1,1]){
   const wrap=joint(head,.51*j,.069,.19,-.26*j,0,j*.42)
   jewel(wrap,.091,.54,'gold')
   const toss=j>0?p.k:0
   const blade=joint(j<0?left:right,.127*j+.72*toss,-.122,.078+1.7*toss,0,-.07,j*(.613+.846*lift)+(toss?4*PI*p.u:0))
   if(toss>.14)arcModel(joint(blade,0,0,.34,0,PI/2),.81,.032,'red',14,6)
   box(joint(blade,0,0,.135),.463,.131,.115,'gold',.592,.55)
   loft(blade,[[.116,.118,.063],[.364,.152,.069],[.663,.088,.057],[1.076,.006,.005,.147*j]],6,'red')
   jewel(joint(blade,-.046*j,-.047,.513,0,0,j*.072),.079,.81,'white')
   jewel(joint(blade,0,0,-.292),.122,.197,'gold')
   const scarf=joint(body,-j*.203,.216,.192,0,-.481+.162*sin(t*4+j),-j*1.27)
   loft(scarf,[[-1.21,.024,.077,.189,-.129],[-.87,.227,.033,.076,-.118],[-.44,.194,.047,.105],[-.142,.189,.101]],6,'red')
  }
 }
 function oathkeeper(head,body,left,right,t,lift,open,p){
  const herald=open?'gold':'blue'
  loft(head,[[-.592,.231,.232],[-.431,.423,.342],[-.042,.55,.504],[.332,.531,.47],[.536,.211,.177]],12,'white')
  for(const j of [-1,1]){
   const v=joint(head,.225*j,-.441,-.063,-.463*j,0,-.25*j)
   box(v,.491,.087,.195,'dark',.856,.568)
   box(joint(v,0,-.063,.033),.432,.033,.046,open?'light':'ember',.94,0)
   box(joint(v,0,-.082,.122),.497,.048,.064,'gold',.97,.373)
   const edge=joint(head,j*.34,-.296,-.23,-j*.59,0,.21*j)
   box(edge,.06,.071,.466,'gold',1,.44)
   const crest=joint(head,j*.452,0,.038,j>0?0:PI)
   for(let i=0;i<3;i++)plume(joint(crest,.03*i,.065*i,-.06*i,0,.38,.31+i*.281),.813-.076*i,.277,'gold','white')
   const pad=joint(body,j*.448,0,.153,0,.23,-j*.28)
   disc(pad,.641,.597,.193,'white',8,.757)
   disc(joint(pad,0,0,-.088),.693,.603,.078,herald,8)
  }
  box(joint(head,0,-.475,-.11),.09,.081,.603,'gold',.81,.41)
  jewel(joint(head,0,-.522,.181),.262,.667,herald)
  arcModel(joint(head,0,.178,.823+.053*sin(t*1.91),0,.242),.688,.055,'gold',22)
  const blade=joint(open?left:right,.148*(open?-1:1),-.124,.12,0,-.22+.22*p.k,open?-.413-.212*lift:2.62+.52*p.k)
  jewel(joint(blade,0,0,.797),.372,1.956,open?'light':'blue')
  jewel(joint(blade,0,-.152,.706),.117,1.57,'gold')
  box(joint(blade,0,0,.138),.86,.171,.127,'gold',.93,.51)
  compass(joint(blade,0,-.194,.138),.232,herald)
 }
 const kit={guard:bulwark,ranger:longbow,frost:diadem,smith:machinist,shade:twin,oath:oathkeeper}
 function brassBee(m,t){
  oval(m,.396,.58,.345,'gold',7)
  disc(joint(m,0,0,0,0,PI*.5),.411,.354,.112,'dark',6)
  jewel(joint(m,0,-.281,0),.226,.224,'glow')
  for(const j of [-1,1])plume(joint(m,.14*j,0,.084,j>0?0:PI,-.06,1.25+.54*sin(44*t)),.513,.19,'hair')
 }
 return {model,pose,actions,jewel,plume,loft,compass,source:()=>source&&project(source[0],source[1],source[2])}
})()
