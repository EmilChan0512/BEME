'use strict'
// Exercise every scene with real map and hero bootstraps, and then render
// several actual simulation frames. None of these flags ship in the games.
const {launch}=require('../../../test/browser.cjs')
const {url,folder}=require('./look.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
async function gallery(){
 console.log(folder)
 await launch(async({p,errors,tap,shot,size})=>{
   await p.addInitScript(()=>{window.requestAnimationFrame=f=>1})
   const scene=async(hash)=>{
     await p.goto(url(true)+'?case='+encodeURIComponent(hash)+'#'+hash)
     assert.equal(errors.length,0)
     return p.evaluate(()=>{
       if(location.hash==='#vault'){stage=Bridge.create('vault');fitStage()}
       bridgeScene(stage,0,arenaUI)
       return [stage.map,stage.hero.role,gl?.getError()]
     })
   }
   const save=name=>p.screenshot({path:path.join(folder,name+'.png')})
   const roles=['mage','guard','ranger','oath','shade','frost','smith']
   for(const k of roles){
     const info=await scene('heroes/'+k)
     assert.equal(info[1],k)
     assert.equal(info[2],0)
     await p.evaluate(()=>{
       document.querySelector('[data-studio=pose]').click()
       Studio.frame(stage,.5)
       bridgeScene(stage,.5,arenaUI)
     })
     await save(k+'-idle')
     await p.evaluate(()=>{
       document.querySelector('[data-studio=pose]').click()
       LabUI.action('labRun')
       arenaUI.paused=true
     })
     const q=await p.evaluate(()=>{
       const kinds=new Set()
       const s=stage
       let frame=0,picked=false
       for(let step=0;step<4200&&s.phase==='fight';step++){
         Bridge.tick(s)
         const z=s.hero.wind
         const newCast=z&&!kinds.has(z.k)
         if(step%47===0||newCast||s.t<.25&&step%5===0){
           if(newCast)kinds.add(z.k)
           bridgeScene(s,s.t,arenaUI)
           frame++
           if(!picked&&kinds.size>1){picked=true;break}
         }
       }
       LabUI.meter()
       return [s.phase,s.t,frame,[...kinds],gl.getError()]
     })
     await save(k+'-move')
     console.log(k,...q)
     assert.equal(q[4],0)
     const g=await p.evaluate(()=>{
       const s=stage
       while(s.phase==='fight'&&s.t<100){
         Bridge.tick(s)
         if(Math.round(60*s.t)%43===0)bridgeScene(s,s.t,arenaUI)
       }
       bridgeScene(s,s.t,arenaUI)
       return gl.getError()
     })
     assert.equal(g,0)
   }
   for(const id of ['mine','valley','cargo','delta','coil','spire','tide','rift','vault','lab']){
     const info=await scene(id)
     if(id!=='lab')assert.equal(info[0],id)
     await save('level-'+id)
     const stats=await p.evaluate(()=>{
       const s=stage
       if(s.lab)LabUI.action('labRun')
       else Bridge.start(s)
       const f=stage
       let n=0
       for(let i=0;i<1300&&f.phase==='fight';i++){
         Bridge.tick(f)
         if(i%43===0)bridgeScene(f,f.t,arenaUI)
         n=Math.max(f.enemies.length,n)
       }
       bridgeScene(f,f.t,arenaUI)
       return [f.map,n,f.phase,gl?.getError()]
     })
     console.log(id,...stats)
     assert.equal(stats[3],0)
     assert(stats[1]>0)
     assert.equal(errors.length,0)
   }
   await scene('heroes/mage')
   await p.evaluate(()=>document.querySelector('[data-studio=realm]').click())
   for(const id of ['orrery','nave','titan','library','sea','babel','moon']){
     const group=await p.evaluate(id=>{
       document.querySelector('[data-land="'+id+'"]').click()
       bridgeScene(stage,.85,arenaUI)
       return [Realms.id(),document.body.dataset.realm,gl.getError()]
     },id)
     assert.deepEqual(group,[id,id,0])
     await save('realm-'+id)
   }
 })
}
gallery().catch(e=>{console.error(e);process.exitCode=1})
