'use strict'
// node test/physics-sweep.cjs [wall seconds] [interval] [batch] [first seed]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const base=path.resolve(__dirname,'../src')
const files=['content','bridge/terrain','bridge/growth','bridge/fortune','bridge/rules','bridge/voyage','bridge/branches','bridge/heroes','bridge/pile','bridge/physics','bridge/magic','bridge/lab'].map(x=>path.join(base,x+'.js'))
const duration=Number(process.argv[2]||0),period=Number(process.argv[3]||15),batch=Number(process.argv[4]||10)
const out=fs.mkdtempSync(path.join(process.env.QA_OUTPUT||require('node:os').tmpdir(),'physics-sweep-'))
const stamp=()=>new Date().toISOString()
const write=v=>fs.appendFileSync(path.join(out,'cases.jsonl'),JSON.stringify({at:stamp(),...v})+'\n')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let version=0,B,L,P,R
function init(){
 const mtime=Math.max(...files.map(x=>fs.statSync(x).mtimeMs))
 if(mtime===version)return
 const src=files.map(x=>fs.readFileSync(x,'utf8')).join('\n')
 ;[B,L,P,R]=Function(src+';return [Bridge,Lab,Pile,Branches]')()
 version=mtime
 write({version})
}
function generate(seed){
 let state=seed+1103
 const rng=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const choose=xs=>xs[Math.floor(rng()*xs.length)]
 const names=Object.keys(P.scenes),c=L.pileDefaults(names[seed%names.length])
 c.count=4+Math.floor(rng()*45);c.spacing=choose([.05,.08,.11,.24,.42,.63])
 if(seed%13===0)c.count=120
 if(c.rune==='none'&&rng()<.5)c.rune=choose(['gate','frost','star','bond'])
 if(c.rune!=='none'){
  for(const key in c.magic)if(key!=='auto'&&rng()<.6){
   const [,lo,hi,step]=L.fields[key]
   c.magic[key]=choose([lo,hi,Math.min(hi,lo+Math.floor(rng()*(hi-lo)/step)*step)])
  }
  if(c.rune==='gate')c.magic.exitX=Math.min(c.magic.exitX,c.magic.site-.5)
 }
 if(rng()<.48)c.guest=choose(Object.keys(c.foes))
 c.every=choose([2,3,4,5,7,9])
 if(rng()<.3)c.enemy=choose(Object.keys(c.foes))
 for(const k of [c.enemy,c.guest].filter(Boolean)){
  const q=c.foes[k];q.speed=choose([.66,1.2,2.1,3,5,7,15,30]);q.hp=choose([1,25,90,160,410])
  if(rng()<.2)q.r=choose([.05,.5,.9,1.5,3])
  if(rng()<.12)q.air=!q.air
  if(rng()<.1)q.heavy=!q.heavy
 }
 function vary(target,keys){
  for(const key of keys)if(rng()<.32){
   const [,lo,hi,step]=L.fields[key]
   target[key]=choose([lo,hi,Math.min(hi,lo+Math.floor(rng()*(hi-lo)/step)*step)])
  }
 }
 vary(c.physics,Object.keys(c.physics))
 for(const k of new Set([c.enemy,c.guest].filter(Boolean)))vary(c.foes[k].motion,Object.keys(c.foes[k].motion))
 for(const [k,keys] of Object.entries(L.effects))vary(c.towers[k][c.levels[k]-1],keys)
 for(const k of P.kinds){
  if(rng()<.4)c.branches[k]=choose(R.choices(k))
  const branch=c.branches[k]
  if(branch&&rng()<.6)c.tuning[branch]=choose(R.params[branch].slice(1,3))
  if(k==='well'){if(rng()<.45)c.muted.well=false;continue}
  c.levels[k]=choose([1,2,3])
  const a=c.towers[k][c.levels[k]-1]
  if(k==='wall')continue
  if(rng()<.4)P.place(c,k,Math.floor(rng()*14))
  if(rng()<.24)c.muted[k]=!c.muted[k]
  if(rng()<.16)c.delays[k]=rng()*5
  if(rng()<.28)a.rate=choose([.3,1,1.8,4,6])
  if('velocity' in a&&rng()<.3)a.velocity=choose([4,10,35,250])
 }
 c.level=c.levels[c.tower]
 return c
}
function verify(c){
 const src=JSON.stringify(c)
 assert(L.valid(JSON.parse(src)),'validation')
 const s=L.create(c)
 const finite=(q,keys)=>{for(const k of keys)assert(Number.isFinite(q[k]),k+' is not finite')}
 B.start(s)
 let n=0,peak=0,total=0
 for(const a of s.queue)total+=c.foes[a.k].hp
 while(s.phase==='fight'&&s.t<180){
  B.tick(s)
  peak=Math.max(peak,s.shots.length)
  if(++n%15===0){
   for(const e of s.enemies){
    finite(e,['x','y','z','hp','run','speed'])
    assert(e.hp>0&&e.hp<=e.max&&e.run>=0&&(e.air||e.z>=-.00001))
    assert(!(e.flight&&e.support))
    if(e.flight)finite(e,['spin','vz','knock'])
   }
   for(const q of s.shots)finite(q,['x','y','z','age'])
   for(const t of s.towers)finite(t,['x','y','damage','cd','hp'])
   const w=B.on(s,'wall')
   assert(w.hp>=0&&w.hp<=w.max)
   assert(s.stats.peak<=c.physics.stackLimit)
   assert(s.stats.scaled<=s.stats.vaults&&s.stats.scaled<=s.stats.climbs)
   assert(s.stats.returns<=c.count&&s.stats.airReturns<=s.stats.returns)
   assert(s.stats.shatters<=s.stats.frozen&&s.stats.drops<=s.stats.grabs)
   assert(s.enemies.every(e=>!e.orbit||e.flight&&!e.air))
   assert(s.stats.scrap>=0&&s.stats.spent>=0)
   if(c.branches.well)assert(!s.stats.parts)
  }
 }
 const r=L.results(s)
 assert.equal(JSON.stringify(c),src)
 for(const [k,v] of Object.entries(r))if(typeof v==='number')assert(Number.isFinite(v),k)
 assert(r.damage>=0&&r.damage<=total+.01)
 assert.equal(r.kills+r.escaped+s.queue.length+s.enemies.length,c.count)
 assert.deepEqual(r,L.measure(JSON.parse(src)))
 return {scene:c.scene,enemy:c.enemy,guest:c.guest,count:c.count,peak,frames:n,limited:s.phase==='fight',kills:r.kills,escaped:r.escaped}
}
async function sweep(){
 const start=Date.now(),first=Number(process.argv[5]||0)
 let seed=first,failures=0
 console.log(out)
 write({start,duration,period,batch,first})
 while(true){
  const now=Date.now()
  for(let i=0;i<batch;i++,seed++){
   const begin=Date.now()
   try{
    init()
    write({seed,version,...verify(generate(seed)),ms:Date.now()-begin})
   }catch(e){
    const error=String(e.stack||e).slice(0,1450)
    write({seed,version,error})
    if(++failures<=3)console.log(seed,error)
    version=0
   }
  }
  const left=start+duration*1000-Date.now()
  if(left<=0)break
  await delay(Math.max(10,Math.min(left,now+period*1000-Date.now())))
 }
 const summary={cases:seed-first,failures,seconds:(Date.now()-start)/1000}
 write(summary);console.log(summary)
 if(failures)process.exitCode=1
}
sweep().catch(e=>{console.error(e);process.exitCode=1})
