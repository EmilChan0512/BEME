'use strict'
// Standalone offline comparison. Both HTML files run in disposable contexts.
// No existing browser profile is opened and no game files are written.
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {launch}=require('../../test/browser.cjs')
const game=suffix=>pathToFileURL(path.resolve(__dirname,'../../../折阵·断桥'+suffix+'.html')).href
const art=game('-美术试作'),original=game('')+'#heroes/mage'
const stats=()=> {
 const summary={}
 const sample=(id,c)=>{
  if(!Lab.valid(c))throw Error('invalid setup '+id)
  const s=Lab.create(c)
  Bridge.start(s)
  const trace=[]
  while(s.phase==='fight'&&s.t<180){
   Bridge.tick(s)
   if(Math.round(s.t*60)%60===0){
    trace.push([s.phase,s.queue.length,s.enemies.length,s.stats.killed,s.hero.hp,
     s.hero.x,s.hero.y,Bridge.on(s,'wall').hp,s.stats.heroDamage,JSON.stringify(s.stats.heroCasts)])
   }
  }
  summary[id]={trace,result:Lab.results(s)}
 }
 for(const role of Heroes.ids)for(const wave of ['mixed','rush','air','swarm','chief']){
  const c=Lab.pileDefaults('heroes')
  HeroDesk.switchWave(c,wave)
  c.heroes.id=role
  sample(role+'/'+wave,c)
 }
 for(const id of Object.keys(Pile.scenes))if(id!=='heroes')sample(id,Lab.pileDefaults(id))
 return summary
}
async function arrive(p,url){
 await p.goto(url)
 await p.waitForFunction(()=>stage?.hero.role==='mage')
 assert.equal(await p.evaluate(()=>location.hash),'#heroes/mage')
}
async function audit(){
 let ref
 await launch(async({p})=>{
  await arrive(p,original)
  ref=await p.evaluate(stats)
 })
 await launch(async({p,tap,size,hit,shot})=>{
  await p.addInitScript(()=>{
   window.accessed=[]
   for(const op of ['getItem','setItem','removeItem','clear']){
    const fn=Storage.prototype[op]
    Storage.prototype[op]=function(k,...args){
     accessed.push([op,k])
     return fn.call(this,k,...args)
    }
   }
  })
  await arrive(p,art)
  assert(await p.evaluate(()=>stage.lab.scene==='heroes'&&document.body.classList.contains('orrery')))
  const results=await p.evaluate(stats)
  assert.equal(Object.keys(results).length,65)
  for(const key in ref)assert.deepEqual(results[key],ref[key],key)
  console.log('Matched original: 35 hero/wave runs and 30 other rooms. Per-second traces and complete stats.')
  for(const width of [1440,1131,1024,844,800,799,740,568,390,360,320]){
   const height={1440:900,1131:640,1024:768,844:390,800:600,799:650,740:360,568:320,390:844,360:740,320:568}[width]
   await size(width,height)
   const problems=await p.evaluate(()=>{
    const list=[]
    const area=document.querySelector('.labScroll')
    if(area.scrollWidth>area.clientWidth+1)list.push('panel overflow')
    const bar=document.querySelector('.labToolbar').getBoundingClientRect()
    const strip=document.querySelector('#heroStrip').getBoundingClientRect()
    if(bar.right>W+1||strip.right>W+1||strip.left<0||bar.left<0)list.push('off screen')
    if(Math.min(bar.right,strip.right)-Math.max(bar.left,strip.left)>2&&
       Math.min(bar.bottom,strip.bottom)-Math.max(bar.top,strip.top)>2)list.push('colliding controls')
    for(const button of document.querySelectorAll('.labActions button')){
     const r=button.getBoundingClientRect()
     if(r.right>W+1||r.left<0||r.bottom>H+1)list.push('off screen: '+button.innerText)
    }
    if(document.querySelectorAll('.sigil').length!==3)list.push('skill icons')
    if(gl?.getError())list.push('gl')
    return list
   })
   console.log(width,height,problems.length?problems:'OK')
   assert.deepEqual(problems,[])
  }
  await size(1440,900)
  const framing=()=>p.evaluate(()=>[S,cx,cy])
  const arenaView=await framing()
  const scene=p.locator('[data-choice=scene]')
  await scene.selectOption('stomp')
  assert.notDeepEqual(await framing(),arenaView)
  await scene.selectOption('heroes')
  assert.deepEqual(await framing(),arenaView)
  const edit=async(id,value)=>{
   const el=p.locator('input[type=number][data-param='+id+']').first()
   await el.fill(String(value))
   await el.press('Enter')
  }
  await edit('count',120)
  await edit('spacing',.05)
  await tap('labSide','hero')
  await tap('labHero','mage')
  const n=await p.evaluate(()=>{
   if(stage.lab.count!==120||stage.lab.spacing!==.05)throw Error('stress input')
   LabUI.action('labRun')
   arenaUI.paused=true
   while(stage.t<6.3&&stage.phase==='fight')Bridge.tick(stage)
   bridgeScene(stage,stage.t,arenaUI)
   LabUI.meter()
   return [stage.queue.length,stage.enemies.length,stage.t,gl?.getError()]
  })
  console.log('120 units, queued/live/time/GL error',n)
  assert.equal(n[0],0)
  assert(n[1]>60)
  assert.equal(n[3],0)
  if(process.env.ART_SHOTS)await shot(process.env.ART_SHOTS,'stress')
  const pausedTime=await p.evaluate(()=>stage.t)
  const frame=await p.screenshot()
  await p.waitForTimeout(350)
  assert.equal(await p.evaluate(()=>stage.t),pausedTime)
  assert(frame.equals(await p.screenshot()),'paused frame changed')
  await tap('labStep')
  assert(Math.abs(await p.evaluate(()=>stage.t)-pausedTime-1/60)<1e-8)
  await tap('heroGo');await hit(-1,5)
  assert(await p.evaluate(()=>Math.abs(stage.hero.home.x+1)<.1))
  await p.evaluate(()=>location.hash='lab')
  await p.waitForFunction(()=>stage.lab&&!stage.pile&&!document.body.classList.contains('orrery'))
  await p.evaluate(()=>location.hash='heroes/mage')
  await p.waitForFunction(()=>stage.hero.role==='mage'&&document.body.classList.contains('orrery'))
  await p.waitForFunction(()=>document.body.dataset.realm==='orrery')
  assert.equal(await p.evaluate(()=>stage.lab.count),120)
  const [from,island]=await p.evaluate(()=>[screenPt(Bridge.on(stage,'rail'),1),screenPt(stage.field.pads[2])])
  await p.mouse.move(...from);await p.mouse.down();await p.mouse.move(...island,{steps:6});await p.mouse.up()
  assert(await p.evaluate(()=>stage.lab.tiles.rail===2&&Bridge.on(stage,'rail').y===8.5))
  await tap('heroGo');await hit(-4.25,12)
  const log=await p.evaluate(()=>accessed)
  await p.reload()
  await p.waitForFunction(()=>stage?.hero.role==='mage')
  assert(await p.evaluate(()=>stage.lab.tiles.rail===2&&Math.abs(stage.hero.y-12)<.1&&Lab.valid(stage.lab)))
  assert(log.some(([op])=>op==='setItem'))
  assert(log.every(([,k])=>k?.startsWith('fold.art.orrery.v1.')),JSON.stringify(log))
  console.log('Storage: '+log.length+' isolated accesses. Pause, step, move and lab round-trip OK.')
 })
 await launch(async({p,tap,hit,shot})=>{
  await p.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:get.call(this,type,...args)}
  })
  await arrive(p,art)
  await tap('labCue')
  await p.waitForFunction(()=>arenaUI.paused,null,{timeout:25000})
  assert(await p.evaluate(()=>!gl&&flat!==null&&stage.stats.heroCasts.nova===1))
  if(process.env.ART_SHOTS)await shot(process.env.ART_SHOTS,'software')
  await tap('heroGo')
  await hit(-.5,4.5)
  assert(await p.evaluate(()=>Math.abs(stage.hero.home.x+.5)<.15&&Math.abs(stage.hero.home.y-4.5)<.15))
  await tap('heroGo');await hit(-4.25,12)
  assert(await p.evaluate(()=>Math.abs(stage.hero.home.y-12)<.15))
  console.log('390x844 DPR 2 forced Canvas2D, cast and touch OK.')
 },{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true})
}
audit().catch(e=>{console.error(e);process.exitCode=1})
