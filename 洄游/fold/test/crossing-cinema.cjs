'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../折阵·星环渡.html')).href
const out=makeOutput('premiere')
console.log(out)
launch(async({p,shot,size})=>{
 const tap=id=>p.locator('#'+id).tap()
 const until=id=>p.locator('#'+id).waitFor({state:'visible',timeout:18000})
 const data=()=>p.evaluate(()=>[stage.t,stage.stats.heroCasts.nova,document.body.dataset.screen])
 // Step browser frames instead of manipulating the simulation or the camera.
 await p.addInitScript(()=>{
  let time=100,call
  window.requestAnimationFrame=f=>{call=f;return 1}
  window.step=n=>{for(let j=0;j<n;j++){time+=100;call(time)}}
 })
 const step=n=>p.evaluate(n=>window.step(n),n)
 for(const [w,h] of [[1366,768],[390,844]]){
  await size(w,h);await p.goto(url+'?w='+w+'#intro');await until('cinema')
  assert.equal(await p.locator('#sound').getAttribute('aria-label'),'开启声音')
  await tap('sound')
  assert.equal(await p.locator('#sound').getAttribute('aria-label'),'静音')
  assert(await p.evaluate(()=>!Chimes.settings.mute&&audioContext!=null))
  await step(11);await shot(out,'core-'+w)
  assert(Math.abs((await data())[0]-1)<.03)
  await tap('freeze')
  const d=await data()
  await step(4);assert.deepEqual(await data(),d)
  await tap('freeze')
  await step(25);await shot(out,'column-'+w)
  await step(20);await shot(out,'mage-'+w)
  await step(9);await shot(out,'nova-'+w)
  assert.equal((await data())[1],1)
  await step(32);await shot(out,'overlook-'+w)
  await step(15);await until('home')
  await p.waitForTimeout(1950);await shot(out,'title-'+w)
  assert.equal(await p.evaluate(()=>localStorage.getItem('fold.crossing.v1.save')),null)
  await tap('enter')
  await step(5);await shot(out,'arrive-'+w)
  assert(await p.evaluate(()=>Premiere.arriving()))
  if(w<500){
   await p.touchscreen.tap(w/2,h/2)
   assert.equal(await p.evaluate(()=>localStorage.getItem('fold.crossing.v1.save')),null)
  }else await step(14)
  assert(!await p.evaluate(()=>Premiere.arriving()))
  await step(1)
  await shot(out,'board-'+w)
  const camera=await p.evaluate(()=>{
   const from=project(stage.hero.x,stage.hero.y)
   Lens.fit(true)
   const to=project(stage.hero.x,stage.hero.y)
   return Math.hypot(from[0]-to[0],from[1]-to[1])
  })
  assert(camera<.01)
 }
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.goto(url+'?reduce')
 await until('home')
 await tap('enter');assert(!await p.evaluate(()=>Premiere.arriving()))
 // A browser that denies disk storage can still keep this session's
 // formation while the player switches between the title and the bridge.
 await p.addInitScript(()=>{
  Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}})
 })
 await p.goto(url+'?ephemeral#first')
 await tap('rail');await p.locator('#pads .lit').nth(4).tap()
 assert.equal(await p.evaluate(()=>stage.lab.tiles.rail),7)
 await tap('pause');await p.locator('#dialogActions').getByText('返回标题',{exact:true}).tap()
 await tap('enter')
 assert.equal(await p.evaluate(()=>stage.lab.tiles.rail),7)
 console.log('首次手势开启声音、禁用本地存储时会话内续局通过')
 console.log('演示、暂停、落镜、主动跳过、初次进关、减少动画及零存档污染通过')
}).catch(e=>{console.error(e);process.exitCode=1})
