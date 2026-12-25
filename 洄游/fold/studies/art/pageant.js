'use strict'
// Canvas stagecraft behind the bridge. Each scene is a pure sample of an AI cast.
const Pageant=(()=>{
 const effects={nova:'gate',quake:'gravity',winter:'clock',verdict:'eye',dance:'mirror',swarm:'hive',pierce:'sun'}
 function read(s){
  if(s.phase==='plan'||!s.hero.role)return
  const h=s.hero,w=h.wind
  const k=HeroDesk.signature[h.role],id=effects[k]
  const f=s.fx.findLast(v=>v.kind==='heroFX'&&v.type===k)
  const casting=w?.k===k
  const event=h.history.find(e=>e.k===k)
  if(!id||!casting&&!f&&!event)return
  const z=h.zones.find(v=>v.k===k)
  const span=Math.max(.98,Math.min(3.8,f?.life||0),k==='winter'&&z?Math.min(2.7,z.p.time):0)
  const age=casting?0:f?.age??s.t-event.t
  if(age>=span)return
  const progress=casting?clamp((s.t-w.from)/Math.max(dt,w.end-w.from)):1
  const q=k==='verdict'?{x:.4,y:5}:casting?Heroes.aimPoint(s):f||z||event.place||h
  const fade=clamp((span-age)/.48)*clamp(progress*2)
  return {id,k,q,fade,t:s.t,progress,age,span}
 }
 const pi=Math.PI,gold='#ffc96d',pearl='#fffbd3',cyan='#92f7ff'
 let g
 function trace(a){
  g.beginPath()
  for(const [x,y] of a)g.lineTo(x,y)
 }
 function line(a,c,w=1){
  trace(a);g.lineWidth=w;g.strokeStyle=c;g.stroke()
 }
 function tile(a,c,b,w=1){
  trace(a);g.closePath();g.fillStyle=c;g.fill()
  if(b){g.lineWidth=w;g.strokeStyle=b;g.stroke()}
 }
 function disk(x,y,r,c,w=1,fill=null,ry=r){
  if(r<=0||ry<=0)return
  g.beginPath();g.ellipse(x,y,r,ry,0,0,TAU)
  if(fill){g.fillStyle=fill;g.fill()}
  if(c){g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 }
 function ray(x,y,r,c,a=1){
  const d=g.createRadialGradient(x,y,0,x,y,r)
  d.addColorStop(0,c);d.addColorStop(.4,c+'73');d.addColorStop(1,c+'00')
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=a
  g.fillStyle=d;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
 }
 function gradient(x,y,v,w,...colors){
  const d=g.createLinearGradient(x,y,v,w)
  colors.forEach((c,i)=>d.addColorStop(i/(colors.length-1),c));return d
 }
 function glint(x,y,r,c=pearl,n=4){
  tile(Array.from({length:n*2},(_,i)=>[x+cos(i*pi/n)*r*(i%2?.19:1),y+sin(i*pi/n)*r*(i%2?.19:1)]),c)
 }
 function radial(n,t,fn){
  for(let i=0;i<n;i++){g.save();g.rotate(i*TAU/n+t);fn(i);g.restore()}
 }
 function pair(fn){
  for(const j of [-1,1]){g.save();g.scale(j,1);fn(j);g.restore()}
 }
 function gate({progress:p,t,age}){
  const a=1-(1-p)**3
  ray(0,-42,265,'#f69349',.51)
  radial(64,t*.032,i=>{
   const r=i%4?206:294
   tile([[-2,-61],[i%3?5:13,-r],[10,-90]],gradient(0,-65,0,-r,'#ffd882aa','#e7906500'))
  })
  for(let i=0;i<3;i++)disk(0,-4,106+i*13,i===1?'#ffc46c99':gold,1)
  radial(24,-t*.072,i=>{
   glint(0,-119,i%3?3:8,pearl)
   line([[0,-124],[0,-131]],gold)
  })
  const arch=(r,y)=>[[0,-1.66*r+y],[.68*r,-1.1*r+y],[r,-.55*r+y],[r,63],[-r,63],[-r,-.55*r+y],[-.68*r,-1.1*r+y]]
  tile(arch(88,0),gradient(0,-139,0,74,'#283157','#7b4070','#f7b467'),gold,3)
  tile(arch(79,1),gradient(0,-107,0,44,'#aa5560','#fff9d7','#ffa736'),pearl,1.6)
  pair(()=>{
   for(let i=0;i<4;i++){
    const x=90+i*22,y=-100+22*i
    tile([[x-10,66],[x-10,y+30],[x,y-31],[x+10,y+30],[x+10,66]],gradient(x-10,0,x+10,0,'#28193c','#a46656','#462a4e'),gold)
    line([[x,y-26],[x,62]],pearl,1.25)
    glint(x,y-27,7)
    for(let j=0;j<3;j++)line([[x-11,y+24+6*j],[x+11,y+24+6*j]],gold)
   }
   // Door leaves pivot toward the viewer, displaying their gilded inner panels.
   const x=74-72*cos(1.98*a),y=24*sin(1.98*a)
   const door=[[75,-53],[x,-126+y*.36],[x,65+y],[75,65]]
   tile(door,gradient(75,0,x,0,'#23174b','#7e456e','#352146'),gold,2)
   line([[x,-123+y*.36],[x,61+y]],pearl,3)
   const dx=x-75
   for(const d of [.19,.31,.73,.84])line([[75+dx*d,-53-56*d],[75+dx*d,58+y*d]],gold,1)
   glint(x-dx*.5,-14,10,gold)
  })
  if(p>.36){
   g.save();g.globalAlpha*=clamp((p-.36)*2)
   tile([[-19,-60],[19,-60],[99,245],[-99,245]],gradient(0,-55,0,206,'#ffffec','#ffcd7f84','#fc864500'))
   ray(0,-52,88,'#ffbf65',.75+.14*cos(age*23));glint(0,-53,40)
   g.restore()
  }
 }
 function clock({age,progress:p,t,k}){
  const a=p<1?p**.57:1
  g.scale(1.13,.97)
  ray(0,0,237,'#56cdfb',.57)
  disk(0,0,131,cyan,2,'#0d2b54cd');disk(0,0,124,'#f5ffff',1)
  disk(0,0,104,'#fdf5c1',1.2);disk(0,0,94,cyan)
  radial(60,0,i=>{
   line([[0,-122],[0,i%5?-115:-105]],i%5?cyan:pearl,i%5?1.3:3)
   if(!(i%5)){
    const d=i/5
    tile([[-5,-130],[0,-148],[5,-130],[0,-122]],'#9fedff',pearl)
    g.font='bold 14px Georgia';g.fillStyle=pearl;g.textAlign='center'
    g.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][d],0,-79)
   }
  })
  radial(6,a*.6,i=>{
   tile([[0,-76],[8,-43],[0,0],[-8,-43]],'#56d7ff4f',cyan,.85)
   line([[-17,-54],[0,-32],[17,-54]],'#9ce7ffaa',1)
   line([[-25,-43],[0,-27],[25,-43]],'#ffffff99',1)
  })
  for(const [theta,r] of [[-2.4+1.52*a,63],[-4.8+5.56*a,101]]){
   g.save();g.rotate(theta);tile([[0,18],[-5,-9],[0,-r],[5,-9]],'#fff4b3',gold,1.4)
   line([[0,10],[0,-r+5]],'#382642',1);g.restore()
  }
  disk(0,0,9,pearl,2,'#1964ac');glint(0,0,7)
  const locked=k==='winter'&&p===1? t-age:t
  for(let i=0;i<74;i++){
   const x=sin(i*7.143)*353,y=310*((i*.317+locked*.37)%1)-126
   if(Math.hypot(x,y)<130)continue
   glint(x,y,i%5?2:6,i%3?cyan:pearl,6)
  }
 }
 function eye({progress:p,t,age}){
  const h=55*clamp(p*1.2),v=Math.min(1,age*6)
  ray(0,0,271,'#ef512d',.55)
  for(const r of [84,89,115,131])disk(0,0,r,'#ffbf66ac',1)
  radial(36,-.14*t,i=>{
   const r=i%3?123:159
   tile([[-2,-89],[0,-r],[2,-89]],gold)
   if(!(i%3))glint(0,-139,5)
  })
  pair(()=>{
   for(let i=0;i<7;i++){
    const x=224-i*9,y=-81+i*23,a=25*sin(i*.52)
    tile([[92,0],[143,-a],[x,y],[160,12+i*3]],gradient(101,0,x,0,'#4a1428','#bf533d','#ffefb7'),gold)
   }
  })
  const almond=(x,r)=>{
   g.beginPath();g.moveTo(-x,0)
   g.bezierCurveTo(-.22*x,-1.37*r,.22*x,-1.37*r,x,0)
   g.bezierCurveTo(.22*x,1.37*r,-.22*x,1.37*r,-x,0);g.closePath()
  }
  almond(157,h+13);g.fillStyle='#160e28';g.fill();g.strokeStyle=gold;g.lineWidth=2.6;g.stroke()
  g.save();almond(138,h);g.clip()
  g.fillStyle=gradient(0,-55,0,55,'#eb723f','#fffbd5','#ffa540');g.fillRect(-140,-58,280,116)
  g.translate(0,-12*(1-p)+9*v)
  disk(0,0,51,pearl,2,'#310f2a');disk(0,0,45,gold,2,'#bc3825')
  radial(40,.22*t,i=>line([[0,17],[0,i%2?37:44]],i%3?gold:'#ff6f3c',i%2?1:2))
  disk(0,0,24,gold,2,'#18091c')
  tile([[0,-38],[7,0],[0,38],[-7,0]],pearl)
  glint(-15,-17,10);ray(0,0,61,'#ff763a',.38);g.restore()
  glint(0,-98,18);glint(0,89,8)
  if(age>0){
   tile([[-4,0],[4,0],[21,302],[-21,302]],gradient(0,0,0,279,'#ffdd8d','#ff811f19'))
   ray(0,0,77,'#ffbf68',.66*(1-v))
  }
 }
 function gravity({t,progress:p,age,span}){
  const u=clamp(age/span),up=p*(1-u**3)
  g.save();g.rotate(-.21)
  ray(0,0,187,'#dd613b',.65)
  disk(0,0,66,'#fff4cd',3,'#100f21')
  for(let i=0;i<6;i++){
   const a=-t*2+i*pi/3
   disk(0,0,80+12*i,i%2?'#fedb88bd':'#ff795184',2,null,24+i*5)
   glint(cos(a)*(80+12*i),sin(a)*(24+i*5),6)
  }
  g.restore()
  for(let i=0;i<32;i++){
   const a=i*2.4+t*1.25,r=122+(i%7)*21
   const x=r*cos(a),y=164-up*(125+sin(a)*104+cos(i*7)*51)
   g.save();g.translate(x,y)
   line([[0,50*up],[0,-3]],gradient(0,45,0,0,'#fad68200','#ffd08d'),1)
   g.rotate(t*(i%3-1)+i);const size=3+(i%6)**1.66;g.scale(size,size)
   tile([[-1,0],[0,-1],[.91,-.42],[.65,.7],[-.52,1]],'#291b36',gold,.07)
   tile([[-1,0],[0,-1],[.91,-.42],[.05,.16]],i%2?'#d47655':'#9f675c')
   tile([[.91,-.42],[.65,.7],[-.52,1],[.05,.16]],'#764348')
   g.restore()
  }
 }
 function mirror({t,age,progress:p},field,x,y,r){
  const y0=12
  g.save();g.translate(0,y0);g.scale(1,-1)
  // Reflect the cached bridge deck in thin strips with traveling wave offsets.
  const opacity=g.globalAlpha
  const Y=cy-5*A*S*C
  const step=r*6
  for(let i=-18;i<46;i++){
   const a=Y+i*step
   if(a<0||a>=H)continue
   g.globalAlpha=opacity*.72*clamp((i+18)/13)*clamp((46-i)/26)
   g.drawImage(field,0,a*D,field.width,step*D,-x/r+sin(t*4+i*.83)*(i%3?1:4),i*6,W/r,6.64)
  }
  g.restore()
  ray(0,y0,137,'#28f6ea',.46)
  line([[-420,y0],[420,y0]],gradient(-400,0,400,0,'#00ffc600',pearl,'#39eeff00'),2)
  for(let i=0;i<8;i++){
   const u=(i*.125+age*.5+p*.21)%1
   disk(0,y0,355*u,cyan+'76',1,null,24*u)
  }
  for(let i=0;i<18;i++){
   const x=cos(i*3.66)*288,y=-25-81*(.5+.49*sin(i*7+t))
   g.save();g.translate(x,y);g.rotate(.54*cos(i+t))
   tile([[0,-33],[6,-5],[0,19],[-6,0]],gradient(0,-30,0,20,'#edfaffba','#14759d5d','#a6ffe5'),cyan)
   glint(0,-31,i%2?2:5);g.restore()
  }
 }
 function hive({t,progress,age}){
  ray(0,0,197,'#e77519',.58)
  disk(0,0,108,gold,2,'#391c21')
  disk(0,0,120,gold,1)
  radial(36,t*.46,i=>{
   tile([[-6,-109],[-5,-117],[5,-117],[6,-109]],i%3?gold:pearl)
   if(i%6===0)glint(0,-122,9)
  })
  const cell=(x,y,r,c)=>{
   const points=Array.from({length:6},(_,i)=>[x+r*cos(i*pi/3),y+r*sin(i*pi/3)])
   tile(points,c,gold,1.7)
  }
  radial(6,-t*.18,()=>{
   const r=44+26*progress+12*clamp(age*5)
   cell(0,-r,24,'#904821')
   cell(0,-r,15,'#492923')
   glint(0,-r,11+4*sin(t*9),pearl)
   line([[0,-r+21],[0,-30]],gold,2)
  })
  cell(0,0,38,'#b9642b');cell(0,0,30,'#ffe68a')
  ray(0,0,70,'#ffc048',.83);glint(0,0,34,pearl,6)
  pair(()=>{
   for(let i=0;i<3;i++){
    const x=116+(102-17*i)*progress,y=-69+51*i+sin(t*16)*7
    tile([[95,-23+i*13],[x,y-16],[x-18,y+16],[106,1+i*15]],gradient(95,0,x,0,'#cb7529','#fce0949f','#ffffe4'),gold)
   }
  })
 }
 function sun({progress:p,t,age}){
  const split=clamp(age*5.6),r=77+19*p
  ray(0,0,238,'#ffbf48',.62)
  radial(32,t*.08,i=>{
   const v=i%4?117:155
   tile([[-3,-r],[0,-v],[3,-r]],i%2?gold:pearl)
  })
  g.save();g.rotate(-.32)
  for(const d of [-1,1]){
   g.save();g.scale(1,d);g.translate(0,split*16)
   g.beginPath();g.arc(0,0,r,0,pi);g.closePath()
   g.fillStyle=gradient(0,0,0,r,'#fffcbe','#ff9c36','#bc4723');g.fill()
   g.strokeStyle=pearl;g.lineWidth=2;g.stroke()
   g.beginPath();g.arc(0,0,r*.83,0,pi);g.stroke()
   g.restore()
  }
  const x=-202+153*p+334*split
  tile([[x+27,0],[x-23,-14],[x-12,0],[x-23,14]],pearl,gold,2)
  line([[x-218,0],[x,0]],pearl,4)
  for(let i=0;i<3;i++)line([[x-191-i*9,-14],[x-173-i*9,0],[x-191-i*9,14]],'#84eed5',3)
  if(age>0){
   line([[-261,0],[241,0]],gradient(-261,0,241,0,'#63f3d300',pearl,'#63f3d300'),5)
   glint(0,0,47,'#ffffff');ray(0,0,81,'#fff9a8',.85)
  }
  g.restore()
 }
 const paint={gate,clock,eye,gravity,mirror,hive,sun}
 const hues={gate:'#361046',eye:'#340f21',clock:'#052444',mirror:'#073248',gravity:'#320f28',hive:'#452022',sun:'#083235'}
 function draw(s,layer,field){
  const data=read(s)
  if(!data||!data.fade)return
  const {q,fade,id}=data
  g=layer
  const base=project(q.x,q.y,.12)
  const b=LabUI.bounds(),room=W-b.left
  const y=Math.max(24,base[1]-S*(id==='eye'?7.4:id==='gate'?5.53:4.69))
  const r=clamp(Math.min(S/45,room/478,Math.max(102,base[1]-b.top)/251),.25,2)
  const x=clamp(base[0],b.left+143*r,W-143*r)
  g.save();g.globalAlpha*=fade
  g.fillStyle=gradient(0,0,0,H,hues[id]+'c2','#0a1028be','#08152e61')
  g.fillRect(0,0,W,H)
  g.translate(x,y);g.scale(r,r)
  paint[id](data,field,x,y,r)
  g.restore()
 }
 return {read,draw}
})()
