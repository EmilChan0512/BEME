'use strict'
const deck=Bridge.Z,bridgeY=Bridge.Y
const {cobalt='#102db4',violet='#622992',dark='#242633',milk='#fbfafc'}=presentation.palette||{}
const screenPt=(p,extra=0)=>project(p.x,p.y,(p.z||0)+extra)
const offset=(p,x,y)=>[p[0]+x,p[1]+y]
function bridgeCamera(){
 if(stage.field){fieldCamera(stage.field);return}
 const portrait=H>W*1.18,short=H<500
 const theta=portrait?.76:.42
 A=cos(theta);B=sin(theta)
 C=portrait?.75:.618;V=Math.sqrt(1-C*C)
 // Fit projected extents including the upper inlet and the far bank.
 const corners=[[-12.9,7.68,deck],[-11.8,10.62,deck+2.2],[-1.35,20,1.1],
  [10.85,10.48,deck],[10.6,6.8,deck],[2,-1.2,0],[-4,.1,0],[9.8,1.38,0]]
 const sx=corners.map(([x,y])=>A*x+B*y)
 const sy=corners.map(([x,y,z])=>C*(B*x-A*y)-V*z)
 const fromX=Math.min(...sx),toX=Math.max(...sx),fromY=Math.min(...sy),toY=Math.max(...sy)
 const head=short?55:portrait?115:92,feet=short?46:portrait?126:84
 scale0=Math.min((W-(portrait?34:short?58:137))/(toX-fromX),(H-head-feet)/(toY-fromY))
 S=scale0*view.zoom
 cx=W/2-(fromX+toX)*S/2+view.x
 cy=(H+head-feet)/2-(fromY+toY)*S/2+view.y
}
function stroke2d(points,tone,width=1.4,dash=[]){
 ctx.beginPath();ctx.moveTo(...points[0])
 for(const p of points.slice(1))ctx.lineTo(...p)
 ctx.strokeStyle=tone;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])
}
function ellipse2d([u,v],r,h,tone,fill=null,width=1.4,dashed=false){
 ctx.beginPath();ctx.ellipse(u,v,r,h,0,0,TAU)
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 ctx.lineWidth=width;ctx.strokeStyle=tone
 if(dashed)ctx.setLineDash([5,5])
 ctx.stroke();ctx.setLineDash([])
}
function label2d([u,v],text,color=dark,align='center',size=13,bg=null){
 const mobile=W<630
 ctx.font='bold '+(mobile?Math.max(10,size-2):size)+'px "Microsoft YaHei","PingFang SC",sans-serif'
 ctx.textAlign=align;ctx.textBaseline='middle'
 if(bg){
  const w=ctx.measureText(text).width+13
  ctx.fillStyle=bg
  ctx.fillRect(u-(align==='center'?w/2:align==='right'?w-5:6),v-size*.83,w,size*1.65)
 }else{
  const night=stage.map==='rift'||stage.map==='vault'||stage.map==='spire'
  ctx.strokeStyle=night?'#162243':stage.map==='tide'?'#d5fffaed':'#afadaee0'
  if(night)color=color===violet?'#ffd6ff':milk
  ctx.lineWidth=3;ctx.strokeText(text,u,v)
 }
 ctx.fillStyle=color;ctx.fillText(text,u,v)
}
function markLine(p,q,color){
 const a=screenPt(p),b=screenPt(q)
 stroke2d([a,b],color,1.6,[5,7])
 const l=Math.hypot(a[0]-b[0],a[1]-b[1])||1
 for(let i=.21;i<.98;i+=.36){
  const x=mix(a[0],b[0],i),y=mix(a[1],b[1],i)
  const dx=(b[0]-a[0])/l*6,dy=(b[1]-a[1])/l*6
  stroke2d([[x-dx-dy,y-dy+dx],[x,y],[x-dx+dy,y-dy-dx]],color,1.85)
 }
}
function roadPiece(m,w,d,h,col='white',pen=.94){
 shape(m,mesh(),w,d,h,col,pen,false)
}
function platform(x,y,z,w,d){
 roadPiece(at(x,y,z-.135),w,d,.27,'metal')
 roadPiece(at(x,y,z-.015),w-.045,d-.05,.065,'white',.68)
 for(const j of [-1,1])roadPiece(at(x,y+j*(d/2-.08),z+.025),w-.04,.098,.052,'dark',.46)
}
function causeway(s,glass){
 const {gap,half}=Bridge
 const east=s.map==='mine'?10.63:10.22
 const left=-12.4
 platform((left-gap)/2,bridgeY,deck,-left-gap,half*2)
 platform((east+gap)/2,bridgeY,deck,east-gap,half*2)
 for(const x of [-10.84,-2.43,2.43,8.9]){
  for(const j of [-1,1]){
   const y=bridgeY+j*.96
   roadPiece(at(x,y,.14),.71,.64,.28,'dark')
   roadPiece(at(x,y,deck*.5),.44,.41,deck-.36)
   roadPiece(at(x,y,deck-.49),.62,.59,.48,'metal')
   roadPiece(at(x,y,deck-.62),.644,.604,.126,'blue')
  }
 }
 for(const p of s.slots)if(p.z&&!p.wall){
  platform(p.x,p.y+Math.sign(bridgeY-p.y)*.106,deck,2.47,2.38)
  for(const j of [-1,1])roadPiece(at(p.x+j*.85,p.y,deck-.78,0,-.58*Math.sign(bridgeY-p.y)),.19,2.12,.27,'metal')
 }
 if(s.map==='valley'){
  const len=bridgeY-half-2.85
  const m=at(8.9,2.85+len/2,deck/2-.11,0,Math.atan2(deck,len))
  roadPiece(m,half*2,Math.hypot(deck,len),.21)
  for(const i of [-1,1])roadPiece(joint(m,i*1.23,0,.14),.13,Math.hypot(deck,len),.1,'blue')
 }
 const k=s.open?clamp(s.bridgeAge/.42):0
 for(const j of [-1,1]){
  const hinge=at(j*gap,bridgeY,deck-.095,0,0,j*1.45*k)
  if(!glass||s.open){
   roadPiece(joint(hinge,-j*gap/2,0,0),gap-.036,half*2,.189,'metal')
   for(let i=0;i<3;i++)roadPiece(joint(hinge,-j*gap/2,(i-1)*.87,.104),gap-.067,.83,.04,'white',.66)
   roadPiece(joint(hinge,-j*(gap-.108),0,.14),.15,2.57,.058,'blue',.42)
  }
  for(const side of [-1,1]){
   const end=joint(hinge,0,side*1.33,0,0,Math.PI/2)
   shape(end,mesh(8),.47,.47,.29,'dark',.8,false)
   shape(joint(end,0,0,-side*.156),mesh(8),.31,.31,.064,'blue',.8,false)
  }
 }
}
function mineModel(s,time,p={x:Bridge.exit,y:bridgeY}){
 const m=at(p.x,p.y,0)
 disc(joint(m,0,0,.147),2.07,2.07,.294,'dark',8)
 for(let i=0;i<4;i++){
  const p=joint(m,0,0,0,i*TAU/4)
  box(joint(p,0,.736,s.mine?.626:.32),.632,.463,s.mine?1.17:.46,'white',.8)
  box(joint(p,0,.736,s.mine?1.12:.58),.71,.56,.14,s.mine?'blue':'metal')
 }
 if(s.mine)for(const j of [-1,0,1]){
  const gem=joint(m,.367*j,0,1.35-.21*Math.abs(j)+.063*sin(time*2+j),.48,0,.29*j)
  diamond(gem,.547,1.36-.22*Math.abs(j),'lime')
 }
}
// The rail descends to the ground lane. Its path is shared by the box and raiders.
function cargoModel(s){
 const hook=Bridge.cable(0)
 if(s.scrapped){
  for(const d of [-1,1])roadPiece(at(hook.x+d,hook.y+.25,deck+.16),.34,.54,.32,'metal')
  return
 }
 for(const d of [-1,1]){
  const x=hook.x+d*1.02,y=hook.y+.21
  roadPiece(at(x,y,deck+1.15),.17,.22,2.3,'white')
  roadPiece(at(x,y,deck+.23),.35,.47,.46,'metal')
  roadPiece(at(x,y,deck+1.78),.2,.24,.27,'blue')
 }
 roadPiece(at(hook.x,hook.y+.21,deck+2.28),2.46,.48,.21,'dark')
 roadPiece(at(hook.x,hook.y+.21,deck+2.4),2.22,.41,.08)
 roadPiece(at(hook.x,hook.y,deck+1.95),.12,.12,.67,'dark')
 for(let i=0;i<8;i++){
  const a=Bridge.cable(i/8),b=Bridge.cable((i+1)/8)
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
  const along=at((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2+1.57,Math.atan2(dx,dy),Math.atan2(dz,Math.hypot(dx,dy)))
  roadPiece(along,.052,Math.hypot(dx,dy,dz)+.01,.052,'dark',0)
 }
 // A short crosspiece marks the stop just clear of the bridge supports.
 for(const d of [-1,1])roadPiece(at(1.18*d,Bridge.boxY,.78),.093,.14,1.56,'metal')
 roadPiece(at(0,Bridge.boxY,1.57),2.48,.13,.11,'blue')
 if(s.cargo==='stolen'||s.crate?.hp===0)return
 const p=Bridge.cable(clamp(s.boxAge/Bridge.boxTime))
 const m=at(p.x,p.y,p.z)
 roadPiece(joint(m,0,0,1.52),.46,.35,.19,'metal')
 roadPiece(joint(m,0,0,1.35),.11,.11,.32,'dark')
 roadPiece(joint(m,0,0,.68),1.67,1.21,1.18,'blue')
 for(const j of [-1,1]){
  roadPiece(joint(m,j*.57,0,.68),.19,1.29,1.25,'white')
  roadPiece(joint(m,0,0,.68+j*.54),1.74,1.25,.12,'white')
 }
 roadPiece(joint(m,0,-.623,.7),.52,.056,.23,'white',0)
 roadPiece(joint(m,0,-.627,.7),.22,.058,.54,'white',0)
}
// Reuse the game's articulated models without projecting upper shadows on the lane below.
function raised(z,draw){
 if(z===0){draw();return}
 const n=shadows.n,base=origin[2]
 origin[2]=z
 try{draw()}finally{origin[2]=base;shadows.n=n}
}
function paintPad(p,hot){
 if(sceneRenderer?.pad?.(p,hot))return
 const a=screenPt(p,.05),r=clamp(S*.47,stage.field?6:10,25),col=hot?cobalt:stage.map==='spire'&&!p.z&&!p.wall?milk:dark
 if(p.wall){
  const side=p.face==='left'
  const [x,y]=a
  const dx=side?B:A,dy=side?-C*A:C*B
  const l=clamp(S*.96,stage.field?7:12,55)
  for(const k of [-1,1])stroke2d([[x-dx*l,y-dy*l+k*3],[x+dx*l,y+dy*l+k*3]],col,1.8)
  for(const k of [-1,0,1]){
   const u=x+dx*l*k,v=y+dy*l*k
   stroke2d([[u,v-6],[u,v+6]],col,2.2)
  }
 }else{
  ellipse2d(a,r*1.23,r*.93,hot?cobalt:p.z?dark:'#f6f6f9',hot?'#f8f8fb':p.z?'#f9faffcc':'#ffffff22',1.6,!hot&&!p.z)
  const d=r*.48
  stroke2d([offset(a,-d,0),offset(a,d,0)],col,2)
  stroke2d([offset(a,0,-d),offset(a,0,d)],col,2)
 }
}
// Preview the next cast from the proposed position. A live bonus stays on
// the tower that received it, even if the next cast will miss that tower.
function speedRange(s,ghost){
 const smith=s.hero.role==='smith',center=ghost||s.hero
 if(!smith&&!(s.run&&s.origin==='forge'))return
 if(s.phase!=='plan'&&s.phase!=='fight')return
 const skill=smith?Heroes.profile(s).skills.overdrive:Bridge.forge
 const preview=!smith||skill.on&&s.hero.hp
 const targets=smith?Heroes.overdriveTargets(s,center):s.towers.filter(t=>Bridge.forgeCovers(s,t,center))
 const ink='#132139',gold='#ffda80',mint='#7bffe1'
 const [x,y]=screenPt(center),r=S*skill.radius,ry=r*C
 ctx.save()
 if(preview){
  ellipse2d([x,y],r,ry,ink+'99',gold+'0d',3.5,true)
  ellipse2d([x,y],r,ry,gold,null,1.8,true)
  for(const d of [-1,1]){
   const a=x+d*r
   stroke2d([[a-4,y],[a,y-4],[a+4,y],[a,y+4],[a-4,y]],ink,2)
   ctx.fillStyle=gold;ctx.fill()
  }
 }
 const below=y+ry,above=y-ry
 let crowded=below>H-(s.lab?110:70)
 for(const t of s.towers){
  const active=smith?Heroes.overdriveBonus(s,t):Bridge.forgeCovers(s,t)?skill.boost:0
  if(!active&&!targets.includes(t))continue
  const p=screenPt(t),r=Math.max(11,S*1.22),tone=active?mint:gold
  ellipse2d(p,r,r*C,ink,null,4,!active)
  ellipse2d(p,r,r*C,tone,null,2,!active)
  const tag=offset(p,0,r*C+10)
  if(Math.abs(x-tag[0])<90&&Math.abs(below-tag[1])<26)crowded=true
  const text=active?(S<24?'':'攻速 ')+'+'+active+'%':smith?'可超频':'可加速'
  label2d(tag,text,ink,'center',12,tone)
 }
 if(preview){
  const text=(smith?'超频':'岑 · 同层双弩')+'  '+speedNumber(skill.radius)+' 格'
  label2d([x,crowded&&above>65?above:below],text,gold,'center',12,ink)
 }
 if(smith&&!ghost&&(LabUI.heroTab()||LabInspect.current()===s.hero||HeroDesk.aiming())){
  const reach=Heroes.profile(s).reach
  if(!preview||Math.abs(reach-skill.radius)*S>12){
   label2d([x-reach*S,y],'索敌 '+speedNumber(reach)+' 格','#a6eaff','center',11,ink)
  }
 }
 ctx.restore()
}
function targetLines(s,p,preview){
 if(p.wall)return
 const tower=Bridge.on(s,p.id)||{...p,k:preview||'rail',l:1}
 const r=Bridge.reach(tower,s)*S
 ellipse2d(screenPt(p),r,r*C,cobalt+'b8','#e8f0ff19',1.3,true)
 if(tower.k==='mortar'){
  const inner=Bridge.blind(tower)*S
  if(inner)ellipse2d(screenPt(p),inner,inner*C,violet+'c9','#7c398a22',1.6,true)
 }
 if(s.field){fieldReach(s,p,tower);return}
 // Sample the real firing check along both paths, including the blind patch.
 for(const upper of [true,false]){
  let chain=[]
  for(let i=0;i<=100;i++){
   const q=upper?{x:mix(-11.5,8.7,i/100),y:bridgeY,z:deck}:{x:0,y:mix(1.2,19,i/100),z:0}
   const valid=tower.k==='well'?(!upper&&dist(q,tower)<=Bridge.reach(tower,s)):Bridge.canHit(s,tower,{...q,hp:1})
   if(valid)chain.push(screenPt(q,.145))
   if(!valid||i===100){
    if(chain.length>1)stroke2d(chain,cobalt+'88',clamp(S*.13,3,8))
    chain=[]
   }
  }
 }
}
function conditionBar(p,f,hue){
 const [u,v]=p,w=clamp(S*.86,15,43)
 ctx.fillStyle='#f6f5f8';ctx.fillRect(u-w/2-1,v-1,w+2,5)
 ctx.fillStyle=hue;ctx.fillRect(u-w/2,v,w*clamp(f),3)
}
function bridgeFX(s){
 for(const q of s.shots)if(q.kind==='shell'&&!s.pile){
  const r=q.radius*S
  const p=project(q.tx,q.ty,q.tz+.05)
  ellipse2d(p,r,r*C,q.echo?'#ffb32e':violet,'#fbf0ff25',1.6,true)
  if(q.echo)ellipse2d(p,r*q.age/q.travel,r*C*q.age/q.travel,'#fff5c1',null,2)
 }
 for(const q of s.fx){
  const k=q.age/q.life,a=screenPt(q,.1)
  ctx.globalAlpha=clamp(1.48-1.52*k)
  if(q.kind==='bolt'){
   const b=project(q.bx,q.by,q.bz),f=clamp(6*k)
   const tail=clamp(1.62*k-.27)
   const point=n=>[mix(a[0],b[0],n),mix(a[1],b[1],n)]
   if(q.heavy)stroke2d([point(tail),point(f)],milk,4)
   stroke2d([point(tail),point(f)],q.mod?'#ffbf35':q.heavy?cobalt:milk,q.heavy?2:2.6)
  }else if(q.kind==='text'){
   label2d(offset(a,0,-S*1.7-35*k),q.text,q.treasure?'#ffdc74':milk,'center',14,q.treasure?'#522e00':q.bad?violet:cobalt)
  }else if(q.kind==='pulse'||q.kind==='smash'){
   const r=S*q.r*(1-(1-k)**2)
   ellipse2d(a,r,r*C,q.ice?'#95fcff':q.mod?'#ffc044':q.kind==='pulse'?cobalt:milk,'#ffffff18',3)
   if(q.kind==='smash')ellipse2d(a,r*.83,r*C*.83,violet,null,2)
  }
  ctx.globalAlpha=1
 }
}
function bridgeScene(s,time,opt){
 if(!sceneRenderer)Oddities.paint(s,time)
 ctx.clearRect(0,0,W,H)
 ctx.lineJoin='round';ctx.lineCap='round'
 const plan=s.phase==='plan'
 const covered=s.enemies.some(e=>e.z<deck&&Math.abs(e.y-bridgeY)<1.8&&Math.abs(e.x)<2)
 const glass=opt.peek||covered||(!s.hero.z&&Math.abs(s.hero.y-bridgeY)<1.5&&Math.abs(s.hero.x)<1.8)
 if(sceneRenderer){
  if(sceneRenderer.frame(s,time,opt,glass))return
 }else bridgeModels(s,time,opt,plan,glass)
 bridgeOverlay(s,time,opt,plan,glass)
}
function bridgeModels(s,time,opt,plan,glass){
 if(s.field)fieldModel(s,time,opt)
 else causeway(s,glass)
 if(s.map==='mine')raised(deck,()=>mineModel(s,time))
 if(s.map==='cargo')cargoModel(s)
 // Small contact shadows are placed on the platform rather than the ground.
 for(const a of [...s.towers,...s.enemies,...(s.lab?[]:[s.hero])]){
  if(!a.z||a.falling||a.wall||a.air||a.support||a.flight)continue
  const radius=a.k==='hero'?.69:a.upper?.98:1.63
  shape(at(a.x+.09,a.y,a.z+.036),mesh(10),radius,radius*.9,.017,'metal',0,false)
 }
 if(s.map!=='bench'&&!s.pile)heart(s,time)
 if(s.goal)opt.objective?.(s,time)
 for(const t of s.towers){
  if(s.pile&&t.silent)continue
  if(s.pile&&t.wall&&!t.hp)continue
  const body=t.wall&&t.rattle>s.t?{...t,x:t.x+sin(s.t*66)*.54*(t.rattle-s.t)}:t
  if(s.pile&&t.wall)PhysicsArt.wall(body)
  else raised(t.z,()=>towerModel(body,plan&&t.wall?{phase:'fight',t:1}:s,time))
  if(t.k==='pod')for(let i=0;i<3;i++)blossom({...Bridge.petal(t,i,time),slot:i,open:t.kick>0?1:.65,aim:time*.6,flash:t.kick},time)
 }
 const waiting=s.pile?new Set():null
 for(const e of s.enemies){
  // A queue at the entrance can contain dozens of fully coincident meshes.
  if(waiting&&!e.run&&!e.flight&&!e.support&&!e.air&&e.entry<=0){
   const key=e.k+':'+e.lane+':'+e.file
   if(waiting.has(key))continue
   waiting.add(key)
  }
  if(s.pile)PhysicsArt.body(s,e,time,true)
  else raised(e.z,()=>foeModel(e,time,true))
 }
 FortuneUI.model(s,time)
 if(s.pile){PhysicsArt.model(s);MagicArt.model(s)}
 const stride=s.lab?Math.max(1,Math.ceil(s.shots.length/100)):1
 for(let i=0;i<s.shots.length;i+=stride){
  const q=s.shots[i]
  if(q.age<0||q.echo||q.kind==='wave')continue
  if(q.kind==='direct'){
   if(s.pile){diamond(at(q.x,q.y,q.z,time*4),.3,.37,q.pod?'aqua':'blue');continue}
   const f=clamp(q.age/q.travel),a=q.base,b=q.target
   diamond(at(mix(a.x,b.x,f),mix(a.y,b.y,f),mix(a.z+1.6,b.z+.6,f)),.33,.42,'blue');continue
  }
  if(q.kind==='blade'){
   if(q.mode){
    const rotor=q.mode==='rotor',size=rotor?q.base.spec.width*2:1.12
    const m=at(q.x,q.y,.72,s.t*(rotor?13:21),rotor?.04:.12)
    shape(m,teeth,size,size,.14,rotor?'gold':'aqua',.75)
    disc(joint(m,0,0,.09),size*.47,size*.47,.08,'metal',8)
    disc(joint(m,0,0,.17),size*.23,size*.23,.11,'white',6)
    continue
   }
   gear(q.x,q.y,q.z+.58,q.angle,time*3,true)
   const size=Bridge.bladeRadius(s,q.base)*2
   shape(at(q.x,q.y,q.z+.6,time*13),teeth,size,size,.11,q.extra?'lime':'blue',.78)
  }else diamond(at(q.x,q.y,q.z,time*7),.78,.9,'blue')
 }
 if(plan&&s.field)fieldPreview(s,time)
 else if(plan){
  for(const p of [{x:-11.22,y:bridgeY,z:deck,k:Bridge.scheduleFor(s)[0][1]},
   ...[-1,0,1].map(i=>({x:i*.94,y:18.74-Math.abs(i)*.64,z:0,k:s.wave===2?'ram':'bud'}))])
   raised(p.z,()=>foeModel({...p,entry:0,heading:p.z?-Math.PI/2:0,id:3,roll:0,flash:0},time,false))
 }
 for(const q of s.fx)if(q.kind==='burst'||q.kind==='smash'){
  const k=q.age/q.life
  for(let i=0;i<10;i++){
   const a=i*2.39,r=q.r*(.36+.73*k)*(.78+.19*sin(a*3))
   const m=at(q.x+r*cos(a),q.y+r*sin(a),q.z+.1+sin(Math.PI*k)*(.55+.62*Math.abs(sin(i))),k*7,a)
   const f=.16*(1-k)
   roadPiece(m,f*1.51,f,f,i%3?'violet':'white',.5)
  }
 }
 const n=faces.n
 if(!s.lab)raised(s.hero.z,()=>pilot(s,time,S>34,1.09))
 else if(s.hero.role)HeroArt.model(s,time)
 flush(n)
}
function bridgeOverlay(s,time,opt,plan,glass){
 if(s.field)fieldMarks(s,plan,opt)
 else if(plan||opt.peek||s.open){
  if(plan||opt.peek){
   markLine({x:-9.47,y:bridgeY,z:deck+.12},{x:-5.08,y:bridgeY,z:deck+.12},violet)
   markLine({x:0,y:17.26,z:0},{x:0,y:12.8,z:0},violet)
  }
  if(plan&&s.map==='valley')markLine({x:8.9,y:7.59,z:deck},{x:8.9,y:2.85,z:0},violet)
  if(s.open)markLine({x:-3,y:bridgeY,z:deck},{x:-1.38,y:bridgeY,z:.12},violet)
 }
 if(!s.field&&glass&&!s.open){
  // Thin translucent deck over the ground lane. Both rims disappear when cut.
  ctx.beginPath()
  for(const [i,[x,y]] of [[-1,-1],[1,-1],[1,1],[-1,1]].entries()){
   const p=project(x*Bridge.gap,bridgeY+y*Bridge.half,deck)
   if(i)ctx.lineTo(...p)
   else ctx.moveTo(...p)
  }
  ctx.fillStyle='#f6f5f834';ctx.fill()
  for(const d of [-1,1]){
   stroke2d([project(-Bridge.gap,bridgeY+d*Bridge.half,deck),project(Bridge.gap,bridgeY+d*Bridge.half,deck)],'#ffffffbf',1.7,[4,4])
   stroke2d([project(d*.09,bridgeY-Bridge.half,deck),project(d*.09,bridgeY+Bridge.half,deck)],cobalt+'8a',1.65,[5,5])
  }
 }
 const danger=s.enemies.find(Bridge.aboard)
 if(!s.field&&(danger||opt.peek||s.open&&s.bridgeAge<.75)){
  const p=project(0,bridgeY)
  const r=Bridge.impactRange(s,danger||{})*S
  ellipse2d(p,r,r*C,violet+'bd','#8040c617',1.5,true)
  stroke2d([project(0,bridgeY,deck),p],violet,1.4,[3,4])
 }
 if(plan||s.lab&&s.phase!=='fight'){
  const p=s.lab?LabUI.rangeTower():Bridge.pad(s,opt.pick||opt.hover)
  if(p)targetLines(s,p,opt.preview)
  for(const q of s.lab?Lab.slots(s.lab):s.slots)if(!Bridge.on(s,q.id))paintPad(q,q===p)
  if(!s.field)label2d(offset(project(-11.4,bridgeY,deck+2.35),H<500?35:0,-12),'上层',violet)
  if(!s.field)label2d(offset(project(0,19,1.2),3,-5),'地面',violet)
 }
 if(!s.field&&plan&&!opt.pick&&!opt.hover){
  markLine({x:0,y:9.51,z:0},{x:0,y:7.67,z:0},violet+'bb')
 }
 if(opt.ghost&&!s.hero.role){
  const p=opt.ghost,a=screenPt(p)
  ellipse2d(a,S*1.01,S*C,cobalt,'#ffffff55',2)
  label2d(offset(a,0,-24),p.z?'上桥驻守':'地面驻守',milk,'center',13,cobalt)
 }
 for(const t of s.towers){
  if(t.l>1&&!t.silent&&(!t.wall||t.hp))label2d(offset(screenPt(t,.1),0,7),t.l===2?'Ⅱ':'Ⅲ',cobalt)
  if(t.hp&&t.hp<t.max)conditionBar(screenPt(t,s.pile&&t.wall?t.spec.height+.22:2.1),t.hp/t.max,cobalt)
 }
 for(const e of s.enemies)if(s.pile?e===LabInspect.current():e.hp<e.max||e.heavy){
  conditionBar(screenPt(e,(e.k==='crown'?2.78:e.heavy?2.04:e.air?2.58:1.13)),e.hp/e.max,violet)
 }
 if(s.run?.perks.includes('pollen'))for(const e of s.enemies)if(e.markUntil>s.t)
  ellipse2d(screenPt(e,e.air?1.45:.12),S*.82,S*.82*C,'#ffd143',null,2)
 if(s.run?.perks.includes('dash')&&(plan||s.phase==='fight')){
  const wait=s.dashReady-s.t
  label2d(offset(screenPt(s.hero,2.7),0,-5),wait>0?'踏阵 '+Math.ceil(wait)+'s':'踏阵就绪',milk,'center',12,wait>0?dark:cobalt)
 }
 const small=W<540
 if(s.map==='mine'){
  const p=offset(project(9.45,bridgeY,deck+2.61),small?1:7,-9)
  label2d(p,s.mine?'矿站 '+s.mine+' / 6':'矿站失守',s.mine?dark:violet)
  if(plan&&s.mine)label2d(offset(p,0,small?-16:-19),'每波 +3',cobalt)
 }else if(s.map==='valley'){
  const well=Bridge.on(s,'well')
  label2d(offset(screenPt(well,1),-S*.8,0),plan?'回收井':'回收 +'+Math.min(4,Math.floor(s.stats.scrap/4)),cobalt,'right')
 }
 if(s.map==='cargo'&&!s.scrapped){
  const hook=Bridge.cable(0),empty=s.cargo!=='loaded'
  if(opt.peek||s.cargo==='moving'){
   const crate=s.cargo==='moving',color=empty&&!crate?violet:cobalt
   const a=Bridge.cable(.19),b=Bridge.cable(.85)
   markLine({...a,z:a.z+1.65},{...b,z:b.z+1.65},color)
   ellipse2d(screenPt(Bridge.cable(1)),S*1.4,S*1.4*C,color+'bc',color+'18',1.5,true)
  }
  if(s.crate?.hp)conditionBar(screenPt(s.crate,1.96),s.crate.hp/s.crate.max,cobalt)
  if(plan||opt.peek||empty){
   const p=offset(screenPt(hook),-S*.07,S*.85+11)
   label2d(p,empty?'空索':s.wave===Bridge.waveCount(s)-1?'悬仓':'守货 +1',empty?violet:cobalt,'right')
  }
 }
 if(s.phase==='fight'&&s.lab&&LabUI.rangeTower())targetLines(s,LabUI.rangeTower())
 if(s.phase==='fight'&&!s.lab&&opt.pick){
  const t=Bridge.on(s,opt.pick)
  if(t)targetLines(s,t)
 }
 if(plan&&s.map!=='bench'&&!s.pile)label2d(offset(project(0,0),0,S*.78+11),'浮核',dark)
 if(s.pain>0)conditionBar(screenPt(core,3),s.hp/Bridge.maxHP(s),violet)
 speedRange(s,opt.ghost)
 bridgeFX(s)
 FortuneUI.marks(s,time)
 if(s.lab){
  if(!s.pile)for(const t of s.towers)if(t.silent)label2d(screenPt(t,2.84),'Ⅱ',milk,'center',11,dark)
  if(s.pile){PhysicsArt.marks(s);MagicArt.marks(s);BranchArt.marks(s)}
  for(const e of s.enemies)if(e.flight){
   const to=project(e.x,e.y,0)
   ellipse2d(to,S*e.r,S*e.r*C,'#19345577','#17325f47',1)
   const a=screenPt(e,.26),tail=offset(a,-e.knock*S*.10,e.vz*S*.08)
   stroke2d([a,tail],e.shoved?'#cf6505':'#5830b2ab',3)
   stroke2d([a,tail],e.shoved?'#ffe693':'#f3efff',1)
  }
  const focus=s.labFocus&&s.enemies.find(e=>e.id===s.labFocus)
  if(focus)ellipse2d(screenPt(focus,focus.air?1.4:.1),S*.96,S*.96*C,'#e78b05','#ffc74930',2)
  if(s.hero.role)HeroArt.marks(s,opt.ghost)
  LabInspect.mark()
 }
 if(s.field)overview(s)
}
