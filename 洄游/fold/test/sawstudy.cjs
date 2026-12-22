'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {launch,makeOutput}=require('./browser.cjs')
const {pathToFileURL}=require('node:url')
const file=path.join(__dirname,'../../飞锯塔·四种暗色.html')
const out=makeOutput('sawstudy')
console.log(out)
assert.ok(fs.existsSync(file),'需要可独立打开的飞锯塔四主题样稿')
launch(async({p,size,shot})=>{
  await p.goto(pathToFileURL(file).href)
  const take=name=>shot(out,name)
  const cards=p.locator('.plate')
  assert.equal(await cards.count(),4)
  await p.locator('#pause').click()
  await take('four')
  const sample=()=>p.evaluate(()=>{
    const el=document.querySelector('#world')
    const tmp=document.createElement('canvas');tmp.width=el.width;tmp.height=el.height
    const c=tmp.getContext('2d')
    render()
    c.drawImage(el,0,0)
    const k=el.width/innerWidth
    return Array.from(document.querySelectorAll('.plate:not([hidden])'),b=>{
      const r=b.getBoundingClientRect()
      const data=c.getImageData(r.left*k,r.top*k,r.width*k,r.height*k).data
      let n=0,sum=0
      for(let i=3;i<data.length;i+=4)if(data[i]>160){
        n++;sum+=data[i-3]*2+data[i-1]+i%251
      }
      return [n,sum]
    })
  })
  const before=await sample()
  assert(before.length===4&&before.every(([n])=>n>2000))
  assert.equal(new Set(before.map(u=>u[1])).size,4)
  await p.mouse.move(230,400);await p.mouse.down();await p.mouse.move(365,398,{steps:6});await p.mouse.up()
  const after=await sample()
  assert.equal(after.length,4)
  assert(after.every((x,i)=>x[1]!==before[i][1]))
  await cards.nth(1).click()
  assert.equal(await p.locator('.plate:visible').count(),1)
  await take('large')
  await p.keyboard.press('ArrowRight')
  assert(await cards.nth(2).isVisible())
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('.plate:visible').count(),4)
  await p.locator('#angle').click()
  await take('field')
  await p.locator('#angle').click()
  await size(390,844)
  await take('phone')
  assert(await p.evaluate(()=>Array.from(document.querySelectorAll('.plate')).every(b=>b.getBoundingClientRect().bottom<=innerHeight)))
  await cards.last().tap()
  await take('phoneD')
  await p.locator('#all').tap()
  assert.equal(await p.locator('.plate:visible').count(),4)
  await size(320,568)
  await take('small')
  await size(844,390)
  await take('wide')
  assert.equal(await p.evaluate(()=>gl?.getError()||0),0)
  console.log('四座塔实绘、同步旋转、放大、键盘切换、手机触摸和返回对比通过')
}).catch(e=>{console.error(e);process.exitCode=1})
