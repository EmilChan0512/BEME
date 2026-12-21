'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
function team(){
  const s=g.newRun({seed:228,mode:'rush'})
  s.owned=Object.keys(g.gifts)
  s.money=50
  assert(g.build(s,.1,3.47,'rail'))
  assert(g.build(s,2.51,4.34,'bell'))
  assert(g.build(s,-2.93,6.51,'well'))
  return s
}
{
  const s=team()
  s.hp=13
  assert(g.begin(s))
  assert(g.guide(s,-2.7,4.75))
  const tape=g.openTape(s)
  while(s.phase==='fight'){
    if(tape.frames===215)g.commandRelease(s,tape,1)
    g.captureStep(s,tape)
  }
  const uses=s.record.uses
  assert(uses)
  assert.equal(uses.bloom,1)
  assert.equal(uses.jump,1)
  assert(uses.magnet>0)
  assert.equal(uses.bank,2)
  assert.equal(uses.repair,1)
  assert.equal(uses.thorns,1)
  assert.equal(uses.relay,s.record.catches)
  assert.equal(uses.overdrive,new Set(g.schedule(s.seed,s.mode,0).map(p=>p.at)).size)
  // The all-effects fixture cannot draw three more cards. An imported file must not get stuck here.
  assert.equal(s.phase,'gift')
  assert(!g.deserialize(g.serialize(s)))
  s.phase='plan'
  assert.deepEqual(g.deserialize(g.serialize(s)).record.uses,uses)
  const v=g.openReplay(tape)
  g.seekReplay(v,tape.frames)
  assert.deepEqual(v.s.record.uses,uses)
  const bad=JSON.parse(g.serialize(s))
  bad.record.uses.frost='large'
  assert(!g.deserialize(JSON.stringify(bad)))
}
{
  const s=g.newRun()
  s.owned=['shell']
  g.prepare(s)
  s.enemies=[];s.queue=[]
  g.begin(s)
  g.addEnemy(s,'drum',0,.9)
  g.tick(s)
  assert.equal(s.record.uses.shell,2)
  assert.equal(s.hp,17)
}
assert.deepEqual(Object.keys(g.gifts).sort(),Object.keys(g.giftUnits).sort())
console.log('改装计数、实际修复、利息、免伤、穿墙及回放记录一致')
