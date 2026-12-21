'use strict'
// Exercise the shipped file through the same buttons and field picks as a player.
// Browser evaluation is read-only: no time overrides, currency edits, wave skips or state injection.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {launch,url,makeOutput}=require('./browser.cjs')
const {adapt}=require('./strategy.cjs')
const g=require('./load.cjs')
const mode=process.env.FOLD_MODE||'rush',origin=process.env.FOLD_ORIGIN||'arc'
const speed=+(process.env.FOLD_RATE||8),seed=+(process.env.FOLD_SEED||4)
const phone=process.env.FOLD_PHONE==='1',danger=process.env.FOLD_HARD==='1'
const out=makeOutput('play-'+mode+'-'+speed)
console.log(out)
const total=mode==='rush'?7:28
const startWall=Date.now(),time=()=>Math.round((Date.now()-startWall)*.001)
const records=[]
launch(async({p,c,tap,shot,state})=>{
  const click=phone?tap:async(a,arg)=>{
    const q='[data-act="'+a+'"]'+(arg==null?'':'[data-arg="'+arg+'"]')
    await p.locator(q).filter({visible:true}).first().click()
  }
  const point=async(x,y)=>phone?p.touchscreen.tap(x,y):p.mouse.click(x,y)
  const snapshot=async()=>g.deserialize(await p.evaluate(()=>serialize(game)))
  const read=async()=>p.evaluate(()=>({phase:game.phase,i:game.index,hp:game.hp,money:game.money,modal:ui.modal}))
  async function select(t,i,build=false){
    const aim=await p.evaluate(({t,i,build})=>{
      const offsets=build?[0,.08,-.08,.21,-.21,.36,-.36,.55,-.55]:[0,.17,-.17,.38,-.38,.68,-.68,1.3,-1.3]
      const zList=build?[0]:[.93,.65,1.22,.25,1.65,2.05]
      for(const z of zList)for(const dx of offsets)for(const dy of (build?offsets:[0])){
        const [px,py]=project(t.x+dx,t.y+dy,z),x=Math.round(px),y=Math.round(py)
        if(document.elementFromPoint(x,y)!==canvas)continue
        const tower=targetAt(x,y)
        if(!build&&tower===i)return [x,y]
        if(build&&tower==null&&room(game,...unproject(x,y),t.k,-1,t.l))return [x,y]
      }
      return null
    },{t,i,build})
    assert(aim,'无法点击 '+i+' '+[t.x,t.y,t.k,build].join(','))
    await point(...aim)
    const chosen=await p.evaluate(()=>ui.selected)
    assert(chosen,'未选中目标 '+i)
    if(!build)assert.equal(chosen.i,i)
  }
  async function plan(){
    let current=await snapshot()
    const next=g.deserialize(g.serialize(current))
    adapt(next,'mixed')
    if(current.phase==='gift'){
      await click('gift',next.owned.at(-1))
      current=await snapshot()
    }
    if(next.repaired&&!current.repaired){
      await click('core')
      await click('repair')
      await click('back')
    }
    const towers=next.towers
    for(let i=current.towers.length;i<towers.length;i++){
      const t=towers[i]
      await select(t,i,true)
      await click('build',t.k)
    }
    const updated=await snapshot()
    for(let i=0;i<towers.length;i++){
      const t=towers[i],existing=updated.towers[i]
      assert.equal(t.k,existing.k)
      for(let l=existing.l+1;l<=t.l;l++){
        await select(existing,i)
        await click('upgrade',l===2?0:t.path)
      }
    }
    const ready=await snapshot()
    assert.equal(ready.money,next.money)
    assert.deepEqual(ready.towers.map(t=>[t.k,t.l,t.path]),next.towers.map(t=>[t.k,t.l,t.path]))
    return ready
  }
  try{
    await p.goto(url)
    p.setDefaultTimeout(7500)
    await click('new')
    await click('mode',mode)
    if(danger)await click('hard')
    await click('origin',origin)
    await p.fill('#seed',String(seed))
    await click('play')
    for(let i=1;i<speed;i*=2)await click('speed')
    const cdp=await c.newCDPSession(p)
    await cdp.send('Performance.enable')
    for(let i=0;i<total;i++){
      const s=await plan()
      assert.equal(s.index,i)
      assert.equal(await p.evaluate(()=>rates[ui.rate]),speed)
      const t0=Date.now()
      if(i===0||s.info.final)await shot(out,'plan'+i)
      await click('start')
      if(s.info.final){
        await p.waitForFunction(()=>game.enemies.some(e=>foe[e.k].boss)||game.phase!=='fight',null,{timeout:150000/speed+18000})
        if((await read()).phase==='fight')await shot(out,'trial')
      }
      await p.waitForFunction(()=>game.phase!=='fight',null,{timeout:175000/speed+22000})
      const current=await read()
      const elapsed=Math.round((Date.now()-t0)/100)/10
      const stats=await p.evaluate(()=>[game.report.frames,game.record.kills,game.record.seconds,ui.tape?.frames,gl?.getError()??0])
      const perf=await cdp.send('Performance.getMetrics')
      const memory=Math.round(perf.metrics.find(m=>m.name==='JSHeapUsedSize').value/1048576)
      assert.equal(stats[0],stats[3])
      assert.equal(stats[4],0)
      const log=[i+1,s.info.name,s.towers.length,current.hp,current.money,stats[1],Math.round(stats[2]),elapsed,memory,time(),current.phase]
      records.push(log)
      console.log(log.join(' '))
      fs.writeFileSync(path.join(out,'waves.json'),JSON.stringify(records))
      if(current.phase==='lost')break
      if(s.info.night&&!s.info.final)await shot(out,'endDay'+s.info.day)
    }
    await shot(out,'result')
    const finished=await snapshot()
    assert.equal(finished.phase,'won','战局未获胜')
    assert.equal(finished.record.repelled,total)
    if(mode==='journey')assert(finished.record.seconds>1800)
    await click('report')
    await shot(out,'report')
    await click('back')
    await click('replay')
    assert.deepEqual((await state()).slice(0,2),['plan',0])
    assert.equal(await p.evaluate(()=>game.seed),seed)
    await click('menu')
    await click('archive')
    await click('tab','history')
    await shot(out,'history')
    assert.deepEqual(await p.evaluate(()=>[slot.book.history.length,slot.book.wins,slot.book.history[0]?.seed]),[1,1,seed])
    console.log('实机完成',mode,origin,seed,speed+'×',phone?'触摸':'鼠标',finished.trial.boss,finished.hp+' HP',Math.round(finished.record.seconds)+'s','wall',time()+'s')
  }catch(e){
    console.error(await read())
    await shot(out,'error')
    throw e
  }
},{viewport:phone?{width:390,height:844}:{width:1280,height:720}})
.catch(e=>{console.error(e);process.exitCode=1})
