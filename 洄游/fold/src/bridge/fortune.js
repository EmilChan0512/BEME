'use strict'
// Each wave has its own stream. Only a completed wave can contribute to later rewards.
const Fortune=(()=>{
 const names={gold:'金色逃兵',pact:'贪婪之契',meteor:'流星雨',breach:'时空裂缝',escort:'失落商队',rush:'双倍时间'}
 const contracts=[
  ['贪婪之契','召来两只强化撞角，全部击破得稀有改装。'],
  ['血火之契','立即支付 3 点浮核耐久，换一件稀有改装。'],
  ['蜂拥之契','召来 12 只疾刺，全部击破得稀有改装。']
 ]
 const evolutions={
  saw:['绞肉机','sawRate','twinBlade','三枚锯片持续环绕塔身，切割同层地面敌人。'],
  bell:['绝对零度','bellRange','snare','每第三次震荡冻结范围内的敌人 2 秒。'],
  mortar:['陨石雨','mortarBlast','aftershock','每炮再散落三枚小陨石，每枚造成 45% 伤害。'],
  wall:['移动要塞','wallLife','burst','折墙每秒自动向附近的同层敌人开火。'],
  rail:['扇面齐射','railWidth','shower','双弩平射时额外向两侧各追射一敌。'],
  pod:['花粉风暴','podRate','pollen','花舱每第四针引爆所有标记，造成 25 点伤害。']
 }
 const titles={rail:'猎神',saw:'逐月',bell:'空鸣',mortar:'破晓'}
 const traits=['疾风 · 攻速 +30%','三连击 · 开火时有 20% 几率追加两轮','噬甲 · 每击杀一个重甲，伤害 +6%，上限 +36%']
 const rare=['flare','tempo','mend','frost','rain','chain','echoWall','skyBell','storm','renew']
 const rng=(s,salt)=>seeded(s.run.seed^Math.imul(79183,Object.keys(Bridge.maps).indexOf(s.map)+1)^salt)
 const dice=(s,n)=>rng(s,Math.imul(6791,s.wave+1)^n)()
 const portal=seed=>seeded(seed^0x518ad80)()<.075
 const prior=s=>s.run.trail.filter(a=>a.map!==s.map)
 function plan(s){
  const n=prior(s).length
  const bag=shuffle(seeded(s.run.seed^0x72c013),['meteor','breach','escort','rush'])
  const order=shuffle(rng(s,7213),Array.from({length:Bridge.waveCount(s)},(_,i)=>i))
  const idx=order.indexOf(s.wave)
  // One early courier and one contract are guaranteed across the shortest
  // expedition, but their maps vary. Leave some waves completely quiet.
  const courier=seeded(s.run.seed^9442)()<.65?0:1
  const deal=Math.floor(seeded(s.run.seed^598)()*3)
  const kind=idx===0&&(n<2||rng(s,455)()<.72)?bag[n%4]:
   idx===1&&(n===courier||n>1&&rng(s,686)()<.29)?'gold':
   idx===2&&(n===deal||n>1&&rng(s,872)()<.28)?'pact':''
  return {kind,at:7+dice(s,985)*9,offer:Math.floor(dice(s,3077)*3),split:dice(s,571)}
 }
 const finds=trail=>trail.flatMap(a=>(a.finds||[]).map(x=>x.relic).filter(Boolean))
 function refresh(s){
  if(!s.run?.trail)return
  s.relics=[...finds(prior(s)),...[...s.log,s.stats].map(w=>w.luck?.relic).filter(Boolean)]
 }
 function start(s){
  if(!s.run?.trail)return
  refresh(s)
  s.luck={...plan(s),notices:[],stones:[],carts:[],focus:0}
 }
 const has=(s,k)=>!!(s.run?.perks.includes(k)||s.relics?.includes(k))
 function evolved(s,k){
  const recipe=evolutions[k]
  return !!recipe&&Growth.rank(s,recipe[1])===Growth.max&&has(s,recipe[2])
 }
 const unlocked=s=>Object.keys(evolutions).filter(k=>evolved(s,k))
 const receipt=s=>s.stats.luck??={}
 function tell(s,title,line,icon='gift',time=3.3){
  if(!s.luck)return
  const a=s.luck.notices
  a.push({title,line,icon,left:time})
  s.sounds.push(icon==='alert'?'alarm':icon==='badge'?'won':'gift')
 }
 function gain(s,n,where){
  const record=receipt(s)
  record.parts=(record.parts||0)+n;s.money+=n
  s.fx.push({...point(where),kind:'text',age:0,life:1.75,text:'+'+n+' 零件',treasure:true})
  s.fx.push({...point(where),kind:'pulse',age:0,life:.65,r:2.55,mod:true})
  s.sounds.push('charge')
 }
 const point=p=>({x:p.x,y:p.y,z:p.z||0})
 function prize(s,source){
  const choices=rare.filter(k=>!has(s,k))
  if(s.relics.length>=3||!choices.length||receipt(s).relic){
   gain(s,6,core);tell(s,source,'额外获得 6 个零件');return
  }
  const k=choices[Math.floor(dice(s,401)*choices.length)],before=unlocked(s)
  receipt(s).relic=k;s.relics.push(k)
  tell(s,source+' · '+Voyage.mods[k][0],Voyage.mods[k][1])
  for(const id of unlocked(s))if(!before.includes(id))tell(s,'隐藏进化 · '+evolutions[id][0],evolutions[id][3],'badge')
 }
 function lane(s){
  if(!s.field)return 0
  if(s.map==='tide')return s.flow
  const ids=s.field.lanes.filter(l=>!l.high&&!(s.map==='delta'&&l.id>3)&&!(s.map==='rift'&&l.id===4))
  return ids[Math.floor(dice(s,441)*ids.length)].id
 }
 function summon(s,odd,kind='dart',offset=0){
  const e=Bridge.spawn(s,kind,false,lane(s))
  e.odd=odd
  if(offset){
   if(s.field){e.run=offset;Bridge.locate(s,e)}
   else e.y-=offset
  }
  return e
 }
 function gold(s,second=false){
  const e=summon(s,'gold')
  e.speed=s.map==='tide'?9:s.field?4.95:3.35
  e.hit=0;e.hp=e.max=Math.round(e.max*1.7);e.second=second
  tell(s,second?'箱子里又跑出一只！':'金色逃兵','点金色目标集火，击破得 4 零件。','gift',2.4)
 }
 function trigger(s){
  const a=s.luck
  a.begun=true
  if(!a.kind)return
  receipt(s).event=a.kind
  switch(a.kind){
   case 'gold':gold(s);break
   case 'pact':a.pending=true;a.until=s.t+12;s.sounds.push('open');break
   case 'rush':
    a.until=s.t+15;a.kills=0
    tell(s,names.rush,'15 秒内每击破 5 只得 2 零件，最多 4 个。','part');break
   case 'breach':{
    const e=summon(s,'breach','ram',5)
    e.hp=e.max=Math.round(e.max*1.6);e.speed*=.86
    a.rift={...point(e),until:s.t+2.3}
    tell(s,names.breach,'裂缝中出现精英，击破可夺取稀有改装。','alert')
    break
   }
   case 'meteor':{
    const positions=shuffle(rng(s,212+s.wave),s.slots.filter(p=>!p.wall&&!p.z&&p.id!=='nest'))
    for(const [i,p] of positions.slice(0,3).entries())a.stones.push({...point(p),id:i+1,land:s.t+.6+i*.74,until:s.t+10+i*.74})
    tell(s,names.meteor,'点碎落地的星石，每颗得 1 零件并震晕周围敌人。','gift',3)
    break
   }
   case 'escort':
    for(let i=0;i<3;i++)a.carts.push({x:(i-1)*1.5,y:17,z:0,hp:32,begin:s.t+i*1.7,lane:lane(s)})
    tell(s,names.escort,'护送三辆金车，附近敌人会攻击它们。每辆抵达得 1 零件。','part')
    break
  }
 }
 function focus(s,id){
  const e=s.enemies.find(e=>e.id===id&&e.hp>0&&e.odd)
  if(s.phase!=='fight'||!s.luck||!e)return false
  s.luck.focus=id;s.sounds.push('guide')
  return true
 }
 function crack(s,id){
  const a=s.luck,q=a?.stones.find(p=>p.id===id)
  if(s.phase!=='fight'||!q||q.land>s.t||q.until<=s.t)return false
  a.stones.splice(a.stones.indexOf(q),1)
  gain(s,1,q)
  for(const e of s.enemies)if(!e.falling&&dist(q,e)<4)e.stun=Math.max(e.stun,1.6)
  s.fx.push({...point(q),kind:'smash',life:.48,age:0,r:4,mod:true})
  return true
 }
 function contract(s,yes){
  const a=s.luck
  if(s.phase!=='fight'||!a?.pending||s.t>=a.until||yes&&a.offer===1&&s.hp<=3)return false
  a.pending=false
  if(!yes)return true
  receipt(s).deal=a.offer+1
  if(a.offer===1){s.hp-=3;prize(s,'血火之契');return true}
  a.left=a.offer===0?2:12
  for(let i=0;i<a.left;i++){
   const e=summon(s,'pact',a.offer===0?'ram':'dart',a.offer===0?i*2:i*.37)
   if(!a.offer)e.hp=e.max=Math.round(e.max*1.55)
  }
  tell(s,contracts[a.offer][0],'击破全部红印敌人，漏掉一只契约就会失效。','alert')
  return true
 }
 function tick(s){
  const a=s.luck
  if(!a)return
  if(!a.begun&&s.t>=a.at)trigger(s)
  if(a.pending&&s.t>=a.until)a.pending=false
  if(a.notices.length&&(a.notices[0].left-=dt)<=0)a.notices.shift()
  if(a.stones.length)a.stones=a.stones.filter(q=>q.until>s.t)
  if(a.carts.length){
   for(const q of a.carts){
    if(q.begin>s.t)continue
    const f=clamp((s.t-q.begin)/10.5)
    if(s.field){
     const path=s.field.lanes[q.lane]
     Object.assign(q,Bridge.point(path,path.length-1-Math.min(24,path.length-1)*(1-f)))
    }else q.y=17-16*f
    for(const e of s.enemies)if(e.hp&&!e.falling&&e.z<.35&&dist(e,q)<1.85&&e.stun<=0)q.hp-=dt*5
    if(q.hp<=0)s.fx.push({...point(q),kind:'burst',age:0,life:.5,r:1.2})
    else if(f===1){gain(s,1,q);q.hp=0}
   }
   a.carts=a.carts.filter(q=>q.hp>0)
  }
 }
 const chosen=(s,t)=>!!(s.star?.id&&s.star.id===t.id&&s.star.k===t.k)
 function promote(s,t,e){
  if(!t||!titles[t.k])return
  t.total=(t.total||0)+1
  if(!s.star&&t.total>=22){
   const random=seeded(s.run.seed^Math.imul(45863,s.slots.indexOf(Bridge.pad(s,t.id))+1)^Math.imul(7349,t.total))
   if(random()<.095||t.total>=55){
    const trait=Math.floor(random()*3)
    s.star={k:t.k,id:t.id,trait,stacks:0,kills:t.total}
    receipt(s).star=t.k
    tell(s,'天选之塔 · '+titles[t.k],traits[trait],'badge',4)
    s.fx.push({...point(t),kind:'pulse',age:0,life:1.1,r:5,mod:true})
   }
  }else if(chosen(s,t)){
   s.star.kills++
   if(e.heavy&&s.star.trait===2)s.star.stacks=Math.min(6,s.star.stacks+1)
  }
 }
 function kill(s,e,t){
  const a=s.luck
  if(!a)return
  promote(s,t,e)
  if(a.kind==='rush'&&s.t<a.until&&++a.kills<=10&&a.kills%5===0)gain(s,2,e)
  if(e.odd==='gold'){
   gain(s,4,e)
   if(!e.second&&dice(s,740)<.065)gold(s,true)
   else if(dice(s,731)<.14)prize(s,'金色逃兵')
  }
  if(e.odd==='pact'&&--a.left===0)prize(s,contracts[a.offer][0])
  if(e.odd==='breach')prize(s,'裂缝战利品')
  if(e.odd==='shade')gain(s,2,e)
  if(e.k==='king'&&s.map==='spire'&&portal(s.run.seed)){
   receipt(s).portal=true;tell(s,'铁冕的裂隙','裂隙正在打开。守住最后一批敌人即可进入。','badge')
  }
  if(!e.odd&&!a.broken&&(e.k==='crown'||e.k==='king')&&a.split<.23&&!s.log.some(w=>w.luck?.split)){
   a.broken=true
   if(a.split<.1){
    gain(s,3,e);receipt(s).split=1;tell(s,'外壳碎裂','重甲里藏了 3 个零件。','part')
   }else{
    const q=Bridge.spawn(s,'dart',e.upper,e.lane)
    for(const k of ['x','y','z','upper','side','ramp','run','left','heading','file','riding','travel'])if(e[k]!==undefined)q[k]=e[k]
    q.odd='shade';q.hit=1;q.stun=.85;q.hp=q.max=Math.round(q.max*1.3)
    receipt(s).split=2;tell(s,'外壳碎裂','影刺冲出，击破得 2 零件。','alert')
   }
  }
 }
 function fame(s){
  if(!s.star&&!s.towers.some(t=>t.total))return
  return {star:s.star?{...s.star}:null,counts:s.towers.filter(t=>t.total).map(t=>[t.id,t.total])}
 }
 function readFame(s,v){
  if(v===undefined)return true
  const int=(x,n)=>Number.isInteger(x)&&x>=0&&x<=n
  if(!v||!Array.isArray(v.counts)||v.counts.length>s.towers.length)return false
  for(const [id,n] of v.counts){
   const t=Bridge.on(s,id)
   if(!t||!titles[t.k]||!int(n,5000))return false
   t.total=n
  }
  const a=v.star
  if(a){
   if(!Object.hasOwn(titles,a.k)||!int(a.trait,2)||!int(a.stacks,6)||!int(a.kills,15000)||
     a.id!==''&&Bridge.on(s,a.id)?.k!==a.k)return false
   s.star={...a}
  }
  return true
 }
 function valid(a){
  return a===undefined||!!a&&typeof a==='object'&&
   (a.event===undefined||Object.hasOwn(names,a.event))&&(a.star===undefined||Object.hasOwn(titles,a.star))&&
   (a.parts===undefined||Number.isInteger(a.parts)&&a.parts>=0&&a.parts<=30)&&
   (a.split===undefined||[1,2].includes(a.split))&&(a.deal===undefined||[1,2,3].includes(a.deal))&&
   (a.relic===undefined||rare.includes(a.relic))&&(a.portal===undefined||a.portal===true)
 }
 return {names,contracts,evolutions,titles,traits,plan,start,refresh,finds,portal,has,evolved,unlocked,tell,focus,crack,contract,tick,kill,chosen,fame,readFame,valid}
})()
