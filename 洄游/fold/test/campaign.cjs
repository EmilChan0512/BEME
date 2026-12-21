'use strict'
const assert = require('node:assert/strict')
const g = require('./load.cjs')
function checkRoundTrip(s){
  const raw = g.serialize(s)
  const copy = g.deserialize(raw)
  assert(copy)
  assert.equal(g.serialize(copy),raw)
  return copy
}
for(const origin of ['arc','forge','swarm']) for(const mode of ['journey','rush']){
  const s = g.newRun({seed:119,mode,origin})
  assert.equal(s.phase,'plan')
  assert.equal(s.towers.length,3)
  assert(s.enemies.length>0&&s.queue.length>0)
  assert.equal(s.hp,s.maxHp)
  assert.equal(s.origin,origin)
  assert.equal(g.runInfo(s.mode,s.index).day,1)
  checkRoundTrip(s)
}
const s = g.newRun({seed:7374})
assert.equal(s.mode,'journey')
const m = s.money
assert(!g.build(s,0,0,'saw'))
assert(!g.build(s,0,9,'saw'))
assert(!g.build(s,0,6.3,'well'))
assert(!g.build(s,NaN,3,'rail'))
assert(!g.build(s,0,2,'unknown'))
assert(!g.move(s,1,0,0))
assert(g.move(s,1,0,6.4))
assert(g.build(s,0,3.2,'rail'))
assert.equal(s.money,m-g.types.rail.cost[0])
assert(!g.upgrade(s,3))
assert(g.sell(s,3))
assert.equal(s.money,m)
assert(g.upgrade(s,0))
assert(!g.upgrade(s,0))
s.money=80
assert(!g.upgrade(s,0))
assert(g.upgrade(s,0,2))
assert.equal(s.towers[0].path,2)
assert(!g.upgrade(s,0,1))
assert(g.sell(s,0))
assert.equal(s.money,80+g.types.saw.cost[0]+g.types.saw.cost[1])
assert(!g.repair(s))
s.hp-=6
assert(g.repair(s))
assert.equal(s.hp,s.maxHp-3)
assert(!g.repair(s))
const initialSlots=g.layout(s).cap
assert(g.expand(s))
assert.equal(g.layout(s).cap,initialSlots+1)
assert(g.scout(s))
assert(!g.scout(s))
const riskLength=s.queue.length
assert(g.risk(s))
assert(s.queue.length>riskLength)
assert(g.risk(s))
assert.equal(s.queue.length,riskLength)
assert(g.risk(s))
const snap=g.serialize(s)
checkRoundTrip(s)
assert(g.begin(s))
assert(!g.begin(s))
for(const action of [g.move,g.sell,g.upgrade,g.build,g.risk,g.expand,g.repair,g.scout,g.choose]){
  assert(!action(s,0,3,2))
}
for(let i=0;i<180;i++)g.tick(s)
assert.equal(s.phase,'fight')
assert.equal(g.deserialize(g.serialize(s)).phase,'plan')
const before=g.deserialize(snap)
const n=before.retries
assert(!g.retry(s,snap))
s.phase='lost'
const fresh=g.retry(s,snap)
assert.equal(fresh.retries,n-1)
assert.equal(fresh.money,before.money)
assert.equal(fresh.hp,before.hp)
assert(!g.retry({...s,retries:0},snap))
assert(!g.retry(s,g.serialize(g.newRun({seed:777}))))
for(const invalid of ['','{','null','{}',snap.replace('"money":','"money":-'),snap.replace('"index":0','"index":99')]){
  assert(!g.deserialize(invalid),'损坏存档不应被载入')
}
console.log('布防、升级分支、撤回、经济、波次存档与重试通过')
