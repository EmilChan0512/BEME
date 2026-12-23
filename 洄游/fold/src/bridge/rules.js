'use strict'
// The two fronts interact through a gap, a ramp or the suspended depot.
// Combat, including crate travel and impact, advances at 60 Hz.
const Bridge=(()=>{
 const Z=3,Y=9,gap=1.86,half=1.32,exit=9.45
 const maps={mine:'高架矿场',valley:'回收谷',cargo:'悬仓'}
 const names=['上下夹击','越桥浮翼','冠轮压境']
 const waves=[
  [[0,'drum',1],[1.85,'bud',8],[7,'bud',5],[11,'drum',1],[13,'bud',8],[21,'drum',1],[21.5,'bud',7]],
  [[0,'wing',3],[1,'bud',9],[3,'drum',1],[7,'dart',5],[10,'drum',2],[13,'bud',10],[19,'wing',3],[21,'drum',2],[23,'ram',2],[25,'bud',8]],
  [[0,'drum',2],[0,'ram',2],[1,'bud',12],[8,'wing',4],[9,'dart',7],[12,'drum',2],[15,'bud',10],[19,'crown',1],[20,'ram',3],[25,'bud',12],[29,'wing',3]]
 ]
 // In the valley, air units cross ahead of the rollers. Dropping
 // the deck cannot keep them away from the far ramp.
 const valleyWaves=[waves[0],
  [[0,'wing',4],[2,'drum',2],[3,'bud',7],[8,'ram',1],[11,'wing',3],[13,'bud',10],[16,'drum',2],[22,'ram',1],[24,'dart',6]],
  [[0,'drum',2],[.6,'bud',12],[6,'wing',4],[7,'ram',2],[11,'bud',8],[15,'wing',4],[18,'crown',1],[19,'ram',3],[21,'dart',6],[25,'drum',2],[27,'bud',9]]
 ]
 const cargoWaves=[
  waves[0],
  [[0,'wing',3],[2,'ram',1],[3,'bud',10],[7,'drum',2],[13,'dart',5],[16,'wing',4],[21,'drum',1],[22,'bud',11]],
  [[0,'drum',2],[1,'bud',10],[6,'ram',2],[10,'crown',1],[13,'bud',11],[17,'drum',2],[20,'dart',6],[24,'ram',2]],
  [[0,'wing',5],[2,'ram',3],[4,'bud',10],[6,'drum',2],[10,'dart',7],[14,'wing',5],[15,'drum',2],[20,'ram',3],[24,'bud',11],[25,'wing',4]],
  [[0,'crown',1],[.6,'ram',2],[3,'bud',12],[6,'wing',5],[8,'drum',3],[13,'dart',10],[14,'ram',3],[19,'crown',2],[21,'wing',5],[25,'bud',15],[27,'ram',3]]
 ]
 const schedules={mine:waves,valley:valleyWaves,cargo:cargoWaves}
 for(const [id,f] of Object.entries(Terrains.maps)){maps[id]=f.name;schedules[id]=f.waves}
 const cargoNames=['第一箱货','掠翼先行','重甲货道','两线抢运','双冕压境']
 const waveCount=s=>schedules[s.map].length
 const waveName=s=>s.field?s.field.titles[s.wave]:(s.map==='cargo'?cargoNames:names)[s.wave]
 const scheduleFor=s=>schedules[s.map][s.wave]
 const boxTime=.94,boxY=6.65,hookX=exit-.72
 // The winch shares its path with raiders after a shipment goes missing.
 function cable(f){
  const x=hookX*(1-f),y=mix(Y-half,boxY,f)
  return {x,y,z:Z*(1-f)-.38*sin(Math.PI*f)}
 }
 const stocked=s=>s.map==='cargo'&&!s.scrapped
 function dismantle(s){
  if(s.phase!=='plan'||!stocked(s))return false
  remember(s)
  s.scrapped=true;s.open=true;s.bridgeAge=1;s.cargo='gone';s.money+=3
  return true
 }
 function releaseCargo(s){
  if(s.phase!=='fight'||s.cargo!=='loaded'||!stocked(s))return false
  s.cargo='moving';s.boxAge=0
  sound(s,'launch')
  return true
 }
 function unload(s){
  if(s.cargo!=='moving')return
  s.boxAge+=dt
  if(s.boxAge<boxTime)return
  s.cargo='landed'
  s.crate={x:0,y:boxY,z:0,hp:92,max:92}
  fx(s,s.crate,'pulse',.51,1.87);sound(s,'thump')
  for(const e of s.enemies){
   if(e.air||e.falling||e.z||e.side||Math.abs(e.y-boxY)>1.18)continue
   e.stun=Math.max(e.stun,.6)
   e.y=Math.max(e.y,boxY+e.r+.38)
  }
 }
 function pads(map){
  const pts=[
   ['west',-5.2,11.42,Z],['east',4.05,11.42,Z],['high',6.72,6.58,Z],
   ['gate',-3.42,Y,Z,1],['end',5.88,Y,Z,1],
   ['north',-3.38,15.86,0],['bank',3.51,17.19,0],['near',-2.68,6.33,0],
   ['south',.33,2.66,0],['bend',2.92,4.75,0],['nest',-2.86,1.91,0],
   ['back',0,4.84,0,1],['lip',0,7.05,0,1],['front',0,15.07,0,1]
  ]
  if(map==='cargo'){
   // Leave the drop zone clear and put the eastern guard above the crane.
   pts.splice(pts.findIndex(p=>p[0]==='lip'),1)
   pts.find(p=>p[0]==='high')[2]=11.42
  }
  if(map==='valley')pts.push(['well',-3.75,8.45,0],['spur',6.5,1.26,0],['turn',4.3,2.85,0,1])
  return pts.map(([id,x,y,z,wall])=>({id,x,y,z,wall:!!wall,face:z||id==='turn'?'left':'front'}))
 }
 function prep(t){
  const max=t.k==='wall'?[112,188,278][t.l-1]:0
  return Object.assign(t,{max,hp:max,cd:0,erect:-1,aim:t.z?-Math.PI/2:0,kick:0,barrel:0,charge:0,damage:0,kills:0})
 }
 function create(map='mine'){
  const field=Terrains.maps[map],slots=field?field.slots:pads(map),towers=[]
  for(const p of slots)if(p.id==='nest'||p.id==='well')towers.push(prep({...p,k:p.id==='nest'?'pod':'well',l:1,fixed:true}))
  const h={k:'hero',l:1,damage:0,kills:0,x:2.46,y:.76,z:0,aim:Math.PI,walk:0,move:0,wave:0,cd:0}
  const s={map,slots,phase:'plan',wave:0,hp:12,mine:6,money:7,towers,hero:h,origin:'arc',policy:0,
   scrapped:false,cargo:map==='cargo'?'loaded':null,boxAge:0,crate:null,
   history:[],log:[],enemies:[],queue:[],sounds:[],fx:[],t:0,id:0,open:false,stats:{},pain:0,bridgeAge:0}
  if(field){
   s.field=field;s.money=field.budget;s.mines=[8,8];s.preset=[]
   resetGates(s)
  }
  return s
 }
 const pad=(s,id)=>s.slots.find(p=>p.id===id)
 const on=(s,id)=>s.towers.find(t=>t.id===id)
 const allowed=p=>p.wall?['wall']:['rail','bell']
 const snapshot=s=>structuredClone({money:s.money,hp:s.hp,mine:s.mine,mines:s.mines,preset:s.preset,hero:s.hero,towers:s.towers,policy:s.policy,scrapped:s.scrapped,cargo:s.cargo,open:s.open,bridgeAge:s.bridgeAge})
 function remember(s){
  s.history.push(snapshot(s))
  if(s.history.length>30)s.history.shift()
 }
 function undo(s){
  if(s.phase!=='plan'||!s.history.length)return false
  Object.assign(s,s.history.pop())
  return true
 }
 function build(s,id,k){
  const p=pad(s,id),t=on(s,id)
  if(s.phase!=='plan'||!p||t||!allowed(p).includes(k)||types[k].cost[0]>s.money)return false
  remember(s)
  s.money-=types[k].cost[0]
  s.towers.push(prep({...p,k,l:1}))
  return true
 }
 function change(s,id,action){
  const t=on(s,id)
  if(!t||s.phase!=='plan')return false
  const fees=types[t.k].cost
  if(action==='sell'&&!t.fixed){
   remember(s)
   s.money+=fees.slice(0,t.l).reduce((a,b)=>a+b,0)
   s.towers.splice(s.towers.indexOf(t),1)
  }else if(action==='up'&&t.l<3&&t.k!=='well'&&s.money>=fees[t.l]){
   remember(s)
   s.money-=fees[t.l++]
   if(t.l===3)t.path=1
   prep(t)
  }else return false
  return true
 }
 function moveHero(s,p){
  if(!['plan','fight'].includes(s.phase)||!Number.isFinite(p.x+p.y+p.z))return false
  if(s.field){
   if(!stand(s,p))return false
  }else{
   const high=p.z===Z
   if(high&&(Math.abs(p.y-Y)>half||p.x< -10.85||p.x>8.48||Math.abs(p.x)<gap))return false
   if(!high&&(p.z!==0||p.y<-.9||p.y>18.6||Math.abs(p.x)>10.6))return false
  }
  if(s.phase==='plan')remember(s)
  const h=s.hero
  if(s.phase==='fight'){
   h.cd=Math.max(h.cd,.65)
   fx(s,h,'pulse',.4,1)
  }
  Object.assign(h,p,{wave:.34})
  if(s.phase==='fight')fx(s,h,'pulse',.4,1)
  return true
 }
 function resetWave(s){
  Object.assign(s,{enemies:[],t:0,id:0,fx:[],sounds:[],queue:[],open:s.scrapped,bridgeAge:s.scrapped?1:0,
   cargo:s.map==='cargo'?(s.scrapped?'gone':'loaded'):null,boxAge:0,crate:null,pain:0,flash:0,stats:{killed:0,crushed:0,falls:0,scrap:0,bonus:0,leaks:0}})
  if(s.field){resetGates(s);s.stats.chain=0}
  for(const t of s.towers)prep(t)
  Object.assign(s.hero,{cd:0,kills:0,damage:0,wave:0,barrel:0})
 }
 function start(s){
  if(s.phase!=='plan')return false
  s.before=snapshot(s)
  resetWave(s)
  s.phase='fight'
  for(const [at,k,count,lane] of scheduleFor(s)){
   for(let j=0;j<count;j++){
    const upper=s.field?s.field.lanes[lane].high:['drum','wing','crown'].includes(k)
    const interval=upper?k==='wing'?1.08:2.84:k==='ram'?1.41:.42
    s.queue.push({at:at+j*interval,k,upper,lane})
   }
  }
  s.queue.sort((a,b)=>a.at-b.at)
  return true
 }
 function retry(s){
  if(!s.before||s.phase==='plan')return false
  Object.assign(s,structuredClone(s.before))
  resetWave(s);s.phase='plan'
  return true
 }
 function next(s){
  if(s.phase!=='clear')return false
  s.log.push({...s.stats})
  s.wave++
  resetWave(s)
  s.phase='plan';s.history=[];s.before=null
  return true
 }
 function fx(s,p,kind,life,r=0,extra={}){
  s.fx.push({x:p.x,y:p.y,z:p.z||0,kind,age:0,life,r,...extra})
 }
 const sound=(s,key)=>{if(!s.sounds.includes(key))s.sounds.push(key)}
 function spawn(s,k,upper,lane=0){
  const spec=foe[k],id=++s.id
  // Cargo raiders get a second pass on the ground once the cable is empty.
  const factor=s.field?[1,1.14,1.28,1.43,1.58,1.73,1.86][s.wave]:s.map==='cargo'?[1,1.1,1.23,1.43,1.64][s.wave]:[1,1.11,1.29][s.wave]
  const armor=s.field?{drum:.78,wing:.79,crown:.82,king:s.map==='coil'?.48:.68}:s.map==='cargo'?{drum:.75,wing:.63,crown:.88}:{drum:.87,wing:.79}
  const hp=Math.round(spec.hp*factor*(armor[k]||1))
  const e={k,id,upper,x:upper?-11.6:(id%3-1)*.68,y:upper?Y:19,z:upper?Z:0,
   hp,max:hp,roll:0,entry:.26,heading:upper?-Math.PI/2:0,flash:0,slow:0,stun:0,air:!!spec.air,
   speed:spec.speed*(upper?1.32:1.1),heavy:!!spec.heavy,r:spec.r,hit:spec.hit}
  if(s.field){
   const high=s.field.lanes[lane].high
   if(k==='king')e.hit=8
   e.lane=lane;e.run=0;e.file=e.heavy||high?0:(id%3-1)*.69
   e.speed=spec.speed*(high?1.79:1.32)
   locate(s,e)
  }
  s.enemies.push(e)
  return e
 }
 const over=e=>Math.abs(e.x)<=gap&&Math.abs(e.y-Y)<=half
 const aboard=e=>e.upper&&!e.air&&over(e)
 const below=e=>e.z===0&&over(e)
 const covered=(s,e)=>Math.abs(e.x)<11.8&&e.x<10.5&&Math.abs(e.y-Y)<half&&(Math.abs(e.x)>gap||!s.open)
 function drop(e){
  e.upper=false;e.falling=true;e.vz=0;e.heading=0
 }
 function cut(s,id){
  if(s.field)return pull(s,id)
  if(s.phase!=='fight'||s.open)return false
  releaseCargo(s)
  s.open=true;s.bridgeAge=0;s.flash=.45
  for(const e of s.enemies)if(aboard(e))drop(e)
  sound(s,'collapse')
  return true
 }
 function hurt(s,e,damage,t){
  if(e.hp<=0)return
  if(t)t.damage+=Math.min(e.hp,damage)
  e.hp=Math.max(0,e.hp-damage);e.flash=.105
  if(e.hp)return
  s.stats.killed++
  if(t)t.kills++
  const well=on(s,'well')
  if(well&&e.z===0&&dist(e,well)<=4.65){
   const old=s.stats.scrap
   s.stats.scrap+=e.heavy?3:1
   well.charge=Math.min(8,s.stats.scrap)
   if(old<16&&Math.floor(s.stats.scrap/4)>Math.floor(old/4)){
    fx(s,well,'text',1,0,{text:'+1 零件'});sound(s,'charge')
   }
  }
  fx(s,e,'burst',.43,e.heavy?1.32:.73)
  sound(s,e.heavy?'break':'hit')
 }
 function damageWall(s,w,damage){
  w.hp=Math.max(0,w.hp-damage)
  if(!w.hp){fx(s,w,'burst',.46,1.35);sound(s,'break')}
 }
 function land(s,e,floor=0){
  e.z=floor;e.falling=false;e.stun=.55
  s.stats.falls++
  const r=(e.k==='crown'||e.k==='king'?3:2.36)+(e.carried?.73:0)
  if(e.carried){s.stats.chain++;fx(s,e,'pulse',.54,r*.7)}
  let crushed=0
  for(const q of s.enemies){
   if(q===e||!q.hp||q.z!==floor||(s.field&&(q.air||q.falling))||dist(e,q)>r)continue
   hurt(s,q,96);q.stun=1.25
   if(!q.hp)crushed++
  }
  for(const w of s.towers)if(w.hp&&w.z===floor&&w.k==='wall'&&dist(e,w)<r)damageWall(s,w,77)
  if(s.crate?.hp&&dist(e,s.crate)<r)damageWall(s,s.crate,77)
  hurt(s,e,42)
  s.stats.crushed+=crushed
  fx(s,e,'smash',.66,r)
  const hit=e.carried?'连坠':crushed?'砸杀':'重坠'
  fx(s,e,'text',1.38,0,{text:hit+(crushed?' × '+crushed:'')})
  s.flash=.24
  sound(s,'thump')
 }
 function leak(s,e,mine){
  e.hp=0
  if(mine){
   const damage=Math.min(s.mine,e.hit)
   s.mine-=damage
   if(!damage)return
   fx(s,{x:exit,y:Y,z:Z},'text',1.15,0,{text:s.mine?'矿站 −'+damage:'矿站失守',bad:true})
  }else{
   s.hp=Math.max(0,s.hp-e.hit);s.pain=.34;s.stats.leaks+=e.hit
   fx(s,core,'text',1.1,0,{text:'浮核 −'+e.hit,bad:true})
  }
  sound(s,'hurt')
 }
 // Extended maps keep a per-wave set of independent hinges. A gate transfers
 // enemies to an exact distance on the path below, including the middle deck.
 const point=Terrains.point
 function reserve(s,id){
  if(s.phase!=='plan'||!s.field||!Number.isInteger(id)||!s.gates[id])return false
  remember(s)
  if(s.preset.includes(id))s.preset=s.preset.filter(i=>i!==id)
  else{
   if(s.preset.length===s.field.cuts)s.preset.shift()
   s.preset.push(id)
  }
  return true
 }
 function resetGates(s){
  s.gates=s.field.gates.map(g=>({...g,open:false,age:0}))
  s.remaining=s.field.cuts
 }
 function coversSpan(m,x,y){
  const d=(x-m.x)*m.a+(y-m.y)*m.b
  if(d<-.22||d>m.size+.22||Math.abs((x-m.x)*m.b-(y-m.y)*m.a)>Terrains.half)return false
  return true
 }
 function stand(s,p){
  if(p.z===0)return p.y>=-2.6&&p.y<=34&&Math.abs(p.x)<=23
  if(s.gates.some(g=>g.z===p.z&&Math.abs(p.x-g.x)<=Terrains.gap&&Math.abs(p.y-g.y)<=Terrains.gap))return false
  return s.field.spans.some(m=>m.c===0&&m.z===p.z&&coversSpan(m,p.x,p.y))
 }
 function shielded(s,t,e){
  // Intersect the actual downward ray with each deck plane and ramp.
  const z0=t.z+1.42,dz=e.z+.55-z0,dx=e.x-t.x,dy=e.y-t.y
  for(const m of s.field.spans){
   const slope=m.c/(m.a*m.a+m.b*m.b)
   const f=(m.z-z0+slope*((t.x-m.x)*m.a+(t.y-m.y)*m.b))/(dz-slope*(dx*m.a+dy*m.b))
   if(!(f>0&&f<1))continue
   const x=t.x+dx*f,y=t.y+dy*f
   if(!coversSpan(m,x,y))continue
   if(!s.gates.some(g=>g.open&&g.from===m.lane&&Math.abs(g.at-m.start-(x-m.x)*m.a-(y-m.y)*m.b)<Terrains.gap))return true
  }
  return false
 }
 const overGate=(e,g)=>!e.air&&!e.falling&&e.lane===g.from&&Math.abs(e.run-g.at)<=Terrains.gap
 const underGate=(e,g)=>!e.air&&!e.falling&&e.lane===g.to&&Math.abs(e.run-g.landing)<=2.55
 function pickGate(s,auto=false){
  if(!s.remaining)return -1
  let best=-1,score=-Infinity
  for(const g of s.gates){
   if(g.open||(auto&&s.preset.length&&!s.preset.includes(g.id)))continue
   const load=s.enemies.filter(e=>overGate(e,g)&&(!auto||e.run>=g.at-.55))
   const under=s.enemies.filter(e=>underGate(e,g)).length
   if(auto&&(!load.length||(!s.preset.length&&s.policy===2&&under<3)))continue
   const weight=(load.length?100:0)+under*4+load.length*9
   if(weight>score){score=weight;best=g.id}
  }
  return best
 }
 function plunge(e,g){
  e.falling=true;e.vz=0;e.fallGate=g;e.bx=e.x;e.by=e.y
 }
 function pull(s,id){
  if(s.phase!=='fight'||!s.remaining)return false
  const g=s.gates[id??pickGate(s)]
  if(!g||g.open)return false
  g.open=true;s.remaining--;s.open=s.remaining===0;s.flash=.45
  for(const e of s.enemies)if(overGate(e,g))plunge(e,g)
  sound(s,'collapse')
  return true
 }
 function locate(s,e){
  const lane=s.field.lanes[e.lane]
  const p=point(lane,e.run)
  const offset=e.file*clamp((lane.length-e.run)/2)
  e.x=p.x+cos(p.heading)*offset;e.y=p.y-sin(p.heading)*offset
  e.z=p.z;e.heading=p.heading;e.upper=e.z>0
  e.left=lane.length-e.run
 }
 function fieldWalk(s,e){
  if(e.falling){
   const g=e.fallGate
   e.vz+=dt*19;e.z-=dt*e.vz
   const f=Math.sqrt(clamp((g.z-e.z)/(g.z-g.floor)))
   e.x=mix(e.bx,g.x,f);e.y=mix(e.by,g.y,f)
   if(e.z<=g.floor){
    e.lane=g.to;e.run=g.landing;e.file=0
    locate(s,e)
    if(g.chute)e.falling=false
    else land(s,e,g.floor)
    if(e.hp&&g.floor)e.carried=true
   }
   return
  }
  if(e.stun>0)return
  let step=e.speed*dt*(e.slow>0?.45:1)
  if(!e.air){
   for(const t of s.towers)if(t.wall&&t.hp&&t.lane===e.lane&&t.run>=e.run&&t.run-e.run<e.r+.38){
    damageWall(s,t,foe[e.k].bite*dt);e.roll+=dt*.83;return
   }
   for(const q of s.enemies){
    if(q.lane!==e.lane||q.air||q.falling||!q.hp||q.run<=e.run||Math.abs(q.file-e.file)>(e.r+q.r)*.91)continue
    step=Math.min(step,Math.max(0,q.run-e.run-q.r-e.r-.1))
   }
  }
  e.run+=step;e.roll+=step/Math.max(e.r,.35)
  locate(s,e)
  for(const g of s.gates)if(g.open&&overGate(e,g)){plunge(e,g);return}
  if(e.left>1)return
  if(s.map==='delta'&&e.lane<2){
   const h=s.mines[e.lane],d=Math.min(h,e.hit)
   // The shaft opens when the station is lost. Future arrivals slide
   // into the inner lane instead of leaving the field with ore.
   if(!h){
    plunge(e,{...point(s.field.lanes[e.lane+4],0),z:e.z,floor:0,to:e.lane+4,landing:0,chute:true})
    return
   }
   e.hp=0;s.mines[e.lane]-=d
   if(d){
    sound(s,'hurt')
    fx(s,e,'text',1.3,0,{text:h===d?'矿站失守':'矿站 −'+d,bad:true})
   }
  }else leak(s,e,false)
 }
 function fieldBonus(s){
  if(s.map==='delta')return s.mines.filter(Boolean).length*2
  if(s.map==='spire')return Math.min(4,Math.floor(s.stats.falls/2)+Math.floor(s.stats.crushed/4))
  return Math.min(4,Math.floor(s.stats.scrap/4))
 }
 function walk(s,e){
  e.entry=Math.max(0,e.entry-dt)
  e.flash-=dt;e.slow-=dt;e.stun-=dt
  if(s.field){fieldWalk(s,e);return}
  if(e.falling){
   e.vz+=dt*19;e.z-=dt*e.vz
   e.x*=1-dt*.62
   if(e.z<=0)land(s,e)
   return
  }
  if(e.stun>0)return
  if(e.riding){
   e.travel=clamp(e.travel+dt*(e.air?.43:.32))
   const f=clamp((e.travel-.12)/.88)
   Object.assign(e,cable(f))
   if(e.travel<.12)e.y=mix(Y,Y-half,e.travel/.12)
   if(!e.air&&s.crate?.hp)e.y+=(e.r+.36)*clamp((f-.78)/.22)
   e.roll+=dt*4
   if(e.travel===1){e.riding=false;e.z=0;e.heading=0}
   return
  }
  let step=e.speed*dt*(e.slow>0?.45:1)
  if(e.upper&&!e.air&&s.open&&over(e)){drop(e);return}
  const ramp=e.ramp,side=e.side
  const axis=e.upper||side?'x':'y',sign=e.upper?1:-1
  let block=null
  if(!e.air&&!ramp&&!e.upper&&!side&&s.crate?.hp&&e.y>=boxY&&e.y-boxY<e.r+.38)block=s.crate
  if(!e.air&&!ramp&&!block)for(const t of s.towers){
   if(t.k!=='wall'||!t.hp||t.z!==e.z||!!side!==(t.id==='turn'))continue
   const d=(t[axis]-e[axis])*sign
   if(d>=0&&d<e.r+.38){block=t;break}
  }
  if(block){
   damageWall(s,block,foe[e.k].bite*dt)
   e.roll+=dt*.83
   return
  }
  // A stalled front line makes a real queue. Parallel files can still
  // advance side by side, and the other floor never blocks this one.
  if(!e.air){
   for(const ahead of s.enemies){
    if(!ahead.hp||ahead.air||ahead.falling||ahead.riding||e.upper!==ahead.upper||ramp!==ahead.ramp||side!==ahead.side)continue
    const separation=(ahead[axis]-e[axis])*sign
    if(separation<=0||separation>2.45)continue
    const lateral=axis==='x'?Math.abs(ahead.y-e.y):Math.abs(ahead.x-e.x)
    if(lateral>=(e.r+ahead.r)*.9)continue
    step=Math.min(step,Math.max(0,separation-e.r-ahead.r-.1))
   }
  }
  e.roll+=step/Math.max(e.r,.35)
  if(e.upper){
   e.x+=step
   if(s.open&&!e.air&&over(e)){drop(e);return}
   if(s.scrapped&&e.air&&e.x>=0){
    e.upper=false;e.diving=true;e.heading=0;e.x=0
   }else if(s.map==='cargo'&&e.x>=hookX){
    if(s.cargo==='loaded'){
     s.cargo='stolen';sound(s,'alarm');e.hp=0
     fx(s,{x:exit,y:Y,z:Z},'text',1.45,0,{text:'货物被抢',bad:true})
    }else{
     e.x=hookX;e.upper=false;e.riding=true;e.travel=0;e.heading=Math.PI/2
    }
   }else if(s.map==='mine'&&e.x>=exit-.72)leak(s,e,true)
   else if(s.map==='valley'&&e.x>=8.9){
    e.x=8.9;e.upper=false;e.ramp=true;e.heading=0
   }
  }else if(ramp){
   e.y=Math.max(2.85,e.y-step);e.z=Z*clamp((e.y-2.85)/(Y-half-2.85))
   if(e.y<=2.85){e.ramp=false;e.side=true;e.heading=Math.PI/2}
  }else if(side){
   e.x-=step
   if(e.x<3)e.y=Math.max(0,e.x*.95)
   if(e.x<.85)leak(s,e,false)
  }else{
   e.y-=step
   if(e.diving)e.z=Z*clamp((e.y-4)/(Y-4))
   if(Math.abs(e.x)>.71||e.y<2)e.x*=1-dt*1.4
   if(e.y<1.03)leak(s,e,false)
  }
 }
 const reach=t=>t.k==='hero'?3.95:t.k==='pod'?5.6:t.k==='well'?4.65:t.k==='bell'?3.75:7.6
 function canHit(s,t,e){
  if(!e.hp||e.falling||dist(t,e)>reach(t))return false
  if(t.k==='bell')return Math.abs(t.z-e.z)<.3&&!e.air
  if(t.z<e.z-.35)return false
  if(t.z>e.z+.35){
   if(s.field)return t.k==='rail'&&!shielded(s,t,e)
   if(t.k!=='rail'||covered(s,e))return false
   // Intersect a downward shot with the solid part of the deck.
   const f=(t.z+1.42-Z)/(t.z+1.42-e.z-.5)
   if(f>0&&f<1&&covered(s,{x:mix(t.x,e.x,f),y:mix(t.y,e.y,f)}))return false
  }
  return true
 }
 function fireAt(s,t){
  t.kick=Math.max(0,(t.kick||0)-dt)
  t.cd-=dt
  if(t.cd>0)return
  const targets=s.enemies.filter(e=>canHit(s,t,e))
  if(!targets.length){t.cd=.066;return}
  const bell=t.k==='bell',bow=t.k==='rail',h=t.k==='hero'
  const rank=e=>(t.z&&e.z===t.z?28:0)+(e.heavy&&bow?6:0)+(e.air?8:0)-(s.field?Math.min(16,e.left*.62):e.upper?exit-e.x:e.side?e.x:e.y)
  targets.sort((a,b)=>rank(b)-rank(a))
  const e=targets[0],dx=e.x-t.x,dy=e.y-t.y
  t.aim=Math.atan2(dx,dy);t.kick=.123;t.barrel=((t.barrel||0)+1)%(t.k==='pod'?3:2)
  if(bell){
   t.cd=[1.71,1.41,1.23][t.l-1]
   for(const q of targets){
    hurt(s,q,[15,23,34][t.l-1],t);q.slow=1.38
    if(t.l===3)q.stun=.42
   }
   fx(s,t,'pulse',.55,reach(t));sound(s,'bell')
   return
  }
  t.cd=h?.68:bow?[.86,.667,.53][t.l-1]:[.352,.307,.239][t.l-1]
  const levelShot=bow&&Math.abs(t.z-e.z)<.3&&!e.air
  const d=Math.hypot(dx,dy)||.01,f=levelShot?reach(t)/d:1
  const start={x:t.x,y:t.y,z:t.z+(h?1:bow?1.96:.87)}
  if(t.k==='pod')Object.assign(start,petal(t,t.barrel%3,s.t))
  fx(s,start,'bolt',bow?.2:.145,0,{bx:t.x+dx*f,by:t.y+dy*f,bz:e.z+(e.air?1.75:.55),heavy:bow})
  if(h)t.wave=.34
  if(levelShot){
   for(const q of targets){
    if(q.air||Math.abs(q.z-t.z)>.3)continue
    const u=q.x-t.x,v=q.y-t.y
    if(u*dx+v*dy>=0&&Math.abs(u*dy-v*dx)/d<=q.r+.29)
     hurt(s,q,[20,26,36][t.l-1]*(q.heavy?1.32:1),t)
   }
  }else hurt(s,e,h?7:bow?[22,29,42][t.l-1]:[8,11,15][t.l-1],t)
  sound(s,bow?'launch':'tap')
 }
 function petal(t,i,time){
  const a=i*TAU/3+time*.61
  return {x:t.x+1.22*cos(a),y:t.y+1.22*sin(a),z:t.z+.41}
 }
 function tick(s){
  if(s.phase!=='fight')return
  s.t+=dt;s.pain-=dt;s.flash-=dt;s.hero.wave=Math.max(0,s.hero.wave-dt)
  s.fx=s.fx.filter(q=>(q.age+=dt)<q.life)
  while(s.queue[0]?.at<=s.t){const a=s.queue.shift();spawn(s,a.k,a.upper,a.lane)}
  if(s.open)s.bridgeAge+=dt
  if(s.field){
   for(const g of s.gates)if(g.open)g.age+=dt
   if(s.remaining&&(s.preset.length||s.policy))pull(s,pickGate(s,true))
  }else if(!s.open&&s.policy&&s.enemies.some(e=>aboard(e)&&e.x>=-.6)){
   if(s.policy===1||s.enemies.filter(below).length>=3)cut(s)
  }
  unload(s)
  for(const e of s.enemies)if(e.hp>0)walk(s,e)
  for(const t of s.towers)if(t.k!=='well'&&t.k!=='wall')fireAt(s,t)
  fireAt(s,s.hero)
  s.enemies=s.enemies.filter(e=>e.hp>0)
  if(s.hp===0){s.phase='lost';sound(s,'lost')}
  else if(!s.queue.length&&!s.enemies.length){
   s.stats.cargo=s.cargo
   s.stats.bonus=s.field?fieldBonus(s):s.map==='mine'?(s.mine>0?3:0):s.map==='cargo'?Number(s.cargo==='loaded'&&!s.open):Math.min(4,Math.floor(s.stats.scrap/4))
   s.phase=s.wave===waveCount(s)-1?'won':'clear'
   if(s.phase==='clear')s.money+=income(s)+s.stats.bonus
   sound(s,s.phase==='won'?'won':'win')
  }
 }
 const income=s=>s.field?6:4
 return {point,reserve,stand,overGate,underGate,pickGate,fieldBonus,income,Z,Y,gap,half,exit,maps,names,waves,scheduleFor,waveCount,waveName,dismantle,releaseCargo,cable,boxTime,boxY,create,pad,on,allowed,build,change,moveHero,undo,start,cut,tick,spawn,canHit,reach,petal,aboard,below,next,retry}
})()
