'use strict'
// Experimental specializations use the physics lane only. Projectiles, statuses,
// scrap, and persistent terrain all use the same simulation clock.
const Branches=(()=>{
 const book={
  anchor:['rail','锚箭','钉住','单发钉住前排，命中冰棺不会破冰。','固定 · 秒',.1,3,.01,.72],
  tether:['rail','牵索','收索','两箭连住前后排，收索时将两者拉向彼此，重甲更难拉动。','收索冲量',2,24,.5,14],
  gather:['bell','引潮','聚怪','向钟下聚拢地面轻怪。','牵引速度',1,18,.5,9],
  hammer:['bell','落槌','压落','只震击空中的敌人，强制下坠。','下压速度',1,22,.5,12],
  rotor:['saw','驻锯','切割','锯片停在密集处，持续切割经过的敌人。','驻留 · 秒',.2,4,.1,1.6],
  bounce:['saw','弹锯','弹跳','在附近地面敌人之间弹跳，同一片锯不重复命中同一只。','弹跳上限',1,10,1,5],
  sticky:['mortar','寄雷','引爆','黏附后撞墙或落地引爆，超时脱落。','附着 · 秒',.2,12,.1,5],
  pit:['mortar','凿坑','陷落','打断冲锋，脱坑后短暂免疫其他弹坑。','留坑 · 秒',.2,8,.1,1.8],
  seed:['pod','寄生','缠绕','宿主死亡长出藤蔓，缠住后续地面敌人。','藤蔓 · 秒',.2,8,.1,3],
  arcnet:['pod','雷引','截击','两枚花粉牵出电网，电击穿线者。','电网 · 秒',.2,6,.1,2.4],
  spring:['wall','弹墙','反弹','挡住冲锋时借力弹回，撞向后排。','反弹倍率',.2,4,.1,2.2],
  echo:['wall','鸣墙','回响','钟波触墙，反射一次。','回声半径',1,9,.1,5],
  magnet:['well','磁井','磁吸','消耗残片，把附近重甲拉向井边。','磁吸速度',1,20,.5,11],
  forge:['well','铸补','铸补','消耗残片，修补尚未倒塌的折墙。','修复耐久',1,180,1,28]
 }
 const scenes={
  anchor:['dart',18,.38,['mortar'],95,4.6],tether:['bud',26,.34,[],130,1.5],
  gather:['bud',28,.22,['mortar'],130,2.5],hammer:['wing',17,.43,[],92,2.35],
  rotor:['bud',34,.15,[],88,2.7],bounce:['dart',30,.24,[],88,5.6],
  sticky:['ram',9,1.04,['wall'],155,4.3],pit:['ram',14,.56,[],180,5.2],
  seed:['bud',28,.24,[],28,2.2],arcnet:['wing',26,.28,[],52,1.6],
  spring:['ram',14,.42,['rail'],85,5.4],echo:['bud',33,.21,['bell'],110,2.4],
  magnet:['bud',38,.23,['rail'],32,2.6],forge:['bud',42,.2,['rail'],45,2.65]
 }
 const extra={
  rotor:{cutInterval:['切割间隔 · 秒',.05,1,.01,.16]},
  bounce:{jumpRange:['弹跳距离 · 格',.25,12,.25,4],jumpPower:['伤害倍率',.1,5,.1,2]},
  pit:{pitStop:['停顿 · 秒',.05,1,.05,.3],pitGrace:['免疫 · 秒',.1,5,.1,1.8]}
 }
 const fields=id=>[id,...Object.keys(extra[id]||{})]
 const params={},additional={}
 for(const group of Object.values(extra))for(const [k,a] of Object.entries(group)){
  params[k]=a.slice(0,4);additional[k]=a[4]
 }
 const choices=k=>Object.keys(book).filter(id=>book[id][0]===k)
 for(const [id,a] of Object.entries(book)){
  const [tower,title]=a,[enemy,count,spacing,allies,hp,speed]=scenes[id]
  scenes[id]=[Growth.groups[tower][0]+' · '+title,enemy,count,spacing,[tower,...allies],hp,speed]
  params[id]=a.slice(4,8)
 }
 const defaults=()=>({...additional,...Object.fromEntries(Object.entries(book).map(([id,a])=>[id,a[8]]))})
 const legacy={sever:'rotor',wire:'bounce'}
 const sceneID=id=>Object.hasOwn(legacy,id)?legacy[id]:id
 function upgrade(c){
  const p=c.tuning
  if(!p||!c.branches)return
  if(Object.hasOwn(p,'rotor')&&Object.hasOwn(p,'bounce')&&!Object.hasOwn(p,'cutInterval'))
   for(const k of ['cutInterval','jumpRange','jumpPower'])p[k]??=additional[k]
  if(!Object.hasOwn(p,'sever')||!Object.hasOwn(p,'wire'))return
  const d=defaults()
  if(c.scene==='sever'){
   if(c.delays?.saw===6.3)c.delays.saw=4.6
   if(Array.isArray(c.towers?.saw))for(const q of c.towers.saw)if(q?.width===.38)q.width=1.15
  }
  if(c.scene==='tether'&&c.delays?.rail===0)c.delays.rail=1.5
  c.scene=sceneID(c.scene);c.branches.saw=sceneID(c.branches.saw)
  delete p.sever;delete p.wire
  for(const k of ['rotor','bounce','tether',...Object.keys(additional)])p[k]=d[k]
  if(p.pit===3.4)p.pit=d.pit
 }
 function configure(c){
  const id=c.scene
  c.tuning=defaults()
  c.branches=Object.fromEntries(Pile.kinds.map(k=>[k,'']))
  if(!book[id])return
  c.branches[c.tower]=id
  const tune=(k,v)=>c.towers[k].forEach(q=>Object.assign(q,v))
  if(id==='anchor'||id==='tether'){
   Pile.place(c,'rail',3)
   tune('rail',{range:9,rate:2.4})
   if(id==='anchor'){c.rune='frost';c.magic=Magic.defaults('frost');c.delays.mortar=3.35}
   if(id==='tether'){c.guest='dart';c.every=3;c.foes.dart.speed=5.5;c.foes.dart.hp=120;c.delays.rail=1.5}
  }
  if(id==='gather'){tune('bell',{range:5});c.delays.mortar=4}
  if(id==='hammer')tune('bell',{range:5.5,rate:1.1})
  if(id==='rotor'){c.delays.saw=4.6;c.foes.bud.bite=1;Pile.place(c,'saw',5);tune('saw',{width:1.15})}
  if(id==='bounce'){Pile.place(c,'saw',9);tune('saw',{range:8,velocity:10});c.delays.saw=1.5}
  if(id==='sticky'||id==='pit'){
   tune('mortar',{range:16,velocity:25,rate:1.1,fuse:.06,blind:1.5})
   if(id==='sticky'){c.branches.wall='spring';c.physics.ram=.6}
  }
  if(id==='spring'||id==='sticky'){c.physics.drag=4;c.physics.stackLimit=1}
  if(id==='spring'){c.physics.ram=.7;c.delays.rail=1.4;tune('rail',{rate:1.9})}
  if(id==='seed'||id==='arcnet')tune('pod',{range:7,velocity:17,rate:4})
  if(id==='echo')tune('bell',{range:5.1})
  if(id==='magnet'||id==='forge'){
   Pile.place(c,'well',10)
   tune('well',{range:7,per:2})
   tune('rail',{range:7,rate:2.8,damage:34})
   c.guest='drum';c.every=5;Object.assign(c.foes.drum,{hp:330,speed:2.25})
   c.physics.shove=0
   if(id==='forge'){c.foes.bud.bite=10;c.delays.rail=6.5}
  }
 }
 function init(s){
  for(const id in book)s.stats[id]=0
  Object.assign(s.stats,{planted:0,patchHP:0,spent:0,netDamage:0,rotorHits:0,longestBounce:0,pullbacks:0,pitTime:0,trapHits:0,anchorIce:0,reflectedHits:0})
  s.trial={zones:[],echoes:[],charges:[],enabled:Object.values(s.lab.branches).some(Boolean)}
 }
 const wall=s=>Bridge.on(s,'wall')
 const ground=e=>!e.air&&!e.flight&&!e.support
 function flash(s,e,id,r=.65){
  s.fx.push({kind:'branch',branch:id,x:e.x,y:e.y,z:e.r?Dynamics.center(e):.15,r,age:0,life:.46})
 }
 function slide(e,v,time=.46){
  e.stun=Math.max(e.stun,time);e.skid=v;e.charge=0;e.hops=0
 }
 function aim(s,t,list){
  const k=s.lab.branches[t.k],a=s.trial
  if(k==='rotor'){
   const n=new Map(list.map(e=>[e,list.reduce((count,q)=>count+Number(dist(e,q)<=q.r+t.spec.width),0)]))
   list.sort((u,v)=>n.get(v)-n.get(u))
  }
  if(k==='sticky')list.sort((u,v)=>Number(!!u.bomb)-Number(!!v.bomb))
  if(k==='tether'){
   const prior=a.hook
   const score=e=>!ground(e)?-100:a.rope?e===a.rope.u||e===a.rope.v?-50:e.x:
    prior?.hp&&ground(prior)?Math.abs(e.x-prior.x):e.x
   list.sort((u,v)=>score(v)-score(u))
  }
  if(k==='arcnet'&&a.pollen?.hp)list.sort((u,v)=>dist(v,a.pollen)-dist(u,a.pollen))
 }
 function arrow(s,t,e){
  const k=s.lab.branches[t.k],a=s.trial,p=s.lab.tuning,r=s.stats
  if(k==='anchor'&&ground(e)){
   e.pinned=s.t+p.anchor;e.skid=0;e.charge=0;r.anchor++
   flash(s,e,k)
   if(e.iced){r.anchorIce++;return true}
  }
  if(k==='tether'&&ground(e)&&!a.rope&&!(a.snap?.until>s.t)){
   if(a.hook?.hp&&a.hook!==e&&ground(a.hook)&&Math.abs(a.hook.x-e.x)>.5){
    a.rope={u:a.hook,v:e,start:s.t,until:s.t+.48}
    a.hook=null
   }else a.hook=e
  }
  if(k==='seed'){
   e.seeded=true
  }else if(k==='arcnet'&&!a.net){
   if(a.pollen?.hp&&a.pollen!==e){
    a.net={u:a.pollen,v:e,until:s.t+p.arcnet,hit:new Set()}
    a.pollen=null
   }else a.pollen=e
  }
  return false
 }
 function wave(s,q,e){
  const k=s.lab.branches.bell,p=s.lab.tuning
  if(q.reflected)s.stats.reflectedHits++
  if(k==='gather'){
   if(!e.heavy&&ground(e)){
    const dx=q.x-e.x
    slide(e,clamp(dx*5,-p.gather,p.gather))
    s.stats.gather++;flash(s,e,k)
   }
  }else if(k==='hammer'){
   if(e.air){
    e.air=false;e.relaunch=true;e.z=Math.max(.1,e.z+1.36)
    e.flight=true;e.spin=0;e.omega=3;e.knock=0
   }
   e.orbit=false;e.vz=-Math.max(p.hammer,-(e.vz||0));e.knock*=.22
   s.stats.hammer++;flash(s,e,k)
  }else if(!(s.t<e.rest))Pile.toss(s,e)
 }
 function reflect(s,q,r){
  if(q.reflected||q.bounced||s.lab.branches.wall!=='echo')return
  const w=wall(s)
  if(!w.hp||dist(w,q)>r)return
  q.bounced=true
  s.trial.echoes.push({...q,x:w.x,y:w.y,age:0,radius:s.lab.tuning.echo,reflected:true,hit:new Set()})
  s.stats.echo++;flash(s,w,'echo',1)
 }
 function reel(s,a){
  const {u,v,until}=a.rope
  if(!u.hp||!v.hp||!ground(u)||!ground(v)){a.rope=null;return}
  if(s.t<until)return
  a.rope=null
  const [lead,tail]=u.x>v.x?[u,v]:[v,u],w=wall(s)
  if(w.hp&&tail.run<w.run&&lead.run>=w.run)return
  const gap=lead.x-tail.x
  if(gap<.35)return
  const force=Math.min(s.lab.tuning.tether,gap*5)
  slide(lead,-force/Pile.mass(s,lead),.54)
  slide(tail,force/Pile.mass(s,tail),.54)
  s.stats.tether++
  a.snap={u:lead,v:tail,x:lead.x,y:lead.y,bx:tail.x,by:tail.y,until:s.t+.56}
 }
 function plant(s,q){
  const e=q.host
  if(!e?.hp||e.bomb)return
  e.bomb={base:q.base,until:s.t+s.lab.tuning.sticky,radius:q.radius}
  s.stats.planted++
 }
 function trigger(s,e){
  const b=e.bomb
  if(!b)return
  e.bomb=null
  if(s.t<=b.until)s.trial.charges.push({...b,x:e.x,y:e.y,z:0})
 }
 function zone(s,p,id,r){
  s.trial.zones.push({x:p.x,y:p.y,z:0,id,r,until:s.t+s.lab.tuning[id],hit:new Set()})
 }
 function root(s,e){
  if(e.seeded)zone(s,e,'seed',1.35)
 }
 function ram(s,e,w){
  if(s.lab.branches.wall!=='spring'||!w.hp)return
  slide(e,-Dynamics.speed(e)*s.lab.tuning.spring,.62)
  s.stats.spring++;flash(s,e,'spring')
 }
 function traps(s,e){
  if(!ground(e))return
  for(const q of s.trial.zones){
   if(q.until<=s.t||q.hit.has(e.id)||dist(e,q)>q.r)continue
   q.hit.add(e.id)
   const pit=q.id==='pit',p=s.lab.tuning
   if(pit&&(s.t<e.pitReady||e.trapEnd>s.t))continue
   const stop=pit?p.pitStop/(e.heavy?1.65:1):1
   if(pit)e.pitReady=s.t+stop+p.pitGrace
   slide(e,0,stop)
   e.trap=q.id;e.trapEnd=s.t+stop
   s.stats[q.id]++;flash(s,e,q.id)
  }
 }
 function well(s){
  const k=s.lab.branches.well,t=Bridge.on(s,'well'),r=s.stats
  if(!k||t.silent||r.scrap<t.spec.per||s.t<t.nextUse)return
  if(k==='forge'){
   const w=wall(s)
   if(!w.hp||w.hp>=w.max)return
   const hp=Math.min(w.max-w.hp,s.lab.tuning.forge)
   w.hp+=hp;r.patchHP+=hp;flash(s,w,k,1.1)
  }else{
   const e=s.enemies.find(q=>q.hp&&ground(q)&&q.heavy&&dist(t,q)<=t.spec.range&&Math.abs(q.x-t.x)>.8&&!(q.magnetUntil>s.t))
   if(!e)return
   slide(e,Math.sign(t.x-e.x)*s.lab.tuning.magnet,.6)
   e.magnetUntil=s.t+1.4;flash(s,e,k)
  }
  r[k]++;r.scrap-=t.spec.per;r.spent+=t.spec.per;t.charge=Math.min(8,r.scrap)
  t.nextUse=s.t+.45;flash(s,t,k)
 }
 function beam(s,q){
  const a=q.u,b=q.v,t=Bridge.on(s,'pod')
  const dx=b.x-a.x,dy=b.y-a.y,dz=Dynamics.center(b)-Dynamics.center(a)
  const len=dx*dx+dy*dy+dz*dz
  if(!len)return
  for(const e of s.enemies){
   if(!e.hp||e===a||e===b||q.hit.has(e.id))continue
   const z=Dynamics.center(e)-Dynamics.center(a)
   const f=clamp(((e.x-a.x)*dx+(e.y-a.y)*dy+z*dz)/len)
   if(Math.hypot(e.x-a.x-f*dx,e.y-a.y-f*dy,z-f*dz)>e.r+.46)continue
   q.hit.add(e.id)
   const damage=t.spec.damage*2
   s.stats.arcnet++;s.stats.netDamage+=Math.min(e.hp,damage)
   flash(s,e,'arcnet')
   e.shockUntil=s.t+s.lab.physics.jolt
   Bridge.hurt(s,e,damage,t)
  }
 }
 function finish(s,fx){
  const a=s.trial
  if(!a.enabled)return
  a.zones=a.zones.filter(q=>q.until>s.t)
  if(a.echoes.length){s.shots.push(...a.echoes);a.echoes.length=0}
  for(const q of a.charges){
   s.stats.sticky++;fx(s,q,'smash',.48,q.radius,{mod:true})
   for(const e of s.enemies)if(e.hp&&!e.air&&dist(q,e)<=q.radius){
    s.stats.trapHits++;Bridge.hurt(s,e,q.base.spec.damage,q.base)
   }
  }
  a.charges.length=0
  if(a.rope)reel(s,a)
  if(a.snap){
   const q=a.snap
   if(s.t>=q.until)a.snap=null
   else if(!q.moved&&q.u.x<q.x-.25){q.moved=true;s.stats.pullbacks++}
  }
  if(a.net){
   const q=a.net
   if(!q.u.hp||!q.v.hp||Bridge.on(s,'pod').silent||s.t>=q.until)a.net=null
   else beam(s,q)
  }
  well(s)
 }
 return {book,params,fields,choices,scenes,sceneID,upgrade,defaults,configure,init,aim,arrow,wave,reflect,plant,trigger,zone,root,ram,traps,finish}
})()
