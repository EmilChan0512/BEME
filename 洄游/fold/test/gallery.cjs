'use strict'
const assert=require('node:assert/strict')
const {launch,url,makeOutput}=require('./browser.cjs')
const out=makeOutput('gallery')
console.log(out)
launch(async({p,tap,shot,size})=>{
  await p.goto(url)
  await p.locator('[data-act="skin"][data-arg="minimal"]').tap()
  await tap('archive')
  assert.equal(await p.locator('[data-act="inspect"]').count(),0)
  await tap('tab','towers')
  assert.equal(await p.locator('[data-act="inspect"]').count(),7)
  await shot(out,'towers')
  await tap('inspect','saw')
  await shot(out,'saw')
  await tap('back')
  await tap('back')
  await tap('new')
  await tap('play')
  await tap('start')
  await p.evaluate(()=>slot.book.seen=Object.keys(foe))
  await tap('menu')
  const before=await p.evaluate(()=>[game.t,project(1,1),ui.tape.frames])
  await tap('archive')
  await tap('tab','enemies')
  const names=await p.evaluate(()=>Object.keys(foe))
  assert.equal(await p.locator('[data-act="inspect"]').count(),names.length)
  const read=()=>p.evaluate(()=>Array.from(document.querySelectorAll('#sheet canvas')).map(c=>{
    const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let visible=0,edge=0
    for(let i=0;i<d.length;i+=4){
      const x=i/4%c.width,y=Math.floor(i/4/c.width)
      if(d[i]===175&&d[i+1]===173&&d[i+2]===174||d[i+3]===0)continue
      visible++
      if(x<=1||y<=1||x+2>=c.width||y+2>=c.height)edge++
    }
    return {visible,edge}
  }))
  const views=await read()
  assert.equal(views.length,names.length)
  assert(views.every(v=>v.visible>800&&v.edge===0),JSON.stringify(views))
  await shot(out,'enemies')
  for(const [k,w,h] of [['king',1280,720],['nest',360,720],['gale',320,568],['husk',844,390]]){
    await size(w,h)
    await tap('inspect',k)
    await shot(out,k)
    const a=await p.evaluate(()=>ui.exhibit.angle)
    const r=await p.locator('#sculpt').boundingBox()
    await p.mouse.move(r.x+r.width*.3,r.y+r.height*.5)
    await p.mouse.down()
    await p.mouse.move(r.x+r.width*.7,r.y+r.height*.5,{steps:10})
    await p.mouse.up()
    assert(Math.abs(a-await p.evaluate(()=>ui.exhibit.angle))>1)
    const [v]=await read()
    assert(v.visible>2000&&v.edge===0,JSON.stringify(v))
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(()=>ui.modal),'archive')
  }
  await size(1440,900)
  await tap('back')
  assert.deepEqual(await p.evaluate(()=>[game.t,project(1,1),ui.tape.frames]),before)
  await tap('back')
  await p.waitForFunction(t=>game.t>t,before[0])
  console.log('图鉴 24 个模型、收集遮罩、拖动旋转、4 种尺寸和战场镜头恢复通过')
}).catch(e=>{console.error(e);process.exitCode=1})
