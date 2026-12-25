'use strict'
// The outer ring is the actual acquisition radius. The two portals mark the
// crossing planes. Everything advances on the same clock as the actors.
const MagicArt=(()=>{
 const colors={gate:'#5733af',frost:'#007596',star:'#4d2d98',bond:'#ae1749'}
 const ink=k=>colors[k]||'#52338c'
 const lit=s=>s.seal?.until>s.t
 const points=(n,f)=>Array.from({length:n+1},(_,i)=>f(TAU*i/n,i))
 function floor(s,g){
  const {rune:k,magic:p}=s.lab
  if(k==='none')return
  const c=ink(k),r=p.area,on=lit(s),t=s.t
  g.save()
  g.translate(p.site,5)
  g.globalAlpha=on?1:s.phase==='plan'||Magic.ready(s)?.73:.36
  const wash=g.createRadialGradient(0,0,0,0,0,r)
  wash.addColorStop(0,c+'40');wash.addColorStop(.75,c+'0c');wash.addColorStop(1,c+'36')
  g.fillStyle=wash;g.beginPath();g.arc(0,0,r,0,TAU);g.fill()
  const arc=(d,color,w,a=0,b=TAU)=>{
   g.beginPath();g.arc(0,0,d,a,b);g.strokeStyle=color;g.lineWidth=w;g.stroke()
  }
  arc(r,c,.051);arc(.96*r,'#ffffff',.038)
  arc(.83*r,c+'90',.027)
  const count=k==='frost'?6:k==='star'?5:k==='gate'?8:4
  g.rotate(t*(on?.46:.09))
  for(let i=0;i<count;i++){
   arc(r*.9,c,.071,.072,TAU/count-.072)
   g.beginPath();g.moveTo(.78*r,0);g.lineTo(.9*r,-.12);g.lineTo(1.04*r,0);g.lineTo(.9*r,.12);g.closePath()
   g.fillStyle=c;g.fill()
   g.beginPath();g.moveTo(.12*r,0);g.lineTo(.78*r,0)
   if(k==='frost'){
    for(const sign of [-1,1]){
     g.moveTo(.42*r,0);g.lineTo(.6*r,sign*r*.18)
     g.moveTo(.6*r,0);g.lineTo(.72*r,sign*r*.12)
    }
   }else{
    const angle=TAU*(k==='star'?2:1)/count
    g.lineTo(.78*r*cos(angle),.78*r*sin(angle))
   }
   g.strokeStyle=c+'86';g.lineWidth=.036;g.stroke()
   g.rotate(TAU/count)
  }
  arc(.29,c,.06);arc(.15,'white',.07)
  g.restore()
 }
 function model(s){
  if(s.lab.rune!=='frost')return
  for(const e of s.enemies)if(e.iced){
   for(let i=0;i<3;i++){
    const a=e.id+i*TAU/3,d=e.r*.85
    diamond(at(e.x+d*cos(a),e.y+d*sin(a),Dynamics.center(e)-.24*e.r,a,.32),.52*e.r,e.r*(1.5+.5*i),'aqua')
   }
  }
  let limit=75
  for(const q of s.fx)if(q.kind==='shatter'&&limit-->0){
   const f=q.age/q.life
   for(let i=0;i<5;i++){
    const a=i*2.4+q.x*5,r=(.9-.1*(i%3))*f*q.r,z=q.z*(1-f)+f*(1-f)*(3+i)
    diamond(at(q.x+r*cos(a),q.y+r*sin(a),z,a,a+4*f),.19*(1-f),.56*(1-f),i%3?'aqua':'white')
   }
  }
 }
 function gem([x,y],d,c,fill){
  ctx.beginPath();ctx.moveTo(x,y-d);ctx.lineTo(x+d*.57,y);ctx.lineTo(x,y+d);ctx.lineTo(x-d*.57,y);ctx.closePath()
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=1.55;ctx.stroke()
 }
 function halo([x,y],r,c){
  const light=ctx.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,c+'aa');light.addColorStop(1,c+'00')
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 function gate(s,x,exit){
  const c=exit?'#ad4b0d':ink('gate'),light=exit?'#ffe4a5':'#f4dfff'
  const pulse=clamp(1-(s.t-(s.seal?.warp??-1))/.46)
  const h=2.22+pulse*.23,d=Math.min(2.45,s.lab.magic.area)
  const at=(a,r)=>project(x+.32*r*cos(a),5+d*r*cos(a),h*(1+r*sin(a)))
  const loop=r=>points(64,a=>at(a,r))
  const p=project(x,5,h)
  ctx.globalAlpha=lit(s)?1:.58
  halo(p,S*h*(.99+pulse),c)
  stroke2d(loop(1),c,Math.max(3.5,S*.16))
  ctx.fillStyle=c+'25';ctx.fill()
  stroke2d(loop(1),light,Math.max(1.5,S*.063))
  stroke2d(loop(.86),c,1.6,[4,5])
  for(let i=0;i<9;i++){
   const a=i*TAU/9+s.t*(exit?1:-1)
   gem(at(a,1.09),S*(i%3?.092:.17),c,light)
  }
  for(const i of [-1,1]){
   const dx=i*.16*S
   stroke2d([offset(p,dx-S*.12,-.23*S),offset(p,dx+.11*S,0),offset(p,dx-S*.12,.23*S)],c,4)
   stroke2d([offset(p,dx-S*.12,-.23*S),offset(p,dx+.11*S,0),offset(p,dx-S*.12,.23*S)],light,1.9)
  }
  ctx.globalAlpha=1
 }
 function ice(s){
  for(const e of s.enemies)if(e.iced){
   const p=project(e.x,e.y,Dynamics.center(e)),d=S*(e.r+.19)
   const hex=points(6,a=>offset(p,d*sin(a),d*1.39*cos(a)))
   stroke2d(hex,'#008db6',2.8);ctx.fillStyle='#85efff57';ctx.fill()
   stroke2d(hex,'#e6ffff',1.1)
   stroke2d([hex[1],offset(p,-d*.3,-d*.52),hex[3],offset(p,d*.3,d*.54),hex[5]],'#eaffffcc',1.6)
  }
  for(const q of s.fx)if(q.kind==='shatter'){
   const f=q.age/q.life,p=screenPt(q),r=q.r*(1-(1-f)**3)*S
   ctx.globalAlpha=(1-f)*.85
   ellipse2d(p,r,r*C,'#0b94bd','#88efff27',1.6)
   ellipse2d(p,r*.9,r*C*.9,'#fff',null,1.8)
  }
 }
 function star(s){
  const {site:x,altitude:z}=s.lab.magic,a=project(x,5,z),t=s.t
  const on=lit(s),size=S*(on?1:.55),c=ink('star')
  ctx.globalAlpha=on?1:.55
  if(on){
   for(let i=0;i<3;i++){
    const trail=points(38,v=>{
     const r=1.35-.9*v/TAU,b=v+i*TAU/3+4*t
     return project(x+r*cos(b),5+r*sin(b),v/TAU*z)
    })
    stroke2d(trail,'#7f5cdf72',2.3)
    stroke2d(trail,'#fcf3ff',1,[5,8])
   }
  }
  halo(a,size*1.7,'#6741d9')
  ctx.save();ctx.translate(...a);ctx.scale(size,size)
  for(let i=0;i<2;i++){
   ctx.beginPath();ctx.ellipse(0,0,1.15,.4,i?.51:-.51,0,TAU)
   ctx.strokeStyle=i?'#7745be':'#b8771f';ctx.lineWidth=.095;ctx.stroke()
   ctx.strokeStyle=i?'#f0e0ff':'#fff2b0';ctx.lineWidth=.043;ctx.stroke()
  }
  ctx.rotate(.8*t)
  ellipse2d([0,0],.44,.44,'#fff4c5','#261446',.065)
  ctx.restore()
  gem(a,size*.32,c,'#fff7ce')
  for(let i=0;i<8;i++){
   const b=t*1.6+i*TAU/8,d=size*(1.28+.26*sin(4*b))
   gem(offset(a,d*cos(b),d*.61*sin(b)),size*(i%2?.07:.13),c,'#fff3bb')
  }
 }
 function threads(s){
  if(!lit(s))return
  const anchors=s.enemies.filter(e=>e.linked).sort((a,b)=>a.x-b.x)
  const tip=e=>project(e.x,e.y,Dynamics.center(e)+e.r+.4)
  for(const [i,e] of anchors.entries()){
   const a=tip(e),b=i?tip(anchors[i-1]):null
   const spark=clamp(1-(s.t-Math.max(e.echoAt??-1,e.struck??-1))/.38)
   if(b){
    const knot=f=>[mix(a[0],b[0],f),mix(a[1],b[1],f)-S*.36*sin(f*Math.PI)]
    const line=points(16,v=>knot(v/TAU))
    stroke2d(line,'#ffffff',5);stroke2d(line,'#bc0c48',3)
    stroke2d(line,'#ffac9f',1.1)
    if(spark)gem(knot(spark),S*.16,'#ff3767','#fffac2')
   }
   if(spark)halo(a,S*.84*spark,'#ff2c64')
   stroke2d([a,offset(a,0,S*.23)],ink('bond'),1.6)
   gem(a,Math.max(4,S*(.16+spark*.12)),ink('bond'),spark?'#ffeaac':'#ff7a99')
  }
 }
 function marks(s){
  const {rune:k,magic:p}=s.lab
  if(k==='none')return
  ctx.save()
  if(k==='gate'){
   gate(s,p.site,false);gate(s,p.exitX,true)
   if(s.t-(s.seal?.warp??-1)<.5){
    const v=(s.t-s.seal.warp)*2
    const trace=f=>project(mix(p.site,p.exitX,f),5,2.2+2.6*sin(f*Math.PI))
    ctx.globalAlpha=1-v
    stroke2d(points(36,a=>trace(a/TAU)),ink(k),2,[5,4])
    gem(trace(v),S*.24,ink(k),'#fff1a8')
   }
  }else if(k==='frost')ice(s)
  else if(k==='star')star(s)
  else if(k==='bond')threads(s)
  ctx.restore()
 }
 return {floor,model,marks,ink}
})()
