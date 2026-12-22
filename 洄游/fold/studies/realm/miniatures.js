'use strict'
// All themes share these world coordinates, the flight paths and the camera.
// Articulated display models only. No combat state is written by this study.
const seats=[[-4.21,1.72,1.44],[-.64,4.93,1.12],[-2.71,-4.29,1.17],[2.33,-1.57,1.08],[0,0,1.32],[.08,-5.22,.74],[3.42,2.52,1.19]]
const patrols=[[5.81,4.43,'ram'],[4.84,2.05,'split'],[6.64,2.34,'split'],[5.64,.46,'bud'],[6.9,.22,'bud'],[6.86,-1.67,'wing'],[5.41,-4.76,'nest'],[4.22,-5.33,'bud'],[6.35,-5.88,'bud']]
const idle=(n,t)=>[n[0]+.12*cos(t*1.4+n[1]),n[1]+.1*sin(t*1.2+n[0])]
function dress(family){palette=paints[family]}
function crest(m,t,scale=1){
  const r=scaled(m,scale)
  switch(which){
    case 0:
      crown(r,.54,.039,'edge',24)
      for(let j=0;j<12;j++){
        const v=joint(r,0,0,0,j*P/6)
        beam(v,[0,.49,0],[0,j%3?.6:.78,0],.069,'edge',.014)
      }
      break
    case 1:
      for(let i=0;i<9;i++){
        const v=joint(r,0,0,0,i*TAU/9)
        beam(v,[0,.48,0],[.082,.603,.156],.198,'bone',.66)
        beam(v,[.082,.603,.15],[.153,.454,.365+.076*sin(t*2.8)],.134,'edge',.02)
      }
      break
    case 2:
      post(r,0,.586,.142,'pitch')
      post(r,.085,.522,.051,'ember')
      post(r,.142,.456,.105,'pitch')
      for(let j=0;j<12;j++){
        const v=joint(r,0,0,0,j*P/6+t*.54)
        box(joint(v,0,.594,0),.145,.182,.201,'edge',.86)
      }
      break
    case 4:
      for(let i=0;i<15;i++){
        const a=joint(r,0,0,0,i*TAU/15+t*.27)
        oval(joint(a,0,.507,0),.232,.24,.177,i%3?'bone':'ember')
      }
      break
    case 3:
      for(let j=0;j<19;j++){
        const v=joint(r,0,0,0,.55+j*.29+P)
        const f=.05+.058*sin(j*P/18)
        box(joint(v,0,.593,0),.189,f,f,j%5?'edge':'ember')
      }
      for(let j=0;j<4;j++){
        const v=joint(r,0,0,0,j*Q+t*.43)
        gem(joint(v,0,.759,.047),.094,.213,'ember')
      }
  }
}
function drumBase(m,scale=1){
  const q=scaled(m,scale)
  foot(q,which)
  post(q,1,.611,.979,'pitch',.71)
  for(let i=0;i<8;i++){
    const v=joint(q,0,0,0,i*P/4)
    beam(v,[0,-.656,.347],[0,-.444,1.455],.235,'bone',.593)
    if(which===1){
      beam(v,[0,-.623,.36],[.3,-.745,.55],.22,'edge',.023)
      oval(joint(v,0,-.588,1.06),.216,.165,.195,'ember')
    }else if(which===2){
      box(joint(v,0,-.677,.95,0,-.174),.23,.125,.68,'pitch',.87)
      box(joint(v,0,-.746,1.02,0,-.174),.065,.03,.305,'ember')
    }else{
      gem(joint(v,0,-.656,.893,0,-.19),.089,.531,'ember')
      if(which===0)beam(v,[0,-.561,1.33],[0,-.614,1.872],.145,'edge',.055)
    }
  }
  post(q,1.449,.61,.124,'edge')
}
function heartStudy(t){
  const m=at(0,0,0)
  post(m,.098,1.035,.184,'pitch')
  post(m,.184,.939,.041,'ember')
  post(m,.259,.883,.109,'edge')
  post(m,.359,.726,.138,'pitch')
  const crownZ=1.41+.087*sin(t*1.8)
  for(let i=0;i<6;i++){
    const v=joint(m,0,0,0,i*P/3)
    beam(v,[0,-.66,.25],[.11,-.835,.73],.312,'bone',.588)
    beam(v,[.11,-.835,.73],[.11,-.77,1.12],.191,'edge',.038)
  }
  crest(joint(m,0,.226,crownZ+.13,0,Q),t,1.28)
  gem(joint(m,0,-.115,crownZ,t*.45),.936,1.467,'ember')
  gem(joint(m,0,-.445,crownZ,t*.45),.182,.691,'shine')
  if(which===1)oval(joint(m,0,-.551,crownZ),.157,.094,.617,'jet')
}
function bowStudy(m,t){
  drumBase(m)
  const pulse=1-(t/2.5)%1
  const rack=joint(m,0,0,1.996,1.87+.053*sin(t*2.51),.081)
  post(m,1.607,.477,.211,'pitch')
  post(m,1.71,.429,.106,'ember')
  box(joint(rack,0,-.273,0),1.13,.824,.553,'pitch',.82)
  for(const n of [-1,1]){
    const rail=joint(rack,n*.244,-.14*pulse**12,0)
    beam(rail,[0,-.32,0],[0,1.372,0],.26,'bone',.7)
    beam(rail,[0,.07,.127],[0,1.34,.127],.07,'ember')
    beam(rail,[0,1.13,0],[0,1.396,0],.286,'edge',.856)
    beam(rail,[0,1.395,0],[0,1.413,0],.16,'jet')
    beam(rack,[n*.13,0,-.12],[n*.899,.286,.165],.26,'bone',.78)
    beam(rack,[n*.899,.286,.165],[n*1.29,-.136,.372],.205,'edge',.02)
    beam(rack,[n*1.29,-.136,.372],[0,-.733,.239],.028,'ember')
  }
  crest(joint(rack,0,-.48,.213,0,Q),t,.62)
  gem(joint(rack,0,-.34,.283,t),.32,.614,'ember')
}
function bloomStudy(m,t){
  drumBase(m,.765)
  if(which===4){
    oval(joint(m,0,0,1.205),.772,.762,.604,'ember')
    const cap=joint(m,-.492,0,1.711+.05*sin(t*2.4),0,0,-.153)
    for(let j=0;j<10;j++){
      const spoke=joint(cap,0,0,0,j*TAU/10)
      oval(joint(spoke,0,.633,.17,0,-.46),.745,1.461,.37,j%2?'white':'edge')
      oval(joint(spoke,0,1.224,-.164),.158,.158,.204,'ember')
    }
    oval(joint(cap,0,0,.436),.836,.836,.456,'white')
    gem(joint(cap,0,0,.784),.29,.434,'ember')
    return
  }
  const top=joint(m,0,0,1.55+.076*sin(t*2.3))
  for(let j=0;j<7;j++){
    const p=joint(top,0,0,0,j*TAU/7+t*.159)
    const x=.536+.104*sin(t*1.76+j*.32)
    const leaf=joint(p,0,x,.044,0,-.71+.146*sin(t*1.76+j*.32))
    profile(leaf,.716,.348,1.577,'edge',[[-.5,.09],[0,.535],[.32,.34],[.54,0]])
    beam(leaf,[0,-.156,-.32],[0,-.149,.352],.096,'ember',.12)
    if(which===1)beam(leaf,[0,0,.43],[0,-.171,.894],.121,'tip',.04)
  }
  crest(joint(top,0,0,-.241),t,1.15)
  gem(joint(top,0,0,.548,t*.62),.641,1.239,'ember')
}
function bellStudy(m,t){
  drumBase(m,.885)
  const q=joint(m,0,0,1.872+.11*sin(t*2))
  post(q,-.3,.625,.133,'pitch')
  post(q,-.37,.605,.067,'ember')
  profile(q,1.12,1.16,.944,'bone',[[-.33,.54],[-.2,.44],[.25,.39],[.42,.244],[.5,0]])
  for(let j=0;j<6;j++){
    const a=joint(q,0,0,0,j*P/3)
    gem(joint(a,0,-.441,.027),.091,.455,'ember')
  }
  crest(joint(q,0,0,-.22,t*.37),t,1.44)
  gem(joint(q,0,0,.632,t),.257,.637,'ember')
}
function barrier(m){
  for(let j=-3;j<=3;j++){
    const p=joint(m,0,.436*j,0)
    const h=1.05+Math.abs(j)*.121
    post(p,h*.5,.243,h,'pitch',.72)
    post(p,h*.81,.212,.089,'ember')
    post(p,h,.218,.165,'bone')
    post(p,h+.185,.194,.245,'edge',which===2?.89:.035)
    if(which===1)beam(p,[.082,0,.65],[.58,0,1.33],.16,'bone',.03)
  }
}
function landFragments(){
  const rand=seeded(37+which)
  for(let j=0;j<33;j++){
    const angle=(j+rand()*.5)*TAU/33
    const r=7.45+rand()*1.925,[x,y]=polar(angle,r)
    if(Math.abs(y)<3.38||x>2.68&&y<6.94||x<-4.21&&y<0)continue
    if(Math.abs(x)<2.03&&y>0||x<-3&&y>0&&y<7.03)continue
    if(which===4||Math.abs(y)>7.64&&Math.abs(x)<1.69)continue
    const m=at(x,y,0,angle)
    const u=.59+rand()*.534
    if(which===0){
      if(j%4===0){
        post(m,.669,.257,1.24,'pitch',.91)
        post(m,.087,.413,.174,'metal',.89)
        post(m,1.34,.343,.159,'bone')
        post(m,1.62,.232,.534,'edge',.04)
      }
    }else if(which===1){
      for(let k=-1;k<=1;k++){
        const q=joint(m,.21*k,.32*k,0)
        beam(q,[0,0,0],[-.18,0,u*.68],.461,'pitch',.63)
        beam(q,[-.18,0,u*.68],[-.58,0,u*1.04],.296,'edge',.04)
      }
    }else if(which===2){
      box(joint(m,0,0,.134),.701,1.152,.308,'pitch')
      for(let i=-2;i<=2;i++)box(joint(m,0,i*.198,.306),.535,.074,.095,i?'metal':'ember')
    }else{
      for(let i=0;i<3;i++){
        const q=joint(m,.18*i,i*.311,.217+.072*i,0,.27*i,.42)
        gem(q,.267+u*.183,u*(.61+i*.392),'pitch')
        if(i===2)gem(joint(q,0,0,u*.568),.094,.26,'edge')
      }
    }
  }
}
function drawMiniatures(t){
  dress('rim')
  landFragments()
  const root=(n,a=0)=>at(seats[n][0],seats[n][1],0,a)
  dress('saw')
  const sawRoot=scaled(root(0,-.215),1.036)
  foot(sawRoot,which)
  if(which===4){
    post(sawRoot,1.325,.694,1.812,'bone',.514)
    post(sawRoot,2.216,.4,.254,'ember')
    for(let j=0;j<5;j++){
      const v=joint(sawRoot,0,0,0,j*TAU/5)
      beam(v,[0,-.354,1.833],[0,-.536,2.73],.295,'bone',.84)
      oval(joint(v,0,-.536,2.72),.282,.281,.266,'bone')
    }
    crest(joint(sawRoot,0,.13,2.69,0,Q),t,1.428)
    gem(joint(sawRoot,0,0,2.963,t),.636,1.226,'ember')
    gem(joint(sawRoot,0,-.562,1.46),.368,.728,'ember')
  }else [shrine,hunger,furnace,tide][which](sawRoot,t)
  for(let n=0;n<3;n++)blade(sawRoot,n,t*.62+1.03,t,which)
  dress('main')
  bowStudy(root(1),t)
  heartStudy(t)
  barrier(root(6,-.21))
  dress('ally')
  bloomStudy(root(2),t)
  bellStudy(root(3),t)
  for(let i=0;i<3;i++){
    const x=-5.38-.16*i+sin(t+i)*.09,y=-2.37-i*1.26
    blossom({x,y,open:.85,aim:t*.13,slot:i,flash:0},t)
  }
  dress('enemy')
  for(let i=0;i<patrols.length;i++){
    const p=patrols[i],[x,y]=idle(p,t),k=p[2],heading=1.28+Math.atan2(y,x)*.51
    const e={x,y,k,entry:0,roll:t,heading,id:i+3,flash:0,tier:0}
    foeModel(e,t,true)
    if(k==='nest'){
      const skull=joint(at(x,y,2.176,heading),0,0,.187*sin(t))
      for(let n=0;n<3;n++){
        const a=joint(skull,0,0,0,n*TAU/3+t*.37)
        beam(a,[0,.52,-.84],[0,1.31,.372],.258,'grape',.67)
        beam(a,[0,1.31,.372],[0,1.14,.841],.162,'glow',.011)
      }
      gem(joint(skull,0,0,.164,t*.33),.578,1.041,'glow')
      const face=at(x-.329,y-1.006,1.37,-.319)
      oval(face,1.18,.319,.755,'jet')
      for(let i=-1;i<=1;i++){
        gem(joint(face,.286*i,-.194,0,0,0,i*.207),.145,i?.362:.68,'glow')
      }
      for(let j=0;j<5;j++){
        const q=joint(at(x,y,.28),0,0,0,j*P/5-P*.4)
        beam(q,[0,-.874,.26],[.128,-1.196,1.159],.326,'grape',.015)
      }
    }else if(k!=='wing'){
      const q=at(x,y,k==='ram'?.826:.507,heading)
      for(const side of [-1,1])beam(q,[.144*side,.12,0],[.46*side,.344,.447],.187,'violet',.045)
    }
  }
  dress('hero')
  mistModels.hero()
  pilot({origin:'arc',hero:{x:seats[5][0],y:seats[5][1],aim:P,walk:t,move:0,wave:0}},t,true,1.125,1)
}
