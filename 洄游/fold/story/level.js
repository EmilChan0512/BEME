'use strict'
// The outer route rejoins the paving a short charge before the wall.
// Tile indices are shared by deployment, fight, reward preview and save.
const StarCrossing={
 name:'星环渡',wall:5.55,goal:{x:10.5,y:5,z:1.9},
 loop:[[-10,5.6],[-9.1,6.25],[-7.95,10.75],[-6.42,12.38],[-4.8,12.82],
  [-.1,12.82],[1.48,12.4],[2.88,10.66],[3.68,6.25],[4.32,5.6]],
 mouth:[[5.14,7.1],[1.52,7.1]],
 pads:[[-5.06,8.67],[-2.32,8.67],[.46,8.67],[7.97,8.52],
  [-7.64,1.55],[-4.2,1.55],[-.76,1.55],[2.68,1.55],[6.12,1.55],[9.56,1.55],
  [-7,14],[-4,15.46],[-.8,15.46],[2.1,14.45]],
 dials:[[-2.4,12.82,1.47],[-8.54,6.99,.72],[3.34,6.99,.72]],
 lamps:[[-9.98,7.4,1.4],[-9.86,2.62,.55],[-9.23,12.54,1.25],[-4.8,14.6,.82],
  [-.1,14.6,.82],[4.18,12.5,1.3],[11.49,7.33,1.83],[11.5,2.62,.68]]
}
const Crossing=(()=>{
 const sites=[0,2,3,5,7,9]
 // Each pack has an arrival time, kind, size, interval and approach.
 const waves=[
  {title:'长桥初战',
   packs:[[0,'bud',9,.55,0],[5,'dart',6,.44,0],[8,'bud',8,.45,0]]},
  {title:'两路夹击',
   packs:[[0,'bud',11,.46,1],[1,'bud',9,.42,0],[4,'wing',4,1,0],[7,'dart',8,.38,1],[9,'ram',2,2.1,0]]},
  {title:'重甲破阵',
   packs:[[0,'ram',2,2.4,1],[.5,'bud',11,.43,0],[3,'wing',3,1.2,0],[4,'bud',11,.49,1],
    [7.5,'ram',2,2.8,0],[10,'dart',9,.4,0],[10.6,'crown',1,1,1]]}
 ]
 const prizes={
  bolts:{name:'逐火双矢',color:'#ffae72',targets:['rail'],stat:'power',label:'双弩的平射与对空伤害',unit:'%',step:60},
  core:{name:'守星仪',color:'#7cebf8',targets:['core'],stat:'health',label:'星核耐久和上限',unit:' 点',step:5},
  tome:{name:'星落秘典',color:'#ddb1ff',targets:['mage'],stat:'magic',label:'法师技能伤害',unit:'%',step:40},
  shield:{name:'白翼城垒',color:'#92c7ff',targets:['wall'],stat:'armor',label:'折墙耐久',unit:' 点',step:160},
  shell:{name:'熔火弹心',color:'#ff9765',targets:['mortar'],stat:'area',label:'抛石台爆炸半径',unit:' 格',step:1},
  sand:{name:'流光沙漏',color:'#7ff6ba',targets:['rail','mortar'],stat:'haste',label:'双弩与抛石台攻速',unit:'%',step:35}
 }
 const keys=Object.keys(prizes)
 const rank=(run,id)=>run.held.filter(k=>k===id).length
 const bonus=(run,id)=>rank(run,id)*prizes[id].step
 const capacity=run=>8+bonus(run,'core')
 function fresh(){
  return {wave:0,hp:8,kills:0,held:[],offer:null,rail:2,mortar:5,x:2.1,y:4.18}
 }
 function valid(r){
  const hand=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(k=>keys.includes(k))
  return !!r&&Number.isInteger(r.wave)&&!!waves[r.wave]&&hand(r.held,r.wave)&&
   (r.offer===null||r.wave<waves.length-1&&hand(r.offer,3)&&new Set(r.offer).size===3)&&
   Number.isInteger(r.hp)&&r.hp>0&&r.hp<=capacity(r)&&Number.isInteger(r.kills)&&r.kills>=0&&
   sites.includes(r.rail)&&sites.includes(r.mortar)&&r.rail!==r.mortar&&
   Number.isFinite(r.x)&&Number.isFinite(r.y)&&dist(ground(r.x,r.y),r)<.001
 }
 function deal(r,random=Math.random){
  if(r.offer)return r.offer
  const deck=keys.slice()
  r.offer=Array.from({length:3},()=>deck.splice(Math.floor(random()*deck.length),1)[0])
  return r.offer
 }
 // The offer is consumed in the same operation as the stat change, before
 // any animations play. A second click cannot award another relic.
 function claim(r,id){
  if(!r.offer?.includes(id))return false
  r.offer=null
  r.held.push(id)
  if(id==='core')r.hp+=prizes.core.step
  return true
 }
 function move(r,k,i){
  if(!['rail','mortar'].includes(k)||!sites.includes(i)||r.offer)return false
  const other=k==='rail'?'mortar':'rail'
  if(r[other]===i)r[other]=r[k]
  r[k]=i
  return true
 }
 function config(r){
  const c=Lab.pileDefaults('heroes'),w=waves[r.wave]
  Object.assign(c,{enemy:w.packs[0][1],guest:'',count:w.packs.reduce((n,p)=>n+p[2],0)})
  // Older checkpoints permitted a station right under the wall or core.
  // Keep the save valid and move only its deployed mage onto clear paving.
  const {x,y}=station(r.x,r.y)
  Object.assign(c.heroes,{x,y})
  for(const k of ['rail','mortar']){
   Pile.place(c,k,r[k])
   c.muted[k]=false
  }
  c.levels.wall=2
  const {rail,mortar,wall}=c.towers
  wall[1].hp+=bonus(r,'shield')
  for(const t of [rail[0],mortar[0]])t.rate*=1+bonus(r,'sand')/100
  for(const stat of ['damage','aimed'])rail[0][stat]*=1+bonus(r,'bolts')/100
  mortar[0].blast+=bonus(r,'shell')
  const {skills}=c.heroes.builds.mage
  for(const p of Object.values(skills))p.power*=1+bonus(r,'tome')/100
  // The player controls Starfall. The other two spells still auto-cast.
  Object.assign(skills.nova,{on:false,cast:.54,cooldown:8.6})
  for(const [k,hp,speed] of [['bud',84,2.48],['dart',51,3.38],['wing',63,2.4],['ram',166,3.72],['crown',625,1.86]]){
   Object.assign(c.foes[k],{hp,speed})
  }
  c.foes.crown.hit=3
  return c
 }
 function prepare(r){
  const s=Lab.create(config(r))
  s.sites=sites.map(i=>s.field.pads[i])
  s.goal={...StarCrossing.goal}
  s.approach=[...new Set(waves[r.wave].packs.map(p=>p[4]))]
  s.hp=r.hp
  return s
 }
 function begin(s,r){
  if(r.offer||!Bridge.start(s))return false
  s.hero.ready.nova=4
  s.pendingStar=null
  s.queue=waves[r.wave].packs.flatMap(([at,k,n,gap,lane])=>
   Array.from({length:n},(_,i)=>({at:at+i*gap,k,lane,upper:false}))).sort((a,b)=>a.at-b.at)
  return true
 }
 // Spells can target all of the paving, including an occupied structure.
 function ground(x,y){
  const f=Pile.arena
  let best={x:clamp(x,-9.5,10.25),y:clamp(y,3.03,6.97)}
  const distance=p=>(p.x-x)**2+(p.y-y)**2
  for(const q of f.lanes[1].segments){
   const d=clamp((x-q.x)*q.a+(y-q.y)*q.b,0,q.size)
   const dx=q.x+q.a*d-x,dy=q.y+q.b*d-y
   const k=1-Math.min(1,1.25/(Math.hypot(dx,dy)||1))
   const p=Pile.rally('heroes',x+dx*k,y+dy*k)
   if(distance(p)<distance(best))best=p
  }
  return {...best,z:0}
 }
 function station(x,y){
  const p=ground(x,y),{wall,goal}=StarCrossing
  // The wall spans the whole bridge. When tapped head-on, defend the approach.
  if(Math.abs(p.x-wall)<.85)p.x=wall+(p.x>wall+.001?.85:-.85)
  const d=dist(p,goal)
  if(d<1.6){
   p.x=goal.x+(p.x-goal.x)*1.6/d
   p.y=goal.y+(p.y-goal.y)*1.6/d
  }
  return p
 }
 // The shared step follows a straight line. Slide along an edge if the
 // projection preserves most of the step. Otherwise look ahead just far
 // enough to get past the obstacle, without skipping an entire bend.
 function crossGap(s,h){
  const edge=station(h.x,h.y)
  if(dist(edge,h)<1e-8)return
  const rest=dist(h,h.home),step=dt*Heroes.profile(s).speed
  const n=Math.ceil(rest/(step*1.5))
  let to=edge
  for(let i=1;i<=n&&dist(to,h.home)>rest+step*.3;i++){
   const x=mix(h.x,h.home.x,i/n),y=mix(h.y,h.home.y,i/n)
   to=station(x,y)
  }
  if(dist(edge,to)>.35){
   for(const p of [edge,to])s.fx.push({...p,kind:'heroFX',type:'blink',r:.76,age:0,life:.31})
  }
  h.x=to.x;h.y=to.y
 }
 const invoking=s=>s.pendingStar||s.hero.wind?.k==='nova'
 const ready=s=>s.phase==='fight'&&s.hero.hp>0&&!invoking(s)&&s.hero.ready.nova<=s.t&&s.enemies.some(e=>e.hp)
 function aim(s){
  const p=Heroes.profile(s).skills.nova
  const wall=Bridge.on(s,'wall')
  const set=s.enemies.filter(e=>e.hp).map(e=>{
   const held=e.stun>0||e.support||e.pinned>s.t||e.iced||e.held
   const d=held?0:e.speed*(p.cast+.31)*(e.slow>0?.45:1)
   const q=e.lane?Pile.ahead(e,d):{x:e.x+d,y:e.y}
   if(!e.air&&wall.hp&&e.x<wall.x)q.x=Math.min(q.x,wall.x-e.r-.4)
   return {...q,e}
  })
  let best,score=-1
  for(const q of set){
   let n=0
   for(const a of set){
    const weight=a.e.k==='crown'?5:a.e.heavy?2.3:a.e.air?1.6:1
    n+=weight*(.6+clamp(a.x/10+.55))*clamp(1-Math.hypot(q.x-a.x,q.y-a.y)/(p.blast*1.6))
   }
   if(n>score){score=n;best=q}
  }
  return best&&ground(best.x,best.y)
 }
 function cast(s,point){
  if(!ready(s))return false
  const q=point||aim(s)
  if(!Number.isFinite(q.x)||!Number.isFinite(q.y))return false
  const h=s.hero,target=ground(q.x,q.y)
  if(h.state==='move'){
   // Aiming takes priority over the rest of a move and any automatic
   // spell that would otherwise start on the very frame of arrival.
   const {x,y}=station(h.x,h.y)
   Object.assign(h,{x,y,home:{x,y},move:0})
   Heroes.windUp(s,'nova',target,'指定落点')
  }else s.pendingStar=target
  return true
 }
 function tick(s){
  Bridge.tick(s)
  const h=s.hero
  if(!h.hp||s.phase!=='fight'){s.pendingStar=null;return}
  if(h.state==='move')crossGap(s,h)
  if(s.pendingStar&&!h.wind){
   Heroes.windUp(s,'nova',s.pendingStar,'指定落点')
   s.pendingStar=null
  }
 }
 return {waves,sites,prizes,keys,rank,bonus,capacity,fresh,valid,deal,claim,move,config,prepare,begin,
  ground,station,invoking,ready,aim,cast,tick}
})()
