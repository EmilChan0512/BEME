// A projectile's local Y is its true altitude. Its shadow uses the same key
// light as the ground, including while a rider falls through a broken gate.
function missiles(s,t){
  const stride=Math.max(1,Math.ceil(s.shots.length/150))
  for(let i=0;i<s.shots.length;i+=stride){
    const q=s.shots[i]
    if(q.kind==='direct'){
      part('stinger',atUnit(q,0,t*8),b=>{
        b.bead(0,0,0,.143,aqua)
        b.star(0,.034,0,.204,cream,4)
      },jelly)
    }else if(q.kind==='blade'){
      const size=q.size
      part('rotor',place(q.x,q.y,q.mode?.721:(q.z||0)+.57,t*16,.137,0,size),rotor)
    }else part('shell',atUnit(q,0,t*7,t*4),b=>{
      b.blob(0,0,0,.365,.365,.365,ironDark)
      b.band(0,0,0,.373,.098,gold)
      b.cyl(0,.367,0,.117,.16,oak)
      b.star(0,.508,0,.176,lemon)
    },jelly)
  }
  if(s.run){
    for(const u of s.towers){
      if(u.chosen)part('crown',atUnit(u,3+.083*sin(t*3),t*1.44),b=>{
        b.band(0,0,0,.473,.168,gold)
        for(let i=0;i<6;i++)b.jewel(.427*cos(i*TAU/6),.143,.427*sin(i*TAU/6),.131,.413,lemon)
      })
      if(!u.evolved)continue
      if(u.k==='saw')for(const p of u.orbits)
        part('rotor',atUnit(p,.57,t*11,0,0,1.25),rotor)
      if(u.k==='wall'&&u.hp)part('wallWard',atUnit(u,2.13,t*3),b=>b.jewel(0,0,0,.281,.861,gold))
    }
    if(s.luck){
      for(const e of s.enemies){
        if(e.odd==='gold')part('goldCrate',atUnit(e,1.22+.12*sin(t*11),-e.heading),chest)
        if(e.frozen>s.t)part('ice',atUnit(e,.96,t),b=>b.jewel(0,0,0,.944,2.46,glass),glassTile)
      }
      for(const p of s.luck.carts)if(p.begin<=s.t)part('goldCrate',atUnit(p,.31,-p.heading||0),chest)
      for(const q of s.luck.stones){
        const f=clamp((q.land-s.t)/.65)
        if(f<1)part('meteorite',place(q.x-f*6,q.y+f*4,.91+13*f*(2-f),t*2,.3),b=>b.jewel(0,0,0,.835,2.45,gold))
      }
    }
  }
}
function chest(b){
  b.box(0,.274,0,.973,.54,.668,oak,.046)
  b.oval(0,.544,0,.487,.344,.344,honey)
  for(const d of sides)b.ring(d*.29,.488,0,.363,.054,gold,turn(0,0,HPI),12)
  b.band(0,.45,0,.471,.106,gold)
  b.box(0,.45,.475,.154,.192,.061,navy,.024)
}
function spray(s,t){
  let available=131
  for(const q of s.fx){
    if(available<=0)break
    const smash=q.kind==='smash'||q.kind==='breach'||q.kind==='quake'||q.type==='quake'
    if(!smash&&q.kind!=='burst'&&q.type!=='strike'&&q.kind!=='shatter')continue
    const f=clamp(q.age/q.life),n=smash?13:6
    for(let i=0;i<n;i++){
      const a=2.4*i,d=(q.r||.5)*(.28+.656*Math.sqrt(f))*(.622+.12*(i%4))
      const x=q.x+d*cos(a),y=q.y+d*sin(a)
      const z=(q.z||0)+.091+4*f*(1-f)*(.408+i%4*.282)
      const drop=smash?.18:.133
      const tilt=i*2+f*8
      if(i%3===0)part('spark',place(x,y,z,view.yaw,-view.slope,tilt,drop*(1-f)),b=>b.star(0,0,0,1.35,lemon,4),unlit)
      else part('drop',place(x,y,z,a,tilt,.4,drop*(1-f)),b=>{
        b.blob(0,0,0,.666,1.27,.642,0x69f7ff)
        b.bead(-.143,.516,.47,.234,white)
      },jelly)
      available--
    }
  }
  for(const e of s.enemies){
    if(e.burnUntil>s.t)for(let i=0;i<3;i++){
      const f=(s.t*2.6+e.id*.32+i/3)%1
      part('flame',place(e.x+cos(i*2)*.38,e.y+.2*sin(4*i),e.z+e.r+f*.94,t*3,.32,0,1-f),
        b=>b.jewel(0,0,0,.18,.716,melon),unlit)
    }
  }
}
function frame(s){
  start()
  const {close,time}=s
  view=s.view
  chart(s,close,s.realm)
  const [x,y]=view.center
  lens(v(x,0,-y),view.width/view.scale,view.yaw,view.slope)
  const chill=quiet.matches&&s.phase==='plan'
  const t=chill?0:time
  const backdropTime=quiet.matches?0:t
  flutter(backdropTime,close?s.hero.x:0,close?s.hero.y:6,!close)
  if(!close){
    fixtures(s,t,terrain)
    if(s.goal)beacon(place(s.goal.x,s.goal.y,.033),t,s.pain>0)
    else if(!s.lab)beacon(place(0,0,.138),t,s.pain>0)
    for(const u of s.towers)tower(u,s,t)
    for(const e of s.enemies)visitor(e,t,s)
    missiles(s,t)
    spray(s,t)
    spells(s,t)
  }else{
    part('portraitStand',atUnit(s.hero,-.134),b=>{
      b.band(0,-.376,0,1.613,.818,0xb6a185)
      b.band(0,-.013,0,1.648,.125,gold)
      b.band(0,.099,0,1.593,.176,cove)
      b.ring(0,.194,0,1.305,.03,cream)
      b.star(0,.174,0,1.236,lemon,8,turn(-HPI),.33)
    })
  }
  wandTip=null
  if(!s.lab||s.hero.role)hero(s,quiet.matches&&s.phase!=='fight'?0:s.heroTime,close)
  paint(backdropTime,close)
}
function openScene(canvas){
  jellyGL=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
  if(!jellyGL)return null
  return {
    context:jellyGL,frame,hand,home:welcome,idleMs:31,nova:true,floorAlpha:.79,
    scale:({width,height,low,native})=>Math.min(low?1:Math.max(1.37,native),Math.sqrt(3628800/(width*height))),
    camera:{yaw:.356,slope:.604},
    pad:(p,hot)=>p.wall?null:hot?{z:.101,radius:1.082,stroke:'#fffce4',fill:'#ffde6165',width:2.5}:{},
    effects:{reach:'#13645a',outline:'#146b53',width:.094,fill:'#beffcb2f',rim:'#eaffb9',rimWidth:.052,
      target:'#1ba585',winter:'#82ebff50',nova:'#6985d949',vortex:'#6985d949'}
  }
}
function spells(s,t){
  const h=s.hero
  if(!h.role)return
  if(h.wind?.k==='nova')constellation(h.track,h.wind.radius,h.wind.progress,t)
  for(const q of h.zones)if(q.k==='nova')constellation(q,q.radius,1,t)
}
function constellation(q,r,f,t){
  const scale=Math.min(r,3.44)*(.29+.71*(1-(1-f)**3))
  const origin=place(q.x,q.y,5.46,t*.24,0,0,scale)
  part('skywheel',origin,b=>{
    b.ring(0,0,0,.905,.022,gold)
    b.ring(0,0,0,1,.016,cream)
    b.ring(0,0,0,.43,.033,navy)
    b.ring(0,0,0,.404,.025,gold)
    for(let i=0;i<24;i++)b.place(0,0,0,turn(0,i*PI/12),()=>{
      b.box(0,0,.954,.018,.029,i%3?.055:.221,lemon)
      if(i%3===0){
        b.jewel(0,0,.89,.082,.251,aqua)
        b.pole([0,0,.421],[0,0,.799],.084,lemon,.001,4)
        b.bead(0,.035,.951,.054,cream)
      }
    })
  })
  part('skybead',child(origin,0,.079,0,t*.641),b=>{
    b.blob(0,0,0,.347,.352,.347,0x21dada)
    b.ring(0,0,0,.37,.032,lemon,turn(.48))
    b.star(0,.374,0,.285,cream,5,turn(-HPI))
  },jelly)
  for(let i=0;i<11;i++){
    const a=TAU*i/11+.331*t,h=(.721*i+t*1.43)%1
    part('spark',place(q.x+cos(a)*scale,q.y+sin(a)*scale,5.46-4.8*h,view.yaw,-.41,a,.092*sin(h*PI)),b=>b.star(0,0,0,1.35,lemon,4),unlit)
  }
}
