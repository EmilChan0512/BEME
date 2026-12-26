'use strict'
// A final pass on the world canvas. Keep transient state outside the battle
// so pausing, replaying and changing the lens never affect combat or saves.
const Accents=(()=>{
 const {at:radial,arc,compass,polygon,flare,line,pixel,rgb:between}=Firmament
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const ink='#251b37',cream='#fff9db',gold='#ffd076',fire='#ff7c40',ice='#91d8ff',mint='#7ff6ba'
 const sides=[-1,1],pi=Math.PI
 let scene
 function reset(s,run){
  const rank=Object.fromEntries(Crossing.keys.map(k=>[k,Crossing.rank(run,k)]))
  const wall=Bridge.on(s,'wall')
  scene={s,rank,wall,hp:wall.hp,hit:-1,rail:Bridge.on(s,'rail'),mortar:Bridge.on(s,'mortar')}
 }
 function tick(s){
  if(scene?.s!==s)return
  const w=scene.wall
  if(w.hp<scene.hp&&s.t-scene.hit>.41)scene.hit=s.t
  scene.hp=w.hp
  if(!scene.boss){
   const e=s.enemies.find(e=>e.k==='crown'||e.k==='king')
   if(e)scene.boss={e,start:s.t,x:e.x,y:e.y}
  }
 }
 // A cut gem with separate light and shadow facets, aligned with its socket.
 function gem(p,r,angle,c,shade){
  const a=radial(p,angle,r),b=radial(p,angle+pi,r)
  const left=radial(p,angle-pi*.5,r*.54),right=radial(p,angle+pi*.5,r*.54)
  polygon([a,left,b,right],shade,ink,pixel()*.9)
  polygon([a,left,b],c)
  if(r>3.3)polygon([a,left,p],cream)
 }
 // The visible half of the clock is a reload meter driven by actual cooldown.
 function hour(t,rank){
  const u=pixel(),p=screenPt(t,.1),r=S*1.12
  const f=t.strikes?1-clamp(t.cd*t.spec.rate):1
  const start=.1*pi,end=.9*pi
  arc(p,r,C*r,start,end,'#10203b',3.2*u)
  if(f)arc(p,r,C*r,start,start+(end-start)*f,mint,1.65*u)
  for(let j=0;j<9;j++){
   const a=mix(start,end,j/8)
   line([radial(p,a,r,C),radial(p,a,r+u*(j%4?2.7:5),C)],j<=8*f?cream:'#7fb5bb',u)
  }
  const tip=radial(p,start+(end-start)*f,r,C)
  gem(tip,(rank>1?5.6:4.4)*u,pi*.5,mint,'#208e7c')
  if(t.kick>0&&!reduced.matches)flare(tip,S*.56,mint,.55*t.kick/(t.k==='rail'?.123:.31))
 }
 // The twin nocks follow the actual swivel, even when the bow turns to face
 // a flyer. The ember trail stops at the same projected endpoint as the shot.
 function arrows(s,t,time,rank){
  const theta=t.strikes?t.aim:Math.atan2(-4,5-t.y)+.069*sin(time*1.41)
  const u=pixel()
  for(const side of sides){
   const x=.723*side,y=.424*cos(.078)+.462*sin(.078)
   const z=1.831+(t.l-1)*.176+.462*cos(.078)-.424*sin(.078)
   const p=project(t.x+x*cos(theta)+y*sin(theta),t.y+y*cos(theta)-x*sin(theta),z)
   flare(p,.39*S,fire,.49)
   compass(p,u*(rank>1?8:6),gold,4,0,'#ad4625')
   compass(p,3.6*u,cream)
  }
  for(const q of s.fx)if(q.kind==='bolt'&&q.heavy){
   const f=q.age/q.life,a=screenPt(q,.1),b=project(q.bx,q.by,q.bz)
   const head=between(a,b,clamp(6*f)),tail=between(a,b,clamp(1.62*f-.27))
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
   ctx.save();ctx.globalAlpha=clamp((1-f)*1.6)
   line([head,tail],'#a13924',4.1*u)
   line([head,tail],gold,2.35*u)
   line([head,tail],cream,.93*u)
   if(!reduced.matches){
    flare(head,S*.65,fire,.64)
    for(const side of sides){
     const tip=radial(head,angle+side*2.7,Math.min(14*u,S*.43))
     line([tip,head],gold,u*1.5)
    }
   }
   ctx.restore()
  }
 }
 // The existing dotted parabola already shows flight time. Light the shell
 // itself and bracket the enlarged damage radius with four inward facets.
 function shell(s,t,rank){
  // Follow the hinge and recoil of Foundry.mortar, including while idle.
  const a=t.strikes?t.aim:Math.atan2(-4,5-t.y),k=t.kick||0,tilt=.737+k*.552
  const tube=(.86+(t.l-1)*.114)*.93,d=tube*sin(tilt)
  const muzzle=project(t.x+d*sin(a),t.y+d*cos(a),1.527-.679*k+tube*cos(tilt))
  flare(muzzle,S*(.51+k),fire,.67)
  if(!k)gem(muzzle,S*(rank>1?.236:.18),pi*.5,gold,'#e04720')
  for(const q of s.shots)if(q.kind==='shell'&&!q.echo){
   const p=project(q.tx,q.ty,q.tz),r=S*q.radius,u=pixel()
   const head=screenPt(q),f=clamp((q.age-q.fuse)/(q.travel-q.fuse))
   for(let i=0;i<4;i++){
    const a=pi*(.25+i*.5)
    arc(p,r,r*C,a-.15,a+.15,'#91331e',u*3.2)
    arc(p,r,r*C,a-.14,a+.14,gold,u*1.4)
    polygon([radial(p,a-.04,r,C),radial(p,a,r*.921,C),radial(p,a+.04,r,C)],fire,'#823227',u)
   }
   flare(head,S*.77,fire,.85)
   compass(head,S*(rank>1?.4:.32),gold,4,.4)
   if(!reduced.matches&&f>0)for(let i=1;i<=6;i++){
    const k=Math.max(0,f-i*.036)
    const z=mix(q.base.z+2,q.tz,k)+4*k*(1-k)*q.base.spec.arc
    const v=project(mix(q.ox,q.tx,k),mix(q.oy,q.ty,k),z)
    compass(offset(v,u*2*sin(i*4),u*2*cos(i*4)),(7-i)*u,i%2?cream:fire)
   }
  }
 }
 function tome(s,time,rank){
  const h=s.hero
  if(!h.hp)return
  const cast=h.wind,focus=cast?clamp((s.t-cast.from)/(cast.end-cast.from)):0
  const p=screenPt(h,1.26),u=pixel()
  // Two folded pages, clear of the face. They open as the spell is charged.
  for(const j of sides){
   const a=j*(.85+.22*focus)
   const x=p[0]+j*S*(.83+.08*focus),y=p[1]+.11*S*sin(time*2+j)
   const v=(dx,dy)=>[x+j*dx*S,y+dy*S]
   const top=-.24-focus*.28
   polygon([v(-.09,-.05),v(.09,top),v(.15,.03),v(-.05,.19)],'#6945a8','#edbfff',u)
   line([v(-.07,-.05),v(.1,top)],cream,u)
   const star=v(.08,top-.09)
   flare(star,S*.44,'#ca7bff',.47+.29*focus)
   compass(star,u*(rank>1?6:4)+focus*3,'#fff0ff',4,a)
  }
  if(!reduced.matches&&cast){
   const q=Heroes.aimPoint(s)
   if(!q)return
   const target=screenPt(q,.17)
   for(let i=0;i<3;i++){
    const f=clamp(focus-i*.062)
    const pos=between(screenPt(h,1.98),target,f)
    pos[1]-=sin(pi*f)*S*.87
    compass(pos,(6-i*1.45)*u,i?'#e0acff':cream,4,time*.85,ink)
   }
  }
 }
 function shield(s,w,rank){
  if(!w.hp)return
  const u=pixel(),h=w.spec.height
  const x=w.x+(w.rattle>s.t?sin(s.t*66)*.54*(w.rattle-s.t):0)
  const top=dy=>project(x,w.y+dy*s.field.half,h+.04)
  const age=(s.t-scene.hit)/.4,burst=reduced.matches?0:sin(pi*clamp(age))
  const n=rank>1?4:3
  for(const d of sides){
   const p=top(d)
   flare(p,S*.52,ice,.41+burst*.33)
   for(let i=0;i<n;i++){
    const a=(1-i*.101)*d,edge=top(a),base=top(a-d*.135)
    // Sweep the vanes to the same side of both posts so neither wing
    // collapses into the edge of the wall when the camera turns upright.
    const tip=offset(edge,-S*(.38-i*.072+burst*.17)*A,-S*(.45-i*.092+burst*.29)*B)
    polygon([base,tip,edge],i%2?'#6299eb':'#b3eaff','#235394',u*.84)
    line([base,tip],cream,u)
   }
  }
  if(burst>0){
   ctx.save();ctx.globalAlpha=burst*.7
   const a=top(-1),b=top(1),height=S*.83*burst
   polygon([a,offset(a,0,-height),offset(b,0,-height),b],'#9eeaff55','#d7fcff',u)
   for(let i=-3;i<=3;i++)compass(offset(top(i*.24),0,-height*.5),u*4.5,cream)
   ctx.restore()
  }
 }
 function core(s,time,rank){
  const p=screenPt(s.goal,-.5),r=S*1.29,u=pixel()
  const pulse=reduced.matches?0:clamp(s.pain*3)
  for(const j of sides){
   const a=j===1?.22:pi-.22
   const b=a+j*.69
   arc(p,r,r*C,Math.min(a,b),Math.max(a,b),'#0d4569',u*2.6)
   arc(p,r,r*C,Math.min(a,b),Math.max(a,b),'#7cf4ff',u*1.27)
   for(let i=0;i<rank;i++){
    const q=radial(p,a+j*(.17+i*.42+sin(time*1.76)*.1),r,C)
    flare(q,S*.46,'#4af8ff',.57)
    gem(q,S*.203,pi/2,'#b1ffff','#2881c9')
   }
  }
  if(pulse)flare(p,S*1.75,ice,pulse*.55)
 }
 // Three spires and a ruby repeat the silhouette of the wheel's bronze horns.
 // Anchor the crest to the moving body, but keep the tread on the paving.
 function crown(s,b,time){
  const e=b.e
  if(!e.hp||!s.enemies.includes(e))return
  const age=s.t-b.start,arrival=reduced.matches?1:clamp(age/.9)
  const u=pixel(),r=S*e.r*1.49,p=project(e.x,e.y,.04)
  if(arrival<1){
   const v=project(b.x,b.y,.04),k=1-(1-arrival)**3,d=r*(.45+1.4*k)
   ctx.save();ctx.globalAlpha=clamp(1.47*(1-arrival))
   for(let i=0;i<10;i++){
    const a=TAU*i/10
    arc(v,d,d*C,a-.17,a+.17,'#a32926',u*3.1)
    arc(v,d,d*C,a-.16,a+.16,gold,u*1.28)
    const start=radial(v,a,d,C)
    const end=offset(start,0,-S*(i%2?.78:1.61)*sin(pi*arrival))
    line([start,end],'#ff9463ab',u)
    compass(end,u*(i%2?3.1:5.2),gold)
   }
   ctx.restore()
  }
  for(const j of sides){
   const a=pi*.5+j*.92
   arc(p,r,r*C,a-.48,a+.48,'#75182b',u*3.6)
   arc(p,r,r*C,a-.48,a+.48,'#ff8756',u*1.6)
   gem(radial(p,a,r,C),4.1*u,a,cream,fire)
  }
  const base=Impacts.screen(s,e,3.58)
  const h=clamp(S*.47,9,31),rise=sin(time*2.5)*.061*S+(1-arrival)**2*S
  const v=(x,y)=>[base[0]+h*x,base[1]+h*y-rise]
  const q=v(0,0)
  flare(q,2*h,'#ff471d',.43+(1-arrival)*.42)
  polygon([v(-1.09,-.55),v(-.37,-.13),v(0,-.93),v(.37,-.13),v(1.09,-.55),v(.69,.34),v(0,.73),v(-.69,.34)],'#502037',ink,u*2.32)
  for(const d of sides){
   polygon([v(1.09*d,-.55),v(.4*d,-.13),v(.61*d,.26)],gold)
   line([v(d*.78,.3),v(0,.73)],gold,1.24*u)
   line([v(d*.35,-.15),v(0,-.93)],cream,u)
  }
  gem(q,h*.66,pi/2,'#ff844b','#bd2038')
  compass(q,h*.28,cream)
 }
 function draw(s,t){
  if(scene?.s!==s)return
  const {rank,wall,rail,mortar,boss}=scene
  if(!boss&&!rank.sand&&!rank.bolts&&!rank.shell&&!rank.tome&&!rank.shield&&!rank.core)return
  if(reduced.matches)t=0
  ctx.save()
  if(rank.sand){hour(rail,rank.sand);hour(mortar,rank.sand)}
  if(rank.core)core(s,t,rank.core)
  if(rank.shield)shield(s,wall,rank.shield)
  if(rank.bolts)arrows(s,rail,t,rank.bolts)
  if(rank.shell)shell(s,mortar,rank.shell)
  if(rank.tome)tome(s,t,rank.tome)
  if(boss)crown(s,boss,t)
  ctx.restore()
 }
 return {reset,tick,draw}
})()
