'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const out=makeOutput('retry')
const url=pathToFileURL(path.resolve(__dirname,'../../折阵·星环渡.html')).href
const inProgress={wave:2,hp:1,kills:50,held:['shield','shell'],offer:null,rail:2,mortar:9,x:2.1,y:4.18}
console.log(out)
launch(async({p,size,hit,shot})=>{
 const tap=id=>p.locator('#'+id).tap()
 const go=label=>p.locator('#dialogActions').getByText(label,{exact:true}).tap()
 const value=key=>p.evaluate(k=>JSON.parse(localStorage.getItem('fold.crossing.v1.'+k)),key)
 const save=()=>value('save')
 const check=async(w,h,name)=>{
  await size(w,h)
  await p.waitForTimeout(420)
  const off=await p.evaluate(()=>{
   const q=[...document.querySelectorAll('#curtain button,#dialogTitle,#badge,.score,.spoils .relic,#loudness')]
   return q.map(b=>{
    const a=b.getBoundingClientRect()
    return a.width&&(a.top<0||a.left<0||a.right>innerWidth||a.bottom>innerHeight)?b.outerHTML.slice(0,90):null
   }).filter(Boolean)
  })
  await shot(out,name+'-'+w)
  assert.deepEqual(off,[],name+' '+w)
 }
 const matrix=async name=>{
  for(const [w,h] of [[1440,900],[390,844],[667,375],[320,568]])await check(w,h,name)
 }
 // Every frame advances the same public input loop that the player uses.
 await p.addInitScript(()=>{
  let stamp=100,frame
  window.requestAnimationFrame=f=>{frame=f;return 1}
  window.advance=(n,cast=false)=>{
   for(let j=0;j<n;j++){
    if(cast&&Crossing.ready(stage))Game.perform()
    frame(stamp+=145)
   }
  }
 })
 const step=(n,cast=false)=>p.evaluate(([n,cast])=>advance(n,cast),[n,cast])
 const seed=async data=>{
  await p.evaluate(r=>localStorage.setItem('fold.crossing.v1.save',JSON.stringify(r)),data)
  await p.reload()
  await step(1)
 }
 await p.goto(url+'#first')
 await seed(inProgress)
 await tap('launch')
 await hit(1,5)
 await step(6)
 await tap('pause')
 assert.deepEqual(await save(),inProgress)
 await matrix('pause')
 await p.locator('#loudness').focus()
 await p.keyboard.press('Home')
 assert.equal((await value('mix')).master,0)
 await tap('modalSound')
 assert.equal((await value('mix')).master,65)
 await tap('modalSound')
 assert((await value('mix')).mute)
 await go('本波重布')
 await step(2)
 assert.deepEqual(await p.evaluate(()=>[stage.hero.x,stage.hero.y]),[2.1,4.18])
 await tap('launch')
 await step(78)
 await size(1440,900)
 await shot(out,'crown')
 const hp=await p.evaluate(()=>stage.enemies.find(e=>e.k==='crown').hp)
 assert.equal(Number(await p.locator('#boss').getAttribute('aria-valuenow')),Math.ceil(hp))
 await size(390,844);await step(8);await shot(out,'crown-phone')
 await step(70)
 assert.equal(await p.locator('#dialogTitle').textContent(),'星核破碎')
 assert.deepEqual(await save(),inProgress)
 await matrix('loss')
 await go('重开第一关')
 assert.equal(await p.locator('#dialogTitle').textContent(),'重新开始？')
 await p.keyboard.press('Escape')
 assert.equal(await p.locator('#dialogTitle').textContent(),'星核破碎')
 assert.deepEqual(await save(),inProgress)
 await go('恢复初始阵型')
 const after=await save()
 assert.deepEqual(after,{...inProgress,mortar:5})
 await tap('pause');await go('重开第一关');await go('重新开始')
 assert.equal((await save()).wave,0)
 await tap('launch')
 await p.evaluate(()=>{for(let j=0;j<190&&stage.phase==='fight';j++)advance(1,true)})
 assert(await p.evaluate(()=>Interlude.active()))
 const pending=await save()
 assert.equal(pending.offer.length,3)
 await p.reload()
 assert.deepEqual(await p.locator('#hand .card').evaluateAll(b=>b.map(v=>v.dataset.id)),pending.offer)
 await seed({...inProgress,hp:8,mortar:5,held:['sand','tome']})
 await tap('launch')
 await step(236,true)
 assert.equal(await p.locator('#dialogTitle').textContent(),'守桥成功')
 assert.equal(await save(),null)
 assert(await value('stars')>0)
 assert.equal(await p.locator('#message .lit').count(),await value('stars'))
 await matrix('win')
 await p.keyboard.press('Escape')
 assert(await p.locator('#curtain').isVisible())
 await go('返回标题')
 assert.equal(await p.locator('#record .lit').count(),await value('stars'))
 await p.waitForTimeout(850)
 await shot(out,'best')
 console.log('战时驻点回滚、静音与零音量、冠轮血条、失败重布、清档确认、波间刷新、星级及四种尺寸通过')
}).catch(e=>{console.error(e);process.exitCode=1})
