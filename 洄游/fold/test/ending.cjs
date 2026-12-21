'use strict'
const assert=require('node:assert/strict')
const {launch,url,makeOutput}=require('./browser.cjs')
const {play}=require('./strategy.cjs')
const g=require('./load.cjs')
const out=makeOutput('ending')
console.log(out)
launch(async({p,tap,size,shot})=>{
  await p.goto(url)
  for(const [seed,origin,danger] of [[4,'arc',false],[10,'forge',false],[12,'arc',true]]){
    const {s}=play({seed,origin,danger})
    assert.equal(s.phase,'won')
    await p.evaluate(raw=>{
      slot.reported=false
      enterField(deserialize(raw))
      phaseChange()
    },g.serialize(s))
    assert((await p.locator('#sheet').textContent()).includes(g.foe[s.trial.boss].name))
    if(seed===4){
      await tap('wear','1')
      assert.equal(await p.evaluate(()=>settings().decor),1)
    }
    if(danger){
      await tap('wear','2')
      assert.equal(await p.evaluate(()=>settings().decor),2)
    }
    for(const [w,h] of (seed===4?[[1440,900],[320,568],[390,844],[768,1024],[720,500],[844,390]]:[[1280,720]])){
      await size(w,h)
      await shot(out,'victory'+seed+'-'+w)
      const metrics=await p.evaluate(()=>{
        const box=$('sheet').getBoundingClientRect()
        const [x,y]=project(0,0,1.85)
        return [box.left,box.top,box.right,box.bottom,x,y,innerWidth,innerHeight]
      })
      const [l,t,r,b,x,y]=metrics
      assert(l>=0&&r<=w&&t>=0&&b<=h,JSON.stringify(metrics))
      assert(x>r||y<t,JSON.stringify(metrics))
    }
    await tap('finish')
    await size(1280,720)
  }
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>[slot.book.wins,slot.book.judges.length,settings().decor]),[3,3,2])
  await tap('archive')
  await tap('tab','marks')
  await shot(out,'marks')
  console.log('三种审判、胜利奖励、佩戴、六种结算尺寸与徽记落盘通过')
}).catch(e=>{console.error(e);process.exitCode=1})
