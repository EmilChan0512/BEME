'use strict'
// Physics lab only. Skill data also drives the editor, save validation and the
// decision inspector. All times are simulation seconds, including windup.
const Heroes=(()=>{
 const skill=(name,when,cooldown,cast,values)=>({name,when,values:{on:true,cooldown,cast,...values}})
 const book={
  mage:{name:'星纱',title:'大法师',color:'#6635bb',light:'#f5daff',tone:'violet',icon:'arc',
   trait:'星轨',rule:'普攻命中，缩短三项技能冷却',bonus:'减冷却 · 秒',
   values:{hp:110,speed:4.2,revive:6,reach:6.7,rate:1,power:13,trait:.22},
   skills:{
    nova:skill('天穹星落','密集敌群上空落下星雨',9,.88,{min:5,radius:3.5,power:48,count:5,blast:2.1,gap:.23,lead:65,vsBoss:true}),
    vortex:skill('引星涡','把地面敌人拉向人群中心',5,.32,{min:2,radius:2.8,pull:9,time:1.3,power:16}),
    prism:skill('折光','星火跳向周围的敌人',3.8,.18,{count:4,radius:2.6,power:26})
   }},
  guard:{name:'赫音',title:'盾卫',color:'#a3490d',light:'#ffe9a1',tone:'gold',icon:'forge',
   trait:'铁壁',rule:'驻守拦截地面敌人，格挡部分伤害',bonus:'格挡 %',
   values:{hp:350,speed:3.8,revive:5,reach:2.6,rate:1.3,power:24,trait:38,block:3},
   skills:{
    brace:skill('列盾','生命偏低时撑起护盾',8,.14,{limit:82,shield:95,time:3.2}),
    bash:skill('拒马','重甲或冲锋者近身时反撞',3,.15,{push:14,power:64}),
    quake:skill('崩山','敌群近身时震飞周围地敌',6,.37,{min:3,radius:2.5,power:36,lift:9})
   }},
  ranger:{name:'南翎',title:'游弓',color:'#00776e',light:'#adffea',tone:'aqua',icon:'arrowUp',
   trait:'鹰眼',rule:'优先射击空中目标，对空增伤',bonus:'对空增伤 %',
   values:{hp:140,speed:6,revive:5,reach:7.4,rate:1.85,power:18,trait:50},
   skills:{
    net:skill('缚翼','定住浮翼或冲刺中的敌人',3.4,.12,{speed:3.5,time:1.65,power:30}),
    finish:skill('追命','狙击残血，击杀后快速再射',2.9,.16,{limit:65,power:82}),
    pierce:skill('贯日','同一排目标足够多时贯穿',5,.34,{min:2,width:.87,power:62})
   }},
  frost:{name:'霜绡',title:'雪巫',color:'#006694',light:'#c1f8ff',tone:'aqua',icon:'swarm',
   trait:'霜痕',rule:'普攻附带短暂减速',bonus:'减速 %',
   values:{hp:125,speed:4.8,revive:6,reach:5.8,rate:1.25,power:16,trait:46},
   skills:{
    shatter:skill('碎雪','引爆被冰封的敌人，波及近邻',3,.18,{min:1,radius:2.35,power:60}),
    winter:skill('白夜','围住敌群，持续冻结入圈者',7.8,.46,{min:3,radius:3.1,time:2.7,freeze:1.35,power:18,vsBoss:true}),
    lance:skill('冰棘','凿穿最强的敌人，短暂冰封',3.6,.14,{power:43,freeze:1.2})
   }},
  smith:{name:'珀铃',title:'机师',color:'#8c5114',light:'#fff7b3',tone:'gold',icon:'tool',
   trait:'共振',rule:'附近有开火的攻击塔时普攻增伤',bonus:'增伤 %',
   values:{hp:170,speed:4.5,revive:6,reach:5.5,rate:1.35,power:12,trait:60},
   skills:{
    repair:skill('铸补','修复范围内尚未倒塌的折墙',4.6,.32,{limit:88,heal:68,radius:5}),
    overdrive:skill('超频','圈内有攻击塔接敌时发动。出手时锁定圈内所有未停火的攻击塔，移出后仍持续到期。',7.5,.26,{radius:5.5,boost:85,time:3.8}),
    swarm:skill('鸣蜂','放出环绕驻点的自动机蜂',7,.38,{count:3,radius:5.5,power:11,gap:.63,time:4})
   }},
  shade:{name:'朔夜',title:'双刃手',color:'#b32051',light:'#ffccdb',tone:'violet',icon:'swap',
   trait:'汲血',rule:'直接伤害按比例回复自身生命',bonus:'吸血 %',
   values:{hp:195,speed:7.6,revive:4,reach:3.75,rate:2.3,power:21,trait:17,block:1},
   skills:{
    cull:skill('收刃','突袭残血后折返，击杀缩短冷却',3,.13,{limit:55,power:78}),
    dance:skill('旋刃','突入密集处环斩，再返回驻点',5,.22,{min:2,radius:2.25,power:69}),
    wound:skill('割脉','划伤生命最高的敌人，使其持续失血',3.8,.12,{power:18,time:3,bleed:17})
   }},
  oath:{name:'缄言',title:'守誓人',color:'#4243ad',light:'#ffefa8',tone:'blue',icon:'badge',
   trait:'封剑',rule:'敌人越线或墙危才拔剑，拔剑后普攻增伤',bonus:'拔剑增伤 %',
   values:{hp:210,speed:4,revive:6,reach:6.2,rate:1.2,power:13,trait:110},
   skills:{
    verdict:skill('天裁','破誓后落下贯穿战场的巨剑',12,.62,{limit:72,line:3.2,power:164}),
    seal:skill('烙印','标记最强的敌人，让塔对它增伤',3.5,.16,{time:4,vulnerable:75,power:26}),
    vow:skill('禁行','敌人逼近防线时定住前排',5,.24,{radius:2,time:1.5,power:27,line:.7})
   }}
 }
 const ids=Object.keys(book)
 const fields={
  hp:['生命',1,10000,1],speed:['移速 · 格/秒',.1,18,.1],revive:['复起 · 秒',.1,30,.1],
  reach:['索敌 · 格',.5,20,.05],rate:['攻速 · 次/秒',.1,10,.05],power:['伤害',0,3000,1],
  block:['拦截上限',0,12,1],trait:['特性 %',0,100,1],
  cooldown:['冷却 · 秒',.2,45,.1],cast:['前摇 · 秒',0,3,.01],time:['持续 · 秒',.1,12,.05],
  min:['触发人数',1,30,1],radius:['半径 · 格',.3,12,.05],blast:['爆心 · 格',.3,8,.05],
  gap:['间隔 · 秒',.1,3,.01],count:['数量',1,12,1],width:['半宽 · 格',.1,3,.01],
  pull:['牵引速度',1,20,.5],push:['冲量',1,30,.5],lift:['击飞冲量',1,18,.5],
  shield:['护盾值',1,1500,1],limit:['生命阈值 %',1,100,1],heal:['修复量',1,1200,1],
  boost:['加速 %',1,350,1],bleed:['失血 · 每秒',1,500,1],line:['警戒线 X',-9,8,.1],
  vulnerable:['塔增伤 %',1,400,1],freeze:['冻结 · 秒',.1,6,.05],lead:['落点预判 %',0,100,1]
 }
 function bounds(id,k,slot){
  if(k==='trait')return [book[id].bonus,0,id==='mage'?2:['guard','frost'].includes(id)?95:300,id==='mage'?.01:1]
  if(k==='limit'&&(slot==='repair'||slot==='verdict'))return ['墙耐久 %',1,100,1]
  if(k==='speed'&&slot==='net')return ['目标移速 ≥',.1,20,.1]
  if(k==='power'&&!slot)return ['普攻伤害',0,3000,1]
  return fields[k]
 }
 const entries=Object.entries
 // Initial selector order is independent of the skill catalogue. Saved
 // experiments retain their own order until the player resets that build.
 const preferred={mage:'vortex',ranger:'pierce',shade:'dance'}
 function build(id){
  const d=book[id],first=preferred[id],order=Object.keys(d.skills).filter(k=>k!==first)
  if(first)order.unshift(first)
  return {...d.values,order,skills:Object.fromEntries(entries(d.skills).map(([k,v])=>[k,{...v.values}]))}
 }
 function defaults(){
  return {id:'',x:.6,y:3.75,builds:Object.fromEntries(ids.map(k=>[k,build(k)]))}
 }
 function arena(c){
  c.heroes.id='mage'
  c.heroes.x=-.45
  c.guest='ram';c.every=5
  Object.assign(c.foes.bud,{bite:7})
  Object.assign(c.foes.ram,{hp:235,speed:4.6,bite:31})
  Object.assign(c.physics,{shove:0,ram:.65})
  c.towers.rail.forEach(v=>Object.assign(v,{range:6,damage:11,rate:1.3}))
  Pile.place(c,'rail',11)
  c.towers.wall[2].hp=430
 }
 function valid(c,scene){
  const keys=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k))
  if(!keys(c,['id','builds','x','y'])||!keys(c.builds,ids)||c.id!==''&&!ids.includes(c.id)||!inside(c,scene))return false
  for(const id of ids){
   const def=book[id],b=c.builds[id],order=Object.keys(def.skills)
   function check(obj,values,slot){
    return Object.keys(values).every(k=>{
     const v=obj[k]
     if(typeof values[k]==='boolean')return typeof v==='boolean'
     const [,min,max,step]=bounds(id,k,slot)
     return Number.isFinite(v)&&v>=min&&v<=max&&(step!==1||Number.isInteger(v))
    })
   }
   if(!keys(b,[...Object.keys(def.values),'order','skills'])||!check(b,def.values)||
      !Array.isArray(b.order)||b.order.length!==order.length||!order.every(k=>b.order.includes(k))||!keys(b.skills,order))return false
   for(const k of order)if(!keys(b.skills[k],Object.keys(def.skills[k].values))||!check(b.skills[k],def.skills[k].values,k))return false
  }
  return true
 }
 function inside({x,y},scene){
  if(!Number.isFinite(x)||!Number.isFinite(y))return false
  const p=Pile.rally(scene,x,y)
  return x===p.x&&y===p.y
 }
 const ground=e=>!e.air&&!e.flight&&!e.support
 const within=(a,b,r)=>dist(a,b)<=r
 const here=e=>({x:e.x,y:e.y,z:e.k==='hero'?1.4:e.r?Dynamics.center(e):e.z||0})
 const wall=s=>Bridge.on(s,'wall')
 function init(s){
  const {id,x,y,builds}=s.lab.heroes,p=builds[id]
  const zero=()=>Object.fromEntries(p.order.map(k=>[k,0]))
  Object.assign(s.hero,{role:id,x,y,z:0,hp:p.hp,max:p.hp,home:{x,y},state:'watch',walk:0,move:0,aim:Math.PI,
   ready:zero(),wind:null,history:[],zones:[],basicAt:0,thinkAt:0,lock:0,shield:0,shieldEnd:0,unsealed:false,
   boostEnd:0,boosted:[],flash:0,why:'等待接敌',reasons:{},strikes:0,damage:0,kills:0})
  const heroPerformance=Object.fromEntries(p.order.map(k=>[k,{landed:0,hits:0,targets:0,damage:0}]))
  Object.assign(s.stats,{heroPerformance,heroAttackDamage:0,heroStarts:zero(),heroCasts:zero(),heroDamage:0,heroKills:0,heroBasic:0,heroSkills:0,
   heroMeteors:0,heroRepair:0,heroBoost:0,heroFrozen:0,heroBlocked:0,heroDown:0,heroAbsorb:0,heroHealing:0})
 }
 function report(s){
  const h=s.hero
  Object.assign(s.stats,{heroDamage:h.damage,heroKills:h.kills,heroBasic:h.strikes})
 }
 const profile=s=>s.lab.heroes.builds[s.hero.role]
 function strategy(s,b){
  const h=s.hero,p=profile(s)
  p.order=b.order.slice()
  for(const k of p.order)p.skills[k].on=b.skills[k].on
  for(const k of p.order)if('vsBoss' in p.skills[k])p.skills[k].vsBoss=b.skills[k].vsBoss
  if(h.wind&&!p.skills[h.wind.k].on){
   h.wind=null;h.state='watch';h.why='中止吟唱'
  }
  h.reasons={}
 }
 function order(s,x,y){
  const h=s.hero
  if(!h.role||!inside({x,y},s.lab.scene)||!['fight','plan'].includes(s.phase))return false
  h.home={x,y}
  if(s.phase==='plan'){Object.assign(s.lab.heroes,{x,y});Object.assign(h,{x,y});return true}
  if(h.state!=='down'){
   h.wind=null;h.state='move';h.move=1;h.lock=0;h.why='前往驻点'
  }
  return true
 }
 function paint(s,e,kind,r,life,extra={}){
  s.fx.push({...here(e),kind:'heroFX',type:kind,r,life,age:0,...extra})
 }
 const foes=(s,p,r)=>s.enemies.filter(e=>e.hp>0&&within(e,p,r))
 function hit(s,e,damage,type,origin=s.hero,event=origin.event||s.hero.event){
  const h=s.hero,p=profile(s)
  if(!e.hp)return
  if(h.role==='ranger'&&(e.air||e.flight))damage*=1+p.trait/100
  const before=e.hp
  if(type)paint(s,e,type,.32,.23,{start:here(origin)})
  Bridge.hurt(s,e,damage,h)
  const dealt=before-e.hp
  if(event){
   const r=s.stats.heroPerformance[event.k]
   if(!event.units.size)r.landed++
   if(!event.units.has(e.id)){r.targets++;event.units.add(e.id)}
   if(type!=='bleed')r.hits++
   r.damage+=dealt;event.damage+=dealt
  }else s.stats.heroAttackDamage+=dealt
  if(h.role==='shade'&&type!=='bleed'&&h.hp>0){
   const heal=Math.min(h.max-h.hp,(before-e.hp)*p.trait/100)
   h.hp+=heal;s.stats.heroHealing+=heal
  }
 }
 function chill(s,e,seconds){
  if(e.frostUntil>s.t||!e.hp)return
  e.frostUntil=s.t+seconds
  e.pinned=Math.max(e.pinned||0,e.frostUntil)
  e.skid=0;e.charge=0;s.stats.heroFrozen++
 }
 function addZone(s,k,q,p){
  const h=s.hero
  h.zones.push({k,x:q.x,y:q.y,z:0,at:s.t,next:s.t,index:0,p:{...p},hit:new Set(),event:h.event})
 }
 function meteor(zone,i){
  const a=i*2.4,r=i===0?0:zone.p.radius*(i%2?.46:.68)
  return {x:zone.x+r*cos(a),y:zone.y+r*.56*sin(a),z:0}
 }
 function drone(zone,i,t){
  const a=(t-zone.at)*2.1+i*TAU/zone.p.count
  return {x:zone.x+1.2*cos(a),y:zone.y+1.2*sin(a),z:1.8+.27*sin(3*a+t)}
 }
 function sustain(s,z){
  const p=z.p,t=s.t,age=t-z.at
  if(z.k==='nova'){
   if(t>=z.next){
    const center=meteor(z,z.index++)
    s.stats.heroMeteors++
    paint(s,center,'strike',p.blast,.56)
    for(const e of foes(s,center,p.blast))hit(s,e,p.power,null,z)
    z.next=z.at+z.index*p.gap
   }
   return z.index<p.count
  }
  if(age>=p.time)return false
  if(z.k==='vortex'){
   for(const e of foes(s,z,p.radius))if(ground(e)&&!(e.pinned>t)&&!e.iced){
    e.skid=clamp((z.x-e.x)*6,-p.pull,p.pull)/Pile.mass(s,e)
    e.charge=0;e.stun=Math.max(e.stun,dt*2)
    if(!z.hit.has(e.id)){hit(s,e,p.power,null,z);z.hit.add(e.id)}
   }
  }
  if(z.k==='winter'){
   for(const e of foes(s,z,p.radius))if(!z.hit.has(e.id)){
    chill(s,e,p.freeze);hit(s,e,p.power,null,z);z.hit.add(e.id)
   }
  }
  if(z.k==='swarm'&&t>=z.next){
   const list=foes(s,z,p.radius).sort((a,b)=>b.x-a.x)
   for(let i=0;list.length&&i<p.count;i++){
    const e=list[i%list.length]
    hit(s,e,p.power,'spark',drone(z,i,t),z.event)
    if(!e.hp)list.splice(list.indexOf(e),1)
   }
   z.next+=p.gap
  }
  return true
 }
 function strongest(list){
  return list.reduce((best,e)=>!best||e.hp>best.hp?e:best,null)
 }
 function crowd(list,p){
  if(list.length<p.min)return null
  let best=null,n=p.min-1
  for(const e of list){
   let count=0
   for(const u of list)if(within(u,e,p.radius))count++
   if(count>n){n=count;best=e}
  }
  return best&&{...here(best),n}
 }
 // Follow the approach around the gallery, then commit the telegraph at
 // windup. Later knockback or a broken wall can still foil the prediction.
 function predict(s,e,p){
  const q=here(e)
  if(e.held||e.iced||e.flight||e.support||e.jammed||e.stun>0||e.pinned>s.t||e.trapEnd>s.t)return q
  const w=wall(s)
  const bound=!e.air&&w.hp&&e.run<=w.run?Math.max(q.x,w.x-e.r-.38):s.field.tracks[0][1][0]
  const d=Dynamics.speed(e)*p.cast*p.lead/100
  if(e.lane){
   const dest=Pile.ahead(e,d)
   q.x=Math.min(bound,dest.x);q.y=dest.y
  }else q.x=Math.min(bound,q.x+d)
  return q
 }
 function area({s,list},p){
  const target=crowd(p.lead&&list.length>=p.min?list.map(e=>predict(s,e,p)):list,p)
  if(target||!p.vsBoss)return target
  const boss=list.find(e=>foe[e.k].boss)
  if(boss)return {...(p.lead?predict(s,boss,p):here(boss)),boss:true}
 }
 const allies=(s,r,center=s.hero)=>s.towers.filter(t=>!t.silent&&!t.wall&&t.k!=='well'&&within(t,center,r))
 function overdriveTargets(s,center=s.hero){
  const skill=profile(s)?.skills.overdrive
  return skill?.on&&s.hero.hp?allies(s,skill.radius,center):[]
 }
 // The cast locks tower ids. Moving either end affects only the next cast.
 function overdriveBonus(s,t){
  const h=s.hero
  return s.phase==='fight'&&h.boostEnd>s.t&&!t.silent&&h.boosted.includes(t.k)?profile(s).skills.overdrive.boost:0
 }
 const injured=(e,p)=>e.hp<=p.limit/100*e.max
 const nearFront=(h,a,b)=>h.role==='ranger'?Number(!!(b.air||b.flight))-Number(!!(a.air||a.flight))||b.x-a.x:b.x-a.x
 // Each leaf returns a target, a ground point or a failed condition. The
 // selector tries ready skills in the configured order, then basic attacks.
 const leaves={
  nova:area,
  vortex:(a,p)=>crowd(a.floor,p),
  prism:a=>a.list[0],
  brace:({h},p)=>h.shield<=0&&injured(h,p)&&h,
  bash:({floor},p)=>floor.find(e=>e.heavy||e.charge>.22&&e.speed>=3),
  quake:({h,floor},p)=>floor.filter(e=>within(h,e,p.radius)).length>=p.min&&h,
  net:({s,list},p)=>list.find(e=>!(e.pinned>s.t)&&(e.air||e.speed>=p.speed)),
  finish:({list},p)=>list.find(e=>injured(e,p)),
  pierce:({h,list},p)=>{
   // Search headings through real targets. Collinearity, not just head
   // count, determines whether the archer should spend the shot.
   if(list.length<p.min)return
   let result,n=p.min-1
   for(const e of list){
    const d=dist(h,e)
    if(d<.001)continue
    const dx=(e.x-h.x)/d,dy=(e.y-h.y)/d
    const count=list.filter(q=>inRay(h,q,dx,dy,p.width)).length
    if(count>n){n=count;result={...here(e),dx,dy,n}}
   }
   return result
  },
  shatter:({s,list},p)=>crowd(list.filter(e=>e.frostUntil>s.t+p.cast||e.iced),p),
  winter:area,
  lance:({s,list})=>strongest(list.filter(e=>!(e.frostUntil>s.t))),
  repair:({s,h},p)=>{const w=wall(s);return w.hp&&injured(w,p)&&within(w,h,p.radius)&&w},
  overdrive:({s})=>overdriveTargets(s).find(t=>s.enemies.some(e=>e.hp&&Bridge.canHit(s,t,e))),
  swarm:({h,list},p)=>list.some(e=>within(h,e,p.radius))&&h,
  cull:({floor},p)=>floor.find(e=>injured(e,p)),
  dance:({floor},p)=>crowd(floor,p),
  wound:({s,floor})=>strongest(floor.filter(e=>!(e.wounded>s.t))),
  verdict:({s,h})=>h.unsealed&&s.enemies.some(e=>e.hp)&&h,
  seal:({s,list})=>strongest(list.filter(e=>!(e.branded>s.t))),
  vow:({list},p)=>list.find(e=>e.x>=p.line)
 }
 const inRay=(h,q,dx,dy,w)=>(q.x-h.x)*dx+(q.y-h.y)*dy>=0&&Math.abs((q.x-h.x)*dy-(q.y-h.y)*dx)<=w+q.r
 function waiting(k,{h,s,list,floor},p){
  const ratio=q=>Math.ceil(q.hp/q.max*100)+'%'
  if(k==='verdict')return h.unsealed?'等待接敌':'封剑'
  if(k==='brace')return h.shield>0?'护盾中':ratio(h)
  if(k==='repair'){
   const w=wall(s)
   return !w.hp?'墙已破':!within(h,w,p.radius)?'墙太远':'墙 '+ratio(w)
  }
  if(k==='overdrive')return overdriveTargets(s).length?'塔待敌':'无近塔'
  if(!list.length)return '范围外'
  if(k==='shatter'){
   const ice=list.filter(e=>e.frostUntil>s.t+p.cast||e.iced)
   return ice.length<p.min?'冰封 '+ice.length+'/'+p.min:'冰太散'
  }
  if(p.min){
   const n=k==='quake'?floor.filter(e=>within(h,e,p.radius)).length:
    k==='dance'||k==='vortex'?floor.length:list.length
   if(n<p.min)return n+' / '+p.min
   return k==='pierce'?'未成列':'太分散'
  }
  return ({bash:'待冲锋',net:'待快敌',finish:'待残血',cull:'待残血',seal:'已标记',
   vow:'未越线',wound:floor.length?'已割伤':'无地敌',lance:'已冰封',swarm:'圈外'})[k]||'待接敌'
 }
 // Automatic decisions and player-directed casts use the same wind-up,
 // interruption, release, cooldown and damage accounting.
 function windUp(s,k,q,reason){
  const h=s.hero,t=s.t,v=profile(s).skills[k]
  h.reasons[k]='选中'
  s.stats.heroStarts[k]++
  h.state='cast';h.why=reason;h.wind={k,q,from:t,end:t+v.cast,reason,loc:here(q)}
  h.aim=Math.atan2(q.x-h.x,q.y-h.y)
 }
 function choose(s){
  const h=s.hero,p=profile(s),t=s.t
  const list=foes(s,h,p.reach).sort((a,b)=>nearFront(h,a,b)),floor=list.filter(ground)
  const a={s,h,list,floor}
  const basic=['guard','shade'].includes(h.role)?floor.find(e=>within(e,h,1.45+e.r)):list[0]
  h.reasons={}
  for(const k of p.order){
   const v=p.skills[k]
   if(!v.on){h.reasons[k]='停用';continue}
   if(h.ready[k]>t){h.reasons[k]='冷却';continue}
   const q=leaves[k](a,v)
   if(!q){h.reasons[k]=waiting(k,a,v);continue}
   const label=book[h.role].skills[k].name
   const reason=q.n?q.n+' 只':q.boss?'首领':q.wall?'墙 '+Math.ceil(q.hp/q.max*100)+'%':q.id&&typeof q.id==='number'?'#'+q.id:k==='verdict'?'誓约解除':label
   windUp(s,k,q,reason)
   return
  }
  if(basic&&t>=h.basicAt){
   h.basicAt=t+1/p.rate;h.strikes++
   h.aim=Math.atan2(basic.x-h.x,basic.y-h.y);h.wave=.32
   h.why='普攻 #'+basic.id;h.state='attack';h.lock=t+Math.min(.14,.5/p.rate)
   let damage=p.power
   if(h.role==='smith'&&allies(s,p.reach).length)damage*=1+p.trait/100
   if(h.role==='oath'&&h.unsealed)damage*=1+p.trait/100
   hit(s,basic,damage,'basic')
   if(h.role==='mage')for(const k of p.order)h.ready[k]=Math.max(t,h.ready[k]-p.trait)
   if(h.role==='frost'){basic.slow=Math.max(basic.slow,.85);basic.slowFactor=1-p.trait/100}
   return
  }
  h.why=basic?'紧盯 #'+basic.id:'等待接敌';h.state='watch';h.thinkAt=t+.065
 }
 function aimPoint(s){
  const w=s.hero.wind
  return w.q.r?here(w.q):w.loc
 }
 function release(s){
  const h=s.hero,b=profile(s),t=s.t,{k,q,reason}=h.wind,loc=aimPoint(s),p=b.skills[k]
  h.wind=null;h.state='recover';h.lock=t+.2
  // A dead, escaped, or out-of-reach unit cannot absorb a single-target cast.
  // Area spells commit to the ground, so faster units can still dodge.
  if(q.wall&&!q.hp||q.r&&(!q.hp||!within(h,q,b.reach+q.r))||k==='overdrive'&&q.silent){
   h.why='目标脱离';h.lock=t+.08;return
  }
  h.wave=.34;h.ready[k]=t+p.cooldown
  s.stats.heroSkills++;s.stats.heroCasts[k]++
  h.why=book[h.role].skills[k].name
  h.event={k,t,reason,units:new Set(),damage:0}
  h.history.unshift(h.event)
  if(h.history.length>10)h.history.pop()
  const duration=k==='nova'?.56+p.gap*(p.count-1):.53
  paint(s,loc,k,p.radius||.8,duration,{start:here(h),width:p.width})
  switch(k){
   case 'nova':case 'winter':case 'swarm':case 'vortex':
    addZone(s,k,loc,p);break
   case 'prism':{
    const visited=new Set()
    let e=q,origin=h
    while(e&&visited.size<p.count){
     visited.add(e.id);hit(s,e,p.power,'chain',origin)
     origin=e
     e=foes(s,origin,p.radius).filter(v=>!visited.has(v.id)).sort((a,b)=>dist(a,origin)-dist(b,origin))[0]
    }
    break
   }
   case 'brace':h.shield=p.shield;h.shieldEnd=t+p.time;break
   case 'bash':
    q.skid=-p.push/Pile.mass(s,q);q.charge=0;q.hops=0;q.stun=Math.max(q.stun,.55)
    hit(s,q,p.power,'bashHit');break
   case 'quake':
    for(const e of foes(s,h,p.radius))if(ground(e)){
     Pile.toss(s,e,true,p.lift);hit(s,e,p.power)
    }
    break
   case 'net':
    q.pinned=Math.max(q.pinned||0,t+p.time);q.charge=0;q.skid=0;q.netUntil=t+p.time
    hit(s,q,p.power,'arrow');break
   case 'finish':case 'cull':case 'dance':
    if(k!=='finish'){
     Object.assign(h,Pile.rally(s.lab.scene,q.x,q.y))
     h.state='return';h.lock=t+.18
    }
    if(k==='dance'){
     for(const e of foes(s,q,p.radius))if(ground(e))hit(s,e,p.power)
    }else{
     hit(s,q,p.power,k==='finish'?'arrow':'slice')
     if(!q.hp)h.ready[k]=t+p.cooldown*.24
    }
    break
   case 'pierce':{
    const end={x:h.x+q.dx*b.reach,y:h.y+q.dy*b.reach,z:.8}
    paint(s,end,'ray',p.width,.45,{start:here(h)})
    for(const e of foes(s,h,b.reach))if(inRay(h,e,q.dx,q.dy,p.width))hit(s,e,p.power)
    break
   }
   case 'lance':chill(s,q,p.freeze);hit(s,q,p.power,'ice');break
   case 'shatter':
    for(const e of foes(s,q,p.radius)){
     const frozen=e.frostUntil>t||e.iced
     if(e.frostUntil>t){if(e.pinned===e.frostUntil)e.pinned=t;e.frostUntil=0}
     hit(s,e,p.power*(frozen?1.6:1))
    }
    break
   case 'repair':{
    const amount=Math.min(p.heal,q.max-q.hp)
    s.stats.heroRepair+=amount;q.hp+=amount
    break
   }
   case 'overdrive':
    h.boostEnd=t+p.time
    h.boosted=overdriveTargets(s).map(t=>t.k)
    break
   case 'wound':
    q.wounded=t+p.time;q.bleeding=p.bleed;q.woundSource=h.event;hit(s,q,p.power,'slice');break
   case 'seal':
    q.branded=t+p.time;q.vulnerable=p.vulnerable;hit(s,q,p.power,'sealHit');break
   case 'vow':
    for(const e of foes(s,q,p.radius)){e.pinned=Math.max(e.pinned||0,t+p.time);e.charge=0;e.skid=0;hit(s,e,p.power)}
    break
   case 'verdict':
    for(const e of s.enemies)if(e.hp)hit(s,e,p.power)
    break
  }
  h.event=null
 }
 function engage(s){
  const h=s.hero,p=profile(s),t=s.t
  let remaining=p.block||0
  const contact=foes(s,h,4).filter(e=>ground(e)&&within(h,e,e.r+(remaining?1.13:.42)))
  contact.sort((a,b)=>b.x-a.x)
  let damage=0
  for(const e of contact){
   if(e.iced||e.trapEnd>t||e.pinned>t||e.stun>0)continue
   if(remaining>0){
    e.held=true;e.charge=0;remaining--
    s.stats.heroBlocked+=dt
   }
   if(e.held||within(h,e,e.r+.42))damage+=s.lab.foes[e.k].bite*dt
  }
  if(!damage)return
  if(h.role==='guard')damage*=1-p.trait/100
  const absorb=Math.min(h.shield,damage)
  h.shield-=absorb;s.stats.heroAbsorb+=absorb
  h.hp=Math.max(0,h.hp-damage+absorb)
  if(h.hp>0)return
  h.state='down';h.lock=t+p.revive;h.wind=null;h.move=0;h.why='等候复起'
  h.boostEnd=0;s.stats.heroDown++
  for(const e of s.enemies)e.held=false
  paint(s,h,'fall',1.4,.56)
 }
 function tick(s){
  const h=s.hero,t=s.t,p=profile(s)
  for(const e of s.enemies){
   e.held=false
   if(e.wounded>t&&e.hp)hit(s,e,e.bleeding*dt,'bleed',h,e.woundSource)
  }
  h.zones=h.zones.filter(z=>sustain(s,z))
  if(h.shieldEnd<=t)h.shield=0
  if(h.state==='down'){
   if(t<h.lock)return
   h.hp=h.max;h.state='watch';h.why='复起'
   h.x=h.home.x;h.y=h.home.y
   paint(s,h,'revive',1,.62)
  }
  if(h.role==='oath'&&!h.unsealed){
   const k=p.skills.verdict
   if(injured(wall(s),k)||s.enemies.some(e=>e.hp&&e.x>=k.line)||s.stats.leaks){
    h.unsealed=true
    paint(s,h,'unseal',2,.7)
   }
  }
  if(h.boostEnd>t)for(const k of h.boosted){
   const tower=Bridge.on(s,k),boost=overdriveBonus(s,tower)
   if(boost&&tower.strikes&&tower.cd>0){
    const extra=Math.min(tower.cd,dt*boost/100)
    tower.cd-=extra;s.stats.heroBoost+=extra
   }
  }
  if(h.state==='return'&&t<h.lock)return
  if(h.state==='move'||h.state==='return'){
   const d=dist(h,h.home),step=dt*p.speed*(h.state==='return'?2:1)
   h.aim=Math.atan2(h.home.x-h.x,h.home.y-h.y)
   h.move=1;h.walk+=Math.min(step,d)*4
   if(d>step){
    h.x=mix(h.x,h.home.x,step/d);h.y=mix(h.y,h.home.y,step/d)
    return
   }
   h.x=h.home.x;h.y=h.home.y;h.move=0;h.state='watch';h.thinkAt=t
  }
  engage(s)
  if(!h.hp)return
  if(h.wind){if(t>=h.wind.end)release(s);return}
  if(t<h.lock||t<h.thinkAt)return
  choose(s)
 }
 return {book,ids,bounds,build,defaults,valid,arena,init,profile,strategy,order,tick,report,meteor,drone,aimPoint,windUp,overdriveTargets,overdriveBonus}
})()
