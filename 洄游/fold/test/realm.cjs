'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {launch,makeOutput}=require('./browser.cjs')
const {pathToFileURL}=require('node:url')
const file=path.join(__dirname,'../../折阵·四境定调.html')
const out=makeOutput('realm')
console.log(out)
assert(fs.existsSync(file),'应能离线打开独立战场定调页')
launch(async({p,shot,size})=>{
  await p.goto(pathToFileURL(file).href)
  const capture=k=>shot(out,k)
  const button=k=>p.locator('#'+k)
  const click=async k=>button(k).click()
  const sample=()=>p.evaluate(()=>{
    const el=document.querySelector('#world'),c=document.createElement('canvas')
    c.width=el.width;c.height=el.height
    const g=c.getContext('2d')
    drawScene()
    g.drawImage(el,0,0)
    const d=g.getImageData(0,0,c.width,c.height).data
    let n=0,sum=0,left=0,right=0
    for(let i=3;i<d.length;i+=4)if(d[i]>160){
      n++;sum+=d[i-3]*3+d[i-2]+d[i-1]+i%53
      if(i/4%c.width<c.width*.42)left++
      if(i/4%c.width>c.width*.7)right++
    }
    return [n,sum,left,right]
  })
  const buttons=p.locator('[data-theme]')
  assert.equal(await buttons.count(),5)
  await click('freeze')
  const panels=new Set()
  for(let i=0;i<5;i++){
    await buttons.nth(i).click()
    await capture('theme'+i)
    assert.equal(await p.locator('#palette code').count(),4)
    const [n,sum,left,right]=await sample()
    assert(n>12000&&left>3000&&right>1500,'己方和敌方应同时有实体')
    panels.add(sum)
    await click('mix')
    const delta=Math.abs((await sample())[1]-sum)
    assert(delta>sum*.001,'同色对照必须改变塔的实际颜色')
    await click('mix')
    assert(Math.abs((await sample())[1]-sum)<sum*.0001,'切回双色应恢复原先的颜色')
  }
  assert.equal(panels.size,5)
  await click('pick')
  await buttons.first().click()
  await p.reload()
  assert.equal(await buttons.last().getAttribute('aria-pressed'),'true')
  await click('freeze')
  await click('angle')
  await capture('battle')
  await click('angle')
  await click('hud')
  await capture('bare')
  await click('hud')
  await click('pick')
  for(const [w,h] of [[390,844],[320,568],[844,390],[1024,768],[1366,768]]){
    await size(w,h)
    await buttons.nth(1).tap()
    await buttons.last().tap()
    await capture('size'+w)
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    assert(await p.evaluate(()=>[...document.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+2)),w+'px 按钮不应截字')
  }
  assert.equal(await p.evaluate(()=>gl?.getError()||0),0)
  console.log('五种战场、两阵营模型、配色对照、选择记忆、裸景、俯视与触屏布局通过')
}).catch(e=>{console.error(e);process.exitCode=1})
