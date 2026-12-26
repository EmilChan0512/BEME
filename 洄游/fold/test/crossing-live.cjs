'use strict'
// Real time and real pointer commands. This intentionally takes about a
// minute. The fixed-step loop, damage and reward outcomes are left intact.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../折阵·星环渡.html')).href
const out=makeOutput('live')
console.log(out)
launch(async({p,shot,size})=>{
 const tap=id=>p.locator('#'+id).tap()
 const visible=(id,time=15000)=>p.locator('#'+id).waitFor({state:'visible',timeout:time})
 await p.goto(url)
 await visible('home',30000)
 await p.waitForTimeout(1975)
 await shot(out,'home')
 await tap('enter')
 await p.waitForTimeout(1910)
 await shot(out,'plan')
 await p.evaluate(()=>{
  window.trace={frames:[],audio:0,boss:false}
  const record=ms=>{
   if(stage.phase==='fight'){
    if(trace.last)trace.frames.push(ms-trace.last)
    trace.last=ms
    trace.audio=Math.max(trace.audio,Chimes.active())
    trace.boss||=!$('boss').hidden
   }else trace.last=null
   requestAnimationFrame(record)
  }
  requestAnimationFrame(record)
 })
 for(const wave of [0,1,2]){
  if(wave===1)await size(390,844)
  if(wave===2)await size(1440,900)
  const start=Date.now()
  await tap('launch')
  let casts=0
  while(true){
   await p.waitForFunction(()=>stage.phase!=='fight'||Crossing.ready(stage),null,{timeout:30000})
   if(await p.evaluate(()=>stage.phase!=='fight'))break
   if(wave===2&&casts===1){
    await shot(out,'crown')
   }
   await tap('launch')
   if(!casts){
    await p.waitForTimeout(864)
    await shot(out,'nova-'+wave)
   }
   casts++
   assert(casts<10)
  }
  const x=await p.evaluate(()=>({phase:stage.phase,t:stage.t,hp:stage.hp,kills:stage.stats.killed,nova:stage.stats.heroCasts.nova}))
  console.log('wave',wave+1,'wall time',(Date.now()-start)/1000,'s',JSON.stringify(x))
  assert.equal(x.phase,'won')
  assert(x.nova>=1)
  if(wave<2){
   await visible('rewards')
   await p.waitForTimeout(1550)
   await shot(out,'hand-'+wave)
   const options=await p.locator('.card').evaluateAll(a=>a.map(el=>el.dataset.id))
   const choice=['sand','tome','bolts','core','shield','shell'].find(id=>options.includes(id))
   await p.locator('.card[data-id='+choice+']').tap()
   await p.locator('#rewards').waitFor({state:'hidden'})
   await p.waitForTimeout(720)
  }
 }
 await visible('curtain')
 await p.waitForTimeout(1000);await shot(out,'won')
 const result=await p.evaluate(()=>{
  const {frames,audio,boss}=trace
  const sorted=frames.sort((a,b)=>a-b)
  return {frames:frames.length,audio,boss,p50:sorted[Math.floor(frames.length*.5)],p90:sorted[Math.floor(frames.length*.9)],
   complete:$('dialogTitle').textContent,save:localStorage.getItem('fold.crossing.v1.save')}
 })
 console.log(result)
 assert(result.audio>0&&result.boss&&result.frames>0)
 assert.equal(result.complete,'守桥成功')
 assert.equal(result.save,null)
}).catch(e=>{console.error(e);process.exitCode=1})
