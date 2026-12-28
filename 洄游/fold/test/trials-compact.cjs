'use strict'
// Real saved choices, with the optional note visible. A successful click
// alone is insufficient: the browser may have scrolled a clipped button.
const assert=require('node:assert/strict')
const {launch,makeOutput}=require('./browser.cjs')
const {pathToFileURL}=require('node:url')
const {output}=require('../trials/build.cjs')
const {TrialGrowth:G,TrialRun:R,TrialSession:S,TrialSetupCode:C,TrialArchive:L}=require('../trials/engine.cjs').simulation()
const dir=makeOutput('fold-trials-compact')
console.log(dir)
const fight=j=>G.settle(j,R.finish(G.begin(j)))
const start=code=>fight(G.create(C.decode(code)))
const options=start('F1-4-CKS')
const held=fight(G.pick(options,'plate','frost'))
const reroll=start('F1-0-CRS')
const next=start('F1-21-CFP-123467-R')
const smith=start('F2-4-AS5-SMITH')
const redraw=start('F2-4-CR5-MAGE')
const second=fight(G.pick(smith,'skill_repair'))
const third=fight(G.pick(second,'skill_overdrive'))
const fourth=fight(G.pick(third,'skill_swarm'))
const five=fight(G.pick(fourth,'magnet'))
const cases={held,options,reroll,used:G.swapHand(reroll),next,
  won:fight(G.pick(held,'frost')),lost:fight(G.pick(held,'shock')),smith,redraw,second,third,fourth,five}
const files=Object.entries(cases).map(([key,journey])=>[key,S.file({...S.fresh(),growth:{journey,run:null}})])
const sizes=[[740,360],[568,320],[640,360],[667,375],[844,390],[915,412],[980,510],[1024,540],[1280,600],[320,568],[360,740]]
launch(async({p,shot,size,errors})=>{
  await p.addInitScript(value=>localStorage.setItem('fold.trials.v1.drafts',value),
    JSON.stringify({growth:{...L.notes(),prediction:'先试自己的想法'},range:L.notes()}))
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.goto(pathToFileURL(output).href+'#growth')
  const results=[]
  for(const [width,height] of sizes) {
    await size(width,height)
    for(const [key,file] of files) {
      const issue=await p.evaluate(f=>{
        TrialsApp.restore(TrialSession.restore(f))
        const panel=document.querySelector('.veil[open]')
        const controls=[...panel.querySelectorAll('button')].filter(b=>b.getClientRects().length)
        const errors=[]
        if(panel.scrollWidth>panel.clientWidth+1) errors.push('横向滚动')
        for(const button of controls) {
          const r=button.getBoundingClientRect()
          const visible=r.x>=-1 && r.y>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
          if (!visible || !button.contains(hit)) errors.push((button.id||button.dataset.card)+'@'+Math.round(r.y)+'-'+Math.round(r.bottom))
        }
        if (panel.id==='reward' && controls.filter(b=>b.dataset.card).length!==3) errors.push('缺牌')
        for (const item of panel.querySelectorAll('#outcomeArt .gem,#hand strong,#hand .increase')) {
          const r=item.getBoundingClientRect(), box=item.parentElement.getBoundingClientRect()
          // A rotated gem counter-rotates the picture inside it. Only its
          // transformed bounds matter. Text must fit its own box as well.
          if (r.left<box.left-1 || r.right>box.right+1 || (!item.matches('.gem') && item.scrollWidth>item.clientWidth+1)) errors.push(item.className||item.textContent)
        }
        return errors
      },file)
      if (issue.length) results.push(width+'x'+height+' '+key+' '+issue.join(' '))
      if ([320,568,740,1024].includes(width) && ['held','reroll','won','redraw','third','five'].includes(key)) await shot(dir,width+'-'+key)
    }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(results,[],'所有手牌、操作和结算按钮应在初始屏幕内可见并可点')
  for (const [id,file] of files.filter(([id])=>['five','redraw'].includes(id))) {
    await p.evaluate(f=>TrialsApp.restore(TrialSession.restore(f)),file)
    const veil=p.locator('.veil[open]')
    const take=()=>p.evaluate(()=>TrialSession.file(TrialsApp.state()))
    const before=await take()
    const doors=veil.getByRole('button',{name:'全部实验室'})
    assert.ok(await doors.isVisible(),id+' 续局后能立刻找回原英雄实验室')
    await doors.click()
    assert.ok(await p.locator('[data-lab="heroes"]').isVisible())
    await p.locator('[data-room=roster]').click()
    assert.equal(await p.locator('#heroRow [data-hero]').count(),8)
    await p.locator('#closeSheet').click()
    assert.ok(await veil.isVisible())
    assert.deepEqual(await take(),before,'查看实验室和选人后必须原样返回')
  }
  console.log('选牌与结算 · '+sizes.length+' 种尺寸 × '+files.length+' 个真实状态，预测提示、留牌、换牌、局间试用、胜负操作完整可见')
}).catch(e=>{console.error(e);process.exitCode=1})
