'use strict'
const assert=require('node:assert/strict')
const {launch,url,makeOutput}=require('./browser.cjs')
const {play,adapt}=require('./strategy.cjs')
const g=require('./load.cjs')
const out=makeOutput('rescue')
console.log(out)
launch(async({p,tap,shot,size,pos})=>{
  await p.goto(url)
  for(const [i,w,h] of [[1,390,844],[4,1280,720],[6,1280,720]]){
    const {s}=play({mode:'rush',origin:'arc',seed:4,until:i})
    assert.equal(s.index,i)
    adapt(s)
    await size(w,h)
    const target=await p.evaluate(raw=>{
      const current=deserialize(raw)
      enterField(current)
      start()
      const at=current.packs.find(p=>p.k==='husk').at
      for(let j=0;j<60*(at+.4);j++)tick(current)
      start()
      const a=current.husks[0]
      const [x,y,top]=huskLabel(a)
      return [x,y,top]
    },g.serialize(s))
    assert(target[0]>0&&target[0]<w)
    await shot(out,'day'+(i+1))
    await p.touchscreen.tap(target[0],target[w<500?2:1])
    assert(await p.evaluate(()=>game.hero.manual&&game.hero.tx===game.husks[0].x&&game.hero.ty===game.husks[0].y))
    await tap('start')
    await p.waitForFunction(()=>game.record.tamed>0)
    await shot(out,'pet'+(i+1))
    assert(await p.evaluate(()=>game.units.some(u=>u.guest)))
  }
  console.log('第二、五、七日战场点茧、点标记、暂停中指定位置与收养成功')
}).catch(e=>{console.error(e);process.exitCode=1})
