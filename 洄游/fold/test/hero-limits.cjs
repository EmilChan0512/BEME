'use strict'
// node test/hero-limits.cjs [first seed] [rounds] [period seconds]
// Exercise slider extremes, mixed spells, reorders, disables, and movement in
// the same fight. Each round covers all seven heroes in independent scenes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {load,config}=require('./hero-bench.cjs')
const [start=0,rounds=3,period=0]=process.argv.slice(2).map(Number)
const dir=fs.mkdtempSync(path.join(process.env.QA_OUTPUT||require('node:os').tmpdir(),'hero-limits-'))
const log=r=>fs.appendFileSync(path.join(dir,'report.jsonl'),JSON.stringify({at:Date.now(),...r})+'\n')
function runOne({H,L,B,M},seed,id){
 let u=seed+10007
 const rand=()=>{u=(Math.imul(u,1664525)+1013904223)>>>0;return u/4294967296}
 const pick=a=>a[Math.floor(rand()*a.length)]
 const extreme=seed%47
 const c=config(12+seed*1093)
 c.count=Math.min(54,c.count)
 c.heroes.id=id;c.rune=pick(['gate','frost','star','bond','none']);c.magic=M.defaults(c.rune)
 c.heroes.x=pick([-9.5,-1,0,2,8]);c.heroes.y=pick([2,4,5,5.1,8])
 const b=c.heroes.builds[id]
 const adjust=(obj,slot='')=>{
  for(const [k,v] of Object.entries(obj)){
   if(typeof v==='number'){
    const [,lo,hi,step]=H.bounds(id,k,slot)
    const mid=lo+Math.floor(rand()*(hi-lo)/step)*step
    obj[k]=extreme===0?lo:extreme===1?hi:extreme===2?(['cooldown','cast','gap','min'].includes(k)?lo:hi):pick([lo,hi,mid,v,v,v])
   }else if(k==='vsBoss')obj[k]=!!pick([0,1])
  }
 }
 adjust(b)
 for(const k of b.order)adjust(b.skills[k],k)
 assert(L.valid(c),'fixture')
 const s=L.create(c),h=s.hero,changes=structuredClone(b)
 B.start(s)
 const budget=s.queue.reduce((n,q)=>n+c.foes[q.k].hp,0)
 let step=0,orders=0,toggles=0,peak=0
 while(s.phase==='fight'&&s.t<100){
  if(step%333===201){
   H.order(s,pick([-9.5,-4,1.5,2,8]),pick([2,5,5.4,8]))
   orders++
  }
  if(step%241===159){
   const k=pick(changes.order)
   changes.skills[k].on=!changes.skills[k].on
   changes.order.unshift(changes.order.pop())
   H.strategy(s,changes)
   toggles++
  }
  B.tick(s)
  if(++step%9)continue
  peak=Math.max(peak,h.zones.length)
  assert([h.x,h.y,h.hp,h.max,h.damage,h.shield,h.lock,h.basicAt,...Object.values(h.ready)].every(Number.isFinite))
  // A duelist can dash onto the gallery and return to a main-deck rally.
  assert(h.x>=-9.501&&h.x<=10.501&&h.y>=1.999&&h.y<=12.951)
  assert(h.hp>=0&&h.hp<=h.max&&h.shield>=0)
  assert(h.state==='down'?!h.hp:h.hp>0)
  assert(h.state==='cast'?h.wind&&changes.skills[h.wind.k].on:!h.wind)
  assert(h.history.length<=10)
  for(const e of s.enemies)assert(Number.isFinite(e.x+e.y+e.z+e.hp)&&e.hp>0)
  assert(s.enemies.filter(e=>e.held).length<=(b.block||0))
 }
 const r=L.results(s)
 const direct=Object.values(r.heroPerformance).reduce((n,v)=>n+v.damage,0)
 assert(Math.abs(r.heroDamage-r.heroAttackDamage-direct)<.0001)
 assert(r.damage>=0&&r.damage<=budget+.001)
 assert(r.kills+r.escaped+s.enemies.length+s.queue.length===c.count)
 return {peak,orders,toggles,casts:r.heroSkills,steps:step,downs:r.heroDown,capped:+(s.phase==='fight')}
}
async function run(){
 console.log(dir)
 let failures=0
 for(let i=start;i<start+rounds;i++){
  const at=Date.now(),app=load()
  for(const id of app.H.ids){
   const row={seed:i,version:app.version,id}
   try{log({...row,...runOne(app,i,id)})}
   catch(e){log({...row,error:String(e.stack).slice(0,900)});if(++failures<4)console.error(i,id,e.message)}
  }
  const left=period*1000-(Date.now()-at)
  if(i<start+rounds-1&&left>0)await new Promise(r=>setTimeout(r,left))
 }
 console.log({rounds,failures})
 if(failures)process.exitCode=1
}
run().catch(e=>{console.error(e);process.exitCode=1})
