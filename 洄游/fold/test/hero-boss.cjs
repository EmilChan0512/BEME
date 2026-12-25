'use strict'
// Paired test for changing a crowd-only spell to also work on bosses.
// node test/hero-boss.cjs [first seed] [wave groups] [period in seconds]
// Sample the boss with escorts, as a guest and by itself.
const {load,config}=require('./hero-bench.cjs'),{trial,reference}=require('./hero-search.cjs')
const fs=require('node:fs'),path=require('node:path')
const [start=3700001,groups=2,period=0]=process.argv.slice(2).map(Number)
const dir=fs.mkdtempSync(path.join(process.env.QA_OUTPUT||require('node:os').tmpdir(),'hero-boss-'))
console.log(dir)
const log=v=>fs.appendFileSync(path.join(dir,'pairs.jsonl'),JSON.stringify(v)+'\n')
const names=['mage','frost']
const policies=Object.fromEntries(names.map(k=>[k,[{}, {boss:true},{combo:true},{combo:true,boss:true}]]))
log({names,policies})
async function run(){
 for(let i=0;i<groups;i++){
  const at=Date.now(),app=load()
  for(const [j,enemy,guest,count,spacing,every] of [
   [0,'king','',1+i%3,3,5],
   [1,'king','ram',4+i%4,1.9,2],
   [2,'bud','king',24+i%12,.28,13],
   [3,'wing','king',28+i%12,.24,12]
  ]){
   const seed=start+i*1973+491*j,c=config(seed)
   reference(c)
   const initial=app.L.pileDefaults('heroes')
   c.foes=initial.foes
   Object.assign(c,{enemy,guest,count,spacing,every})
   c.foes.king.hp=[850,1320,1745,2150][(i+j)%4]
   c.foes.king.speed=[.69,.95,1.25][(i+j)%3]
   for(const key of names){
    c.heroes.id=key
    const rr=policies[key].map(policy=>{
     const q=structuredClone(c),b=q.heroes.builds[key]
     b.skills[key==='mage'?'nova':'winter'].vsBoss=!!policy.boss
     if(policy.combo){
      if(key==='mage'){b.skills.vortex.min=2;b.order=['vortex','nova','prism']}
      else b.skills.shatter.min=1
     }
     return trial(app,q)
    })
    log({i,j,seed,key,enemy,count,version:app.version,at,rr})
   }
  }
  const left=period*1000-(Date.now()-at)
  if(left>0&&i<groups-1)await new Promise(r=>setTimeout(r,left))
 }
 console.log('battles',groups*32)
}
run().catch(e=>{console.error(e);process.exitCode=1})
