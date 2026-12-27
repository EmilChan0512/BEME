'use strict'
const assert=require('node:assert/strict')
const {TrialSupply:D,TrialGrowth:G,TrialNext:N,TrialSetupCode:C}=require('../trials/engine.cjs').simulation()
assert.ok(C,'需要只传递开局条件的组局码')
const base=D.defaults(4)
assert.equal(C.encode(base),'F1-4-AFS')
assert.equal(C.encode({...base,course:'charge'}),'F1-4-CFS')
assert.equal(C.encode({...base,seed:14,course:'air'}),'F1-14-WFS')
assert.deepEqual(C.decode('  f1-4-afs\r\n'),base)
const trial=N.make({...D.defaults(21),course:'charge'},'star','plate','reserve')
assert.equal(C.encode(trial),'F1-21-CFP-123467-R')
assert.deepEqual(C.decode('F1-21-CFP-123467-R'),trial)
assert.equal(C.encode({...trial,pack:[...trial.pack].reverse()}),C.encode(trial))
assert.equal(C.encode({...base,pack:trial.pack}),C.encode(base),'未启用的选带草稿不应交给另一人')
const codes=new Set()
let hands=0
function compare(o) {
  const code=C.encode(o)
  assert.ok(!codes.has(code),'不同条件应分别传递 '+code)
  codes.add(code)
  const copy=C.decode(code)
  assert.ok(D.valid(copy))
  assert.equal(C.encode(copy),code)
  assert.equal(copy.seed,o.seed)
  assert.equal(copy.course,o.course)
  assert.equal(copy.supply,o.supply)
  assert.equal(copy.profile,o.profile)
  assert.deepEqual(copy.trial,o.trial)
  assert.deepEqual(D.pool(copy),D.pool(o))
  assert.deepEqual(G.order(G.create(copy)),G.order(G.create(o)))
  assert.equal(G.core(G.create(copy)),18)
  for (const owned of [[],...D.pool(o).map(id=>[id])]) {
    for (const redraw of o.supply==='reroll'?[false,true]:[false]) {
      assert.deepEqual(D.draw(copy,owned,redraw),D.draw(o,owned,redraw))
      hands++
    }
  }
}
const packs=[]
for (let i=0;i<8;i++) for (let j=i+1;j<8;j++) packs.push(D.all.filter((_,k)=>k!==i && k!==j))
for (const seed of [0,4,21,4294967295]) for (const course of Object.keys(D.courses)) {
  for (const supply of Object.keys(D.supplies)) {
    const o={...D.defaults(seed),course,supply}
    compare(o)
    compare({...o,profile:'expanded'})
    for (const pack of packs) compare({...o,profile:'packed',pack})
  }
  for (const id of D.extras) for (const out of D.base) for (const offer of Object.keys(D.offers)) {
    compare({...N.make(D.defaults(seed),id,out,offer),course})
  }
}
assert.equal([...codes].filter(code=>!/-[ACW]K[SEP]/.test(code)).length,1368)
assert.equal(codes.size,1728)
for (const invalid of [null,0,{},[],undefined,'','F2-4-AFS','F1-1x-AFS','F1-1.0-AFS','F1-+4-AFS',
  'F1-04-AFS','F1-4294967296-AFS','F1-0-AFS-R','F1-0-XXX','F1-4-CFP','F1-4-CFP-12345',
  'F1-4-AFP-123456-R','F1-4-AFP-123478-N','F1-4-AFP-123467-B','F1-4-ARP-123467-R',
  'F1-4-AFP-123479','F1-4-AFP-112345','F1-4-AFP-654321','F1-4-AFS-123456','F1-4-AFS-',
  'F1-4-AFS<script>','F1-4-AFS\nF1-14-WFS',' '.repeat(120)+'F1-4-AFS']) {
  assert.throws(()=>C.decode(invalid),/组局码/,JSON.stringify(invalid))
}
assert.throws(()=>C.encode({...base,feedback:'不要带出'}))
assert.throws(()=>C.encode(G.create(base)))
assert.throws(()=>C.encode({...base,seed:-1}))
console.log('组局码 · '+codes.size+' 种开局、'+hands+' 手对照，非法输入与附加字段均拒绝')
