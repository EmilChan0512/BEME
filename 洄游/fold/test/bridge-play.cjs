const {launch,makeOutput}=require('./browser.cjs')
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const out=makeOutput('bridge-play')
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../../折阵·断桥.html'))).href
console.log(out)
launch(async ({p,tap,hit,size,pos,shot})=>{
 await p.goto(process.argv[2]?url+'#mine':url)
 const spot=async id=>hit(...await p.evaluate(k=>{const a=Bridge.pad(stage,k);return [a.x,a.y,a.z]},id))
 const build=async(id,k)=>{await spot(id);await tap('build',k);assert.equal(await p.evaluate(x=>Bridge.on(stage,x)?.k,id),k)}
 const wait=phase=>p.waitForFunction(k=>stage.phase===k,phase,{timeout:18000})
 await p.evaluate(()=>localStorage.setItem('campaign-check','untouched'))
 await tap('mute')
 for(const w of [320,390,568,844,1280]){
  await size(w,w===320?568:w===390?844:w===568?320:w===844?390:800)
  assert.equal(await p.evaluate(()=>[...document.querySelectorAll('body>header button,body>footer button,#meter')].filter(e=>e.offsetWidth).every(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+2})),true,'布局 '+w)
  const missed=await p.evaluate(()=>stage.slots.filter(q=>stageHit(...screenPt(q))!==q.id).map(q=>q.id))
  assert.deepEqual(missed,[],'布防命中 '+w)
  await shot(out,'map'+w)
 }
 await build('east','rail')
 await tap('undo')
 await build('south','rail')
 await build('back','wall')
 await p.reload()
 assert.equal(await p.evaluate(()=>stage.money),0)
 await tap('go');await p.waitForFunction(()=>stage.t>.3)
 await tap('go')
 const t=await p.evaluate(()=>stage.t)
 await p.waitForTimeout(125)
 assert.equal(await p.evaluate(()=>stage.t),t)
 await p.keyboard.press('b')
 assert(await p.evaluate(()=>stage.open))
 await tap('retry');await p.locator('#dialog [data-act=retry]').click()
 assert.deepEqual(await p.evaluate(()=>[stage.open,stage.money,stage.hp]),[false,0,12])
 const h=await p.evaluate(()=>screenPt(stage.hero,1))
 await p.mouse.move(...h);await p.mouse.down();await p.mouse.move(...await pos(-6,9,3),{steps:5});await p.mouse.up()
 assert.equal(await p.evaluate(()=>stage.hero.z),3)
 await tap('undo')
 for(const map of ['mine','valley']){
  if(map==='valley'){
   await p.locator('#dialog [data-act=map]').first().click()
   await size(390,844)
   await build('south','rail')
   await build('back','wall')
  }
  await tap('trigger');await tap('policy','2')
  if(map==='mine')for(let i=0;i<3;i++)await tap('rate')
  for(let i=0;i<3;i++){
   if(i===1)await build('east','rail')
   if(i===2){await spot('south');await tap('up','south')}
   await tap('go')
   await wait(i===2?'won':'clear')
   console.log(map,i,await p.evaluate(()=>[stage.hp,stage.money,stage.stats.crushed,stage.stats.bonus]))
   if(i<2)await tap('next')
  }
  await shot(out,'won-'+map)
 }
 assert.equal(await p.evaluate(()=>localStorage.getItem('campaign-check')),'untouched')
 assert.equal(await p.evaluate(()=>gl instanceof CanvasRenderingContext2D?Number(gl.isContextLost()):gl?.getError()||0),0)
 console.log('离线双图六波通关、重布、撤销、续玩、暂停收桥、跨层拖动与触控通过')
}).catch(e=>{console.error(e);process.exitCode=1})
