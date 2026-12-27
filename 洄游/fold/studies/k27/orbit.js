function horizon(layer,w,h,poster,tone){
 const scale=min(1.6,max(1,devicePixelRatio))
 layer.width=w*scale;layer.height=h*scale
 const c=layer.getContext('2d'),rng=rand32(2919),tall=w<h*.89
 const rect=(x,y,b,d,color)=>{c.fillStyle=color;c.fillRect(x,y,b,d)}
 const dot=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()}
 const stroke=(x,y,r,b,rot,col,l=1)=>{
  c.beginPath();c.ellipse(x,y,r,b,rot,0,tau);c.strokeStyle=col;c.lineWidth=l;c.stroke()
 }
 c.scale(scale,scale)
 const d=min(w,h),X=w*(tall?.53:.721),Y=h*(tall?.289:.49)
 const R=poster?min(w*(tall?.38:.215),h*(tall?.19:.37)):d*.33
 const coal='#152326',verm='#e03617',milk='#eee6cd'
 if(poster){
  rect(0,0,w,h,milk)
  c.save();c.translate(X,Y);c.rotate(-.72)
  for(const [a,b,col] of [[-.36,.72,coal],[.43,.045,coal],[.51,.012,coal],[-.55,.085,verm]]){
   rect(-w-h,a*R,2*(w+h),b*R,col)
  }
  c.restore()
  dot(X+.17*R,Y-.18*R,R*1.11,verm)
  for(let i=0;i<42;i++){
   const k=i/42,x=sqrt(1-k*k)
   rect(X+(.17-1.11*x)*R,Y+R*(k*1.11-.18),2.22*x*R,R*.022*k*k,milk)
  }
  for(const [rx,ry,angle,color] of [[1.32,1.32,0,'#1b1f20a0'],[1.36,1.36,0,'#1b1f2055'],[1.92,.55,-.58,coal],[1.81,.49,-.58,milk],[1.45,.68,.22,'#1b1f2099']])
   stroke(X,Y,R*rx,R*ry,angle,color)
  for(let i=0;i<180;i++){
   c.save();c.translate(X,Y);c.rotate(i*tau/180)
   rect(0,R*1.32,i%15===0?2:1,i%15===0?16:4,coal)
   c.restore()
  }
  for(let i=0;i<7;i++){
   let x=X+R*(rng()*2.5-1.25),y=Y+R*(rng()*2.4-1.2)
   dot(x,y,3+rng()*4,coal)
  }
  return
 }
 const schemes={
  orrery:['#192e39','#718887','#df592f','#172831'],nave:['#132838','#67839b','#f4bf82','#12263c'],
  titan:['#321f24','#ad7056','#f98a47','#2a2123'],library:['#1b273b','#71739a','#f7a988','#181e33'],
  sea:['#132831','#377e85','#ceead6','#0c2836'],babel:['#3b3133','#be8f5a','#f64719','#29201c'],moon:['#101826','#415372','#ffe6c0','#111625']
 }
 const [a,b,sun,deep]=schemes[tone]||schemes.orrery
 const g=c.createLinearGradient(0,0,0,h*.93)
 g.addColorStop(0,a);g.addColorStop(.64,b);g.addColorStop(1,deep);rect(0,0,w,h,g)
 for(let i=0;i<420;i++){
  const k=rng()
  rect(rng()*w,rng()*h*.72,k*2,k*2,'#fff6d571')
 }
 const x=w*(entry==='bridge'?.78:.202),y=h*(tall?.225:.295),r=min(w*.188,h*.216)
 c.save();c.translate(x,y)
 for(const [rx,ry,rot] of [[1.19,1.19,0],[1.24,1.24,0],[2.12,.6,-.46],[2.45,.65,-.46],[4.4,1.15,.52]]){
  stroke(0,0,rx*r,ry*r,rot,'#eee4c56b')
 }
 c.save();c.rotate(-.46)
 for(let j=0;j<3;j++)rect(-w,r*(.28+j*.15),w*2,r*[.12,.045,.02][j],sun+'aa')
 c.restore()
 dot(0,0,r,sun)
 c.beginPath();c.arc(0,0,r,0,tau);c.clip()
 for(let i=0;i<28;i++)rect(-r,r*(i/26-.04),r*2,r*i*.0013,a+'ba')
 c.restore()
 // Layered silhouettes. Windows and roof aerials use stable world seeds.
 for(let k=0;k<4;k++){
  let x=-50
  while(x<w+80){
   const b=d*(.024+rng()*.106)*(1+k*.31)
   const top=h*(.59+.14*k-rng()*.3)
   c.globalAlpha=.18+k*.17
   rect(x,top,b,h,deep)
   c.globalAlpha*=.82
   rect(x+b*.67,top,b*.33,h,deep)
   rect(x+b*.2,top-b*.22,b*.67,b*.24,deep)
   rect(x+b*.4,top-b*.8,1,b*.8,deep)
   rect(x+b*.4,top-b*.8,2,2,'#ff4014')
   for(let j=0;j<10;j++)rect(x+b*.1,top+6+j*b*.09,b*(.1+rng()*.46),1+rng()*1.7,rng()<.13?'#ffd88a':'#a9c5b45a')
   x+=b+rng()*24
  }
 }
 c.globalAlpha=1
 const g2=c.createLinearGradient(0,0,0,h)
 g2.addColorStop(0,'#00121100');g2.addColorStop(.58,'#16252922');g2.addColorStop(1,'#0e191cef')
 rect(0,0,w,h,g2)
}
function observatory(G){
 const {orb,shape,box,disc,ring,line,light,group,end,tag,glow,types}=G
 // Segmented enamel sectors are separate parts. Each rotates on its own hinge.
 for(let j=0;j<2;j++){
  const geo=new T.SphereGeometry(1,16,24,0,tau/10-.012,.60, j?1.09:.79)
  geo.rotateX(PI/2);types['plate'+j]=geo
 }
 function sputnik(t,spread,mini=false){
  const n=mini?8:10
  orb(0,0,0,.953,ink,mini?'orb':'shell')
  for(let i=0;i<n;i++){
   const a=tau*i/n
   group(0,0,0,a)
   if(!mini){
    group(-.9*spread*.21,-.31*spread*.21,-.12*spread,0,.06*spread,-spread*.18)
    shape('plate0',0,0,0,1,1,1,[2,3,7].includes(i)?red:bone)
    group(0,0,0,0,PI)
    shape('plate1',0,0,0,.983,.983,.983,i%3===0?iron:darkRed)
    end();end()
    for(let k=0;k<6;k++){
     const a=-.04-k*.103
     box(.966*cos(a),.966*sin(a),.05,.08,.063,.17,k%3===0?stone:iron,a)
    }
   }
   box(.996,0,.045,.065,.09,.26,i%2?ink:brass)
   if(!mini)orb(1.03,0,.12,.028,coal,'bolt')
   end()
  }
  if(mini){
   for(let i=0;i<10;i++){
    group(0,0,0,tau*i/10)
    shape('plate0',0,0,0,1,1,1,[2,3,7].includes(i)?red:bone)
    end()
   }
  }
  disc(0,0,-.15,1.008,.115,coal)
  ring(0,0,-.115,1.012,red)
  ring(0,0,.18,.99,ink)
  ring(0,0,.2,.988,brass,true)
  // Heat sinks, busbar, standoff frames, telemetry booms.
  for(let i=0;i<4;i++){
   group(0,0,0,i*PI/2+.24)
   box(.99,0,-.045,.22,.24,.31,coal)
   box(1.088,0,.069,.11,.21,.23,i%2?red:bone)
   if(!mini){
    for(let j=-1;j<2;j++)box(1.097,j*.067,.177,.084,.031,.034,ink)
    for(const j of [-1,1]){
     const L=i%2?2.16:1.55
     line([1.12,j*.08,0],[L,j*.115,-1.47],.024,ink)
     line([L,j*.115,-1.47],[L+.24,j*.12,-1.91],.013,bone)
     orb(L,j*.115,-1.47,.038,red)
    }
    const p=[1.11,0,-.11],q=[1.23,0,-.43]
    line(p,q,.07,brass)
    line(q,[1.09,0,-.83],.045,iron)
    box(1.09,0,-.84,.22,.34,.19,red)
    box(1.09,0,-.91,.24,.38,.07,coal)
   }
   end()
  }
  if(!mini){
   for(let i=0;i<38;i++){
    const a=tau*i/38
    box(.966*cos(a),.966*sin(a),-.3,.045,.074,.155,i%4===0?brass:ink,a,-.1,.24)
   }
   group(.823+.289*spread,.265+.094*spread,.5-.25*spread,1.88,1.04+.18*spread)
   box(0,0,0,.45,.245,.042,red)
   tag('K-27',0,0,.022,.37,.183,chalk)
   end()
   group(.66+.247*spread,-.52-.178*spread,.535-.221*spread,.9,.99+.17*spread)
   box(0,0,0,.36,.225,.05,ink)
   for(let i=-3;i<=3;i++)box(.043*i,0,.033,.021,.185,.021,stone)
   end()
  }
  const pull=spread*.37
  group(0,0,pull*.45)
  for(const [z,r,d,c] of [[.805,.616,.14,ink],[.878,.607,.042,brass],[.91,.568,.091,red],[.964,.512,.082,coal],[1.01,.463,.035,grey],[1.04,.452,.044,ink]])
   disc(0,0,z,r,d,c)
  group(0,0,pull*.69,t*.082)
  ring(0,0,1.076,.454,bone)
  ring(0,0,1.056,.389,red)
  if(!mini){
   for(let i=0;i<64;i++){
    let a=tau*i/64
    box(.59*cos(a),.59*sin(a),.914,.037,.023,.052,i%8?iron:bone,a)
    if(i%4===0)disc(.498*cos(a),.498*sin(a),1.016,.019,.036,brass,'bolt')
    if(i%2===0)box(.415*cos(a),.415*sin(a),1.069,.026,.008,.01,i%8?stone:hot,a,0,0,glow)
   }
   for(let i=0;i<9;i++){
    group(0,0,1.062,i*tau/9-t*.24)
    box(.252+.04*spread,-.084,0,.105,.23,.015,i%2?iron:0x303b40,.46)
    end()
   }
  }
  const k=.195+.013*sin(2*t)+.06*spread
  ring(0,0,1.082,k+.038,brass)
  orb(0,0,1,k+.016,0x561713)
  group(0,0,.065*spread)
  disc(0,0,1.16,k*.77,.03,hot,'cyl',glow)
  disc(0,0,1.18,k*.51,.045,0xffd164,'cyl',glow)
  orb(0,0,1.195,k*.36,chalk,'orb',glow)
  light(0,0,1.25,1.35+.32*sin(t*3),0xff4211)
  end()
  end();end()
 }
 return sputnik
}
