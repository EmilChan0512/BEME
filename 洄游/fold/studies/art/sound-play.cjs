'use strict'
// Listen to the post-mix signal. A silent UI toggle or sound during a skip is a regression.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('../../test/browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../../折阵·断桥-美术试作.html')).href
const out=makeOutput('sound');console.log(out)
launch(async({p,tap,shot})=>{
 await p.goto(url)
 await p.waitForFunction(()=>stage.hero.role==='mage')
 const mixer=p.locator('[data-studio="sound"]')
 assert(await mixer.isVisible(),'the lab must expose a sound mixer')
 await mixer.click()
 await p.evaluate(()=>{
  const meter=audioContext.createAnalyser()
  meter.fftSize=1024
  Chimes.output().connect(meter)
  const buf=new Float32Array(meter.fftSize)
  window.level=()=>{meter.getFloatTimeDomainData(buf);return Math.max(...buf.map(Math.abs))}
 })
 const peak=ms=>p.evaluate(async ms=>{
  const stop=performance.now()+ms
  let hi=0
  while(performance.now()<stop){hi=Math.max(hi,level());await new Promise(r=>setTimeout(r,15))}
  return hi
 },ms)
 const quiet=async()=>{await p.waitForTimeout(230);assert((await peak(150))<.001,'should be quiet')}
 await quiet()
 for(const id of ['bow','ice','meteor','quake','bell','wall']){
  await p.locator('[data-listen='+id+']').click()
  const hi=await peak(260)
  assert(hi>.01&&hi<.99,id+' '+hi)
 }
 await shot(out,'mix')
 await tap('labRun')
 const loud=await peak(2500)
 assert(loud>.04&&loud<.99,'actual battle signal '+loud)
 await tap('labPause');await quiet()
 const stop=await p.evaluate(()=>stage.t)
 await p.locator('[data-sound-mute]').click()
 assert.equal(await p.evaluate(()=>stage.t),stop)
 await tap('labPause');await quiet()
 await p.reload();await p.waitForFunction(()=>stage.hero.role==='mage')
 await mixer.click()
 assert.equal(await p.locator('[data-sound-mute]').getAttribute('aria-pressed'),'true')
 await p.locator('[data-sound-mute]').click()
 await tap('labCue');await p.waitForFunction(()=>arenaUI.paused)
 assert(await p.evaluate(()=>stage.stats.heroCasts.nova===1))
 await tap('labInstant')
 assert(await p.evaluate(()=>!Chimes.output()||!Chimes.active()),'measuring must discard voices')
 await p.waitForFunction(()=>stage.phase!=='fight')
 console.log('mix, six previews, pause, mute, cue, measurement passed; peak',loud)
}).catch(e=>{console.error(e);process.exitCode=1})
