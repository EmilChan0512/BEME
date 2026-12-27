'use strict'
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const {output}=require('../trials/build.cjs')
const dir=makeOutput('fold-trials-first')
console.log(dir)
launch(async({p,size,shot,errors})=>{
  const el=id=>p.locator('#'+id)
  const tap=id=>el(id).tap()
  const snap=()=>p.evaluate(()=>TrialSession.file(TrialsApp.state()))
  const logs=()=>p.evaluate(()=>localStorage.getItem('fold.trials.v1.records'))
  const show=()=>el('quickGuide').isVisible()
  const sizes=[[320,568],[360,740],[390,844],[568,320],[667,375],[711,560],[1001,720],[1280,720]]
  async function usable(where) {
    const issues=await p.evaluate(()=>{
      const result=[]
      const vitals=document.querySelectorAll('#vitals .vital :is(span,b)')
      for (const label of vitals) {
        if (label.offsetHeight>parseFloat(getComputedStyle(label).fontSize)*1.7) result.push(label.innerText+' 换行')
      }
      const [left,middle,right]=['mortar','command','prep'].map(k=>$(k).getBoundingClientRect())
      if (middle.bottom>left.top && (middle.left-left.right<4 || right.left-middle.right<4)) result.push('按钮间距')
      const buttons=[...document.querySelectorAll('#foot button')].filter(b=>b.offsetWidth)
      for (const btn of buttons) {
        const r=btn.getBoundingClientRect()
        if (r.x<0 || r.y<0 || r.right>innerWidth || r.bottom>innerHeight || btn.scrollWidth>btn.clientWidth+1 ||
          !btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) result.push(btn.id)
      }
      return result
    })
    assert.deepEqual(issues,[],where+' 底栏')
  }
  await p.goto(pathToFileURL(output).href+'#growth')
  const init=await snap()
  assert.ok(await show(),'第一次迎战前应看得到可点击的说明')
  assert.match(await el('quickGuide').innerText(),/三选一/)
  assert.equal(await el('sheet').isVisible(),false)
  for (const [w,h] of sizes) {
    await size(w,h)
    await usable(w+' × '+h)
    if ([320,390,568,1280].includes(w)) await shot(dir,'first-'+w)
  }
  await size(390,844)
  await tap('quickGuide')
  const text=await el('sheetBody').innerText()
  for (const keyword of ['星核','折墙','重建','拖动','集火','强化']) assert.ok(text.includes(keyword),keyword)
  assert.doesNotMatch(text,/霜棺|锚箭|撞角|浮翼|加固板|漏伤|概率/)
  await shot(dir,'guide')
  await tap('backToBridge')
  assert.ok(await show())
  await tap('rail')
  assert.equal(await show(),false)
  await tap('clearUnit')
  await tap('quickGuide')
  await tap('hideGuide')
  assert.equal(await show(),false)
  assert.deepEqual(await snap(),init)
  await p.reload()
  assert.equal(await show(),false)
  await tap('settings')
  await el('guideSetting').selectOption('on')
  await tap('closeSheet')
  assert.ok(await show())
  assert.deepEqual(await snap(),init)
  assert.equal(await logs(),null)
  await tap('speed')
  await tap('speed')
  await tap('launch')
  assert.equal(await show(),false)
  await tap('pause')
  assert.equal(await show(),false)
  await tap('pause')
  await p.waitForSelector('#reward[open]',{timeout:14000})
  await p.locator('[data-card=anchor]').tap()
  assert.match(await el('quickGuide').innerText(),/换位/)
  await tap('undoPick')
  await p.keyboard.press('1')
  await tap('quickGuide')
  assert.match(await el('sheetBody').innerText(),/锚箭/)
  await p.keyboard.press('Escape')
  assert.equal(await el('sheet').isVisible(),false)
  await tap('launch')
  await p.waitForSelector('#reward[open]',{timeout:14000})
  await p.locator('[data-card=frost]').tap()
  assert.match(await el('quickGuide').innerText(),/最后一潮/)
  await p.evaluate(()=>{
    const file=TrialSession.file(TrialsApp.state())
    file.growth.journey.options.seed=4294967295
    const j=TrialGrowth.create(file.growth.journey.options)
    for (let i=0;i<2;i++) {
      const run=TrialGrowth.begin(j)
      while (TrialRun.active(run)) TrialRun.step(run)
      Object.assign(j,TrialGrowth.settle(j,run))
      const hand=TrialGrowth.hand(j)
      Object.assign(j,TrialGrowth.pick(j,hand.includes('anchor')?'anchor':hand[0]))
    }
    file.growth.journey=TrialGrowth.file(j)
    TrialsApp.restore(TrialSession.restore(file))
  })
  for (const [w,h] of sizes) {
    await size(w,h)
    await usable(w+' × '+h+' 长局号')
    if ([320,568,1001].includes(w)) await shot(dir,'last-'+w)
  }
  for (const id of ['build','encounter']) {
    await p.locator('[data-mode='+id+']').click()
    assert.equal(await show(),false)
  }
  assert.deepEqual(errors,[])
  console.log('首次守桥 · 三潮提示、隐藏恢复、说明不剧透、局号与底栏触控通过')
}).catch(e=>{console.error(e);process.exitCode=1})
