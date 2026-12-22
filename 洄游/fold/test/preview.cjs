'use strict'
// A reproducible highlight reel. Drive the offline release with real touch and mouse input.
// Long gaps play the same fixed steps off-screen, using only earned parts and legal actions.
// The browser renders its own synthesis graph offline, synchronized to the captured frames.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {spawn,spawnSync}=require('node:child_process')
const {launch,url,makeOutput}=require('./browser.cjs')
const {adapt}=require('./strategy.cjs')
const rules=require('./load.cjs')
const out=makeOutput('clip')
const ffmpeg=process.env.FFMPEG||'ffmpeg'
const draft=process.env.CLIP_DRAFT==='1'
const fps=30
const portrait=process.env.FOLD_PHONE==='1'
const cloud=process.env.FOLD_CLIP==='cloud'
const night=cloud||process.env.FOLD_CLIP==='violet'
const size=portrait?'780:1688':'1280:800'
const output=name=>path.join(out,name)
const pipeOptions={windowsHide:true,stdio:['pipe','ignore','inherit']}
console.log(out)
launch(async({p,pos})=>{
  await p.clock.install({time:new Date('2026-01-01T10:00:00Z')})
  await p.clock.pauseAt(new Date('2026-01-01T10:00:02Z'))
  await p.goto(url)
  await p.clock.runFor(125)
  assert(await p.evaluate(()=>!!gl),'WebGL is required for the release capture')
  await p.evaluate(()=>{
    const events=window.clipEvents=[],base=performance.now()
    const time=()=>(performance.now()-base)*.001
    wakeAudio=()=>{}
    audioEngine={
      levels(){},
      play(key){events.push([0,time(),key])},
      score(fight,pressure,day){events.push([1,time(),fight,pressure,day])}
    }
  })
  const video=!draft&&spawn(ffmpeg,['-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-vf','scale='+size+':flags=lanczos','-an','-vcodec','libx264','-threads','3','-pix_fmt','yuv420p','-crf','16',output('silent.mp4')],pipeOptions)
  const finish=video&&new Promise((resolve,reject)=>{
    video.on('error',reject)
    video.on('exit',resolve)
  })
  let frame=0
  const press=async(action,arg)=>{
    const q='[data-act="'+action+'"]'+(arg===undefined?'':'[data-arg="'+arg+'"]')
    const r=await p.locator(q).filter({visible:true}).first().boundingBox()
    assert(r,action+' '+arg)
    await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
  }
  const tap=async(...xyz)=>p.touchscreen.tap(...await pos(...xyz))
  const debug=()=>p.evaluate(()=>[ui.screen,ui.modal,game.phase,game.info.day,game.t.toFixed(2),game.money,game.hp,game.record.kills,game.record.tamed])
  const still=async label=>{
    await p.screenshot({path:output(label+'.png'),timeout:10000})
    console.log(frame,label,...await debug())
  }
  const frames=async n=>{
    if(draft){
      await p.clock.runFor(Math.round((frame+n)*1000/fps)-Math.round(frame*1000/fps))
      frame+=n
      return
    }
    for(let i=0;i<n;i++){
      await p.clock.runFor(Math.round((frame+1)*1000/fps)-Math.round(frame*1000/fps))
      const bytes=await p.screenshot({type:'jpeg',quality:96,timeout:11000})
      if(!video.stdin.write(bytes))await new Promise(r=>video.stdin.once('drain',r))
      frame++
    }
  }
  const plan=async()=>{
    const before=rules.deserialize(await p.evaluate(()=>serialize(game)))
    const after=rules.deserialize(rules.serialize(before))
    adapt(after)
    if(before.phase==='gift')await press('gift',after.owned.at(-1))
    if(after.repaired&&!before.repaired){
      await press('core');await press('repair');await press('back')
    }
    for(let i=before.towers.length;i<after.towers.length;i++){
      const t=after.towers[i]
      const where=await p.evaluate(t=>{
        for(const dx of [0,.13,-.13,.24,-.24,.42,-.42])for(const dy of [0,.16,-.16,.36,-.36]){
          const [x,y]=project(t.x+dx,t.y+dy).map(Math.round)
          if(document.elementFromPoint(x,y)===canvas&&targetAt(x,y)==null&&room(game,...unproject(x,y),t.k))return [x,y]
        }
      },t)
      assert(where,'找不到落点 '+JSON.stringify(t))
      await p.touchscreen.tap(...where)
      if(!before.index&&i===3){await frames(23);await still('03-build');await frames(17)}
      await press('build',t.k)
      if(!before.index)await frames(12)
    }
    for(let i=0;i<after.towers.length;i++){
      const t=after.towers[i]
      for(let l=(before.towers[i]?.l||1)+1;l<=t.l;l++){
        const xy=await p.evaluate(({i,t})=>{
          for(const z of [.75,1.1,.3,1.75,2.1])for(const dx of [0,.24,-.24,.45,-.45]){
            const [x,y]=project(t.x+dx,t.y,z).map(Math.round)
            if(document.elementFromPoint(x,y)===canvas&&targetAt(x,y)===i)return [x,y]
          }
        },{i,t})
        assert(xy)
        await p.touchscreen.tap(...xy)
        if(before.index===4&&l===3&&t.k==='rail'){await frames(20);await still('10-path');await frames(29)}
        await press('upgrade',l===2?0:t.path)
      }
    }
    assert.equal(await p.evaluate(()=>game.money),after.money)
  }
  const cut=async(until=200)=>p.evaluate(until=>{
    game.silent=true
    while(game.phase==='fight'&&game.t<until)captureStep(game,ui.tape)
    game.silent=false
    animTime=game.t
    game.sounds.length=0
    if(game.phase!=='fight')phaseChange()
    else hud()
    resetClock()
  },until)
  const lesson=async()=>{
    await frames(26);await still('01-cover');await frames(13)
    await press('manual')
    await frames(34);await still('02-help');await frames(24)
    await press('lesson','blade')
    await frames(16);await still('03-wait');await frames(13)
    await press('speed')
    await press('start')
    await frames(40);await still('04-leak')
    await frames(65)
    assert.equal(await p.evaluate(()=>game.phase),'lost')
    await still('05-loss');await frames(28)
    await press('repeatPractice')
    await frames(16);await tap(-2.83,3.91);await frames(28)
    await press('start')
    await frames(42);await still('06-catch')
    await frames(61);await still('07-pursuit')
    await frames(65);await still('08-defend')
    for(let i=0;i<5&&await p.evaluate(()=>game.phase==='fight');i++)await frames(16)
    assert.equal(await p.evaluate(()=>game.phase),'gift')
    await frames(23);await still('09-win');await frames(50)
  }
  const run=async()=>{
    // One seed from the first choice to the end. All changes to the layout use the UI.
    await frames(18);await still('01-title');await frames(24)
    await press('new');await press('mode','rush')
    await press('origin','forge');await frames(24);await still('02-forge');await frames(12);await press('origin','arc')
    await p.fill('#seed','4')
    await frames(19);await still('02-setup');await frames(19)
    await press('play')
    await frames(16);await still('02-field');await frames(6)
    await plan()
    await press('start')
    await frames(18)
    await tap(.98,5.28)
    await frames(21);await still('04-combat')
    const from=await pos(.1,6.35,.78),to=await pos(-.37,9.4)
    await p.mouse.move(...from)
    await p.mouse.down()
    for(let i=1;i<=13;i++){
      await p.mouse.move(...from.map((v,j)=>v+(to[j]-v)*i/13))
      await frames(1)
    }
    await frames(8);await still('05-aim');await frames(9)
    assert(await p.evaluate(()=>!!ui.aim))
    await p.mouse.up()
    await frames(5);await still('06-volley');await frames(25)
    assert.equal(await p.evaluate(()=>game.record.walls),1)
    await tap(-4.14,6.15)
    await frames(42);await still('07-blades');await frames(39)
    await cut(19.2)
    await frames(38);await still('07-end')
    for(let i=0;i<5&&await p.evaluate(()=>game.phase==='fight');i++)await frames(25)
    await frames(12)
    assert.equal(await p.evaluate(()=>ui.modal),'gift')
    await still('08-choice')
    await frames(31)
    await plan()
    await press('start')
    const mark=await p.evaluate(()=>game.queue.find(k=>k.k==='husk').at)
    await cut(mark-1.33)
    await frames(57)
    const husk=await p.evaluate(()=>huskLabel(game.husks[0]).slice(0,2))
    await still('09-cocoon');await frames(7)
    await p.touchscreen.tap(...husk)
    await frames(42);await still('09-rescue');await frames(31)
    assert((await p.evaluate(()=>game.record.tamed))>=1)
    await cut()
    for(let i=2;i<4;i++){
      await plan()
      await press('start')
      await cut()
    }
    await plan()
    await press('start')
    const flank=await p.evaluate(()=>game.packs.find(k=>k.flank).at)
    await cut(flank-.7)
    await frames(59);await still('11-flank');await frames(46)
    await cut()
    await plan()
    await press('start')
    await cut()
    await plan()
    await frames(11);await still('12-day7');await frames(14)
    await press('start')
    await cut(47.7)
    await frames(72);await still('13-judge')
    await frames(47);await still('13-judge2')
    await press('speed')
    let steps=0
    while(await p.evaluate(()=>game.phase==='fight')){
      await frames(13)
      if(++steps===4)await still('14-last')
      assert(steps<31)
    }
    await frames(22);await still('15-result')
    assert.equal(await p.evaluate(()=>game.phase),'won')
    await press('wear','1')
    await frames(35);await still('16-crown');await frames(28)
  }
  async function dragHero(x,y,label){
    const from=await p.evaluate(()=>project(game.hero.x,game.hero.y,.82))
    const to=await pos(x,y)
    await p.mouse.move(...from);await p.mouse.down()
    for(let i=1;i<=29;i++){
      const t=(1-Math.cos(i/29*Math.PI))/2
      await p.mouse.move(...from.map((v,j)=>v+(to[j]-v)*t))
      await frames(1)
    }
    await frames(8)
    assert(await p.evaluate(()=>ui.pilotDrag?.ok))
    await still(label)
    await p.mouse.up()
    assert(await p.evaluate(([x,y])=>{
      const a=game.phase==='plan'?game.rally:{x:game.hero.tx,y:game.hero.ty}
      return Math.hypot(x-a.x,y-a.y)<.14
    },[x,y]))
    await frames(10)
  }
  const zoomIn=async steps=>{
    for(let i=0;i<steps;i++){await p.keyboard.press('Equal');await frames(2)}
  }
  const nightRun=async()=>{
    await press('skin','minimal')
    await frames(24);await still('grey');await frames(12)
    await press('skin','violet')
    await frames(32);await still('violet');await frames(32)
    await press('manual');await frames(35)
    await press('lesson','trio')
    await frames(33);await still('arrivals')
    if(cloud){
      await zoomIn(4)
      await dragHero(-4.7,3.4,'post')
      await dragHero(-5.5,-2.8,'move')
      await p.keyboard.press('z')
      await frames(14)
      await p.keyboard.press('f')
      await frames(9)
    }
    await tap(0,7.5)
    await frames(28)
    await press('build','bell')
    await frames(16)
    await press('start')
    await frames(46)
    await press('start')
    const where=await p.evaluate(()=>{
      const e=game.enemies.find(e=>e.trait)
      return project(e.x,e.y,foe[e.k].r)
    })
    await p.touchscreen.tap(...where)
    assert.equal(await p.evaluate(()=>ui.modal),'examine')
    await frames(31);await still('mutation');await frames(44)
    await press('back');await press('start')
    await frames(65);await still('seal')
    if(cloud){await dragHero(3.4,6.1,'follow');await frames(46)}
    else await frames(93)
    await still('crystal')
    await frames(34);await press('endPractice')
    await press('lesson','fort')
    await frames(18);await press('start')
    await cut(16.3)
    await frames(45);await still('fort')
    if(cloud){
      await zoomIn(3)
      await frames(24);await still('closeup');await frames(41)
      await p.keyboard.press('f')
    }else await frames(71)
    await cut(51)
    await frames(43);await still('judge');await frames(62)
  }
  try{
    if(night)await nightRun()
    else if(portrait)await lesson()
    else await run()
    console.log('frames',frame,'seconds',frame/fps)
    if(draft)return
    video.stdin.end()
    assert.equal(await finish,0)
    const result=await p.evaluate(async seconds=>{
      const ctx=new OfflineAudioContext(1,Math.ceil(seconds*48000),48000)
      const engine=synth(ctx)
      engine.levels(settings())
      for(const [mode,t,a,b,c] of window.clipEvents){
        if(mode)engine.score(a,b,c,t)
        else engine.play(a,t)
      }
      const pcm=(await ctx.startRendering()).getChannelData(0)
      const bytes=new Uint8Array(pcm.buffer)
      let binary=''
      for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
      return btoa(binary)
    },frame/fps)
    const mux=spawnSync(ffmpeg,['-loglevel','error','-i',output('silent.mp4'),'-f','f32le','-ar','48000','-ac','1','-i','pipe:0',
      '-af','loudnorm=I=-17:TP=-2:LRA=9,afade=t=out:st='+(frame/fps-.39)+':d=0.39',
      '-c:a','aac','-b:a','152k','-ar','48000','-c:v','copy','-movflags','+faststart',output(cloud?'折阵·第七日-点云实机.mp4':night?'折阵·第七日-紫夜实机.mp4':portrait?'折阵·第七日-最后六秒.mp4':'折阵·第七日-实机.mp4')],
      {windowsHide:true,input:Buffer.from(result,'base64'),stdio:['pipe','ignore','inherit']})
    assert.equal(mux.status,0)
    console.log('实机剪辑导出完成')
  }catch(e){
    if(video)video.stdin.end()
    console.error(await debug())
    await still('error')
    throw e
  }
},portrait?{viewport:{width:390,height:844},deviceScaleFactor:2}:{viewport:{width:1280,height:800},deviceScaleFactor:1.25})
.catch(e=>{console.error(e);process.exitCode=1})
