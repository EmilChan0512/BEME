'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('../../test/browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../../折阵·断桥-美术试作.html')).href
const out=makeOutput('poses');console.log(out)
launch(async({p,tap,shot,errors})=>{
 await p.goto(url)
 await p.waitForFunction(()=>stage.hero.role==='mage')
 const portrait=p.locator('[data-studio="pose"]')
 assert(await portrait.isVisible(),'missing portrait toggle')
 await portrait.click()
 const names=new Set()
 for(const role of ['mage','guard','ranger','frost','smith','shade','oath']){
  await tap('labHero',role)
  const data=await p.evaluate(()=>{
   const s=stage,h=s.hero
   const samples=[0,1.35,2.2,4.8].map(time=>{
    const before=[faces.n,lines.n,shadows.n]
    Guardians.model({...s},time)
    const n=faces.n
    ;[faces.n,lines.n,shadows.n]=before
    return n
   })
   const [x,y]=screenPt(h,1.65)
   return {samples,ratio:S/scale0,x,y,name:document.querySelector('[data-pose-name]').textContent}
  })
  assert(data.ratio>2&&data.x>600&&data.x<1250&&data.y>200&&data.y<630,JSON.stringify(data))
  console.log(role,data.samples)
  assert(new Set(data.samples).size>1,role+' must animate real geometry')
  names.add(data.name)
  await p.waitForTimeout(1300)
  await shot(out,role)
 }
 assert.equal(names.size,7)
 await tap('labFit')
 assert.equal(await p.evaluate(()=>Studio.showing(stage)),false)
 await p.locator('[data-closeup]').click()
 await tap('labToggle')
 await p.waitForTimeout(160)
 assert(Math.abs(await p.evaluate(()=>screenPt(stage.hero,1.63)[0]-(LabUI.bounds().left+W)/2))<3)
 await tap('labToggle')
 await tap('labRun')
 await p.waitForFunction(()=>stage.t>.1)
 assert.equal(await p.evaluate(()=>S/scale0),1)
 await tap('labPause')
 const a=await p.evaluate(()=>stage.t)
 await p.waitForTimeout(320)
 assert.equal(await p.evaluate(()=>stage.t),a)
 await tap('labInstant')
 await p.waitForFunction(()=>stage.phase==='won'||stage.phase==='limit')
 assert(await p.evaluate(()=>Guardians.pose(stage,2).end))
 assert.deepEqual(errors,[])
 console.log([...names].join(' / '),'OK')
}).catch(e=>{console.error(e);process.exitCode=1})
