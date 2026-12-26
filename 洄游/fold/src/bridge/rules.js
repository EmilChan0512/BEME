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
 const waveCount=s=>s.lab?1:schedules[s.map].length
 const waveName=s=>s.field?s.field.titles[s.wave]:(s.map==='cargo'?cargoNames:names)[s.wave]
 const scheduleFor=s=>s.marches?.[s.wave]||schedules[s.map][s.wave]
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
 const bonus=Growth.value
 function prep(t,s){
  const max=t.k==='wall'?(t.spec?.hp??[112,188,278][t.l-1])+bonus(s,'wallLife'):0
  return Object.assign(t,{max,hp:max,cd:0,erect:-1,aim:t.z?-Math.PI/2:0,kick:0,barrel:0,angle:0,charge:0,damage:0,kills:0})
 }
 function refit(s){
  for(const t of s.towers)if(t.k==='wall')prep(t,s)
 }
 function create(map='mine'){
  const field=Terrains.maps[map],slots=field?field.slots:pads(map),towers=[]
  for(const p of slots)if(p.id==='nest'||p.id==='well')towers.push(prep({...p,k:p.id==='nest'?'pod':'well',l:1,fixed:true}))
  const h={k:'hero',l:1,damage:0,kills:0,x:2.46,y:.76,z:0,aim:Math.PI,walk:0,move:0,wave:0,cd:0}
  const s={map,slots,phase:'plan',wave:0,hp:12,boostHP:0,boostPower:0,mine:6,money:7,towers,hero:h,origin:'arc',policy:0,
   scrapped:false,cargo:map==='cargo'?'loaded':null,boxAge:0,crate:null,
   history:[],log:[],enemies:[],queue:[],shots:[],sounds:[],fx:[],t:0,id:0,open:false,stats:{},pain:0,bridgeAge:0}
  if(field){
   s.field=field;s.money=field.budget;s.mines=[8,8];s.preset=[]
   resetGates(s)
  }
  return s
 }
 const pad=(s,id)=>s.slots.find(p=>p.id===id)
 const on=(s,id)=>s.towers.find(t=>t.id===id)
 const allowed=p=>p.wall?['wall']:['rail','bell','saw','mortar']
 const maxHP=s=>12+9999*(s.boostHP??0)
 const strength=s=>1+.25*(s.boostPower??0)
 const maxBoost=1000000
 function devBoost(s,action){
  if(s.phase!=='plan'&&s.phase!=='fight')return false
  if(action==='baseHP'&&s.boostHP<maxBoost){
   s.boostHP++;s.hp+=9999
   // Undo and retry restore builds, without rolling back test adjustments.
   for(const build of s.history)build.hp+=9999
   if(s.phase==='fight')s.before.hp+=9999
  }else if(action==='enemyPower'&&s.boostPower<maxBoost){
   const old=strength(s)
   s.boostPower++
   for(const e of s.enemies){
    const health=e.hp/e.max
    e.max=e.max/old*strength(s)
    e.hp=e.max*health
   }
  }else return false
  return true
 }
 const snapshot=s=>structuredClone({money:s.money,hp:s.hp,mine:s.mine,mines:s.mines,preset:s.preset,hero:s.hero,towers:s.towers,star:s.star,policy:s.policy,scrapped:s.scrapped,cargo:s.cargo,open:s.open,bridgeAge:s.bridgeAge,research:s.research})
 // Both modes store a build, never live projectiles or references to terrain.
 function checkpoint(s){
  const p=s.phase==='plan'?s:s.before
  const {x,y,z}=p.hero
  return {map:s.map,wave:s.wave,boostHP:s.boostHP,boostPower:s.boostPower,money:p.money,scrapped:p.scrapped,hp:p.hp,mine:p.mine,mines:p.mines,
   preset:p.preset,towers:p.towers.map(t=>[t.id,t.k,t.l]),fame:Fortune.fame(p),hero:{x,y,z},policy:p.policy,log:s.log}
 }
 const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
 function restore(data){
  if(!data||!Object.hasOwn(maps,data.map)||!valid(data.wave,waveCount(data)-1)||!valid(data.policy,2)||
   !valid(data.boostHP??0,maxBoost)||!valid(data.boostPower??0,maxBoost)||
   !valid(data.money,500)||!valid(data.hp,maxHP(data))||!data.hp||!valid(data.mine,6)||!Array.isArray(data.log)||data.log.length!==data.wave||
   data.log.some(w=>!valid(w?.killed,300))||!Array.isArray(data.towers)||!data.hero)return null
  const s=create(data.map)
  if(s.field){
   if(!Array.isArray(data.mines)||data.mines.length!==2||!data.mines.every(v=>valid(v,8))||
    !Array.isArray(data.preset)||data.preset.length>s.field.cuts)return null
   s.mines=data.mines.slice()
   for(const id of data.preset)if(!reserve(s,id))return null
  }
  if(data.scrapped&&!dismantle(s))return null
  s.money=1000
  for(const row of data.towers){
   if(!Array.isArray(row))return null
   const [id,k,l]=row,t=on(s,id)
   if(!valid(l,3)||!l||(t?(!t.fixed||k!==t.k):!build(s,id,k)))return null
   for(let i=1;i<l;i++)if(!change(s,id,'up'))return null
  }
  const {x,y}=data.hero,z=heightFromSave(s,data.hero.z)
  if(!Fortune.readFame(s,data.fame))return null
  if(!moveHero(s,{x,y,z}))return null
  Object.assign(s,{money:data.money,hp:data.hp,boostHP:data.boostHP??0,boostPower:data.boostPower??0,
   mine:data.mine,log:data.log,wave:data.wave,policy:data.policy,history:[],fx:[]})
  if(s.field)resetGates(s)
  return s
 }
 function remember(s){
  s.history.push(snapshot(s))
  if(s.history.length>30)s.history.shift()
 }
 function undo(s){
  if(s.phase!=='plan'||!s.history.length)return false
  Object.assign(s,s.history.pop())
  return true
 }
 const refund=(s,t)=>types[t.k].cost.slice(0,t.l).reduce((a,b)=>a+b,0)-(s.run?1:0)
 function build(s,id,k){
  const p=pad(s,id),t=on(s,id)
  if(s.phase!=='plan'||!p||t||!allowed(p).includes(k)||types[k].cost[0]>s.money)return false
  remember(s)
  s.money-=types[k].cost[0]
  s.towers.push(prep({...p,k,l:1},s))
  if(s.research)s.research[k]??=1
  if(s.star?.k===k&&!s.star.id)s.star.id=id
  return true
 }
 function change(s,id,action){
  const t=on(s,id)
  if(!t||s.phase!=='plan')return false
  const fees=types[t.k].cost
  if(action==='sell'&&!t.fixed){
   remember(s)
   s.money+=refund(s,t)
   s.towers.splice(s.towers.indexOf(t),1)
   if(Fortune.chosen(s,t))s.star.id=''
  }else if(action==='up'&&t.l<3&&t.k!=='well'&&s.money>=fees[t.l]){
   remember(s)
   s.money-=fees[t.l++]
   if(s.research)s.research[t.k]=Math.max(t.l,s.research[t.k]||0)
   if(t.l===3)t.path=1
   prep(t,s)
  }else return false
  return true
 }
 const heightFromSave=(s,z)=>s.map==='spire'&&(z===3||z===6)?z*4:z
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
  const dash=s.phase==='fight'&&has(s,'dash')&&s.t>=s.dashReady&&(p.z!==h.z||dist(p,h)>=2.5)
  if(s.phase==='fight'){
   h.cd=Math.max(h.cd,.65+bonus(s,'heroMove'))
   fx(s,h,'pulse',.4,1)
  }
  Object.assign(h,p,{wave:.34})
  if(dash){
   s.dashReady=s.t+6
   shock(s,h,3,45,'dash')
  }
  if(s.phase==='fight')fx(s,h,'pulse',.4,1)
  return true
 }
 function resetWave(s){
  Object.assign(s,{enemies:[],t:0,id:0,fx:[],sounds:[],queue:[],open:s.scrapped,bridgeAge:s.scrapped?1:0,
   cargo:s.map==='cargo'?(s.scrapped?'gone':'loaded'):null,boxAge:0,crate:null,pain:0,flash:0,stats:{killed:0,crushed:0,falls:0,scrap:0,bonus:0,leaks:0}})
  if(s.field){resetGates(s);s.stats.chain=0}
  s.dashReady=0
  s.shots=[]
  s.luck=null;Fortune.refresh(s)
  for(const t of s.towers){prep(t,s);t.volleys=0;t.rebuilt=false;t.burstLeft=0;t.strikes=0;t.orbit=0}
  Object.assign(s.hero,{cd:0,kills:0,damage:0,wave:0,barrel:0})
 }
 function start(s){
  if(s.phase!=='plan')return false
  s.before=snapshot(s)
  resetWave(s)
  if(s.pile)Pile.start(s)
  s.phase='fight'
  Fortune.start(s)
  for(const [at,k,count,lane] of scheduleFor(s)){
   for(let j=0;j<count;j++){
    const upper=s.field?s.field.lanes[lane].high:['drum','wing','crown'].includes(k)
    const interval=s.lab?.spacing??(upper?k==='wing'?1.08:2.84:k==='ram'?1.41:.42)
    const kind=s.pile&&s.lab.guest&&!((j+1)%s.lab.every)?s.lab.guest:k
    const detour=s.pile&&s.field===Pile.arena&&!s.lab.foes[kind].air&&j%3===1
    s.queue.push({at:at+j*interval,k:kind,upper,lane:detour?1:lane})
   }
  }
  s.queue.sort((a,b)=>a.at-b.at)
  return true
 }
 function retry(s){
  if(!s.before||s.phase==='plan')return false
  if(s.run){
   if(!s.run.rewinds||s.run.step!=='battle'||!['fight','lost'].includes(s.phase))return false
   s.run.rewinds--
  }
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
 const has=Fortune.has
 function proc(s,key,n=1){
  const counts=s.stats.procs??={}
  counts[key]=(counts[key]||0)+n
 }
 function shock(s,p,r,damage,key){
  proc(s,key)
  fx(s,p,'pulse',.58,r,{mod:true})
  for(const e of s.enemies){
   if(!e.hp||dist(e,p)>r)continue
   if(key!=='storm'&&(Math.abs(e.z-p.z)>.3||e.falling||key==='burst'&&e.air))continue
   hurt(s,e,damage,null,key)
   e.stun=Math.max(e.stun,1)
  }
 }
 function spawn(s,k,upper,lane=0){
  const spec=s.lab?.foes[k]||foe[k],id=++s.id
  // Cargo raiders get a second pass on the ground once the cable is empty.
  const factor=s.field?[1,1.14,1.28,1.43,1.58,1.73,1.86][s.wave]:s.map==='cargo'?[1,1.1,1.23,1.43,1.64][s.wave]:[1,1.11,1.29][s.wave]
  const armor=s.field?{drum:.78,wing:.79,crown:.82,king:s.map==='coil'?.48:.68}:s.map==='cargo'?{drum:.75,wing:.63,crown:.88}:{drum:.87,wing:.79}
  const hp=Math.round(spec.hp*factor*(armor[k]||1))
  const e={k,id,upper,x:upper?-11.6:(id%3-1)*.68,y:upper?Y:19,z:upper?Z:0,
   hp,max:hp,roll:0,entry:.26,heading:upper?-Math.PI/2:0,flash:0,slow:0,stun:0,air:!!spec.air,
   speed:spec.speed*(upper?1.32:1.1),heavy:!!spec.heavy,r:spec.r,hit:spec.hit}
  if(s.field){
   if(s.map==='tide'&&lane!==0)lane=s.flow
   const high=s.field.lanes[lane].high
   if(k==='king')e.hit=8
   e.lane=lane;e.run=0;e.file=e.heavy||high?0:(id%3-1)*.69
   if(s.pile&&s.field===Pile.arena)Pile.enter(e)
   e.speed=spec.speed*(high?1.79:s.map==='tide'?2.12:1.32)
   locate(s,e)
  }
  if(s.run){
   const weather=s.run.weather
   if(s.field)e.hp=e.max=Math.round(e.hp*(s.map==='vault'?1.78:s.map==='spire'?1.28:1.12))
   if(weather==='armor'&&e.heavy)e.hp=e.max=Math.round(e.max*1.15)
   if(weather==='wind'&&e.air||weather==='rush'&&!e.heavy&&!e.air)e.speed*=1.18
   if(has(s,'frost')&&e.heavy)e.speed*=.76
   if(k==='king'&&(s.map==='spire'||s.map==='vault'))e.hit=12
  }
  if(s.lab){e.hp=e.max=spec.hp;e.speed=spec.speed;e.hit=spec.hit}
  if(s.boostPower)e.hp=e.max=e.max*strength(s)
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
  if(has(s,'storm'))shock(s,{x:0,y:Y,z:Z},6,90,'storm')
  for(const e of s.enemies)if(aboard(e))drop(e)
  sound(s,'collapse')
  return true
 }
 function power(s,t){
  if(!s.run)return 1
  let n=1+(bonus(s,t.k+'Power')+bonus(s,'allPower'))/100
  if(t.k==='hero'&&s.origin==='arc')n*=2.5
  if(t.k==='pod'&&s.origin==='swarm')n*=1.5
  if(t.k==='rail'&&has(s,'bows'))n*=1.2
  if(t.k==='bell'&&has(s,'echo'))n*=2
  if(has(s,'flare'))n*=1.25
  if(Fortune.chosen(s,t))n*=1+s.star.stacks*.06
  return n
 }
 const inWell=(s,e,w)=>w&&(s.lab?Math.abs(e.z-w.z)<.3:e.z===0)&&dist(e,w)<=reach(w,s)
 function hurt(s,e,damage,t,source){
  if(e.hp<=0)return
  if(s.run){
   if(!t&&!source)damage*=(1+bonus(s,'dropPower')/100)*(has(s,'impact')?2:1)
   if(t){
    damage*=power(s,t)*(1+bonus(s,e.heavy?'allHeavy':e.air?'allAir':'allLight')/100)
    if(t.k==='pod'&&e.hp<e.max*.35)damage*=1+bonus(s,'podFinish')/100
    if(!e.air&&bonus(s,'wellVulnerable')&&inWell(s,e,on(s,'well')))damage*=1+bonus(s,'wellVulnerable')/100
   }
   if(t&&(e.slow>0||e.stun>0)&&has(s,'shatter')){damage*=1.45;proc(s,'shatter')}
   if(t&&e.markUntil>s.t){damage*=1.25;proc(s,'pollen')}
   if(t?.k==='pod'&&has(s,'pollen'))e.markUntil=s.t+3
   if(t&&e.heavy&&has(s,'pierce'))damage*=1.35
   if(t&&e.air&&has(s,'sky'))damage*=1.65
  }
  if(s.hero.role&&e.branded>s.t&&t&&t!==s.hero)damage*=1+e.vulnerable/100
  if(s.pile&&(e.iced||e.linked))Magic.hit(s,e,damage,source)
  if(t)t.damage+=Math.min(e.hp,damage)
  e.hp=Math.max(0,e.hp-damage);e.flash=.105
  if(e.hp)return
  s.stats.killed++
  if(t)t.kills++
  Fortune.kill(s,e,t)
  if(s.pile){Pile.unstack(s,e);Branches.root(s,e)}
  const well=s.lab?s.towers.find(t=>t.k==='well'):on(s,'well')
  if(!well?.silent&&inWell(s,e,well)){
   const old=s.stats.scrap
   s.stats.scrap+=e.heavy?(well.spec?.heavyScrap??3):(well.spec?.scrap??1)
   const per=well.spec?.per??4,cap=well.spec?.cap??4
   well.charge=Math.min(8,s.stats.scrap)
   const gain=s.pile&&s.lab.branches.well?0:Math.min(cap,Math.floor(s.stats.scrap/per))-Math.min(cap,Math.floor(old/per))
   if(s.lab)s.stats.parts=(s.stats.parts||0)+gain
   if(gain>0){
    fx(s,well,'text',1,0,{text:'+'+gain+' 零件'});sound(s,'charge')
   }
  }
  fx(s,e,'burst',.43,e.heavy?1.32:.73)
  sound(s,e.heavy?'break':'hit')
 }
 function damageWall(s,w,damage,crash=false){
  if(w.k==='wall'&&crash&&has(s,'cushion')){
   w.hp=Math.min(w.max,w.hp+40);proc(s,'cushion')
   fx(s,w,'pulse',.4,1.4,{mod:true});return
  }
  if(w.k==='wall'&&w.spec)damage*=1-(crash?w.spec.crash:w.spec.guard)/100
  if(w.k==='wall'&&has(s,'brace'))damage*=.55
  if(w.k==='wall')damage*=1+bonus(s,crash?'wallCrash':'wallGuard')/100
  w.hp=Math.max(0,w.hp-damage)
  if(w.hp)return
  fx(s,w,'burst',.46,1.35);sound(s,'break')
  if(w.k!=='wall')return
  if(has(s,'burst'))shock(s,w,3.5,60,'burst')
  if(has(s,'echoWall')&&!w.rebuilt){
   w.rebuilt=true;w.hp=Math.ceil(w.max*.6);proc(s,'echoWall')
   fx(s,w,'text',1,0,{text:'重组'})
  }
 }
 const impactRange=(s,e)=>(e.k==='crown'||e.k==='king'?3:2.36)+(e.carried?.73:0)+bonus(s,'dropRange')
 function land(s,e,floor=0){
  e.z=floor;e.falling=false;e.stun=.55+bonus(s,'dropStun')
  s.stats.falls++
  if(has(s,'snare')){
   for(const q of s.enemies)if(q.hp&&!q.air&&!q.falling&&q.z===floor&&dist(e,q)<=4)q.slow=Math.max(3,q.slow)
   proc(s,'snare');fx(s,e,'pulse',.7,4,{mod:true})
  }
  const r=impactRange(s,e)
  if(e.carried){s.stats.chain++;fx(s,e,'pulse',.54,r*.7)}
  let crushed=0
  for(const q of s.enemies){
   if(q===e||!q.hp||q.z!==floor||(s.field&&(q.air||q.falling))||dist(e,q)>r)continue
   hurt(s,q,96);q.stun=1.25+bonus(s,'dropStun')
   if(!q.hp)crushed++
  }
  for(const w of s.towers)if(w.hp&&w.z===floor&&w.k==='wall'&&dist(e,w)<r)damageWall(s,w,77,true)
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
  if(e.odd==='gold'){Fortune.tell(s,'金色逃兵溜走了','浮核未受伤。','part',2);return}
  if(mine){
   const damage=Math.min(s.mine,e.hit)
   s.mine-=damage
   if(!damage)return
   fx(s,{x:exit,y:Y,z:Z},'text',1.15,0,{text:s.mine?'矿站 −'+damage:'矿站失守',bad:true})
  }else{
   let damage=e.hit
   if(has(s,'guard')&&!s.stats.guarded&&e.k!=='king'){
    s.stats.guarded=Math.min(2,damage);damage-=s.stats.guarded
   }
   if(damage&&!s.stats.leaks&&has(s,'alarm')){
    for(const q of s.enemies)if(!q.falling)q.stun=Math.max(2,q.stun)
    proc(s,'alarm');fx(s,core,'pulse',.75,15,{mod:true});sound(s,'bell')
   }
   const save=s.hp>0&&damage>=s.hp&&e.k!=='king'&&has(s,'renew')&&!s.stats.revived&&!s.log.some(w=>w.revived)
   if(save){s.hp=4;s.stats.revived=true;proc(s,'renew')}
   else s.hp=Math.max(0,s.hp-damage)
   s.pain=.34;s.stats.leaks+=damage
   fx(s,s.goal||core,'text',1.1,0,{text:save?'余烬 · 耐久 4':damage?'浮核 −'+damage:'格挡',bad:!!damage&&!save})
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
  s.shifted=false;s.cooldown=0
  if(s.map==='tide')setFlow(s,1+s.wave%2)
 }
 function setFlow(s,lane){
  s.flow=lane
  for(const g of s.gates){
   g.to=lane;g.landing=s.field.landings[lane-1][g.id]
  }
 }
 function inLoop(s,e){
  return !e.falling&&e.lane===s.flow&&e.run>=s.field.loopStart&&e.run<s.field.loopEnd
 }
 function tideCount(s){
  return s.enemies.filter(e=>inLoop(s,e)&&2*e.run>s.field.loopStart+s.field.loopEnd).length
 }
 function shift(s){
  if(s.phase!=='fight'||s.cooldown>0)return false
  if(s.map==='rift'){
   s.shifted=!s.shifted;s.cooldown=4
   fx(s,point(s.field.lanes[s.shifted?4:1],0),'pulse',.65,3.6)
  }else if(s.map==='tide'&&!s.shifted){
   s.stats.turned=tideCount(s)
   const next=3-s.flow
   for(const e of s.enemies){
    if(e.lane!==s.flow)continue
    if(inLoop(s,e)){
     e.run=s.field.loopStart+s.field.loopEnd-e.run
     e.file=-e.file
    }
    e.lane=next;locate(s,e)
   }
   setFlow(s,next);s.shifted=true
   fx(s,core,'pulse',.87,15)
  }else return false
  sound(s,'bell')
  return true
 }
 function coversSpan(m,x,y){
  const scale=m.a*m.a+m.b*m.b
  const d=((x-m.x)*m.a+(y-m.y)*m.b)/scale
  if(d<-.22||d>m.size+.22||Math.abs((x-m.x)*m.b-(y-m.y)*m.a)>Terrains.half*Math.sqrt(scale))return false
  return true
 }
 function stand(s,p){
  if(p.z===0)return p.y>=(s.map==='tide'?-15:-2.6)&&p.y<=34&&Math.abs(p.x)<=23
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
  if(has(s,'storm'))shock(s,g,6,90,'storm')
  for(const e of s.enemies)if(overGate(e,g))plunge(e,g)
  sound(s,'collapse')
  return true
 }
 function locate(s,e){
  if(s.pile&&e.lane&&Pile.position(e))return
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
  let step=e.speed*dt*(e.slow>0?(e.slowFactor??.45):1)
  if(!e.air){
   for(const t of s.towers)if(t.wall&&t.hp&&(t.lane===e.lane||s.map==='tide'&&t.lane===1&&e.lane===2)&&t.run>=e.run&&t.run-e.run<e.r+.38){
    if(s.pile)Dynamics.ram(s,e,t,damageWall,fx)
    if(!t.hp||e.stun>0)return
    damageWall(s,t,(s.lab?.foes[e.k]||foe[e.k]).bite*dt*strength(s));e.roll+=dt*.83;return
   }
   if(s.pile&&s.field===Pile.arena)step=Pile.advance(s,e,step)
   else if(e.odd!=='gold')for(const q of s.enemies){
    if(q.lane!==e.lane||q.air||q.falling||q.flight||q.support||!q.hp||q.run<=e.run||Math.abs(q.file-e.file)>(e.r+q.r)*.91)continue
    step=Math.min(step,Math.max(0,q.run-e.run-q.r-e.r-.1))
    if(!step)break
   }
  }
  e.run+=step;e.roll+=step/Math.max(e.r,.35)
  locate(s,e)
  for(const g of s.gates)if(g.open&&overGate(e,g)){plunge(e,g);return}
  if(e.left>1)return
  if(s.map==='rift'&&e.lane===0){
   fx(s,e,'pulse',.53,1.9)
   e.lane=s.shifted?4:1;e.run=0;e.entry=.26
   locate(s,e)
   if(s.shifted&&e.heavy){
    s.stats.stars=(s.stats.stars||0)+1
    if(s.stats.stars<=4)fx(s,e,'text',1,0,{text:'星屑 +1'})
   }
   fx(s,e,'pulse',.56,1.86);sound(s,'charge')
   return
  }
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
  if(s.map==='vault')return Math.min(4,s.stats.falls)
  if(s.map==='tide')return Math.min(4,Math.floor((s.stats.turned||0)/3))
  if(s.map==='rift')return Math.min(4,s.stats.stars||0)
  if(s.map==='delta')return s.mines.filter(Boolean).length*2
  if(s.map==='spire')return Math.min(4,Math.floor(s.stats.falls/2)+Math.floor(s.stats.crushed/4))
  return Math.min(4,Math.floor(s.stats.scrap/4))
 }
 function walk(s,e){
  e.entry=Math.max(0,e.entry-dt)
  e.flash-=dt;e.slow-=dt;e.stun-=dt
  if(s.pile){
   const from=e.run
   Dynamics.before(s,e)
   if(e.trap==='pit'&&e.trapEnd>s.t&&!e.flight&&!e.support)s.stats.pitTime+=dt
   if((e.iced||e.pinned>s.t||e.trapEnd>s.t||e.held)&&!e.flight&&!e.support)return
   if(e.hp&&!Pile.move(s,e,fx,damageWall))fieldWalk(s,e)
   Dynamics.after(s,e,from,damageWall,fx)
   if(s.lab.rune==='gate')Magic.gate(s,e)
   return
  }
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
  let step=e.speed*dt*(e.slow>0?(e.slowFactor??.45):1)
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
   damageWall(s,block,(s.lab?.foes[e.k]||foe[e.k]).bite*dt*strength(s))
   e.roll+=dt*.83
   return
  }
  // A stalled front line makes a real queue. Parallel files can still
  // advance side by side, and the other floor never blocks this one.
  if(!e.air&&e.odd!=='gold'){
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
 const ranges={hero:3.95,pod:5.6,well:4.65,bell:3.75,rail:7.6,saw:5.8,mortar:12}
 const reach=(t,s)=>(t.spec?.range??ranges[t.k])+(s?bonus(s,t.k+'Range'):0)
 const intervals={hero:[.68],pod:[.352,.307,.239],bell:[1.71,1.41,1.23],rail:[.86,.667,.53],saw:[1.95,1.77,1.55],mortar:[2.48,2.21,1.98]}
 const damageTable={hero:[7],pod:[8,11,15],bell:[15,23,34],rail:[20,26,36],saw:[11,14,18],mortar:[36,51,72]}
 const baseDamage=t=>t.spec?.damage??damageTable[t.k][t.l-1]
 const blastRadius=(s,t)=>(t?.spec?.blast??1.82)+bonus(s,'mortarBlast')
 const bladeRadius=(s,t)=>(t?.spec?.width??.38)+bonus(s,'sawWidth')
 const interval=t=>t.spec?.rate?1/t.spec.rate:intervals[t.k][t.l-1]
 const floors=s=>s.field?.heights||[...new Set(s.slots.filter(p=>!p.wall).map(p=>p.z))].sort((a,b)=>b-a)
 const blind=t=>t.spec?.blind??types.mortar.minRange
 function canHit(s,t,e){
  if(!e.hp||e.falling||dist(t,e)>reach(t,s))return false
  if(s.pile&&(t.k==='rail'||t.k==='pod'))return true
  if(s.pile&&t.k==='mortar')return !e.air&&dist(t,e)>=blind(t)
  if(s.pile&&t.k==='bell')return s.lab.branches.bell==='hammer'?!!(e.air||e.flight):!e.air&&!e.flight
  if(s.pile&&t.k==='well')return false
  if(t.k==='saw')return Math.abs(e.z-t.z)<.3&&!e.air
  if(t.k==='mortar')return !e.air&&e.z<=t.z+.35&&dist(t,e)>=blind(t)
  if(t.k==='bell')return Math.abs(t.z-e.z)<.3&&(!e.air||!!has(s,'skyBell'))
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
 const forge={radius:3.6,boost:28}
 const forgeCovers=(s,t,center=s.hero)=>!!s.run&&s.origin==='forge'&&t.k==='rail'&&Math.abs(t.z-center.z)<.3&&dist(t,center)<=forge.radius
 function attackRate(s,t){
  let rate=1
  if(s.run){
   rate+=(bonus(s,t.k+'Rate')+bonus(s,'allRate'))/100
   if(Fortune.chosen(s,t)&&s.star.trait===0)rate*=1.3
   if(forgeCovers(s,t))rate*=1+forge.boost/100
   if(t.k==='hero'&&has(s,'focus'))rate*=2
   if(t.k==='pod'&&has(s,'bloom'))rate*=1.45
   if(has(s,'tempo'))rate*=1.24
  }
  return rate
 }
 function shatter(s,e){
  if(!s.pile||s.phase!=='fight'||!s.enemies.includes(e)||!e.iced)return false
  Magic.crack(s,e);Magic.flush(s,fx)
  s.enemies=s.enemies.filter(q=>q.hp>0)
  return true
 }
 function single(s,t){
  if(!s.pile||s.phase!=='fight'||!s.towers.includes(t)||t.wall||!s.enemies.some(e=>canHit(s,t,e)))return false
  t.cd=0;fireAt(s,t)
  Magic.flush(s,fx)
  s.enemies=s.enemies.filter(q=>q.hp>0)
  return true
 }
 function fireAt(s,t){
  t.kick=Math.max(0,(t.kick||0)-dt)
  if(t.k==='saw')t.angle+=dt*1.32
  t.cd-=dt*attackRate(s,t)
  if(t.cd>0)return
  const targets=s.enemies.filter(e=>canHit(s,t,e))
  if(!targets.length){t.cd=.066;return}
  const bell=t.k==='bell',bow=t.k==='rail',h=t.k==='hero'
  const rank=e=>(s.luck?.focus===e.id?200:0)+(t.z&&e.z===t.z?28:0)+(e.heavy&&bow?6:0)+(e.air?8:0)-(s.field?Math.min(16,e.left*.62):e.upper?exit-e.x:e.side?e.x:e.y)
  targets.sort((a,b)=>rank(b)-rank(a))
  if(s.pile&&bow)targets.sort((a,b)=>Number(!!b.flight)-Number(!!a.flight))
  if(s.pile&&s.trial.enabled)Branches.aim(s,t,targets)
  if(s.labFocus)targets.sort((a,b)=>Number(b.id===s.labFocus)-Number(a.id===s.labFocus))
  const e=targets[0],dx=e.x-t.x,dy=e.y-t.y
  t.aim=Math.atan2(dx,dy);t.kick=.123;t.barrel=((t.barrel||0)+1)%(t.k==='pod'?3:2)
  t.cd=interval(t)
  if(!h)t.strikes++
  if(Fortune.chosen(s,t)&&s.star.trait===1){
   if(!t.burstLeft&&seeded(s.run.seed^Math.imul(617,t.strikes)^s.wave)()<.2)t.burstLeft=3
   if(t.burstLeft&&--t.burstLeft)t.cd=.145
  }
  if(t.k==='saw'){
   if(s.pile&&s.lab.branches.saw)Dynamics.launchSaw(s,t,e)
   else throwBlades(s,t)
   return
  }
  if(t.k==='mortar'){lobStone(s,t,targets);return}
  if(s.pile&&bell){Dynamics.ring(s,t);return}
  if(bell){
   if(targets.length>=7&&s.run&&Voyage.blessed(s,t))(s.stats.feats??={}).bell=true
   const sky=has(s,'skyBell')
   const freeze=t.strikes%3===0&&Fortune.evolved(s,'bell')
   if(sky)proc(s,'skyBell')
   for(const q of targets){
    hurt(s,q,baseDamage(t),t);q.slow=Math.max(q.slow,(t.spec?.slow??1.38)+bonus(s,'bellSlow'))
    if(t.spec)q.slowFactor=1-t.spec.slowPct/100
    q.stun=Math.max(q.stun,t.spec?.stun??(sky?.6:t.l===3?.42:0))
    if(freeze){q.stun=Math.max(2,q.stun);q.frozen=s.t+2}
   }
   fx(s,t,'pulse',.55,reach(t,s),{ice:freeze});sound(s,'bell')
   return
  }
  const flat=bow&&Math.abs(t.z-e.z)<.3&&!e.air&&!e.flight
  const levelShot=flat&&!(s.pile&&s.lab.branches.rail)
  const d=Math.hypot(dx,dy)||.01,f=levelShot?reach(t,s)/d:1
  const start={x:t.x,y:t.y,z:t.z+(h?1:bow?1.96:.87)}
  if(t.k==='pod')Object.assign(start,petal(t,t.barrel%3,s.t))
  if(!t.spec?.velocity)fx(s,start,'bolt',bow?.2:.145,0,{bx:t.x+dx*f,by:t.y+dy*f,bz:e.z+(e.air?1.75:.55),heavy:bow})
  if(h)t.wave=.34
  if(bow)t.volleys++
  const barb=bow&&t.volleys%3===0&&has(s,'barb')
  if(barb)proc(s,'barb')
  function shoot(q,power,from){
   if(!q.hp)return
   if(s.pile){
    if(t.spec.velocity)Dynamics.projectile(s,t,q,power,start)
    else Dynamics.directedHit(s,t,q,power,fx)
    return
   }
   if(t.spec?.velocity)s.shots.push({kind:'direct',base:t,target:q,power,age:0,travel:dist(t,q)/t.spec.velocity})
   else hurt(s,q,power,t)
   if(barb)q.slow=Math.max(q.slow,1.8)
   if(from)fx(s,from,'bolt',.23,0,{bx:q.x,by:q.y,bz:q.z+(q.air?1.75:.55),mod:true})
  }
  if(levelShot){
   const hit=[]
   for(const q of targets){
    if(q.air||Math.abs(q.z-t.z)>.3)continue
    const u=q.x-t.x,v=q.y-t.y
    if(u*dx+v*dy>=0&&Math.abs(u*dy-v*dx)/d<=q.r+(t.spec?.width??.29)+bonus(s,'railWidth')){
     shoot(q,baseDamage(t)*(q.heavy?(t.spec?.heavy??1.32):1))
     hit.push(q)
    }
   }
   if(hit.length>=3&&s.run&&Voyage.blessed(s,t))(s.stats.feats??={}).rail=true
   if(Fortune.evolved(s,'rail')){
    for(const q of targets.filter(p=>!hit.includes(p)).slice(0,2))shoot(q,baseDamage(t),start)
   }
  }else{
   const power=flat?baseDamage(t)*(e.heavy?t.spec.heavy:1):bow?(t.spec?.aimed??[22,29,42][t.l-1]):baseDamage(t)
   shoot(e,power)
   if(t.k==='pod'&&t.strikes%4===0&&Fortune.evolved(s,'pod')){
    for(const q of s.enemies)if(q.hp&&q.markUntil>s.t){
     hurt(s,q,25,t);fx(s,q,'pulse',.36,1.4,{mod:true});q.markUntil=0
    }
   }
   if(bow&&targets[1]&&has(s,'shower')){
    shoot(targets[1],power*.65,start);proc(s,'shower')
   }
   if(h&&targets[1]&&has(s,'chain')){
    for(let i=1;i<Math.min(3,targets.length);i++){
     const q=targets[i-1]
     shoot(targets[i],power*.7,{x:q.x,y:q.y,z:q.z+.7})
    }
    proc(s,'chain')
   }
  }
  if(bow&&t.volleys%5===0&&has(s,'rain')){
   for(const q of targets)shoot(q,18,start)
   proc(s,'rain')
  }
  sound(s,bow?'launch':'tap')
 }
 // One pass in each direction, with separate hit sets per blade and pass.
 function throwBlades(s,t){
  const n=t.spec?.blades??t.l+2,twin=has(s,'twinBlade')
  if(twin)proc(s,'twinBlade')
  for(let i=0;i<n;i++){
   const a=t.angle+i*TAU/n
   for(let j=0;j<=(twin?1:0);j++){
    const angle=t.aim+(i-(n-1)/2)*(t.spec?.spread??.095)+(j?(i%2?-.18:.18):0)
    s.shots.push({kind:'blade',base:t,slot:i,x:t.x+1.45*cos(a),y:t.y+1.45*sin(a),z:t.z,
     tx:t.x+reach(t,s)*sin(angle),ty:t.y+reach(t,s)*cos(angle),angle,age:-(t.spec?.delay??.034)*i,hit:new Set(),
     power:baseDamage(t)*(j?.55:1),extra:!!j})
   }
  }
  sound(s,'saw')
 }
 function stepBlade(s,q){
  const t=q.base
  if(q.age<0)return true
  if(q.ox===undefined){q.ox=q.x;q.oy=q.y}
  if(s.pile)return q.mode?Dynamics.specialSaw(s,q):Dynamics.sweep(s,q)
  const leg=t.spec?reach(t,s)/t.spec.velocity:.48,back=q.age>=leg
  if(back&&!q.back){q.hit.clear();q.back=true}
  const f=clamp(back?(q.age-leg)/leg:q.age/leg)
  q.x=back?mix(q.tx,t.x,f):mix(q.ox,q.tx,f)
  q.y=back?mix(q.ty,t.y,f):mix(q.oy,q.ty,f)
  for(const e of s.enemies){
   if(e.air||e.falling||!e.hp||Math.abs(q.z-e.z)>.3||q.hit.has(e.id)||dist(q,e)>e.r+bladeRadius(s,t))continue
   q.hit.add(e.id)
   hurt(s,e,q.power,t)
   if(!back&&has(s,'coldBlade')){e.slow=Math.max(1.4,e.slow);proc(s,'coldBlade')}
  }
  return f<1||!back
 }
 function lobStone(s,t,targets){
  // Lock the marked target at launch, otherwise aim at the densest group.
  const radius=blastRadius(s,t)
  let best,score=0
  if(s.pile&&s.lab.branches.mortar==='sticky')targets=targets.slice(0,1)
  for(const p of targets){
   if(p.id===s.luck?.focus||p.id===s.labFocus){best=p;break}
   let n=0
   for(const e of targets)if(Math.abs(p.z-e.z)<.45&&dist(p,e)<=radius)n++
   if(n>score){score=n;best=p}
  }
  const travel=(t.spec?.fuse??.47)+dist(t,best)/(t.spec?.velocity??(1/.017))
  t.aim=Math.atan2(best.x-t.x,best.y-t.y);t.kick=.31
  s.shots.push({kind:'shell',base:t,x:t.x,y:t.y,ox:t.x,oy:t.y,z:t.z+2,tx:best.x,ty:best.y,tz:s.pile?0:best.z,age:0,travel,radius,fuse:s.pile?t.spec.fuse:0})
  if(s.pile&&s.lab.branches.mortar==='sticky')s.shots.at(-1).host=best
  if(Fortune.evolved(s,'mortar'))for(let i=0;i<3;i++){
   const a=t.strikes+i*TAU/3
   s.shots.push({kind:'shell',base:t,x:t.x,y:t.y,z:t.z+2,tx:best.x+cos(a)*1.48,ty:best.y+sin(a)*1.48,tz:best.z,
    age:0,travel:travel+.12+i*.1,radius:radius*.8,fragment:true})
  }
  sound(s,'launch')
 }
 function stepShell(s,q){
  if(q.host){
   if(!q.host.hp)return false
   q.tx=q.host.x;q.ty=q.host.y;q.tz=Dynamics.center(q.host)
  }
  const t=q.base,delay=q.fuse||0,f=clamp((q.age-delay)/Math.max(.0001,q.travel-delay))
  if(!q.echo){
   q.x=mix(q.ox??t.x,q.tx,f);q.y=mix(q.oy??t.y,q.ty,f)
   q.z=mix(t.z+2,q.tz,f)+4*f*(1-f)*(s.pile?t.spec.arc:3.75)
  }
  if(f<1)return true
  if(q.host){Branches.plant(s,q);return false}
  const pit=s.pile&&s.lab.branches.mortar==='pit'
  if(pit)Branches.zone(s,q,'pit',q.radius*.65)
  const quake=has(s,'quake'),stun=t.spec?.stun??(quake?.55:t.l===3?.24:0)
  if(quake)proc(s,'quake')
  for(const e of s.enemies){
   if(!e.hp||e.air||e.falling||!s.pile&&Math.abs(e.z-q.tz)>.45||dist(q,e)>q.radius)continue
   if(s.pile&&!pit)Dynamics.blast(s,q,e,fx)
   hurt(s,e,baseDamage(t)*(q.fragment?.45:q.echo?.7:1),t)
   if(stun)e.stun=Math.max(e.stun,stun)
  }
  fx(s,q,'smash',.48,q.radius,{mod:q.echo});sound(s,'thump')
  if(!q.fragment&&!q.echo&&has(s,'aftershock')){
   q.echo=true;q.travel=.65;q.age=0
   proc(s,'aftershock')
   return true
  }
  return false
 }
 function petal(t,i,time){
  const a=i*TAU/3+time*.61
  return {x:t.x+1.22*cos(a),y:t.y+1.22*sin(a),z:t.z+.41}
 }
 function orbit(t,i,time){
  const a=i*TAU/3+time*3
  return {x:t.x+cos(a)*2.95,y:t.y+sin(a)*2.95,z:t.z}
 }
 function evolvedFire(s,t){
  if(t.k==='wall'&&t.hp){
   t.cd-=dt
   if(t.cd>0)return
   const inRange=q=>q.hp&&!q.falling&&Math.abs(q.z-t.z)<.3&&dist(t,q)<=5
   const e=(s.luck?.focus&&s.enemies.find(q=>q.id===s.luck.focus&&inRange(q)))||s.enemies.find(inRange)
   if(!e)return
   t.cd=1/attackRate(s,t)
   fx(s,{...t,z:t.z+1.6},'bolt',.22,0,{bx:e.x,by:e.y,bz:e.z+(e.air?1.8:.6),mod:true})
   hurt(s,e,25,t);sound(s,'tap')
  }else if(t.k==='saw'){
   t.orbit-=dt
   if(t.orbit>0)return
   t.orbit=.1
   for(let i=0;i<3;i++){
    const blade=orbit(t,i,s.t)
    for(const q of s.enemies)if(q.hp&&!q.falling&&!q.air&&Math.abs(q.z-t.z)<.3&&dist(q,blade)<q.r+bladeRadius(s)+.22)
     hurt(s,q,baseDamage(t)*.7,t)
   }
  }
 }
 function tick(s){
  if(s.phase!=='fight')return
  s.t+=dt;s.pain-=dt;s.flash-=dt;s.hero.wave=Math.max(0,s.hero.wave-dt)
  s.fx=s.fx.filter(q=>(q.age+=dt)<q.life)
  Fortune.tick(s)
  while(s.queue[0]?.at<=s.t){const a=s.queue.shift();spawn(s,a.k,a.upper,a.lane)}
  if(s.open)s.bridgeAge+=dt
  if(s.field){
   s.cooldown=Math.max(0,s.cooldown-dt)
   for(const g of s.gates)if(g.open)g.age+=dt
   if(s.remaining&&(s.preset.length||s.policy))pull(s,pickGate(s,true))
  }else if(!s.open&&s.policy&&s.enemies.some(e=>aboard(e)&&e.x>=-.6)){
   if(s.policy===1||s.enemies.filter(below).length>=3)cut(s)
  }
  unload(s)
  if(s.pile&&s.lab.rune!=='none')Magic.tick(s)
  if(s.hero.role)Heroes.tick(s)
  for(const e of s.enemies)if(e.hp>0)walk(s,e)
  for(const t of s.towers){
   if(t.k!=='well'&&t.k!=='wall'&&!t.silent)fireAt(s,t)
   if((t.k==='wall'||t.k==='saw')&&Fortune.evolved(s,t.k))evolvedFire(s,t)
  }
  if(!s.lab)fireAt(s,s.hero)
  if(s.shots.length)s.shots=s.shots.filter(q=>{
   q.age+=dt
   if(q.kind==='wave')return Dynamics.wave(s,q)
   if(q.kind==='direct'){
    if(s.pile)return Dynamics.direct(s,q,fx)
    if(q.age<q.travel)return q.target.hp>0
    hurt(s,q.target,q.power,q.base);return false
   }
   return q.kind==='blade'?stepBlade(s,q):stepShell(s,q)
  })
  if(s.pile)Branches.finish(s,fx)
  if(s.pile&&s.lab.rune!=='none')Magic.flush(s,fx)
  if(s.hero.role)Heroes.report(s)
  s.enemies=s.enemies.filter(e=>e.hp>0)
  if(s.hp===0){s.phase='lost';sound(s,'lost')}
  else if(!s.queue.length&&!s.enemies.length){
   s.stats.cargo=s.cargo
   s.stats.bonus=s.field?fieldBonus(s):s.map==='mine'?(s.mine>0?3:0):s.map==='cargo'?Number(s.cargo==='loaded'&&!s.open):Math.min(4,Math.floor(s.stats.scrap/4))
   s.phase=s.wave===waveCount(s)-1?'won':'clear'
   if(s.phase==='clear'){
    let extra=0
    if(has(s,'reserve'))extra+=Math.min(2,Math.floor(s.before.money/5))
    if(has(s,'salvage'))extra+=Math.min(2,Math.floor(s.stats.falls/2))
    const safe=has(s,'flawless')&&!s.stats.leaks
    if(safe&&s.hp===maxHP(s))extra++
    const healing=Number(!!has(s,'mend'))+Number(!!safe&&s.hp<maxHP(s))
    if(healing&&s.hp<maxHP(s)){
     s.stats.heal=Math.min(healing,maxHP(s)-s.hp)
     s.hp+=s.stats.heal
    }
    if(extra)s.stats.modParts=extra
    s.money+=income(s)+s.stats.bonus+extra
   }
   sound(s,s.phase==='won'?'won':'win')
  }
 }
 const income=s=>(s.field?6:4)+(has(s,'income')?1:0)
 return {forge,forgeCovers,shatter,single,prep,blind,floors,heightFromSave,refund,orbit,hurt,locate,refit,power,attackRate,interval,baseDamage,impactRange,blastRadius,bladeRadius,devBoost,maxHP,strength,shift,tideCount,checkpoint,restore,point,reserve,stand,overGate,underGate,pickGate,fieldBonus,income,Z,Y,gap,half,exit,maps,names,waves,scheduleFor,waveCount,waveName,dismantle,releaseCargo,cable,boxTime,boxY,create,pad,on,allowed,build,change,moveHero,undo,start,cut,tick,spawn,canHit,reach,petal,aboard,below,next,retry}
})()
