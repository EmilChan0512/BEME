'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const out=makeOutput('overdrive')
console.log(out)
const game=suffix=>pathToFileURL(path.resolve(__dirname,'../../折阵·断桥'+suffix+'.html')).href
async function check(suffix){
 const name=suffix?'art':'bridge'
 await launch(async({p,tap,size,shot})=>{
  await p.goto(game(suffix)+'#heroes/smith')
  const card=p.locator('#labInspect'),info=p.locator('#overdriveInfo')
  const rail=async()=>p.touchscreen.tap(...await p.evaluate(()=>screenPt(Bridge.on(stage,'rail'),1)))
  async function dragSkill(key){
   const field='[data-hero-param="'+key+'"][data-skill=overdrive]'
   const range=p.locator(field+'[type=range]'),number=p.locator(field+'[type=number]')
   await range.evaluate(el=>el.scrollIntoView({block:'center'}))
   const {x,y,width,height}=await range.boundingBox()
   const move=f=>p.mouse.move(x+width*f,y+height/2,{steps:3})
   await move(.2);await p.mouse.down()
   let prev=await range.inputValue()
   try{
    for(const f of [.4,.8]){
     await move(f)
     // Assert during the drag, before pointerup can fire a change event.
     const value=await range.inputValue()
     assert.notEqual(value,prev)
     assert.equal(await number.inputValue(),value,name+' '+key+' 右侧数字未同步')
     assert.equal(await p.evaluate(k=>Heroes.profile(stage).skills.overdrive[k],key),Number(value))
     assert((await info.innerText()).includes(key==='radius'?'半径 '+value+' 格':'攻速 +'+value+'%'))
     prev=value
    }
   }finally{await p.mouse.up()}
  }
  const fit=async()=>assert(await card.evaluate(el=>{
   const r=el.getBoundingClientRect()
   return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1
  }))
  assert.match(await info.innerText(),/5.5 格.*\+85%.*3.8 秒/)
  await shot(out,name+'-plan')
  await tap('heroInfo')
  assert.match(await card.innerText(),/半径 5.5 格/)
  await tap('inspectClose')
  await p.locator('[data-hero-skill=overdrive] summary').click()
  const radius=p.locator('[data-hero-param=radius][data-skill=overdrive][type=number]')
  const repair=p.locator('[data-hero-param=radius][data-skill=repair][type=number]')
  const before=await repair.inputValue()
  await dragSkill('radius')
  assert.equal(await repair.inputValue(),before)
  await radius.fill('2');await radius.press('Tab')
  assert.match(await info.innerText(),/半径 2 格/)
  await shot(out,name+'-different-radii')
  await rail()
  assert.match(await card.innerText(),/范围外/)
  await tap('inspectClose');await tap('labSide','hero')
  await p.locator('[data-hero-skill=overdrive] summary').click()
  await radius.fill('5.5');await radius.press('Tab')
  await rail()
  assert.match(await card.innerText(),/范围内 · 待触发/)
  assert.equal(await card.locator('.rateUp').count(),0)
  await tap('inspectClose');await tap('labSide','hero')
  await p.locator('[data-hero-cue]').selectOption('overdrive')
  await tap('labCue')
  await p.waitForFunction(()=>arenaUI.paused&&stage.stats.heroCasts.overdrive>0)
  await rail()
  await fit()
  await shot(out,name+'-active')
  assert.match(await card.innerText(),/珀铃·超频 剩3\.[78]s/)
  assert.match(await card.innerText(),/基础攻速 1.3（\+85%）/)
  assert.equal(await card.locator('.inspectStats .rateUp').innerText(),'2.405/s')
  await tap('inspectSilence')
  assert.equal(await card.locator('.rateUp').count(),0)
  await tap('inspectSilence')
  assert.match(await card.innerText(),/\+85%/)
  await tap('labSide','hero')
  await p.locator('[data-hero-skill=overdrive] summary').click()
  const boost=p.locator('[data-hero-param=boost][data-skill=overdrive][type=number]')
  await boost.fill('228');await boost.press('Tab')
  assert.match(await card.innerText(),/基础攻速 1.3（\+228%）/)
  assert.equal(await card.locator('.inspectStats .rateUp').innerText(),'4.264/s')
  await dragSkill('boost')
  assert((await card.innerText()).includes('（+'+await boost.inputValue()+'%）'))
  await boost.fill('85');await boost.press('Tab')
  await tap('labSide','tower')
  for(const [w,h] of [[390,844],[320,568],[568,320]]){
   await size(w,h);await fit()
   if(w===390)await shot(out,name+'-mobile')
  }
  await size(1440,900)
  await tap('labPause')
  await p.waitForFunction(()=>stage.t>=stage.hero.boostEnd)
  await p.waitForFunction(()=>!document.querySelector('#labInspect .rateUp'))
  assert.match(await card.innerText(),/1.3\/s/)
  console.log(name,'preview, live attack rate, pause, muting, expiry and mobile passed')
 })
}
async function voyage(){
 await launch(async({p,tap,shot,hit})=>{
  await p.goto(game('')+'#run')
  await p.locator('#voyageSeed').fill('2')
  await p.locator('[name=crew][value=forge]').check()
  await tap('depart')
  const south=await p.evaluate(()=>{
   if(!Bridge.build(stage,'south','rail'))throw Error('缺少双弩')
   const t=Bridge.on(stage,'south')
   return [t.x,t.y,t.z+1]
  })
  await hit(...south)
  const stats=p.locator('#options .towerStats')
  assert.match(await stats.innerText(),/（\+28%）→ .*\/s/)
  assert.match(await stats.innerText(),/岑 · 同层双弩攻速 \+28%/)
  await shot(out,'forge')
  await tap('close')
  await tap('go')
  await hit(...south)
  assert.match(await stats.innerText(),/岑 · 同层双弩攻速 \+28%/)
  console.log('forge preview and battle passed')
 })
}
;(async()=>{await check('-美术试作');await check('');await voyage()})()
