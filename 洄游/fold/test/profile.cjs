'use strict'
const {launch,url}=require('./browser.cjs')
const g=require('./load.cjs'),{play,adapt}=require('./strategy.cjs')
const assert=require('node:assert/strict')
const duration=Number(process.env.PROFILE_MS||4500)
launch(async({p,c,size})=>{
  await p.goto(url)
  await size(1440,900)
  const cdp=await c.newCDPSession(p)
  await cdp.send('Performance.enable')
  const stat=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
  await p.evaluate(()=>{
    const draw=drawWorld
    window.samples=[]
    drawWorld=(...args)=>{
      const start=performance.now()
      draw(...args)
      samples.push([start,performance.now()-start,game.enemies.length,game.units.length,game.fx.length])
    }
  })
  for(const [origin,index,low] of [['arc',0,false],['swarm',6,false],['swarm',6,true]]){
    const {s}=play({mode:'rush',seed:4,origin,until:index})
    adapt(s)
    const snap=g.serialize(s)
    const metrics=await stat()
    const t0=await p.evaluate(({snap,low})=>{
      settings().low=low
      syncEffects()
      enterField(deserialize(snap))
      start()
      if(game.index===6)for(let i=0;i<60*34;i++)tick(game)
      resetClock()
      samples.length=0
      return game.t
    },{snap,low})
    await p.waitForTimeout(duration)
    const stats=await p.evaluate(t0=>{
      const sorted=samples.map(r=>r[1]).sort((x,y)=>x-y)
      const time=(samples.at(-1)[0]-samples[0][0])*.001
      const pct=n=>sorted[Math.floor(n*sorted.length)].toFixed(1)
      const actors=Math.max(...samples.map(r=>r[2]+r[3]))
      const effects=Math.max(...samples.map(r=>r[4]))
      return {seconds:time.toFixed(1),fps:((samples.length-1)/time).toFixed(1),rate:((game.t-t0)/time).toFixed(2),p50Ms:pct(.5),p95Ms:pct(.95),actors,effects,
        cache:cache.size,renderer:gl?'WebGL':'Canvas',surface:[canvas.width,canvas.height],error:gl?.getError()}
    },t0)
    const after=await stat()
    const cpu=100*(after.TaskDuration-metrics.TaskDuration)/(after.Timestamp-metrics.Timestamp)
    console.log(origin,low?'节能':'默认',JSON.stringify(stats),'CPU',Math.round(cpu)+'%','JS',Math.round(after.JSHeapUsedSize/1048576)+'MB')
    assert.equal(stats.error,0)
  }
}).catch(e=>{console.error(e);process.exitCode=1})
