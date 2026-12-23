'use strict'
const {launch,makeOutput}=require('./browser.cjs')
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const out=makeOutput('cargo-play')
const url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href
console.log(out)
launch(async ({p,tap,hit,size,shot})=>{
 const spot=async id=>hit(...await p.evaluate(k=>{const a=Bridge.pad(stage,k);return [a.x,a.y,a.z]},id))
 const build=async(id,k)=>{
  await spot(id);await tap('build',k)
  assert.equal(await p.evaluate(x=>Bridge.on(stage,x)?.k,id),k)
 }
 const map=async id=>{await tap('maps');await tap('map',id)}
 const wait=phase=>p.waitForFunction(k=>stage.phase===k,phase,{timeout:18000})
 const state=()=>p.evaluate(()=>[stage.map,stage.wave,stage.money,stage.open,stage.cargo])
 const dismantle=async()=>{await tap('cargo');await tap('dismantle')}
 await p.goto(url)
 await tap('mute')
 await build('back','wall')
 // Make a legacy single-slot checkpoint and migrate it after opening the new map.
 await p.evaluate(()=>{
  localStorage.setItem(paramKey,localStorage.getItem(mapKey('mine')))
  localStorage.removeItem(mapKey('mine'))
 })
 await p.goto(url+'#cargo')
 await p.waitForFunction(()=>stage.map==='cargo')
 for(const [w,h] of [[320,568],[390,844],[568,320],[844,390],[1280,800]]){
  await size(w,h)
  const missed=await p.evaluate(()=>stage.slots.filter(q=>stageHit(...screenPt(q))!==q.id||cargoHit(...screenPt(q))).map(q=>q.id))
  assert.deepEqual(missed,[],'布防命中 '+w)
  assert(await p.evaluate(()=>[...document.querySelectorAll('body>header button,body>footer button,#meter,#cargoAction')].filter(e=>e.offsetWidth).every(e=>{
   const b=e.getBoundingClientRect()
   return b.left>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+2
  })),'布局 '+w)
  await shot(out,'plan-'+w)
 }
 await hit(...await p.evaluate(()=>{const a=Bridge.cable(0);return [a.x,a.y,a.z+.75]}))
 await tap('dismantle')
 assert.deepEqual(await state(),['cargo',0,10,true,'gone'])
 await p.keyboard.press('z')
 assert.deepEqual(await state(),['cargo',0,7,false,'loaded'])
 await tap('go');await tap('go')
 await p.keyboard.press('c')
 assert.deepEqual(await state(),['cargo',0,7,false,'moving'])
 await tap('go')
 await p.waitForFunction(()=>stage.crate?.hp>0)
 await tap('go')
 await shot(out,'crate')
 await p.reload()
 assert.deepEqual(await state(),['cargo',0,7,false,'loaded'])
 await tap('go');await tap('go')
 await p.keyboard.press('b')
 assert.deepEqual(await state(),['cargo',0,7,true,'moving'])
 await tap('retry');await p.locator('#dialog [data-act=retry]').click()
 await dismantle()
 await build('south','rail');await build('back','wall')
 await p.reload()
 assert.deepEqual(await state(),['cargo',0,3,true,'gone'])
 assert(await p.locator('#trigger').isDisabled())
 await p.keyboard.press('b')
 assert(!(await p.locator('#dialog').isVisible()))
 for(let i=0;i<3;i++)await tap('rate')
 await tap('go');await wait('clear')
 await tap('next');await p.reload()
 assert.deepEqual(await state(),['cargo',1,7,true,'gone'])
 await map('mine')
 assert.deepEqual(await state(),['mine',0,4,false,null])
 await map('cargo')
 assert.deepEqual(await state(),['cargo',1,7,true,'gone'])
 await tap('maps');await tap('restart');await tap('fresh')
 assert.deepEqual(await state(),['cargo',0,7,false,'loaded'])
 for(let i=0;i<3;i++)await tap('rate')
 await tap('trigger');await tap('policy','2')
 for(let i=0;i<5;i++){
  if(!i){await build('west','rail');await build('back','wall')}
  if(i===1){await size(390,844);await build('east','rail')}
  if(i===2)await build('near','bell')
  if(i===3){await size(1280,800);await build('south','rail')}
  if(i===4){
   await p.reload()
   assert.deepEqual(await state(),['cargo',4,5,false,'loaded'])
   for(let j=0;j<3;j++)await tap('rate')
   await build('bend','rail')
  }
  await shot(out,'wave-'+(i+1))
  await tap('go')
  await wait(i===4?'won':'clear')
  console.log('cargo',i+1,await p.evaluate(()=>[stage.hp,stage.money,stage.stats.crushed,stage.stats.bonus]))
  if(i<4)await tap('next')
 }
 assert((await p.locator('#dialog').textContent()).includes('守住 2 箱'))
 await shot(out,'won')
 await p.locator('#dialog [data-act=maps]').tap()
 await tap('map','mine')
 assert.deepEqual(await state(),['mine',0,4,false,null])
 assert.equal(await p.evaluate(()=>gl?.getError()||0),0)
 console.log('悬仓触控、键盘、暂停放货、拆仓撤销、刷新续关、旧存档兼容和五波实战通关通过')
}).catch(e=>{console.error(e);process.exitCode=1})
