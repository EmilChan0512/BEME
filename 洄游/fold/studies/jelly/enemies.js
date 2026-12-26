// The entry pulse, collision ellipsoid and hit response are based on the
// simulation radius. Everything below the face moves about the foot pivot.
const school={
  bud:[0xfa424d,0xb12050],seed:[0xff9d35,0xe8452a],split:[0xa566c8,0x653665],
  dart:[0xff8624,0xcd343c],wing:[0xce3f8e,0x7b2664],gale:[0x8848ab,0x41327a],
  ram:[0xe1323b,0x91253f],prism:[0x4e78d9,0x3e3079],siege:[0x9b4938,0x35253b],
  ward:[0x36a795,0x275b67],mender:[0xff939b,0xc04569],blink:[0xaa53cc,0x473279],
  nest:[0xce5b9d,0x633469],drum:[0xd45331,0x852b2b],crown:[red,berry],king:[0x722766,0x362046]
}
const hurtLight=new T.Color().setRGB(1.98,2.63,2.96), frozen=new T.Color(.48,1.42,2.41)
function scowl(b,angry=true){
  for(const d of sides){
    b.oval(.324*d,.046,.796,.128,.196,.088,ink,9,turn(-.24,d*.316))
    b.bead(.321*d-.042,.126,.873,.048,white,6)
    if(angry)b.oval(.348*d,.216,.769,.193,.051,.047,ink,8,turn(-.15,d*.25,d*.42))
    b.oval(.53*d,-.098,.692,.132,.069,.045,0xffaa75,7,turn(0,d*.54))
  }
  b.oval(0,-.148,.88,.099,.066,.065,berry,8)
}
function sprout(b,k,main,deep){
  const wing=k==='wing'||k==='gale'
  b.blob(0,0,-.015,.975,.895,.868,main,zero,12)
  b.oval(0,-.507,.368,.701,.377,.462,0xffcb9c,10)
  scowl(b,!['bud','seed','mender'].includes(k))
  // Keep a pair of bright spots readable on small bodies.
  b.oval(-.441,.622,.438,.145,.074,.052,0xffede0,8,turn(-.81,-.36,.34))
  b.oval(-.22,.711,.43,.062,.042,.045,0xffd9bd,6)
  if(k==='bud'||k==='seed'){
    b.oval(-.161,.826,-.024,.175,.348,.091,deep,9,turn(-.4,0,.62))
    b.oval(.154,.886,-.073,.143,.356,.106,melon,9,turn(-.32,0,-.5))
    b.band(0,.34,-.021,.878,.141,deep,14)
    b.star(0,.38,.836,.165,lemon,5)
  }else if(k==='dart'){
    for(const d of sides)b.oval(.847*d,.09,-.46,.254,.151,.616,deep,9,turn(-.28,-.26*d))
    b.pole([0,.485,.127],[0,.825,1.51],.226,lemon,.016)
    b.oval(0,.779,-.093,.172,.482,.304,deep,9,turn(-.646))
    for(const d of sides)b.pole([d*.21,.6,-.66],[d*.44,.899,-1.206],.159,cream,.026)
  }else if(wing){
    b.oval(0,.644,-.17,.596,.347,.621,deep,11)
    b.star(0,.608,.533,.303,lemon,4)
    b.pole([0,-.091,.834],[0,-.23,1.16],.183,gold,.015)
    for(const d of sides)b.oval(.33*d,.014,-.838,.167,.126,.63,deep,8,turn(.44,-d*.54))
  }else if(k==='ward'||k==='mender'){
    b.band(0,.49,-.034,.821,.347,cream)
    if(k==='ward'){
      b.cyl(0,1.1,0,.25,.53,lemon)
      b.band(0,1.456,0,.348,.133,gold)
    }else{
      b.box(0,.53,.79,.49,.143,.126,red)
      b.box(0,.53,.79,.151,.463,.127,red)
    }
  }else if(k==='siege'){
    for(const d of sides){
      b.pole([.643*d,-.356,-.731],[.686*d,.87,.88],.065,wood)
      b.pole([.686*d,.87,.88],[.686*d,1.137,1.218],.178,iron,.003,5)
    }
  }else if(k==='blink'||k==='prism'){
    for(let i=0;i<5;i++)b.jewel(.373*(i-2),.721-.07*Math.abs(i-2),0,.229,1.066,aqua,turn(0,0,(2-i)*.32))
    if(k==='prism')for(const d of sides)b.box(.858*d,0,.466,.257,1.233,.772,glass,.116,turn(0,d*.606))
  }else{
    for(let i=0;i<7;i++){
      const a=i*TAU/7
      b.oval(.686*sin(a),.46,.585*cos(a)-.319,.261,.591,.28,i%2?deep:melon,7,turn(.43,a))
    }
    b.jewel(0,.97,-.24,.226,.653,k==='split'?cream:lemon)
  }
}
function ramModel(b,main,deep){
  b.blob(0,.005,-.104,1.01,.824,.995,deep)
  b.blob(0,.22,-.136,1.043,.721,1.038,main)
  b.oval(0,-.202,.504,.718,.514,.517,ironDark,11)
  for(const d of sides){
    b.oval(d*.32,-.085,.985,.146,.118,.044,lemon,9,turn(0,d*.36,d*.25))
    b.pole([.602*d,.377,.238],[.943*d,.863,.946],.243,cream,.014)
    b.oval(.734*d,.388,-.406,.286,.186,.579,ironDark,9,turn(-.31,d*.347,d*.35))
    b.bead(.861*d,.417,-.38,.108,gold)
  }
  b.pole([0,.364,.627],[0,.513,1.084],.258,gold,.222)
  b.pole([0,.513,1.044],[0,.815,1.627],.227,cream,.016)
  for(let i=0;i<3;i++)b.jewel(0,.794-i*.038,.06-i*.319,.153,.548,spineColor)
}
const spineColor=0x712136
function roller(b,main,royal){
  b.place(0,0,0,turn(0,0,HPI),()=>{
    b.cyl(0,0,0,.884,1.555,wood,.884,14)
    for(let i=0;i<14;i++)b.place(0,0,0,turn(0,TAU*i/14),()=>{
      b.box(0,0,.877,.386,1.514,.139,i%2?main:royal?berry:oak,.042)
      if(i%2===0)b.pole([0,0,.944],[0,0,1.123],.151,royal?rim:iron,.038,6)
    })
    for(const d of sides){
      b.band(0,d*.619,0,.997,.221,ironDark)
      b.band(0,d*.719,0,1.008,.081,gold)
      b.cyl(0,d*.781,0,.761,.159,main)
      b.cyl(0,d*.856,0,.533,.099,ironDark)
      b.star(0,d*.914,0,.485,lemon,5,turn(-HPI*d))
    }
  })
}
function captain(b,k,main,deep){
  b.blob(0,0,0,.714,.653,.656,main)
  b.oval(0,-.133,.499,.542,.317,.249,ink,14)
  for(const d of sides){
    b.oval(d*.226,-.038,.738,.112,.081,.047,lemon,8,turn(0,.23*d,d*.37))
    b.pole([.265*d,-.19,.678],[.284*d,-.399,.815],.073,cream,.004)
    b.oval(d*.572,-.311,.34,.182,.209,.39,main)
  }
  b.band(0,.269,0,.666,.167,deep)
  b.band(0,.392,0,.643,.172,gold)
  for(let i=0;i<6;i++){
    b.place(0,0,0,turn(0,i*TAU/6),()=>{
      b.pole([0,.412,.471],[0,.863,.632],.221,lemon,.018,5)
      b.bead(0,.858,.627,.064,gold)
    })
  }
  b.jewel(0,.424,.627,.115,.362,red)
  if(k==='king')for(const d of sides){
    b.tube([[.6*d,.066,-.11],[.92*d,.07,-.19],[1.086*d,.484,-.166],[1.02*d,.895,-.263]],.119,rim)
    b.star(0,.967,0,.188,lemon)
  }
}
function visitor(e,time,s=null,pose=null){
  const k=e.k,rollerType=['drum','crown','king'].includes(k)
  const [main,dark]=school[k]||school.bud
  const wing=k==='wing'||k==='gale',ram=k==='ram'
  const flight=e.air??wing
  const t=s?.t||0,r=e.r||.4
  const phase=time*(wing?13:ram?8:10)+(e.id||0)*1.536
  const stride=sin(phase),bounce=flight?.066*sin(time*3.68+phase*.081):rollerType?0:.074*Math.abs(stride)
  const flatten=(e.land?.254*clamp(1-(t-e.land)/.23):0)+(e.stun>0?.087:0)
  const kick=e.kick
  const squash=flatten+(kick?.squash||0)+(!rollerType?.037*sin(phase):0)
  const scale=r*(1-.66*clamp((e.entry||0)/.28))
  const sway=e.shockUntil>t?.059*sin(phase*5):0
  const hue=e.flash>0||e.lit?hurtLight:e.iced||e.frostUntil>t?frozen:whiteTone
  const up=(e.z||0)+(flight?1.36:0)+(e.bob||0)+r*(1-flatten)+(kick?.z||0)
  const seat=pose||place(e.x+(kick?.x||0)+sway,e.y+(kick?.y||0),up+.04+bounce,0,
    kick?.pitch||0,e.flight?-(e.spin||0):kick?.roll||0)
  const facing=pose?0:-(e.heading||0)+(!rollerType?.065*stride:0)
  const base=child(seat,0,0,0,facing,.034-(ram?.15*(e.charge||0):0),0,
    v(scale*(1+.35*squash),scale*(1-squash),scale*(1+.41*squash)))
  if(rollerType){
    part(k+'/wheel',child(base,0,0,0,0,(e.roll||0)+(e.preview?.11*sin(time):0)),b=>roller(b,main,k!=='drum'),clay,hue)
    if(k!=='drum')part(k+'/captain',child(base,0,1.168+.075*stride,0,.032*stride,-.26),b=>captain(b,k,main,dark),jelly,hue)
  }else{
    part(k+'/body',child(base,0,0,0,0,ram?-.093:-.28),b=>ram?ramModel(b,main,dark):sprout(b,k,main,dark),jelly,hue)
    for(const d of sides){
      if(wing){
        part(k+'/wing'+d,child(base,.718*d,.19,0,0,0,d*(.33+stride*.77)),b=>{
          for(let i=0;i<3;i++)b.oval((.626-.119*i)*d,0,.22-.369*i,.834-.095*i,.134,.246,
            i?cream:main,9,turn(0,d*.36*i))
        },clay,hue)
      }else if(ram){
        part('ramGuard',child(base,.85*d,-.141,.35,-d*.15,.06*d*stride,0),b=>{
          b.oval(0,.019,.085,.247,.291,.529,deep)
          b.oval(0,.042,.082,.271,.239,.433,red)
          b.bead(.254,0,.13,.066,lemon)
        },jelly,hue)
        for(const leg of sides)part('ramleg',child(base,.646*d,-.501,.473*leg,0,d*leg*.56*stride,-.41*d),b=>{
          b.oval(0,-.084,0,.192,.387,.188,ironDark,8)
          b.bead(0,-.332,0,.19,wood)
        },clay,hue)
      }else{
        part(k+'/boot',child(base,.492*d,-.735,.068,0,d*stride*.71),b=>b.oval(0,0,0,.292,.24,.427,dark,7),clay,hue)
      }
    }
  }
}
