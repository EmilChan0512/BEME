'use strict'
const {launch,makeOutput}=require('./browser.cjs')
const {B,E,F}=require('./voyage.cjs')
const {win,clear}=require('./secret.cjs')
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict')
const out=makeOutput('fortune'),url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href
console.log(out)
launch(async({p,tap,size,shot,hit})=>{
 await p.goto(url+'#run')
 const restore=async s=>{
  await p.evaluate(data=>localStorage.setItem('fold.bridge.voyage.v1',JSON.stringify(data)),E.pack(s))
  await p.reload()
 }
 const spawn=async (kind,offer,wait=.4)=>{
  let s
  for(let seed=0;seed<1000;seed++){
   s=E.start(seed,'arc')
   const plan=F.plan(s)
   if(plan.kind===kind&&(offer===undefined||plan.offer===offer))break
  }
  console.log(s.run.seed,kind,offer)
  B.build(s,'south','rail');B.build(s,'back','wall');s.policy=2
  await restore(s)
  await tap('go')
  await p.evaluate(wait=>{
   arenaUI.paused=true
   while(stage.phase==='fight'&&stage.t<stage.luck.at+wait)Bridge.tick(stage)
   syncStage()
  },wait)
  assert.equal(await p.evaluate(()=>stage.luck.kind),kind)
 }
 await size(1366,768)
 await spawn('gold',undefined,1)
 await shot(out,'gold')
 const [x,y,z]=await p.evaluate(()=>{const e=stage.enemies.find(e=>e.odd==='gold');return [e.x,e.y,e.z+.8]})
 await hit(x,y,z)
 assert(await p.evaluate(()=>stage.luck.focus>0))
 await spawn('meteor',undefined,2.3)
 await shot(out,'meteor')
 for(const q of await p.evaluate(()=>stage.luck.stones))await hit(q.x,q.y,q.z+.8)
 assert.equal(await p.evaluate(()=>stage.luck.stones.length),0)
 await spawn('escort',undefined,4)
 await shot(out,'escort')
 await spawn('pact',0)
 for(const [w,h] of [[320,568],[568,320],[390,844],[1366,768]]){
  await size(w,h)
  await shot(out,'pact-'+w)
  assert(await p.evaluate(()=>[...document.querySelectorAll('#omen button')].every(b=>{
   const r=b.getBoundingClientRect()
   return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))&&r.right<=innerWidth&&r.bottom<=innerHeight
  })))
 }
 await tap('acceptDeal')
 assert.equal(await p.evaluate(()=>stage.enemies.filter(e=>e.odd==='pact').length),2)
 await spawn('pact',1)
 const hp=await p.evaluate(()=>stage.hp)
 await tap('acceptDeal')
 assert.deepEqual(await p.evaluate(()=>[stage.hp,stage.relics.length]),[hp-3,1])
 await shot(out,'reward')
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>[stage.hp,stage.relics.length]),[12,0])
 await spawn('pact',2)
 await tap('declineDeal')
 assert.equal(await p.evaluate(()=>stage.luck.pending),false)
 let route=E.start(0,'arc')
 for(const [map,mod] of [['delta','shower'],['spire','flare']]){
  route=clear(route)
  assert(E.pick(route,mod)&&E.trade(route,'supply'))
  route=E.travel(route,map)
 }
 for(const slot of ['foot','right','mid','sky1'])assert(B.build(route,slot,'rail'))
 assert(B.build(route,'center','wall'))
 B.reserve(route,0);B.reserve(route,1)
 B.start(route)
 while(route.phase==='fight')B.tick(route)
 await restore(route)
 await tap('train','railWidth')
 const notice=p.locator('#omen')
 assert(await notice.isVisible())
 assert.match(await notice.innerText(),/隐藏进化 · 扇面齐射/)
 await shot(out,'evolved')
 const victory=win()
 await restore(victory)
 await shot(out,'entrance')
 await tap('journal');await shot(out,'journal')
 await p.locator('#dialog [data-act=close]').first().tap()
 await tap('travel','vault')
 await shot(out,'vault')
 const foot=await p.evaluate(()=>Bridge.pad(stage,'foot'))
 await hit(foot.x,foot.y,foot.z)
 await tap('build','rail')
 assert.equal(await p.evaluate(()=>stage.star.id),'foot')
 await shot(out,'chosen')
 await p.reload()
 assert.equal(await p.evaluate(()=>stage.star.id),'foot')
 await tap('maps');await tap('trials')
 assert.equal(await p.locator('.atlasGrid .entry').count(),8)
 console.log('战场点选、契约控件、回溯、隐藏入口、天选继承与单图隔离通过')
}).catch(e=>{console.error(e);process.exitCode=1})
