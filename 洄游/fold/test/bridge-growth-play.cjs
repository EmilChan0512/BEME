'use strict'
const {launch,makeOutput}=require('./browser.cjs')
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict')
const out=makeOutput('growth'),url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href
console.log(out)
launch(async({p,tap,hit,shot,size})=>{
 await p.goto(url+'#run')
 await p.locator('#voyageSeed').fill('2')
 await p.locator('.skillBook > summary').tap()
 assert.equal(await p.locator('.skillBook .skillLine').count(),39)
 await p.locator('.skillBook > summary').tap()
 await tap('depart')
 const spot=async id=>hit(...await p.evaluate(id=>{const a=Bridge.pad(stage,id);return [a.x,a.y,a.z]},id))
 const fit=async name=>{
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('dialog[open], dialog[open] button, #options:not([hidden]), #options button')].filter(el=>el.offsetWidth).filter(el=>{
   const b=el.getBoundingClientRect()
   return b.left<0||b.right>innerWidth+1||el.scrollWidth>el.clientWidth+2
  }).map(el=>el.innerText)),[])
  await shot(out,name)
 }
 const choices=()=>p.locator('[data-act=train]').evaluateAll(items=>items.map(el=>el.dataset.arg))
 await size(320,568);await spot('south');await fit('build')
 assert.equal(await p.locator('[data-act=build]').count(),4)
 await tap('build','saw');await size(1366,768)
 await spot('back');await tap('build','wall')
 await tap('trigger');await tap('policy','2')
 const speed=async()=>{await tap('mute');for(let i=0;i<3;i++)await tap('rate')}
 await speed()
 for(let n=0;n<3;n++){
  if(n===1){await spot('east');await tap('build','mortar')}
  if(n===2){await spot('west');await tap('build','rail')}
  await tap('go')
  if(n===1){
   await p.waitForFunction(()=>stage.shots.some(q=>q.kind==='shell'))
   await shot(out,'battle')
  }
  await p.waitForFunction(()=>stage.phase!=='fight',null,{timeout:30000})
  const stats=await p.evaluate(()=>stage.towers.map(t=>[t.k,Math.round(t.damage)]))
  console.log(n+1,stats)
  assert(stats.some(([k,d])=>k==='saw'&&d>0))
  if(n)assert(stats.some(([k,d])=>k==='mortar'&&d>0))
  if(n<2){
   const ids=await choices()
   assert(ids.includes('sawPower'))
   if(!n){
    const key='fold.bridge.voyage.v1'
    const checkpoint=await p.evaluate(k=>localStorage.getItem(k),key)
    await tap('redraw')
    const b=await choices()
    assert.equal(new Set([...ids,...b]).size,6)
    await p.reload()
    assert.deepEqual(await choices(),b)
    assert(await p.locator('[data-act=redraw]').isDisabled())
    await p.evaluate(([k,value])=>localStorage.setItem(k,value),[key,checkpoint])
    await p.reload()
    await tap('train','sawPower')
    await speed()
   }else{
    await fit('stack')
    await size(320,568);await fit('stack-mobile')
    await size(1366,768)
    await tap('train','sawPower')
    await p.reload()
    assert.equal(await p.evaluate(()=>stage.run.skills.sawPower),2)
    await spot('south');await fit('stats')
    assert((await p.locator('.towerStats').innerText()).includes('12.54'))
    await p.locator('#options [data-act=close]').tap()
    await speed()
   }
  }

 }
 assert.equal(await p.evaluate(()=>stage.phase),'won')
 await fit('mods')
 assert.equal(await p.locator('[data-act=pickMod][data-arg=quake]').count(),1)
 await tap('pickMod','coldBlade');await tap('deal','supply');await tap('travel','cargo')
 await p.reload();await tap('maps')
 assert.deepEqual(await p.evaluate(()=>[stage.run.perks,stage.run.skills]),[['coldBlade'],{sawPower:2}])
 await fit('journal')
 console.log('飞锯、抛石、叠加、重抽、刷新、过图专属改装和手记通过')
}).catch(e=>{console.error(e);process.exitCode=1})
