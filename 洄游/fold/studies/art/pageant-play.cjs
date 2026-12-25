'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('../../test/browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../../折阵·断桥-美术试作.html')).href
const out=makeOutput('spells');console.log(out)
launch(async({p,tap,shot,errors})=>{
 // Keep the same raster backend across repeated readbacks.
 await p.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(k,opts){
   return original.call(this,k,this.id==='depths'?{...opts,willReadFrequently:true}:opts)
  }
 })
 await p.addInitScript(()=>localStorage.setItem('fold.art.orrery.v1.show','eye'))
 await p.goto(url)
 await p.waitForFunction(()=>stage.hero.role==='mage')
 assert.equal(await p.locator('[data-studio=spell],[data-show]').count(),0,'remove the swap menu')
 const sample=(base=false)=>p.evaluate(base=>{
  const draw=Pageant.draw
  if(base)Pageant.draw=()=>{}
  try{bridgeScene(stage,stage.t,arenaUI)}finally{Pageant.draw=draw}
  const g=$('depths').getContext('2d'),d=g.getImageData(0,0,g.canvas.width,Math.floor(g.canvas.height*.45)).data
  let hash=0,delta=0
  for(let i=0;i<d.length;i+=76){
   hash=Math.imul(hash^d[i+2],16777619)
   if(window.priorFrame)delta+=Math.abs(d[i+2]-priorFrame[i+2])
  }
  window.priorFrame=d
  return {hash,delta:delta*76/d.length,t:stage.t,actual:Pageant.read(stage)?.id,stats:JSON.stringify(stage.stats),paused:arenaUI.paused}
 },base)
 for(const [role,show] of Object.entries({mage:'gate',frost:'clock',oath:'eye',guard:'gravity',shade:'mirror',smith:'hive',ranger:'sun'})){
  await tap('labHero',role)
  const main=await p.locator('[data-hero-cue]').inputValue()
  assert.equal(await p.locator('[data-hero-skill]:has(.ultimate)').getAttribute('data-hero-skill'),main)
  const normal=await p.evaluate(()=>{
   const s=Lab.create(structuredClone(stage.lab)),k=HeroDesk.signature[s.hero.role]
   s.phase='fight'
   return Object.keys(Heroes.book[s.hero.role].skills).filter(v=>v!==k).map(v=>{
    s.hero.wind={k:v,from:0,end:.5,loc:s.hero,q:s.hero}
    const wind=Pageant.read(s)
    s.hero.wind=null;s.fx=[{kind:'heroFX',type:v,life:.53,age:.18}]
    s.hero.history=[{k:v,t:0}]
    return !!wind||!!Pageant.read(s)
   })
  })
  assert.deepEqual(normal,[false,false],role+' non-ultimate played a cinematic')
  await tap('labCue')
  await p.waitForFunction(()=>arenaUI.paused||stage.phase!=='fight')
  const a=await sample()
  assert(a.paused,role+' cue')
  assert.equal(a.actual,show,role)
  const drawn=await p.evaluate(()=>lastDraw)
  await shot(out,role)
  await p.waitForTimeout(230)
  assert.equal(await p.evaluate(()=>lastDraw),drawn,'paused field is still rendering')
  const next=await sample()
  assert(next.delta<.25,role+' paused frame changed '+next.delta)
  assert.deepEqual({...a,hash:0,delta:0},{...next,hash:0,delta:0})
  const b=await sample(true)
  assert.equal(a.t,b.t);assert.equal(a.stats,b.stats)
  assert.notEqual(a.hash,b.hash)
  assert(b.delta>5,role+' invisible effect')
 }
 assert.deepEqual(errors,[])
 console.log('7 distinct ultimate effects, 14 ordinary skills, old settings and deterministic pause OK')
}).catch(e=>{console.error(e);process.exitCode=1})
