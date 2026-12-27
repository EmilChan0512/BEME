// End-to-end three-wave run on a fresh offline profile. No edits to game state.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const p=await b.newPage({offline:true,viewport:{width:1536,height:864}})
 p.setDefaultTimeout(7500)
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 const shot=name=>p.screenshot({path:path.join(__dirname,name+'.png')})
 try{
  await p.goto(pathToFileURL(path.resolve(__dirname,'../../../../DEMO-N08.html')).href+'#first')
  await p.locator('#speed').click()
  for(let i=1;i<=3;i++){
   await p.locator('#launch').click()
   await p.mouse.move(110,555)
   await p.waitForFunction(()=>stage.phase==='fight')
   if(i===2){
    await p.mouse.move(640,398);await p.mouse.wheel(0,-110)
    await p.mouse.move(50,542)
    await p.waitForFunction(()=>stage.t>=5.2)
    await shot('flank')
   }
   const result=await p.evaluate(async wave=>{
    let count=0,last=-1,casts=0,ms=performance.now()
    const launch=document.getElementById('launch')
    while(stage.phase==='fight'&&count<3000){
     if(Crossing.ready(stage)&&(wave<3||stage.t>5)){
      if(stage.t-last>.4){last=stage.t;launch.click();casts++}
     }
     await new Promise(requestAnimationFrame);count++
    }
    return {wave,phase:stage.phase,t:stage.t,hp:stage.hp,kills:stage.stats.killed,casts:stage.stats.heroCasts,fps:Math.round(1000*count/(performance.now()-ms))}
   },i)
   console.log(result)
   await p.waitForTimeout(1620)
   await shot('wave'+i)
   assert.equal(result.phase,'won')
   if(i===3)break
   const cards=await p.locator('.card').evaluateAll(all=>all.map(v=>v.dataset.id))
   const choice=['tome','bolts','sand','core','shield','shell'].find(c=>cards.includes(c))
   console.log('selected',choice)
   await p.locator('[data-id='+choice+']').click()
   await p.waitForTimeout(1320)
  }
  await p.waitForFunction(()=>document.querySelector('#dialogTitle').textContent==='守桥成功')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
