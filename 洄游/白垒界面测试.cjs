// node 洄游/白垒界面测试.cjs，需要 Playwright 与 Chrome
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'白垒.html'),'utf8')
const out=fs.mkdtempSync(path.join(process.env.QA_OUTPUT||require('node:os').tmpdir(),'keep-'))
console.log(out)
;(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'})
 try{
   const context=await browser.newContext({viewport:{width:1280,height:720},hasTouch:true,offline:true})
   const errors=[]
   await context.route('**/*',r=>r.request().url()==='https://keep.test/'?r.fulfill({contentType:'text/html;charset=utf-8',body:html}):r.abort())
   const page=await context.newPage()
   page.setDefaultTimeout(2400)
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   const tap=selector=>page.locator(selector).tap()
   const shot=async name=>{await page.waitForTimeout(95);await page.screenshot({path:path.join(out,name+'.png')})}
   const site=i=>tap('#sites button:nth-child('+(i+1)+')')
   const choose=k=>tap('button[data-key="'+k+'"]')
   const buy=async(i,k)=>{await site(i);await choose(k);await tap('#buy')}
   const size=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(110)}
   await page.goto('https://keep.test/')
   await shot('开局')
   assert.equal(await page.locator('#sites button').count(),13)
   await site(2);await choose('saw');await shot('建塔')
   await tap('#buy')
   assert.equal(await page.locator('#cash').innerText(),'8')
   await page.reload()
   assert.equal(await page.locator('#cash').innerText(),'8')
   await site(2);await tap('#buy')
   assert.equal(await page.locator('#cash').innerText(),'1')
   await tap('#undo')
   await size(390,844)
   await shot('手机')
   await site(9);await choose('bomb');await shot('手机建塔')
   await tap('#buy')
   await tap('#gates button:nth-child(3)')
   assert.equal(await page.evaluate(()=>game.flag),2)
   await size(320,568)
   await shot('小屏')
   await tap('#start')
   await page.waitForFunction(()=>game.t>.25)
   await tap('#start')
   await shot('暂停')
   assert(await page.evaluate(()=>pause))
   await page.keyboard.press('KeyF')
   assert.equal(await page.locator('#speed').innerText(),'2×')
   await page.keyboard.press('Space')
   await page.waitForFunction(()=>game.t>1)
   await page.reload()
   assert(await page.evaluate(()=>game.wave===1&&game.gold===1&&game.phase==='plan'))
   await size(1280,720)
   await page.evaluate(()=>{start();while(game.t<4.6)tick(game);pause=true;hud()})
   await shot('战斗')
   await page.evaluate(()=>{while(game.phase==='fight')tick(game);pause=false;refresh()})
   assert(await page.evaluate(()=>game.wave===2&&game.gold>1))
   await shot('结算')
   await tap('#help')
   assert(await page.locator('#dialog').isVisible())
   await tap('#options button')
   const campaign=await page.evaluate(()=>{
     function campaign(until){
  const s=town()
  const order=['0bow','8bow','6mill','4bow','2saw','10saw','5bomb','1ray','9ray','7ice','3camp','11wall']
  const queue=[...order,...order.filter(a=>!a.includes('mill')),...order.filter(a=>!a.includes('mill'))]
  while(s.phase==='plan'){
    while(queue.length){
      const [,n,k]=queue[0].match(/^(\d+)(.*)$/)
      const i=+n
      if(s.buildings[i]?upgrade(s,i):build(s,i,k))queue.shift()
      else break
    }
    if(s.wave===until)break
    begin(s)
    for(let j=0;j<4500&&s.phase==='fight';j++)tick(s)
  }
  return s
}
     const p=campaign(15)
     if(p.wave!==15)throw Error('未抵达第 15 波')
     return pack(p)
   })
   await page.evaluate(code=>fresh(restore(code)),campaign)
   await shot('末战布防')
   await size(390,844);await shot('手机末战')
   await size(1280,720)
   await page.evaluate(()=>{
     start()
     while(game.t<5.8&&game.phase==='fight')tick(game)
     pause=true;hud()
   })
   await shot('末战')
   await page.evaluate(()=>{
     while(game.phase==='fight')tick(game)
     endGame()
   })
   assert.match(await page.locator('#title').innerText(),/守住/)
   await tap('#options button')
   await page.evaluate(()=>{
     while(game.phase==='plan'){
       start()
       while(game.phase==='fight')tick(game)
     }
     endGame()
   })
   assert.match(await page.locator('#title').innerText(),/失守/)
   const failed=await page.evaluate(()=>game.wave)
   await tap('#options button:last-child')
   assert.deepEqual(await page.evaluate(()=>[game.phase,game.wave]),['plan',failed])
   await size(660,360)
   await site(6);await choose('ray');await shot('横屏建造')
   await tap('#close')
   await page.mouse.move(300,221);await page.mouse.down();await page.mouse.move(250,125,{steps:9});await page.mouse.up()
   assert(await page.locator('#home').isVisible())
   await tap('#home')
   assert(await page.locator('#home').isHidden())
   assert.deepEqual(errors,[])
   console.log('白垒界面通过 · 建造、升级、撤回、驻军、暂停、倍速、波次结算和存档')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
