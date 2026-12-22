'use strict'

// A revolved low-poly profile with a continuous silhouette and no strokes across smooth bands.
const profileCache=new Map()
function profileMesh(rings,n){
  const key=n+';'+rings.join(',')
  if(profileCache.has(key))return profileCache.get(key)
  const pts=[],sides=[],pairs=new Map()
  rings.forEach(([z,r],i)=>{
    for(let j=0;j<n;j++){
      const a=TAU*(j+.5)/n
      pts.push([sin(a)*r,-cos(a)*r,z])
      if(i){
        const b=(i-1)*n+j,d=(i-1)*n+(j+1)%n
        sides.push([b,d,d+n,b+n])
      }
    }
  })
  const list=Array.from({length:n},(_,i)=>i)
  sides.push(list.map(j=>j+(rings.length-1)*n),list.reverse())
  sides.forEach((poly,k)=>{
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length],id=Math.min(a,b)*n*rings.length+Math.max(a,b)
      if(pairs.has(id))pairs.get(id).push(k)
      else pairs.set(id,[a,b,k])
    }
  })
  const g={pts,sides,rings,cap:true,edges:[...pairs.values()]}
  profileCache.set(key,g)
  return g
}
function profile(m,w,d,h,col,rings,n=10,pen=.64) {
  shape(m,profileMesh(rings,n),w,d,h,col,pen)
}
function oval(m,w,d,h,col,n=8,pen=.52){
  profile(m,w,d,h,col,[[-.48,.16],[-.33,.38],[0,.5],[.34,.38],[.48,.16]],n,pen)
}
// Flat inset on the front of the face. Local -Y points toward the front.
function inset(m,x,y,z,w,h,color,rotation=0,depth=.012){
  disc(joint(m,x,y,z,0,Math.PI*.5,rotation),w,h,depth,color,12,1,0)
}
function arcModel(m,r,thick,col,segments,skip=0,spin=0){
  for(let j=0;j<segments-skip;j++){
    const a=TAU*(j+.5+skip/2)/segments+spin
    const u=joint(m,r*sin(a),r*cos(a),0,a)
    box(u,2*r*Math.tan(Math.PI/segments)+.006,thick,thick*.78,col,1,.44)
  }
}
function pilotEyes(m,accent,time,detail){
  const blink=Math.pow(Math.max(0,cos(time*1.84+.45)),120)
  for(const j of [-1,1]){
    const eye=joint(m,j*.173,-.395,-.032,-j*.38)
    const v=1-.95*blink
    inset(eye,0,-.014,.0,.118,.18*v,'onyx')
    if(detail&&v>.3){
      inset(eye,0,-.023,-.012,.09,.137*v,accent)
      inset(eye,0,-.033,.005,.062,.105*v,'onyx')
      inset(eye,-.019,materials.cloud?-.064:-.042,.043,materials.cloud?.051:.042,.04,'light')
      inset(eye,.019,-.042,-.04,.016,.017,'light')
      box(joint(eye,.015*j,-.038,.071,0,0,-j*.12),.134,.012,.023,'onyx',1,0)
      box(joint(eye,.08*j,-.035,.095,0,0,-j*.59),.052,.012,.014,'onyx',1,0)
      for(let k=0;k<2;k++)box(joint(eye,j*(.04+.03*k),-.023,-.104,0,0,.5),.012,.012,.031,'glass',1,0)
    }else if(v<.3)box(joint(eye,0,-.032,0),.12,.015,.019,'onyx',1,0)
    else inset(eye,0,-.028,.026,.047,.049,'light')
  }
  if(detail)for(const j of [-1,1])box(joint(m,j*.016,-.383,-.161,0,0,-j*.21),.036,.015,.012,'onyx',1,0)
}
function pilotHead(m,origin,accent,time,detail){
  const hair=origin==='forge'?'onyx':origin==='swarm'?'metal':'hair'
  const trim=origin==='forge'?'violet':accent
  profile(joint(m,0,-.06,-.032),.93,.697,.825,'porcelain',
    [[-.46,.12],[-.36,.31],[-.23,.43],[.04,.5],[.285,.45],[.418,.26]],12,.61)
  pilotEyes(m,trim,time,detail)
  // Back cap, pointed locks and two ear terminals keep each pilot readable at play scale.
  profile(joint(m,0,.071,.105),1.097,.886,.911,hair,
    [[-.52,.25],[-.39,.415],[-.07,.5],[.18,.484],[.381,.34],[.48,.13]],12)
  for(const j of [-1,1]){
    for(let n=0;n<3;n++){
      const lock=joint(m,j*(.419-n*.096),.049+n*.145,-.162,j*.27,-.13-n*.075,-j*(.21+n*.076))
      disc(joint(lock,0,0,0,0,Math.PI),.33,.312,.51+n*.058,hair,5,.054,.55)
    }
    const cheek=joint(m,j*.406,-.214,-.035,j*.087,Math.PI-.163,-j*.07)
    disc(cheek,.27,.29,.654,hair,5,.14,.65)
    const ear=joint(m,j*.512,.038,-.003,0,0,Math.PI/2)
    disc(ear,.318,.318,.13,'onyx',8,1,.63)
    disc(joint(ear,0,0,j*.074),.242,.242,.044,trim,8,1,.58)
    disc(joint(ear,0,0,j*.102),.107,.107,.039,'white',6)
    if(origin==='forge'){
      box(joint(m,j*.395,.098,.452,0,-.26,j*.36),.178,.224,.55,'onyx',.49,.74)
      box(joint(m,j*.454,.153,.556,0,-.26,j*.36),.135,.19,.085,trim)
    }else if(origin==='swarm'){
      for(let k=-1;k<=1;k++)disc(joint(m,j*.451,.04,.323,k*.5,.68*k,j*(.9+.1*k)),.175,.163,.497,k===0?trim:'white',5,.18)
    }
  }
  // The front locks slope inward above the brow.
  for(let j=-2;j<=2;j++){
    const x=j*.175
    const length=[.4,.31,.438,.323,.41][j+2]
    const z=.319+.022*cos(time*2.8)-.033*Math.abs(j)
    const fringe=joint(m,x,-.373+.025*j*j,z,-j*.26,Math.PI-.38,j*.18-.2)
    disc(fringe,.323,.24,length,hair,5,.06,.6)
  }
  const band=joint(m,-.33,-.35,.272,.77,.05,-.36)
  for(let i=0;i<2;i++)box(joint(band,.009,-.015,i*.074),.197,.067,.046,trim,1,.62)
  if(origin==='arc'){
    const sprout=joint(m,.058,.015,.517,0,-.23,.48+.085*sin(time*3.1))
    disc(joint(sprout,0,0,.085),.103,.13,.26,'hair',5,.61,.56)
    disc(joint(sprout,.105,0,.187,0,0,1.62),.105,.105,.222,'hair',5,.05,.57)
  }
}
function pilot(s,time,detail=false,scale=1,decor=0) {
  const h=s.hero,accent=formations[s.origin].color
  const step=h.walk||0, move=h.move||0
  const breath=sin(time*2.63)
  const up=h.wave/.34
  const front=-Math.atan2(B,A)+(detail?.28:.16)
  const yaw=front+Math.atan2(sin(h.aim+Math.PI-front),cos(h.aim+Math.PI-front))*move
  const m=scaled(at(h.x,h.y,.015,yaw),scale)
  const yShift=move*.033
  for(let j of [-1,1]){
    const leg=joint(m,j*.138,-yShift,.384,0,j*move*.73*sin(step))
    box(joint(leg,0,0,-.126),.152,.156,.282,'onyx',.85,.62)
    const foot=joint(leg,0,-.036,-.265)
    box(foot,.221,.305,.198,'white',.83,.78)
    box(joint(foot,0,-.02,-.067),.221,.332,.09,'onyx',1,.73)
    box(joint(foot,0,-.013,.072),.207,.287,.046,accent,1,.48)
  }
  const body=joint(m,0,-yShift,.605+breath*.014+move*.032*Math.abs(cos(step)),0,.075*move)
  disc(body,.452,.357,.49,'onyx',8,.83,.73)
  disc(joint(body,0,0,-.133),.683,.542,.328,'white',8,.59)
  disc(joint(body,0,0,-.272),.701,.559,.064,accent,8,.92)
  box(joint(body,0,-.188,.021),.13,.08,.224,'dark',1,.46)
  diamond(joint(body,0,-.248,.043),.126,.143,accent)
  for(const j of [-1,1]){
    const greeting=h.cheer&&j<0?1.42+.29*sin(time*3.3):0
    const arm=joint(body,j*.237,0,.103,0,-j*move*.58*sin(step)-up*.84-greeting*.35,-j*(.32+.056*breath+up*.84+greeting))
    disc(joint(arm,0,0,-.118),.219,.231,.292,'white',6,.69,.66)
    disc(joint(arm,0,0,-.23),.23,.244,.068,'onyx',6,1,.62)
    oval(joint(arm,0,-.006,-.308),.167,.213,.197,'metal',7)
  }
  // Two independently hinged scarf tails rather than a billboard.
  const neck=joint(body,0,0,.205)
  disc(neck,.551,.479,.162,accent,9,.94,.75)
  for(const j of [-1,1]){
    const knot=joint(neck,-.172,.147,0,-.39,0,.41*j)
    let tip=knot
    for(let n=0;n<3;n++){
      const wind=.14*sin(time*4-n*.69+j)+move*.34
      tip=joint(tip,-.019,0,0,n?.024:-.23,n?wind*.35:-.66+wind)
      box(joint(tip,0,.123,0),.133,.25,.034,n===2&&j===1?'white':accent,1,.58)
      tip=joint(tip,0,.24,0)
    }
  }
  const head=joint(body,0,0,.645,detail?.08*sin(time*.89):.06*sin(time*1.3),-.165-.075*breath,.03*sin(time*1.6)+(h.cheer?.095:0))
  pilotHead(head,s.origin,accent,time,detail)
  const halo=joint(body,0,.395-.23*up,.7+.047*breath+.64*up,0,1.16-.99*up)
  arcModel(halo,.718,.079,'metal',detail?26:14,3,time*.37)
  arcModel(halo,.721,.098,accent,detail?26:14,detail?22:11,time*.37-.8)
  if(decor===2)arcModel(halo,.819,.045,'white',18,4,-time*.65)
  if(decor===1){
    for(let j=-1;j<=1;j++)diamond(joint(head,.21*j,-.048,.703-.076*Math.abs(j)),.128,.164,'white')
  }
}
