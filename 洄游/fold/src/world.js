'use strict'

function projectiles(s,time){
 for(const p of s.shots){
  const ang=Math.atan2(p.dx,p.dy)
  if(p.kind==='blade'){
   const a=p.age*4.8+p.slot*.96
   gear(p.x,p.y,p.z+p.air,a,time*1.9,true)
   if(p.guided)diamond(at(p.x,p.y,p.z+p.air+.46,time*7),.183,.24,'blue')
  }else if(p.kind==='rod'){
   box(at(p.x,p.y,p.z,ang,-1.565*clamp(p.time/.15)),.285,.31,1.66)
  }else{
   const dart=p.kind==='dart'||p.kind==='pilot'
   const angle=Math.PI*clamp(p.time/p.travel),arc=dart?1.66:.52
   const z=p.z+arc*sin(angle),rise=p.dz+arc*Math.PI*cos(angle)/p.travel
   box(at(p.x,p.y,z,ang,Math.atan2(rise,Math.hypot(p.dx,p.dy))),p.magnet?.226:dart?.087:.108,dart?.67:.86,.082,p.kind==='pilot'?'blue':dart?'glow':p.kind==='thread'?'glass':'light',.54,0)
  }
 }
 for(const p of s.fx){
  const t=p.age
  if(p.kind==='ring'){
   const r=t/p.life*p.r
   for(let j=0;j<34;j++){
    const a=j*TAU/34
    box(at(p.x+r*sin(a),p.y+r*cos(a),.07,a),r*.164,.081*(1-t*.8/p.life),.05,p.color,1,0)
   }
  }else if(p.kind==='ore'){
   const f=t/p.life
   diamond(at(mix(p.x,p.bx,f),mix(p.y,p.by,f),.54+sin(f*3)*1.51+f*.4,t*7),.145,.177,'lime')
  }else if(p.kind==='chip'){
   const z=Math.max(.055,p.z+p.dz*t-8*t*t),w=p.sz*clamp((p.life-t)*5)
   const a=at(p.x+p.dx*t,p.y+p.dy*t,z,t*6,p.dx+t*11,p.dy)
   box(a,1.77*w,.95*w,1.39*w,p.tint,.4,w>.12?.6:0)
  }
 }
}
function circle(x,y,r,line,fill){
 const [u,v]=project(x,y)
 ctx.beginPath();ctx.ellipse(u,v,r*S,r*S*C,0,0,TAU)
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(line){ctx.strokeStyle=line;ctx.stroke()}
}
function meter(x,y,z,f,width,color){
 const [u,v]=project(x,y,z),w=Math.max(26,width*S)
 ctx.fillStyle='#363340';ctx.fillRect(u-w/2,v-2,w,4)
 ctx.fillStyle=color;ctx.fillRect(u-w/2+1,v-1,(w-2)*clamp(f),2)
}

