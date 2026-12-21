// 自动验收。需要 Node、Playwright 和 Chrome，游戏本身不依赖这些测试工具。
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const filename=process.argv[2]||path.join(__dirname,'七日.html')
const html=fs.readFileSync(filename,'utf8')
const hiveEntry=fs.readFileSync(path.join(path.dirname(filename),'虫巢.html'),'utf8')
const out=fs.mkdtempSync(path.join(process.env.QA_OUTPUT||os.tmpdir(),'huiyou-qa-'))
console.log(out)
;(async()=>{
  const browser=await chromium.launch({headless:true,channel:'chrome'})
  try{
    // 仅为测试提供内存中的 HTML 响应。没有本地服务、远程请求或个人浏览器配置。
    const ctx=await browser.newContext({viewport:{width:1280,height:720},hasTouch:true,offline:true})
    const fixture='https://huiyou.test/'
    const errors=[]
    await ctx.route('**/*',route=>{
      const url=decodeURI(route.request().url().split('#')[0])
      if(![fixture,fixture+'七日.html',fixture+'虫巢.html'].includes(url)){
        errors.push(url)
        return route.abort()
      }
      return route.fulfill({contentType:'text/html; charset=utf-8',body:url.endsWith('虫巢.html')?hiveEntry:html})
    })
    const page=await ctx.newPage()
    page.on('pageerror',e=>{errors.push(e);console.error(e)})
    page.setDefaultTimeout(4500)
    const shot=name=>page.screenshot({path:path.join(out,name+'.png')})
    const size=async(width,height)=>{
      await page.setViewportSize({width,height})
      await page.waitForTimeout(90)
    }
    const tap=selector=>page.locator(selector).tap()
    const checkFit=async()=>{
      const over=await page.evaluate(()=>{
        const buttons=Array.from(document.querySelectorAll('button:not([hidden])'))
        return buttons.filter(el=>{
          const r=el.getBoundingClientRect()
          return r.width&&r.height&&(r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top<0)
        }).map(b=>b.innerText)
      })
      assert.deepEqual(over,[])
    }
    await page.goto(fixture)
    assert.equal(await page.title(),'洄游 · 七日')
    assert.equal(await page.locator('#speed').count(),1)
    assert.equal(await page.locator('#speed').innerText(),'1×')
    // 实时等待第一笔养分，检验计时器和自动暂停。
    const started=Date.now()
    await page.locator('#decision').waitFor({state:'visible',timeout:23000})
    assert(Date.now()-started>11000)
    // 来袭方向会让一只工虫多送回一趟。首次选择应买得起两项中的任意一项。
    assert.deepEqual(await page.evaluate(()=>[game.t,game.history.length,game.prompt.ids]),[12,0,['split','twin','pass']])
    assert(await page.evaluate(()=>game.food>=4&&game.prompt.ids.every(k=>trait(game,k)[2]<=game.food)))
    await checkFit()
    await shot('开始')
    // 镜头可以穿过视野边界，不能改变侦察或推演状态。停在选择界面仍可拖动。
    const view=()=>page.evaluate(()=>[...project(HOME),game.visibility,game.seen,pack(game)])
    const start=await view()
    await page.mouse.move(950,365)
    await page.mouse.down()
    await page.mouse.move(350,435,{steps:8})
    await page.mouse.up()
    const shifted=await view()
    assert(Math.abs(shifted[0]-start[0]+600)<1&&Math.abs(shifted[1]-start[1]-70)<1)
    assert.deepEqual(start.slice(2),shifted.slice(2))
    assert(await page.evaluate(()=>{
      const [x,y]=project(RIVAL)
      if(x<80||x>=width-80||y<120||y>=height-80)return false
      const rgba=ctx.getImageData((x-60)*pixel,(y-90)*pixel,120*pixel,150*pixel).data
      for(let i=0;i<rgba.length;i+=4)if(rgba[i]>rgba[i+1]+25)return false
      return true
    }))
    await shot('视野外')
    await page.keyboard.press('Home')
    assert.deepEqual(await view(),start)
    assert(!await page.locator('#recenter').isVisible())
    await size(320,568)
    await checkFit()
    await shot('手机')
    const before=await view()
    for(const [action,x,y] of [['down',180,200],['move',145,408],['up',145,408]]){
      await page.locator('#field').dispatchEvent('pointer'+action,{pointerType:'touch',isPrimary:true,pointerId:7,clientX:x,clientY:y,button:0})
    }
    const after=await view()
    assert(Math.abs(after[0]-before[0]+35)<1&&Math.abs(after[1]-before[1]-208)<1)
    assert.deepEqual(before.slice(2),after.slice(2))
    await checkFit()
    await shot('竖屏拖动')
    await tap('#recenter')
    assert.deepEqual(await view(),before)
    await tap('#speed')
    assert.equal(await page.locator('#speed').innerText(),'2×')
    assert.equal(await page.evaluate(()=>game.t),12)
    await tap('#map')
    assert.equal(await page.locator('#network button').count(),24)
    await tap('#files')
    const code=await page.locator('#currentCode').inputValue()
    assert(code.startsWith('HY1-'))
    await page.locator('#importCode').fill('不是有效的存档')
    await tap('#readCode')
    assert.match(await page.locator('#codeStatus').innerText(),/已保留/)
    await shot('存档')
    await tap('#leaveFiles')
    await tap('#back')
    assert.equal(await page.evaluate(()=>game.t),12)
    await tap('#options button:nth-child(2)')
    await page.waitForFunction(()=>game.frame>363)
    await page.keyboard.press('Space')
    assert(await page.evaluate(()=>paused&&game.level.twin))
    const when=await page.evaluate(()=>game.frame)
    await page.reload()
    assert.deepEqual(await page.evaluate(()=>[game.frame,paused,game.level.twin]),[when,true,1])
    assert.equal(await page.locator('#speed').innerText(),'2×')
    // 用实际呈现帧的时间间隔核对倍率。只加速时间，不改变每个固定步长。
    for(const speed of [2,4,8]){
      if(speed!==2)await page.keyboard.press('KeyF')
      assert.equal(await page.locator('#speed').innerText(),speed+'×')
      const ratio=await page.evaluate(async()=>{
        pauseGame()
        const begin=performance.now(),t=game.t
        await new Promise(resolve=>setTimeout(resolve,720))
        const ratio=1000*(game.t-t)/(performance.now()-begin)
        pauseGame()
        return ratio
      })
      assert(Math.abs(ratio/speed-1)<.2,'倍速计时错误 '+speed+' / '+ratio)
    }
    await page.keyboard.press('Space')
    await page.waitForFunction(()=>game.prompt!==null,null,{timeout:9500})
    assert.deepEqual(await page.evaluate(()=>[game.t,game.history.length]),[66,1])
    await tap('#speed')
    assert.equal(await page.locator('#speed').innerText(),'1×')
    await page.keyboard.press('KeyB')
    await tap('#files')
    const beforeRead=await page.evaluate(()=>game.frame)
    await page.locator('#importCode').fill(code)
    await tap('#readCode')
    await page.waitForTimeout(100)
    assert.equal(await page.evaluate(()=>game.frame),beforeRead)
    await tap('#readCode')
    assert.equal(await page.evaluate(()=>game.history.length),0)
    assert.equal(await page.locator('#decision').isVisible(),true)
    await page.keyboard.press('Digit1')
    assert(await page.evaluate(()=>game.workers.length===3))
    await tap('#reset')
    await checkFit()
    await tap('#cancel')
    await size(1280,720)
    await page.evaluate(()=>{
      game=unpack('HY1-9-0-4A6-ADC-92');paused=true;refresh(true)
    })
    await tap('#nutrient')
    const node=key=>'#network [data-key="'+key+'"]'
    await tap(node('fork'))
    assert.match(await page.locator('#nodeName').innerText(),/分叉/)
    const rect=()=>page.locator('#network').boundingBox()
    const startRect=await rect()
    assert(startRect.width>640)
    await tap('#larger')
    assert((await rect()).width>startRect.width)
    const movedRect=await rect()
    await page.mouse.move(456,390)
    await page.mouse.down()
    await page.mouse.move(546,470,{steps:5})
    await page.mouse.up()
    assert((await rect()).x>movedRect.x+35)
    assert.match(await page.locator('#nodeName').innerText(),/分叉/)
    await tap('#fit')
    assert.equal((await rect()).width,startRect.width)
    await page.mouse.wheel(0,-140)
    await page.waitForFunction(()=>atlas.scale>1)
    await tap('#fit')
    await tap('#evolve button')
    assert.deepEqual(await page.evaluate(()=>[game.depth.fork,game.food,game.history.length]),[1,28,3])
    assert(await page.locator('#evolve button').first().isDisabled())
    await tap('#expand')
    assert.deepEqual(await page.evaluate(()=>[game.capacity,game.food]),[70,12])
    await tap('#files')
    const improved=await page.locator('#currentCode').inputValue()
    assert(improved.startsWith('HY2-'))
    await page.reload()
    assert.equal(await page.evaluate(()=>pack(game)),improved)
    await page.evaluate(()=>{
      while(game.t<294){if(game.prompt)select(game,'pass');tick(game)}
      refresh()
    })
    await tap('#map')
    await tap(node('fork'))
    await shot('专精')
    await size(390,844)
    await shot('专精竖屏')
    await checkFit()
    await size(320,568)
    await shot('专精小屏')
    const commitRect=await page.locator('#evolve').boundingBox()
    assert(commitRect.y+commitRect.height<=568,JSON.stringify(commitRect))
    const touch=await ctx.newCDPSession(page)
    const fingers=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((x,id)=>({id,x,y:160}))})
    await fingers('touchStart',[120,200])
    await fingers('touchMove',[120,260])
    await fingers('touchEnd',[])
    await touch.detach()
    assert(await page.evaluate(()=>atlas.scale>1))
    await tap('#fit')
    await tap('#evolve button:nth-child(2)')
    assert.equal(await page.evaluate(()=>game.paths.fork),2)
    assert.equal(await page.locator('#evolve button').count(),0)
    await tap('#back')
    await size(1280,720)
    await page.evaluate(()=>{
      restart(9)
      while(!game.prompt)tick(game)
      select(game,'split')
      while(!game.prompt)tick(game)
      refresh()
    })
    await tap('#map')
    await tap(node('split'))
    assert.match(await page.locator('#trade').innerText(),/分叉.*感知/)
    await shot('取舍')
    await tap('#evolve button')
    await tap('#back')
    assert(await page.evaluate(()=>game.prompt.ids.every((k,i)=>$('options').children[i].disabled===(trait(game,k)[2]>game.food))))
    await page.evaluate(()=>{game=unpack('HY1-9-0-4A6-ADC-92');paused=true;refresh(true)})
    // 固定编号重放一次。只推进两次决策之间的自动部分，选择通过真实按键和点击完成。
    await page.evaluate(()=>restart(9))
    await size(1280,720)
    for(let i=0;i<30;i++){
      const next=await page.evaluate(()=>{
        while(!game.prompt&&!game.result&&game.day<7)tick(game)
        refresh()
        const plan=['split','guard','hunt','eye','fang','rush','armor','hatch','thorn','raid','boost','vigor','fork']
        const options=game.prompt.ids.filter(k=>traits[k][2]<=game.food)
        return [game.day,game.history.length,game.prompt.ids.indexOf(plan.find(k=>options.includes(k))||options[0])]
      })
      assert.deepEqual(next.slice(0,2),[Math.floor(i/5)+1,i])
      if(i===16||i===29){
        await size(320,568);await checkFit();await shot('小屏'+i)
        await size(640,320);await checkFit();await shot('横屏'+i)
        await size(1280,720)
      }
      if(i===16){
        await page.reload()
        assert(await page.evaluate(()=>game.prompt&&game.history.length===16))
        assert(await page.locator('#scouting').isVisible())
      }
      if(i%2)await tap('#options button:nth-child('+(next[2]+1)+')')
      else await page.keyboard.press('Digit'+(next[2]+1))
      assert.equal(await page.evaluate(()=>game.history.length),i+1)
    }
    await page.evaluate(()=>{
      while(!game.result&&game.t<1856){
        tick(game)
        if(game.t>=1828&&game.enemies.length>=3&&game.fx.some(f=>f.type==='beam'&&f.t===game.t&&f.b.id==='boss'))break
      }
      refresh()
    })
    assert(await page.evaluate(()=>game.t>=1800&&game.day===7&&game.boss.hp>0))
    await shot('审判')
    await tap('#map')
    await page.getByRole('button',{name:/追猎/}).tap()
    assert.match(await page.locator('#detail').innerText(),/已摧毁/)
    await shot('脑图')
    await tap('#back')
    await page.evaluate(()=>{while(!game.result&&game.t<=1890)tick(game);refresh()})
    assert.equal(await page.evaluate(()=>game.result),'猎杀')
    await page.reload()
    await size(360,640)
    await checkFit()
    await shot('结算')
    await page.getByRole('button',{name:'传给下一代'}).tap()
    await checkFit()
    await shot('传承')
    await page.locator('#bequests button').filter({hasText:'分叉'}).tap()
    assert(await page.evaluate(()=>game.level.fork===1&&!game.history.length&&game.t<2))
    const inheritedSeed=await page.evaluate(()=>game.seed)
    await tap('#reset');await tap('#again')
    assert.deepEqual(await page.evaluate(()=>[game.seed,game.legacy]),[inheritedSeed,'fork'])
    await tap('#reset');await tap('#new')
    assert(await page.evaluate(()=>!game.legacy&&game.history.length===0))
    // 从开局完整模拟，检查各类结果的画面和存档。7 号开局能在母巢失守后反杀。
    for(const [seed,outcome] of [[1,'延续'],[2,'覆灭'],[3,'坚守'],[7,'猎杀 · 延续']]){
      await page.evaluate(seed=>{
        restart(seed)
        const plan=['split','guard','hunt','eye','fang','rush','armor','hatch','thorn','raid','boost','vigor','fork']
        while(!game.result&&game.frame<=56700){
          if(game.prompt){
            const options=game.prompt.ids.filter(k=>traits[k][2]<=game.food)
            if(!select(game,plan.find(k=>options.includes(k))||options[0]))throw Error('无法继续选择')
          }
          tick(game)
        }
        refresh()
      },seed)
      await page.reload()
      assert((await page.locator('#question').innerText()).startsWith(outcome))
      assert.equal(await page.getByRole('button',{name:'传给下一代'}).isVisible(),outcome!=='覆灭')
      await checkFit()
    }
    await page.getByRole('button',{name:'同一开局'}).tap()
    assert.equal(await page.evaluate(()=>game.seed),7)
    await size(1280,720)
    await page.evaluate(()=>{
      restart(9)
      while(!game.prompt)tick(game)
      select(game,'twin')
      while(game.t<25){
        tick(game)
        if(game.t>=19&&game.fx.some(f=>f.type==='beam'&&f.a.id==='cube'&&f.t===game.t))break
      }
      refresh()
    })
    await shot('双塔')
    await page.keyboard.press('Space')
    const original=await page.evaluate(()=>pack(game))
    await tap('#reset')
    await tap('#switchMode')
    await page.waitForFunction(()=>!!game.hive)
    await page.evaluate(()=>{restart(9);while(!game.prompt)tick(game);refresh()})
    await shot('虫巢开局')
    await page.getByRole('button',{name:/孵化/}).tap()
    await page.evaluate(()=>{while(!game.prompt)tick(game);refresh()})
    assert(await page.evaluate(()=>game.guards.length>3&&game.hive.born>3))
    const colonyCode=await page.evaluate(()=>pack(game))
    await page.reload()
    assert.equal(await page.evaluate(()=>pack(game)),colonyCode)
    await tap('#reset');await tap('#switchMode')
    await page.waitForFunction(()=>!game.hive)
    assert.equal(await page.evaluate(()=>pack(game)),original)
    await tap('#reset');await tap('#switchMode')
    await page.waitForFunction(()=>!!game.hive)
    assert.equal(await page.evaluate(()=>pack(game)),colonyCode)
    await page.evaluate(()=>{
      while(game.t<287&&!game.result){
        if(game.prompt){
          const key=['guard','split','fork','pass'].find(k=>game.prompt.ids.includes(k)&&trait(game,k)[2]<=game.food)
          select(game,key)
        }
        tick(game)
      }
      paused=true;refresh()
    })
    assert(await page.evaluate(()=>game.hive.mines===6&&game.workers.length+game.guards.length>=30))
    await shot('虫群')
    await size(320,568);await checkFit()
    await shot('虫群竖屏')
    const headerMargin=await page.evaluate(()=>{
      const before=game.food,limit=game.capacity
      game.food=game.capacity=678;update()
      $('recenter').hidden=false
      const gap=$('tools').getBoundingClientRect().left-$('population').getBoundingClientRect().right
      game.food=before;game.capacity=limit;update();$('recenter').hidden=true
      return gap
    })
    assert(headerMargin>=0,'顶部按钮和数量重叠 '+headerMargin)
    await tap('#map');await shot('虫巢脑图')
    await tap(node('guard'))
    await tap('#expand')
    assert(await page.evaluate(()=>game.built>=1&&game.capacity>=70))
    await tap('#evolve button')
    assert(await page.evaluate(()=>game.depth.guard===1))
    await size(640,320);await shot('虫巢横屏')
    await size(390,844);await shot('虫巢专精竖屏')
    await size(1280,720);await shot('虫巢成长')
    await size(320,568)
    await tap('#back')
    await page.evaluate(()=>{
      while(!game.result&&game.frame<=56700){
        if(game.prompt){
          const key=['twin','eye','hunt','armor','hatch','shell','boost','vigor','fang','save','seed','pass'].find(k=>game.prompt.ids.includes(k)&&trait(game,k)[2]<=game.food)
          select(game,key)
        }
        tick(game)
      }
      refresh()
    })
    assert.match(await page.locator('#report').innerText(),/孵化/)
    await page.reload()
    assert(await page.evaluate(()=>game.hive&&!!game.result))
    await shot('虫巢结局')
    await page.goto(fixture+'虫巢.html')
    await page.waitForURL(url=>decodeURI(url.pathname)==='/七日.html'&&url.hash==='#hive')
    assert(await page.evaluate(()=>game.hive&&!!game.result))
    assert.deepEqual(errors,[])
    console.log('界面测试通过。脑图缩放和拖动、升级与扩仓、互斥专精、新旧存档、虫巢入口、持续孵化、独立存档、倍速、镜头拖动、视野、触屏、键盘、30 次选择、结算、遗传与重开。')
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})

