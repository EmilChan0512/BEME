'use strict'
const {launch,makeOutput}=require('./browser.cjs')
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const out=makeOutput('fields-play')
const url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥.html')).href
console.log(out)
launch(async ({p,tap,hit,size,shot})=>{
 const data={
  delta:['left right foot west east bendL bendR left+ right+',[1],5],
  coil:['foot right a2 center# blockR# b2 b4 inner left right+ foot+',[1],6],
  spire:['foot right near* mid center# east# sky1 deck1 end bend right+ mid+ near+ foot+',[0,1],7]
 }
 const choose=async id=>{await tap('maps');await tap('map',id)}
 const gate=async i=>p.touchscreen.tap(...await p.evaluate(i=>gatePosition(stage.gates[i]),i))
 await p.goto(url+'#spire')
 assert.equal(await p.evaluate(()=>stage.map),'spire')
 await gate(0);await p.keyboard.press('2')
 assert.deepEqual(await p.evaluate(()=>stage.preset),[0,1])
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>stage.preset),[0,1])
 await gate(0);await gate(1)
 await tap('go');await tap('go');await gate(2)
 assert.deepEqual(await p.evaluate(()=>stage.gates.map(g=>g.open)),[false,false,true])
 await p.keyboard.press('1')
 assert.equal(await p.evaluate(()=>stage.remaining),0)
 await tap('retry');await p.locator('#dialog [data-act=retry]').tap()
 await p.mouse.move(720,450)
 await p.mouse.wheel(0,-500);await p.waitForFunction(()=>view.zoom>1.35)
 const box=await p.evaluate(()=>overviewBox())
 await p.touchscreen.tap(box.x+box.w*.68,box.y+box.h*.41)
 assert(await p.evaluate(()=>view.x<0&&view.y>0))
 await tap('fit');assert(await p.evaluate(()=>view.zoom===1&&!view.x&&!view.y))
 for(const id of Object.keys(data)){
  await choose(id)
  for(const [w,h] of [[320,568],[390,844],[568,320],[1366,768]]){
   await size(w,h)
   const missed=await p.evaluate(()=>stage.slots.filter(q=>{
    const [x,y]=screenPt(q)
    return stageHit(x,y)!==q.id||x<0||x>W||y<0||y>H||document.elementFromPoint(x,y)!==canvas
   }).map(q=>q.id))
   assert.deepEqual(missed,[],id+' slots '+w)
   for(const i of data[id][1])await gate(i)
   assert.deepEqual(await p.evaluate(()=>stage.preset),data[id][1],id+' gates '+w)
   await shot(out,id+'-'+w)
   for(const i of data[id][1])await gate(i)
  }
 }
 await tap('mute')
 for(let i=0;i<3;i++)await tap('rate')
 for(const [id,[order,gates,waves]] of Object.entries(data)){
  await choose(id)
  for(const i of gates)await gate(i)
  const orders=order.split(' ')
  for(let wave=0;wave<waves;wave++){
   while(orders.length){
    const item=orders[0],slot=item.replace(/[+#*]/,'')
    const k=item.endsWith('+')?'up':item.endsWith('#')?'wall':item.endsWith('*')?'bell':'rail'
    const pos=await p.evaluate(([id,k])=>{
     const q=Bridge.pad(stage,id),t=Bridge.on(stage,id)
     const cost=k==='up'?types[t.k].cost[t.l]:types[k].cost[0]
     return cost<=stage.money?[q.x,q.y,q.z]:null
    },[slot,k])
    if(!pos)break
    await hit(...pos)
    assert.equal(await p.evaluate(()=>arenaUI.pick),slot)
    if(k==='up')await tap('up',slot)
    else await tap('build',k)
    orders.shift()
   }
   if(wave===waves-1){
    const state=()=>p.evaluate(()=>[stage.money,stage.hp,stage.wave,stage.mines,stage.towers.map(t=>t.id+t.l),stage.preset])
    const before=await state()
    await p.reload()
    assert.deepEqual(await state(),before)
    await tap('mute')
    for(let i=0;i<3;i++)await tap('rate')
   }
   await tap('go')
   await p.waitForFunction(()=>stage.phase!=='fight',null,{timeout:32000})
   const [phase,hp,crushed]=await p.evaluate(()=>[stage.phase,stage.hp,stage.stats.crushed])
   console.log(id,wave+1,phase,hp,crushed)
   assert.equal(phase,wave===waves-1?'won':'clear')
   if(phase==='clear')await tap('next')
  }
  await shot(out,id+'-won')
  await p.locator('#dialog [data-act=retry]').tap()
 }
 assert.equal(await p.evaluate(()=>gl?.getError()||0),0)
 console.log('大地图 18 波实战、点击收桥、预约、视角导航和存档恢复通过')
}).catch(e=>{console.error(e);process.exitCode=1})
