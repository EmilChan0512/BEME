'use strict'
const assert=require('node:assert/strict')
const {TrialKit:K,TrialRun:R,TrialTrace:T,TrialHeroes:H,Lab,Bridge,Heroes,Branches,Magic}=require('../trials/engine.cjs').simulation()
assert.ok(K.common,'需要能在战斗中使用的扩展牌池')
const general=[...Object.keys(Branches.book),'gate','frost','bond','star','flare','plate','shock']
assert.deepEqual(K.common.slice().sort(),general.sort())
assert.equal(K.common.length,21)
const base=K.withHero(K.fresh(),'')
const support={gather:'bell',hammer:'bell',rotor:'saw',bounce:'saw',seed:'pod',arcnet:'pod',echo:'bell',magnet:'well',forge:'well'}
const classic=K.fresh()
for (const id of general) {
  const p=K.equip(base,id)
  const c=K.config(p)
  assert.ok(Lab.valid(c),id)
  if (support[id]) {
    assert.equal(c.muted[support[id]],false)
    assert.ok(![p.rail,p.mortar].includes(c.tiles[support[id]]))
    for (const tower of ['mortar','rail']) {
      const moved=K.move(p,tower,c.tiles[support[id]])
      const config=K.config(moved)
      assert.equal(config.tiles[tower],c.tiles[support[id]])
      assert.ok(Lab.valid(config))
      assert.equal(config.muted[support[id]],false)
    }
    assert.equal(K.support(p).tower,support[id])
  }
  if (Object.hasOwn(Branches.book,id)) assert.equal(c.branches[Branches.book[id][0]],id)
  if (Magic.extra[id]) assert.deepEqual(c.magic,Magic.defaults(id))
  assert.deepEqual(K.config(K.equip(p,id)),K.config(base),id+' 卸下时不能残留效果或援塔')
  if (!['anchor','frost','sticky','spring','plate','shock','flare','star','tether'].includes(id)) {
    assert.equal(K.valid({...classic,parts:[id]}),false,'F1 不接纳新牌 '+id)
  }
}
for (const parts of [['spring','echo'],['gather','echo'],['arcnet','rotor'],['forge','bounce'],['pit','sticky'],['bond','gate'],['star','bond'],['seed','seed']]) {
  assert.equal(K.valid({...base,parts}),false,parts.join('+'))
}
for (const parts of [['anchor','pit','bond','seed'],['sticky','spring','forge','plate'],['shock','echo','gate','flare']]) {
  const p={...base,parts}
  assert.ok(K.valid(p),parts.join('+'))
  const cfg=K.config(p)
  assert.deepEqual(cfg,K.config({...p,parts:parts.slice().reverse()}))
  assert.ok(!K.valid({...p,parts:[...p.parts,'tether']}))
  assert.deepEqual(Lab.results(R.finish(R.create(p)).s),Lab.measure(cfg))
}
const waves={gather:'dense',hammer:'air',rotor:'dense',bounce:'dense',seed:'dense',arcnet:'dense',
  echo:'dense',pit:'charge',magnet:'charge',forge:'dense',gate:'dense',bond:'charge'}
for (const [id,wave] of Object.entries(waves)) {
  const plan=K.withHero(K.fresh(wave,[id]),'')
  const r=R.finish(R.create(plan)), b=R.outcome(r), stats=r.s.stats
  const key={gate:'returns',bond:'echoes'}[id]||id
  assert.ok(stats[key]>0,id+' 需有真实触发')
  const row=T.read(r)[0].metrics.find(m=>m.key===key)
  assert.equal(row?.n,stats[key],id+' 按实际触发计数')
  assert.equal(r.events[row.firstEvent].frame,row.at)
  assert.deepEqual(R.replay(R.tape(r)).events,r.events)
  assert.deepEqual(R.outcome(R.replay(R.tape(r))),b)
  if (support[id]) assert.equal(b.budget,17+(Bridge.on(r.s,support[id]).spec.cost||0))
}
const late=R.finish(R.create(K.withHero(K.fresh('charge',['forge']),'')))
assert.ok(late.s.stats.scrap>=2 && !Bridge.on(late.s,'wall').hp)
assert.equal(late.s.stats.forge,0,'撞角已破墙才回收足够残片时不能补墙')
assert.equal(T.read(late)[0].metrics[0].n,0)
const gate=K.equip(base,'gate')
assert.throws(()=>K.tuned(gate,'site',-6))
const live=R.create(gate)
assert.ok(!R.play(live,{type:'tune',key:'exitX',value:4}))
assert.ok(!R.play(live,{type:'tune',key:'site',value:-8}))
assert.ok(R.play(live,{type:'tune',key:'exitX',value:-7}))
assert.ok(R.play(live,{type:'tune',key:'site',value:-6}))
assert.ok(Lab.valid(K.config(R.finalPlan(live))))
console.log('强化库 · 21 张通用牌，14 个工事分支、四种法阵和三项数值，援塔不挤占原塔，触发可回放')
