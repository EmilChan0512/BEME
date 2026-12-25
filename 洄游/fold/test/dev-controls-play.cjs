'use strict'
const {launch,makeOutput}=require('./browser.cjs')
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path')
const out=makeOutput('dev'),url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href
console.log(out)
launch(async({p,tap,size,shot})=>{
 await p.goto(url+'#mine')
 assert.equal(await p.locator('#devControls button:visible').count(),2)
 await tap('baseHP');await tap('enemyPower')
 const state=()=>p.evaluate(()=>[stage.hp,Bridge.strength(stage),stage.phase])
 assert.deepEqual(await state(),[10011,1.25,'plan'])
 await p.reload()
 assert.deepEqual(await state(),[10011,1.25,'plan'])
 await tap('go');await p.waitForFunction(()=>stage.enemies.length)
 await tap('go')
 const hp=await p.evaluate(()=>stage.enemies[0].hp)
 await tap('enemyPower');await tap('baseHP')
 assert(await p.evaluate(()=>arenaUI.paused))
 assert(Math.abs((await p.evaluate(()=>stage.enemies[0].hp))/hp-1.2)<.0001)
 assert.deepEqual(await state(),[20010,1.5,'fight'])
 await p.reload()
 assert.deepEqual(await state(),[20010,1.5,'plan'])
 await tap('voyage');await tap('depart')
 assert.deepEqual(await state(),[12,1,'plan'])
 await tap('baseHP');await tap('enemyPower');await p.reload()
 assert.deepEqual(await state(),[10011,1.25,'plan'])
 const check=async label=>{
  const failures=await p.evaluate(()=>{
   const bounds=Array.from(document.querySelectorAll('#hud button,#meter,#bottomBar button,#shiftAction,#cargoAction,#devControls button')).filter(e=>e.offsetWidth)
   const bad=[]
   for(const e of bounds){
    const r=e.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2
    if(r.left<0||r.right>innerWidth+.5||r.top<0||e.scrollWidth>e.clientWidth+2||e.tagName==='BUTTON'&&!e.contains(document.elementFromPoint(x,y)))bad.push(e.id||e.dataset.act)
   }
   for(const q of stage.slots){
    const [x,y]=screenPt(q)
    if(document.elementFromPoint(x,y)?.closest('#devControls'))bad.push(q.id)
   }
   return bad
  })
  if(failures.length)await shot(out,label)
  assert.deepEqual(failures,[],label)
 }
 for(const id of ['mine','valley','cargo','delta','coil','spire','tide','rift']){
  await p.goto(url+'#'+id)
  await p.waitForFunction(k=>stage.map===k&&!stage.run,id)
  if(id!=='mine'){await tap('baseHP');await tap('enemyPower')}
  for(const [w,h] of [[320,568],[390,844],[568,320],[768,1024],[844,390],[1024,720],[1366,768]]){
   await size(w,h);await check(id+w)
   if(id==='rift'&&[320,390,568,1366].includes(w))await shot(out,id+w)
  }
  if(id==='mine'){
   await tap('enemyPower')
   for(const [w,h] of [[375,667],[550,340],[821,600],[951,700]]){
    await size(w,h);await check(id+w)
   }
  }
 }
 console.log('研发按钮点击、暂停生效、刷新、远征隔离及八图横竖屏布局通过')
}).catch(e=>{console.error(e);process.exitCode=1})
