'use strict'

// Simulation owns the meaningful positions. The renderer only interpolates pose and effects.
const home = {x:2.06,y:-.2}
function soundEvent(s,name) {
  if(!s.silent && s.sounds.length<28 && !s.sounds.includes(name))s.sounds.push(name)
}
function effect(s,fx) {
  if(!s.silent && s.fx.length<275)s.fx.push({...fx,age:0})
}
function ring(s,t,r,color='white',life=.41) {
  effect(s,{kind:'ring',x:t.x,y:t.y,r,color,life})
}
function burst(s,p,tint,n,speed=1){
  if(s.silent)return
  for(let i=0;i<n && s.fx.length<245;i++){
    const a=2.4*i+37*s.t,v=(1.14+1.83*Math.abs(sin(i*14.2)))*speed
    s.fx.push({kind:'chip',x:p.x,y:p.y,z:p.z??.52,dx:cos(a)*v,dy:sin(a)*v,dz:v*1.52,
      age:0,life:.47+.35*Math.abs(cos(i*17)),tint,sz:(.062+.081*Math.abs(cos(i*31)))*speed})
  }
}
function trace(s,from,to,color='blue'){
  effect(s,{kind:'line',x:from.x,y:from.y,bx:to.x,by:to.y,color,life:.22})
}
function note(s,at,text){
  effect(s,{kind:'text',x:at.x,y:at.y,text,life:1})
}
const wallCount=t=>7+t.l*2
function wallAmmo(t){
  if(t.hp<=0)return 0
  const n=wallCount(t)
  return n-2*Math.floor(n*.32*(1-t.hp/t.max))
}
function wellCap(t){return t.l===1?8:branch(t,1)?15:12}
function wellYield(t){return t.charge<wellCap(t)?0:branch(t,1)?3:t.l===1?1:2}
function burstReward(t){return 10+t.charge*(3.2+t.l)}
function resetTowers(s){
  s.units=[]
  for(const t of s.towers){
    t.face=s.arena?quadrant(t.x,t.y):'front'
    const hp=t.k==='wall'?[112,188,278][t.l-1]:0
    Object.assign(t,{wide:s.arena,hp,max:hp,aim:facing(t).a,kick:0,barrel:0,cd:0,flash:0,spent:false,disable:0,boost:false,
      angle:0,charge:0,healed:false,volleyAt:null,volleyStart:0,revived:false,reviveIn:0,erect:0,roots:2,echo:0,stats:statsFor()})
    if(t.k==='pod'){
      const count=(branch(t,1)?6:branch(t,2)?4:t.l+2)+Number(s.origin==='swarm')+Number(has(s,'bloom'))
      for(let n=0;n<count;n++){
        const a=(n-(count-1)/2)*Math.min(.91,3.45/(count-1))
        const r=n%2===1&&count>4?1.88:1.33
        const pos=relative(facing(t),r*sin(a),r*cos(a)+.77)
        s.units.push({base:t,x:t.x+pos.x,y:t.y+pos.y,slot:a,r,open:0,cd:n*.079,
          aim:0,flash:0,rank:n,target:null})
      }
    }
  }
  s.wells=s.towers.filter(t=>t.k==='well')
  s.walls=s.towers.filter(t=>t.k==='wall')
  s.pods=s.towers.filter(t=>t.k==='pod')
}
function trackType(s,k){
  if(!s.record.seen.includes(k))s.record.seen.push(k)
}
function addEnemy(s,k,x,y,lane=s.arena?quadrant(x,y):x<-1.7?'left':x>1.7?'right':'mid',trait=''){
  const face=s.arena?lane:'front'
  const profile=monsterStats(k,s,trait)
  const e={k,x,y,id:++s.id,hp:profile.max,shieldMax:profile.barrier,...profile,slow:0,ice:0,stun:0,flash:0,roll:0,blocked:false,heading:fronts[face].a,
    push:0,age:0,tier:0,next:3.3,charged:false,spike:0,entry:0,
    lane,face}
  s.enemies.push(e)
  if(s.phase==='fight')trackType(s,k)
  return e
}
function escort(s,e,k,side,depth){
  const q=relative(facing(e),side,depth)
  return addEnemy(s,k,e.x+q.x,e.y+q.y,s.arena?e.lane:undefined)
}
function spawnPack(s,p,rows){
  const {x,k,n}=p
  if(k==='husk'){
    trackType(s,k)
    const life=s.info.day<4?4.1:3.6
    s.husks.push({x,y:p.y,left:life,life})
    soundEvent(s,'husk')
    ring(s,p,1.12,'violet',.52)
    return
  }
  const key=p.lane?p.lane+':'+x+':'+p.y:String(x)
  const small=['bud','dart','wing','blink'].includes(k)
  const cols=small?4:k==='split'||k==='ram'?2:1
  const w=small?1.03:1.34
  const depth=small?1.12:1.64
  const y=(s.arena?0:p.y||10.42)+(rows[key]||0)
  for(let j=0;j<n;j++){
    const count=Math.min(cols,n-Math.floor(j/cols)*cols)
    const dx=w*(j%cols-(count-1)/2) + sin((j+x)*17)*.09
    const pos=relative(fronts[p.lane]||fronts.front,dx,y+Math.floor(j/cols)*depth+cos(j*8)*.1)
    const e=addEnemy(s,k,x+pos.x,(s.arena?p.y:0)+pos.y,p.lane,j===0?p.trait:'')
    if(p.at>0)e.entry=.28
  }
  rows[key]=(rows[key]||0)+Math.ceil(n/cols)*depth
}
function prepare(s){
  const start=s.rally||home
  Object.assign(s,{t:0,id:0,wait:0,pain:0,breaches:0,shield:has(s,'shell')?2:0,pulse:has(s,'tide'),
    impacts:[],enemies:[],husks:[],queue:[],shots:[],roots:[],zones:[],fx:[],sounds:[],heat:0,
    scouted:layout(s).scouted,trial:trialInfo(s.seed),info:runInfo(s.mode,s.index),
    hero:{...start,tx:start.x,ty:start.y,manual:!!s.rally,aim:Math.PI,move:0,walk:0,wave:0,cd:.3,jump:0},
    waveStart:{hp:s.hp,kills:s.record.kills,catches:s.record.catches,tamed:s.record.tamed},outerKills:0,leakMap:s.arena?{front:0,left:0,right:0,back:0}:{left:0,right:0,mid:0}})
  s.packs=waveData(s)
  const rows={}
  for(const p of s.packs) {
    if(p.at>0)s.queue.push(p)
    else spawnPack(s,p,rows)
  }
  resetTowers(s)
}
// Guide pins the return point of the next blades. Leaving the pilot alone never stops a tower.
function guide(s,x,y,feedback=true){
  if(s.phase!=='fight')return false
  const h=s.hero
  if(x===null&&y===null){
    h.manual=false; h.tx=home.x; h.ty=home.y
  }else{
    if(!Number.isFinite(x)||!Number.isFinite(y)||(s.arena?Math.hypot(x,y)>postRadius:Math.abs(x)>6||y<-.22||y>10.3))return false
    h.manual=true; h.tx=x; h.ty=y
  }
  if(!feedback)return true
  ring(s,{x:h.tx,y:h.ty},.51,formations[s.origin].color,.26)
  soundEvent(s,'guide')
  return true
}
function validAim(w,aim){
  return !!aim&&Number.isFinite(aim.x)&&Number.isFinite(aim.y)&&
    (w.wide?Math.hypot(aim.x,aim.y)<=23:Math.abs(aim.x)<=7.5&&aim.y>=-.6&&aim.y<=15)&&dist(w,aim)>=1.26&&dist(w,aim)<=10.7
}
function rodVector(t,j,aim){
  const f=facing(t)
  const x=t.x+j*.392*f.y,y=t.y-j*.392*f.x
  if(!aim)return {x,y,dx:f.x*10+j*.32*f.y,dy:f.y*10-j*.32*f.x}
  const dx=aim.x-x,dy=aim.y-y
  const d=Math.hypot(dx,dy)
  return d<.001?{x,y,dx:f.x*10,dy:f.y*10}:{x,y,dx:10*dx/d,dy:10*dy/d}
}
function release(s,i,aim=null){
  const t=s.towers[i]
  if(s.phase!=='fight'||!t||t.disable>0)return false
  if(t.k==='well'){
    if(t.charge===0)return false
    const r=rangeOf(t),power=burstReward(t)
    t.stats.bursts++
    t.charge=0
    soundEvent(s,'bell')
    ring(s,t,r,'lime')
    for(const e of s.enemies.slice())if(dist(e,t)<r+foe[e.k].r) {
      stun(e,.45);e.push=Math.max(e.push,foe[e.k].boss?.12:.68);hit(s,e,power,t,'blast')
    }
    return true
  }
  if(t.k!=='wall'||t.hp<=0||s.t<t.erect+.8)return false
  if(aim!==null&&!validAim(t,aim))return false
  throwRods(s,t,false,aim)
  return true
}
function remnants(s,t){
  if(!has(s,'thorns')||t.root)return
  markGift(s,'thorns')
  s.zones.push({x:t.x,y:t.y,r:2.64,left:4.5})
}
function throwRods(s,t,broken,aim=null){
  const n=broken?wallCount(t):wallAmmo(t)
  t.hp=0
  t.spent=true
  if(!broken&&branch(t,2)&&!t.revived){t.revived=true;t.reviveIn=9}
  t.stats.volleys++
  t.volleyAt=s.t
  t.volleyStart=t.stats.rodKills
  soundEvent(s,'launch')
  s.record.walls++
  remnants(s,t)
  const span=(n-1)/2
  for(let j=-span;j<=span;j++)s.shots.push({
    kind:'rod',base:t,...rodVector(t,j,aim),z:.68,ttl:aim?1.36:1.13,time:0,hit:[],power:40+t.l*10
  })
}
function breakWall(s,w){
  if(!w.root&&branch(w,2))return throwRods(s,w,true)
  w.hp=0
  burst(s,w,'white',16,1.18)
  soundEvent(s,'break')
  remnants(s,w)
}
function stopWall(s,w,e) {
  if(w.hp<=0 || s.t<w.erect+.69)return false
  const a=foe[e.k]
  const half=w.root?.94:sizeOf('wall',w.l)[0]
  const f=facing(w),dx=e.x-w.x,dy=e.y-w.y
  const along=dx*f.y-dy*f.x,depth=dx*f.x+dy*f.y
  if(Math.abs(along)>half+a.r*.6||depth<-.04||depth>a.r+.21)return false
  if(e.k==='blink'&&!e.charged){
    e.charged=true
    if(e.slow<=0&&e.stun<=0){
      if(!s.fx.some(p=>p.kind==='text'&&p.text==='闪跃'&&dist(e,p)<3))note(s,e,'闪跃')
      ring(s,e,.78,'violet')
      e.x-=f.x*1.25;e.y-=f.y*1.25
      burst(s,e,'glow',6,.82)
      return false
    }
    if(!s.fx.some(p=>p.kind==='text'&&p.text==='封跃'&&dist(e,p)<3))note(s,e,'封跃')
  }
  if(!e.blocked)w.stats.blocks++
  e.blocked=true
  let blow=e.bite*dt
  if(e.k==='ram'&&!e.charged){
    e.charged=true
    if(e.slow<=0&&e.stun<=0){blow+=62;soundEvent(s,'thump');ring(s,w,1.7)}
  }
  if(!w.root&&branch(w,1))hit(s,e,29*dt,w,'thorn')
  if(e.stun<=0){
    w.hp=Math.max(0,w.hp-blow);w.flash=.08
    if(!w.hp)breakWall(s,w)
  }
  return true
}
function stun(e,time){
  e.stun=Math.max(e.stun,foe[e.k].boss?time*.28:time)
}
function slow(e,duration,amount){
  if(foe[e.k].boss)amount*=.67
  e.ice=e.slow>0?Math.max(e.ice,amount):amount
  e.slow=Math.max(e.slow,duration)
  if(e.k==='dart')e.spike=-1
}
function gainCharge(s,e){
  let best,nearest=1e6
  for(const well of s.wells){
    if(well.charge>=wellCap(well)||well.disable>0)continue
    const d=dist(well,e)
    if(d<=rangeOf(well)&&d<nearest){nearest=d;best=well}
  }
  if(!best)return
  best.charge++
  if(!s.silent)effect(s,{kind:'ore',x:e.x,y:e.y,bx:best.x,by:best.y,life:.48})
  if(best.charge<wellCap(best))return
  soundEvent(s,'charge')
  ring(s,best,1.5,'lime')
  note(s,best,'已存 '+wellYield(best)+' 零件')
  if(branch(best,2)&&!best.healed&&s.hp>0){
    best.healed=true
    s.hp=Math.min(s.maxHp,s.hp+1)
  }
  if(has(s,'forge')){
    for(const t of s.walls)if(t.hp>0&&dist(best,t)<=4.8){
      markGift(s,'forge',Math.min(65,Math.ceil(t.max-t.hp)))
      t.hp=Math.min(t.max,t.hp+65);trace(s,best,t,'lime')
    }
  }
}
function heavy(e){return !!foe[e.k].heavy}
function closest(s,o,r,priority='near',except=-1){
  let best=null,bestScore=Infinity
  for(const e of s.enemies){
    if(e.hp<=0||e.id===except)continue
    const near=dist(e,o)-foe[e.k].r
    if(near>r)continue
    const threat=s.arena?Math.hypot(e.x,e.y):e.y
    let score=near+.2*threat
    if(priority==='armor'&&heavy(e))score-=15
    if(priority==='leak')score=.25*near+threat-(foe[e.k].air?2:0)
    if(score<bestScore){bestScore=score;best=e}
  }
  return best
}
function shard(s,o,to,base,power,kind='shard'){
  const a=typeof to==='number'?to:Math.atan2(to.x-o.x,to.y-o.y)
  s.shots.push({kind,base,x:o.x,y:o.y,z:.51,dx:sin(a)*11,dy:cos(a)*11,dz:0,
    time:0,ttl:.42,travel:.24,power,hit:o.id?[o.id]:[]})
}
function hit(s,e,amount,source,kind){
  if(e.hp<=0)return
  const a=foe[e.k]
  let damage=amount
  if(s.scouted&&e.age<3.5)damage*=1.15
  if(e.slow>0&&has(s,'frost')){damage*=1.32;markGift(s,'frost')}
  if(e.blocked&&has(s,'hedge')&&(kind==='bolt'||kind==='blade')){damage*=1.4;markGift(s,'hedge')}
  if(e.k!=='ward'&&s.guards){
    const guard=s.guards.find(g=>g.hp>0&&dist(g,e)<2.52)
    if(guard){
      if(guard.flash<=0)trace(s,e,guard,'violet')
      hit(s,guard,damage*.32,source,'guard')
      damage*=.68
    }
  }
  if(e.trait==='armor'&&kind!=='bolt'&&kind!=='rod')damage*=.65
  const before=e.barrier
  if(before>0)damage=breakShield(s,e,damage,kind)
  const dealt=Math.min(e.hp,damage)+(before-e.barrier)
  if(source?.stats)source.stats.damage+=dealt
  s.record.damage+=Math.round(dealt)
  s.record.bestHit=Math.max(s.record.bestHit,Math.round(dealt))
  e.hp-=damage
  if(e.hp>0){
    if(e.flash<=0){
      e.flash=.082
      burst(s,e,'glow',2,.56)
    }
    return
  }
  if(source?.stats){
    source.stats.kills++
    if(kind==='rod')source.stats.rodKills++
  }
  s.record.kills++
  if(s.arena&&dist(e,core)>=interceptRadius){
    s.outerKills++
    if(!s.info.final&&(s.outerKills===6||s.outerKills===12))note(s,e,'外圈截击 +'+(s.info.short?2:1))
  }
  const big=a.heavy||e.k==='split', color=big||e.k==='ward'?'violet':'lime'
  soundEvent(s,a.boss?'collapse':big?'break':'hit')
  burst(s,e,color,a.boss?44:big?18:7,a.boss?2.1:big?1.35:.88)
  if(a.boss){ring(s,e,4.5,'white',.8);s.trialDown=true}
  gainCharge(s,e)
  if(e.k==='split'){
    for(const j of [-1,1])escort(s,e,'seed',j*.38,.13)
    if(has(s,'bloom'))for(const u of s.units)u.cd=0
  }
  if(kind==='blade'&&has(s,'grind')){
    markGift(s,'grind')
    for(let j=0;j<3;j++)shard(s,e,s.t*2+j*TAU/3,source,11)
  }
}

