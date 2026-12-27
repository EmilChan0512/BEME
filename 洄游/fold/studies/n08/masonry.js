// All geometry is in the host's x,y,z coordinates. Keep the stonework in cache between camera changes.
const PI=Math.PI,TAU=2*PI,{sin,cos,hypot}=Math
function optics(v){
 const {width:w,height:h,slope:c,yaw:a,scale:s,center:[x,y]}=v
 const A=cos(a),B=sin(a),V=Math.sqrt(1-c*c)
 function at(u,r,z=0){return [w*.5+s*(A*(u-x)+B*(r-y)),h*.5+s*(c*(B*(u-x)-A*(r-y))-V*z)]}
 function pos(p,d=0){return at(p.x,p.y,(p.z||0)+d)}
 function plane(g,z=0){g.transform(s*A,s*c*B,s*B,-s*c*A,...at(0,0,z))}
 return {w,h,c,a,s,A,B,V,at,pos,plane}
}
function line(g,points,color,width,closed=false,fill){
 g.beginPath()
 points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
 if(closed)g.closePath()
 if(fill){g.fillStyle=fill;g.fill()}
 if(color){g.strokeStyle=color;g.lineWidth=width;g.stroke()}
}
function ring(g,x,y,w,h,stroke,fill,weight=1){
 g.beginPath();g.ellipse(x,y,Math.max(0,w),Math.max(0,h),0,0,TAU)
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=weight;g.stroke()}
}
function wash(g,x,y,r,color,k=1){
 if(!(r>0))return
 g.save();g.translate(x,y);g.scale(1,k)
 const grad=g.createRadialGradient(0,0,0,0,0,r)
 grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00')
 g.fillStyle=grad;g.fillRect(-r,-r,r*2,r*2);g.restore()
}
function gold(g,x,y,w,h){
 const t=g.createLinearGradient(x,y,x+w,y+h)
 ;['#70401f','#e3a342','#ffe7a2','#955423','#f8cb77','#925226'].forEach((a,i)=>t.addColorStop(i/5,a))
 return t
}
function dial(g,x,y,r,base=false){
 g.save();g.translate(x,y);g.scale(r,r)
 const metal=gold(g,-.85,.7,1.5,-1.7)
 ring(g,0,0,1,1,'#563118a8',base?'#16343c':'#ba76361a',.038)
 ring(g,0,0,.94,.94,metal,null,.083)
 ring(g,0,0,.74,.74,base?'#f4cd83':'#8c5529',null,.016)
 for(let i=0;i<48;i++){
  g.rotate(TAU/48)
  line(g,[[0,.78],[0,.88]],base?'#f9d689':'#84532e',i%3?.014:.035)
  if(i%3===0)line(g,[[-.066,.21],[0,i%6?.52:.7],[.066,.21]],null,0,true,base?'#dfb967':'#955724a6')
 }
 ring(g,0,0,.24,.24,base?'#f9ce85':'#6e4623',metal,.026);g.restore()
}
function ashlar(g){
 if(!plates.stone.naturalWidth)return '#ccb088'
 const paint=g.createPattern(plates.stone,'repeat')
 paint.setTransform(new DOMMatrix().scale(.0059,.0059));return paint
}
function coast(g,v,f){
 const {w,h}=v,im=plates.hellespont
 g.fillStyle='#102f34';g.fillRect(0,0,w,h)
 if(!im.naturalWidth)return
 const ratio=Math.max(w/im.width,h/im.height),ww=im.width*ratio,hh=im.height*ratio
 const filter={nave:'hue-rotate(26deg) brightness(1.13)',titan:'sepia(.75) hue-rotate(-35deg)',library:'sepia(.84)',sea:'saturate(.34) brightness(.65)',babel:'sepia(.65) hue-rotate(315deg)',moon:'grayscale(.45) hue-rotate(36deg) brightness(.57)'}
 g.save()
 if(f.pile&&filter[f.realm])g.filter=filter[f.realm]
 if(w/h<1.38){
  // Let both banks stay in frame on a portrait screen.
  const k=Math.min(hh,w/.96),dy=(h-k)*.15
  g.drawImage(im,(w-ww)*.5,(h-hh)*.55,ww,hh)
  g.drawImage(im,0,dy,w,k)
  for(const [a,b,d] of [[0,dy,dy+k*.13],[dy+k*.73,dy+k-3,dy+k+.13*h]]){
   const tint=g.createLinearGradient(0,a,0,d)
   tint.addColorStop(0,'#09242a00');tint.addColorStop((b-a)/(d-a),'#09242a');tint.addColorStop(1,'#09242a00')
   g.fillStyle=tint;g.fillRect(0,a,w,d-a)
  }
 }else g.drawImage(im,(w-ww)*.5,(h-hh)*.27,ww,hh)
 g.restore()
 const grad=g.createLinearGradient(0,0,0,h)
 ;[[0,'#030d12c9'],[.19,'#05171929'],[.47,'#061b1c05'],[.8,'#0017213b'],[1,'#020a11de']].forEach(([p,c])=>grad.addColorStop(p,c))
 g.fillStyle=grad;g.fillRect(0,0,w,h)
}
function masonry(g,v,f){
 const {at,pos,s,c,plane,V,w,h}=v,stone=ashlar(g)
 const poly=(q,col,l,fill)=>line(g,q,col,l,true,fill)
 const material=plates.stone.naturalWidth&&g.createPattern(plates.stone,'repeat')
 if(material)material.setTransform(new DOMMatrix().scale(s*.0024,s*.00145))
 const draw=(z,fn)=>{g.save();plane(g,z);fn();g.restore()}
 function cornice(outline,z=0,depth=.99){
  // Multiple projecting mouldings, in shadow, under the road.
  const columns=outline.length===12
  const winding=Math.sign(outline.reduce((a,[x,y],i)=>{
   const [u,v]=outline[(i+1)%outline.length]
   return a+x*v-y*u
  },0))
  const profiles=[[0,.08,'#7f5736'],[.08,.16,'#43311c'],[.16,.22,'#bb9057'],[.22,.29,'#4e331f'],[.29,.34,'#c2a673'],[.34,depth-.06,'#826444'],[depth-.09,depth,'#2b2520']]
  for(let i=0;i<outline.length;i++){
   const a=outline[i],b=outline[(i+1)%outline.length]
   const [x,y]=at(...a,z),[u,l]=at(...b,z)
   const edge=u-x
   if(winding*edge<s*.0001||Math.max(x,u)<-2||Math.min(x,u)>w+2||Math.min(y,l)>h+2||Math.max(y,l)+s*V*depth<0)continue
   const pt=(t,d)=>[x+t*edge,y+(l-y)*t+s*V*d]
   g.save();g.transform(1,(l-y)/edge,0,1,x,y)
   const height=s*V*depth
   for(const [start,end,col] of profiles){
    g.fillStyle=col;g.fillRect(0,start*s*V,edge,(end-start)*s*V+1)
   }
   if(material){
    g.globalAlpha*=.73;g.fillStyle=material
    g.fillRect(0,0,edge,height);g.globalAlpha/=.73
   }
   const light=columns?Math.max(.03,Math.min(.83,.46+Math.sign(edge)*(l-y)/s)):.22
   const patina=g.createLinearGradient(0,0,0,height)
   patina.addColorStop(0,'rgba(40,24,16,'+(.78-light*.4)+')')
   patina.addColorStop(.24,'rgba(61,42,29,'+(.62-light*.55)+')')
   patina.addColorStop(.42,'rgba(21,19,21,'+(.9-light*.48)+')')
   patina.addColorStop(.68,'rgba(25,27,30,'+(.76-light*.68)+')')
   patina.addColorStop(1,'#0e2429cc')
   g.fillStyle=patina;g.fillRect(0,0,edge,height)
   g.restore()
   if(columns)line(g,[pt(0,.35),pt(0,depth-.1)],'#3c2616a8',s*.025)
  }
  draw(z,()=>{
   poly(outline,'#5b402a',.08,stone)
   g.save();g.clip()
   const shadow=g.createLinearGradient(-7,1,5,12)
   shadow.addColorStop(0,'#3533426b');shadow.addColorStop(.59,'#92572b24');shadow.addColorStop(1,'#ffcb691c')
   poly(outline,'#fff2c398',.1,shadow);g.restore()
  })
 }
 function arcade(a,b,z,r,n){
  const im=plates.piers
  if(!im.naturalWidth)return
  const p=at(...a,z-.25),q=at(...b,z-.25),d=s*V*(r-.25)
  const N=n===8?2:1,delta=(q[0]-p[0])/N,slope=(q[1]-p[1])/(q[0]-p[0])
  for(let j=0;j<N;j++){
   const [x,y]=[p[0]+delta*j,p[1]+delta*j*slope]
   g.save();g.transform(1,slope,0,1,x,y)
   g.drawImage(im,0,34,n===2?1105:im.width,660,0,0,delta,d)
   g.scale(1,-1);g.globalAlpha=.16;g.drawImage(im,0,405,n===2?1105:im.width,280,0,-1.28*d,delta,d*.28)
   g.restore()
   for(let i=0;i<=Math.min(4,n);i++)foam(x+delta*i/Math.min(4,n),y+delta*slope*i/Math.min(4,n)+d,.7)
  }
 }
 function foam(x,y,k){
  wash(g,x,y,k*s*1.6,'#63cbbb61',.22)
  for(let i=0;i<13;i++){
   const a=x+sin(i*3.94)*k*s,b=y+.14*s*sin(i*2.35)
   line(g,[[a,b],[a+s*.11,b-s*.028],[a+s*(.2+.22*cos(i)),b-s*.01]],i%2?'#91cec957':'#e9dfbc62',s*.02)
  }
 }
 function course(points,z,wide){
  draw(z,()=>{
   g.lineJoin='round'
   for(const [k,col] of [[wide,'#664328'],[wide-.09,'#f9d67a'],[wide-.17,'#75542d'],[wide-.28,stone],[wide-.34,'#72543855']])line(g,points,col,k)
   g.setLineDash([.1,.24]);line(g,points,'#845535a0',wide-.49);g.setLineDash([])
   line(g,points,'#6f4a2d',wide-.71);line(g,points,'#ecc582',wide-.77);line(g,points,stone,wide-.84)
   const fog=g.createLinearGradient(-9,2,6,9)
   fog.addColorStop(0,'#473c4160');fog.addColorStop(.5,'#fff1c814');fog.addColorStop(1,'#bf7b3b40')
   line(g,points,fog,wide-.81)
  })
 }
 function platform(x,y,z,rad=1.27,seal=true){
  const [X,Y]=at(x,y,z)
  if(X<-s*rad||X>w+s*rad||Y<h*-0.01-s*(rad+3)||Y>h+s*rad)return
  const p=Array.from({length:12},(_,i)=>[x+rad*cos((i+.5)*PI/6),y+rad*sin((i+.5)*PI/6)])
  const deep=f.pile&&y<2.1?2.54:f.pile?.79:1.04
  if(deep>2){
   const [a,b]=at(x,y,z-deep+.03)
   foam(a,b+rad*s*c*.92,rad)
  }
  cornice(p,z,deep)
  draw(z,()=>{
   ring(g,x,y,rad*.923,rad*.923,'#71502b',null,.055)
   if(seal)dial(g,x,y,rad*.78,true)
  })
 }
 function pile(){
  const field=f.field,L=field.lanes[1],q=field.sections
  const rear=q?.length?[...q.map(t=>t[0]),...q.map(t=>t[1]).reverse()]:null
  wash(g,...at(-1,5,-2.5),12*s,'#041116cf',.45)
  if(rear&&L){
   arcade([-5.24,10.97],[-.18,10.97],0,2.1,2)
   cornice(rear,0,.62)
   course(L.nodes.slice(1,-1),0,3.54)
   draw(0,()=>{
    const [x,y,r]=field.dials?.[0]||[-3.8,11.95,1.28];dial(g,x,y,r)
   })
  }
  const main=[[-10.22,7.36],[11.74,7.36],[11.74,2.64],[-10.22,2.64]]
  arcade(main[3],main[2],0,2.62,8)
  arcade(main[0],main[3],0,2.5,2)
  cornice(main,0,.39)
  draw(0,()=>{
   for(const y of [2.83,7.17]){
    for(const [width,col] of [[.45,'#fce5b5'],[.39,'#75441e'],[.31,'#182a31']])line(g,[[-10.19,y],[11.74,y]],col,width)
    for(let i=-10.16;i<11.4;i+=.42)line(g,[[i,y-.094],[i+.31,y-.094],[i+.31,y+.013],[i+.137,y+.013],[i+.137,y+.094],[i+.42,y+.094],[i+.42,y-.094]],'#f6c575',.039)
    const dy=y>5?-.37:.37
    for(const t of [0,.08])line(g,[[-10.1,y+dy+t],[11.7,y+dy+t]],'#70533898',.027)
   }
   for(let i=-9;i<11;i+=2.16){
    for(const y of [3.38,6.62])poly([[i-.09,y],[i,y+.09],[i+.09,y],[i,y-.09]],null,0,'#795125ad')
   }
   for(let i=0;i<2;i++){
    const x=i?8.82:-6.96
    for(let a=0;a<3;a++)line(g,[[x+a*.37,4.65],[x+.23+a*.37,5],[x+a*.37,5.35]],'#844127a0',.096)
   }
   dial(g,-2.3,5,1.56)
   const light=g.createLinearGradient(-8,0,8,7)
   ;[[0,'#192e3d80'],[.17,'#47515531'],[.24,'#ffdc8825'],[.43,'#ffe9b517'],[.52,'#4f473d44'],[.75,'#b979260b'],[1,'#ffbb4930']].forEach(([p,c])=>light.addColorStop(p,c))
   poly(main,null,0,light)
  })
  const slots=f.sites||f.slots.filter(q=>!q.wall)
  // Two low steps join each build plot to the bridge.
  for(const p of slots){
   const dir=p.y>7?-1:1
   draw(0,()=>{
    g.fillStyle='#877357'
    g.fillRect(p.x-.8,p.y,1.6,dir*1.53)
    for(let i=1;i<6;i++)line(g,[[p.x-.8,p.y+dir*i*.25],[p.x+.8,p.y+dir*i*.25]],'#d7b889',.18)
   })
   platform(p.x,p.y,p.z,1.29)
  }
  platform(10.47,5,0,1.52,false)
  if(f.sites){
   platform(6.08,9.12,0,.88,false)
   platform(-9.19,12.33,0,.63,false)
   platform(4.01,12.16,0,.63,false)
   platform(-7.74,1.38,0,.83,false)
  }
 }
 function deck(a,b,r,z,zh){
  const d=hypot(b.x-a.x,b.y-a.y)
  if(!d)return
  const dx=(b.y-a.y)*r/d,dy=-(b.x-a.x)*r/d
  const outline=[[a.x+dx,a.y+dy],[b.x+dx,b.y+dy],[b.x-dx,b.y-dy],[a.x-dx,a.y-dy]]
  if(Math.abs(z-zh)<.001){
   cornice(outline,z,.47)
   draw(z,()=>{
    for(const dir of [-1,1])for(const [k,col,size] of [[.85,'#745430',.196],[.85,'#f6c568',.066],[.71,'#885833',.033]]){
     line(g,[[a.x+dx*k*dir,a.y+dy*k*dir],[b.x+dx*k*dir,b.y+dy*k*dir]],col,size)
    }
   })
  }else{
   const q=outline.map(([x,y],i)=>at(x,y,i===1||i===2?zh:z))
   poly(q,'#9a7240',s*.09,'#d7b78a')
   for(let i=1;i<=d*3;i++){
    const t=i/d/3,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,h=z+(zh-z)*t
    line(g,[at(x+dx,y+dy,h),at(x-dx,y-dy,h)],'#70583898',s*.065)
   }
  }
 }
 function roads(){
  const spans=f.field?f.field.lanes.flatMap(l=>l.spans):[]
  const {gap,y,z,exit}=f.road
  function span(x1,y1,x2,y2,z1=0,z2=z1){spans.push([{x:x1,y:y1,z:z1},{x:x2,y:y2,z:z2}])}
  if(!f.field){
   span(0,20,0,-1.32)
   if(!f.scrapped){span(-12,y,-gap,y,z);span(gap,y,exit+1.15,y,z)}
   if(f.map==='valley'){
    span(8.9,y-1.32,8.9,2.85,z,0);span(10.2,2.85,3,2.85);span(3,2.85,0,0)
   }
  }
  spans.sort(([a],[b])=>a.z-b.z)
  const gates=[...f.gates]
  if(!f.field&&!f.scrapped)gates.push({x:0,y,z,heading:-PI/2,open:f.open,age:f.bridgeAge,glass:f.glass})
  for(const [a,b] of spans){
   g.save();if(f.glass&&Math.min(a.z,b.z)>1)g.globalAlpha=.38
   const r=f.field?.half||1.32
   if(a.z===b.z&&Math.abs(a.x-b.x)>4&&Math.abs(a.y-b.y)<.01){
    arcade([Math.min(a.x,b.x),a.y-r],[Math.max(a.x,b.x),a.y-r],a.z,1.93,Math.abs(a.x-b.x)<8?2:4)
   }
   deck(a,b,r,a.z,b.z)
   g.restore()
  }
  for(const gate of gates){
   const {x,y,z,heading:a=-PI/2}=gate,r=f.field?f.road.gateGap:gap
   for(const dir of [-1,1]){
    const x0=x+dir*sin(a)*r,y0=y+dir*cos(a)*r
    g.save()
    if(gate.glass)g.globalAlpha=.25
    const lift=gate.open?Math.min(1,gate.age*3.3):0
    const angle=lift*PI*.485
    const vx=x0-dir*sin(a)*r*cos(angle),vy=y0-dir*cos(a)*r*cos(angle)
    deck({x:x0,y:y0},{x:vx,y:vy},1.26,z,z+sin(angle)*r)
    line(g,[at(x0,y0,z),at(vx,vy,z+sin(angle)*r)],'#ae502d',s*.22)
    g.restore()
   }
  }
  for(const p of f.slots)if(!p.wall)platform(p.x,p.y,p.z,1.12,false)
  if(!f.lab)platform(0,0,0,1.64)
  for(const p of f.deposits)platform(p.x,p.y,p.z,1.15)
  if(f.cable.length&&!f.scrapped)line(g,f.cable.map(p=>pos(p)),'#ebb463',s*.064)
 }
 coast(g,v,f)
 g.lineJoin='round'
 if(f.pile)pile();else roads()
}
