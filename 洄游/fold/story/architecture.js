'use strict'
// Star Crossing only. Both passes run in Orrery's scenery cache, never in combat ticks.
const CrossingArchitecture=(()=>{
 const ink='#09152d',slate='#233b5a',bronze='#9c774b',brass='#d8ab64'
 const endX=f=>-10.3+f.lanes[0].length+.78
 let g
 function paint(fill,stroke,width){
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
 }
 function shape(points,fill,stroke,width=.03){
  g.beginPath()
  for(const [x,y] of points)g.lineTo(x,y)
  if(fill)g.closePath()
  paint(fill,stroke,width)
 }
 function bar(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
 function ring(r,stroke,width,fill){
  g.beginPath();g.arc(0,0,r,0,TAU);paint(fill,stroke,width)
 }
 function gradient(x,y,u,v,...colors){
  const f=g.createLinearGradient(x,y,u,v)
  colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
  return f
 }
 // Vertical stonework runs along each actual segment, including the skewed
 // turns. The local ordinate is depth below the road and the abscissa is
 // distance from the centre of the span, in world units.
 function wall([x,y],[u,v]){
  const dx=u-x,dy=v-y,w=Math.hypot(dx,dy),k=D*S/w
  const [a,b]=project((x+u)/2,(y+v)/2)
  g.setTransform(k*(A*dx+B*dy),k*C*(B*dx-A*dy),0,D*S*V,D*a,D*b)
  return w/2
 }
 function orrery(r,y,terminal){
  g.save();g.translate(0,y);g.scale(r,r)
  const rim=gradient(-1,-1,1,1,'#775d48','#d6b379','#695344','#ab8955')
  if(terminal){
   ring(1.16,'#856544',.024)
   for(let i=0;i<36;i++){
    bar(-.045,1,.09,.113,i%3===0?rim:'#473e3a')
    g.rotate(TAU/36)
   }
  }
  ring(1.02,ink,.14,'#0a192f')
  ring(.98,rim,.065);ring(.78,'#708da0',.026,'#122b45')
  for(let i=0;i<24;i++){
   bar(-.02,.82,.04,i%3?.085:.14,i%3?'#7b7463':brass)
   if(i%3===0)shape([[-.065,.23],[0,.76],[.065,.23]],terminal?'#305574':'#4c7287')
   g.rotate(TAU/24)
  }
  if(terminal){
   ring(.6,'#91764b',.022)
   for(const [x,y,r] of [[-.42,.12,.20],[.13,-.51,.14],[.32,.29,.23]]){
    g.save();g.translate(x,y);ring(r,rim,.032,ink);ring(r*.72,'#525d70',.02)
    bar(-.014,-r,.028,r,brass)
    g.restore()
   }
  }
  g.rotate(terminal?.42:-.4)
  shape([[-.06,.1],[0,-.89],[.06,.1],[0,.46]],brass)
  shape([[-.16,0],[.55,-.14],[.08,.07]],'#b6e5ed')
  ring(.23,bronze,.04,ink);ring(.13,'#91f1ed',.035,'#3997af')
  g.restore()
 }
 function arch(a,terminal=false){
  const h=terminal?5.45:4.1
  // Recessed pointed arch, with the intrados in shadow behind two stone ribs.
  const archPath=d=>{
   g.beginPath();g.moveTo(-a,0);g.lineTo(a,0);g.lineTo(a,h)
   g.bezierCurveTo(a*.8,h*.57,a*.58,1.33+d,0,.81+d)
   g.bezierCurveTo(-a*.58,1.33+d,-a*.8,h*.57,-a,h);g.closePath()
  }
  const fog=(solid,mist)=>gradient(0,.4,0,7.4,solid,mist,mist+'00')
  archPath(.49);paint(fog(ink,'#102641'))
  archPath(.26);paint(fog('#2f486a','#1a3250'),fog('#597390','#233c57'),.06)
  archPath(.12);paint(fog(slate,'#142b4d'),fog(bronze,'#4f5963'),.047)
  for(const sign of [-1,1]){
   g.save();g.scale(sign,1)
   const p=Math.min(a*.39,.48),u=a-p
   bar(u,0,p,7.4,fog('#1c3150','#132745'))
   bar(u+.1,.5,p-.1,7, fog(ink,'#142842'))
   bar(u,.63,.042,6.75,fog('#637a91','#34506b'))
   shape([[u-.21,.46],[a,.46],[a,1.58],[u,1.58],[u-.21,1.1]],slate,ink)
   bar(u-.18,.93,p+.18,.046,bronze)
   bar(u-.06,1.45,p+.06,.06,'#415e79')
   if(a>1.35){
    const x=u+p*.56
    for(let i=-1;i<=1;i++){
     const t=x+i*.106,y=1.91+.21*Math.abs(i)
     shape([[t-.031,y+.15],[t,y],[t+.031,y+.15],[t+.031,3.42],[t-.031,3.42]],
      gradient(0,2,0,3.45,terminal?'#82c3c8':'#d6a26d','#43536b'))
    }
    bar(u-.06,3.55,p+.06,.13,'#1e3655')
    bar(u-.07,3.57,p+.07,.04,'#565c65')
    for(let i=1;i<=3;i++){
     const x=a*i*.16
     shape([[x,.55],[x-.1,.73+i*.17]],null,'#112944',.045)
    }
   }
   g.restore()
  }
  shape([[-.17,.45],[.17,.45],[.13,1],[0,1.23],[-.13,1]],'#243c5a',bronze)
  if(a>2){
   const r=terminal?1.12:.73,y=terminal?2.67:2.11
   for(const d of [-1,1]){
    const x=d*r*.63
    bar(x-.04,.53,.08,y-.53,ink)
    bar(x-.018,.53,.036,y-.53,bronze)
   }
   orrery(r,y,terminal)
  }
 }
 function cornice(a){
  bar(-a,0,a*2,.56,ink)
  bar(-a,.08,a*2,.31,gradient(0,.08,0,.4,'#425b77','#203555'))
  bar(-a,.4,a*2,.056,bronze)
  const n=Math.max(1,Math.round(2*a)),step=a*2/n
  for(let i=0;i<n;i++){
   const x=-a+i*step
   bar(x,.11,.041,.28,ink)
   bar(x+step*.19,.23,step*.62,.039,'#91826a')
  }
 }
 function gallery(f){
  // The gallery sits behind the main road. Its piers must disappear behind
  // the near deck even when the camera looks almost along the road.
  const edge=5.02+f.half
  const [l,t]=project(-10.3,edge),[r,b]=project(endX(f),edge)
  g.save();g.setTransform(D,0,0,D,0,0)
  g.beginPath()
  for(const p of [[0,0],[W,0],[W,H],[r,H],[r,b],[l,t],[l,H],[0,H]])g.lineTo(...p)
  g.clip()
  const spans=[]
  for(let i=1;i<f.sections.length;i++){
   const [a,b]=f.sections[i-1],[c,d]=f.sections[i]
   for(const [p,q] of [[c,a],[b,d]]){
    const dx=q[0]-p[0],dy=q[1]-p[1],width=A*dx+B*dy
    if(width>0)spans.push({p,q,width,depth:B*(p[0]+q[0])-A*(p[1]+q[1])})
   }
  }
  for(const {p,q,width} of spans.sort((a,b)=>a.depth-b.depth)){
   const a=wall(p,q)
   if(width>.28&&a>.84)arch(a)
   cornice(a)
  }
  g.restore()
 }
 function buttress(x,y){
  // The short lancets are on the return wall, in shadow beneath the seat.
  const r=.53
  wall([x-r,y-r],[x+r,y-r])
  bar(-r,1,2*r,4.7,gradient(0,1,0,5.7,'#152741','#143152b7','#092f5600'))
  bar(-r,1,.08,3.85,gradient(0,1,0,4.85,'#49617e','#28517900'))
  wall([x+r,y-r],[x+r,y+r])
  bar(-r,1,2*r,4.7,gradient(0,1,0,5.7,ink,'#142d4ddb','#0f396400'))
  bar(-r,1,.064,4.32,gradient(0,1,0,5.32,'#314664','#305b8300'))
  bar(-r,1.65,2*r,.083,'#2a415e')
  bar(-r,1.67,2*r,.035,'#77705c')
  for(const i of [-1,0,1]){
   const x=i*.202,h=2.04+.24*Math.abs(i)
   shape([[x-.054,h+.21],[x,h],[x+.054,h+.21],[x+.054,3.55],[x-.054,3.55]],
    gradient(0,h,0,3.55,'#c88b53','#445071'))
   bar(x-.054,3.1,.108,.06,ink)
  }
  bar(-r,3.73,2*r,.09,'#264666a8')
 }
 // Complete the octagonal silhouette facing the camera and brace the seats
 // to the deck. In portrait, the end of the beam becomes its broad face.
 function brackets(s){
  const oct=[[-1,-.57],[-.57,-1],[.57,-1],[1,-.57],[1,.57],[.57,1]]
  for(const {x,y} of s.sites){
   const d=y>5?-1:1
   if(d===1)buttress(x,y)
   const a=wall([x+.42,y-.66*d],[x+.42,5-d*(s.field.half-.09)])
   shape([[-a,.42],[a,.42],[a,2.92],[a-.38,2.54],[a-.86,1.67],[-a,1.28]],'#112440',ink,.049)
   shape([[-a,1.19],[a-.73,1.53],[a,2.85]],null,'#476181',.078)
   shape([[-a,1.04],[a-.64,1.46],[a-.11,2.41]],null,bronze,.043)
   g.setTransform(D,0,0,D,0,0)
   if(d===1){
    const beam=(v,h)=>[project(x-.42,v,-h),project(x+.42,v,-h)]
    shape([...beam(y-.66,1.28),...beam(y+.35,1.67).reverse()],slate,ink,S*.035)
    shape([...beam(y+.35,1.67),...beam(y+.83,2.54).reverse()],'#152842',ink,S*.03)
    shape([...beam(y+.83,2.54),...beam(y+1.21,2.92).reverse()],'#1d3350',ink,S*.03)
   }
   const point=([u,v],r,h)=>project(x+r*u,y+r*v,-h)
   for(let i=1;i<oct.length;i++){
    const p=oct[i-1],q=oct[i]
    if(A*(q[0]-p[0])+B*(q[1]-p[1])<=0)continue
    const rim=(r,h)=>[point(p,r,h),point(q,r,h)]
    shape([...rim(1.18,0),...rim(1.18,.67).reverse()],i<4?'#263b54':'#172947',ink,S*.027)
    shape(rim(1.18,.65*.71),null,'#99744b',S*.04)
    shape([...rim(1.18,.65),...rim(.8,1.36).reverse()],i<3?'#1c3250':'#10233e',ink,S*.025)
    shape(rim(.86,1.22),null,'#6b655e',S*.043)
   }
  }
 }
 function bridge(s,context){
  if(!s.goal)return
  g=context;g.save()
  const f=s.field,x=endX(f),y=4.94-f.half
  gallery(f)
  const a=wall([x,y],[x,5.02+f.half])
  // Remove the far arcade's projected tail from the open terminal arch.
  g.clearRect(-a,0,2*a,16)
  arch(a,true);cornice(a)
  brackets(s)
  g.restore()
 }
 // Trace the actual curved cross sections. Weather the slabs in local tile
 // coordinates, leaving all three gilded dials and the tower sockets clear.
 function inlay(f){
  g.save()
  g.setTransform(D*S*A,D*S*C*B,D*S*B,-D*S*C*A,D*cx,D*cy)
  const rand=seeded(870)
  const join=(p,q,k)=>[mix(p[0],q[0],k),mix(p[1],q[1],k)]
  g.beginPath()
  for(const p of f.outline)g.lineTo(...p)
  g.closePath()
  for(const [x,y,r] of f.dials){
   g.moveTo(x+r+.06,y);g.arc(x,y,r+.06,0,TAU)
  }
  g.clip('evenodd')
  const dark='#1728458c',shine='#fff6ce91'
  for(let i=1;i<f.sections.length;i++){
   const [a,b]=f.sections[i-1],[c,d]=f.sections[i]
   const n=Math.ceil(f.lanes[1].segments[i].size)
   const p=(u,v)=>join(join(a,c,u/n),join(b,d,u/n),v)
   for(let j=0;j<n;j++){
    for(const y of [.071,.929]){
     shape([p(j+.08,y),p(j+.92,y)],null,dark,.09)
     shape([p(j+.1,y),p(j+.9,y)],null,'#f7d589b6',.041)
     const sign=y<.5?1:-1
     shape([p(j+.5,y),p(j+.5,y+.04*sign)],null,'#f7d58999',.048)
    }
    for(let k=0;k<3;k++){
     for(let m=0;m<7;m++){
      const x=j+.09+rand()*.75,y=(k+.08+rand()*.82)/3
      shape([p(x,y),p(x+rand()*.065,y+.007)],null,m%2?'#fff2c53b':'#12274947',.023+rand()*.036)
     }
     if((i+j*5+k*3)%7===2){
      const x=j+.46+rand()*.24,y=(k+1)/3
      shape([p(x,y),p(x-.09,y-.06),p(x-.05,y-.09),p(x-.19,y-.15)],null,dark,.019)
     }
    }
   }
  }
  // These four compass insets leave the centre line free for march arrows.
  for(const distance of [.21,.345,.655,.79]){
   const q=Terrains.point(f.lanes[1],distance*f.lanes[1].length)
   g.save();g.translate(q.x,q.y)
   ring(.53,'#33446474',.037,'#172c5124');ring(.465,'#ffe9a65c',.026)
   g.rotate(.7854)
   const pts=Array.from({length:16},(_,i)=>{
    const r=i%2?.092:i%4?.268:.455
    return [r*cos(i*TAU/16),r*sin(i*TAU/16)]
   })
   shape(pts,'#20345b87',shine,.014)
   ring(.064,shine,.025,'#fbe4b3ab')
   g.restore()
  }
  g.restore()
 }
 function lamps(s,context){
  if(!s.goal)return
  g=context;g.save()
  inlay(s.field)
  for(const [x,y,z] of s.field.lamps){
   const [u,v]=project(x,y,z),warm=x<0
   g.setTransform(D*S,0,0,D*S,D*u,D*v)
   // Turned brass stems and bevelled glass have a constant diameter in
   // either camera orientation. The animated glow remains in Orrery.light.
   const metal=gradient(-.2,0,.2,0,'#4e3c37','#ffd38b','#8a674a','#302735')
   bar(-.105,0,.21,z*V,metal);bar(-.063,0,.115,z*V,ink)
   bar(-.19,z*V-.09,.38,.12,metal)
   const eave=.38*V
   const glass=gradient(0,-eave,0,eave,warm?'#d0472c':'#32698b',
    warm?'#ffbd56':'#b3fff5',warm?'#ff6933':'#4594be')
   shape([[-.266,-eave],[.266,-eave],[.222,eave],[0,eave+.135],[-.222,eave]],ink)
   for(let i=-1;i<=1;i++){
    const x=i*.155,h=eave-.025,u=x*.89
    shape([[x-.063,-eave],[x+.063,-eave],[u+.051,h],[u-.051,h]],glass)
   }
   bar(-.023,-eave*.54,.046,eave*1.28,'#fff3b9')
   bar(-.282,eave-.045,.564,.075,metal)
   const peak=[0,-V*.97],rim=[0,-eave+.046]
   for(const d of [-1,1]){
    shape([peak,[d*.14,-eave-.12],[d*.335,-eave-.032],rim],
     d===1?'#162843':'#486684',ink,.03)
    shape([[d*.335,-eave-.032],rim],null,bronze,.028)
   }
   shape([[0,peak[1]-.07],rim],null,brass,.03)
   shape([[-.061,peak[1]],peak,[.061,peak[1]]],null,'#ffd986',.029)
   const f=g.createRadialGradient(0,0,0,0,0,.78)
   f.addColorStop(0,warm?'#ff7a328c':'#50edff7d');f.addColorStop(1,'#00000000')
   bar(-.78,-.78,1.56,1.56,f)
  }
  g.restore()
 }
 return {bridge,lamps}
})()
