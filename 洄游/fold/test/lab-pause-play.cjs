'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch}=require('./browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href
launch(async({p,c,tap,size})=>{
 const pause=p.locator('[data-act=labPause]')
 const input=async(k,v)=>{
  const box=p.locator('input[type=number][data-param='+k+']')
  await box.fill(String(v));await box.press('Tab')
 }
 const touch=await c.newCDPSession(p)
 const press=async({mobile=false,offset=0,start=''}={})=>{
  const b=await pause.boundingBox(),x=b.x+b.width/2+offset,y=b.y+b.height/2
  if(!mobile)await p.mouse.move(x,y)
  if(start)await p.evaluate(act=>LabUI.action(act),start)
  if(mobile)await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  else await p.mouse.down()
  await p.waitForFunction(()=>window.down!==undefined)
  const at=await p.evaluate(()=>window.down)
  assert(!at.paused&&at.phase==='fight','press during playback')
  // Hold across two meter refreshes. Capture time on the event itself to
  // distinguish a missed press from a late pause on release.
  await p.waitForTimeout(225)
  const frozen=async()=>assert.deepEqual(await p.evaluate(()=>[arenaUI.paused,stage.t]),[true,at.t])
  await frozen()
  if(mobile)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  else await p.mouse.up()
  await p.waitForTimeout(110)
  await frozen()
  assert.match(await p.locator('#labReport').innerText(),/已暂停/)
  assert.equal(await pause.getAttribute('aria-label'),'继续')
  await p.evaluate(()=>delete window.down)
  return at.t
 }
 await p.addInitScript(()=>{
  document.addEventListener('pointerdown',e=>{
   if(e.target.closest('[data-act=labPause]'))window.down={t:stage.t,paused:arenaUI.paused,phase:stage.phase}
  },true)
 })
 for(const hash of ['#physics/tether','#lab']){
  await p.goto(url+hash)
  await p.waitForFunction(physics=>stage.lab&&!!stage.pile===physics,hash!=='#lab')
  await tap('labRun')
  await p.waitForFunction(()=>stage.t>.2)
  const t=await press()
  await pause.press('Enter')
  await p.waitForFunction(t=>!arenaUI.paused&&stage.t>t,t)
  await tap('labRate');await tap('labRate')
  await press({offset:-12})
  await tap('labPause')
  assert(!await p.evaluate(()=>arenaUI.paused))
  await press()
  if(hash==='#lab')continue
  await tap('labStep')
  await size(390,844)
  await tap('labPause')
  await press({mobile:true})
  await size(1440,900)
  await input('count',120);await input('spacing',.05)
  await input('opening',30)
  await tap('labSide','enemy')
  await input('hp',100000);await input('speed',.1)
  await tap('labSide','tower')
  for(const start of ['labInstant','labCue']){
   const stopped=await press({start})
   await tap('labStep')
   assert(Math.abs(await p.evaluate(()=>stage.t)-stopped-1/60)<1e-6)
  }
 }
 console.log('普通实验室与物理实验室按下即停，鼠标、触屏、键盘、倍速、逐帧、测算和事件定位可中断')
}).catch(e=>{console.error(e);process.exitCode=1})
