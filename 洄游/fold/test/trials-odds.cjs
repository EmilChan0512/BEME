'use strict'
const assert = require('node:assert/strict')
const {TrialSupply:D,TrialOdds:O,TrialKit:K} = require('../trials/engine.cjs').simulation()
assert.ok(O,'需要按实际供给规则计算两次选择的追牌机会')
const main = ['anchor','frost']
const six = D.defaults(4), eight = {...six,profile:'expanded'}
const packed = {...six,profile:'packed',pack:['anchor','frost','spring','flare','star','tether']}
const near = (x,y)=>assert.ok(Math.abs(x-y)<1e-10,x+' vs '+y)
const stat = (o,supply='free',target=main,ordered=false)=>O.measure({...o,supply},target,ordered)
const chance = (...args)=>stat(...args).complete
assert.equal(O.hands(D.base,3).length,20)
assert.equal(O.hands(D.all,6).length,28)
assert.deepEqual(O.hands(D.base,0),[[]])
assert.deepEqual(O.hands(D.base,7),[])
for (const n of [-1,1.5,null]) assert.throws(()=>O.hands(D.all,n),/数量/)
const streams = Object.keys(D.supplies)
for (const [o,first,free,guided,reroll] of [
  [six,4/5,12/25,4/5,23/25],
  [eight,9/14,9/28,9/14,45/56],
  [packed,4/5,3/5,4/5,19/20],
]) {
  const x=stat(o)
  assert.equal(x.reason,'')
  near(x.first,first)
  near(x.complete,free)
  near(x.second,free/first)
  near(chance(o,'guided'),guided)
  near(chance(o,'reroll'),reroll)
  near(chance({...o,seed:876,course:'air'}),free)
  assert.deepEqual(D.draw(o,[]),D.draw(structuredClone(o),[]))
}
near(chance(six,'free',main,true),3/10)
near(chance(six,'guided',main,true),1/2)
near(chance(six,'reroll',main,true),4/5)
near(chance(eight,'free',main,true),3/16)
assert.equal(O.percent(chance(eight,'free',main,true)),'18.8%')
assert.equal(O.percent(chance(eight,'reroll',main,true)),'56.3%')
near(chance(six,'guided',['anchor','plate'],true),1/4)
near(chance(six,'guided',['plate','anchor'],true),1/4)
near(chance(packed,'guided',['tether','spring'],true),1/2)
near(chance(six,'reroll',['shock','spring']),23/25)
const mixed={...packed,pack:['anchor','frost','spring','flare','plate','star']}
// Only frost removes its other rune from the deck. In ties anchor is taken first.
near(chance(mixed),.5*.6+.3*.75)
near(chance(mixed,'free',main.slice().reverse()),.5*.75+.3*.6)
assert.equal(O.measure(six,['star','anchor']).reason,'missing')
assert.equal(O.measure(eight,['tether','anchor']).reason,'conflict')
assert.equal(O.measure(eight,['star','frost']).complete,0)
for (const pair of [null,['star'],['anchor','anchor'],['tether','invalid'],['__proto__','spring']]) {
  assert.throws(()=>O.measure(six,pair))
}
assert.throws(()=>O.measure({...six,supply:'none'},main))
assert.throws(()=>O.measure(six,main,1))
assert.throws(()=>O.distribution(six,[],['anchor','frost','shock']))
assert.throws(()=>O.distribution({...six,supply:'reroll'},[],['anchor','anchor','shock']))
const check=(set,pool)=>{
  assert.ok(set.length)
  near(set.reduce((p,s)=>p+s.weight,0),1)
  for (const {hand,weight} of set) {
    assert.ok(weight>0 && weight<=1)
    assert.equal(hand.length,3)
    assert.equal(new Set(hand).size,3)
    assert.ok(hand.every(id=>pool.includes(id)))
  }
}
let cases=0, kept=0, absent=0
for (const pack of O.hands(D.all,6)) {
  const base={...packed,pack}
  if(main.some(id=>!pack.includes(id))) absent++
  for (const supply of streams) {
    const o={...base,supply}
    check(O.distribution(o,[]),pack)
    for (const id of pack) {
      const pool=D.eligible(o,[id]), set=O.distribution(o,[id])
      check(set,pool)
      if (supply==='guided') {
        const linked=D.companion(o,id)
        if (linked) assert.ok(set.every(s=>s.hand.includes(linked)))
        for (const part of pool) {
          const hit=set.filter(s=>s.hand.includes(part)).reduce((p,s)=>p+s.weight,0)
          near(hit,!linked?3/pool.length:part===linked?1:2/(pool.length-1))
        }
      }
      if (supply==='reroll') for (const {hand} of set) {
        const again=O.distribution(o,[id],hand)
        check(again,pool)
        assert.ok(again.every(s=>s.hand.filter(k=>hand.includes(k)).length===6-pool.length))
      }
    }
    for (const pair of O.hands(pack,2)) {
      const result=O.measure(o,pair)
      if (K.legal(pair)) {
        assert.equal(result.reason,'')
        near(result.first*result.second,result.complete)
        near(result.first,result.complete+result.lateMiss)
        near(result.noStart+result.lateMiss+result.complete,1)
        assert.ok(result.complete>0 && result.complete<=1)
        assert.ok(result.rerollFirst+result.rerollSecond<=1)
      } else assert.equal(result.complete,0)
      cases++
      if (supply==='keep') kept++
    }
  }
}
assert.equal(absent,13)
assert.equal(cases-kept,1260)
assert.equal(kept,420)
console.log('试炼场 · 原 1,260 个组合与新增 420 组留牌，实际槽位排除、先后顺序与八选六通过')
