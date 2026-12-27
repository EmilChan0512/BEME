'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const entry = path.resolve(__dirname, '../trials/engine.cjs')
assert.ok(fs.existsSync(entry), '需要能在离线页面与 Node 共用的试炼场装配入口')
const {simulation} = require(entry)
const {Lab, Bridge, Pile, TrialKit: K} = simulation()

// The four arms must differ only in the indicated mechanisms. In particular
// removing both cards cannot silently restore a different demonstration scene.
const before = structuredClone(Lab.pileDefaults('pile'))
const exact = (base, parts) => {
  const c = structuredClone(base)
  if (parts.includes('anchor')) c.branches.rail = 'anchor'
  if (parts.includes('frost')) c.rune = 'frost'
  if (parts.includes('sticky')) c.branches.mortar = 'sticky'
  if (parts.includes('spring')) c.branches.wall = 'spring'
  return c
}
const routes = {ice:['anchor','frost'], impact:['sticky','spring']}
for (const wave of ['dense','sparse','charge','air']) {
  const plan = K.fresh(wave)
  const base = K.config(plan)
  assert.equal(base.map,'pile')
  assert.equal(base.heroes.id,'')
  assert.equal(base.rune,'none')
  assert.deepEqual(Object.keys(base.muted).filter(k=>!base.muted[k]).sort(), ['mortar','rail','wall'])
  assert.deepEqual([base.levels.rail, base.levels.mortar, base.levels.wall], [1,1,2])
  for (const [route,[a,b]] of Object.entries(routes)) {
    const group = K.split(plan,route)
    assert.deepEqual(group.map(p=>p.parts), [[],[a],[b],[a,b]])
    const results = []
    for (const arm of group) {
      assert(K.valid(arm))
      const c = K.config(arm)
      assert.ok(Lab.valid(c))
      assert.deepEqual(c, exact(base,arm.parts))
      const result = Lab.measure(c)
      assert.equal(result.cost,17)
      assert.equal(result.kills+result.escaped,c.count)
      assert.equal(result.leaks>=0,true)
      assert.deepEqual(result,Lab.measure(K.config(JSON.parse(JSON.stringify(arm)))))
      results.push(result)
    }
    group[0].tune.count = 119
    assert.equal(plan.tune.count,undefined)
    assert.equal(group[1].tune.count,undefined)
    if (wave === 'dense' && route === 'ice') {
      assert.ok(results[3].anchorIce>0 && results[3].shatters>0)
      assert.equal(results[1].shatters,0)
      assert.equal(results[2].anchorIce,0)
    }
    if (wave === 'charge' && route === 'impact') {
      assert.ok(results[3].spring>0 && results[3].sticky>0)
      assert.equal(results[1].spring,0)
      assert.equal(results[2].sticky,0)
      assert.ok(results[1].sticky>0, '普通墙也可引爆')
    }
  }
}

const plan = K.fresh('dense',['anchor','frost'])
const swapped = K.swap(plan)
const normal = K.config(plan)
const reverse = K.config(swapped)
const expected = structuredClone(normal)
;[expected.tiles.rail,expected.tiles.mortar] = [normal.tiles.mortar,normal.tiles.rail]
assert.deepEqual(reverse,expected)
assert.deepEqual(K.swap(swapped),plan)
for (const k of ['rail','mortar']) for (let i=0; i<Pile.pads.length; i++) {
  const next = K.move(plan,k,i)
  assert.equal(K.config(next).tiles[k],i)
  assert.equal(new Set(Object.values(K.config(next).tiles)).size,6)
  assert.ok(Lab.valid(K.config(next)))
}
assert.deepEqual(plan,K.fresh('dense',['anchor','frost']))
assert.equal(K.config(K.fresh('dense')).spacing<K.config(K.fresh('sparse')).spacing,true)
const sparse = K.config(K.fresh('sparse'))
assert.deepEqual({...sparse,spacing:normal.spacing},K.config(K.fresh('dense')))
const t = {...plan,tune:{count:25, spacing:.58, anchor:.34, railRate:1.2, mortarDelay:2.1, wallHP:122}}
assert.ok(K.valid(t))
const cfg = K.config(t)
assert.deepEqual([cfg.count,cfg.spacing,cfg.tuning.anchor,cfg.towers.rail[0].rate,cfg.delays.mortar,cfg.towers.wall[1].hp],
  [25,.58,.34,1.2,2.1,122])
assert.deepEqual(cfg.towers.rail.slice(1),normal.towers.rail.slice(1))
assert.equal(cfg.towers.mortar[0].rate,normal.towers.mortar[0].rate)
assert.deepEqual(Lab.pileDefaults('pile'), before)
assert.equal(Bridge.on(Lab.create(cfg),'wall').hp,122)
for (const bad of [null,{},false,[],{...plan,v:99},{...plan,extra:true},{...plan,wave:'__proto__'},
  {...plan,parts:['anchor','anchor']},{...plan,parts:['spring','sticky','frost']},{...plan,parts:['toString']},
  {...plan,parts:['magnet','forge']},{...plan,parts:'anchor'},{...plan,rail:plan.mortar},
  {...plan,rail:-1},{...plan,mortar:14},{...plan,rail:1.25},
  ...[{count:121},{count:1.5},{spacing:0},{railRate:Infinity},{unknown:true},{wallHP:'12'},null,[],
    JSON.parse('{"__proto__": 5}')].map(tune=>({...plan,tune}))]) {
  assert.equal(K.valid(bad),false,JSON.stringify(bad))
  assert.throws(()=>K.config(bad))
}
console.log('试炼场 · 32 组同预算拆件、重开、换位与调参隔离通过')
