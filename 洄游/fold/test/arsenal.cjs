'use strict'
const assert=require('node:assert/strict')
const {launch,url,makeOutput}=require('./browser.cjs')
const out=makeOutput('arsenal')
console.log(out)
launch(async({p,tap,hit,shot,size})=>{
  await p.goto(url)
  await tap('archive')
  await tap('tab','towers')
  for(const key of ['rail','wall','bell','pod','saw','well','mortar']){
    await tap('inspect',key)
    const tabs=p.locator('[data-act="tier"]')
    assert.equal(await tabs.count(),4,'模型可以切换四种形态')
    const frames=new Set()
    for(let i=0;i<4;i++){
      await tabs.nth(i).tap()
      assert((await p.locator('#tierNote').innerText()).length>2)
      const pixels=await p.evaluate(()=>{
        const c=$('sculpt'),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
        let n=0
        for(let i=0;i<data.length;i+=52)n=(Math.imul(n,31)+data[i])|0
        return n
      })
      frames.add(pixels)
      if(key==='rail')await shot(out,'rail'+i)
    }
    assert.equal(frames.size,4,key)
    await tap('back')
  }
  await tap('back')
  await tap('new')
  await tap('play')
  await shot(out,'start')
  await p.keyboard.press('g')
  await shot(out,'bounds')
  await hit(10,0)
  await tap('build','wall')
  await hit(10,1.4,.81)
  assert.equal(await p.evaluate(()=>ui.selected?.i),3)
  await tap('relocate')
  const mismatches=await p.evaluate(()=>{
    const points=[[4.67,2.1],[2.7,4.22],[4.2,4.6],[-4.61,4.28],[11,0],[0,-11]]
    ctx.clearRect(0,0,W,H)
    buildMask(game,ui)
    return points.filter(([x,y])=>{
      const [u,v]=project(x,y)
      return (ctx.getImageData(u*D,v*D,1,1).data[3]>40)!==room(game,x,y,'wall',3)
    })
  })
  assert.deepEqual(mismatches,[],'折墙迁移预览须匹配四向碰撞范围')
  await hit(0,-10)
  assert(await p.evaluate(()=>game.towers[3].y<-9.9))
  await p.reload()
  await tap('continue')
  assert(await p.evaluate(()=>game.towers[3].y<-9.9))
  await size(390,844)
  await shot(out,'phone')
  await p.keyboard.press('g')
  await shot(out,'phone-area')
  console.log('七建筑四形态实绘、侧墙选中、背面迁移和重载通过')
}).catch(e=>{console.error(e);process.exitCode=1})
