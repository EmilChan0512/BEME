'use strict'
// Offline runtime checks. Timings are diagnostics for this machine, not a
// universal frame-rate requirement. Exercise both raster backends.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const out=makeOutput('runtime')
const file=name=>pathToFileURL(path.resolve(__dirname,'../../折阵·'+name+'.html')).href
console.log(out)
launch(async({p,shot,size})=>{
 await p.addInitScript(()=>{
  if(location.search.includes('software')){
   const context=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(kind,...args){
    return kind==='webgl'?null:context.call(this,kind,...args)
   }
  }
  let now=0,frame
  window.requestAnimationFrame=f=>{frame=f;return 1}
  window.pump=ms=>frame(now+=ms)
 })
 await p.goto(file('奖励演武'))
 assert.equal(await p.locator('#hand .card').count(),3)
 await p.waitForTimeout(930)
 await shot(out,'lab')
 await p.locator('#hand .card').first().tap()
 await p.locator('#rewards').waitFor({state:'hidden'})
 assert.equal(await p.evaluate(()=>localStorage.getItem('fold.crossing.v1.save')),null)
 for(const [w,h,kind] of [[1366,768,'native'],[390,844,'native'],[960,540,'software']]){
  await size(w,h)
  await p.goto(file('星环渡')+'?'+kind+w+'#first')
  const result=await p.evaluate(()=>{
   function render(ms){
    const start=performance.now()
    pump(ms)
    return performance.now()-start
   }
   function stats(sample){
    sample.sort((x,y)=>x-y)
    return [sample[sample.length>>1],sample[Math.floor(sample.length*.9)]].map(n=>n.toFixed(1)).join(' / ')
   }
   const timings={mode:gl?'webgl':'canvas',surface:[canvas.width,canvas.height]}
   let structures=0
   const lamps=CrossingArchitecture.lamps
   CrossingArchitecture.lamps=(...args)=>{structures++;return lamps(...args)}
   pump(33)
   timings.rest=stats(Array.from({length:18},()=>render(70)))
   const stable=structures
   for(let j=0;j<10;j++)Lens.change(1.02,W*.43,H*.5)
   pump(80)
   const altered=structures
   Lens.fit(true)
   pump(80)
   Game.perform()
   timings.fight=stats(Array.from({length:46},()=>render(93)))
   Game.perform()
   timings.nova=stats(Array.from({length:34},()=>render(35)))
   const cast=stage.stats.heroCasts.nova
   const errors=gl?gl.getError():0
   return {W,H,stable,altered,cast,errors,timings,structures}
  })
  console.log(JSON.stringify(result))
  assert.equal(result.stable,0,'idle rebuilt the scenery')
  assert.equal(result.altered,1,'wheel inputs should coalesce')
  assert.equal(result.structures,2,'combat redrew static geometry')
  assert.equal(result.cast,1)
  assert.equal(result.errors,0)
  if(kind==='software')assert.equal(result.timings.mode,'canvas')
  await shot(out,'shot-'+w)
 }
 console.log('独立演武、移动视口、无 WebGL 回退、静态场景复用、战斗与星落检查通过。耗时为中位数 / P90，单位毫秒')
}).catch(e=>{console.error(e);process.exitCode=1})
