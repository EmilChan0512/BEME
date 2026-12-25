'use strict'
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path')
const {launch,makeOutput}=require('./browser.cjs')
const {E,B}=require('./voyage.cjs')
const {orders,parse}=require('./voyage-sweep.cjs')
const out=makeOutput('junction'),url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href
console.log(out)
const s=E.start(0,'arc'),queue=orders.mine.split(' ')
s.policy=2
do{
 while(queue.length){
  const [p,k]=parse(queue[0])
  if(!(k==='up'?B.change(s,p,k):B.build(s,p,k)))break
  queue.shift()
 }
 B.start(s)
 while(s.phase==='fight')B.tick(s)
}while(B.next(s))
assert(E.finish(s)&&E.pick(s,E.offers(s)[0])&&E.trade(s,'supply'))
launch(async({p,size,shot,tap})=>{
 await p.goto(url+'#mine')
 await p.evaluate(data=>localStorage.setItem('fold.bridge.voyage.v1',JSON.stringify(data)),E.pack(s))
 await tap('voyage')
 await size(1366,768)
 assert.equal(await p.locator('[data-act=travel]').count(),4)
 await shot(out,'fork')
 assert(await p.evaluate(()=>[...document.querySelectorAll('[data-act=travel]')].every(e=>e.getBoundingClientRect().bottom<=document.querySelector('#dialog').getBoundingClientRect().bottom)),'四条分支应同时可见')
 await size(320,568)
 await tap('travel',E.routes(s).at(-1))
 assert.equal(await p.evaluate(()=>stage.map),E.routes(s).at(-1))
 await tap('maps');await tap('trials')
 await size(1366,768);await shot(out,'atlas')
 await tap('map','rift')
 assert.equal(await p.evaluate(()=>stage.map),'rift')
 await tap('voyage')
 assert.equal(await p.evaluate(()=>stage.map),E.routes(s).at(-1))
 console.log('桌面四路对照、手机选路、切图与恢复远征通过')
}).catch(e=>{console.error(e);process.exitCode=1})
