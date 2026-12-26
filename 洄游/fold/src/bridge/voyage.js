'use strict'
// One seed determines the opening, shortcuts, conditions, salvage and encounters.
// Player choices affect the next map without consuming any combat randomness.
const Voyage=(()=>{
 const pilots={
  arc:'弥的攻击伤害提高 150%，拖到漏敌处补防。',
  forge:'岑身边 '+Bridge.forge.radius+' 格内的同层双弩攻速提高 '+Bridge.forge.boost+'%。',
  swarm:'初带领的花舱伤害提高 50%，适合守内圈。'
 }
 const original={
  bows:['劲弦','双弩伤害提高 20%。','rail'],
  pierce:['钨芯','角色与塔对重甲伤害提高 35%。','arrowUp'],
  guard:['缓冲层','每波首次撞核减伤 2 点，铁冕除外。','core'],
  echo:['叠音','震钟伤害翻倍。','bell'],
  brace:['交错榫','折墙受到的伤害降低 45%，包括重甲坠落。','wall'],
  impact:['地鸣','坠落时重甲自伤和砸击伤害翻倍，墙体不受加成。','down'],
  bloom:['伴生','花舱攻速提高 45%。','pod'],
  focus:['追击','角色攻速翻倍。','pilot'],
  sky:['猎空','角色与塔对浮翼伤害提高 65%。','arrowUp'],
  income:['拆解','每个非末波守住后多得 1 个零件。','part'],
  mend:['复苏','每个非末波守住后恢复 1 点浮核耐久。','core',true],
  frost:['冻土','所有重甲移动速度降低 24%，包括铁冕。','clock',true],
  flare:['过载','角色和所有塔伤害提高 25%。','forge',true],
  tempo:['共鸣','角色和所有塔攻速提高 24%。','swarm',true]
 }
 const specials={
  coldBlade:['寒刃','飞锯去程命中时使敌人减速 1.4 秒，为回程再切一次创造机会。','saw'],
  quake:['震地弹','抛石台每次爆炸使范围内的敌人眩晕 0.55 秒。','mortar'],
  twinBlade:['并轮','飞锯每枚锯片都带一枚偏转的副锯，往返各造成 55% 伤害。','saw',true],
  aftershock:['余震','抛石台命中地面 0.65 秒后，原地再次爆炸，造成 70% 伤害。','mortar',true]
 }
 const mods={...original,
  barb:['倒刺弦','双弩每射 3 次，第 3 次命中的敌人减速 1.8 秒。','rail'],
  shower:['分叉箭','双弩俯射或对空时，向射界内另一目标补射一支 65% 伤害的箭。','rail'],
  shatter:['脆裂','角色和塔攻击减速或眩晕的敌人，伤害提高 45%。','forge'],
  snare:['落霜','重甲坠地时，自己和同层 4 格内的地面敌人减速 3 秒。','down'],
  cushion:['回弹铰链','重甲砸到折墙时，改为给墙修复 40 点耐久。','wall'],
  burst:['碎墙雷','折墙破碎时，对同层 3.5 格内地面敌人造成 60 点伤害并眩晕 1 秒。','wall'],
  pollen:['追香','花舱命中后标记目标 3 秒。角色和塔对标记目标的后续伤害提高 25%。','pod'],
  dash:['踏阵','战中换层或一次移动至少 2.5 格，震击落点同层 3 格内敌人，造成 45 点伤害并眩晕 1 秒。冷却 6 秒。','pilot'],
  reserve:['存息','非末波开战时每留 5 个零件，守住后多得 1 个，最多 2 个。','part'],
  salvage:['落金','每累计 2 次坠落，非末波结算多得 1 个零件，每波最多 2 个。','down'],
  flawless:['无隙','非末波浮核未受伤，修复 1 点耐久。满血时改得 1 个零件。','core'],
  alarm:['警钟','每波浮核首次受伤，全场未在坠落的敌人眩晕 2 秒。','bell'],
  rain:['万箭','双弩每射 5 次，额外向射界内每个敌人发射一支 18 点伤害的箭。','rail',true],
  chain:['折光','角色的攻击在射程内再弹射两次，每次造成原伤害的 70%。','pilot',true],
  echoWall:['不倒城','每面折墙每波首次破碎后立即重组，恢复 60% 耐久。','wall',true],
  skyBell:['天音','震钟也能命中同层浮翼。每次震荡使所有命中目标眩晕至少 0.6 秒。','bell',true],
  storm:['断桥雷暴','每次收桥时，雷击桥心周围 6 格内各层来敌，造成 90 点伤害并眩晕 1 秒。','down',true],
  renew:['余烬','每张图首次受到致命撞击时，保住浮核并恢复到 4 点耐久。铁冕除外。','core',true],
  ...specials
 }
 const groups={
  双弩:['bows','barb','shower','rain'],击破:['pierce','sky','shatter','flare'],
  控制:['echo','frost','skyBell','alarm'],桥梁:['impact','snare','salvage','storm'],
  折墙:['brace','cushion','burst','echoWall'],协攻:['bloom','pollen','tempo'],
  驻守:['focus','dash','chain'],补给:['income','reserve','flawless','guard','mend','renew'],
  飞锯:['coldBlade','twinBlade'],抛石台:['quake','aftershock']
 }
 const pairs=[
  ['barb','shatter'],['snare','shatter'],['dash','shatter'],['echo','skyBell'],['skyBell','shatter'],
  ['burst','echoWall'],['burst','shatter'],['bows','rain'],['bows','shower'],['bloom','pollen'],
  ['focus','chain'],['sky','shower'],['sky','skyBell'],['impact','salvage'],['cushion','impact'],
  ['guard','flawless'],['income','reserve'],['mend','flawless'],['tempo','rain'],['tempo','chain'],
  ['coldBlade','twinBlade'],['quake','aftershock']
 ]
 const partner=(id,owned)=>owned.find(other=>pairs.some(([a,b])=>a===id&&b===other||b===id&&a===other))
 const category=id=>Object.keys(groups).find(name=>groups[name].includes(id))
 const weather={
  calm:'无额外威胁',armor:'重甲耐久 +15%',wind:'浮翼移速 +18%',rush:'轻型地面敌人移速 +18%'
 }
 const events=[
  ['坠落的货舱','吊索已断。拆浮核的护板做撬杆，能把整箱零件带走。','撬开货舱','浮核 −2，零件 +6',-2,6,0],
  ['守桥人的怀表','守桥人愿意用还能倒转一次的表，换一套新齿轮。','换取怀表','零件 −4，回溯 +1',0,-4,1],
  ['地下温泉','热泉可以修复浮核，但要把备用的回溯装置接进水泵。','接通水泵','回溯 −1，浮核 +8',8,0,-1]
 ]
 const small=['mine','valley'],large=['delta','coil','tide','rift']
 const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
 const roll=(seed,map,salt)=>seeded(seed^Math.imul(Object.keys(Bridge.maps).indexOf(map)+1,71245671)^salt)
 const opening=seed=>sample(seeded(seed),small)
 const hazard=(seed,map)=>map===opening(seed)?'calm':sample(roll(seed,map,314),['armor','wind','rush'])
 function choices(seed,path){
  const last=path.at(-1)
  if(!path.length)return [opening(seed)]
  if(last==='spire')return Fortune.portal(seed)?['vault']:[]
  if(last==='vault')return []
  if(path.length===1)return [...small.filter(id=>id!==last),'cargo',sample(seeded(seed^359),large.slice(0,2)),sample(seeded(seed^191),large.slice(2))]
  if(large.includes(last)){
   const other={delta:'coil',coil:'delta',tide:'rift',rift:'tide'}[last]
   return path.includes(other)?['spire']:['spire',other]
  }
  return large.slice()
 }
 const routes=s=>s.run.step==='route'?choices(s.run.seed,s.run.trail.map(a=>a.map)):[]
 // Do not mutate standalone schedules. All previews, combat and reloads
 // share the same ordered arrivals, including the final escort.
 function expeditionWaves(s){
  if(s.run.weather==='calm')return
  const last=s.map==='spire',coil=s.map==='coil'
  s.marches=Array.from({length:Bridge.waveCount(s)},(_,wave)=>{
   const rng=roll(s.run.seed,s.map,825+wave)
   const base=Bridge.scheduleFor({map:s.map,wave})
   const arrivals=base.filter(a=>!last||a[1]!=='king')
   const heavy=wave<2?'drum':'crown'
   if(!s.field){
    arrivals.push([30,heavy,1],[32,'bud',10],[36,'ram',1+Number(wave>1)],[39,'dart',6])
   }else if(s.map==='tide'){
    const lane=1+wave%2
    arrivals.push([27,heavy,1,0],[30,'dart',10,lane],[35,'ram',2+Math.floor(wave/2),lane],[38,'wing',4,0])
   }else if(s.map==='rift'){
    arrivals.push([29,heavy,1,0],[31,'bud',14,2],[35,'ram',2+Math.floor(wave/2),3],[39,'dart',11,2])
   }else{
    const side=rng()<.5?0:1,front=coil?1:2
    arrivals.push([28,heavy,1,coil?0:side],[31,'bud',14,front+side],[32,'dart',9,front+1-side],
     [37,'ram',1+Math.floor(wave/2),front+side],[40,'bud',14,front+1-side])
    if(last){
     if(wave===6)arrivals.push([36,'king',1,0])
     arrivals.push([37,'wing',4+wave,1-side],[43,'drum',2,side],[46,'ram',2+Math.floor(wave/2),front+1-side],
      [48,'dart',11,front+side],[51,'bud',12,front+1-side])
    }
   }
   return arrivals.sort((a,b)=>a[0]-b[0])
  })
 }
 const blessings={bell:'echo',rail:'bows'}
 const blessed=(s,t)=>!!(s.run&&t?.l===3&&Object.hasOwn(blessings,t.k)&&Fortune.has(s,blessings[t.k]))
 // Award only completed waves. A mod chosen at camp cannot bless the wave that paid for it.
 function witness(s){
  const step=s.run?.step,found={}
  if(!(s.phase==='clear'&&step==='battle'||s.phase==='won'&&['gift','won'].includes(step)))return found
  for(const t of s.towers)if(blessed(s,t)){
   const entry=found[t.k]={clue:true}
   if(s.stats.feats?.[t.k])entry.story=true
   if(step==='won'&&s.map==='spire')entry.portrait=true
  }
  return found
 }
 function study(s,levels={}){
  if(!levels||typeof levels!=='object'||Array.isArray(levels)||Object.entries(levels).some(([k,n])=>
    !(k==='well'||Object.hasOwn(Fortune.evolutions,k))||!int(n,k==='well'?1:3)||!n))return false
  s.research={...levels}
  // Migrate older saves from the surviving buildings, including fixed equipment.
  for(const t of s.towers)s.research[t.k]=Math.max(s.research[t.k]||0,t.l)
  return true
 }
 function start(seed,origin,legacy=''){
  if(!int(seed,4294967295)||!Object.hasOwn(pilots,origin)||legacy&&(!Object.hasOwn(mods,legacy)||mods[legacy][3]))return null
  const s=Bridge.create(opening(seed))
  study(s)
  s.money+=legacy?0:3
  s.origin=origin
  s.run={seed,origin,legacy,weather:'calm',perks:legacy?[legacy]:[],skills:{},redraw:-1,rewinds:3,trail:[],step:'battle'}
  return s
 }
 function offers(s){
  const r=s.run,rare=large.includes(s.map),record=r.trail.at(-1)
  const finds=Fortune.finds(r.trail)
  const available=id=>!!mods[id][3]===rare&&!r.perks.includes(id)&&!finds.includes(id)&&
   (!specials[id]||record?.weapons?.includes(mods[id][2]))
  // Old trails must still reconstruct their exact three choices.
  const classic=shuffle(roll(r.seed,s.map,7181),Object.keys(original).filter(available))
  const picked=classic.slice(0,record?.deck===2?1:3)
  const pool=shuffle(roll(r.seed,s.map,1823),Object.keys(mods).filter(id=>available(id)&&!picked.includes(id)))
  while(picked.length<6&&pool.length){
   const page=picked.slice(picked.length<3?0:3)
   const distinct=id=>!page.some(k=>category(k)===category(id))
   const next=pool.find(id=>specials[id])||pool.find(id=>partner(id,r.perks)&&distinct(id))||
    pool.find(id=>!Object.hasOwn(original,id)&&distinct(id))||pool.find(distinct)||pool[0]
   picked.push(next);pool.splice(pool.indexOf(next),1)
  }
  return record?.second?picked.slice(3):picked.slice(0,3)
 }
 function flip(s){
  const r=s.run
  if(r?.step!=='gift'||!r.trail.length)return false
  const a=r.trail.at(-1)
  a.second=!a.second
  return true
 }
 function finish(s){
  const r=s.run
  if(r.step!=='battle'||s.phase!=='won'&&!(s.phase==='lost'&&!r.rewinds))return false
  const failed=s.phase==='lost',all=[...s.log,s.stats]
  const count=key=>all.reduce((sum,w)=>sum+(w[key]||0),0)
  const final=['spire','vault'].includes(s.map)
  const payout=failed||final?0:s.stats.bonus
  s.money+=payout
  const weapons=['saw','mortar'].filter(k=>s.towers.some(t=>t.k===k))
  const finds=all.flatMap((w,i)=>w.luck?[{...w.luck,wave:i}]:[])
  r.trail.push({map:s.map,deck:2,weapons,finds,waves:failed?s.wave:s.wave+1,hp:s.hp,kills:count('killed'),crushed:count('crushed'),
   falls:count('falls'),payout,money:s.money,failed})
  r.step=failed?'lost':final?'won':'gift'
  return true
 }
 function pick(s,id){
  const r=s.run
  if(r.step!=='gift'||!offers(s).includes(id))return false
  r.perks.push(id);r.trail.at(-1).pick=id;r.step='camp'
  return true
 }
 const encounter=s=>sample(roll(s.run.seed,s.map,901),events)
 function deals(s){
  const [, ,title,desc,hp,money,rewinds]=encounter(s)
  return {
   repair:['焊接浮核','零件 −3，浮核 +4',4,-3,0],
   risk:[title,desc,hp,money,rewinds],
   supply:['取走补给','零件 +2',0,2,0]
  }
 }
 function canTrade(s,id){
  const offer=deals(s)[id]
  if(!Array.isArray(offer))return false
  const [,,hp,money,rewinds]=offer
  return s.hp+hp>0&&s.money+money>=0&&s.run.rewinds+rewinds>=0&&!(hp>0&&s.hp===Bridge.maxHP(s))
 }
 function trade(s,id){
  const r=s.run
  if(r.step!=='camp'||!canTrade(s,id))return false
  const [,,hp,money,rewinds]=deals(s)[id]
  s.hp=Math.min(Bridge.maxHP(s),s.hp+hp);s.money+=money;r.rewinds+=rewinds
  r.trail.at(-1).deal=id;r.step='route'
  return true
 }
 const canEnter=s=>s.run?.step==='won'&&s.map==='spire'&&Fortune.portal(s.run.seed)&&
  !!s.run.trail.at(-1)?.finds?.some(a=>a.portal)
 function travel(s,map){
  if(map==='vault'?!canEnter(s):!routes(s).includes(map))return null
  const next=Bridge.create(map)
  study(next,s.research)
  next.boostHP=s.boostHP;next.boostPower=s.boostPower
  next.hp=Math.min(Bridge.maxHP(next),s.hp+Growth.value(s,'campHeal'))
  next.money+=s.money+Growth.value(s,'campParts');next.origin=s.origin
  next.run={...s.run,skills:{...s.run.skills},redraw:-1,step:'battle',weather:hazard(s.run.seed,map)}
  if(s.star)next.star={...s.star,id:''}
  Fortune.refresh(next)
  expeditionWaves(next)
  return next
 }
 function pack(s){
  const data={v:1,run:s.run,plan:Bridge.checkpoint(s),research:{...s.research}}
  if(s.phase!=='fight'&&s.phase!=='plan'){
   const {phase,hp,money,mine,mines,stats}=s
   const {x,y,z}=s.hero
   data.end={phase,hp,money,mine,mines,stats,fame:Fortune.fame(s),hero:{x,y,z}}
  }
  return data
 }
 // Rebuild terrain from its id and verify the saved trail against the same seed.
 function restore(data){
  try{
   if(data?.v!==1)return null
   const {run:r,plan,end}=data,s=Bridge.restore(plan)
   const validStats=a=>['killed','crushed','leaks','falls','bonus'].every(k=>int(a?.[k],500))&&
    Fortune.valid(a.luck)&&['heal','guarded'].every(k=>a[k]===undefined||int(a[k],2))&&
    (a.feats===undefined||a.feats&&typeof a.feats==='object'&&!Array.isArray(a.feats)&&
     Object.entries(a.feats).every(([k,v])=>Object.hasOwn(blessings,k)&&v===true))&&
    (a.modParts===undefined||int(a.modParts,5))&&(a.revived===undefined||typeof a.revived==='boolean')&&
    (a.procs===undefined||Object.entries(a.procs).every(([id,n])=>Object.hasOwn(mods,id)&&int(n,100000)))
   if(!plan.log.every(validStats))return null
   if(!s||!start(r.seed,r.origin,r.legacy)||!int(r.rewinds,7)||!Array.isArray(r.trail)||r.trail.length>6||
    !['battle','gift','camp','route','won','lost'].includes(r.step)||r.weather!==hazard(r.seed,s.map))return null
   const path=[],perks=r.legacy?[r.legacy]:[]
   for(const a of r.trail){
    if(a.finds!==undefined&&(!Array.isArray(a.finds)||a.finds.length>7||a.finds.some(x=>!Fortune.valid(x)||!int(x.wave,6))))return null
    if(a.weapons!==undefined&&(!Array.isArray(a.weapons)||a.weapons.length>2||a.weapons.some(k=>!['saw','mortar'].includes(k))))return null
    if(a.deck!==undefined&&a.deck!==2||a.second!==undefined&&typeof a.second!=='boolean')return null
    if(!choices(r.seed,path).includes(a.map)||!int(a.waves,Bridge.waveCount(a))||!int(a.hp,Bridge.maxHP(s))||
     ![a.money,a.kills,a.crushed,a.falls,a.payout].every(n=>int(n,5000)))return null
    path.push(a.map)
    const here=path.length===r.trail.length&&r.step!=='battle'
    if(!!a.failed!==(here&&r.step==='lost')||(!a.failed&&a.waves!==Bridge.waveCount(a)))return null
    if(a.map==='spire'&&!here){
     if(!a.finds?.some(x=>x.portal)||a.pick||a.deal)return null
     continue
    }
    if(!here||['camp','route'].includes(r.step)){
     if(!offers({run:{seed:r.seed,perks,trail:r.trail.slice(0,path.length)},map:a.map}).includes(a.pick))return null
     perks.push(a.pick)
    }else if(a.pick)return null
    if(!here||r.step==='route'){
     if(!['repair','risk','supply'].includes(a.deal))return null
    }else if(a.deal)return null
   }
   if(!Array.isArray(r.perks)||perks.length!==r.perks.length||perks.some((k,i)=>k!==r.perks[i]))return null
   if(r.step==='battle'?!choices(r.seed,path).includes(s.map):path.at(-1)!==s.map)return null
   s.run=r;s.origin=r.origin
   if(!Growth.valid(s)||!study(s,data.research))return null
   const found=Fortune.finds(r.trail.filter(a=>a.map!==s.map)).concat([...plan.log,end?.stats].map(w=>w?.luck?.relic).filter(Boolean))
   if(found.length>3||new Set(found).size!==found.length||found.some(k=>perks.includes(k)))return null
   Fortune.refresh(s)
   Bridge.refit(s)
   expeditionWaves(s)
   if(!end)return r.step==='battle'?s:null
   if(!['lost','won','clear'].includes(end.phase)||!int(end.money,500)||!int(end.hp,Bridge.maxHP(s))||!int(end.mine,6)||
    (end.hp===0)!==(end.phase==='lost')||!validStats(end.stats)||
    s.field&&(!Array.isArray(end.mines)||end.mines.length!==2||end.mines.some(v=>!int(v,8))))return null
   if(end.phase==='won'){
    if(s.wave+1!==Bridge.waveCount(s)||['battle','lost'].includes(r.step)||['spire','vault'].includes(s.map)!==(r.step==='won'))return null
   }else if(end.phase==='lost'?(r.step!==(r.rewinds?'battle':'lost')):r.step!=='battle'||s.wave+1===Bridge.waveCount(s))return null
   Bridge.start(s)
   if(end.hero){
    const {x,y,z}=end.hero
    if(!Bridge.moveHero(s,{x,y,z:Bridge.heightFromSave(s,z)}))return null
    s.fx=[]
   }
   Object.assign(s,{phase:end.phase,hp:end.hp,money:end.money,mine:end.mine,mines:end.mines,stats:end.stats,queue:[]})
   if(!Fortune.readFame(s,end.fame))return null
   s.luck=null;Fortune.refresh(s)
   return s
  }catch{return null}
 }
 return {blessings,blessed,witness,pilots,mods,groups,category,partner,weather,hazard,opening,start,finish,offers,flip,pick,encounter,deals,canTrade,trade,routes,travel,canEnter,pack,restore}
})()
