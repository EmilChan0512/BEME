'use strict'
// A renderer sweep over host-provided snapshots. Only QA drives the simulation clock.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const p=await b.newPage({offline:true,viewport:{width:1366,height:768}})
 const url=pathToFileURL(path.resolve(__dirname,'../../../../DEMO-N08-LAB.html')).href
 const errors=[]
 p.setDefaultTimeout(7500)
 p.on('pageerror',err=>{errors.push(err.message);if(errors.length<4)console.error(err.stack.slice(0,320))})
 const shot=name=>p.screenshot({path:path.join(__dirname,name+'.png')})
 try{
  await p.goto(url+'#run')
  await p.waitForTimeout(770)
  const click=key=>p.locator(key).first().click()
  await shot('journey')
  await click('.fieldBook>summary');await p.waitForTimeout(430)
  await shot('book')
  await click('[name=crew][value=forge]')
  await click('[data-act=depart]')
  await p.waitForFunction(()=>stage.run&&stage.phase==='plan')
  await p.waitForTimeout(480);await shot('voyage')
  assert.deepEqual(await p.evaluate(()=>{
   const s=Bridge.create('vault')
   bridgeScene(s,0,arenaUI)
   return [s.map,s.phase,s.slots.length,s.gates.length]
  }),['vault','plan',24,2])
  await p.goto(url+'#heroes/mage')
  await p.waitForFunction(()=>stage.pile&&document.querySelector('.scenePicker'))
  await p.waitForTimeout(450)
  const stats=await p.evaluate(()=>{
   const results=[]
   const render=(s,time=s.t)=>bridgeScene(s,time,arenaUI)
   function trial(label){
    const s=stage
    render(s)
    LabUI.action('labRun')
    const m=stage
    for(let i=0;i<800&&stage.phase==='fight';i++){
     Bridge.tick(m)
     if(i%122===0)render(m)
    }
    render(m)
    results.push([label,m.phase,m.t,m.stats.killed])
   }
   for(const scene of Object.keys(Pile.scenes)){
    const select=document.querySelector('[data-choice=scene]')
    select.value=scene;select.dispatchEvent(new Event('change',{bubbles:true}))
    trial(scene)
   }
   for(const k of Object.keys(Heroes.book)){
    document.querySelector('[data-act=labHero][data-arg='+k+']').click()
    trial(k)
   }
   return results
  })
  console.log(stats.length,'LAB scenes + heroes',stats.filter(q=>q[2]===0))
  assert.equal(stats.length,38)
  assert(stats.every(q=>q[2]>0))
  assert.deepEqual(errors,[])
 }catch(err){
  await shot('scene-fail')
  throw err
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
