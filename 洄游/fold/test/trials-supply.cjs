'use strict'
const assert = require('node:assert/strict')
const {TrialKit:K,TrialSupply:D} = require('../trials/engine.cjs').simulation()
assert.ok(D,'需要可复现且只发合法部件的三选一')
const base = ['anchor','frost','spring','flare','plate','shock']
const expanded = [...base,'star','tether']
const slim = ['anchor','frost','spring','flare','star','tether']
const defaults = D.defaults(175)
assert.deepEqual(D.pool(defaults),base)
assert.deepEqual(D.pool({...defaults,profile:'expanded'}),expanded)
assert.deepEqual(D.pool({...defaults,profile:'packed',pack:slim}),slim)
const legal = (hand,deck,owned) => {
  assert.equal(hand.length,3)
  assert.equal(new Set(hand).size,3)
  assert.ok(hand.every(id=>deck.includes(id)&&K.legal([...owned,id])))
}
const bad = [null,[],{},false,{...defaults,extra:2},{...defaults,profile:'__proto__'},
  {...defaults,course:'ending'},{...defaults,supply:'random'},{...defaults,seed:2**32},
  {...defaults,seed:-1},{...defaults,seed:'1'},{...defaults,seed:NaN},
  ...[null,'',[],[...base,'star'],[...base.slice(0,5),'plate'],[...base.slice(0,5),'forge']].map(pack=>({...defaults,pack}))]
for (const o of bad) {
  assert.equal(D.valid(o),false)
  assert.throws(()=>D.draw(o,[]))
}
assert.throws(()=>D.draw(defaults,['star']))
assert.throws(()=>D.draw(defaults,['anchor','plate']))
assert.throws(()=>D.draw(defaults,[],true))
const packs = [defaults,{...defaults,profile:'expanded'},{...defaults,profile:'packed',pack:slim}]
const seen = new Set(), paired = new Set()
let forced = 0, changed = 0
for (const basis of packs) for (let seed=0;seed<768;seed++) {
  const o = {...basis,seed}
  const deck = D.pool(o)
  const guided = {...o,supply:'guided'}
  const replace = {...o,supply:'reroll'}
  const first = D.draw(o,[])
  assert.deepEqual(D.draw(guided,[]),first)
  assert.deepEqual(D.draw(replace,[]),first)
  assert.deepEqual(D.draw({...o,course:'air'},[]),D.draw({...o,course:'charge'},[]))
  assert.deepEqual(D.draw({...o,pack:o.pack.slice().reverse()},[]),first)
  legal(first,deck,[])
  if (basis===defaults) seen.add(first.slice().sort().join(','))
  const fresh = D.draw(replace,[],true)
  legal(fresh,deck,[])
  assert.ok(fresh.every(id=>!first.includes(id)))
  for (const id of first) {
    const owned = [id]
    const a = D.draw(o,owned)
    if (basis===defaults && id==='anchor') paired.add(a.slice().sort().join(','))
    const g = D.draw(guided,owned)
    const z = D.draw(replace,owned,true)
    legal(a,deck,owned)
    legal(g,deck,owned)
    legal(z,deck,owned)
    assert.deepEqual(a,D.draw(replace,owned))
    assert.deepEqual(a,D.draw({...o,course:'charge'},owned))
    const pool = D.eligible(o,owned)
    assert.equal(z.filter(id=>a.includes(id)).length,Math.max(0,6-pool.length))
    const link = D.companion(o,id)
    if (link) {
      assert.ok(g.includes(link))
      if (!a.includes(link)) {
        forced++
        assert.equal(a.filter((id,i)=>id!==g[i]).length,1)
      } else assert.deepEqual(g,a)
    } else assert.deepEqual(g,a)
    if (a.some((id,i)=>id!==g[i])) changed++
  }
}
assert.equal(seen.size,20)
assert.equal(paired.size,10)
assert.equal(changed,forced)
assert.ok(forced>0)
const roll = {...defaults,seed:0xffffffff,supply:'reroll'}
assert.ok(D.valid(roll))
const one = D.draw(roll,[],true)
one.pop()
assert.equal(D.draw(roll,[],true).length,3)
assert.deepEqual(D.defaults(175),defaults)
console.log('试炼场 · 2,304 组种子与牌池，三种供给、同槽互斥、最小重复换牌与全手牌覆盖通过')
