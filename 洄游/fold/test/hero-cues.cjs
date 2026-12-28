'use strict'
// node test/hero-cues.cjs [viewport width] [height]
// Both cue phases must pause the existing AI without spending player commands.
const assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const dir=makeOutput('hero-cues')
console.log(dir)
const url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href
launch(async({p,tap,size,shot,errors})=>{
 await p.goto(url+'#heroes/mage')
 await p.waitForFunction(()=>stage?.hero.role==='mage')
 await size(Number(process.argv[2]||1300),Number(process.argv[3]||780))
 // Compact screens fold the controls when a run starts. Reopen the same
 // panel as a player would and verify that the clock stays at the cue.
 async function openControls(){
  if(!await p.locator('#lab.folded').count())return
  const before=await p.evaluate(()=>[stage.t,stage.phase,arenaUI.paused])
  await tap('labToggle')
  assert(await p.locator('#labDesk').isVisible())
  assert.deepEqual(await p.evaluate(()=>[stage.t,stage.phase,arenaUI.paused]),before)
 }
 let n=0
 const roster=await p.evaluate(()=>Heroes.ids.map(id=>[id,Object.keys(Heroes.book[id].skills)]))
 for(const [id,keys] of roster){
  for(const key of keys){
   await tap('labHero',id)
   await p.locator('[data-hero-cue]').selectOption(key)
   for(const phase of ['wind','release']){
    await p.locator('[data-hero-phase]').selectOption(phase)
    await tap('labCue')
    await p.waitForFunction(()=>arenaUI.paused||stage.phase!=='fight',null,{timeout:15000})
    const paused=await p.evaluate(([k,step])=>{
     const h=stage.hero
     return arenaUI.paused&&stage.phase==='fight'&&(step==='wind'?
      h.wind?.k===k&&h.wind.from===stage.t&&stage.stats.heroCasts[k]===0:
      stage.stats.heroCasts[k]===1)
    },[key,phase])
    assert(paused,id+' '+key+' '+phase)
    await shot(dir,key+'-'+phase)
    await openControls()
    const status=await p.evaluate(()=>{
     const el=document.querySelector('.labScroll')
     const report=document.getElementById('labReport')
     return !gl.getError()&&el.scrollWidth<=el.clientWidth+2&&report.scrollWidth<=report.clientWidth+2
    })
    assert(status,key+' overflow')
    assert(!errors.length,errors[0])
    n++
   }
   await tap('labInstant')
   await p.waitForFunction(()=>stage.phase!=='fight',null,{timeout:15000})
   await openControls()
   const [a,b]=await p.evaluate(()=>[Lab.results(stage),Lab.measure(stage.lab)])
   assert.deepEqual(a,b)
  }
 }
 console.log(n,'cue checks matched')
}).catch(e=>{console.error(e);process.exitCode=1})
