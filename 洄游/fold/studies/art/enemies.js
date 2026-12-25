'use strict'
// Ash procession. The enclosing physics pass supplies squash, mass scaling,
// airborne rotation, wobble and landing, for preview and live models alike.
const Adversary=(()=>{
 const {jewel,loft}=Guardians, {strut}=Foundry
 const PI=Math.PI
 function bud(m,stride,lit,detail,small){
  // A glowing coal inside a pair of charred sepals.
  const shell=lit?'white':'rust',ember=lit?'light':'ember'
  const c=small?scaled(m,.718):m
  const face=joint(c,0,-.133,.031,0,-.36)
  disc(c,.67,.683,.462,lit?'bone':'ash',7,.79,.81)
  box(joint(face,0,-.152,.006),.502,.279,.312,'onyx',.824,.56)
  for(const d of [-1,1]){
   const shellHalf=joint(c,.135*d,.084,.132,0,.27,d*.25)
   disc(shellHalf,.397,.568,.367,shell,6,.59,.49)
   disc(joint(shellHalf,0,.065,.206,0,.59,d*.24),.187,.228,.408,shell,5,.035,.58)
   box(joint(face,.117*d,-.303,.038,0,0,d*-.28),.088,.042,.147,ember,.96,0)
   if(detail){
    const foot=joint(c,.233*d,-.067,-.174,0,d*.49*stride,-d*.24)
    box(joint(foot,0,0,-.036),.17,.245,.265,'ash',.747,.55)
    box(joint(foot,0,-.078,-.133),.205,.268,.108,shell,.88,.47)
   }
  }
  jewel(joint(c,0,-.128,.319,0,.26),.142,.226,ember,.31)
 }
 function ram(m,stride,lit,detail,charge){
  const shell=lit?'white':'rust',plate=lit?'bone':'ash'
  const skull=joint(m,0,-.431,.089,0,-.31+charge*.27)
  profile(joint(m,0,.094,0),1.21,1.347,1.049,plate,[[-.5,.224],[-.13,.49],[.23,.499],[.495,.25]],9)
  disc(joint(m,0,.213,.261,0,.22),1.205,1.136,.618,shell,7,.48,.61)
  for(const j of [-1,1]){
   const shoulder=joint(m,j*.49,.09,.237,j*.115,.374,j*.598)
   disc(shoulder,.41,.853,.42,shell,6,.772,.63)
   disc(joint(shoulder,0,0,.202),.353,.692,.071,'bronze',6,.77,.55)
   const horn=joint(skull,j*.432,-.137,.172,j*.14,.714,-j*.28)
   loft(horn,[[-.14,.167,.168],[.18,.211,.164],[.399,.134,.129,.139*j,-.019],[.625,.081,.071,.217*j,-.258],[.884,.01,.012,.183*j,-.447]],6,'bone')
   disc(joint(horn,0,0,.141),.447,.411,.131,'bronze',7,1,.51)
   for(const k of [-1,1]){
    const foot=joint(m,j*.362,k*.394,-.248,0,stride*.481*j*k,-j*.227)
    box(joint(foot,0,-.015,-.112),.305,.344,.469,plate,.759,.61)
    box(joint(foot,0,-.048,-.236),.321,.421,.165,shell,.734,.54)
   }
   if(detail)strut(m,[j*.378,.41,.19],[j*.405,-.37,.223],.066,'red')
  }
  box(skull,.775,.564,.751,'onyx',.866,.71)
  disc(joint(skull,0,0,.231),1,.815,.491,shell,6,.671,.67)
  for(const j of [-1,1]){
   box(joint(skull,j*.193,-.304,.003,0,0,-j*.36),.237,.046,.097,lit?'light':'ember',1,.08)
   jewel(joint(skull,j*.227,-.377,-.217,0,-.39,-j*.1),.182,.39,'bone')
  }
  const spike=joint(skull,0,-.212,.197,0,1.19+charge*.13)
  disc(spike,.351,.367,.54,'bronze',6,.65,.57)
  disc(joint(spike,0,0,.382),.265,.299,.61,'bone',6,.024,.61)
  for(let i=0;i<3;i++)jewel(joint(m,0,.08+i*.235,.571-i*.06,0,.324),.222,.415,'ash')
 }
 function wasp(m,stride,lit,detail,wing){
  const c=lit?'bone':wing?'rust':'red'
  const core=joint(m,0,-.061,0,0,-.33)
  jewel(joint(m,0,.145,.042,0,-1.36),.552,1.27,'ash')
  oval(core,.648,.73,.668,c,6,.656)
  box(joint(core,0,-.338,.015),.456,.121,.282,'onyx',1,.51)
  for(const d of [-1,1]){
   jewel(joint(core,.137*d,-.41,.036,0,0,-d*.316),.123,.224,'ember',.07)
   if(wing){
    const fin=joint(m,d*.187,.018,.119,0,0,-d*stride*.92)
    for(let i=0;i<3;i++){
     const tip=joint(fin,d*(.445-.072*i),-.073+i*.229,0,-d*(.083+i*.146),0,d*1.427)
     disc(tip,.134,.421,1.004-.15*i,i===0?'bone':i===1?c:'ash',5,.061,.58)
    }
    if(detail)jewel(joint(fin,.469*d,-.047,.094),.115,.213,'ember')
   }else{
    const blade=joint(m,d*.295,.121,.084,-.255*d,1.81)
    disc(blade,.182,.232,1.191,c,5,.03,.66)
    box(joint(m,d*.217,-.092,-.237,0,.72*stride*d),.177,.437,.256,'ash',.926,.51)
   }
  }
  if(!wing)jewel(joint(core,0,-.323,.194,0,1.13),.203,.892,'bone')
 }
 function reliquary(m,age,roll,lit,level){
  const armor=lit?'bone':'ash',trim=lit?'light':'rust'
  const body=scaled(m,level===2?1.54:level===1?1.253:1)
  const wheel=joint(body,0,0,0,0,roll,PI/2)
  disc(wheel,1.409,1.409,1.165,armor,12,1,.66)
  for(let i=0;i<10;i++){
   const block=joint(wheel,0,0,0,TAU*i/10)
   box(joint(block,0,.691,0),.364,.137,1.145,trim,.776,.53)
   box(joint(block,0,.755,0),.219,.112,.751,'ash',.842,.52)
  }
  for(const j of [-1,1]){
   const edge=joint(wheel,0,0,.574*j,0,j<0?PI:0)
   disc(edge,1.501,1.501,.167,level?'bronze':'rust',12,.95,.49)
   disc(joint(edge,0,0,.107),1.321,1.321,.188,armor,12,.731,.62)
   shape(joint(edge,0,0,.18),teeth,.953,.965,.124,'red',.59)
   disc(joint(edge,0,0,.251),.66,.66,.13,'onyx',8)
   jewel(joint(edge,0,0,.319),.391,.491,'ember')
   if(level){
    const plate=joint(body,.68*j,-.12,.531,0,.11,j*.146)
    box(plate,.463,1.164,.489,'ash',.61,.61)
    box(joint(plate,0,.04,.203),.384,1.209,.091,'bronze',.76,.54)
    for(let i=-1;i<=1;i++){
     const horn=joint(plate,0,i*.343,.411,0,i*.28,j*.23)
     jewel(horn,.294,i?.818:1.191,'bone')
    }
   }
  }
  if(level){
   const skull=joint(body,0,-.419,.785,0,-.192)
   disc(skull,1.233,.947,.648,'ash',8,.842,.72)
   for(const j of [-1,1]){
    box(joint(skull,.203*j,-.439,.068,0,.13,-.267*j),.296,.047,.106,'ember',1,.26)
    box(joint(skull,.384*j,-.212,.196,0,-.1,j*.386),.212,.485,.819,trim,.572,.51)
   }
   disc(joint(skull,0,0,.293),1.106,.85,.177,level===2?'gold':'red',8,1.13)
   if(level===2){
    const throne=joint(skull,0,.002,.622,age)
    for(let i=0;i<6;i++){
     const offset=joint(throne,0,0,0,i*TAU/6)
     jewel(joint(offset,0,.413,.178,0,-.25),.285,.746,'gold')
    }
    jewel(joint(throne,0,0,.527+.1*sin(age*3)),.387,.702,'ember')
   }
  }
 }
 const primary=new Set(['bud','seed','ram','drum','crown','king','wing','gale','dart'])
 function body(e,time,battle){
  const k=e.k
  if(!primary.has(k))return foeModel(e,time,battle)
  const lit=battle&&Impacts.lit(stage,e),step=sin(time*(k==='wing'?13:9)+e.id*1.79)
  const detail=e.r*S>11&&(!battle||stage.enemies.length<56)
  // PhysicsArt already moves the local pivot for custom radius and flight.
  const base=foe[k].r,scale=1-.66*clamp((e.entry||0)/.28)
  const air=k==='wing'?1.36:0
  const swivel=k==='king'||k==='crown'||k==='drum'
  const shift=swivel?.061:.052+step*.04
  const m=scaled(at(e.x,e.y,(base+shift)*scale+air,e.heading+(swivel?0:.061*step)),scale)
  if(k==='bud'||k==='seed')bud(m,step,lit,detail,k==='seed')
  else if(k==='ram')ram(m,step,lit,detail,e.charge||0)
  else if(k==='dart'||k==='wing'||k==='gale')wasp(k==='gale'?scaled(m,1.83):m,step,lit,detail,k!=='dart')
  else reliquary(m,time,(e.roll||0)+(battle?0:.109*sin(time)),lit,k==='king'?2:k==='crown'?1:0)
 }
 return {body}
})()
