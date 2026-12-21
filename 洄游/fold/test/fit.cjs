'use strict'
const assert=require('node:assert/strict')
const {launch,url,makeOutput}=require('./browser.cjs')
const sizes=[[320,568],[360,640],[390,844],[430,932],[540,640],[640,720],[768,1024],
  [568,320],[667,375],[844,390],[960,540],[1024,768],[1280,720],[1366,768],[1920,1080]]
const out=makeOutput('layout')
console.log(out)
const pictures=process.env.PICTURES==='yes'
launch(async({p,tap,size,shot})=>{
  await p.goto(url)
  const failures=[]
  for(const [w,h] of sizes){
    await size(w,h)
    async function inspect(key,selectors){
      await p.waitForFunction(()=>lastDraw>=0&&performance.now()-lastDraw<165);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))
      const issues=await p.evaluate((selectors)=>{
        const bad=[]
        for(const id of selectors){
          const el=document.querySelector(id)
          if(!el){bad.push('缺少 '+id);continue}
          const r=el.getBoundingClientRect()
          if(r.top<-.1||r.bottom>innerHeight+.1||r.left<-.1||r.right>innerWidth+.1)bad.push(id+' 超出 '+[r.top,r.bottom,r.left,r.right].map(Math.round).join(','))
          if(el.scrollWidth>el.clientWidth+2)bad.push(id+' 横向拥挤 '+[el.scrollWidth,el.clientWidth].join('/'))
        }
        if(ui.screen==='setup'||ui.screen==='title'){
          const hero=project(0,0,1.55)
          const elem=document.querySelector(ui.screen==='setup'?'#setup':'#welcome h1')
          const r=elem.getBoundingClientRect()
          if(r.left<=hero[0]&&r.right>=hero[0]&&r.top<=hero[1]&&r.bottom>=hero[1])bad.push('角色被遮挡')
        }
        return bad
      },selectors)
      if(issues.length)failures.push(w+' × '+h+' '+key+' '+issues.join('、'))
      if(pictures&&[320,390,540,768,568,844].includes(w))await shot(out,key+w)
    }
    await p.evaluate(()=>{slot.game=null;titleView()})
    await inspect('title',['#welcome h1','.motto','#homeActions','#homeActions .minor'])
    await tap('new')
    await inspect('setup',['#setup','.options','.optionSettings'])
    await tap('play')
    await inspect('field',['#top','#strip','#field footer','#tip'])
    await p.evaluate(()=>{showDrawer({x:-3.95,y:1.3})})
    await inspect('catalog',['#drawer','#drawer .bar','#drawer .catalog'])
    await p.evaluate(()=>{actions.dismiss();actions.menu();actions.settings()})
    await inspect('settings',['#sheet','.options'])
    await p.evaluate(()=>{actions.back();actions.back();actions.leave()})
    await inspect('continue',['#welcome h1','#homeActions','#homeActions .minor','.resumed'])
  }
  console.log('布局检查',sizes.length,'组')
  if(failures.length)console.log(failures.join('\n'))
  assert.equal(failures.length,0)
}).catch(e=>{console.error(e);process.exitCode=1})
