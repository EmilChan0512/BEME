'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href+'#physics/anchor'
const out=makeOutput('branches')
console.log(out)
launch(async({p,tap,shot,size})=>{
 await p.goto(url)
 await p.waitForFunction(()=>stage.pile)
 assert.equal(await p.evaluate(()=>stage.lab.scene),'anchor')
 const ids=await p.evaluate(()=>Object.keys(Branches.book))
 for(const [i,id] of ids.entries()){
  if(i)await tap('labNext')
  assert.deepEqual(await p.evaluate(()=>[stage.lab.scene,stage.lab.branches[stage.lab.tower]]),[id,id])
  assert.equal(await p.locator('[data-act=labBranch][aria-pressed=true]').getAttribute('data-arg'),id)
  await tap('labCue')
  await p.waitForFunction(()=>arenaUI.paused||stage.phase!=='fight')
  assert(await p.evaluate(id=>stage.stats[id]>0&&arenaUI.paused&&stage.phase==='fight',id),id)
  if(id==='tether')assert(await p.evaluate(()=>{
   const a=stage.trial.snap
   return a&&a.x-a.u.x>1&&a.v.x-a.bx>.5
  }))
  if(id==='rotor')assert(await p.evaluate(()=>stage.shots.some(q=>q.mode==='rotor'&&q.stationed&&q.spark)))
  if(id==='bounce')assert(await p.evaluate(()=>stage.shots.some(q=>q.mode==='bounce'&&q.hit.size>=3&&q.trail.length>=24)))
  const before=await p.evaluate(()=>stage.t)
  for(const name of await p.evaluate(id=>Branches.fields(id),id)){
   const field=p.locator('[data-param='+name+'][type=range]')
   const initial=await p.evaluate(key=>stage.lab.tuning[key],name)
   await field.press('ArrowRight')
   assert.equal(before,await p.evaluate(()=>stage.t))
   assert(await p.evaluate(key=>stage.lab.tuning[key],name)>initial)
   await field.press('ArrowLeft')
   assert.equal(await p.evaluate(key=>stage.lab.tuning[key],name),initial)
  }
  await shot(out,id)
  assert.equal(await p.evaluate(()=>gl?.getError()||0),0)
 }
 await tap('labPrev')
 await tap('labInstant')
 await p.waitForFunction(()=>stage.phase==='won')
 await tap('labPin')
 await tap('labBranch','')
 await tap('labInstant')
 await p.waitForFunction(()=>stage.phase==='won')
 assert(await p.evaluate(()=>!stage.stats.magnet&&stage.stats.parts>0))
 await tap('labRecall')
 assert.equal(await p.evaluate(()=>stage.lab.branches.well),'magnet')
 await tap('labPin')
 await p.locator('[data-choice=scene]').selectOption('sticky')
 await tap('labTower','wall')
 await tap('labBranch','echo')
 await tap('labTower','bell')
 await tap('labBranch','gather')
 const exp=await Promise.all([p.waitForEvent('download'),tap('labExport')]).then(([d])=>d.path())
 await tap('labAll');await tap('labAll','confirm')
 await p.locator('#labFile').setInputFiles(exp)
 await p.waitForFunction(()=>stage.lab.branches.bell==='gather')
 assert(await p.evaluate(()=>stage.lab.branches.wall==='echo'&&!stage.lab.muted.bell&&Lab.valid(stage.lab)))
 await p.reload();await p.waitForFunction(()=>stage.pile)
 await p.locator('[data-choice=scene]').selectOption('sticky')
 assert(await p.evaluate(()=>stage.lab.branches.bell==='gather'))
 for(const [w,h] of [[320,568],[390,844],[568,320],[800,600],[1280,720]]){
  await size(w,h)
  await p.locator('[data-choice=scene]').selectOption('forge')
  await tap('labTower','well')
  await tap('labBranch','magnet')
  await tap('labBranch','forge')
  assert(await p.evaluate(()=>document.querySelector('.labScroll').scrollWidth<=document.querySelector('.labScroll').clientWidth+2),'overflow '+w)
  await shot(out,'desk-'+w)
  await tap('labCue')
  await p.waitForFunction(()=>arenaUI.paused)
  await shot(out,'play-'+w)
  if(await p.locator('#lab.folded').count())await tap('labToggle')
 }
 for(const [old,now] of [['sever','rotor'],['wire','bounce']]){
  await p.evaluate(([old,now])=>{
   const c=Lab.pileDefaults(now)
   c.scene=c.branches.saw=old
   c.towers.saw[0].damage=37
   c.tuning.sever=.5;c.tuning.wire=2.6
   for(const k of ['rotor','bounce','pitStop','pitGrace','cutInterval','jumpRange','jumpPower'])delete c.tuning[k]
   localStorage.removeItem('fold.bridge.lab.v1.scene.'+now)
   localStorage.setItem('fold.bridge.lab.v1.scene.'+old,JSON.stringify(c))
   history.replaceState(null,'','#physics/'+old)
  },[old,now])
  await p.reload()
  await p.waitForFunction(id=>stage.pile&&stage.lab.scene===id,now)
  assert(await p.evaluate(id=>stage.lab.branches.saw===id&&stage.lab.towers.saw[0].damage===37&&Lab.valid(stage.lab),now))
 }
 console.log('14 个分支暂停点、逐项切换、改参、对照、读档、旧链接、触控与画面检查通过')
}).catch(e=>{console.error(e);process.exitCode=1})