function moveHero(s){
  const h=s.hero,dx=h.tx-h.x,dy=h.ty-h.y,d=Math.hypot(dx,dy)
  const step=(has(s,'jump')?7.4:5.4)*dt
  h.wave=Math.max(0,h.wave-dt)
  h.jump=Math.max(0,h.jump-dt)
  h.cd-=dt
  h.move=mix(h.move,d>.015?1:0,.24)
  if(d>.0001){
    h.walk+=Math.min(d,step)*5.2
    h.x+=dx*Math.min(1,step/d)
    h.y+=dy*Math.min(1,step/d)
    h.aim=Math.atan2(dx,dy)
    if(d<=step&&h.manual&&has(s,'jump')&&h.jump<=0){
      markGift(s,'jump')
      h.jump=5
      ring(s,h,2.5,formations[s.origin].color)
      for(const e of s.enemies.slice())if(dist(e,h)<2.5){
        hit(s,e,32,null,'jump');slow(e,1.25,.5)
      }
      soundEvent(s,'bell')
    }
  }
  if(h.cd<=0) {
    const e=closest(s,h,3.7,'leak')
    if(e){
      if(d<.04)h.aim=Math.atan2(e.x-h.x,e.y-h.y)
      dart(s,h,e,false,0,'pilot')
      h.cd=.62
    }
  }
}
function dart(s,o,e,rail,offset=0,kind='dart'){
  const a=Math.atan2(e.x-o.x,e.y-o.y)+offset
  const speed=rail?19:13
  const side=rail?(o.barrel?1:-1)*.2:0
  const x=o.x+cos(a)*side,y=o.y-sin(a)*side,z=rail?1.91+(o.l-1)*.33:kind==='pilot'?.93:.58
  const base=rail?o:o.base
  const power=rail?(6+o.l*3.6)*(branch(o,2)?.77:1):kind==='pilot'?6:3+o.base.l*1.85
  const travel=Math.max(.04,dist(o,e)/speed)
  s.shots.push({kind:rail?'bolt':kind,base,x,y,z,dx:speed*sin(a),dy:speed*cos(a),
    dz:(.46-z)/travel,ttl:rail?.57:.52,travel,time:0,hit:[],target:e,power})
}
function strikeBell(s,t,echo=false){
  const r=rangeOf(t)
  t.kick=.45
  ring(s,t,r,echo?'blue':'white')
  soundEvent(s,'bell')
  const power=(10+t.l*7)*(echo?.75:1)
  let count=0
  for(const m of s.enemies.slice())if(m.hp>0&&dist(m,t)<r+foe[m.k].r){
    count++
    slow(m,1.37,.36+.12*t.l)
    if(branch(t,1)&&!foe[m.k].air)m.push=Math.max(m.push,foe[m.k].boss?.07:.52)
    hit(s,m,power,t,'bell')
  }
  if(count>=3&&has(s,'echo')){
    let best=null,near=Infinity
    for(const u of s.towers)if((u.k==='saw'||u.k==='rail')&&dist(t,u)<near){
      near=dist(t,u);best=u
    }
    if(best){markGift(s,'echo');best.cd-=.85;trace(s,t,best,'blue')}
  }
  if(!echo&&branch(t,2))t.echo=.61
}
function bladeCount(t){return t.l+2}
function bladePos(t,index){
  const a=t.angle+index*TAU/bladeCount(t)
  return {x:t.x+cos(a)*1.45,y:t.y+sin(a)*1.45}
}
function volley(s,t,e){
  const spin=branch(t,2),count=bladeCount(t)
  const d=Math.max(.2,dist(t,e)),u=(e.x-t.x)/d,v=(e.y-t.y)/d
  for(let i=0;i<count;i++){
    const o=bladePos(t,i),offset=i-(count-1)/2
    const tx=e.x+u*(spin?.1:.8)+v*offset*.53,ty=e.y+v*(spin?.1:.8)-u*offset*.53
    s.shots.push({kind:'blade',base:t,slot:i,...o,z:.54,start:o,tx,ty,
      phase:'away',age:-i*.046,duration:.53+.026*d,hit:[],power:9+t.l*2.4+(spin?1:0),
      angle:Math.atan2(tx-o.x,ty-o.y),air:0,spin,turn:0})
  }
  t.cd=2.15-.15*t.l
  soundEvent(s,'saw')
}
function energized(s,t){
  return s.origin==='forge'&&t.k==='rail'&&t.disable<=0&&dist(s.hero,t)<3.6
}
// Only score crowd density on reload. The landing point stays fixed through
// flight, so holding a group at a wall matters and fast targets can escape.
function lob(s,t){
  const targets=s.enemies.filter(e=>{
    if(e.hp<=0||foe[e.k].air)return false
    const d=dist(e,t)
    return d>=types.mortar.minRange&&d<=rangeOf(t)
  })
  if(!targets.length){t.cd=.12;return}
  let best,score=-Infinity
  for(const e of targets){
    let n=(e.blocked?.5:0)-dist(e,core)*.015
    for(const other of targets)if(dist(e,other)<1.91)n++
    if(n>score){best=e;score=n}
  }
  const d=dist(t,best),travel=.58+d*.024
  const lead=best.blocked||best.stun>0?0:foe[best.k].speed*travel*.69
  t.aim=Math.atan2(best.x-t.x,best.y-t.y)
  t.kick=.33;t.cd=2.78-.24*t.l
  s.shots.push({kind:'shell',base:t,x:t.x,y:t.y,z:2.12,ox:t.x,oy:t.y,time:0,travel,
    tx:best.x-lead*sin(best.heading),ty:best.y-lead*cos(best.heading),
    power:[32,49,68][t.l-1],radius:branch(t,1)?2.41:1.77})
  soundEvent(s,'launch')
}
function fall(s,p){
  p.time+=dt
  const u=clamp(p.time/p.travel)
  p.x=mix(p.ox,p.tx,u);p.y=mix(p.oy,p.ty,u)
  p.z=(p.secondary?.28:2.12)*(1-u)+.18*u+(p.secondary?4.9:13.6)*u*(1-u)
  if(u<1)return true
  const t=p.base,stunHit=branch(t,1)
  ring(s,p,p.radius,p.secondary?'lime':stunHit?'blue':'white',.33)
  burst(s,p,'white',p.secondary?3:8,.91)
  soundEvent(s,'thump')
  for(const e of s.enemies.slice()){
    if(e.hp<=0||foe[e.k].air||dist(e,p)>p.radius+foe[e.k].r)continue
    if(stunHit)stun(e,.72)
    hit(s,e,p.power,t,'shell')
  }
  if(branch(t,2)&&!p.secondary)for(let i=0;i<3;i++){
    const a=t.aim+TAU*i/3
    s.shots.push({...p,time:0,secondary:true,ox:p.x,oy:p.y,tx:p.x+1.36*sin(a),ty:p.y+1.36*cos(a),
      travel:.39,z:.24,power:26,radius:1.17})
  }
  return false
}
function fire(s,t){
  t.kick=Math.max(0,t.kick-dt)
  t.flash=Math.max(0,t.flash-dt)
  t.disable=Math.max(0,t.disable-dt)
  if(t.k==='wall'){
    if(t.volleyAt!=null&&(s.wait>.08||!s.shots.some(p=>p.kind==='rod'&&p.base===t))){
      const kills=t.stats.rodKills-t.volleyStart
      if(kills>=2)note(s,t,'齐射击破 '+kills)
      t.volleyAt=null
    }
    if(t.reviveIn>0 && (t.reviveIn-=dt)<=0){
      t.spent=false;t.hp=t.max*.56;t.erect=s.t;soundEvent(s,'charge')
    }
    return
  }
  if(t.disable>0)return
  t.angle+=dt*2.65
  if(t.k==='pod'||t.k==='well')return
  const boost=energized(s,t)
  if(boost&&!t.boost&&s.hero.manual){
    trace(s,s.hero,t,'violet')
    ring(s,t,.89,'violet')
  }
  t.boost=boost
  const speed=(s.heat>0?1.3:1)*(boost?1.28:1)
  t.cd-=dt*speed
  if(t.k==='mortar'){
    if(t.cd<=0)lob(s,t)
    return
  }
  if(t.echo>0&&(t.echo-=dt)<=0)strikeBell(s,t,true)
  const e=closest(s,t,rangeOf(t),t.k==='rail'?'armor':'near')
  if(e)t.aim=Math.atan2(e.x-t.x,e.y-t.y)
  if(!e||t.cd>0)return
  if(t.k==='saw'){
    // A detoured blade actually remains out of circulation until it gets back.
    if(!s.shots.some(p=>p.kind==='blade'&&p.base===t))volley(s,t,e)
  }else if(t.k==='rail'){
    t.barrel=1-t.barrel;t.kick=.155
    if(branch(t,2)){
      dart(s,t,e,true,-.065);dart(s,t,e,true,.065)
    }else dart(s,t,e,true)
    t.cd=.336-.043*t.l
    soundEvent(s,'tap')
  }else if(t.k==='bell'){
    t.cd=2.24-.18*t.l
    strikeBell(s,t)
  }
}
function wakeHusks(s){
  const h=s.hero
  for(let i=s.husks.length-1;i>=0;i--){
    const a=s.husks[i]
    if(h.manual&&dist(h,a)<1.36){
      s.husks.splice(i,1)
      const base={k:'pod',x:h.x,y:h.y,l:2,path:0,disable:0,stats:statsFor()}
      s.units.push({base,guest:true,x:a.x,y:a.y,slot:s.record.tamed*2.4+.65,r:1.28,open:1,cd:0,
        aim:0,flash:.32,rank:0,target:null})
      s.record.tamed++
      ring(s,a,1.4,'lime')
      burst(s,a,'white',8)
      note(s,a,'花瓣兵 +1')
      soundEvent(s,'gift')
    }else if((a.left-=dt)<=0){
      s.husks.splice(i,1)
      const n=4+Math.floor(s.info.day/2)
      for(let j=0;j<n;j++){
        const theta=TAU*j/n
        const unit=addEnemy(s,'seed',a.x+.67*cos(theta),a.y+.67*sin(theta))
        unit.entry=.19
      }
      ring(s,a,1.5,'violet')
      burst(s,a,'grape',10)
      soundEvent(s,'break')
    }
  }
}
function patrol(s,u){
  const t=u.base
  if(u.guest){t.x=s.hero.x;t.y=s.hero.y}
  if(t.disable>0){u.open=Math.max(0,u.open-dt*3);return}
  const e=closest(s,u,4.75,'leak')||closest(s,t,7.45,'leak')
  u.flash-=dt;u.cd-=dt*(s.heat>0?1.3:1)
  const off=relative(facing(t),sin(u.slot)*u.r,e?cos(u.slot)*.65:cos(u.slot)*u.r+.77)
  const tx=(e?mix(t.x,e.x,.53):t.x)+off.x
  const ty=(e?mix(t.y,e.y,.51):t.y)+off.y
  const f=Math.min(1,dt*2.65/Math.max(.08,Math.hypot(tx-u.x,ty-u.y)))
  u.x=mix(u.x,tx,f);u.y=mix(u.y,ty,f)
  const active=e&&dist(u,e)<4.76
  u.open=clamp(u.open+(active?3.7:-2.7)*dt)
  if(active)u.aim=Math.atan2(e.x-u.x,e.y-u.y)
  if(active&&u.open>=.93&&u.cd<=0){
    u.cd=.54-.044*t.l;u.flash=.115
    dart(s,u,e,false)
    soundEvent(s,'tap')
  }
}
function turnBlade(s,p){
  const h=s.hero
  p.phase=h.manual?'catch':'back'
  p.start={x:p.x,y:p.y}
  p.tx=h.x;p.ty=h.y
  p.age=0;p.hit=[]
  p.duration=h.manual?Math.max(.17,dist(p,h)/10.4):.58
  p.guided=h.manual
  if(branch(p.base,1))p.power*=2
  if(h.manual&&s.origin==='arc')p.power*=1.35
}
function catchBlade(s,p){
  const h=s.hero
  p.phase='back'
  p.start={x:p.x,y:p.y}
  p.age=0;p.duration=Math.max(.26,dist(p,p.base)/10.4)
  h.wave=.34
  s.record.catches++
  ring(s,p,.71,'blue',.22)
  soundEvent(s,'catch')
  if(has(s,'relay')){
    markGift(s,'relay')
    const local=s.enemies.filter(e=>e.hp>0&&dist(e,p)<4.5).sort((a,b)=>dist(a,p)-dist(b,p))
    for(const e of local.slice(0,3))shard(s,p,e,p.base,7,'thread')
  }
}
// The catch point is fixed at departure. Moving the pilot again never traps a blade.
function flyBlade(s,p) {
  const t=p.base
  p.age+=dt
  if(p.age<0)return true
  if(p.phase==='spin'){
    const a=TAU*(p.slot/bladeCount(t)+p.age*1.74)
    p.x=p.tx+cos(a)*.79;p.y=p.ty+sin(a)*.79
    p.air=.32
    if(p.age>p.turn*.34){p.turn++;p.hit=[]}
    if(p.age>.89)turnBlade(s,p)
    return true
  }
  const f=clamp(p.age/p.duration)
  const away=p.phase==='away'
  const dest=p.phase==='back'?bladePos(t,p.slot):{x:p.tx,y:p.ty}
  const a=sin(f*Math.PI)
  const k=away?1-(1-f)*(1-f):f
  p.x=mix(p.start.x,dest.x,k)+cos(p.angle)*a*(away?.6:-.55)
  p.y=mix(p.start.y,dest.y,k)-sin(p.angle)*a*(away?.6:-.55)
  p.air=1.17*a
  if(f===1){
    if(away){
      if(p.spin){p.phase='spin';p.age=0}
      else turnBlade(s,p)
    }else if(p.phase==='catch')catchBlade(s,p)
    else return false
  }
  if(Math.floor(s.t*60)%4===0)burst(s,p,'glow',1,.44)
  return true
}
function flight(s,p){
  if(p.kind==='shell')return fall(s,p)
  const blade=p.kind==='blade'
  if(blade){
    if(!flyBlade(s,p))return false
  }else{
    p.time+=dt
    if(p.time>p.ttl)return false
    if(p.target?.hp>0&&(p.kind==='dart'||p.kind==='pilot')){
      const d=Math.max(.01,dist(p,p.target))
      p.dx=13*(p.target.x-p.x)/d;p.dy=13*(p.target.y-p.y)/d
    }
    const x=p.x,y=p.y
    p.x+=p.dx*dt;p.y+=p.dy*dt;p.z=Math.max(.38,p.z+(p.dz||0)*dt)
    if(p.kind==='bolt'&&!p.magnet&&has(s,'magnet')){
      for(const w of s.walls){
        const side=facing(w).x!==0
        if(w.hp<=0||(side?(p.x-w.x)*(x-w.x):(p.y-w.y)*(y-w.y))>0||
          Math.abs(side?w.y-p.y:w.x-p.x)>=sizeOf('wall',w.l)[0])continue
        markGift(s,'magnet')
        p.magnet=true;p.power*=1.55
        burst(s,p,'blue',3,.42)
        break
      }
    }
  }
  for(const e of s.enemies){
    if(e.hp<=0||p.hit.includes(e.id))continue
    const r=foe[e.k].r+(blade?.29:p.kind==='rod'?.23:p.magnet?.25:.128)
    const half=heavy(e)&&e.k!=='ram'&&e.k!=='siege'&&e.k!=='prism'?(foe[e.k].boss?.86:.67):0
    const side=s.arena&&half&&facing(e).x
    const x=Math.max(0,Math.abs(e.x-p.x)-(side?0:half))
    const y=Math.max(0,Math.abs(e.y-p.y)-(side?half:0))
    if(x*x+y*y>r*r)continue
    let power=p.power*(p.kind==='bolt'?Math.max(.6,1-p.hit.length*.16):1)
    if(p.kind==='bolt'&&heavy(e)){
      power*=1+.07*p.base.l
      if(branch(p.base,1)){power*=1.25;stun(e,.064)}
      if(has(s,'quiver')){
        const next=closest(s,e,4,'near',e.id)
        if(next){markGift(s,'quiver');shard(s,e,next,p.base,power*.64,'thread')}
      }
    }
    if(blade&&(p.phase==='catch'||p.phase==='back')&&has(s,'reel')){
      markGift(s,'reel')
      slow(e,1.12,.38)
      if(p.guided)e.push=Math.max(e.push,foe[e.k].boss?.04:.3)
    }
    hit(s,e,power,p.base,p.kind)
    if(p.kind==='dart'||p.kind==='pilot'){
      if(p.base&&branch(p.base,2)){
        const next=closest(s,e,2.4,'near',e.id)
        if(next)shard(s,e,next,p.base,power*.77,'thread')
      }
      return false
    }
    if(p.kind==='thread')return false
    p.hit.push(e.id)
  }
  return true
}

