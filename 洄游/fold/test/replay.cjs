'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
function sample(s){
  return JSON.stringify([s.phase,s.index,s.hp,s.money,s.record,s.report,s.hero,s.t,
    s.towers.map(t=>[t.hp,t.stats,t.charge,t.spent]),s.enemies.map(e=>[e.id,e.k,e.hp,e.x,e.y]),
    s.shots.map(e=>[e.x,e.y,e.phase,e.kind]),s.units.map(e=>[e.x,e.y,e.cd,e.guest])])
}
for(const origin of ['arc','forge']){
  const s=g.newRun({seed:232,mode:'rush',origin})
  assert(g.build(s,3.52,5.39,'well'))
  assert(g.begin(s))
  const tape=g.openTape(s)
  const checks=new Map()
  while(s.phase==='fight'){
    const f=tape.frames
    if(f===18)g.guide(s,-.7,3)
    if(f===80)assert(g.commandRelease(s,tape,1,{x:2.8,y:9.98}))
    if(f===121)assert(!g.commandRelease(s,tape,1))
    if(f>=128&&f<319)g.guide(s,Math.sin(f/73)*3,2+Math.cos(f/71))
    if(f===492)g.guide(s,null,null)
    if(f===612)g.commandRelease(s,tape,s.towers.length-1)
    g.captureStep(s,tape)
    if(f%60===0||s.phase!=='fight')checks.set(tape.frames,sample(s))
    assert(f<2100)
  }
  assert.equal(s.report.rows.length,s.towers.length)
  assert(s.report.rows.some(t=>t.damage>0))
  assert(s.report.rows.every(t=>Number.isInteger(t.damage)))
  assert(g.deserialize(g.serialize(s)))
  const original=sample(s)
  const v=g.openReplay(tape)
  const frames=[...checks.keys()]
  for(const f of frames){
    g.seekReplay(v,f)
    assert.equal(sample(v.s),checks.get(f),'回放应复现第 '+f+' 帧')
  }
  for(const f of [frames[3],frames.at(-4),frames[4],frames[0],frames.at(-1)]){
    g.seekReplay(v,f)
    assert.equal(sample(v.s),checks.get(f),'倒回时应复现第 '+f+' 帧')
  }
  g.seekReplay(v,-14)
  assert.equal(v.frame,0)
  g.seekReplay(v,tape.frames*2)
  assert.equal(v.frame,tape.frames)
  assert.equal(sample(s),original)
}
{
  const s=g.newRun({seed:292,mode:'rush'})
  while(s.towers.length>1)g.sell(s,0)
  g.sell(s,0)
  g.build(s,-.6,4,'well')
  g.begin(s)
  const tape=g.openTape(s)
  while(s.phase==='fight')g.captureStep(s,tape)
  assert.equal(s.phase,'lost')
  assert.equal(s.report.impacts.length,s.report.leaks)
  const playback=g.openReplay(tape)
  g.seekReplay(playback,tape.frames)
  assert.equal(playback.s.hp,0)
  assert.deepEqual(playback.s.report,s.report)
  const row=JSON.parse(g.serialize(s))
  row.report.rows[0].k='<invalid>'
  assert(!g.deserialize(JSON.stringify(row)))
}
console.log('鼠标、连续移动、墙杆发射、倒放跳转、末帧复现、胜负战报与存档校验通过')
