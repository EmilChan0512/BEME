'use strict'
const assert=require('node:assert/strict')
const {TrialGrowth:G,TrialChoice:C,TrialRun:R,TrialSupply:D}=require('../trials/engine.cjs').simulation()
assert.equal(typeof C.redraw,'function','应从已经看过的牌重建这次换牌')
const fight=j=>G.settle(j,R.finish(G.begin(j)))
const start=o=>fight(G.create(o))
const o={...D.defaults(0),supply:'reroll',course:'charge'}
const j=start(o), original=structuredClone(j)
assert.equal(C.redraw(start(D.defaults(4))),null)
assert.throws(()=>C.redraw(G.create(o)))
const real=D.draw
D.draw=(o,owned,redrawn)=>{
  assert.ok(!redrawn,'在决定前不能读取换后牌')
  return real(o,owned,redrawn)
}
assert.deepEqual(C.redraw(j),{status:'ready',fresh:3,step:1})
assert.throws(()=>C.previousTable(j,'charge',0))
D.draw=real
const swapped=G.swapHand(j)
assert.deepEqual(C.redraw(swapped),{
  status:'spent',step:1,fresh:3,
  old:['frost','spring','shock'],current:['anchor','flare','plate'],
  removed:['frost','spring','shock'],added:['anchor','flare','plate'],kept:[],
})
assert.throws(()=>C.revisit(swapped,1),'须等换牌后的战斗结算')
const afterPick=G.pick(swapped,'anchor')
assert.throws(()=>C.revisit(afterPick,1))
const after=fight(G.swap(afterPick))
assert.deepEqual(C.redraw(after),{status:'earlier',step:1})
assert.deepEqual(C.revisit(after,1),j,'恢复上潮实战的塔位，避免提前拿到下一潮布防')
assert.throws(()=>C.revisit(after,2))
assert.throws(()=>C.previousTable(after,'air',0))
const late=fight(G.pick(j,'frost'))
assert.deepEqual(C.redraw(late),{status:'ready',fresh:2,step:2})
const paid=G.swapHand(late)
const seen=C.redraw(paid)
assert.deepEqual(seen.old,['plate','spring','flare'])
assert.deepEqual(seen.current,['anchor','spring','shock'])
assert.deepEqual(seen.kept,['spring'])
assert.deepEqual(seen.removed,['plate','flare'])
assert.deepEqual(seen.added,['anchor','shock'])
assert.equal(seen.fresh,2)
const end=fight(G.swap(G.pick(paid,'spring')))
const saved=G.file(end)
assert.deepEqual(C.revisit(end,2),late)
assert.throws(()=>C.revisit(end,1))
assert.deepEqual(C.snapshot(end,2).reroll,2,'普通改选仍已消耗换牌')
assert.deepEqual(G.file(end),saved)
assert.deepEqual(j,original)
for (const source of [swapped,paid]) for (const delta of [0,.02]) {
  const wave=G.plan(source).wave
  const now=C.table(source,wave,delta)
  const old=C.previousTable(source,wave,delta)
  assert.equal(old.live,false,'原牌只能看测算，不能直接领')
  assert.equal(old.core,now.core)
  assert.equal(old.rail,now.rail)
  assert.equal(old.mortar,now.mortar)
  assert.deepEqual(old.owned,now.owned)
  assert.deepEqual(old.hand,C.redraw(source).old)
  assert.deepEqual(old.rows,C.table(source===swapped?j:late,wave,delta).rows)
}
const pool={...o,profile:'packed',pack:['anchor','frost','spring','flare','star','tether']}
const two=fight(G.pick(start(pool),'frost'))
assert.equal(C.redraw(two).fresh,1)
assert.equal(C.redraw(G.swapHand(two)).kept.length,2)
assert.deepEqual(C.redraw(G.restore(G.file(paid))),seen)
console.log('换牌复试 · 事前不读新牌、同槽和重复数、前后手等条件、上潮布防恢复、已用次数隔离通过')