function bossAction(s,e) {
  if(e.k==='crown'&&e.hp<e.max*.54&&e.tier===0){
    e.tier=1
    for(let j=-1;j<=1;j++)escort(s,e,'bud',j*.84,1.2)
    soundEvent(s,'alarm')
  }
  if(!foe[e.k].boss)return
  if(e.k==='nest'){
    if(e.hp<e.max*(1-(e.tier+1)*.22)&&e.tier<4){
      e.tier++
      ring(s,e,2.4,'violet')
      for(let j=0;j<5;j++){
        const angle=j*TAU/5
        escort(s,e,'seed',1.3*cos(angle),.54+sin(angle))
      }
      soundEvent(s,'alarm')
    }
  }else if(e.k==='gale'){
    if(e.age>e.next){
      e.next+=4.2
      ring(s,e,4.6,'violet')
      const towers=s.towers.filter(t=>t.k!=='wall'&&t.k!=='well'&&dist(t,e)<5)
      towers.sort((a,b)=>dist(a,e)-dist(b,e))
      if(towers[0]){
        towers[0].disable=1.7
        trace(s,e,towers[0],'violet')
      }
      for(const x of [-1,1])escort(s,e,'wing',1.2*x,.6)
      soundEvent(s,'alarm')
    }
  }else if(e.k==='king'&&e.hp<e.max*.55&&e.tier===0){
    e.tier=1
    ring(s,e,3.25,'violet')
    for(const w of s.walls)if(w.hp>0&&dist(e,w)<3.25)breakWall(s,w)
    soundEvent(s,'alarm')
  }
}
function saplings(s,e){
  const near=s.arena?dist(e,core):e.y
  if(near>3.8||near<1.7||foe[e.k].air||!has(s,'seedbed'))return
  if(s.roots.some(t=>t.hp>0&&dist(t,e)<2.2))return
  const parent=s.pods.find(t=>t.roots>0&&t.disable<=0)
  if(parent){
    markGift(s,'seedbed')
    parent.roots--
    const face=s.arena?quadrant(e.x,e.y):'front',f=fronts[face]
    const root={face,x:e.x-f.x*.43,y:e.y-f.y*.43,hp:23,max:23,root:true,erect:s.t-1,l:1,k:'wall',stats:parent.stats}
    s.roots.push(root)
    ring(s,root,.86,'lime')
  }
}
function reachCore(s,e) {
  const a=foe[e.k]
  if(s.pulse){
    markGift(s,'tide')
    s.pulse=false
    ring(s,core,4.45,'blue')
    for(const u of s.enemies.slice())if(dist(u,core)<4.45){
      u.push=foe[u.k].boss?.33:1.42
      stun(u,.82)
      hit(s,u,43,null,'pulse')
    }
    soundEvent(s,'bell')
    return
  }
  if(e.hp<=0)return
  e.hp=0
  hurtCore(s,e)
  burst(s,e,'blue',10)
}
function hurtCore(s,e,ranged=false){
  const a=foe[e.k]
  const shielded=s.shield>0&&!a.boss
  const damage=Math.max(0,e.impact-(shielded?2:0))
  if(shielded){
    s.shield--
    markGift(s,'shell',e.impact-damage)
    s.record.saved+=e.impact-damage
    ring(s,core,1.8,'white')
  }
  if(damage){
    const taken=Math.min(damage,s.hp)
    s.impacts.push({k:e.k,lane:e.lane,ranged,frame:Math.round(s.t/dt),damage:taken})
    s.hp=Math.max(0,s.hp-damage)
    s.leakMap[e.lane]+=damage
    s.breaches++
    s.pain=.4
    soundEvent(s,'hurt')
    note(s,core,'−'+taken)
  }
}
function siegeShot(s,e){
  // A wall can physically cover the core even if it stood behind the firing line.
  const f=facing(e),d=dist(e,core)
  let wall,nearest=0
  for(const w of s.walls){
    if(w.hp<=0||facing(w)!==f||s.t<w.erect+.69)continue
    const depth=w.x*f.x+w.y*f.y
    if(depth<=nearest||depth>d||Math.abs(w.x*f.y-w.y*f.x)>sizeOf('wall',w.l)[0])continue
    nearest=depth;wall=w
  }
  const end=wall?{x:f.x*nearest,y:f.y*nearest}:core
  trace(s,e,end,'violet')
  soundEvent(s,'thump')
  ring(s,end,1.48,'violet',.33)
  if(!wall)return hurtCore(s,e,true)
  wall.stats.blocks++
  wall.hp=Math.max(0,wall.hp-84)
  if(!wall.hp)breakWall(s,wall)
  note(s,end,'挡下投矛')
}
function march(s,e){
  const a=foe[e.k]
  e.age+=dt
  e.slow-=dt;e.stun-=dt;e.flash-=dt;e.entry=Math.max(0,e.entry-dt)
  if(e.hp<=0)return
  if(a.boss||e.k==='crown')bossAction(s,e)
  if(e.k==='mender')mend(s,e)
  const f=facing(e),depth=e.x*f.x+e.y*f.y,side=e.x*f.y-e.y*f.x
  if(e.k==='dart'&&depth<6.7&&e.spike===0&&e.slow<=0){
    e.spike=1
    burst(s,e,'light',6,.66)
  }
  for(const z of s.zones)if(dist(e,z)<z.r)slow(e,.12,.66)
  if(e.push>0){
    const step=Math.min(e.push,dt*3.9)
    const radius=s.arena?dist(e,core):0
    e.x+=radius?step*e.x/radius:0
    e.y+=radius?step*e.y/radius:step
    e.push-=step
    e.blocked=false
    return
  }
  if(!a.air){
    saplings(s,e)
    if(s.walls.some(w=>stopWall(s,w,e))||s.roots.some(w=>stopWall(s,w,e)))return
  }
  e.blocked=false
  if(e.stun>0)return
  if(e.k==='siege'&&!e.charged&&depth<=11.65){
    e.windup=(e.windup||0)+dt*(e.slow>0?1-e.ice:1)
    if(e.windup<4)return
    e.charged=true;e.windup=0
    siegeShot(s,e)
  }
  const speed=strideSpeed(e)
  let angle=depth>5.45?0:Math.atan2(-side,depth)
  if(e.k==='wing'&&depth>4)angle=.43*sin(e.age*3.7+e.id)
  // Walk small foes around a plinth. Walls remain the only blocking buildings.
  if(!a.air&&!a.heavy&&depth>2.1){
    for(const t of s.towers){
      if(t.k==='wall')continue
      const dx=side-(t.x*f.y-t.y*f.x),dy=depth-(t.x*f.x+t.y*f.y)
      if(dy<-.16||dy>1.56||Math.abs(dx)>1.05)continue
      angle=mix(angle,(dx>=0?1:-1)*1.09,clamp((1.08-Math.abs(dx))*1.22))
    }
  }
  const step=dt*speed
  const across=step*sin(angle),inward=step*cos(angle)
  e.x+=across*f.y-inward*f.x
  e.y-=across*f.x+inward*f.y
  e.roll+=step/a.r
  e.heading=s.arena?f.a-angle:angle
  if(dist(e,core)<.75+a.r)reachCore(s,e)
}
function endWave(s,won){
  const r=s.info
  const well=s.wells.reduce((n,t)=>n+wellYield(t),0)
  const bounty=s.overrun&&!s.breaches?(r.short?3:1):0
  const interest=has(s,'bank')?Math.min(2,Math.floor(s.money/8)):0
  const intercept=won&&!r.final?Math.min(2,Math.floor(s.outerKills/6))*(r.short?2:1):0
  const parts=won&&!r.final?moneyFor(s.mode,s.index,s.arena)+well+bounty+interest+intercept:0
  const star=s.towers.slice().sort((a,b)=>b.stats.damage-a.stats.damage)[0]
  const lane=Object.keys(s.leakMap).sort((a,b)=>s.leakMap[b]-s.leakMap[a])[0]
  const lostHp=s.impacts.reduce((n,impact)=>n+impact.damage,0)
  s.report={
    intercept,outerKills:s.outerKills,risk:s.overrun,absorbed:s.record.saved-s.waveStart.saved,healed:s.hp+lostHp-s.waveStart.hp,
    frames:Math.round(s.t/dt),impacts:s.impacts.slice(),
    rows:s.towers.map(t=>({k:t.k,l:t.l,path:t.path,x:t.x,y:t.y,damage:Math.round(t.stats.damage),
      kills:t.stats.kills,blocks:t.stats.blocks,volleys:t.stats.volleys,rodKills:t.stats.rodKills,bursts:t.stats.bursts,
      yield:t.k==='well'?wellYield(t):0})),
    index:s.index,killed:s.record.kills-s.waveStart.kills,leaks:s.breaches,lostHp,
    lane:s.breaches?lane:'',tamed:s.record.tamed-s.waveStart.tamed,catches:s.record.catches-s.waveStart.catches,parts,well,bounty,
    star:star?.stats.damage?star.k:'',blocks:s.towers.reduce((n,t)=>n+t.stats.blocks,0)
  }
  s.record.seconds+=s.t
  if(!won){
    s.phase='lost'
    soundEvent(s,'lost')
    return
  }
  s.record.repelled++
  if(s.breaches===0)s.record.perfect++
  if(s.overrun)s.record.extra++
  if(r.final){
    s.phase='won'
    soundEvent(s,'won')
    return
  }
  s.money+=parts;s.record.parts+=parts
  if(interest)markGift(s,'bank',interest)
  if(has(s,'repair')&&s.hp<s.maxHp){s.hp++;markGift(s,'repair')}
  s.index++
  s.phase=r.night?'gift':'plan'
  s.overrun=false;s.repaired=false
  prepare(s)
  soundEvent(s,r.night?'night':'win')
}
function tick(s) {
  if(s.phase!=='fight')return
  s.t+=dt
  s.pain=Math.max(0,s.pain-dt)
  s.heat=Math.max(0,s.heat-dt)
  if(s.queue.length&&s.queue[0].at<=s.t){
    const rows={}
    while(s.queue.length&&s.queue[0].at<=s.t)spawnPack(s,s.queue.shift(),rows)
    if(has(s,'overdrive')){s.heat=1.5;markGift(s,'overdrive')}
    if(s.enemies.some(e=>foe[e.k].boss&&e.age===0))soundEvent(s,'alarm')
  }
  s.guards=s.enemies.filter(e=>e.k==='ward')
  for(const e of s.enemies){
    march(s,e)
    if(s.hp<=0){endWave(s,false);return}
  }
  moveHero(s)
  if(s.husks.length)wakeHusks(s)
  for(const t of s.towers)fire(s,t)
  for(const u of s.units)patrol(s,u)
  // Process the original shots once. On-hit projectiles start on the next tick.
  const live=s.shots
  s.shots=[]
  for(const shot of live)if(flight(s,shot))s.shots.push(shot)
  s.enemies=s.enemies.filter(e=>e.hp>0)
  if(s.roots.length)s.roots=s.roots.filter(t=>t.hp>0)
  if(s.zones.length)s.zones=s.zones.filter(z=>(z.left-=dt)>0)
  if(s.fx.length)s.fx=s.fx.filter(p=>(p.age+=dt)<p.life)
  if(!s.enemies.length&&!s.queue.length&&!s.husks.length&&(s.wait+=dt)>.91)endWave(s,true)
}
