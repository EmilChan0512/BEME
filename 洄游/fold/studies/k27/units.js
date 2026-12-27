function manufacture(G){
 const {orb,shape,box,disc,ring,line,light,ao,group,end,tag,glow}=G
 let tip
 function saw(x,y,z,r,t){
  group(x,y,z,t*7,0,0,r)
  disc(0,0,0,.81,.21,iron)
  disc(0,0,.11,.45,.13,red,'bolt')
  ring(0,0,.14,.67,brass)
  for(let i=0;i<10;i++){
   let a=tau*i/10
   box(.813*cos(a),.813*sin(a),0,.38,.245,.13,bone,a-.57)
  }
  end()
 }
 function arsenal(f,u,t){
  const {x,y,z,k,l}=u
  if(u.silent||(f.glass&&z>0))return
  const hue=u.evolved?brass:[teal,red,brass][u.branchIndex]||red
  if(u.wall){
   if(u.hp<=0)return
   group(x,y,z,u.heading==null?(u.face==='left'?PI/2:0):-u.heading)
   let h=u.height||1.69
   for(let i=-2;i<=2;i++){
    box(i*.73,0,h*.47,.7,.81,h,ink)
    box(i*.73,-.125,h*.46,.617,.786,h*.89,stone)
    box(i*.73,-.14,h*.78,.64,.82,h*.163,hue)
    box(i*.73,0,h*.98,.645,.86,.177,iron)
    box(i*.73,0,h*1.04,.42,.25,.07,brass)
    if(u.hp/u.max<.4){
     box(i*.73,0,h*1.07,.42,.25,.07,hot,0,0,0,glow)
     light(i*.73,0,h+.25,.79+.21*sin(10*t+i))
    }
   }
   end();return
  }
  ao(x,y,z,.99)
  group(x,y,z+.05)
  disc(0,0,.19,1.05,.35,ink,'bolt')
  disc(0,0,.47,.897,.31,bone,'cut')
  disc(0,0,.627,.82,.16,iron)
  for(let i=0;i<l;i++)ring(0,0,.22+i*.099,.916,brass)
  for(let d of [-1,1]){
   box(.94*d,0,.29,.26,.81,.52,hue)
   box(0,d*.8,.327,.86,.24,.25,coal)
  }
  const aim=u.kick||u.strikes||f.phase!=='plan'?u.aim:(y>5?-2.13:-1.22)
  const kick=sat(u.kick*6)
  group(0,0,.7,-aim)
  if(k==='rail'||k==='mortar'){
   const mortar=k==='mortar'
   box(0,-.214,.47,1.26,.98,.89,ink)
   for(let d of [-1,1]){
    box(.672*d,0,.43,.383,.97,.99,mortar?hue:teal)
    box(.67*d,0,.91,.39,.87,.15,bone)
    for(let i=0;i<3;i++)box(.67*d,i*.16-.25,1.01,.31,.06,.05,iron)
    line([d*.783,0,.482],[d*.942,0,.482],.26,coal)
    line([d*.935,0,.482],[d*.973,0,.482],.18,brass)
   }
   group(0,0,.63,0,mortar?-1.03:-1.42)
   for(let i of mortar?[0]:[-1,1]){
    const b=mortar?.49:.217,w=.329*i,L=mortar?1.15:1.55
    const recoil=kick*(mortar||u.barrel===(i+1)/2?.32:0)
    disc(w,0,.39-recoil,b,.962,mortar?ink:bone,'bolt')
    disc(w,0,L*.77-recoil,b*.76,L*.55,iron)
    for(let a=0;a<3;a++)disc(w,0,L*.75+a*.128-recoil,b*.86,.068,mortar?brass:teal)
    disc(w,0,L-recoil,b*.99,.28,mortar?hue:coal,'bolt')
    disc(w,0,L+.16-recoil,b*.71,.132,ink)
    disc(w,0,L+.23-recoil,b*.493,.02,kick?0xffdc7c:coal,'cyl',glow)
    if(recoil)light(w,0,L+.32-recoil,2.24*kick,0xff842d)
   }
   end()
   box(0,-.321,1.01,.746,.62,.31,hue)
   box(0,-.08,1.15,.42,.21,.12,ice,0,0,0,glow)
  }else if(k==='well'){
   for(let i=0;i<5;i++)disc(0,0,.14+i*.14,.83-i*.084,.115,i%2?brass:iron)
   ring(0,0,.86,.736,ice);orb(0,0,.89+.18*sin(t*3),.33,brass,'jewel')
  }else if(k==='saw'){
   disc(0,0,.32,.61,.8,hue,'bolt')
   saw(0,0,.83,1,t)
  }else if(k==='pod'){
   disc(0,0,.36,.72,.69,teal,'cut')
   orb(0,0,.79,.53,bone)
   for(let i=0;i<3;i++){
    const a=i*tau/3+t*.68
    disc(.52*cos(a),.52*sin(a),.87,.249,.849,red,'bolt')
    disc(.52*cos(a),.52*sin(a),1.31,.2,.11,coal)
   }
  }else{
   for(let i=0;i<5;i++)disc(0,0,.1+i*.206,.82-i*.074,.18,i%2?brass:iron,'cut')
   disc(0,0,1.1,.38,.28,hue)
   for(let i=0;i<3;i++)ring(0,0,i*.32+.35,.89+i*.04,ice,true,glow)
  }
  end();end()
  for(let p of u.orbits)saw(p.x,p.y,p.z+.22,.47,t)
  for(let p of u.petals)orb(p.x,p.y,p.z,.176,0xffc15c,'jewel',glow)
 }
 function walker(f,h,t){
  const {x,y,z,role,wind}=h
  if(!role&&f.lab)return
  if(!role){
   disc(x,y,z-.19,.855,.33,iron,'bolt')
   disc(x,y,z-.02,.72,.07,ink,'bolt')
   ring(x,y,z-.266,.715,ice,false,glow)
   light(x,y,z-.4,1.3,ice)
  }
  const c={mage:teal,guard:red,ranger:0x507845,frost:0x9fe5ee,smith:brass,shade:0x903544,oath:0x4268ba}[role]||({arc:teal,swarm:0x99a34d,forge:brass}[f.origin]||red)
  if(h.hp===0){ring(x,y,z+.01,.69,red);return}
  const angle=h.aim||0
  const act=wind?sin(wind.progress*PI*.72):sat((h.wave||0)*2)
  ao(x,y,z,.73)
  ring(x,y,z+.055,.75,ice,false,glow)
  const lift=sin(t*3)*.039+.091*act
  group(x,y,z,-angle)
  for(let d of [-1,1]){
   const stride=sin((h.walk||0)*7)*sat(h.move||0)*d
   group(.197*d,0,.66,0,stride*.6)
   box(0,0,-.247,.28,.33,.51,iron)
   box(0,.045,-.452,.307,.426,.25,ink)
   box(0,.055,-.3,.33,.36,.111,bone)
   end()
  }
  group(0,0,lift)
  box(0,-.393,1,.76,.35,.85,coal)
  for(let d of [-1,1]){
   disc(d*.367,-.37,1,.144,.827,brass,'bolt')
   disc(d*.367,-.37,1.4,.155,.13,ink)
   line([d*.32,-.34,1.17],[d*.32,-.34,2.08],.022,ink)
  }
  disc(0,0,.74,.412,.53,c,'cut')
  box(0,0,1.027,.761,.58,.624,bone)
  box(0,.3,1.026,.536,.076,.336,ink)
  for(let i=-1;i<=1;i++)box(i*.13,.346,1.086,.084,.025,.089,i?ice:red)
  disc(0,0,1.29,.43,.168,coal)
  orb(0,0,1.728,.531,bone)
  shape('orb',0,.245,1.694,.473,.389,.395,ink)
  shape('orb',0,.293,1.73,.448,.356,.322,0x184653)
  shape('orb',.117,.586,1.827,.201,.047,.044,ice,.27,.12,0,glow)
  box(0,.011,2.238,.197,.311,.049,red)
  const Y=.334+.33*act,Z=1.38+act*.49
  for(let d of [-1,1]){
   const a=d===1?1:0
   orb(d*.449,0,1.177,.241,c)
   line([d*.44,0,1.13],[d*.625,.212,.9+a*act*.5],.167,ink)
   line([d*.625,.212,.9+a*act*.5],[d*.67,a?Y:.44,a?Z:1.05],.153,bone)
   orb(d*.67,a?Y:.44,a?Z:1.05,.189,iron)
   line([.448*d,0,1.683],[.56*d,0,1.683],.222,c)
   if(role==='guard'||role==='oath')box(-.74,.512,1.02,.66,.18,1.696,c,0,0,-.17)
   if(role==='shade')shape('cone',d*.67,.502,1.56,.135,.135,.88,brass)
   if(role==='ranger')box(.586*d,-.128,1.3,.299,.36,1.2,c,0,0,.43*d)
  }
  disc(.67,Y,Z-.161,.065,1.64,ink,'bolt')
  if(role==='smith')box(.67,Y,Z+.47,.93,.523,.422,brass)
  ring(.67,Y,Z+.616,.291,c)
  orb(.67,Y,Z+.684,.189,ice,'jewel',glow)
  light(.67,Y,Z+.684,1.2+act,ice)
  end();end()
  tip={x:x+.67*cos(angle)+Y*sin(angle),y:y-.67*sin(angle)+Y*cos(angle),z:z+Z+.684+lift}
  for(let d of h.drones){
   orb(d.x,d.y,d.z,.213,brass);ring(d.x,d.y,d.z,.31,coal)
  }
  for(let p of h.zones){
   ring(p.x,p.y,p.z+.085,p.radius,c,true,glow)
  }
  if(wind&&h.track&&wind.radius){
   ring(h.track.x,h.track.y,h.track.z+.05,wind.radius*(1-.35*wind.progress),brass,true,glow)
  }
 }
 function hostile(e,t){
  const {r,k,id,kick}=e
  const x=e.x+(kick?.x||0),y=e.y+(kick?.y||0)
  const flight=e.air?1.57+.12*sin(2*t+id):0
  const z=e.z+(kick?.z||0)+flight
  const boss=['king','crown','nest'].includes(k)
  const tough=boss||['ram','siege','husk','drum'].includes(k)
  const color=e.iced?ice:e.lit||e.flash>.01?bone:['mender','prism','ward'].includes(k)?0xcc8e51:red
  ao(x,y,e.z,r*1.36)
  const yaw=PI-(e.heading||0)+(kick?.turn||0)
  group(x,y,z+.038*sin(7*t+id),yaw,0,e.flight?e.roll:0,r*1.21)
  if(e.air||k==='dart'){
   for(let d of [-1,1]){
    box(d*.93,-.28,.6,1.54,.56,.14,color,-d*.59)
    box(d*1.47,-.67,.76,.19,.59,.56,ink,0,0,d*.32)
    light(d*1.42,-.8,.74,.92)
   }
  }else if(tough){
   for(let d of [-1,1]){
    box(d*.83,0,.44,.49,1.97,.8,coal)
    for(let j=-1;j<2;j++)line([d*.98,j*.59,.42],[d*1.127,j*.59,.42],.288,iron)
    box(d*.8,-.4,.84,.522,1.36,.18,color)
   }
  }else{
   for(let d of [-1,1])for(let i of [-1,1]){
    const f=sin(t*14+id)*i*d
    line([d*.38,.27*i,.75],[d*.97,.56*i+.21*f,.27],.15,iron)
    box(d*.89,.56*i+.21*f,.22,.346,.561,.446,coal)
   }
  }
  if(k==='drum'){
   line([-1,0,1],[1,0,1],.92,iron)
   for(let d of [-1,1]){
    line([d*.71,0,1],[d*.96,0,1],.97,red)
    line([d*.96,0,1],[d*1.15,0,1],.85,ink)
    for(let i=0;i<8;i++){
     let a=tau*i/8+(e.roll||0)
     orb(d*1.16,.65*cos(a),1+.65*sin(a),.103,brass)
    }
   }
  }
  else{
   disc(0,0,.734,.891,.784,ink,'bolt')
   disc(0,0,1.175,.828,.424,color,'cut')
   disc(0,0,1.437,.476,.164,coal,'bolt')
   disc(0,0,1.541,.279,.067,hot,'bolt',glow)
   orb(0,.686,.951,.405,coal)
   box(0,1.035,.989,.475,.107,.166,0xffb232,0,0,0,glow)
  }
  if(tough){
   box(0,.84,.758,1.71,.455,.54,iron)
   for(let j=-1;j<=1;j++)shape('cone',.56*j,1.171,.74,.21,.21,.79,bone,0,-PI/2)
  }
  if(['ward','siege','husk'].includes(k)){
   for(let d of [-1,1])box(d*.56,.89,1.27,.85,.29,1.3,k==='husk'?iron:darkRed,d*.39)
  }
  if(k==='king'||k==='siege')for(let d of [-1,1]){
   line([d*.73,.15,1.45],[d*.73,1.35,1.9],.26,coal)
   line([d*.73,1.35,1.9],[d*.73,1.6,2],.27,brass)
  }
  if(boss){
   for(let i=0;i<9;i++){
    const a=tau*i/9+t*.52
    shape('cone',.97*cos(a),.97*sin(a),1.96,.21,.21,1.34,brass,a,0,.23)
   }
   ring(0,0,1.91,1.04,red)
   ring(0,0,2.26,1.22,brass)
  }else if(['split','gale','prism','mender','ward','blink','seed'].includes(k)){
   shape('jewel',0,0,1.84,.5,.5,.71,k==='mender'?ice:brass,t)
   ring(0,0,1.94,.7,color)
  }
  light(0,.42,1.52,1.86)
  end()
 }
 function impacts(f,t){
  for(const p of f.shots){
   if(!Number.isFinite(p.x+p.y+p.z))continue
   if(p.kind==='blade')saw(p.x,p.y,p.z,p.size*.5||.43,t)
   else{
    orb(p.x,p.y,p.z,p.kind==='shell'?.228:.125,0xffde81,'orb',glow)
    light(p.x,p.y,p.z,1.56,0xff6911)
   }
  }
  for(let p of f.fx){
   if(!(p.life>0)||!Number.isFinite(p.x+p.y+p.z))continue
   const a=sat(p.age/p.life)
   if(p.type==='nova'){
    const r=p.r||3
    ring(p.x,p.y,p.z+.14,r*sqrt(a),brass,true,glow)
    for(let i=0;i<23;i++){
     const b=tau*i/23+t*.26
     const h=7*(1-a)*(.38+.45*abs(sin(i*57)))
     box(p.x+cos(b)*r*.76,p.y+sin(b)*r*.76,p.z+h/2,.067,.154,h,i%2?hot:chalk,b,0,0,glow)
    }
    light(p.x,p.y,p.z+1,r*4*(1-a),0xff8a31)
   }else if(p.type==='strike'){
    const r=p.r||2
    for(let j=0;j<12;j++){
     const a0=tau*j/12+.43
     let z=sin(a*PI)*r*(.33+.67*abs(sin(j*6.92)))
     box(p.x+cos(a0)*r*a,p.y+sin(a0)*r*a,p.z+z,.068,.07,.45*(1-a),j%3?brass:bone,a0,0,.8+a,glow)
    }
    light(p.x,p.y,p.z+.65,4.7*(1-a),hot)
   }else if(['hit','blast','burst','pop','boom','fall','heroFX'].includes(p.kind)){
    const c=p.kind==='heroFX'?ice:0xff9a34
    light(p.x,p.y,p.z+.61,(1-a)*2,c)
    for(let j=0;j<6;j++){
     let b=j*2.39+p.x
     const r=(p.r||.51)*(.17+a)
     shape('box',p.x+cos(b)*r,p.y+sin(b)*r,p.z+.44+sin(a*PI)*r,.061,.17,.047,c,b,0,0,glow)
    }
   }
  }
  if(f.luck)for(let [k,list] of Object.entries(f.luck))for(let p of list){
   if(k==='carts')box(p.x,p.y,p.z+.35,1.21,.86,.7,brass)
   else orb(p.x,p.y,p.z,.37,grey,'jewel')
  }
 }
 return {arsenal,walker,hostile,impacts,hand:()=>tip}
}
