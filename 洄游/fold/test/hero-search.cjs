'use strict'
// node test/hero-search.cjs [batches] [first seed] [period seconds] [hero id | casters | confirm]
// One batch: eight decision policies facing the same stratified set of 12 waves.
// Change only decision thresholds, target prediction and priority. No stat buffs.
const {load,config}=require('./hero-bench.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const policies={
 mage:[{}, {nova:{lead:0}}, {nova:{lead:100}}, {nova:{min:3}}, {vortex:{min:2}}, {first:'vortex'}, {nova:{lead:85,min:4},vortex:{min:2}}, {nova:{lead:45,min:4},first:'vortex'}],
 guard:[{}, {brace:{limit:65}}, {brace:{limit:95}}, {quake:{min:2}}, {quake:{min:4}}, {first:'bash'}, {first:'quake',quake:{min:2}}, {first:'quake'}],
 ranger:[{}, {first:'pierce'}, {first:'finish'}, {pierce:{min:2}}, {finish:{limit:65}}, {net:{speed:5}}, {first:'pierce',finish:{limit:65},pierce:{min:2}}, {first:'finish',finish:{limit:60},net:{speed:4}}],
 frost:[{}, {shatter:{min:1}}, {shatter:{min:3}}, {winter:{min:2}}, {winter:{min:5}}, {first:'winter'}, {shatter:{min:1},winter:{min:2}}, {first:'winter',winter:{min:2}}],
 smith:[{}, {first:'swarm'}, {first:'overdrive'}, {repair:{limit:72}}, {repair:{limit:95}}, {first:'swarm',repair:{limit:72}}, {first:'overdrive',repair:{limit:95}}, {first:'swarm',repair:{limit:95}}],
 shade:[{}, {first:'dance'}, {dance:{min:2}}, {dance:{min:4}}, {cull:{limit:60}}, {cull:{limit:30}}, {first:'dance',dance:{min:2},cull:{limit:55}}, {first:'wound'}],
 oath:[{}, {first:'vow'}, {vow:{line:0}}, {vow:{line:1.5}}, {verdict:{limit:55}}, {verdict:{limit:80}}, {verdict:{line:2.6}}, {verdict:{line:4.2}}]
}
// Joint checks on a fresh wave set. The baseline is the first playable build
// after the timing fix, so the same search can also be run after tuning.
function reference(c){
 const b=c.heroes.builds
 for(const [id,p] of Object.entries(b))p.order=Object.keys(p.skills)
 Object.assign(b.mage.skills.nova,{vsBoss:false,min:5,lead:65})
 b.mage.skills.vortex.min=3
 b.guard.skills.quake.min=3
 b.ranger.skills.pierce.min=3
 b.ranger.skills.finish.limit=45
 Object.assign(b.frost.skills.winter,{vsBoss:false,min:3})
 b.frost.skills.shatter.min=2
 b.smith.skills.repair.limit=88
 b.shade.skills.cull.limit=44
 b.shade.skills.dance.min=3
 b.oath.skills.verdict.line=3.2
}
const casters={
 mage:[{}, ...[{}, {vortex:{min:2}}, {first:'vortex',vortex:{min:2}},
  {vortex:{min:2},nova:{min:4,lead:45}}, {first:'vortex',nova:{min:4,lead:45}},
  {vortex:{min:2},nova:{min:4,lead:85}}, {vortex:{min:2},nova:{lead:100}}]
  .map(p=>({...p,nova:{...p.nova,vsBoss:true}}))],
 frost:[{},...[{}, {shatter:{min:1}}, {shatter:{min:1},winter:{min:2}},
  {shatter:{min:1},first:'lance'}, {shatter:{min:1},first:'winter'},
  {winter:{min:2},first:'winter',shatter:{min:1}}, {winter:{min:2}}]
  .map(p=>({...p,winter:{...p.winter,vsBoss:true}}))]
}
// Choose one candidate per role before evaluating fresh, unseen seeds.
const confirm={
 mage:[{},casters.mage[3]],guard:[{},policies.guard[3]],ranger:[{},policies.ranger[6]],
 frost:[{},casters.frost[2]],shade:[{},policies.shade[6]]
}
function apply(b,policy){
 for(const [k,v] of Object.entries(policy)){
  if(k==='first')b.order=[v,...b.order.filter(q=>q!==v)]
  else for(const [key,value] of Object.entries(v)){
   assert(['line','min','limit','speed','lead','vsBoss'].includes(key)&&key in b.skills[k])
   b.skills[k][key]=value
  }
 }
}
function trial({L,B},c){
 assert(L.valid(c))
 const s=L.create(c),w=B.on(s,'wall')
 B.start(s)
 while(s.phase==='fight'&&s.t<180)B.tick(s)
 const r=L.results(s)
 const left=s.queue.length+s.enemies.length
 const casts=Object.entries(r.heroCasts).filter(([k])=>!['overdrive','repair','brace'].includes(k))
 const sum=fn=>casts.reduce((a,[k,n])=>a+fn(k,n),0)
 return {
  lost:r.escaped+left,leak:r.leaks,limited:+!!left,down:r.heroDown,
  wall:+(w.hp/w.max).toFixed(4),duration:+s.t.toFixed(2),dmg:Math.round(r.heroDamage),
  spent:sum((k,n)=>n),miss:sum((k,n)=>n-r.heroPerformance[k].landed),targets:sum(k=>r.heroPerformance[k].targets)
 }
}
async function run(){
 const [n=7,start=1700000,period=0,id]=process.argv.slice(2)
 const output=fs.mkdtempSync(path.join(process.env.QA_OUTPUT||require('node:os').tmpdir(),'hero-search-'))
 console.log(output)
 const log=row=>fs.appendFileSync(path.join(output,'pairs.jsonl'),JSON.stringify(row)+'\n')
 const rules=id==='casters'?casters:id==='confirm'?confirm:policies
 const names=id&&rules===policies?[id]:Object.keys(rules)
 log({policies:rules,n,start,period,names})
 for(let i=0;i<n;i++){
  const at=Date.now(),app=load(),key=names[i%names.length]
  const group=Math.floor(i/names.length)
  const base=+start+group*11736
  // Vary RNG inputs within a group without changing which twelve wave types appear.
  for(let j=0;j<12;j++){
   const seed=base+937*j,c=config(seed)
   reference(c)
   c.heroes.id=key
   const rr=rules[key].map(policy=>{
    const q=structuredClone(c)
    apply(q.heroes.builds[key],policy)
    return trial(app,q)
   })
   log({i,group,seed,key,enemy:c.enemy,count:c.count,version:app.version,at,rr})
  }
  const d=period*1000-(Date.now()-at)
  if(i<n-1&&d>0)await new Promise(r=>setTimeout(r,d))
 }
 console.log('completed',n*12*rules[names[0]].length)
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
module.exports={apply,policies,trial,reference,confirm}
