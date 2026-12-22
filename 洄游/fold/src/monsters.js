'use strict'

// One seeded stream for escorts and mutations. Keep the routes, clues, event times
// and optional risk packs independent of this roll.
const mutations={
  armor:{name:'硬甲',tip:'减伤 35%，弩箭和墙杆无视硬甲。'},
  haste:{name:'狂奔',tip:'半血以下提速 40%，尽早用震钟压住。'},
  resolve:{name:'坚韧',tip:'减速效果减半，仍会被震晕或击退。'}
}
function diversifyPacks(s,packs){
  const {chapter,day,short}=runInfo(s.mode,s.index)
  if(day===1)return
  const rand=seeded(s.seed^Math.imul(chapter+13,91993))
  // In the fifth day's escort wave the two opening lanes can roll a
  // coordinated assault. The practice formation uses the same seeded draw.
  if(chapter===18&&rand()<.32){
    const [guard,rear,other]=packs.filter(p=>p.at===0)
    Object.assign(guard,{k:'prism',n:1})
    Object.assign(rear,{k:'mender',n:1})
    const pos=relative(fronts[other.lane],0,Math.hypot(other.x,other.y))
    Object.assign(other,pos,{k:'blink',n:3,trait:sample(rand,Object.keys(mutations))})
    return
  }
  const pool=packs.filter(p=>!p.risk&&!p.flank&&['bud','drum','split','dart'].includes(p.k))
  if(pool.length<2)pool.push(...packs.filter(p=>p.k==='wing'&&!p.risk&&!p.flank))
  const species=['prism','blink','mender']
  const traits=Object.keys(mutations)
  const pickIndex=short?day-2:chapter-4
  const first=day<5?species[pickIndex%Math.min(3,day-1)]:sample(rand,species)
  const choice=shuffle(rand,pool)
  // Replace one existing squad with a specialist unit of comparable strength.
  // A mender follows its escort in the same lane instead of marching alone.
  for(const k of day>=5?[first,sample(rand,species.filter(v=>v!==first))]:[first]){
    if(choice.length<2)break
    const p=choice.pop()
    if(k==='mender'){
      if(p.n>1)p.n--
      packs.splice(packs.indexOf(p)+1,0,{...p,k,n:1})
    }else{
      p.n=k==='blink'?Math.min(4,Math.max(2,p.n-1)):1
      p.k=k
    }
  }
  if(choice.length){
    const leader=choice.pop()
    leader.trait=traits[(pickIndex+s.seed)%traits.length]
  }
}

// Use the same profile for forecast, catalogue and simulation. The day's
// existing HP / speed curve is the level curve, including the within-day beat.
function monsterStats(k,s,trait=''){
  const a=foe[k],r=runInfo(s.mode,s.index)
  const level=Math.min(7,r.day+Number(!!trait)),rank=level-1
  const scale=enemyScale(s,level,r.beat)*(s.overrun&&!a.boss?1.26:1)
  return {
    level,trait,max:Math.round(a.hp*scale),barrier:Math.round((a.shield||0)*scale),
    speed:a.speed*(1+rank*(a.heavy?.024:.054)),
    bite:Math.round(a.bite*(1+(s.arena?rank*.035:0))*10)/10,impact:a.hit
  }
}
function strideSpeed(e){
  const chill=e.slow>0?e.ice*(e.trait==='resolve'?.5:1):0
  const rush=e.trait==='haste'&&e.hp<e.max*.5?1.4:1
  return e.speed*rush*(1-chill)*(e.spike===1?1.96:e.k==='king'&&e.tier?1.61:1)
}
function mend(s,e){
  if(e.stun>0){e.pulse=0;return}
  e.pulse=(e.pulse||0)+dt
  if(e.pulse<2)return
  e.pulse=0
  let target,most=0
  for(const other of s.enemies){
    if(other===e||other.hp<=0||foe[other.k].boss||dist(other,e)>3.6)continue
    const missing=other.barrier?other.shieldMax-other.barrier:other.max-other.hp
    if(missing>most){target=other;most=missing}
  }
  if(!target)return
  const amount=Math.min(most,Math.round(e.max*.36))
  if(target.barrier)target.barrier+=amount
  else target.hp+=amount
  trace(s,e,target,'lime')
  ring(s,target,.84,'lime')
  note(s,target,(target.barrier?'补盾 +':'修复 +')+Math.round(amount))
}
function breakShield(s,e,damage,kind){
  const mult=kind==='bell'||kind==='blast'?2:1
  const absorbed=Math.min(e.barrier,damage*mult)
  e.barrier-=absorbed
  if(e.barrier<=0){
    burst(s,e,'lilac',12)
    ring(s,e,1.5,'violet')
    note(s,e,'破盾')
  }
  return Math.max(0,damage-absorbed/mult)
}
