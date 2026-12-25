'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('../../test/browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../../折阵·断桥-美术试作.html')).href
const out=makeOutput('realms');console.log(out)
launch(async({p,tap,shot,size,errors})=>{
 await p.goto(url)
 await p.waitForFunction(()=>stage.hero.role==='mage')
 const tab=p.locator('[data-studio=realm]')
 assert(await tab.isVisible(),'no battlefield picker')
 await tab.click()
 const choose=id=>p.locator('[data-land="'+id+'"]').click()
 const ids=['nave','titan','library','sea','babel','moon','orrery']
 const names=new Set(),images=new Set()
 await tap('labRun')
 await p.waitForFunction(()=>stage.t>.45)
 await choose('sea')
 await tap('labPause')
 const status=()=>p.evaluate(()=>[stage.t,arenaUI.paused,stage.hero.hp,stage.enemies.map(e=>[e.id,e.hp,e.x,e.y]),stage.towers.map(t=>[t.id,t.x,t.y])])
 const before=await status()
 for(const id of ids){
  await choose(id)
  await shot(out,id)
  names.add(await p.locator('#labDesk header b').first().textContent())
  images.add(await p.evaluate(()=>{
   const d=$('depths').getContext('2d').getImageData(420,80,920,244).data
   let n=0;for(let i=0;i<d.length;i+=36)n+=d[i]+d[i+1]+d[i+2]
   return Math.floor(n/10000)
  }))
  assert.deepEqual(await status(),before)
 }
 assert.equal(names.size,7);assert.equal(images.size,7)
 await choose('library')
 await p.reload()
 await p.waitForFunction(()=>stage.hero.role==='mage')
 assert.equal(await p.evaluate(()=>Realms.id()),'library')
 await p.goto(url+'?realm=nave#heroes/oath')
 await p.waitForFunction(()=>stage.hero.role==='oath')
 assert.equal(await p.evaluate(()=>Realms.id()),'nave')
 await tap('labCue');await p.waitForFunction(()=>arenaUI.paused)
 await shot(out,'judgement')
 await size(390,844)
 await tab.click()
 for(const id of ids){
  await choose(id)
  assert(await p.evaluate(()=>{const el=$('lab').querySelector('.labScroll');return el.scrollWidth<=el.clientWidth+1}))
 }
 await choose('moon')
 await shot(out,'mobile')
 assert.deepEqual(errors,[])
 console.log('7 settings, live swap, pause, reload, deep link, 390px OK')
}).catch(e=>{console.error(e);process.exitCode=1})
