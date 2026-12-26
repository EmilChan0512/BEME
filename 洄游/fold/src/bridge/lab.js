'use strict'
// A range uses the normal simulation, with its own units and wave. Never mutate campaign tables.
const Lab=(()=>{
 const B=Bridge
 const bench=Terrains.layout({
  name:'三层靶道',cuts:0,theta:.12,heights:[8,4,0],
  tracks:[0,4,8].map(z=>[[-16,5+z,z],[16,5+z,z]]),
  plots:[0,4,8].flatMap(z=>[-9,0,9].map((x,i)=>['t'+z+i,x,2.65+z,z])),
  blocks:[0,4,8].map((z,i)=>['w'+z,i,0,5+z]),links:[],arrivals:[[]]
 })
 const maps={bench,...Object.fromEntries(['spire','delta','coil','tide','rift','vault'].map(k=>[k,Terrains.maps[k]]))}
 const main=['bud','dart','ram','drum','wing','crown','king']
 const fields={
  ...Magic.params,...Branches.params,
  height:['墙高 · 格',.5,6,.05],stackLimit:['堆叠上限 · 层',1,6,1],
  every:['混编间隔 · 只',2,20,1],transfer:['传力系数',0,1,.01],drag:['滑动阻力',.1,20,.1],shove:['震地掀飞',0,14,.1],
  inertia:['腾空惯性',0,1,.01],
  opening:['首发延迟 · 秒',0,30,.05],gravity:['重力',6,36,.5],mass:['质量倍率',.8,3,.05],lift:['击飞冲量',0,16,.1],push:['击退冲量',0,10,.1],
  impact:['落地伤害倍率',0,4,.05],radius:['冲击半径',.3,4,.05],
  stride:['步幅 · 格',.45,4,.05],tremor:['震地半径',0,6,.1],quake:['震地威力',0,60,1],
  ram:['撞墙倍率',0,8,.05],runup:['助跑距离',1,18,.1],recoil:['反冲倍率',0,3,.1],
  sway:['横摆 · 格',0,3,.05],bob:['升降 · 格',0,2,.05],flutter:['摆动频率',0,3,.05],
  arc:['炮弹拱高',.2,8,.1],gust:['爆风冲量',0,14,.1],burn:['灼烧 · 每秒',0,100,1],
  bleed:['裂伤 · 每格',0,100,1],duration:['异常时长 · 秒',0,8,.1],chain:['传导半径',0,5,.1],
  jolt:['麻痹 · 秒',0,2,.05],pulse:['声波速度',2,40,.5],lead:['对空预判 %',0,140,1],
  damage:['伤害',0,10000,1],rate:['攻速 · 次/秒',.05,30,.05],range:['射程 · 格',.1,60,.1],
  aimed:['俯射 / 对空',0,10000,1],heavy:['重甲倍率',0,20,.05],width:['判定半径',.02,12,.01],
  velocity:['弹速 · 格/秒',0,250,.1],blades:['锯片数',1,16,1],delay:['连发间隔 · 秒',0,2,.001],spread:['散射 · 弧度',0,2,.005],
  blast:['爆炸半径',.1,30,.1],blind:['盲区半径',0,60,.1],fuse:['前摇 · 秒',0,5,.01],
  slow:['减速 · 秒',0,30,.01],slowPct:['减速 %',0,100,1],stun:['眩晕 · 秒',0,20,.01],
  hp:['耐久',1,1000000,1],guard:['受击减免 %',0,100,1],crash:['坠落减免 %',0,100,1],
  scrap:['普通残片',0,100,1],heavyScrap:['重甲残片',0,100,1],per:['每件所需残片',1,100,1],cap:['回收上限',1,1000,1],
  cost:['零件',0,999,1],speed:['移速 · 格/秒',.05,30,.05],hit:['撞核伤害',0,9999,1],bite:['攻墙 · 每秒',0,10000,1],
  r:['碰撞半径',.05,3,.01],count:['数量',1,120,1],spacing:['出兵间隔 · 秒',.05,4,.05]
 }
 const limits=(k,id)=>id==='velocity'&&['saw','mortar'].includes(k)?['弹速 · 格/秒',.5,250,.1]:fields[id]
 function defaults(){
  const towers={}
  for(const k of ['rail','bell','saw','mortar','pod','wall','well']){
   towers[k]=Array.from({length:k==='well'?1:3},(_,i)=>{
    const t={k,l:i+1}
    if(k==='well')return {range:B.reach(t),scrap:1,heavyScrap:3,per:4,cap:4}
    const cost=types[k].cost[i]
    if(k==='wall')return {hp:B.prep(t,{}).max,guard:0,crash:0,cost}
    const v={damage:B.baseDamage(t),rate:1/B.interval(t),range:B.reach(t)}
    if(k==='rail')Object.assign(v,{aimed:[22,29,42][i],heavy:1.32,width:.29,velocity:0})
    if(k==='pod')v.velocity=0
    if(k==='saw')Object.assign(v,{velocity:v.range/.48,blades:i+3,width:.38,spread:.095,delay:.034})
    if(k==='mortar')Object.assign(v,{blast:1.82,blind:B.blind(t),velocity:1/.017,fuse:.47,stun:i===2?.24:0})
    if(k==='bell')Object.assign(v,{slow:1.38,slowPct:55,stun:i===2?.42:0})
    return {...v,cost}
   })
  }
  const foes={}
  for(const k of [...main,...Object.keys(foe).filter(k=>!main.includes(k)&&foe[k].hp)]){
   const {hp,speed,hit,bite,r,air,heavy}=foe[k]
   foes[k]={hp,speed,hit,bite,r,air:!!air,heavy:!!heavy}
  }
  return {towers,foes,map:'bench',tower:'rail',level:1,slot:'t01',enemy:'bud',count:12,spacing:.42,lane:0,support:false,preset:[]}
 }
 const wallHeights=[1.05,1.8,3]
 const motion={stomp:['stride','tremor','quake','shove'],charge:['ram','runup','recoil'],flight:['sway','bob','flutter']}
 const effects={bell:['pulse','lift'],rail:['lead','push'],mortar:['arc','gust','burn','duration'],saw:['bleed','duration'],pod:['chain','jolt']}
 const traits=Object.values(motion).flat(),moved=[...new Set([...traits,...Object.values(effects).flat()])]
 // Presets and older saves specify a single starting value. Copy it once,
 // after scene overrides, so each species and tower level can be edited alone.
 function distribute(c){
  const p=c.physics
  if(!p||!moved.every(id=>Object.hasOwn(p,id)))return
  const foes=Object.values(c.foes||{})
  if(!foes.length||foes.some(q=>!q||typeof q!=='object'||Object.hasOwn(q,'motion')))return
  for(const [k,ids] of Object.entries(effects)){
   const levels=c.towers?.[k]
   if(!Array.isArray(levels)||levels.some(v=>!v||typeof v!=='object'||ids.some(id=>Object.hasOwn(v,id))))return
  }
  const copy=ids=>Object.fromEntries(ids.map(id=>[id,p[id]]))
  for(const q of foes)q.motion=copy(traits)
  for(const [k,ids] of Object.entries(effects))for(const v of c.towers[k])Object.assign(v,copy(ids))
  for(const id of moved)delete p[id]
 }
 function upgrade(c){
  if(c?.map==='pile'){
   Branches.upgrade(c)
   distribute(c)
   if(!Object.hasOwn(c,'heroes'))c.heroes=Heroes.defaults()
   for(const [id,key] of [['mage','nova'],['frost','winter']]){
    const p=c.heroes?.builds?.[id]?.skills?.[key]
    if(!p||typeof p!=='object'||Array.isArray(p))continue
    if(key==='nova'&&!Object.hasOwn(p,'lead'))p.lead=Heroes.book.mage.skills.nova.values.lead
    if(!Object.hasOwn(p,'vsBoss'))p.vsBoss=false
   }
  }
  if(c?.map==='pile'&&!Object.hasOwn(c,'branches')&&!Object.hasOwn(c,'tuning')){
   c.branches=Object.fromEntries(Pile.kinds.map(k=>[k,'']))
   c.tuning=Branches.defaults()
   if(c.tiles&&c.levels&&c.muted&&!Object.hasOwn(c.tiles,'well')){
    c.tiles.well=Pile.pads.findIndex((_,i)=>!Object.values(c.tiles).includes(i))
    c.levels.well=1;c.muted.well=true
   }
  }
  if(c?.map==='pile'&&!Object.hasOwn(c,'rune')&&!Object.hasOwn(c,'magic')){
   c.rune='none';c.magic=Magic.defaults('none')
  }
  if(c?.map==='pile'&&c.physics&&Array.isArray(c.towers?.wall)&&
     !Object.hasOwn(c.physics,'stackLimit')&&c.towers.wall.every(v=>v&&!Object.hasOwn(v,'height'))){
   c.physics.stackLimit=4
   c.towers.wall.forEach((v,i)=>v.height=wallHeights[i])
  }
  return c
 }
 function pileDefaults(scene='pile'){
  const c=defaults()
  const [,enemy,count,spacing,active,hp,speed]=Pile.scenes[scene],tower=scene==='ladder'?'wall':active[0]||'wall'
  const levels={bell:1,saw:1,rail:1,mortar:1,pod:1,wall:3,well:1}
  c.rune=Object.hasOwn(Magic.names,scene)?scene:'none'
  c.magic=Magic.defaults(c.rune)
  if(scene==='charge'||scene==='pile')levels.wall=2
  if(scene==='ladder')levels.wall=1
  c.towers.wall.forEach((v,i)=>v.height=wallHeights[i])
  Object.assign(c,{map:'pile',scene,tower,slot:tower,enemy,count,spacing,level:levels[tower],levels,
   tiles:{...Pile.home},delays:{bell:scene==='pile'?7:0,rail:0,pod:0,mortar:0,saw:0},guest:'',every:6,
   muted:Object.fromEntries(Pile.kinds.map(k=>[k,k!=='wall'&&!active.includes(k)])),
   physics:{stackLimit:4,gravity:18,mass:1,lift:11.8,push:3.65,impact:1,radius:1.17,transfer:.72,drag:9,shove:6.5,inertia:.38,
    stride:1.45,tremor:3.25,quake:13,ram:scene==='charge'?5.6:1,runup:7,recoil:1,
    sway:.93,bob:.92,flutter:.55,arc:4,gust:5.3,burn:9,bleed:scene==='cut'?9:0,
    duration:2.1,chain:2.65,jolt:.21,pulse:15,lead:85}})
  Object.assign(c.foes[enemy],{hp,speed})
  if(scene==='ladder'){
   Pile.place(c,'saw',5)
   c.foes.bud.bite=1
   c.delays.saw=9
  }
  for(const v of c.towers.pod)v.velocity=10
  if(scene==='flight')for(const v of c.towers.rail)Object.assign(v,{velocity:19,range:14,rate:2})
  if(scene==='shock')for(const v of c.towers.pod)v.range=7.1
  for(const v of c.towers.mortar)Object.assign(v,{velocity:14,blind:2.5,fuse:.22,blast:2.7})
  if(scene==='relay')Object.assign(c.physics,{lift:15,ram:0})
  if(scene==='leap'||scene==='gate'){
   Object.assign(c.physics,{inertia:.96,lift:12.8,push:7.5,ram:0})
   for(const v of c.towers.rail)Object.assign(v,{range:10,rate:1.7})
  }
  if(scene==='frost'){
   c.delays.mortar=3.35
   for(const v of c.towers.mortar)Object.assign(v,{blast:1.55,velocity:18})
   c.physics.burn=0
  }
  if(scene==='bond'){
   c.guest='drum';c.every=5
   c.physics.shove=0
   Object.assign(c.foes.drum,{hp:250,speed:1.8})
   for(const v of c.towers.rail)Object.assign(v,{rate:1.4,range:10})
  }
  if(scene==='convoy'){
   c.guest='king';c.every=8
   Object.assign(c.foes.king,{speed:2.65,hp:690})
   Object.assign(c.physics,{shove:9.6,tremor:3.6,quake:9,stride:2.3})
  }
  if(scene==='domino'){
   Object.assign(c.physics,{transfer:.9,drag:3.5,gust:13,burn:0})
   for(const q of c.towers.mortar)Object.assign(q,{blast:1.65,velocity:20,fuse:.14})
  }
  Branches.configure(c)
  c.heroes=Heroes.defaults()
  if(scene==='heroes')Heroes.arena(c)
  distribute(c)
  return c
 }
 function valid(c){
  const pile=c?.map==='pile'
  if(!c||typeof c.map!=='string'||!pile&&!Object.hasOwn(maps,c.map))return false
  const ref=pile?pileDefaults():defaults(),map=pile?Pile.field:maps[c.map]
  const keys=(base,v)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===Object.keys(base).length&&Object.keys(base).every(id=>Object.hasOwn(v,id))
  const check=(k,base,values)=>keys(base,values)&&Object.keys(base).every(id=>{
   const n=values[id]
   if(id==='motion')return check(k,base[id],n)
   if(typeof base[id]==='boolean')return typeof n==='boolean'
   const [,min,max,step]=limits(k,id)
   return Number.isFinite(n)&&n>=min&&n<=max&&(step!==1||Number.isInteger(n))
  })
  if(pile&&(!Heroes.valid(c.heroes,c.scene)||!keys(ref.branches,c.branches)||!check('',ref.tuning,c.tuning)||c.levels?.well!==1||
   !Pile.kinds.every(k=>c.branches[k]===''||Branches.choices(k).includes(c.branches[k]))||
   typeof c.rune!=='string'||!Object.hasOwn(Magic.names,c.rune)||!check('',ref.magic,c.magic)||
   c.rune==='gate'&&c.magic.exitX>=c.magic.site-.25||
   typeof c.guest!=='string'||c.guest&&!Object.hasOwn(ref.foes,c.guest)||
   !check('',{every:0},{every:c.every})||!keys(ref.tiles,c.tiles)||!keys(ref.delays,c.delays)||
   !Object.values(c.tiles).every(i=>Number.isInteger(i)&&Pile.pads[i])||
   new Set(Object.values(c.tiles)).size!==Object.keys(ref.tiles).length||
   !Object.values(c.delays).every(n=>Number.isFinite(n)&&n>=0&&n<=fields.opening[2])))return false
  if(pile&&(typeof c.scene!=='string'||!Object.hasOwn(Pile.scenes,c.scene)||c.muted?.wall||!check('',ref.physics,c.physics)||!keys(ref.levels,c.levels)||!keys(ref.muted,c.muted)||!Pile.kinds.includes(c.tower)||c.level!==c.levels[c.tower]||
   !Pile.kinds.every(k=>[1,2,3].includes(c.levels[k])&&typeof c.muted[k]==='boolean')))return false
  return keys(ref,c)&&keys(ref.towers,c.towers)&&keys(ref.foes,c.foes)&&typeof c.tower==='string'&&typeof c.enemy==='string'&&
   Object.hasOwn(ref.towers,c.tower)&&Object.hasOwn(ref.foes,c.enemy)&&
   Object.keys(ref.towers).every(k=>Array.isArray(c.towers[k])&&ref.towers[k].length===c.towers[k].length&&ref.towers[k].every((v,i)=>check(k,v,c.towers[k][i])))&&
   Object.keys(ref.foes).every(k=>check(k,ref.foes[k],c.foes?.[k]))&&
   Number.isInteger(c.level)&&c.level>0&&c.level<=ref.towers[c.tower].length&&
   check('',{spacing:0,count:0},{count:c.count,spacing:c.spacing})&&Number.isInteger(c.lane)&&c.lane>=0&&c.lane<map.lanes.length&&
   (c.map!=='tide'||c.lane!==2)&&Array.isArray(c.preset)&&c.preset.length<=map.cuts&&
   c.preset.every((id,i)=>Number.isInteger(id)&&map.gates[id]&&c.preset.indexOf(id)===i)&&
   typeof c.support==='boolean'&&slots(c).some(q=>q.id===c.slot)
 }
 const slots=c=>c.map==='pile'?Pile.layout(c).filter(p=>p.id===c.tower):maps[c.map].slots.filter(p=>p.wall===(c.tower==='wall')&&p.id!=='well'&&p.id!=='nest')
 function create(config){
  const c=structuredClone(config),s=B.create(['pile','bench'].includes(c.map)?'mine':c.map)
  if(c.map==='bench')Object.assign(s,{map:'bench',field:bench,slots:bench.slots,mines:[],preset:[]})
  if(c.map==='pile')Object.assign(s,{map:'pile',pile:true,field:Pile.map(c),slots:Pile.layout(c),mines:[],preset:[]})
  const mode=c.tower
  const positions=slots(c)
  const p=positions.find(q=>q.id===c.slot)||positions.find(q=>q.id==='foot')||positions[0]
  s.lab=c;s.hp=10000000;s.towers=[];s.policy=0
  s.marches=[[[0,c.enemy,c.count,c.lane]]]
  const install=(q,k,l)=>s.towers.push(B.prep({...q,k,l,spec:c.towers[k][l-1]},s))
  if(s.pile)for(const q of s.slots)install({...q,silent:c.muted[q.id]},q.id,c.levels[q.id])
  else install(p,mode,c.level)
  if(!s.pile&&(c.support||mode==='well')){
   const near=c.map==='bench'?{...p,wall:false,id:'helper',x:p.x+3.7,y:p.wall?p.y-2.35:p.y}:
    s.slots.filter(q=>!q.wall&&q.id!==p.id&&q.z===p.z).sort((a,b)=>dist(a,p)-dist(b,p))[0]
   if(near)install(near,'rail',1)
  }
  s.gates=s.field.gates.map(g=>({...g,open:false,age:0}));s.remaining=s.field.cuts
  s.preset=[...c.preset]
  if(c.map==='tide')s.flow=1
  if(s.pile&&c.heroes.id)Heroes.init(s)
  return s
 }
 function results(s){
  const extra=(s.stats.impactDamage||0)+(s.stats.collisionDamage||0)+(s.stats.frostDamage||0)+(s.stats.sharedDamage||0)+(s.hero.role?s.hero.damage:0)
  const t=s.pile?B.on(s,s.lab.tower):s.towers[0],damage=s.towers.reduce((sum,q)=>sum+q.damage,extra)
  const cost=s.towers.reduce((n,q)=>q.silent?n:n+s.lab.towers[q.k].slice(0,q.l).reduce((v,spec)=>v+(spec.cost||0),0),0)
  return {...(s.pile?s.stats:{}),damage,cost,primary:t.damage,kills:s.stats.killed||0,leaks:s.stats.leaks||0,elapsed:s.t,dps:s.t?damage/s.t:0,
   shots:t.strikes||0,parts:s.stats.parts||0,remaining:t.hp,escaped:s.phase==='plan'?0:s.lab.count-s.queue.length-s.enemies.length-s.stats.killed}
 }
 function measure(c){
  const s=create(c)
  B.start(s)
  while(s.phase==='fight'&&s.t<180)B.tick(s)
  return results(s)
 }
 return {maps,main,fields,limits,motion,effects,defaults,pileDefaults,upgrade,valid,slots,create,results,measure}
})()
