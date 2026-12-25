'use strict'
const {launch,makeOutput}=require('./browser.cjs')
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict')
const out=makeOutput('oddities'),url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href
console.log(out)
launch(async({p,tap,size,shot})=>{
 for(const id of ['tide','rift']){
  await p.goto(url+'#'+id)
  assert.equal(await p.evaluate(()=>stage.map),id)
  for(const [w,h] of [[390,844],[320,568],[568,320],[1440,900]]){
   await size(w,h)
   const missed=await p.evaluate(()=>stage.slots.filter(q=>{
    const [x,y]=screenPt(q)
    const g=gateHit(x,y)
    return stageHit(x,y)!==q.id||document.elementFromPoint(x,y)!==canvas||g&&Math.hypot(gatePosition(g)[0]-x,gatePosition(g)[1]-y)<1
   }).map(q=>q.id))
   console.log(id,w,'misses',missed)
   if(w===390||w===1440)await shot(out,id+w)
   assert.deepEqual(missed,[])
  }
  await tap('mute');await tap('go')
  await p.waitForFunction(()=>stage.t>.2)
  assert(await p.locator('#shiftAction').isVisible())
  await p.keyboard.press('t')
  assert.equal(await p.evaluate(()=>stage.shifted),true)
  await tap('go')
  await shot(out,id+'-shift')
  await tap('retry');await p.locator('#dialog [data-act=retry]').tap()
  assert.equal(await p.evaluate(()=>stage.shifted),false)
  await tap('go')
  await tap('shift')
  assert(await p.evaluate(()=>stage.shifted))
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>[stage.map,stage.shifted,stage.phase]),[id,false,'plan'])
 }
 console.log('倒潮钟、坠星渡横竖屏、触控、键盘、暂停、回溯与续玩通过')
}).catch(e=>{console.error(e);process.exitCode=1})
