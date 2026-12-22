'use strict'

function projectiles(s,time,calm){
 for(const p of s.shots){
  if(p.kind==='shell'){
   const r=p.secondary?.31:.53
   diamond(at(p.x,p.y,p.z,time*6,.63),r,r*1.4,p.secondary?'lime':'blue')
   continue
  }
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
  if(calm&&p.kind==='chip')continue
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
function introScale(setup){
  const tall=matchMedia('(max-width:760px) and (orientation:portrait)').matches
  const narrow=H<480
  A=cos(.58);B=sin(.58);C=.434;V=Math.sqrt(1-C*C)
  if(tall){
    const top=setup?16:($('welcome')?.querySelector('h1')?.getBoundingClientRect().bottom||H*.20)+19
    const bottom=setup?$('setup').getBoundingClientRect().top-9:H*.66-12
    S=Math.max(1,Math.min(W/5.65,(bottom-top)/3.81))
    cx=W/2-.85*S
    cy=(bottom+top)*.5+1.54*S
  }else{
    S=Math.min(W/9.56,H/5.36)
    cx=W*.605
    cy=Math.min(H*(narrow?.824:.772),H*.50+1.57*S)
  }
  return tall
}
function drawCover(s,time,opt){
  const tall=introScale(opt.setup)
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
function drawAim(s,a){
  const t=s.towers[a.i]
  if(!t||t.hp<=0)return
  const n=wallAmmo(t),half=(n-1)/2
  const ready=s.t>=t.erect+.8,ok=validAim(t,a)&&ready
  const [x,y]=project(a.x,a.y)
  ctx.save()
  ctx.lineCap='round'
  if(ok){
    for(let j=-half;j<=half;j++){
      const v=rodVector(t,j,a)
      const [u,w]=project(v.x,v.y,.68)
      const [endX,endY]=project(a.x+v.dx*.166,a.y+v.dy*.166)
      ctx.lineWidth=Math.abs(j)===half?1.5:.87
      ctx.strokeStyle=Math.abs(j)===half?'#fffffff2':'#ffffff94'
      ctx.beginPath();ctx.moveTo(u,w);ctx.lineTo(x,y);ctx.lineTo(endX,endY);ctx.stroke()
    }
  }
  const r=clamp(S*.34,12,23)
  ctx.lineWidth=2.4
  ctx.beginPath()
  ctx.arc(x,y,r,0,TAU)
  ctx.strokeStyle=ok?markColors.valid:markColors.alert
  ctx.stroke()
  ctx.fillStyle=ok?markColors.aim:markColors.alert
  ctx.beginPath();ctx.arc(x,y,3.45,0,TAU);ctx.fill()
  ctx.textAlign='center'
  ctx.font='bold 13px "Segoe UI","Microsoft YaHei",sans-serif'
  const label=ok?n+' 杆':ready?'取消':'拼合中'
  const width=ctx.measureText(label).width+17
  ctx.fillRect(x-width*.5,y-r-29,width,23)
  ctx.fillStyle='white'
  ctx.fillText(label,x,y-r-13)
  ctx.restore()
}
// Draw a single arrival marker per active front. Clamp markers to the safe
// viewport so a zoomed-in player can still read attacks outside the camera.
function approaches(s,calm){
  const plan=s.phase==='plan',marks=new Map()
  if(plan){
    for(const p of s.packs){
      if(p.k==='husk'||marks.has(p.lane)&&p.k!=='siege')continue
      marks.set(p.lane,{p,dist:12.85})
    }
  }else{
    for(const p of s.queue){
      if(p.at-s.t>3)break
      if(p.k==='husk'){
        ctx.setLineDash([3,5]);groundRing(p.x,p.y,1.05,'#fff9','#76479722');ctx.setLineDash([])
      }else if(!marks.has(p.lane))marks.set(p.lane,{p,dist:14.4})
    }
    const seen=new Set()
    for(const e of s.enemies){
      const [x,y]=project(e.x,e.y,.56)
      if(x>5&&x<W-5&&y>10&&y<H-10)seen.add(e.lane)
    }
    for(const e of s.enemies)if(!seen.has(e.lane)&&!marks.has(e.lane))marks.set(e.lane,{p:e,dist:0})
  }
  const padX=W<600?29:41,padY=H<480?72:W<760?100:118
  const drawn=[]
  for(const [lane,{p,dist:radius}] of marks){
    const f=fronts[lane]
    const [x,y]=radius?project(f.x*radius,f.y*radius):project(p.x,p.y)
    const margin=p.k==='siege'?46:padX
    const outerWall=plan&&s.walls.some(w=>w.face===lane&&dist(w,core)>9)
    const shift=outerWall&&W>760?Math.sign(x-cx)*Math.min(120,S*2.94):0
    const u=clamp(x+shift,margin,W-margin),v=clamp(y,padY,H-padY)
    const alert=foe[p.k].boss||p.flank||p.risk||p.k==='siege'
    const light=plan||x!==u||y!==v||!radius
    const a=Math.atan2(C*(A*f.y-B*f.x),-A*f.x-B*f.y)
    const pulse=calm||plan?0:1.7*sin(s.t*5.6)
    let base=v
    for(const [xx,yy] of drawn)if(Math.abs(xx-u)<60&&Math.abs(base-yy)<42)base+=v<H/2?45:-45
    drawn.push([u,base])
    ctx.save()
    ctx.translate(u,base)
    ctx.rotate(a)
    ctx.lineJoin='miter'
    ctx.lineWidth=3.1
    for(const n of [-3,4]){
      ctx.beginPath();ctx.moveTo(n-4+pulse,-7);ctx.lineTo(n+1+pulse,0);ctx.lineTo(n-4+pulse,7)
      ctx.strokeStyle=alert?markColors.alert:'#fff';ctx.stroke()
    }
    ctx.rotate(-a)
    if(light){
      const label=laneName[lane]+(p.k==='siege'?' · 投矛':'')
      ctx.textAlign='center'
      ctx.font='bold 12px "Segoe UI","Microsoft YaHei",sans-serif'
      ctx.fillStyle=alert?markColors.alert:markColors.text
      ctx.lineWidth=2.8;ctx.strokeStyle=markColors.outline;ctx.lineJoin='round'
      ctx.strokeText(label,0,base<H/2?24:-14)
      ctx.fillText(label,0,base<H/2?24:-14)
    }
    ctx.restore()
  }
}
function signals(s,calm){
  if(s.arena)return approaches(s,calm)
  const marked=new Set()
  for(const p of s.queue){
    const remaining=p.at-s.t
    if(remaining>3)break
    if(p.k==='husk'){
      ctx.setLineDash([3,5])
      groundRing(p.x,p.y,1.05,'#fff9','#76479722')
      ctx.setLineDash([])
      continue
    }
    const lane=Math.sign(p.x)
    if(marked.has(lane))continue
    marked.add(lane)
    const [x,y]=project(p.x,(p.y||10.42)+.13)
    const pulse=calm?0:.12*sin(6.3*remaining)
    const size=clamp(S*.33,10,22)
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(Math.atan2(C*A,-B))
    ctx.scale(size,size)
    ctx.lineJoin='miter'
    ctx.globalAlpha=.87
    ctx.strokeStyle='#f8f8fd'
    ctx.lineWidth=.08
    ctx.fillStyle=foe[p.k].boss||p.risk||p.flank?'#682ba5':'#353746'
    for(const step of [-.68,0]){
      ctx.beginPath()
      ctx.moveTo(step+pulse,-.58)
      ctx.lineTo(step+pulse+.45,0)
      ctx.lineTo(step+pulse,.58)
      ctx.lineTo(step+pulse-.33,.58)
      ctx.lineTo(step+pulse+.09,0)
      ctx.lineTo(step+pulse-.33,-.58)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
    ctx.restore()
  }
}
function huskLabel(a){
  const [x,y]=project(a.x,a.y,.83)
  const dy=Math.max(25,S*1.2)
  return [x,y,y-dy-10,clamp(x,39,W-39)]
}
function huskAt(s,x,y){
  for(const a of s.husks){
    const [u,v,line,labelX]=huskLabel(a)
    if(Math.hypot(u-x,v-y)<Math.max(23,S*.94)||Math.abs(line-y)<17&&Math.abs(x-labelX)<41)return a
  }
  return null
}
function markHusk(s,a,opt){
  const [x,y,line,labelX]=huskLabel(a)
  const t=a.left/a.life,signal=dist({x:s.hero.tx,y:s.hero.ty},a)<1.36&&s.hero.manual
  const label=signal?'前往中':opt.tips?'点茧收养':'眠茧'
  ctx.save()
  ctx.font='bold 12px "Segoe UI","Microsoft YaHei",sans-serif'
  const w=ctx.measureText(label).width+18
  ctx.fillStyle=signal?markColors.aim:'#4c2869'
  ctx.fillRect(labelX-w*.5,line-12,w,24)
  ctx.fillStyle='white'
  ctx.textAlign='center'
  ctx.fillText(label,labelX,line+4)
  ctx.fillStyle='#b4b1c7';ctx.fillRect(labelX-w*.5,line+12,w,3)
  ctx.fillStyle=markColors.positive;ctx.fillRect(labelX-w*.5,line+12,w*t,3)
  ctx.lineWidth=1.55;ctx.strokeStyle='#fff'
  ctx.beginPath();ctx.arc(x,y,clamp(S*.95,21,59),-TAU/4,-TAU/4+t*TAU);ctx.stroke()
  ctx.restore()
}
function buildMask(s,opt){
  const t=opt.moving!=null?s.towers[opt.moving]:null
  const [wide,narrow]=opt.stationing?[.36,.36]:sizeOf(t?.k||'rail',t?.l||1)
  const span=opt.stationing?5.45:6.25-wide
  const rotated=s.arena&&t?.k==='wall'
  const exclude=(x,y,r,v)=>{
    ctx.beginPath();ctx.rect(-30,-30,60,60)
    if(v)ctx.rect(x-r,y-v,r*2,v*2)
    else {ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,TAU)}
    ctx.clip('evenodd')
  }
  // A wall changes orientation at the diagonals. Clip each pair of sectors
  // separately, since their clearances around adjacent towers are different.
  for(let side=0;side<=(rotated?1:0);side++){
    const w=side?narrow:wide,h=side?wide:narrow
    ctx.save()
    ctx.transform(S*A,S*C*B,S*B,-S*C*A,cx,cy)
    ctx.beginPath()
    if(s.arena)ctx.arc(0,0,opt.stationing?postRadius:fieldRadius-wide,0,TAU)
    else ctx.rect(-span,opt.stationing?.12:.2,span*2,opt.stationing?9.53:7.75)
    ctx.clip()
    if(rotated){
      ctx.beginPath()
      for(const n of [-18,18]){
        ctx.moveTo(0,0)
        ctx.lineTo(n,n);ctx.lineTo(side?n:-n,side?-n:n);ctx.closePath()
      }
      ctx.clip()
    }
    exclude(0,0,opt.stationing?1.68:2)
    if(!opt.stationing){
      exclude(0,0,w+.85,s.arena?h+.85:1.55)
      if(s.rally)exclude(s.rally.x,s.rally.y,w+.36,h+.36)
    }
    for(const u of s.towers){
      if(t===u)continue
      const [x,y]=bounds(s,u.k,u.l,u.x,u.y)
      exclude(u.x,u.y,w+x+(opt.stationing?0:.13),h+y+(opt.stationing?0:.16))
    }
    ctx.fillStyle=markColors.zone
    ctx.fillRect(-20,-20,40,40)
    ctx.restore()
  }
  if(s.arena&&!s.info.final&&!opt.stationing){
    ctx.save();ctx.setLineDash([6,7]);groundRing(0,0,interceptRadius,'#ffffffdb');ctx.restore()
  }
}
function footprint(s,x,y,t,ok){
  const [w,h]=bounds(s,t.k,t.l,x,y)
  const poly=[[-w,-h],[-w,h],[w,h],[w,-h]]
  ctx.beginPath()
  for(const [u,v] of poly)ctx.lineTo(...project(x+u,y+v))
  ctx.closePath()
  ctx.lineWidth=1.45
  ctx.strokeStyle=ok?markColors.valid:markColors.invalid
  ctx.fillStyle=ok?'#8ea1ef6b':'#9d51cf59'
  ctx.fill();ctx.stroke()
  if(ok&&types[t.k].range){
    ctx.setLineDash([5,6])
    groundRing(x,y,rangeOf(t),'#f9faffce')
    if(types[t.k].minRange)groundRing(x,y,types[t.k].minRange,markColors.blind)
    ctx.setLineDash([])
  }
}
function worldMarks(s,opt) {
  if(s.phase==='fight'){
    if(opt.warnings)signals(s,opt.calm)
    for(const t of s.towers){
      if(t.k==='wall'&&t.hp>0&&t.hp<t.max)meter(t.x,t.y,2,t.hp/t.max,1.26,'#fafbff')
      if(t.k==='well')meter(t.x,t.y,2,t.charge/wellCap(t),1,markColors.positive)
    }
    for(const p of s.shots)if(p.kind==='shell'&&!p.secondary){
      ctx.save();ctx.setLineDash([3,5]);groundRing(p.tx,p.ty,p.radius,'#fff9');ctx.restore()
    }
    for(const e of s.enemies){
      if(e.barrier>0)meter(e.x,e.y,2.36,e.barrier/e.shieldMax,1.17,markColors.shield)
      if(e.trait&&S>12){
        const [u,v]=project(e.x,e.y,2.64)
        ctx.save()
        ctx.font='bold 11px "Segoe UI","Microsoft YaHei",sans-serif'
        ctx.textAlign='center';ctx.lineWidth=3;ctx.lineJoin='round'
        ctx.strokeStyle=markColors.outline;ctx.fillStyle=markColors.alert
        const label=mutations[e.trait].name+' '+e.level
        ctx.strokeText(label,u,v-2);ctx.fillText(label,u,v-2)
        ctx.restore()
      }
      if(e.windup>0){
        ctx.save()
        ctx.beginPath();ctx.moveTo(...project(e.x,e.y,1.3));ctx.lineTo(...project(0,0,1.3))
        ctx.strokeStyle=markColors.danger;ctx.lineWidth=1.4;ctx.setLineDash([4,6]);ctx.stroke();ctx.restore()
        meter(e.x,e.y,2.81,e.windup/4,1.42,markColors.positive)
      }
      if(!foe[e.k].boss&&e.hp<e.max&&e.max>120)meter(e.x,e.y,e.k==='crown'?2.95:2.36,e.hp/e.max,1.1,'#eccdff')
    }
    for(const p of s.fx){
      const [x,y]=project(p.x,p.y,.92)
      if(p.kind==='line'){
        const [u,v]=project(p.bx,p.by,.85)
        ctx.lineWidth=1.7;ctx.globalAlpha=1-p.age/p.life
        ctx.strokeStyle=p.color==='violet'?markColors.danger:p.color==='lime'?markColors.positive:markColors.line
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
        ctx.globalAlpha=1
      }
      if(p.kind==='text'){
        const f=p.age/p.life
        ctx.font='bold 14px "Segoe UI","Microsoft YaHei",sans-serif'
        ctx.textAlign='center'
        ctx.lineWidth=3;ctx.lineJoin='round'
        ctx.globalAlpha=clamp((1-f)*4)
        ctx.strokeStyle=markColors.stroke
        ctx.fillStyle=markColors.caption
        ctx.strokeText(p.text,x,y-f*41-22)
        ctx.fillText(p.text,x,y-f*41-22)
        ctx.globalAlpha=1
      }
    }
    for(const a of s.husks)markHusk(s,a,opt)
    if(opt.aim)drawAim(s,opt.aim)
    if(s.hero.manual){
      const h=s.hero
      if(Math.hypot(h.tx-h.x,h.ty-h.y)>.25)groundRing(h.tx,h.ty,.43,'#ffffffbc')
      groundRing(h.x,h.y,.59,'#ffffffd6')
      if(s.origin==='forge'&&h.move>.2)groundRing(h.x,h.y,3.6,'#f5ddffcb','#ead2ff15')
      ctx.setLineDash([4,7]);ctx.lineWidth=1.2;ctx.strokeStyle=markColors.tether
      for(const p of s.shots)if(p.kind==='blade'&&p.phase==='catch'&&p.slot===0){
        const [a,b]=project(p.tx,p.ty,.49),[c,d]=project(p.x,p.y,p.z+p.air)
        ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()
      }
      ctx.setLineDash([])
    }
  }
  if(s.phase==='plan'){
    if(s.arena&&opt.warnings)approaches(s,opt.calm)
    const {selected,cursor,moving,hoverType}=opt
    if(opt.stationing||opt.placing||opt.zone||moving!=null)buildMask(s,opt)
    if(!opt.pilotDrag&&(opt.stationing||s.rally))groundRing(s.hero.x,s.hero.y,.68,'white','#4966ef44')
    if(opt.stationing&&cursor){
      groundRing(cursor[0],cursor[1],.61,canStation(s,...cursor)?markColors.valid:markColors.invalid)
      return
    }
    if(selected){
      const t=selected.i!=null?s.towers[selected.i]:selected,k=t.k||hoverType
      if(!t.k&&k==='wall')footprint(s,t.x,t.y,{k,l:1},room(s,t.x,t.y,k))
      if(k&&types[k].range){
        ctx.setLineDash([5,6]);groundRing(t.x,t.y,rangeOf(t.k?t:{k}),'#ffffffc9','#f3f4ff18')
        if(types[k].minRange)groundRing(t.x,t.y,types[k].minRange,markColors.blind,'#322d490f')
        ctx.setLineDash([])
      }
      groundRing(t.x,t.y,.93,'white')
    }
    if(cursor&&(!selected||moving!=null)){
      const [x,y]=cursor,t=moving!=null?s.towers[moving]:null
      const ok=t?room(s,x,y,t.k,moving,t.l):room(s,x,y,'rail')||room(s,x,y,'wall')
      if(t||opt.placing)footprint(s,x,y,t||{k:'rail',l:1},ok)
      if(ok||t||opt.placing){
        const [u,v]=project(x,y)
        ctx.fillStyle=ok?'#fff':'#3e3451'
        ctx.fillRect(u-7,v-1,14,2);if(ok)ctx.fillRect(u-1,v-7,2,14)
        groundRing(x,y,.82,ok?'#ffffffbe':'#41384ba5')
      }
    }
  }
}
function ceremony(s,time,opt){
  const sheet=$('sheet').getBoundingClientRect()
  const vertical=sheet.width>W*.76
  const area=vertical?W:W-sheet.right
  const bottom=vertical?sheet.top:H
  A=cos(.47);B=sin(.47);C=.38;V=Math.sqrt(1-C*C)
  S=Math.max(1,Math.min(area/5.7,(bottom-18)/5.3))
  cx=vertical?W*.5:sheet.right+area*.475
  cy=bottom*.5+1.55*S
  const actor={...s,hero:{...s.hero,x:0,y:0,move:0,wave:0,walk:0,cheer:true}}
  for(let i=0;i<7;i++){
    const a=TAU*i/7+time*.41
    const m=at(1.92*cos(a),1.92*sin(a),.3+.14*sin(i+time*1.54),time*1.25+i)
    diamond(m,i===0?.42:.26,i===0?.58:.34,i===0?'blue':i===3?'lime':'white')
  }
  pilot(actor,time,true,1.74,opt.decor)
  flush()
}
function drawWorld(s,time,opt={}){
  ctx.clearRect(0,0,W,H)
  if(opt.screen==='title'||opt.screen==='victory'){
    if(opt.screen==='title')drawCover(s,time,opt);else ceremony(s,time,opt)
    materials.paint?.(s,time,opt)
    return
  }
  camera(s.arena)
  heart(s,time)
  for(const t of s.towers)towerModel(t,s,time)
  for(const t of s.roots)for(let i=-2;i<=2;i++){
    const f=facing(t),x=t.x+f.y*i*.35,y=t.y-f.x*i*.35
    box(at(x,y,.43,f.a+i*.08),.326,.34,.89,'white',.54,.7)
    diamond(at(x,y,.94,time),.178,.28,'lime')
  }
  for(const z of s.zones)arcModel(at(z.x,z.y,.05),z.r,.084,'glass',19,1,time*.74)
  for(const u of s.units)blossom(u,time)
  for(const e of s.enemies)foeModel(e,time,s.phase==='fight')
  for(const a of s.husks)chrysalis(a,time)
  projectiles(s,time,opt.calm)
  const pilotBegin=faces.n,pilotLines=lines.n
  const drag=opt.pilotDrag
  const scene=drag&&s.phase==='plan'?{...s,hero:{...s.hero,x:drag.x,y:drag.y}}:s
  if(materials.cloud)mistModels.hero()
  pilot(scene,time,false,.81,opt.decor)
  flush(pilotBegin,pilotLines)
  materials.paint?.(scene,time,opt)
  ctx.save()
  worldMarks(s,opt)
  if(drag){
    const tone=drag.ok?markColors.valid:markColors.invalid
    ctx.lineWidth=2
    circle(drag.x,drag.y,.7,tone,'#ffffff18')
    if(s.phase==='plan'||!drag.ok){
      ctx.setLineDash([3,5])
      circle(s.hero.x,s.hero.y,.53,'#fffd')
    }
    if(!drag.ok){
      const [x,y]=project(drag.x,drag.y,1.92)
      ctx.setLineDash([]);ctx.strokeStyle=tone;ctx.lineWidth=3
      ctx.beginPath();ctx.moveTo(x-6,y-6);ctx.lineTo(x+6,y+6)
      ctx.moveTo(x-6,y+6);ctx.lineTo(x+6,y-6);ctx.stroke()
    }
  }
  ctx.restore()
}
