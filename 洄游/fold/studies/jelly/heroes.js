// Each hero wears a different colour and carries their original weapon.
// Hat, silhouette and carried tool distinguish each role even at board scale.
const uniforms={
  mage:  [0x1268bd,0x153568,0xff5249,0xffe7b4,0xffc294,aqua],
  guard: [0xd54726,0x612c34,0xf58d26,0x69372a,0xbc643e,0xffcf43],
  ranger:[0x099275,0x164447,0xf5a32b,0x723831,0xe28c5e,0xbafa6e],
  frost: [0x64cbe6,0x26509a,0xbaf9ff,0xe1f5fb,0xffcdaf,0x60f2ff],
  smith: [0xf19018,0x344050,0xdd3c2a,0xa63a23,0xf69455,0xffef63],
  shade: [0xbe275d,0x391f52,0xf74352,0x311d48,0xc36f58,0xff6191],
  oath:  [0x4557a5,0x1d284b,0xf1eeee,0xc49c65,0xe29a70,0xfbf5b6],
  arc:   [0x2184df,navy,0xff5945,0x84432e,0xf7ac75,aqua],
  forge: [0x7958b9,0x2a284e,0xff973b,0x372443,0xd68350,0xffbf66],
  swarm: [0x61ba46,0x12665c,0xffc33a,0xe58838,0xffbd85,0xdeff68]
}
function cap(b,id,u){
  const [coat,dark,scarf,hair,,spark]=u
  if(id==='mage'){
    // A turned-up brim with a curled, double-banded wizard cap.
    const brim=(h,r)=>lathe(36,a=>[r*cos(a),h+.14*cos(a*2+.3)+.065*sin(a),r*.84*sin(a)])
    b.loft(dark,[brim(.245,.52),brim(.225,.93),brim(.283,.95),brim(.33,.6)])
    b.loft(gold,[brim(.239,.944),brim(.262,.965),brim(.284,.942)],false)
    b.layers(coat,[[.225,.68,.569,.69],[.51,.57,.492],[.74,.454,.37,1.06,-.063,-.06],
      [.9,.327,.26,1.09,-.23,-.116],[.94,.212,.174,1.15,-.373,-.145],
      [.89,.025,.045,1.19,-.702,-.117]],22)
    b.layers(scarf,[[.309,.663,.563,.81],[.412,.642,.564],[.49,.605,.528]],20)
    b.layers(gold,[[.474,.616,.539],[.516,.593,.519]],20)
    b.oval(0,.419,.555,.208,.21,.055,gold,16)
    b.oval(0,.417,.59,.169,.16,.051,deep,14)
    b.star(0,.417,.639,.154,lemon,4)
    b.bead(-.714,.896,-.12,.107,gold)
    b.star(-.733,.722,-.108,.146,lemon)
    for(let i=0;i<3;i++)b.star(.22-i*.23,.636+i*.061,.412-i*.089,.052-i*.005,rim,4)
    for(let j=0;j<2;j++){
      const q=turn(-.39,.32,-.41-j*.55)
      b.oval(.544+j*.119,.626-j*.075,.086,.104,.379-j*.063,.066,j?0x30dedd:cream,10,q)
      b.pole([.438,.36,.19],[.728+j*.19,.925-j*.24,-.02],.019,rim,.005)
    }
  }else if(id==='guard'||id==='oath'){
    b.blob(0,.15,-.036,.612,.535,.558,dark)
    b.band(0,.172,0,.621,.136,gold,18)
    b.oval(0,.413,0,.081,.32,.54,lemon,14)
    for(const d of sides){
      b.oval(.507*d,-.037,.082,.144,.36,.298,gold,12)
      b.ring(.604*d,-.079,.059,.153,.037,honey,turn(0,0,HPI))
      if(id==='oath'){
        for(let i=0;i<3;i++)b.oval((.599+.106*i)*d,.46-.082*i,-.038-i*.123,.078,.379,.153,
          i?cream:gold,10,turn(-.43,.12,-d*(.51+.13*i)))
      }else{
        b.tube([[.51*d,.21,.12],[.778*d,.183,.161],[.846*d,.424,.153]],.104,rim)
        b.pole([.842*d,.38,.153],[.797*d,.687,.11],.113,cream,.011)
      }
    }
    b.star(0,.311,.511,.213,lemon,4)
    if(id==='oath'){
      b.oval(0,-.068,.417,.47,.406,.176,ironDark,16)
      for(const d of sides){
        b.box(.193*d,.014,.586,.296,.064,.056,spark,.016,turn(0,.15*d,.19*d))
        b.oval(.205*d,-.181,.498,.238,.28,.08,cream,10,turn(.13,.28*d,-.21*d))
      }
      b.box(0,-.045,.613,.093,.67,.087,gold,.028)
    }
  }else if(id==='smith'||id==='forge'){
    b.blob(0,.284,-.094,.596,.418,.529,coat)
    b.band(0,.287,0,.601,.174,wood,16)
    for(const d of sides){
      b.oval(.246*d,.267,.501,.215,.193,.085,dark,12)
      b.oval(.246*d,.277,.562,.174,.162,.062,sea,14)
      b.ring(.246*d,.268,.56,.175,.037,gold,turn(HPI))
      b.oval(.21*d-.035,.322,.62,.051,.031,.008,glass)
      b.oval(.529*d,.071,-.034,.136,.2,.189,gold)
    }
    b.pole([.403,.51,-.161],[.634,.883,-.22],.033,iron)
    b.bead(.64,.884,-.22,.123,scarf)
  }else if(id==='frost'||id==='swarm'){
    b.band(0,.238,0,.539,.139,coat)
    for(let i=-2;i<=2;i++){
      const a=i*.58,h=1.02-.227*Math.abs(i)
      if(id==='frost')b.jewel(.54*sin(a),.38,.514*cos(a),.15,h,Math.abs(i)%2?spark:cream,turn(0,0,-a*.68))
      else b.oval(.48*sin(a),.357,.36*cos(a),.196,.388,.144,i%2?lemon:0xffffcf,10,turn(0,0,-a))
    }
    b.oval(0,.296,.556,.193,.187,.085,gold)
    b.star(0,.312,.643,.154,white,6)
  }else{
    b.blob(0,.214,-.071,.622,.401,.552,coat)
    b.band(0,.183,0,.601,.138,scarf)
    for(const d of sides)b.oval(.472*d,.571,-.145,.131,.413,.059,
      d<0?cream:spark,10,turn(-.43,.21,-.62*d))
    b.oval(.457,.207,.273,.175,.182,.141,gold)
    b.star(.452,.222,.414,.132,cream,4)
    if(id==='shade'){
      b.oval(0,-.294,.391,.443,.202,.181,dark,14)
      b.band(0,-.369,.019,.519,.127,scarf)
    }
  }
}
function heroHead(b,id,u,headwear=cap){
  const [coat,dark,scarf,hair,skin]=u
  b.blob(0,.015,-.117,.575,.548,.501,hair)
  b.blob(0,-.037,.068,.538,.492,.489,skin,zero,20)
  for(const d of sides){
    b.blob(d*.5,-.098,.011,.105,.124,.086,skin)
    b.ring(d*.545,-.226,.027,.066,.017,lemon,turn(HPI),9)
    b.oval(d*.434,.034,.294,.101,.269,.119,hair,10,turn(.08,.07,d*.206))
    b.oval(d*.297,-.164,.457,.087,.048,.02,0xff7c64,9,turn(0,.47*d))
    b.oval(d*.18,.105,.529,.079,.018,.012,dark,8,turn(0,d*.32,d*.17))
  }
  for(let i=-2;i<=2;i++){
    const a=i*.358
    b.oval(.478*sin(a),.26+.032*Math.abs(i),.47*cos(a),.139,.164+.055*(i%2),.089,hair,
      12,turn(.093,a,.38))
  }
  b.tube([[-.071,-.174,.541],[0,-.202,.546],[.071,-.174,.541]],.015,cocoa,5)
  if(id==='guard'){
    for(let i=-2;i<=2;i++)b.oval(.136*i,-.331,.31-.033*i*i,.147,.203,.153,hair)
    b.oval(0,-.131,.565,.086,.067,.064,0xff8753)
  }
  headwear(b,id,u)
}
function heroBody(b,id,u){
  const [coat,dark,scarf,,skin,spark]=u
  b.layers(coat,[[.297,.362,.29,.63],[.39,.395,.337,.87],[.623,.276,.235],
    [.857,.344,.257],[.995,.291,.241]],16)
  b.cyl(0,.952,.02,.253,.21,skin)
  b.box(0,.713,.242,.167,.481,.073,cream,.024)
  for(const d of sides){
    b.oval(d*.17,.812,.21,.069,.183,.065,dark,9,turn(.12,0,-d*.387))
    b.oval(d*.343,.899,0,.15,.092,.208,gold,12)
    for(const y of [.665,.77])b.bead(d*.106,y,.268,.032,lemon)
  }
  b.band(0,.567,0,.342,.111,wood)
  b.box(0,.564,.333,.168,.116,.045,gold,.024)
  b.box(0,.564,.367,.084,.055,.022,dark,.012)
  b.band(0,.978,0,.355,.168,scarf,18)
  b.star(0,.954,.358,.111,rim,4)
  b.bead(0,.948,.394,.048,spark)
  b.ring(0,.39,0,.356,.024,lemon)
}
function wand(b,id,u){
  const [coat,dark,scarf,,,spark]=u
  if(id==='guard'||id==='smith'||id==='forge'){
    b.cyl(0,.21,0,.048,1.14,wood)
    b.box(0,.787,0,.627,.37,.362,iron,.062)
    for(const d of sides){
      b.box(d*.274,.785,0,.106,.42,.417,gold,.034)
      b.bead(d*.265,.783,.214,.039,lemon)
    }
    b.star(0,.785,.19,.167,spark,4)
  }else if(id==='oath'||id==='shade'){
    b.cyl(0,0,0,.052,.614,dark)
    b.box(0,.236,0,.534,.078,.102,gold,.025)
    b.jewel(0,id==='shade'?.634:.867,0,.134,id==='shade'?1.14:1.78,cream,zero,4)
    b.pole([0,.35,.094],[0,.981,.033],.034,spark,.01)
    b.star(0,.257,.12,.122,lemon,4)
  }else if(id==='ranger'){
    const path=[[-.24,-.83,.06],[.074,-.48,0],[0,0,0],[.074,.48,0],[-.24,.83,.06]]
    b.tube(path,.057,gold)
    b.pole(path[0],path[4],.013,cream)
    b.pole([-.28,.04,.08],[.46,.04,.08],.025,wood)
    b.pole([.44,.04,.08],[.681,.04,.08],.083,lemon,.001,4)
  }else{
    b.cyl(0,-.134,0,.047,1.758,wood,.052)
    b.cyl(0,-.073,0,.051,1.208,sea)
    for(const y of [-.964,-.57,.467,.61])b.band(0,y,0,.083,.082,gold,10)
    b.ring(0,.934,0,.298,.054,gold,turn(HPI))
    for(const d of sides)b.oval(d*.313,1.02,0,.084,.205,.046,cream,10,turn(0,0,-d*.53))
    b.bead(0,.933,0,.169,spark,12)
    b.star(0,.926,.163,.127,white,id==='frost'?6:4)
    b.star(0,1.262,0,.131,lemon,4)
  }
}
let wandTip
function hand(){return wandTip?{x:wandTip.x,y:-wandTip.z,z:wandTip.y}:null}
function champion(id,base,time,{stride=0,lift=0,effort=0,rest=false,look=0,aiming=false}={}){
  const u=uniforms[id], [coat,dark,scarf,hair,skin,spark]=u
  const breath=.031*sin(time*3.35),sway=(aiming?.007:.046)*sin(time*2.51)
  const body=child(base,0,breath+.06*Math.abs(stride),0,aiming?0:stride*.12-lift*.118,effort,rest?.09:-lift*.084)
  for(const d of sides){
    const foot=child(base,d*.179,.42,0,d*.16,d*.6*stride)
    part('boot',foot,b=>{
      b.cyl(0,-.149,0,.124,.322,navy)
      b.cyl(0,-.253,0,.128,.194,wood)
      b.band(0,-.181,0,.142,.065,honey)
      b.oval(0,-.347,.068,.141,.109,.193,cocoa)
    })
  }
  part(id+'/tunic',body,b=>heroBody(b,id,u))
  const head=child(body,0,1.479+.034*lift,.034,look+sway,rest?.158:-.31-.049*lift+.03*sin(time*2.41),-.024+sway*.66)
  part(id+'/head',head,b=>heroHead(b,id,u))
  const blink=rest?.11:1-.96*Math.pow(Math.max(0,cos(time*1.91+1.34)),150)
  if(id!=='oath')part('eyes',child(head,0,-.048,.529,0,0,0,v(1,blink,1)),b=>{
    for(const d of sides){
      b.oval(d*.183,0,0,.062,.096,.034,ink,11,turn(0,.315*d))
      b.oval(d*.183-.013,.039,.032,.019,.023,.008,white)
    }
  },jelly)
  if(!['oath','guard'].includes(id))for(const d of sides){
    const q=child(head,d*.419,-.076,-.112,0,.106*sin(time*3+d)-.24-stride*.27,d*(.1+.039*sin(time*3.41)))
    part(id+'/curl',q,b=>{
      b.blob(0,-.236,0,.151,.359,.17,hair)
      b.band(0,-.421,0,.148,.066,gold)
      b.oval(0,-.604,-.022,.121,.188,.136,hair)
    })
  }
  for(const d of sides){
    const waving=d===-1
    const shoulder=child(body,d*.313, .861,0,.117*d,-.24+(waving?-lift*1.18:.38*stride),d*(.316+lift*.13))
    part(id+'/arm',shoulder,b=>{
      b.pole([0,0,0],[0,-.33,.067],.114,coat,.153,12)
      b.oval(0,-.322,.069,.16,.099,.154,dark)
      b.band(0,-.35,.08,.156,.051,gold)
      b.blob(0,-.418,.112,.12,.139,.12,skin)
    })
    const hand=child(shoulder,0,-.43,.221,0,waving?lift*1.43+.287:.2,waving?.619:d*.45)
    if(waving){
      const height=id==='ranger'?.06:id==='shade'?.99:id==='oath'?1.27:.93
      wandTip=v(0,height,0).applyMatrix4(hand)
    }
    if(waving||id==='shade')part(id+'/tool',hand,b=>wand(b,id,u))
    if(!waving&&id==='guard')part('buckler',hand,b=>{
      b.oval(0,0,0,.438,.493,.127,dark,14)
      b.ring(0,0,.078,.393,.062,gold,turn(HPI))
      b.crest(0,0,.127,.36,rim)
    })
  }
  // Two tails have different delays. Both hinge behind the collar.
  for(const d of sides)part(id+'/tie',child(body,.043*d,.944,-.269,.58*d,
    -.23-.16*cos(time*3.7+d)+.26*stride,d*.28),b=>{
    b.box(0,-.119,-.301,.164,.062,.701,scarf,.027,turn(-.31))
    b.box(0,-.207,-.561,.17,.07,.083,cream,.02,turn(-.31))
  })
}
function hero(s,time,close=false){
  const h=s.hero,id=h.role||s.origin||'arc'
  if(h.role&&!h.hp){
    part('resurrecting',atUnit(h,.572+.09*sin(time*2),time),b=>{
      b.ring(0,0,0,.438,.048,gold,turn(HPI))
      b.star(0,0,0,.331,lemon,4)
    });return
  }
  const moving=h.move||0,track=h.track
  let yaw=view.yaw-.31
  if(s.phase==='fight'&&!close){
    if(track&&dist(track,h)>.001&&!moving)yaw=Math.atan2(track.x-h.x,h.y-track.y)
    else if(moving||h.acted||!h.role)yaw=PI-h.aim
  }
  const cast=h.wind?.progress||0
  const waiting=s.phase==='plan'||close
  const f=waiting&&!quiet.matches?Math.max(0,sin(time*1.49-1.7))**5:0
  const lift=h.wind?.24+.74*sin(cast*HPI):Math.max(.54*f,clamp((h.wave||0)/.38))
  const fatigue=s.phase==='limit'||s.phase==='won'&&h.hp<h.max*.32
  const k=h.role?1.055:.95
  champion(id,atUnit(h,.06,yaw,0,0,k),time,{
    stride:moving*sin(h.walk||0),lift,rest:fatigue,look:waiting?.29*f:0,
    aiming:s.phase==='fight'&&!close&&!moving&&!!(track||h.wave),
    effort:fatigue?.29+.079*sin(6*time):s.phase==='won'?.23*Math.max(0,sin(3*time)):-.11*lift
  })
  for(const q of h.drones)drone(atUnit(q,0,time*2),time)
}
