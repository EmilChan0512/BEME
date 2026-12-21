'use strict'
const {launch,url,makeOutput}=require('./browser.cjs')
const assert=require('node:assert/strict')
const out=makeOutput('canvas')
console.log(out)
launch(async({p,tap,hit,shot,state,size})=>{
  await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(k,...rest){
      return k.startsWith('webgl')?null:original.call(this,k,...rest)
    }
  })
  await p.goto(url)
  assert(await p.evaluate(()=>!gl&&!!flat))
  await shot(out,'cover')
  await tap('new')
  await tap('play')
  await hit(-4.35,1.72)
  await tap('build','rail')
  assert.equal((await state())[3],4)
  await shot(out,'field')
  await p.evaluate(()=>{
    const old=drawWorld
    window.costs=[]
    drawWorld=(...args)=>{
      const t=performance.now()
      old(...args)
      window.costs.push(performance.now()-t)
    }
  })
  await tap('start')
  await p.waitForFunction(()=>game.t>1.4)
  await tap('start')
  await shot(out,'hit')
  const perf=await p.evaluate(()=>{
    costs.sort((a,b)=>a-b)
    return {frames:costs.length,ms:Math.round(costs[Math.floor(costs.length*.5)]),canvas:[canvas.width,canvas.height]}
  })
  console.log('Canvas',perf)
  await size(390,844)
  await shot(out,'phone')
  assert(perf.frames>=4)
  console.log('WebGL 不可用时离线建造、战斗、暂停、切换尺寸通过')
},{viewport:{width:1120,height:680}}).catch(e=>{console.error(e);process.exitCode=1})
