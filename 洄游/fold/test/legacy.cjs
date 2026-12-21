'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
const b=g.emptyBook()
assert.deepEqual(b.legacy,[])
const rawOld=JSON.parse(g.serialize(g.newRun()))
delete rawOld.inherited
assert.equal(g.deserialize(JSON.stringify(rawOld)).inherited,'')
const oldBook={...b}
delete oldBook.legacy
assert.deepEqual(g.parseBook(JSON.stringify(oldBook)),oldBook)
const {play}=require('./strategy.cjs')
const lost=play({seed:7,style:'skip'}).s
assert.equal(lost.phase,'lost')
assert(g.saveResult(b,lost))
assert.deepEqual(b.legacy,[])
const win=play({seed:4}).s
assert.equal(win.phase,'won')
assert(g.saveResult(b,win))
assert.deepEqual(b.legacy,win.owned)
assert(g.saveResult(oldBook,win))
assert.deepEqual(oldBook.legacy,win.owned)
const next=play({seed:12}).s
assert.equal(next.phase,'won')
assert(g.saveResult(b,next))
assert.deepEqual(b.legacy,[...new Set([...win.owned,...next.owned])])
assert.deepEqual(g.parseBook(JSON.stringify({...b,legacy:['bogus']})),g.emptyBook())
assert.deepEqual(g.parseBook(JSON.stringify({...b,legacy:['jump','jump']})),g.emptyBook())
for(const inherited of Object.keys(g.gifts)){
  const s=g.newRun({seed:4,mode:'rush',inherited})
  const raw=g.serialize(s)
  assert.deepEqual(s.owned,[inherited])
  assert.equal(s.money,5)
  assert.equal(g.deserialize(raw).inherited,inherited)
  assert(!g.deserialize(JSON.stringify({...JSON.parse(raw),inherited:'bogus'})))
  assert(!g.deserialize(JSON.stringify({...JSON.parse(raw),owned:[]})))
  g.begin(s)
  while(s.phase==='fight')g.tick(s)
  assert.equal(s.phase,'gift')
  assert(!g.offer(s.seed,2,s.owned).includes(inherited))
  assert(!g.choose(s,inherited))
  assert.equal(g.deserialize(g.serialize(s)).inherited,inherited)
}
const invalid=g.newRun({inherited:'constructor'})
assert.deepEqual(invalid.owned,[])
assert.equal(invalid.money,8)
console.log('胜局传承、旧版兼容、18 项开局效果、费用与互斥通过')
