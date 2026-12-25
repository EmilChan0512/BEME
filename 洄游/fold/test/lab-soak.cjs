'use strict'
// The soak test runs in its own offline browser profile. Each sample compares
// the rendered simulation with a fresh run from the same exported parameters.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {launch,makeOutput}=require('./browser.cjs')
const out=makeOutput('physics-soak'),file=path.resolve(__dirname,'../../折阵·断桥.html')
const url=pathToFileURL(file).href+'#lab'
const seconds=Number(process.argv[2]||18060),period=Number(process.argv[3]||35)
const journal=path.join(out,'samples.jsonl'),stamp=()=>new Date().toISOString()
const wait=n=>new Promise(resolve=>setTimeout(resolve,n))
const start=Date.now(),record=v=>fs.appendFileSync(journal,JSON.stringify({at:stamp(),...v})+'\n')
let failures=0,n=0
console.log(out)
record({start,seconds,period})
launch(async({p,errors,tap,size,shot})=>{
 p.setDefaultTimeout(12000)
 let build=0
 const sizes=[[1366,768],[390,844],[1136,720],[844,390],[1440,900],[720,880],[1280,720],[375,667]]
 while(true){
  const before=Date.now()
  const dims=sizes[n%sizes.length]
  let scene='pile'
  try{
   const stat=fs.statSync(file)
   if(build!==stat.mtimeMs||!n||n%40===0){
    await p.goto('about:blank')
    await p.goto(url)
    await p.waitForFunction(()=>stage.lab)
    build=stat.mtimeMs;record({build,bytes:stat.size})
   }
   await size(...dims)
   const physics=n%9!==8
   const folded=await p.locator('#lab.folded').count()
   if(folded)await tap('labToggle')
   if(await p.evaluate(()=>!!stage.pile)!==physics)await tap('labPile')
   const select=p.locator('[data-choice=scene]')
   if(physics&&await select.count()){
    const scenes=await select.locator('option').evaluateAll(xs=>xs.map(x=>x.value))
    scene=scenes[(n-Math.floor(n/9))%scenes.length]
    await select.selectOption(scene)
   }else if(!physics)scene='bench'
   await tap('labRun')
   await p.waitForFunction(()=>stage.t>.13||stage.phase!=='fight')
   if(await p.evaluate(()=>stage.phase==='fight')){
    await tap('labPause')
    const pos=await p.evaluate(()=>{
     const t=stage.towers.find(t=>!t.silent&&!t.wall)||stage.towers[0]
     return screenPt(t,.9)
    })
    if(await p.evaluate(([x,y])=>document.elementFromPoint(x,y)===canvas,pos)){
     await p.touchscreen.tap(...pos)
     assert(await p.locator('#labInspect').isVisible(),'tower tap')
     await tap('inspectClose')
     assert(await p.evaluate(()=>arenaUI.paused),'unwanted resume')
    }
   }
   if(await p.locator('#lab.folded').count())await tap('labToggle')
   await tap('labInstant')
   await p.waitForFunction(()=>stage.phase!=='fight',null,{timeout:45000})
   const result=await p.evaluate(i=>{
    const check=c=>{
     const r=Lab.measure(c)
     const broken=Object.entries(r).filter(([,v])=>typeof v==='number'&&!Number.isFinite(v))
     if(broken.length||r.kills+r.escaped>c.count||r.damage<0||r.elapsed>180.02)throw Error(JSON.stringify({c,r}))
     return r
    }
    const c=structuredClone(stage.lab)
    if(!Lab.valid(c))throw Error('invalid saved settings '+JSON.stringify(c))
    const expected=check(c),actual=Lab.results(stage)
    for(const id of ['kills','damage','elapsed','escaped','leaks','climbs','slams','breaches','dodged'])
     if(actual[id]!==expected[id])throw Error('replay mismatch '+JSON.stringify({id,expected,actual,c}))
    const trials=[]
    for(let j=0;j<3;j++){
     const q=structuredClone(c)
     q.count=3+(i*31+j*19)%63
     q.spacing=.07+.08*((i+j)%9)
     q.foes[q.enemy].speed=.7+((i*13+j*11)%78)/10
     if(q.physics){
      q.physics.mass=.8+((i*23+j*5)%22)/10
      q.physics.gravity=7+((i*3+j*7)%29)
     }
     const r=check(q)
     trials.push({count:q.count,elapsed:r.elapsed,kills:r.kills,leaks:r.leaks})
    }
    return {actual,trials,heap:performance.memory?.usedJSHeapSize,graphics:gl?.getError()||0}
   },n)
   assert.equal(result.graphics,0)
   assert.equal(errors.length,0,String(errors[0]||''))
   record({n,scene,dims,build,ms:Date.now()-before,...result})
   if(n%30===0)console.log(stamp(),n,scene,'failures',failures)
  }catch(e){
   failures++;record({n,scene,dims,build,error:String(e).slice(0,1400)})
   if(failures<8)await shot(out,'issue-'+n).catch(()=>{})
   console.log(stamp(),'case',n,String(e).slice(0,120))
   errors.length=0;build=0
  }
  n++
  const left=start+seconds*1000-Date.now()
  if(left<=0)break
  await wait(Math.min(left,Math.max(1500,before+period*1000-Date.now())))
 }
 const summary={samples:n,failures,seconds:(Date.now()-start)/1000}
 record(summary);console.log('soak complete',summary)
 if(failures)process.exitCode=1
}).catch(e=>{console.error(e);process.exitCode=1})
