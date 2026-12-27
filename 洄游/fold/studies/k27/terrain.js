function civilWorks(G,sputnik){
 const {orb,shape,box,disc,ring,line,light,ao,group,end,tag,glow}=G
 function viaduct(a,b,width=2.64,mark=true,edge=true,tint=stone){
  const [x,y,z=0]=a,[X,Y,Z=0]=b,dx=X-x,dy=Y-y,dz=Z-z
  const L=hypot(dx,dy,dz),w=width/2
  if(L<.01)return
  group(x+dx/2,y+dy/2,z+dz/2,Math.atan2(-dx,dy),Math.atan2(dz,hypot(dx,dy)))
  box(0,0,-.55,width-.36,L+.04,.68,iron)
  box(0,0,-.27,width,L+.025,.44,tint)
  const n=Math.max(1,Math.round(L/1.94)),u=L/n
  for(let i=0;i<n;i++){
   let k=-L/2+(i+.5)*u
   box(0,k,-.069,width-.035,u-.02,.13,i%3?tint:0xd9d0b8)
   for(let j of [-1,1]){
    box((w-.35)*j,k,.003,.055,u-.035,.013,ink)
    if(edge){
     box(j*(w-.08),k,-.14,.18,u-.042,.35,(i%3===0)?red:bone)
     box(j*(w-.15),k,-.7,.12,u*.36,.5,ink)
    }
   }
   if(mark){
    box(0,k,.003,.084,.66,.012,0xfef1d0)
    if(i%4===0)for(const d of [-1,1])box(d*.14,k+.3,.009,.085,.38,.015,iron,d*.81)
   }
  }
  end()
 }
 function pylon(x,y,z,w=1.5){
  const h=z+30
  box(x,y,z-h/2-1,w,w,h,iron)
  box(x,y,z-1.08,w*1.36,w*1.34,.38,coal)
  for(const d of [-1,1]){
   box(x+d*w*.43,y,z-h/2-.83,w*.22,w*1.23,h,grey)
   box(x,y+d*w*.55,z-h/2-.77,w*.5,.09,h,ink)
   box(x,y+d*w*.6,z-1.6,w*.34,.09,.63,red)
   box(x,y+d*w*.6,z-2.12,w*.34,.09,.15,brass)
  }
  for(let i=0;i<6;i++)box(x,y,z-4-i*2.7,w*1.19,w*1.33,.16,coal)
  if(w>2.7){
   box(x,y-w*.62,z-3.46,w*.62,.14,3.8,ink)
   box(x,y-w*.65,z-3.46,.11,.14,3.8,red)
   for(let i=0;i<7;i++)box(x,y-w*.671,z-2.25-i*.29,1.03,.14,.112,grey)
  }
 }
 function beacon(x,y,z,h,t){
  disc(x,y,z+h*.38,.073,h*.83,iron,'bolt')
  disc(x,y,z+h*.85,.111,.23,red,'bolt')
  orb(x,y,z+h,.093,0xffcb6b,'orb',glow)
  light(x,y,z+h,.94+sin(t*3+x)*.26)
 }
 function station(p,used,serial,lab){
  const {x,y,z}=p
  if(p.wall){
   if(!used){
    group(x,y,z,-p.heading||0)
    box(0,0,.03,2.4,.51,.1,iron)
    for(let i=-2;i<=2;i++)box(i*.44,0,.095,.23,.48,.05,brass,-.39)
    end()
   }
   return
  }
  group(x,y,z,PI/8)
  disc(0,0,-.48,1.48,.81,iron,'bolt')
  disc(0,0,-.19,1.51,.21,ink,'bolt')
  disc(0,0,-.064,1.47,.128,bone,'bolt')
  disc(0,0,.001,1.17,.03,iron,'bolt')
  disc(0,0,.03,1,.05,coal,'cyl')
  ring(0,0,.074,.948,used?brass:0x9acaaf)
  if(!used){
   ring(0,0,.074,.82,grey,true)
   box(0,0,.067,.78,.139,.028,bone,-PI/8)
   box(0,0,.068,.14,.78,.029,bone,-PI/8)
  }
  for(let i=0;i<8;i++){
   const a=PI/8+i*.7854
   box(1.235*cos(a),1.235*sin(a),.017,.175,.391,.036,i%2?iron:red,a)
  }
  end()
  if(!lab)tag('0'+serial,x,y-1.155,.044,.48,.29,ink)
  pylon(x,y,z,1.69)
 }
 function gate(x,y,z,heading,open,ghost,gap,age){
  group(x,y,z,-heading)
  const f=open?sat(age*3):0
  for(const d of [-1,1]){
   box(0,d*gap,-.43,3.3,.28,.8,red)
   if(!ghost){
    group(0,gap*d,0,0,f*d*1.49)
    box(0,-gap*d*.505,-.187,2.59,gap*.965,.38,iron)
    for(let i=0;i<6;i++)box(0,-gap*d*(i+.54)/6,.025,2.54,gap/8,.067,i===5?red:stone)
    end()
   }
   for(const j of [-1,1]){
    box(1.5*j,d*gap,.02,.39,.61,.72,ink)
    box(j*1.5,d*gap,.41,.38,.37,.09,open?red:brass)
    light(j*1.5,d*gap,.54,.88,open?hot:brass)
   }
  }
  end()
 }
 function causeway(f){
  const field=f.field
  viaduct([-10.6,5],[11.91,5],4.52,false,false,0xcac0a6)
  // Two heavy edge beams carry the lower weapon emplacements.
  for(const d of [-1,1]){
   box(.58,5+2.28*d,-.52,22.58,.41,.84,ink)
   box(.58,5+2.27*d,-.16,22.54,.35,.27,red)
   for(let i=0;i<22;i++){
    box(i-10,5+2.28*d,-.45,.38,.53,.9,i%4?grey:bone)
    if(i%3===0)box(i-10,5+2.51*d,-.37,.27,.11,.14,0xffce6f,0,0,0,glow)
   }
   for(let i=-9;i<11;i++)box(i,5+d*.97,.013,.51,.063,.02,bone)
  }
  if(field.sections?.length){
   const spans=field.sections
   for(let i=1;i<spans.length;i++){
    const [a,b]=spans[i-1],[u,v]=spans[i]
    // A fan of transverse beams follows both edges of the actual surface.
    const n=Math.ceil(max(hypot(a[0]-u[0],a[1]-u[1]),hypot(b[0]-v[0],b[1]-v[1]))/.32)
    const at=(a,b,t,z)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z]
    for(let d of [.105,.895]){
     line(at(a,b,d,.002),at(u,v,d,.002),.016,iron,null,.068)
    }
    line([...u,.002],[...v,.002],.016,0x776b56,null,.032)
    const A=at(a,b,.5,0),B=at(u,v,.5,0)
    for(let j=0;j<n;j+=4){
     line(at(A,B,(j+.46)/n,.014),at(A,B,(j+2.25)/n,.014),.018,bone,null,.11)
    }
    for(let d of [.15,.85]){
     const [x,y]=at(u,v,d,.012)
     disc(x,y,.012,.09,.024,iron,'bolt')
    }
    for(let j=0;j<n;j++){
     let t=(j+.5)/n
     line(at(a,u,t,-.437),at(b,v,t,-.437),.84,i%2?0xb3a992:0xbdb59e,null,.385)
     if(!(j%4))line(at(a,u,t,-.617),at(b,v,t,-.617),.83,iron,null,.155)
    }
    for(const [x,y] of [[a,u],[b,v]]){
     line([...x,-.27],[...y,-.27],.62,ink,null,.16)
     line([...x,.053],[...y,.053],.045,i%2?brass:bone,null,.16)
     box(y[0],y[1],-.18,.29,.29,.57,red)
    }
    if(i%2===0)pylon((u[0]+v[0])/2,(u[1]+v[1])/2,0,1.29)
   }
  }
  for(let i=0;i<3;i++){
   const upper=f.field.dials?.[0]
   if(upper)for(let d of [-1,1])box(upper[0]-.48+i*.46,upper[1]+d*.223,.037,.141,.56,.05,red,d*.68)
   let x=-6.93+i*.52
   for(let s of [-1,1])box(x,s*.265+5,.023,.174,.704,.029,red,s*.67)
  }
  tag('K-27',-2.66,5,.021,3.15,1.24,0x776f5e)
  for(let [x,y,h] of field.lamps||[])beacon(x,y,0,h,f.time)
  for(let x of [-9.3,-1.23,4.7,10.4])pylon(x,5,0,2.97)
  // Arrival gate with striped hydraulic guards.
  for(let d of [-1,1]){
   let y=5+1.93*d
   box(-10.31,y,.35,1.24,.91,2.28,coal)
   box(-10.12,y,1.19,.96,.96,.95,red)
   for(let j=0;j<4;j++)box(-9.608,y,.89+j*.18,.1,.76,.062,ink)
   box(-10.32,y,1.73,1.14,1,.134,bone)
   beacon(-10.26,y,1.8,.46,f.time)
  }
  for(let p of f.sites||f.slots){
   if(!p.wall)box(p.x,p.y+(p.y<5?.98:-.98),-.61,2.18,1.71,.85,iron)
  }
 }
 function port(p,t){
  group(p.x,p.y,p.z)
  disc(0,0,.2,1.42,.51,ink,'bolt')
  for(let i=0;i<4;i++)ring(0,0,.49+i*.13,1.28-i*.14,ice,false,glow)
  light(0,0,.75,3.2,teal);end()
 }
 function radio(t){
  group(7.86,13,-1.7)
  pylon(0,0,0,2.38)
  box(0,0,-.4,3.24,2.8,1.12,coal)
  box(0,0,.1,3.07,2.63,.32,stone)
  for(let d of [-1,1]){
   box(d*1.27,0,-1.96,.29,2.93,2.91,red)
   beacon(d*1.28,-1,.27,.68,t)
   line([d*.68,0,.34],[0,0,1.93],.16,iron)
  }
  tag('27',0,-1.455,-1.99,1.34,1.43,bone,0,PI/2)
  disc(0,0,.34,.94,.33,iron)
  disc(0,0,1.03,.41,1.53,coal)
  group(0,0,1.83,-.63+.59*sin(t*.71),.91)
  disc(0,0,0,.68,.79,red,'bolt')
  for(let i=0;i<6;i++){
   disc(0,0,.334+i*.056,.55+i*.163,.071,i===5?ink:bone)
   ring(0,0,.376+i*.056,.55+i*.163,grey,true)
  }
  for(let i=0;i<12;i++){
   const a=tau*i/12
   line([.21*cos(a),.21*sin(a),.68],[1.33*cos(a),1.33*sin(a),.68],.013,iron)
   if(i%4===0)line([1.32*cos(a),1.32*sin(a),.68],[0,0,1.86],.031,coal)
  }
  disc(0,0,1.82,.198,.28,red)
  light(0,0,2,.81,hot)
  end();end()
 }
 function works(f,t){
  const {road:r,field:b}=f
  if(f.pile){
   causeway(f)
   if(f.goal){
    radio(t)
    for(let d of [-1,1])for(let i=0;i<10;i++){
     const joint=j=>[7.86+.68*d,12-j*.35,-1.71+1.26*j/10-.87*sin(j*PI/10)]
     line(joint(i),joint(i+1),.044,coal)
    }
   }
  }
  else if(b){
   const seen=new Set()
   for(let l of b.lanes)for(let [a,q] of l.spans){
    if(f.map==='tide'&&l.id&&l.id!==(f.shifted?2:1))continue
    if(f.glass&&a.z>0&&q.z>0)continue
    viaduct([a.x,a.y,a.z],[q.x,q.y,q.z])
    for(let p of [a,q]){
     const id=p.x+','+p.y+','+p.z
     if(!seen.has(id)){
      pylon(p.x,p.y,p.z,p.z>0?.94:1.55)
      disc(p.x,p.y,p.z-.2,1.35,.344,stone,'bolt')
      seen.add(id)
     }
    }
   }
   for(let g of f.gates)gate(g.x,g.y,g.z,g.heading,g.open,g.glass,r.gateGap,g.age)
  }else{
   viaduct([0,19],[0,0],3.05)
   for(let y=0;y<20;y+=4)pylon(0,y,0)
   if(!f.glass){
    viaduct([-12,r.y,r.z],[-r.gap,r.y,r.z])
    viaduct([r.gap,r.y,r.z],[10,r.y,r.z])
    gate(0,r.y,r.z,PI/2,f.open,false,r.gap,f.bridgeAge)
    for(let x of [-11,-4,4,9])pylon(x,r.y,r.z)
    if(f.map==='valley'){
     viaduct([8.9,7.69,3],[8.9,2.85]);viaduct([9.84,2.85],[3,2.85]);viaduct([3,2.85],[0,0])
    }
   }
  }
  const slots=f.sites||f.slots
  slots.forEach((p,i)=>{
   if(!f.glass||!p.z)station(p,f.towers.some(u=>!u.silent&&hypot(u.x-p.x,u.y-p.y,u.z-p.z)<.15),i+1,entry==='bridge')
  })
  for(const [i,p] of f.portals.entries()){
   if(!i||i===(f.shifted?2:1))port(p,t)
   else ring(p.x,p.y,p.z+.05,1.1,iron)
  }
  for(let i=1;i<f.cable.length;i++){
   let a=f.cable[i-1],b=f.cable[i]
   line([a.x,a.y,a.z+1.45],[b.x,b.y,b.z+1.45],.048,brass)
  }
  if(f.crate){
   const {x,y,z}=f.crate
   box(x,y,z+.51,1.32,1.21,1.14,brass);box(x,y,z+.56,1.36,.21,1.23,ink)
   box(x,y,z+1.24,.16,.13,.55,iron)
  }
  for(let p of f.deposits)if(p.hp>0){
   disc(p.x,p.y,p.z+.27,1.12,.62,iron,'bolt')
   for(let i=0;i<6;i++)orb(p.x+.66*cos(i),p.y+.66*sin(i),p.z+.78,.47,brass,'jewel')
  }
  const g=f.goal||{x:0,y:0,z:1.75}
  if(f.map==='bench'||(f.pile&&!f.goal))return
  ao(g.x,g.y,0,1.7)
  group(g.x,g.y,0)
  disc(0,0,.12,1.69,.36,ink,'bolt')
  disc(0,0,.42,1.37,.29,stone,'cut')
  disc(0,0,.641,1.12,.23,coal)
  for(let j=0;j<3;j++)ring(0,0,.66+j*.085,.92+j*.056,ice,false,glow)
  for(let d of [-1,1]){
   box(1.22*d,0,.85,.39,.78,1.6,red)
   disc(1.22*d,0,1.67,.24,.14,iron,'bolt')
  }
  group(0,0,g.z+.11*sin(t*2),.36*sin(t*.71)-.42,.85,.18,1.02)
  sputnik(t,0,true)
  end();end()
 }
 return works
}
