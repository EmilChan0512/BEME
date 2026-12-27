'use strict'
const {launch,makeOutput}=require('./browser.cjs')
const {orders,gates,parse,choose}=require('./voyage-sweep.cjs')
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict')
const out=makeOutput('voyage'),url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../../折阵·断桥.html'))).href
console.log(out)
launch(async({p,hit,tap,size,shot})=>{
 await p.goto(url+'#mine')
 const state=()=>p.evaluate(()=>[stage.map,stage.wave,stage.hp,stage.money,stage.phase,stage.run?.step,stage.run?.perks,stage.run?.rewinds])
 const click=async(id,k)=>{
  const xyz=await p.evaluate(key=>{const q=Bridge.pad(stage,key);return [q.x,q.y,q.z]},id)
  await hit(...xyz)
  await tap(k==='up'?'up':'build',k==='up'?id:k)
 }
 await click('south','rail')
 const single=await state()
 assert.equal(await p.locator('button[data-act=voyage]:visible').count(),1,'布防时应可直接进入多图远征')
 await tap('voyage')
 const fit=async label=>{
  const overflow=await p.evaluate(()=>[...document.querySelectorAll('dialog[open],dialog[open] button, #hud button, #bottomBar button, #expedition')].filter(e=>e.offsetWidth).filter(e=>{
   const b=e.getBoundingClientRect()
   return e.scrollWidth>e.clientWidth+2||b.left<0||b.right>innerWidth+1
  }).map(e=>e.innerText))
  assert.deepEqual(overflow,[],label)
  await shot(out,label)
 }
 for(const [w,h] of [[320,568],[390,844],[568,320],[1366,768]]){
  await size(w,h);await fit('setup-'+w)
 }
 const full=!!process.env.VOYAGE_LONG
 const testArrows=!!process.env.VOYAGE_MODS&&!full
 const hidden=!!process.env.VOYAGE_SECRET&&!full
 await p.locator('#voyageSeed').fill(full?'10':'0')
 if(full)await p.locator('[name=crew][value=forge]').check()
 await tap('depart')
 assert.deepEqual(await state(),[full?'valley':'mine',0,12,10,'plan','battle',[],3])
 await tap('maps')
 await tap('trials')
 await tap('map','mine')
 assert.deepEqual(await state(),single)
 await tap('voyage')
 assert.equal((await state())[3],10)
 await tap('go');await tap('retry')
 await p.locator('#dialog [data-act=retry]').tap()
 await p.reload()
 assert.equal((await state())[7],2)
 const speed=async()=>{await tap('mute');for(let i=0;i<3;i++)await tap('rate')}
 await speed()
 if(process.env.VOYAGE_QUICK)return
 for(let index=0;index<(full?5:hidden?4:3);index++){
  const map=(await state())[0]
  const order=(orders[map]||require('./secret.cjs').defense).split(' ')
  if(gates[map]||map==='vault')for(const n of gates[map]||[0,1])await p.keyboard.press(String(n+1))
  else{await tap('trigger');await tap('policy','2')}
  const count=await p.evaluate(()=>Bridge.waveCount(stage))
  for(let w=0;w<count;w++){
   // Cover the upper lanes with the remaining parts before the final escort.
   if(testArrows&&map==='spire'&&w===count-1)order.push('left','deck3','sky2','sky3','pass')
   while(order.length){
    const [slot,k]=parse(order[0])
    if(!await p.evaluate(([id,k])=>{
     const t=Bridge.on(stage,id)
     return (k==='up'?types[t.k].cost[t.l]:types[k].cost[0])<=stage.money
    },[slot,k]))break
    await click(slot,k);order.shift()
   }
   if(!w)await fit(map)
   await tap('go')
   if(map==='tide'||map==='rift'&&w<5){
    await p.waitForFunction(()=>stage.phase!=='fight'||(stage.map==='tide'?Bridge.tideCount(stage)>=6:stage.t>6),null,{timeout:30000})
    if(await p.evaluate(()=>stage.phase==='fight'))await p.keyboard.press('t')
   }
   await p.waitForFunction(()=>stage.phase!=='fight',null,{timeout:45000})
   const result=await state()
   console.log(map,w+1,result.slice(2,6))
   assert.equal(result[4],w===count-1?'won':'clear')
   if(!w){
    await p.reload();assert.deepEqual(await state(),result)
   }
   if(w<count-1){
    assert.equal(await p.locator('[data-act=train]').count(),3)
    const ranks=await p.evaluate(()=>Growth.count(stage))
    if(!index&&!w)await fit('training')
    await tap('train')
    assert.equal(await p.evaluate(()=>Growth.count(stage)),ranks+1)
    if(testArrows&&await p.locator('#omen:visible').filter({hasText:'扇面齐射'}).count()){
     await shot(out,'evolved')
    }
   }
   if(!w)await speed()
  }
  if(map==='vault')break
  if(map==='spire'){
   if(testArrows)assert(await p.evaluate(()=>Fortune.evolved(stage,'rail')))
   if(!hidden)break
   await fit('portal');await p.reload()
   await tap('travel','vault')
   await p.reload();assert.equal((await state())[0],'vault')
   await speed();continue
  }
  const resume=async label=>{
   await size(390,844);await fit(label+'-mobile-'+index)
   await size(1366,768);await fit(label+'-'+index)
   const before=await state()
   await p.reload()
   assert.deepEqual(await state(),before)
  }
  await resume('gift')
  if(testArrows){
   const found=await p.evaluate(()=>stage.relics.includes('rain'))
   if(index===1&&!found)await tap('flipMods')
   await tap('pickMod',index===0?'shower':found?'flare':'rain')
  }else await tap('pickMod')
  await resume('camp')
  const [,,hp,cash]=await state()
  await tap('deal',hp<=9&&cash>=3?'repair':'supply')
  await resume('route')
  const next=choose(await p.evaluate(()=>({map:stage.map,run:stage.run})),full?5:3,full?2:0)
  const carried=await state()
  const [hpBonus,partBonus]=await p.evaluate(()=>[Growth.value(stage,'campHeal'),Growth.value(stage,'campParts')])
  await tap('travel',next)
  const after=await state()
  assert.equal(after[2],Math.min(12,carried[2]+hpBonus))
  assert.equal(after[3],carried[3]+partBonus+({delta:15,spire:18,rift:16,tide:14,mine:7})[next])
  assert.equal(after[6].length,index+1)
  await speed()
 }
 assert.equal((await state())[5],'won')
 console.log('本轮强化',await p.evaluate(()=>stage.run.skills))
 assert.equal(await p.evaluate(()=>Growth.count(stage)),full?19:hidden?14:12)
 if(testArrows){
  assert(await p.evaluate(()=>['shower','rain'].every(k=>Fortune.has(stage,k))))
  const procs=await p.evaluate(()=>[...stage.log,stage.stats].map(w=>w.procs))
  assert(procs.some(w=>w?.shower)&&procs.some(w=>w?.rain))
  console.log('末战分叉箭与万箭',procs)
 }
 await fit('won');await p.reload()
 assert.equal((await state())[5],'won')
 await tap('newRun')
 assert.equal(await p.locator('#inheritMod option').count(),full?3:hidden?4:2)
 await p.locator('#inheritMod').selectOption({index:1})
 await tap('depart')
 const fresh=await state()
 assert.equal(fresh[3],7)
 assert.equal(fresh[6].length,1)
 assert.equal(await p.evaluate(()=>Growth.count(stage)),0)
 console.log('离线远征完整输入、跨图与刷新、独立试守、通关传承通过')
}).catch(e=>{console.error(e);process.exitCode=1})
