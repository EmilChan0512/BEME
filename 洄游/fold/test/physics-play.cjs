'use strict'
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'), path=require('node:path')
const {launch,makeOutput}=require('./browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href+'#physics'
const out=makeOutput('physics')
console.log(out)
launch(async({p,tap,size,shot})=>{
 await p.goto(url)
 await p.waitForFunction(()=>stage.pile)
 const choose=async k=>p.locator('[data-choice=scene]').selectOption(k)
 const scenes=await p.evaluate(()=>Object.keys(Pile.scenes))
 for(const k of scenes){
  await choose(k)
  await tap('labRun')
  const r=await p.evaluate(k=>{
   LabUI.action('labRun');arenaUI.paused=true
   const s=stage
   function matched(){
    const effect=name=>s.fx.some(q=>q.kind===name&&q.age>.08)
    const shot=name=>s.shots.some(q=>q.kind===name&&q.age>.12)
    switch(k){
     case 'pile':return s.stats.peak>=2&&s.enemies.some(q=>q.flight&&q.z>1)
     case 'charge':return effect('breach')&&s.stats.breaches
     case 'stomp':return effect('quake')&&s.stats.quakes>0
     case 'flight':return shot('direct')&&s.enemies.length>=8
     case 'shock':return effect('arc')&&s.enemies.some(q=>q.shockUntil>s.t)&&s.enemies.length>=7
     case 'mortar':return s.enemies.some(q=>q.burnUntil>s.t)&&s.shots.some(q=>q.kind==='shell'&&q.age>q.fuse+.23)
     case 'cut':return s.enemies.some(q=>q.bleedUntil>s.t)&&s.shots.some(q=>q.kind==='blade'&&q.back)
     case 'relay':return s.stats.spikes&&s.enemies.some(q=>q.flight)
     case 'convoy':return s.stats.tossed&&s.enemies.some(q=>q.flight&&q.z>1.1)
     case 'domino':return s.stats.series>1&&effect('clash')
     case 'leap':return effect('vault')
     case 'ladder':return s.stats.scaled>0&&s.enemies.some(e=>e.scaling&&e.run>Bridge.on(s,'wall').run)
     case 'gate':return s.stats.airReturns&&s.t-s.seal.warp<.2
     case 'frost':return effect('shatter')
     case 'star':return s.enemies.some(e=>e.orbit&&e.z>2.8)
     case 'bond':return s.stats.echoes&&s.enemies.some(e=>e.linked)
     default:return s.t>4
    }
   }
   while(s.phase==='fight'&&s.t<60&&!matched())Bridge.tick(s)
   LabUI.meter()
   return [!!matched(),s.t,s.enemies.length]
  },k)
  console.log(k,r)
  await shot(out,k)
  assert(r[0],k)
 }
 await choose('charge')
 for(const [w,h] of [[320,568],[375,667],[390,844],[568,320],[720,880],[844,390],[1024,600],[1280,720]]){
  await size(w,h)
  if(await p.locator('#lab.folded').count())await tap('labToggle')
  await choose('stomp')
  const pos=await p.evaluate(()=>screenPt(Bridge.on(stage,'wall'),.6))
  await p.touchscreen.tap(...pos)
  await shot(out,'inspect-'+w)
  assert(await p.locator('#labInspect').isVisible(),'inspect wall '+w)
  await tap('inspectClose')
  await tap('labRun')
  await tap('labPause')
  await tap('labStep')
  await shot(out,'play-'+w)
  const toolbar=await p.locator('.labToolbar').boundingBox()
  assert(toolbar.x>=0&&toolbar.x+toolbar.width<=w,'toolbar width '+w)
  assert(await p.evaluate(()=>arenaUI.paused))
 }
 console.log('物理预设、轨迹、状态、触屏与逐帧通过')
}).catch(e=>{console.error(e);process.exitCode=1})
