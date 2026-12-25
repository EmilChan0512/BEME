'use strict'
// Let requestAnimationFrame drive every tick, including the final frame.
// Reference results are generated independently from the saved configuration.
const {launch,makeOutput}=require('./browser.cjs')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const out=makeOutput('replay'),url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href+'#physics'
const log=entry=>fs.appendFileSync(path.join(out,'play.jsonl'),JSON.stringify({at:new Date().toISOString(),...entry})+'\n')
console.log(out)
launch(async({p,tap,size})=>{
 await p.goto(url)
 await p.waitForFunction(()=>stage.pile)
 const ids=await p.evaluate(()=>Object.keys(Pile.scenes))
 const reference=new Map()
 for(const k of ids){
  const expected=await p.evaluate(k=>Lab.measure(Lab.pileDefaults(k)),k)
  reference.set(k,expected)
 }
 const rates=process.argv.slice(2).map(Number)
 for(const speed of rates.length?rates:[2,8]){
  if(await p.locator('[data-act=labSlow][aria-pressed=true]').count())await tap('labSlow')
  if(speed===.25)await tap('labSlow')
  else{
   assert([1,2,4,8].includes(speed))
   while(await p.evaluate(()=>arenaUI.rate)!==speed)await tap('labRate')
  }
  const screens=[[1280,720],[390,844],[844,390],[1440,900]]
  for(const [i,k] of ids.entries()){
   const dims=screens[i%screens.length]
   await size(...dims)
   const at=Date.now()
   await p.locator('[data-choice=scene]').selectOption(k)
   await tap('labRun')
   await p.waitForFunction(()=>stage.phase!=='fight',null,{timeout:Math.max(120000,reference.get(k).elapsed*5000/speed)})
   const r=await p.evaluate(()=>({actual:Lab.results(stage),graphics:gl?.getError()||0,phase:stage.phase}))
   log({k,speed,dims,ms:Date.now()-at,...r})
   assert.equal(r.phase,'won',k)
   assert.equal(r.graphics,0,k)
   assert.deepEqual(r.actual,reference.get(k),k+' @ '+speed)
  }
  console.log(speed+'×',ids.length,'个预设完整播放与独立逐帧计算一致')
 }
}).catch(e=>{log({error:String(e.stack||e)});console.error(e);process.exitCode=1})
