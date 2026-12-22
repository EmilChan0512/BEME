'use strict'
// Same footprint, chamber, revolving blade sockets and attack silhouette.
const studies=[
  ['葬钟','骨瓷尖拱 · 猩红圣印','f2d6ae','7b2824','ff331e',
   'fff5df e9d6b4 9d8167 564031 241a19','ebc694 b4926a 77513c 402820 190f11','ffead6 ff9280 ff3022 cd1011 620012'],
  ['饥瞳','活体肌腱 · 脉动复眼','ffaaa0','90222a','ff2632',
   'f8b5a1 d66a5e 8e2b31 410c17 17060c','ffeacf f6cbaa ce8c75 774336 351928','fffddb ffac72 ff492a f11c15 941025'],
  ['灰炉','焦黑铸铁 · 余烬炉心','ffc586','984616','ff711c',
   'c9c2b9 887a6f 453c37 2b2524 0a0909','ffd29d d1854f 964420 512710 22150f','fffde4 ffffbd ffc75b ff6a10 dc2604'],
  ['溺月','风化黑岩 · 幽蓝魂火','b6edee','225669','47e9ff',
   '9fcdda 6494a9 324659 162230 0c101a','d5f7fa 96def2 408797 285062 0e202a','ffffff e6ffff 9dfaff 29e1ff 007292']
].map(([name,caption,tint,haze,light,ivory,trim,fire],i)=>{
  const tones={bone:ivory.split(' '),edge:trim.split(' '),ember:fire.split(' '),
    pitch:(i===1?'ca7075 78343c 41151c 210e13 11080e':i===3?'668ca6 344658 0e202b 091019 050810':i===2?'675b54 362e2b 191819 110f0d 070609':'998879 4f413b 2d2622 151312 090708').split(' '),
    jet:['383332','171316','100c0c','090607','060405'],shine:fire.split(' ').slice(0,2).concat(Array(3).fill(fire.split(' ')[1])),
    tip:i===3?['e3fcff','ade9f8','92b1c8','344c63','1c2d43']:['fffbea','ffe8c6','d4b08b','88614b','322228']}
  return {name,caption,tint,haze,light,cloud:true,tones,marks:{},ink:'090909',soft:'080808',floor:'111111',seam:'080808',shadow:'090909'}
})
const P=Math.PI,Q=P/2
function post(m,z,r,h,c,top=1,n=12){disc(joint(m,0,0,z),r*2,r*2,h,c,n,top)}
function beam(m,a,b,r,c,tip=1,n=8){
  const [x,y,z]=b.map((v,i)=>v-a[i]),l=Math.hypot(x,y,z)
  if(!l)return
  disc(joint(m,a[0]+x*.5,a[1]+y*.5,a[2]+z*.5,Math.atan2(-x,-y),Math.acos(clamp(z/l,-1,1))),r,r,l,c,n,tip)
}
function crown(m,r,h,c,n=28){
  for(let j=0;j<n;j++){
    const q=joint(m,0,0,0,TAU*j/n)
    disc(joint(q,0,r,0,0,0,Q),h,h,2.02*r*Math.tan(P/n),c,7)
  }
}
function gem(m,w,h,c){
  profile(m,w,w,h,c,[[-.56,0],[-.05,.48],[.06,.5],[.56,0]],6)
}
function blade(root,i,u,t,idx){
  const a=TAU*i/3+u
  const h=.66+.113*sin(t*2.26+i*3.7)
  const arm=joint(root,0,0,h,a)
  const wheel=joint(arm,0,1.54,0,-.28,-1.17+.2*sin(a+t),.23)
  const m=joint(wheel,0,0,0,-t*2.03)
  post(m,0,.317,.09,idx===1?'pitch':'bone')
  for(let j=0;j<11;j++){
    const b=joint(m,0,0,0,j*TAU/11)
    beam(b,[0,.248,0],[.11,.416,0],.126,idx===1?'edge':'bone',.05,5)
  }
  for(const j of [1,-1]){
    post(m,.059*j,.224,.034,'pitch')
    post(m,.08*j,.126,.032,'edge')
    post(m,.1*j,.072,.03,'ember')
  }
}
function foot(m,i){
  post(m,.08,.93,.16,'pitch',.94,8)
  post(m,.185,.834,.068,'edge',1,8)
  post(m,.293,.803,.159,'bone',.87,8)
  post(m,.44,.691,.22,'pitch',.99,8)
  post(m,.44,.711,.039,'ember',1,8)
  for(let j=0;j<8;j++){
    const a=joint(m,0,0,0,j*P/4)
    if(i!==1)box(joint(a,0,-.755,.215),.175,.245,.396,'pitch',.61)
    oval(joint(a,0,-.864,.19),.065,.071,.072,'edge')
  }
}
function shrine(m,t){
  post(m,1.29,.62,1.57,'pitch',.66)
  post(m,2,.472,.26,'bone',1.19)
  post(m,2.115,.592,.059,'edge')
  post(m,2.2,.521,.12,'pitch',.86)
  for(let j=0;j<8;j++){
    const q=joint(m,0,0,0,j*P/4)
    beam(q,[0,-.736,.31],[0,-.475,2.07],.205,'bone',.57)
    beam(q,[0,-.818,.31],[0,-.521,1.92],.061,'edge',.4)
    const r=joint(q,0,0,0,P/8)
    beam(r,[0,-.574,.61],[0,-.434,1.79],.049,'ember')
    for(const n of [-1,1]){
      beam(r,[n*.168,-.479,1.45],[0,-.476,1.88],.087,'bone',.64)
      beam(r,[n*.174,-.579,.48],[n*.168,-.479,1.45],.087,'bone')
    }
    const high=j%2?.39:.76
    beam(q,[0,-.51,1.97],[0,-.55,2.35+high],.202,'bone',.023)
    disc(joint(q,0,-.52,2.26),.216,.216,.09,'edge')
    if(j%2===0)gem(joint(q,0,-.551,2.37+high),.092,.197,'edge')
  }
  // Red glass reliquary under a pierced spire.
  post(m,2.57,.255,.75,'ember',.66)
  for(let i=0;i<5;i++){
    const q=joint(m,0,0,0,i*TAU/5)
    beam(q,[0,-.342,2.13],[0,-.17,2.94],.087,'edge')
    beam(q,[0,-.17,2.87],[0,0,3.54],.132,'bone',.01)
  }
  post(m,2.934,.245,.114,'pitch',.93)
  post(m,3.002,.216,.046,'edge')
  beam(m,[-.19,0,3.342],[.19,0,3.342],.048,'edge')
  const dial=joint(m,0,-.675,1.56,0,Q-.11)
  post(dial,0,.294,.115,'edge',.93)
  post(dial,.068,.23,.044,'jet')
  gem(joint(dial,0,0,.126,0,Q),.158,.389,'ember')
  for(let j=0;j<12;j++){
    const a=joint(dial,0,0,0,j*P/6)
    box(joint(a,0,.246,.065),.02,.063,.034,'tip')
  }
  const halo=joint(m,0,.365,2.643,0,Q)
  crown(halo,.88,.034,'edge',42)
  for(let j=0;j<36;j++){
    const b=joint(halo,0,0,0,j*TAU/36)
    beam(b,[0,.815,0],[0,j%3?.948:1.128,0],j%3?.024:.045,'edge',.07)
  }
}
function hunger(m,t){
  const breathe=sin(t*2.1),pulse=.97+.026*breathe
  profile(joint(m,0,0,1.35),1.18,1.18,2.1,'pitch',[[-.5,.62],[-.3,.45],[0,.43],[.32,.58],[.5,.11]])
  for(let j=0;j<10;j++){
    let r=joint(m,0,0,0,TAU*j/10),p=[.07,-1.08,.11]
    for(let n=0;n<8;n++){
      const v=n/7,x=[.17*sin(v*6+j),-(.54+.49*Math.exp(-v*7)+.09*sin(v*8+j)),.234+v*1.89]
      beam(r,p,x,.158+.045*sin(n*1.8+t),j%2?'bone':'pitch',1.21)
      p=x
    }
    for(let n=0;n<3;n++){
      const z=.59+.273*n
      beam(r,[0,-.53,z],[.14,-.67,z+.11],.136,'edge',.5)
      beam(r,[.14,-.67,z+.11],[.25,-.64,z+.243],.074,'edge',.01)
    }
  }
  const eye=joint(m,0,0,2.238+.04*breathe)
  oval(eye,1.69*pulse,1.48,1.64*pulse,'pitch')
  for(let i=0;i<4;i++){
    const q=joint(eye,0,0,0,i*Q)
    const b=joint(q,0,-.521,0)
    const lid=.94-.77*Math.pow(Math.max(0,cos(t*1.75+2)),58)
    oval(b,1.22,.6,1.05*lid,'edge')
    oval(joint(b,0,-.232,0),.783,.258,.9*lid,'ember')
    oval(joint(b,.069*sin(t),-.351,0),.195,.098,.697*lid,'jet')
    oval(joint(b,-.118,-.378,.147*lid),.124,.034,.124*lid,'shine')
    for(let n=0;n<24;n++){
      const z=(n/24)*TAU
      const u=joint(b,0,-.341,0,0,Q)
      beam(u,[.266*cos(z),.309*sin(z)*lid,0],[.331*cos(z),.364*sin(z)*lid,-.045],.019,n%3?'bone':'edge')
    }
    for(const j of [-1,1])for(let n=0;n<6;n++){
      const a=(n-2.5)*.196,h=.54-.87*a*a
      beam(b,[a,-.038,j*(h+.121)], [a,-.187,j*(h-.063)],.161,'bone',.83)
      beam(b,[a,-.211,j*h],[a*.9,-.303,j*(h-.177)],.106,'edge',.023)
    }
  }
  for(let i=0;i<7;i++){
    const q=joint(eye,0,0,0,i*TAU/7)
    const a=[.11,-.74,.53],b=[.127,-.66,.875+.095*sin(i+t)]
    beam(q,[0,-.672,.097],a,.284,'bone',.64)
    beam(q,a,b,.18,'edge',.67)
    beam(q,b,[.04,-.484,1.14+.121*sin(i+t)],.132,'edge',.01)
  }
}
function furnace(m,t){
  post(m,1.24,.623,1.65,'ember',.85)
  for(let j=0;j<10;j++){
    const q=joint(m,0,0,0,j*TAU/10)
    box(joint(q,0,-.555,1.24,0,-.054),.323,.235,1.73,'pitch',.92)
    box(joint(q,0,-.687,1.29),.219,.084,1.36,'bone',.88)
    for(const z of [.73,1.81])oval(joint(q,0,-.742,z),.087,.09,.087,'edge')
  }
  for(const z of [.58,1.12,1.94,2.19]){
    post(m,z,.777,.142,'pitch')
    post(m,z+.073,.769,.029,'edge')
  }
  const axle=joint(m,0,.132,2.57,0,Q)
  const rotor=joint(axle,0,0,0,t*.56)
  post(rotor,0,.715,.23,'bone')
  post(rotor,.13,.58,.056,'pitch')
  post(rotor,.161,.5,.042,'edge')
  post(rotor,.19,.46,.049,'jet')
  post(rotor,.235,.216,.081,'edge')
  post(rotor,.285,.175,.035,'ember')
  post(rotor,.333,.112,.066,'pitch')
  for(let i=0;i<16;i++){
    const q=joint(rotor,0,0,0,i*P/8)
    if(i%2===0)box(joint(q,0,.333,.22,.16),.071,.232,.026,'ember')
    box(joint(q,0,.76,0,.267),.177,.24,.15,'bone',.73)
    oval(joint(q,0,.636,.122),.061,.061,.072,'edge')
  }
  for(const j of [-1,1])for(let i=0;i<2;i++){
    const q=joint(m,(.669+.21*i)*j,.18-.259*i,2,0,0,j*-.091)
    const h=i?.777:1.13
    post(q,.31,.159,h,'pitch')
    for(const z of [.17,.31+h*.5])post(q,z,.181,.092,'bone')
    post(q,.36+h*.5,.133,.018,'ember')
    box(joint(m,.805*j,-.11,1.957),.366,.846,.46,'bone',.8)
  }
  const mouth=joint(m,0,-.66,1.713,0,Q)
  post(mouth,0,.54,.26,'pitch',1,8)
  post(mouth,.148,.496,.068,'edge',1,8)
  post(mouth,.194,.436,.055,'ember',1,8)
  for(let i=-2;i<=2;i++)box(joint(mouth,i*.155,0,.247),.071,.888-.071*i*i,.094,'pitch')
  for(const j of [-1,1]){
    const p=joint(m,j*.517,-.5,1.89)
    for(let i=0;i<10;i++){
      const f=i/9
      const link=joint(p,.41*j*sin(f*P),.45*f,-f*1.42,0,i%2?1.61:0,i%2?Q*.87:0)
      oval(link,.115,.107,.194,'edge')
    }
  }
}
function tide(m,t){
  post(m,1.3,.521,1.59,'pitch',.769)
  for(let i=0;i<9;i++){
    const q=joint(m,0,0,0,i*TAU/9)
    const lean=.132*sin(i*5)
    beam(q,[0,-.625,.3],[lean,-.407,1.96],.27,'bone',.42,5)
    beam(q,[-.083,-.625,.6],[lean-.086,-.46,1.84],.036,'ember',.75)
    const u=joint(q,lean,-.555,1.822+.074*sin(i+t),0,.226,lean)
    post(u,.039,.154,.798,'pitch',.17,5)
    gem(joint(q,0,-.7,1.186+.18*sin(i*2+t),0,lean),.108,.393,'edge')
  }
  const orb=joint(m,0,0,2.58+.065*sin(t*1.38))
  const flame=joint(orb,0,0,0,t*.708)
  gem(flame,.49,.903,'ember')
  for(let j=0;j<6;j++){
    const q=joint(flame,0,0,0,j*P/3)
    const size=.33+.153*sin(j*3.7+t)
    beam(q,[0,-.087,-.24],[.084,-size,.27+.29*cos(j*4+t)],.149,'ember',.015)
  }
  for(let j=0;j<2;j++){
    const moon=joint(orb,0,.112,0,0,Q+.21*j,j*1.55+t*.43)
    const radius=j?.936:.76
    for(let i=0;i<28;i++){
      if(j&&i%6===2)continue
      const a=i/27*P*1.628+P*.19
      const q=joint(moon,0,0,0,a)
      const w=j?.03:.026+Math.pow(sin(i*P/27),2)*.135
      box(joint(q,0,radius,0),radius*.198,w,w*1.24,j?'edge':'bone')
      if(!j||i%4===0)box(joint(q,0,radius-w*.54,0),radius*.201,.019,.025,'ember')
    }
  }
  for(let j=0;j<13;j++){
    const a=j*2.39+t*.207
    const q=joint(orb,0,0,0,a)
    gem(joint(q,0,-1.04-.199*cos(j*42.17),.72*sin(a*4),0,0,.47*sin(a)),.082+.047*sin(j),.152+.165*(j%2),'edge')
  }
}
function towerStudy(i,t){
  const m=at(0,0,0)
  foot(m,i)
  ;[shrine,hunger,furnace,tide][i](m,t)
  for(let n=0;n<3;n++)blade(m,n,t*.64+.46,t,i)
}
