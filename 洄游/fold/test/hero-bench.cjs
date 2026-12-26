'use strict'
// node test/hero-bench.cjs [duration seconds] [batch period seconds] [first seed] [batches minimum]
// Every matchup plays the same wave with a blank slot and each of seven heroes.
// Keep results by source revision. Retry the same deterministic seed with new AI.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const names=['content','bridge/terrain','bridge/growth','bridge/fortune','bridge/rules','bridge/voyage','bridge/branches','bridge/heroes','bridge/pile','bridge/physics','bridge/magic','bridge/lab']
const files=names.map(n=>path.join(__dirname,'../src/'+n+'.js'))
const duration=Number(process.argv[2]||0),period=Number(process.argv[3]||0),first=Number(process.argv[4]||0),minimum=Number(process.argv[5]||1)
let output
const log=row=>fs.appendFileSync(path.join(output,'trials.jsonl'),JSON.stringify({at:Date.now(),...row})+'\n')
const delay=ms=>new Promise(r=>setTimeout(r,ms))
let B,H,L,P,M,version
function load(){
 const mtime=Math.max(...files.map(n=>fs.statSync(n).mtimeMs))
 if(mtime===version)return {B,H,L,P,M,version}
 const src=files.map(n=>fs.readFileSync(n,'utf8')).join('\n')
 ;[B,H,L,P,M]=Function(src+';return [Bridge,Heroes,Lab,Pile,Magic]')()
 version=mtime
 if(output)log({revision:version})
 return {B,H,L,P,M,version}
}
function config(seed){
 const c=L.pileDefaults('heroes')
 let u=seed+3017
 const random=()=>{u=(Math.imul(u,1664525)+1013904223)>>>0;return u/4294967296}
 const pick=a=>a[Math.floor(a.length*random())]
 const waves=[
  ['bud','ram',.3,42,110,2.5],['dart','wing',.21,36,74,5.5],['drum','ram',.7,15,285,2],
  ['wing','dart',.38,30,90,3.3],['bud','king',.21,44,95,2.4],['ram','bud',.6,17,230,6.4],
  ['bud','drum',.13,56,82,2.8],['dart','bud',.84,14,130,4.1],['king','',2.6,3,1550,1.3],
  ['bud','wing',.26,39,98,2.8],['bud','ram',.34,46,115,2.45],['dart','drum',.19,46,108,5.6]
 ]
 const [enemy,guest,spacing,count,hp,speed]=waves[seed%waves.length]
 Object.assign(c,{enemy,guest,spacing,count,every:guest==='king'?15:5})
 Object.assign(c.foes[enemy],{hp,speed})
 if(seed>=12){
  c.spacing*=pick([.68,.93,1,1.17,1.35])
  c.foes[enemy].hp=Math.round(hp*pick([.65,1,1.25,1.6]))
  c.foes[enemy].speed*=pick([.85,1,1.3])
  c.levels.wall=pick([1,2,3,3])
  const ram=pick([0,.7,1,2])
  for(const foe of Object.values(c.foes))foe.motion.ram=ram
  c.physics.stackLimit=pick([1,2,3,4,5,6])
  c.heroes.x=pick([-5,-1,.6,1.8,5]);c.heroes.y=pick([3.4,4.25,5,6.1])
  c.muted.rail=pick([true,false,false])
  if(random()<.68){
   const k=pick(['mortar','bell','pod','saw','rail'])
   c.muted[k]=false
   c.branches[k]=pick(['',...Picks(k)])
  }
  if(seed%3===0){
   c.rune=pick(['gate','frost','star','bond']);c.magic=M.defaults(c.rune)
  }
  if(seed%29===0)c.count=120
 }
 return c
}
const Picks=k=>({bell:['gather','hammer'],rail:['tether','anchor'],pod:['seed','arcnet'],mortar:['pit','sticky'],saw:['rotor','bounce']})[k]
function simulate(c,seed,id){
 c.heroes.id=id
 assert(L.valid(c))
 const src=JSON.stringify(c),s=L.create(c),h=s.hero
 B.start(s)
 const total=s.queue.reduce((n,q)=>n+c.foes[q.k].hp,0)
 let next=3,steps=0,firstCast=null
 const move=seed>=12&&seed%7===0
 while(s.phase==='fight'&&s.t<180){
  if(id&&move&&s.t>=next){H.order(s,next%2?-3:1.75,4.4);next+=5}
  B.tick(s)
  if(id&&!firstCast&&s.stats.heroSkills)firstCast=s.t
  if(++steps%24)continue
  if(id){
   assert([h.hp,h.x,h.y,h.damage,h.max,h.shield,...Object.values(h.ready)].every(Number.isFinite))
   assert(h.hp>=0&&h.hp<=h.max&&h.shield>=0)
   assert(h.state!=='cast'||h.wind)
   assert(h.state!=='down'||!h.hp)
   assert(s.enemies.filter(e=>e.held).length<=(H.profile(s).block||0))
   assert(h.zones.length<120)
  }
  for(const e of s.enemies)assert(Number.isFinite(e.x+e.y+e.z+e.hp)&&e.hp<=e.max&&e.hp>0)
 }
 const r=L.results(s)
 assert.equal(JSON.stringify(c),src)
 assert.equal(r.kills+r.escaped+s.enemies.length+s.queue.length,c.count)
 assert(r.damage>=0&&r.damage<=total+.01)
 if(!move&&seed%13===0)assert.deepEqual(L.measure(JSON.parse(src)),r)
 const w=B.on(s,'wall')
 return {id:id||'none',damage:Math.round(r.heroDamage||0),total:Math.round(r.damage),kills:r.kills,
  leaked:r.escaped,wall:Math.floor(w.hp),duration:+s.t.toFixed(2),limited:s.phase==='fight',first:firstCast&&+firstCast.toFixed(2),
  basic:r.heroBasic,casts:r.heroCasts,down:r.heroDown,held:Math.round(r.heroBlocked||0),repair:Math.round(r.heroRepair||0)}
}
async function run(){
 output=fs.mkdtempSync(path.join(process.env.QA_OUTPUT||require('node:os').tmpdir(),'hero-bench-'))
 const start=Date.now()
 let n=0,failures=0
 console.log(output)
 do{
  const seed=first+n,begin=Date.now()
  let id
  try{
   load()
   const c=config(seed),r=[]
   for(id of ['',...H.ids])r.push(simulate(c,seed,id))
   log({seed,version,enemy:c.enemy,count:c.count,wall:c.levels.wall,x:c.heroes.x,y:c.heroes.y,rune:c.rune,ms:Date.now()-begin,r})
  }catch(e){
   log({seed,version,id,error:String(e.stack||e).slice(0,1000)})
   if(++failures<=5)console.error(seed,id,e.message)
  }
  n++
  const left=start+duration*1000-Date.now()
  if(left<=0&&n>=minimum)break
  if(period)await delay(Math.max(0,Math.min(left,begin+period*1000-Date.now())))
 }while(true)
 const summary={n,failures,seconds:(Date.now()-start)/1000}
 console.log(summary);log(summary)
 if(failures)process.exitCode=1
}
module.exports={load,config}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
