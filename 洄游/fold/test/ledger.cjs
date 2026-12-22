'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
function finish(s){
  let i=0
  while(s.phase==='fight'&&i++<2400)g.tick(s)
  assert.notEqual(s.phase,'fight')
  const raw=g.serialize(s)
  assert.deepEqual(g.deserialize(raw).report,s.report)
  return s.report
}
{
  // Repair while planning. The damage dealt after launch should still be counted.
  const s=g.newRun({mode:'rush',seed:50})
  s.hp=7
  g.prepare(s)
  assert(g.risk(s))
  assert(g.repair(s))
  assert.equal(s.hp,10)
  g.begin(s)
  s.enemies=[];s.queue=[]
  g.addEnemy(s,'dart',0,.4)
  const m=finish(s)
  assert.equal(m.lostHp,2)
  assert.equal(m.healed,0)
  assert.equal(m.risk,true)
  assert.equal(m.bounty,0)
  assert.equal(s.record.extra,1)
  assert.equal(m.parts,21)
}
{
  const s=g.newRun({mode:'rush',seed:4,inherited:'shell'})
  g.risk(s)
  g.begin(s)
  s.enemies=[];s.queue=[]
  g.addEnemy(s,'dart',0,.4)
  g.addEnemy(s,'wing',0,.4)
  const m=finish(s)
  assert.equal(m.absorbed,4)
  assert.equal(m.risk,true)
  assert.equal(m.lostHp,0)
  assert.equal(m.bounty,3)
  assert.equal(m.parts,24)
  assert.equal(m.leaks,0)
  assert.equal(s.record.extra,1)
}
{
  const s=g.newRun({mode:'rush',seed:555})
  s.money=25
  g.build(s,.1,3.35,'well')
  g.upgrade(s,3)
  g.upgrade(s,3,2)
  g.begin(s)
  s.enemies=[];s.queue=[]
  g.addEnemy(s,'drum',0,.4);g.tick(s)
  for(let i=0;i<12;i++)g.hit(s,g.addEnemy(s,'bud',0,3.6),350,s.towers[2],'dart')
  assert.equal(s.hp,16)
  assert(g.release(s,3))
  const m=finish(s)
  assert.equal(m.healed,1)
  assert.equal(m.lostHp,3)
  assert.equal(m.rows[3].bursts,1)
  assert.equal(m.well,0)
  const bad=JSON.parse(g.serialize(s))
  bad.report.healed=-3
  assert(!g.deserialize(JSON.stringify(bad)))
}
{
  const s=g.newRun({mode:'rush',seed:111})
  g.begin(s)
  s.enemies=[];s.queue=[];s.t=1
  assert(g.release(s,1))
  for(let i=-2;i<=2;i++)g.addEnemy(s,'bud',i*.4,6.73)
  g.tick(s)
  const m=finish(s)
  assert.equal(m.rows[1].volleys,1)
  assert(m.rows[1].rodKills>=4)
  assert.equal(m.rows[1].rodKills,m.rows[1].kills)
  const bad=JSON.parse(g.serialize(s))
  bad.report.rows[1].rodKills=500
  assert(!g.deserialize(JSON.stringify(bad)))
}
console.log('战前修复、战内恢复、引敌净收益、全额免伤、回收井震爆和折墙归因通过')
