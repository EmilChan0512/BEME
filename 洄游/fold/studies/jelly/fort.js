// Painted turrets on ivory bases. The barrel pivots sit above the rotating collars.
// Upgrades add physical courses, brass hoops and extra pennant stripes.
function foundation(b,k,level){
  const high=k==='rail'?1.36:k==='well'?.61:k==='bell'?.42:1
  const paint={rail:blue,mortar:0xd64630,well:cove,pod:0x18945d,bell:0x558873,saw:0x227cba}[k]
  b.band(0,.114,0,.958,.24,navy,12)
  b.band(0,.244,0,.882,.127,gold,12)
  b.cyl(0,.314+high*.333,0,.81,high*.675,cream,.55,12)
  b.band(0,.354+high*.25,0,.763,.176,paint,12)
  for(let i=0;i<8;i++)b.place(0,0,0,turn(0,i*PI/4),()=>{
    b.pole([0,.287,.768],[0,.34+high*.64,.556],.073,wood,.055,6)
    b.bead(0,.357,.783,.072,lemon)
  })
  b.band(0,.32+high*.61,0,.716,.213,paint,12)
  for(let i=1;i<level;i++){
    b.band(0,.363+high*.64+.13*i,0,.652,.188,navy)
    b.band(0,.392+high*.64+.13*i,0,.67,.069,gold)
  }
  const h=.507+high*.592+.13*(level-1)
  b.band(0,h-.087,0,.805,.114,wood)
  b.band(0,h,0,.853,.131,gold)
  b.band(0,h+.063,0,.746,.118,paint)
  for(let i=0;i<8;i++)b.bolt(.669*sin(i*PI/4),h+.12,.669*cos(i*PI/4))
  b.crest(0,.3+high*.34,.795,.255,cream,turn(-.25))
}
function turretHeight(k,l){
  return .507+({rail:1.36,well:.61,bell:.42}[k]||1)*.592+.13*(l-1)
}
function rotor(b){
  b.band(0,0,0,.377,.128,ironDark)
  for(let i=0;i<12;i++)b.place(0,0,0,turn(0,i*PI/6),()=>{
    b.box(.023,.006,.432,.128,.063,.194,i%2?glass:cream,.016,turn(0,.46))
  })
  b.cyl(0,0,0,.324,.163,sea)
  b.band(0,.095,0,.243,.067,gold)
  b.bolt(0,.136,0,.137,deep)
  b.bolt(0,.163,0,.07,lemon)
}
function ballista(p,t,kick){
  part('winch',p,b=>{
    b.box(0,0,-.075,1.128,.346,1.222,navy,.092)
    b.box(0,.123,-.074,.944,.258,1.397,blue,.062)
    b.box(0,.267,-.07,.147,.095,1.475,gold,.027)
    for(const d of sides){
      b.box(d*.534,.155,0,.147,.344,1.073,wood,.044)
      b.pole([d*.556,.148,-.22],[d*.698,.148,-.22],.19,gold,.211,12)
      b.bead(.7*d,.149,-.217,.118,ironDark)
      b.box(d*.318,.238,0,.213,.151,1.406,cream,.023)
      b.tube([[d*.08,.409,.497],[d*.633,.422,.67],[d*1.089,.417,.494],[d*1.339,.462,-.017]],.102,wood)
      b.tube([[d*.08,.494,.497],[d*.633,.515,.67],[d*1.089,.505,.494],[d*1.339,.539,-.017]],.036,honey)
      b.bead(d*1.338,.447,-.005,.135,gold)
      b.pole([d*1.34,.433,-.007],[0,.431,-.552],.021,cream)
    }
    b.star(0,.369,.624,.166,lemon,4,turn(-.42))
  })
  for(const d of sides){
    const recoil=(t.barrel===1?d<0:d>0)?kick:0
    part('boltSeat',child(p,d*.292,.403,-recoil*.35),b=>{
      b.pole([0,0,-.87],[0,0,.914],.068,ironDark)
      b.pole([0,0,.802],[0,0,1.357],.172,gold,.001,5)
      b.box(0,.047,-.674,.046,.235,.347,red,.018,turn(.23))
      b.box(0,0,-.681,.203,.056,.344,red)
    })
  }
}
function cannon(p,kick){
  part('carriage',p,b=>{
    b.box(0,-.054,0,1.16,.287,1.112,wood,.066)
    for(const d of sides){
      b.box(d*.497,.146,0,.176,.73,1.213,red,.077)
      b.pole([d*.52,.288,0],[d*.718,.288,0],.186,gold,.147,12)
      b.bead(d*.723,.279,0,.093,deep)
      for(const i of sides)b.pole([d*.457,-.057,.41*i],[d*.64,-.057,.41*i],.228,iron,.214,9)
    }
  })
  part('cannon',child(p,0,.272-kick*.13,-kick*.171,0,-.826+kick*.087),b=>{
    b.pole([0,0,-.52],[0,0,.978],.518,ironDark,.39,20)
    b.blob(0,0,-.47,.491,.486,.327,ironDark)
    for(const [z,r,c,w] of [[-.47,.536,gold,.155],[.219,.463,gold,.074],[.839,.469,iron,.23],[.974,.482,gold,.113]])
      b.pole([0,0,z-w/2],[0,0,z+w/2],r,c,r,20)
    b.pole([0,0,1.027],[0,0,1.048],.356,0x181725,.356,18)
    b.ring(0,0,1.047,.373,.026,lemon,turn(HPI))
    b.bead(0,0,-.844,.141,gold)
    b.star(0,.477,.004,.198,lemon,5,turn(-HPI))
  })
}
function chime(p,t,kick){
  part('belfry',p,b=>{
    for(const d of sides){
      b.cyl(.701*d,.58,0,.122,1.89,oak)
      for(const y of [.122,1.24])b.band(.701*d,y,0,.162,.14,gold)
    }
    b.box(0,1.495,0,1.996,.156,.534,navy,.035)
    b.cyl(0,1.672,0,.815,.352,sea,.196,8)
    b.bead(0,1.907,0,.129,lemon)
  })
  part('bell',child(p,0,1.461,0,0,0,sin(t*15)*(.07+kick*.39)),b=>{
    b.layers(gold,[[-1.107,.662],[-1.039,.656],[-.933,.526],[-.659,.441],[-.363,.41],[-.241,.314],[-.153,.059]],22)
    b.band(0,-.936,0,.548,.06,lemon)
    b.band(0,-.591,0,.451,.116,sea)
    b.crest(0,-.588,.441,.192,cream,turn(-.207))
    b.bead(0,-1.195,0,.161,iron)
  })
}
function drone(p,t){
  part('bee',p,b=>{
    b.blob(0,0,0,.226,.198,.27,gold)
    b.band(0,.037,0,.246,.086,deep,10)
    b.pole([0,0,.208],[0,0,.494],.102,navy,.01)
  },jelly)
  for(const d of sides)part('fin',child(p,.132*d,.111,0,0,0,(d<0?PI:0)+d*.794*sin(t*35)),
    b=>b.oval(.181,0,0,.246,.047,.153,cream))
}
function tower(t,s,time,picture=false){
  if(!picture&&(s.pile&&t.silent||t.wall&&!t.hp))return
  const k=t.k,l=t.l||1,mode=t.mode||''
  const kick=clamp((t.kick||0)/(k==='rail'?.123:.31))
  if(k==='wall'){
    const h=s.pile?t.height:1.29+.213*l
    const span=s.pile?s.field.half:1.316
    const shake=clamp(((t.rattle||0)-s.t)*4)
    const yaw=s.pile||t.face==='left'?0:HPI
    const root=atUnit(t,0,yaw,0,.068*shake*sin(54*s.t),v(1,h,span/1.5))
    const damaged=t.hp<t.max*.36
    part('barricade/'+l+'/'+mode+'/'+damaged,root,b=>{
      const paint=damaged?red:mode==='spring'?sea:mode==='echo'?0x7951ad:blue
      b.box(0,.102,0,.715,.196,3.215,wood,.04)
      for(let i=-3;i<=3;i++){
        b.box(0,.503,i*.442,.408,.913,.423,i%2?plank:honey,.04)
        b.box(0,.916,i*.442,.519,.165,.422,i%2?cream:paint,.036)
        for(const d of sides){
          b.pole([.19*d,.66,i*.442],[.246*d,.66,i*.442],.062,gold)
          b.pole([.19*d,.25,i*.442],[.246*d,.25,i*.442],.062,iron)
        }
      }
      for(const d of sides){
        b.box(0,.516,d*1.5,.693,.919,.263,navy,.036)
        b.box(0,.886,d*1.5,.72,.121,.31,gold,.026)
        b.box(.234*d,.443,0,.084,.136,3.054,paint,.018)
        b.box(.262*d,.811,0,.074,.082,3.119,gold,.022)
        b.place(.276*d,.516,0,turn(0,d*HPI),()=>{
          b.oval(0,0,0,.413,.318,.056,navy)
          b.crest(0,.02,.05,.304,lemon)
        })
      }
    })
    return
  }
  const root=atUnit(t,.044,0,0,0,t.silent?.77:1)
  const aim=(picture?.54:t.strikes||t.kick||!s.pile&&s.phase==='fight'?PI-t.aim:Math.atan2(-4,t.y-5)+.071*sin(time*1.45))
  const top=child(root,0,turretHeight(k,l)+.212,0,aim)
  part('base/'+k+'/'+l,root,b=>foundation(b,k,l))
  if(mode)part('fitting/'+mode,child(root,0,.589,.799),b=>{
    const which=t.branchIndex
    for(const d of sides)b.jewel(d*.292,0,0,.084,.232,which?0xc481ff:0x78ffff)
  })
  if(k==='rail')ballista(top,t,kick)
  if(k==='mortar')cannon(top,kick)
  if(k==='bell')chime(top,time,kick)
  if(k==='saw'){
    part('spindle',top,b=>{
      b.cyl(0,.186,0,.403,.328,navy)
      b.pole([0,.062,-.306],[0,.719,.086],.139,iron)
    })
    const bearing=child(top,0,.499,.106,0,-.884,0,1.61)
    part('rotor',child(bearing,0,0,0,time*(4+kick*7)),rotor)
  }
  if(k==='well'){
    const energy=clamp((t.charge||0)/8)
    part('compass',child(top,0,.523,0,time*.81,.415),b=>{
      b.ring(0,0,0,.827,.073,gold)
      b.ring(0,0,0,.664,.065,cove,turn(HPI))
      for(const d of sides)b.bead(.831*d,0,0,.107,lemon)
    })
    part('loot',child(top,0,.525+.103*sin(2.5*time),0,-time,0,0,.74+.52*energy),b=>b.jewel(0,0,0,.336,.826,aqua))
  }
  if(k==='pod'){
    part('flower',child(top,0,.067,0,time*.451),b=>{
      for(let i=0;i<8;i++)b.place(0,0,0,turn(0,i*PI/4),()=>{
        b.oval(0,.154,.483,.264,.136,.55,i%2?leaf:sea,10,turn(-.42))
        b.oval(0,.356,.374,.251,.171,.507,i%2?cream:0xff91a3,10,turn(-.697))
      })
    })
    part('pollen',child(top,0,.694+.14*sin(time*3)+.23*kick,0,time),b=>{
      b.blob(0,0,0,.382,.399,.384,lemon)
      b.star(0,0,.39,.219,white)
    },jelly)
    if(!picture)for(let i=0;i<3;i++){
      const point=t.petals[i]
      drone(atUnit(point,0,i*TAU/3+time),time+i)
    }
  }
}
function beacon(p,t,pain){
  part('beacon',p,b=>{
    b.band(0,.13,0,1.074,.26,navy,12)
    b.band(0,.258,0,1.038,.113,gold,12)
    b.cyl(0,.563,0,.938,.586,cream,.714,14)
    b.cyl(0,.598,0,.864,.167,blue,.812,14)
    b.band(0,.872,0,.979,.212,navy)
    b.band(0,.939,0,1.002,.071,gold)
    for(let i=0;i<8;i++)b.place(0,0,0,turn(0,i*PI/4),()=>{
      b.pole([0,.987,.84],[0,1.321,.994],.143,gold,.066)
      b.bead(0,1.341,.993,.091,lemon)
      b.oval(0,.513,.841,.102,.164,.058,wood,9,turn(-.32))
    })
    b.ring(0,.998,0,.636,.09,aqua)
  })
  const crown=child(p,0,2.046+.138*sin(t*2.31),0,.392*t)
  part('pearl',crown,b=>{
    b.jewel(0,0,0,.739,1.843,0x20bced,zero,8)
    for(let i=0;i<8;i++)b.place(0,0,0,turn(0,i*PI/4),()=>{
      b.pole([0,-.104,.73],[0,-.993,0],.02,0x80f4ff)
      b.pole([0,.477,.61],[0,.896,0],.022,glass)
      if(i%2===0)b.star(0,.101,.731,.173,white,4,turn(-.18))
    })
    b.star(0,1.135,0,.231,lemon,4)
  },jelly,pain?new T.Color(2,.43,.35):whiteTone)
  for(const d of sides)part('hoop',child(crown,0,0,0,d*1.24*t,d*.72),b=>{
    b.ring(0,0,0,1.059,.039,gold)
    for(const sign of sides){
      b.bead(1.058*sign,0,0,.104,lemon)
      b.jewel(0,0,1.046*sign,.091,.242,glass)
    }
  })
}
