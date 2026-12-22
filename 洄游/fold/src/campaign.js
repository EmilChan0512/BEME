'use strict'

const maxHP = 18
const sizeOf = (k,l=1) => k==='wall' ? [1.87+.25*(l-1),.42] : [.78,.78]
// A front's normal points out of the arena. Its local x-axis runs along the wall.
const fieldRadius=14, postRadius=15, interceptRadius=8
const laneName={front:'正面',back:'后方',left:'左翼',mid:'中路',right:'右翼'}
const fronts={
  front:{x:0,y:1,a:0},right:{x:1,y:0,a:TAU/4},
  back:{x:0,y:-1,a:TAU/2},left:{x:-1,y:0,a:-TAU/4}
}
const quadrant=(x,y)=>Math.abs(x)>Math.abs(y)?x<0?'left':'right':y<0?'back':'front'
const relative=(f,dx,dy)=>({x:f.y*dx+f.x*dy,y:-f.x*dx+f.y*dy})
const facing=t=>fronts[t.face]||fronts.front
function bounds(s,k,l,x,y){
  const dims=sizeOf(k,l)
  return s.arena&&k==='wall'&&Math.abs(x)>Math.abs(y)?dims.reverse():dims
}
const fee = (k,l=1) => types[k].cost[l-1]
const invested = (k,l) => types[k].cost.slice(0,l).reduce((a,b)=>a+b,0)
const makeTower = (k,x,y,l=1,path=0) => ({k,x,y,l,path})
const has = (s,key) => s.owned.includes(key)
function markGift(s,k,n=1){
  if(n>0)s.record.uses[k]=(s.record.uses[k]||0)+n
}
const statsFor = () => ({kills:0,damage:0,blocks:0,volleys:0,rodKills:0,bursts:0})
const branch = (t,p) => t.l===3 && t.path===p
function rangeOf(t) {
  if(t.k==='mortar'&&t.l>1)return 13
  if(t.k==='bell'&&branch(t,1))return 4.1
  if(t.k==='well'&&branch(t,1))return 4.85
  return types[t.k].range
}
function layout(s) {
  const day=runInfo(s.mode,s.index).day
  const cap=s.arena?10+(day-1)+2*s.sites:7+Number(day>=3)+Number(day>=5)+s.sites
  return {
    cap,expandFee:s.arena?3+s.sites:4+2*s.sites,canExpand:s.sites<(s.arena?4:3),
    scoutFee:s.mode==='journey'?3:1,
    scouted:s.intel.includes(day),day
  }
}
function occupies(s,p,x,y,k,l){
  const [w,h]=bounds(s,k,l,x,y)
  return Math.abs(p.x-x)<w+.36&&Math.abs(p.y-y)<h+.36
}
function canStation(s,x,y){
  return Number.isFinite(x)&&Number.isFinite(y)&&(s.arena?Math.hypot(x,y)<=postRadius:Math.abs(x)<=5.45&&y>=.12&&y<=9.65)&&Math.hypot(x,y)>=1.68&&
    !s.towers.some(t=>occupies(s,{x,y},t.x,t.y,t.k,t.l))
}
function station(s,x,y){
  if(s.phase!=='plan')return false
  if(x===null&&y===null){
    if(!s.rally)return false
    s.rally=null
  }else{
    if(!canStation(s,x,y))return false
    s.rally={x,y}
  }
  prepare(s)
  return true
}
function room(s,x,y,k,skip=-1,l=1){
  if(!Object.hasOwn(types,k)||!Number.isFinite(x)||!Number.isFinite(y))return false
  const [w,h]=bounds(s,k,l,x,y)
  if(s.rally&&occupies(s,s.rally,x,y,k,l))return false
  if(s.arena){
    if(Math.hypot(x,y)<2||Math.hypot(x,y)>fieldRadius-sizeOf(k,l)[0]||Math.abs(x)<w+.85&&Math.abs(y)<h+.85)return false
  }else if(Math.abs(x)+w>6.25||y<.2||y>7.95||Math.hypot(x,y)<2||Math.abs(x)<w+.85&&y<1.55)return false
  return s.towers.every((t,i)=>{
    const [a,b]=bounds(s,t.k,t.l,t.x,t.y)
    return i===skip || Math.abs(t.x-x)>=w+a+.13 || Math.abs(t.y-y)>=h+b+.16
  })
}
const legacyFee=3
function newRun({seed=1,mode='journey',origin='arc',danger=false,inherited='',arena=true}={}){
  if(typeof inherited!=='string'||!Object.hasOwn(gifts,inherited))inherited=''
  const start=formations[origin]
  const s={
    seed:seed>>>0, arena, mode, origin, danger, index:0, phase:'plan', hp:maxHP, maxHp:maxHP, money:start.parts-(inherited?legacyFee:0),
    retries:danger?0:mode==='journey'?3:1, sites:0, intel:[], inherited, owned:inherited?[inherited]:[], overrun:false, repaired:false,
    towers:start.start.map(([k,x,y])=>makeTower(k,x,y)),
    record:{uses:{},kills:0,damage:0,saved:0,seconds:0,perfect:0,repelled:0,tamed:0,catches:0,walls:0,extra:0,parts:0,seen:[],bestHit:0},
    report:null,rally:null
  }
  prepare(s)
  return s
}
// Build actions are atomic. The UI checkpoints only successful changes.
function build(s,x,y,k){
  if(s.phase!=='plan'||s.towers.length>=layout(s).cap||!room(s,x,y,k)||s.money<fee(k))return false
  if(k==='well' && s.towers.filter(t=>t.k==='well').length>=2)return false
  s.money-=fee(k)
  s.towers.push(makeTower(k,x,y))
  resetTowers(s)
  return true
}
function move(s,i,x,y) {
  const t=s.towers[i]
  if(s.phase!=='plan'||!t||!room(s,x,y,t.k,i,t.l))return false
  Object.assign(t,{x,y})
  resetTowers(s)
  return true
}
function sell(s,i){
  if(s.phase!=='plan'||!s.towers[i])return false
  const [t]=s.towers.splice(i,1)
  s.money+=invested(t.k,t.l)
  resetTowers(s)
  return true
}
function upgrade(s,i,path=0){
  const t=s.towers[i]
  if(s.phase!=='plan'||!t||t.l>=3||s.money<fee(t.k,t.l+1))return false
  if(t.l===1?path!==0:![1,2].includes(path))return false
  if(!room(s,t.x,t.y,t.k,i,t.l+1))return false
  s.money-=fee(t.k,++t.l)
  t.path=path
  resetTowers(s)
  return true
}
function repair(s){
  if(s.phase!=='plan'||s.hp===s.maxHp||s.money<3||s.repaired)return false
  s.money-=3
  s.hp=Math.min(s.hp+3,s.maxHp)
  s.repaired=true
  return true
}
function expand(s){
  const {canExpand,expandFee}=layout(s)
  if(s.phase!=='plan'||!canExpand||s.money<expandFee)return false
  s.money-=expandFee
  s.sites++
  return true
}
function scout(s){
  const {day,scoutFee,scouted}=layout(s)
  if(s.phase!=='plan'||scouted||s.money<scoutFee)return false
  s.money-=scoutFee
  s.intel.push(day)
  s.scouted=true
  return true
}
function risk(s) {
  if(s.phase!=='plan'||s.info.final)return false
  s.overrun=!s.overrun
  prepare(s)
  return true
}
function waveData(s){
  const packs=schedule(s.seed,s.mode,s.index)
  if(s.overrun){
    const {day,seconds,short}=runInfo(s.mode,s.index)
    const r=seeded(s.seed^(s.index+5993))
    const x=sample(r,[-3.7,3.7])
    const attack=day>=4?'ram':'drum'
    const n=short?2:3
    for(let i=0;i<n;i++){
      const at=Math.floor(seconds*(i+1)/(n+1))
      packs.push({at,k:attack,x:i%2?x:-x,n:day>=5?2:1,risk:true})
      packs.push({at:at+.68,k:day>=3?'dart':'bud',x:i%2?-x:x,n:day+6,risk:true})
    }
    packs.sort((a,b)=>a.at-b.at)
  }
  return s.arena?deployFronts(s,packs):packs
}
// Give each wave a primary attack and flanking parties. Packs that protect
// each other keep the same route. Extra risk packs never reroll existing ones.
function deployFronts(s,packs){
  const {day,chapter,short,seconds,night}=runInfo(s.mode,s.index)
  const rand=seeded(s.seed^Math.imul(35317,chapter+1))
  const flank=rand()<.5?'left':'right'
  const order=chapter===0?['front','left','right','back']:
    day===1?['front',flank,flank==='left'?'right':'left','back']:
    shuffle(rand,['front','right','back','left'])
  const count=day===1?3:4
  if(!chapter)packs.unshift({at:0,x:-3.45,k:'bud',n:3})
  const times=new Map()
  for(const p of packs){
    if(p.k==='husk'){p.lane=quadrant(p.x,p.y);continue}
    const offset=p.x
    let lane
    if(chapter===0){
      lane=p.at===0&&offset<0?'back':offset<0?'left':'front'
    }else if(p.risk||p.flank){
      lane=offset<0?'left':'right'
    }else{
      if(!times.has(p.at))times.set(p.at,{id:times.size,lines:new Map()})
      const {id,lines}=times.get(p.at)
      const main=id%count
      if(!lines.has(offset)){
        const shift=count===4?[0,2,1,3]:[0,1,2]
        lines.set(offset,order[(main+shift[lines.size])%count])
      }
      lane=lines.get(offset)
    }
    const f=fronts[lane]
    // Stagger approach lines without putting the convoy outside a wall's reach.
    const lateral=chapter===0?(p.at>0&&offset===0 ? .62 : 0):offset*(p.flank?.55:.38)
    const distance=p.flank?(short?14.45:15.1):chapter===0?15.5:16.3
    Object.assign(p,relative(f,lateral,distance),{lane})
  }
  if(day>=2){
    const waves=day>=4&&(night||day>=6)?2:1
    for(let i=0;i<waves;i++){
      const lane=order[(i*2+1)%4],f=fronts[lane]
      packs.push({lane,x:f.x*16.4,y:f.y*16.4,k:'siege',at:Math.round(seconds*(i ? .68 : .23)),n:1})
    }
    packs.sort((a,b)=>a.at-b.at)
  }
  diversifyPacks(s,packs)
  return packs
}
function choose(s,key){
  if(s.phase!=='gift'||!offer(s.seed,runInfo(s.mode,s.index).day,s.owned).includes(key))return false
  s.owned.push(key)
  if(key==='repair'){
    markGift(s,'repair',Math.min(3,s.maxHp-s.hp))
    s.hp=Math.min(s.maxHp,s.hp+3)
  }
  s.phase='plan'
  prepare(s)
  return true
}
function huskLanding(s,p){
  if(p.k!=='husk')return p
  // Keep the announced flank. A dense front may shift the landing toward its edge.
  let spot=p,best=-Infinity
  function consider(x,y){
    let gap=3
    for(const t of s.towers){
      const [w,h]=bounds(s,t.k,t.l,t.x,t.y)
      gap=Math.min(gap,Math.hypot(Math.max(0,Math.abs(t.x-x)-w),Math.max(0,Math.abs(t.y-y)-h)))
    }
    const score=Math.min(1.24,gap)*3.6-Math.hypot(x-p.x,y-p.y)*.42
    if(score>best){spot={...p,x,y};best=score}
  }
  consider(p.x,p.y)
  for(const x of [5.25,4.68,3.9,3.4,2.87])for(const y of [4.7,5.3,4.1,6.25,7.34,3.58,7.91]){
    consider(x*Math.sign(p.x),y)
  }
  return spot
}
function begin(s){
  if(s.phase!=='plan')return false
  s.checkpoint=serialize(s)
  s.waveStart.hp=s.hp
  s.waveStart.saved=s.record.saved
  s.queue=s.queue.map(p=>huskLanding(s,p))
  s.phase='fight'
  s.heat=has(s,'overdrive')?1.5:0
  if(s.heat)markGift(s,'overdrive')
  if(has(s,'bloom'))markGift(s,'bloom',s.pods.length)
  for(const e of s.enemies)trackType(s,e.k)
  s.sounds.push('go')
  return true
}
function retry(s,data=s.checkpoint){
  if(s.phase!=='lost'||!s.retries)return null
  const restored=deserialize(data)
  if(!restored||restored.phase!=='plan'||restored.index!==s.index||
    restored.seed!==s.seed||restored.arena!==s.arena||restored.mode!==s.mode||restored.origin!==s.origin||restored.danger!==s.danger||restored.inherited!==s.inherited)return null
  restored.retries=s.retries-1
  return restored
}
// Compact build snapshots deliberately exclude live pointers, VFX, input and shot queues.
function serialize(s){
  if(s.phase==='fight')return s.checkpoint
  const {seed,mode,origin,danger,index,phase,hp,money,retries,sites,intel,owned,overrun,repaired,record,report}=s
  const towers=s.towers.map(({k,x,y,l,path})=>makeTower(k,x,y,l,path))
  return JSON.stringify({v:version,arena:s.arena,seed,mode,origin,danger,index,phase,hp,money,retries,sites,intel,owned,
    overrun,repaired,towers,record,report,inherited:s.inherited,rally:s.rally||null,checkpoint:phase==='lost'?s.checkpoint:undefined})
}
const whole=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const count=n=>whole(n,0,1e9)
const oneOf=(a,accept)=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(accept)
function deserialize(raw){
  try{
    if(typeof raw!=='string'||raw.length>90000)return null
    const s=JSON.parse(raw)
    if(s.v!==version||!whole(s.seed,0,4294967295)||!['journey','rush'].includes(s.mode)||
      !Object.hasOwn(formations,s.origin)||typeof s.origin!=='string'||typeof s.danger!=='boolean'||
      !whole(s.index,0,s.mode==='journey'?27:6)||!['plan','gift','won','lost'].includes(s.phase))return null
    if(s.arena===undefined)s.arena=false
    if(typeof s.arena!=='boolean')return null
    const lanes=s.arena?Object.keys(fronts):['left','right','mid']
    const r=runInfo(s.mode,s.index)
    if(!whole(s.hp,s.phase==='lost'?0:1,maxHP)||!count(s.money)||!whole(s.sites,0,s.arena?4:3)||!whole(s.retries,0,3)||
      typeof s.overrun!=='boolean'||typeof s.repaired!=='boolean'||
      !oneOf(s.intel,d=>whole(d,1,r.day))||!oneOf(s.owned,k=>typeof k==='string'&&Object.hasOwn(gifts,k)))return null
    if(s.inherited===undefined)s.inherited=''
    if(s.inherited!==''&&s.owned[0]!==s.inherited)return null
    if(s.phase==='gift'&&(r.beat!==1||r.day<2||s.owned.length>r.day-1)||s.phase==='won'&&!r.final)return null
    if(!Array.isArray(s.towers)||s.towers.length>layout(s).cap||
      s.towers.filter(t=>t.k==='well').length>2||
      !s.towers.every((t,i)=>typeof t.k==='string'&&whole(t.l,1,3)&&
        (t.l===3?[1,2].includes(t.path):t.path===0)&&room(s,t.x,t.y,t.k,i,t.l)))return null
    for(const k of ['kills','saved','damage','perfect','repelled','catches','walls','extra','parts','bestHit']){
      if(!count(s.record[k]))return null
    }
    if(s.record.uses===undefined)s.record.uses={}
    if(!s.record.uses||Array.isArray(s.record.uses)||typeof s.record.uses!=='object'||
      !Object.entries(s.record.uses).every(([k,v])=>s.owned.includes(k)&&count(v)))return null
    if(s.record.tamed===undefined)s.record.tamed=0
    if(!count(s.record.tamed)||!Number.isFinite(s.record.seconds)||s.record.seconds<0||
      !oneOf(s.record.seen,k=>typeof k==='string'&&Object.hasOwn(foe,k)))return null
    if(s.report!==null){
      const m=s.report
      for(const k of ['index','leaks','lostHp','killed','parts','well','bounty','blocks','catches']){
        if(!count(m[k]))return null
      }
      if(['tamed','absorbed','healed','intercept','outerKills'].some(k=>m[k]!==undefined&&!count(m[k])))return null
      if(m.risk!==undefined&&typeof m.risk!=='boolean')return null
      if(m.rows!==undefined){
        if(!whole(m.frames,1,22000)||!Array.isArray(m.rows)||m.rows.length>(s.arena?24:12)||!m.rows.every(t=>
          typeof t.k==='string'&&Object.hasOwn(types,t.k)&&whole(t.l,1,3)&&
          (t.l===3?[1,2].includes(t.path):t.path===0)&&Number.isFinite(t.x)&&Number.isFinite(t.y)&&
          (s.arena?Math.hypot(t.x,t.y)<=fieldRadius:Math.abs(t.x)<=6.3&&t.y>=0&&t.y<=8)&&count(t.damage)&&count(t.kills)&&count(t.blocks)&&count(t.yield)&&
          (t.volleys===undefined||count(t.volleys))&&(t.bursts===undefined||count(t.bursts))&&
          (t.rodKills===undefined||whole(t.rodKills,0,t.kills))))return null
        if(!Array.isArray(m.impacts)||m.impacts.length>64||!m.impacts.every(a=>typeof a.k==='string'&&
          Object.hasOwn(foe,a.k)&&(a.ranged===undefined||typeof a.ranged==='boolean')&&lanes.includes(a.lane)&&whole(a.damage,1,maxHP)&&whole(a.frame,1,m.frames)))return null
      }else if(m.impacts!==undefined||m.frames!==undefined)return null
      if(m.index>=r.total||![...lanes,''].includes(m.lane)||
        !(m.star===''||typeof m.star==='string'&&Object.hasOwn(types,m.star)))return null
    }
    if(s.phase==='lost'&&typeof s.checkpoint!=='string')return null
    if(s.rally!=null&&!canStation(s,s.rally.x,s.rally.y))return null
    s.rally=s.rally?{x:s.rally.x,y:s.rally.y}:null
    s.maxHp=maxHP
    s.towers=s.towers.map(({k,x,y,l,path})=>makeTower(k,x,y,l,path))
    prepare(s)
    return s
  }catch{return null}
}
