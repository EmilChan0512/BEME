'use strict'
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {launch}=require('./browser.cjs')
const folder=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'../..')
const file=name=>pathToFileURL(path.join(folder,'折阵·'+name+'.html')).href
launch(async({p,errors,size})=>{
  const open=async hash=>{
    await p.goto(file('试炼场')+hash)
    await p.locator('body[data-ready=yes]').waitFor()
  }
  async function reachable(selector) {
    return p.locator(selector).evaluateAll(nodes=>nodes.filter(el=>{
      const r=el.getBoundingClientRect()
      return !r.width || r.y<0 || r.bottom>innerHeight+1 || r.left<0 || r.right>innerWidth+1 ||
        !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }).map(el=>el.id||el.dataset.hero||el.dataset.lab||el.dataset.room||el.innerText.slice(0,10)))
  }
  const popup=async locator=>{
    const [q]=await Promise.all([p.waitForEvent('popup'),locator.click()])
    q.on('pageerror',e=>errors.push(e.message))
    await q.waitForLoadState()
    return q
  }
  await open('#growth')
  assert.ok(await p.getByRole('link',{name:'英雄实验室',exact:true}).isVisible(),'试炼首屏要能直达原英雄实验室')
  await p.locator('#launch').click()
  const heroes=await popup(p.locator('#heroLab'))
  await heroes.locator('[data-act=labHero][data-arg=smith]').click()
  assert.equal(await heroes.evaluate(()=>stage.hero.role),'smith')
  assert.equal(await heroes.locator('[data-act=labHero]').count(),8)
  assert.equal(await heroes.locator('[data-hero-skill]').count(),3)
  assert.ok((await heroes.locator('#trialEntry').getAttribute('href')).endsWith('#roster/smith'))
  await heroes.close()
  assert.equal(await p.evaluate(()=>TrialsApp.phase()),'paused','打开旧实验室时保留战局')
  const before=await p.evaluate(()=>TrialSession.file(TrialsApp.state()))
  for (const [id,key] of [['physics','物理实验室'],['lab','普通靶场'],['orrery','群青星仪'],['rewards','奖励演武']]) {
    await p.locator('#labs').click()
    const destination=p.locator('[data-lab="'+id+'"]')
    assert.ok((await destination.innerText()).includes(key))
    const page=await popup(destination)
    if (id==='rewards') assert.equal(await page.locator('body').getAttribute('data-entry'),'rewards')
    else {
      assert.ok(await page.locator('#labDesk').isVisible())
      if (id==='physics') assert.equal(await page.locator('[data-choice=scene] option').count(),31)
      if (id==='lab') assert.equal(await page.evaluate(()=>!!stage.pile),false)
      if (id==='orrery') assert.equal(await page.locator('[data-act=labHero]').count(),8)
    }
    await page.close()
    await p.locator('#closeSheet').click()
    assert.deepEqual(await p.evaluate(()=>TrialSession.file(TrialsApp.state())),before)
  }
  for (const [w,h] of [[1440,900],[1091,700],[845,390],[711,768],[640,360],[568,320],[390,844],[320,568]]) {
    await size(w,h)
    const covered=await p.evaluate(()=>[...document.querySelectorAll('#top :is(a,button)')].filter(el=>{
      const b=el.getBoundingClientRect()
      return b.width<24 || b.height<28 || b.left<0 || b.right>innerWidth ||
        !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
    }).map(b=>b.id||b.dataset.mode))
    assert.deepEqual(covered,[],w+'×'+h+' 入口不能遮挡')
  }
  await p.goto(file('试玩单'))
  const party=p.getByRole('link',{name:/选英雄/})
  assert.ok(await party.isVisible(),'试玩单应能直接进入英雄选人和牌库')
  const problems=[]
  const dimensions=[[320,568],[360,640],[390,844],[568,320],[640,360],[740,360],[844,390],[1024,600],[1440,900]]
  async function verify(selector) {
    for (const [w,h] of dimensions) {
      await size(w,h)
      const hidden=await reachable(selector)
      if(hidden.length) problems.push(w+'x'+h+' '+hidden.join(' '))
    }
  }
  await verify('#player .bar a,#playerStart,#playerHero')
  await party.click()
  await p.locator('body[data-ready=yes] #heroRow').waitFor()
  assert.equal(await p.locator('#heroRow [data-hero]').count(),8)
  assert.equal(await p.locator('#poolBook [data-gear]').count(),24)
  await verify('#heroRow button,#poolBook summary,#deployHero,#classic')
  await p.locator('#closeSheet').click()
  assert.deepEqual(await p.evaluate(()=>TrialSession.file(TrialsApp.state())),before)
  await p.locator('#labs').click()
  assert.equal(await p.locator('#sheet .rooms :is(a,button)').count(),10)
  await verify('#sheet .rooms :is(a,button)')
  assert.deepEqual(problems,[],'从试玩单和试炼场打开时，选英雄、牌库与全部实验入口都在首屏可点')
  await p.goto(file('试玩单'))
  await p.getByRole('link',{name:'英雄实验室',exact:true}).click()
  const heading=p.locator('#labDesk header>b')
  assert.equal(await heading.textContent(),'英雄实验室','直达旧版演武要能辨认当前实验室')
  const names=['星纱','赫音','南翎','霜绡','珀铃','朔夜','缄言','空位']
  for (const name of names) assert.equal(await p.locator('.heroList').getByRole('button',{name:new RegExp(name)}).count(),1)
  await verify('.heroList [data-act=labHero],#trialEntry')
  assert.deepEqual(problems,[],'旧英雄实验室首屏需直接选七人和空位，并可带当前英雄去试炼场')
  await p.locator('[data-act=labHero][data-arg=ranger]').click()
  assert.equal(await p.evaluate(()=>stage.hero.role),'ranger')
  await p.locator('[data-hero-enabled=net]').uncheck()
  const next=await popup(p.locator('#trialEntry'))
  await next.locator('#heroRow').waitFor()
  assert.equal(await next.locator('[data-hero][aria-pressed=true]').getAttribute('data-hero'),'ranger')
  const [back]=await Promise.all([next.waitForEvent('popup'),next.locator('#oldHero').click()])
  await back.locator('.heroList').waitFor()
  assert.equal(await back.evaluate(()=>stage.hero.role),'ranger')
  assert.equal(await back.locator('[data-hero-enabled=net]').isChecked(),false,'返回原演武仍保留原技能开关')
  await back.close()
  await next.locator('#deployHero').click()
  await next.locator('#confirmHero').click()
  assert.equal(await next.evaluate(()=>Heroes.profile(stage).skills.net.on),true,'试炼场使用原技能默认值')
  await next.close()
  assert.equal(await p.locator('[data-hero-enabled=net]').isChecked(),false)
  await p.locator('[data-act=labSide][data-arg=physics]').click()
  assert.equal(await heading.textContent(),'物理实验室')
  assert.equal(await p.locator('[data-choice=scene] option').count(),31)
  assert.deepEqual(errors,[])
  console.log('实验室入口 · 原七位英雄和空位、物理预设、靶场、美术版与奖励演武可达，试炼不丢帧')
}).catch(e=>{console.error(e);process.exitCode=1})