function groundRing(x,y,r,stroke,fill) {
  ctx.lineWidth=1.25
  circle(x,y,r,stroke,fill)
}
function introScale(){
  const tall=W<675 && H>W*1.18
  const narrow=H<480
  A=cos(.58);B=sin(.58);C=.434;V=Math.sqrt(1-C*C)
  S=tall?Math.min(W/5.45,H/8.91):Math.min(W/9.56,H/5.36)
  cx=W*(tall?.37:narrow?.605:.605)
  cy=H*(tall?.542:narrow?.824:.772)
  return tall
}
function drawCover(s,time,opt){
  const tall=introScale()
  const [x,y]=unproject(cx+S*1.92,cy-S*.71)
  const t={k:'saw',x,y,l:1,path:0,angle:0,kick:0,barrel:0,aim:0,disable:0}
  if(s.origin==='forge')t.k='rail'
  if(s.origin==='swarm')t.k='pod'
  towerModel(t,s,time*.68)
  if(s.origin==='swarm')for(let j=0;j<3;j++){
    const a=time*.85+j*TAU/3
    blossom({x:x+sin(a)*1.14,y:y+cos(a)*1.14,open:.63+.35*sin(time*1.31+.33*j),slot:a,aim:a,flash:0},time)
  }
  const target={...s,hero:{...s.hero,x:0,y:0,wave:0,move:0,walk:0}}
  pilot(target,time,true,tall?1.62:1.61,opt.decor)
  flush()
}
function worldMarks(s,opt) {
  if(s.phase==='fight'){
    for(const t of s.towers){
      if(t.k==='wall'&&t.hp>0&&t.hp<t.max)meter(t.x,t.y,2,t.hp/t.max,1.26,'#fafbff')
      if(t.k==='well')meter(t.x,t.y,2,t.charge/wellCap(t),1,'#c4ef4f')
    }
    for(const e of s.enemies){
      if(!foe[e.k].boss&&e.hp<e.max&&e.max>120)meter(e.x,e.y,e.k==='crown'?2.95:2.36,e.hp/e.max,1.1,'#eccdff')
    }
    for(const p of s.fx){
      const [x,y]=project(p.x,p.y,.92)
      if(p.kind==='line'){
        const [u,v]=project(p.bx,p.by,.85)
        ctx.lineWidth=1.7;ctx.globalAlpha=1-p.age/p.life
        ctx.strokeStyle=p.color==='violet'?'#742ca2':p.color==='lime'?'#dafa6c':'#162dcf'
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
        ctx.globalAlpha=1
      }
      if(p.kind==='text'){
        const f=p.age/p.life
        ctx.font='bold 14px "Segoe UI","Microsoft YaHei",sans-serif'
        ctx.textAlign='center'
        ctx.lineWidth=3;ctx.lineJoin='round'
        ctx.globalAlpha=clamp((1-f)*4)
        ctx.strokeStyle='white'
        ctx.fillStyle='#202539'
        ctx.strokeText(p.text,x,y-f*41-22)
        ctx.fillText(p.text,x,y-f*41-22)
        ctx.globalAlpha=1
      }
    }
    if(s.hero.manual){
      const h=s.hero
      if(Math.hypot(h.tx-h.x,h.ty-h.y)>.25)groundRing(h.tx,h.ty,.43,'#ffffffbc')
      groundRing(h.x,h.y,.59,'#ffffffd6')
      ctx.setLineDash([4,7]);ctx.lineWidth=1.2;ctx.strokeStyle='#243cff9e'
      for(const p of s.shots)if(p.kind==='blade'&&p.phase==='catch'&&p.slot===0){
        const [a,b]=project(p.tx,p.ty,.49),[c,d]=project(p.x,p.y,p.z+p.air)
        ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()
      }
      ctx.setLineDash([])
    }
  }
  if(s.phase==='plan'){
    const {selected,cursor,moving,hoverType}=opt
    if(selected){
      const t=selected.i!=null?s.towers[selected.i]:selected,k=t.k||hoverType
      if(k&&types[k].range){
        ctx.setLineDash([5,6]);groundRing(t.x,t.y,rangeOf(t.k?t:{k}),'#ffffffc9','#f3f4ff18');ctx.setLineDash([])
      }
      groundRing(t.x,t.y,.93,'white')
    }
    if(cursor&&(!selected||moving!=null)){
      const [x,y]=cursor,t=moving!=null?s.towers[moving]:null
      const ok=t?room(s,x,y,t.k,moving,t.l):room(s,x,y,'rail')||room(s,x,y,'wall')
      if(ok||t){
        const [u,v]=project(x,y)
        ctx.fillStyle=ok?'#fff':'#3e3451'
        ctx.fillRect(u-7,v-1,14,2);if(ok)ctx.fillRect(u-1,v-7,2,14)
        groundRing(x,y,.82,ok?'#ffffffbe':'#41384ba5')
      }
    }
  }
}
function drawWorld(s,time,opt={}){
  ctx.clearRect(0,0,W,H)
  if(opt.screen==='title')return drawCover(s,time,opt)
  camera()
  heart(s,time)
  for(const t of s.towers)towerModel(t,s,time)
  for(const t of s.roots)for(let i=-2;i<=2;i++){
    box(at(t.x+i*.35,t.y,.43,i*.08),.326,.34,.89,'white',.54,.7)
    diamond(at(t.x+i*.35,t.y,.94,time),.178,.28,'lime')
  }
  for(const z of s.zones)arcModel(at(z.x,z.y,.05),z.r,.084,'glass',19,1,time*.74)
  for(const u of s.units)blossom(u,time)
  for(const e of s.enemies)foeModel(e,time,s.phase==='fight')
  pilot(s,time,false,.81,opt.decor)
  projectiles(s,time)
  flush()
  ctx.save()
  worldMarks(s,opt)
  ctx.restore()
}
