'use strict'
// Play the five arena waves in real time. Compare rendered runs with an
// independent fixed-step replay after a pause, skill reorder and a frame step.
// node test/hero-session.cjs [first case] [number of runs] [1 | 2 | 4 | 8] [scenes]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const dir=makeOutput('hero-session'),log=r=>fs.appendFileSync(path.join(dir,'report.jsonl'),JSON.stringify({at:Date.now(),...r})+'\n')
const url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href
const [start=0,count=35,speed=1]=process.argv.slice(2).map(Number)
const allScenes=process.argv[5]==='scenes'
assert([1,2,4,8].includes(speed))
console.log(dir)
launch(async({p,tap,shot,size,errors})=>{
 await p.goto(url+'#heroes/mage')
 await p.waitForFunction(()=>stage?.hero.role==='mage')
 for(let i=0;i<3&&await p.evaluate(()=>arenaUI.rate)!==speed;i++)await tap('labRate')
 const roles=['mage','guard','ranger','frost','smith','shade','oath']
 const waves=allScenes?await p.evaluate(()=>Object.keys(Pile.scenes)):['mixed','air','rush','swarm','chief']
 const read=()=>p.evaluate(()=>[stage.t,stage.hero.state,stage.hero.wind?.k,stage.hero.hp,stage.stats.heroDamage,stage.stats.heroSkills,stage.enemies.length])
 for(let i=start;i<start+count;i++){
  const id=roles[i%roles.length],wave=waves[i%waves.length],key={i,id,wave,speed}
  try{
   await size(...[[1440,900],[1280,720],[1024,768],[800,600],[960,540]][i%5])
   if(allScenes){
    await p.locator('[data-choice=scene]').selectOption(wave)
    await tap('labSide','hero')
   }else await p.locator('[data-hero-wave]').selectOption(wave)
   await tap('labHero',id)
   const [a,b]=await p.evaluate(()=>Heroes.profile(stage).order)
   await tap('labRun')
   await p.waitForFunction(()=>stage.t>1.5,null,{timeout:15000})
   const pause=p.locator('[data-act=labPause]').filter({visible:true}).first()
   const box=await pause.boundingBox()
   await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
   await p.mouse.down()
   const stop=await read()
   assert(await p.evaluate(()=>arenaUI.paused),'pause on press')
   await p.waitForTimeout(170)
   await p.mouse.up()
   await tap('heroUp',b);await tap('heroUp',a)
   assert.deepEqual(await read(),stop)
   await tap('labStep')
   assert(Math.abs((await read())[0]-stop[0]-1/60)<.000001)
   await tap('labPause')
   await p.waitForFunction(()=>stage.phase!=='fight',null,{timeout:285000})
   const [r,ref,health,glError,phase]=await p.evaluate(()=>[Lab.results(stage),Lab.measure(stage.lab),stage.hero.hp,gl.getError(),stage.phase])
   assert.deepEqual(r,ref)
   assert.equal(glError,0);assert.equal(errors.length,0)
   assert(Number.isFinite(health))
   assert.equal(r.kills+r.escaped,await p.evaluate(()=>stage.lab.count))
   log({...key,phase,casts:r.heroCasts,miss:r.escaped,damage:Math.round(r.heroDamage),seconds:r.elapsed,down:r.heroDown})
  }catch(e){
   log({...key,error:String(e.stack).slice(0,1000)})
   await shot(dir,'fail-'+i)
   throw e
  }
 }
 console.log('matched',count)
}).catch(e=>{console.error(e);process.exitCode=1})
