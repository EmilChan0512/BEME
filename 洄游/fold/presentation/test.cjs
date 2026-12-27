'use strict'
// Verify the two smallest extensions: a stylesheet and a scene consumer.
// Both are built in an empty directory, using the exact shipping scripts.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('../test/browser.cjs')
const {build}=require('./build.cjs')
const out=makeOutput('fold-view')
const url=file=>pathToFileURL(file).href
fs.writeFileSync(path.join(out,'sample.css'),':root{--sample:1}#launch{outline:3px solid #c94}')
fs.writeFileSync(path.join(out,'sample.js'),`function openScene(canvas){
 const context=canvas.getContext('webgl2')
 return {context,frame(f){
  window.lastFrame=f
  try{f.hero.hp=-999}catch{window.invalidWrites=true}
  try{f.towers.push({})}catch{window.blockedTower=true}
  context.clearColor(0,.3,.2,1)
  context.clear(context.COLOR_BUFFER_BIT)
 }}
}`)
async function verify(){
 const base={id:'sample',tag:'sample',dir:out,css:{common:['sample.css']}}
 const css=build(base,{out})
 const fake=build({...base,id:'probe',tag:'probe',scene:['sample.js'],
  files:{crossing:'DEMO-TEST.html',bridge:'DEMO-TEST-LAB.html'},
  titles:{crossing:'DEMO TEST',bridge:'DEMO TEST LAB'}},{out})
 for(const [entry,file] of Object.entries(css)){
  const {js}=require(entry==='crossing'?'../story/build.cjs':'../studies/art/build.cjs').page()
  for(const name of [file,fake[entry]]){
   const html=fs.readFileSync(name,'utf8')
   assert(html.includes(js),'theme changed the original application')
   assert(!html.includes('THREE.WebGLRenderer'))
   assert(!html.includes('function openScene')||name===fake[entry])
  }
 }
 await launch(async({p})=>{
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1})
  let baseline={}
  for(const page of [css,fake])for(const entry of ['crossing','bridge']){
   const story=entry==='crossing',probe=page===fake
   await p.goto(url(page[entry])+(story?'#first':'#heroes/mage'))
   const result=await p.evaluate(({story,probe})=>{
    if(!story)LabUI.action('labRun')
    else Game.perform()
    for(let i=0;i<320;i++){
     if(story)Crossing.tick(stage)
     else Bridge.tick(stage)
     if(i%40===0)bridgeScene(stage,stage.t,arenaUI)
    }
    if(probe){
     const frame=window.lastFrame
     const visited=new WeakSet(),shared=[]
     function collect(x){
      if(!x||typeof x!=='object'||visited.has(x))return
      visited.add(x)
      for(const key of Object.keys(x))collect(x[key])
     }
     function check(x){
      if(!x||typeof x!=='object')return
      if(visited.has(x)||!Object.isFrozen(x))shared.push(Object.keys(x).join(','))
      for(const key of Object.keys(x))check(x[key])
     }
     collect(stage)
     check(frame)
     if(shared.length)throw Error('Shared or mutable objects: '+shared)
     if(Object.isFrozen(stage.hero)||Object.isFrozen(stage.field))throw Error('Froze live stage')
     if(!window.invalidWrites||!window.blockedTower||frame.hero.hp!==stage.hero.hp)throw Error('Write leaked')
    }
    return {
     css:getComputedStyle(document.documentElement).getPropertyValue('--sample'),
     custom:!!sceneRenderer,prefix:FoldProfile,stage:stage.phase,t:stage.t,
     score:[stage.hero.hp,stage.enemies.length,stage.stats.killed],
     values:{...localStorage},three:typeof THREE
    }
   },{story,probe})
   assert.equal(result.css,'1')
   assert.equal(result.three,'undefined')
   assert.equal(result.custom,probe)
   assert(result.t>5)
   assert.equal(result.prefix,'fold.'+(probe?'probe':'sample')+'.'+entry+'.v1.')
   const writes=Object.keys(result.values).filter(key=>baseline[key]!==result.values[key])
   assert(writes.length&&writes.every(key=>key.startsWith(result.prefix)),JSON.stringify(writes))
   for(const key of Object.keys(baseline))assert.equal(result.values[key],baseline[key])
   baseline=result.values
   if(!probe)scores[entry]=result.score
   else assert.deepEqual(result.score,scores[entry])
   if(probe){
    assert.equal(await p.title(),story?'DEMO TEST':'DEMO TEST LAB')
    if(story){
     await p.locator('#pause').evaluate(button=>button.click())
     assert.match(await p.locator('#dialogKicker').innerText(),/^DEMO TEST/)
    }else{
     const [download]=await Promise.all([
      p.waitForEvent('download'),
      p.locator('[data-act=labExport]').evaluate(button=>button.click())
     ])
     assert.equal(download.suggestedFilename(),'DEMO-TEST-LAB-heroes.json')
     await p.goto(url(page[entry])+'#mine')
     await p.locator('#mapName').click()
     assert.equal(await p.locator('#panelTitle').textContent(),'DEMO TEST LAB · 选择关卡')
     await p.locator('#pane [data-act="voyage"]').click()
     assert.equal(await p.locator('#panelTitle').textContent(),'DEMO TEST LAB · 多图远征')
     // A tall build menu may place a button under the just-released finger.
     await p.setViewportSize({width:390,height:844})
     await p.goto(url(page[entry])+'#valley')
     await p.reload()
     await p.addStyleTag({content:`
      #options:not([hidden]){position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-height:none!important}
      #options [data-arg="rail"]{position:absolute;inset:0;z-index:5;width:100%;height:100%}
     `})
     const pos=await p.evaluate(()=>[...screenPt(Bridge.pad(stage,'east')),stage.money])
     await p.touchscreen.tap(pos[0],pos[1])
     assert.equal(await p.evaluate(()=>stage.money),pos[2],'opening a menu must not purchase a tower')
     assert.equal(await p.evaluate(()=>arenaUI.pick),'east')
     await p.locator('#options [data-arg="rail"]').tap()
     assert.equal(await p.evaluate(()=>Bridge.on(stage,'east')?.k),'rail')
    }
   }
  }
 })
 console.log('CSS-only and scene-only extensions, unmodified application, immutable display frames, independent storage ✓')
}
const scores={}
verify().catch(e=>{console.error(e);process.exitCode=1})
