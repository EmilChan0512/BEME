'use strict'
const assert=require('node:assert/strict')
const {launch,url,makeOutput}=require('./browser.cjs')
const {play,adapt}=require('./strategy.cjs')
const g=require('./load.cjs')
const out=makeOutput('lineup')
console.log(out)
// Run all seven days with real build costs. Reproduce final poses from the
// last legal checkpoint with the same commands as replay and trial defence.
const {s}=play({seed:2,style:'rings',until:6})
assert.equal(s.index,6)
adapt(s,'rings')
assert(s.towers.length>12&&s.towers.some(t=>t.l===3))
assert(s.walls.every(w=>Math.hypot(w.x,w.y)>9))
assert(s.record.parts>6*21)
const raw=g.serialize(s)
assert(g.begin(s))
const tape=g.openTape(s)
while(s.phase==='fight')g.captureStep(s,tape)
assert.equal(s.phase,'won')
assert(s.report.outerKills>=12)
assert.equal(s.report.intercept,0)
assert(s.report.rows.some(t=>t.k==='mortar'&&t.damage>0))
assert(s.report.rows.some(t=>t.k==='wall'&&t.blocks>0))
assert.deepEqual(g.deserialize(g.serialize(s)).report,s.report)
const replay=g.openReplay(tape)
g.seekReplay(replay,tape.frames)
assert.deepEqual(s.report,replay.s.report)
launch(async({p,shot})=>{
  await p.goto(url)
  await p.evaluate(raw=>enterField(deserialize(raw)),raw)
  await shot(out,'plan')
  await p.evaluate(()=>{start();start()})
  for(const second of [9,18,22,27,36,41,44,50,53,56]){
    const phase=await p.evaluate(second=>{
      while(game.phase==='fight'&&game.t<second)captureStep(game,ui.tape)
      animTime=game.t;hud()
      return game.phase
    },second)
    assert.equal(phase,'fight')
    await shot(out,'battle'+second)
  }
  assert.deepEqual(await p.evaluate(()=>{
    while(game.phase==='fight')captureStep(game,ui.tape)
    phaseChange()
    return game.report
  }),s.report)
  console.log('全程实收零件、四面外墙、末战回放和离线浏览器战报一致')
}).catch(e=>{console.error(e);process.exitCode=1})
