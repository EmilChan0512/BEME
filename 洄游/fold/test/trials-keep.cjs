'use strict'
const assert=require('node:assert/strict')
const {TrialRun:R,TrialGrowth:G,TrialSupply:D,TrialKit:K,TrialChoice:C,TrialOdds:O,
  TrialArchive:L,TrialSession:S,TrialPair:P,TrialSetupCode:Code}=require('../trials/engine.cjs').simulation()
const base={...D.defaults(4),course:'charge'}, keep={...base,supply:'keep'}
assert.ok(D.valid(keep),'需要只影响第二手候选的留牌规则')
assert.equal(Code.encode(keep),'F1-4-CKS')
assert.deepEqual(Code.decode('F1-4-CKS'),keep)
assert.throws(()=>Code.decode('F1-4-CKP-123467-R'))
assert.equal(Code.encode(base),'F1-4-CFS')
assert.throws(()=>D.draw(keep,[],true))
const target=['anchor','frost']
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' versus '+b)
near(O.measure(keep,target).complete, .6*.6+.2)
near(O.measure(keep,target,true).complete,.3*.6+.2)
near(O.measure({...keep,profile:'expanded'},target).complete,3/28+(9/14-3/28)*.5)
const fight=j=>G.settle(j,R.finish(G.begin(j)))
const initial=fight(G.create(keep))
const orig=G.file(initial)
const [take,save]=G.hand(initial)
const first=G.pick(initial,take,save)
assert.deepEqual(G.file(initial),orig)
assert.equal(first.kept,save)
assert.equal(G.core(first),G.core(initial))
assert.deepEqual(G.plan(first),G.plan(G.pick(initial,take)))
assert.deepEqual(G.rechoose(first),initial)
assert.deepEqual(G.restore(G.file(first)),first)
assert.throws(()=>G.pick(initial,take,take))
assert.throws(()=>G.pick(initial,take,D.base.find(x=>!G.hand(initial).includes(x))))
assert.throws(()=>G.pick({...initial,options:base},take,save))
assert.throws(()=>G.restore({...orig,kept:save}))
assert.throws(()=>G.restore({...G.file(first),kept:take}))
assert.throws(()=>G.restore({...G.file(first),kept:null}))
assert.throws(()=>G.restore({...G.file(first),kept:undefined}))
assert.throws(()=>G.restore({...G.file(first),options:base}))
const probes=new Set()
for (const profile of ['starter','expanded','packed']) {
  for (let seed=0;seed<80;seed++) {
    const o={...keep,profile,seed,pack:['anchor','frost','spring','flare','star','tether']}
    const plain={...o,supply:'free'}
    assert.deepEqual(D.draw(o,[]),D.draw(plain,[]))
    const one=D.draw(o,[])
    for (const id of one) {
      const natural=D.draw(plain,[id])
      assert.deepEqual(D.draw(o,[id]),natural)
      assert.deepEqual(D.keepable(o,id),one.filter(k=>K.legal([id,k])))
      for (const kept of one.filter(k=>k!==id)) {
        if (!K.legal([id,kept])) {
          assert.throws(()=>D.draw(o,[id],false,kept))
          probes.add('slot')
          continue
        }
        const two=D.draw(o,[id],false,kept)
        assert.equal(two.length,3)
        assert.ok(two.includes(kept))
        assert.equal(new Set(two).size,3)
        assert.ok(two.every(k=>K.legal([id,k])))
        assert.deepEqual(D.draw({...o,course:'air'},[id],false,kept),two)
        assert.throws(()=>D.draw(plain,[id],false,kept))
        const diff=two.filter((x,i)=>x!==natural[i])
        assert.deepEqual(diff,natural.includes(kept)?[]:[kept])
        probes.add(diff.length?'changed':'same')
      }
    }
  }
}
assert.deepEqual([...probes].sort(),['changed','same','slot'])
let sample
for (let seed=0;seed<100 && !sample;seed++) {
  const options={...keep,seed}
  const j={...initial,options}
  for (const id of G.hand(j)) {
    const k=D.keepable(options,id).find(x=>!D.draw(options,[id]).includes(x))
    if (!k) continue
    const second=fight(G.pick(j,id,k))
    if (G.phase(second)==='pick') {sample={j,id,k,second};break}
  }
}
assert.ok(sample)
const {j,id,k,second}=sample
assert.ok(G.hand(second).includes(k))
assert.deepEqual(G.restore(G.file(second)),second)
assert.deepEqual(G.retry(second),G.pick(j,id,k))
assert.deepEqual(C.snapshot(second,1),j)
assert.deepEqual(C.snapshot(second,2),second)
assert.throws(()=>G.pick(second,k,G.hand(second)[1]))
const skip=G.hand(second).find(x=>x!==k)
assert.deepEqual(G.rechoose(G.pick(second,skip)),second)
const chosen=G.pick(second,k), end=fight(chosen)
assert.deepEqual(G.restore(G.file(end)),end)
assert.deepEqual(G.retry(end),chosen)
assert.deepEqual(C.snapshot(end,1),j)
assert.deepEqual(C.snapshot(end,2),second)
assert.deepEqual(C.table(second,G.plan(second).wave).hand,G.hand(second))
const altered=G.file(end)
delete altered.kept
assert.throws(()=>G.restore(altered))
const record=journey=>L.capture({...S.fresh(),growth:{journey,run:null}})
assert.equal(L.load(record(end)).growth.journey.kept,k)
const without=fight(G.pick(j,id))
const pair=P.compare(record(second),record(without))
assert.ok(pair.context.some(x=>x.key==='kept'))
assert.equal(pair.shift,null)
const actual=P.compare(record(end),record(end))
assert.equal(actual.left.context.hand,G.hand(second).map(x=>K.parts[x].name).join('、'))
assert.equal(P.compare(record(end),record(end),0,0).left.context.kept,'尚未选择')
assert.equal(actual.left.context.kept,K.parts[k].name)
assert.equal(actual.shift,0)
assert.throws(()=>C.rekeep(second,null))
assert.throws(()=>C.rekeep(chosen,null))
assert.throws(()=>C.rekeep(end,id))
assert.equal(C.keptHand(second),null,'在末潮结束前不透露被挤掉的牌')
assert.equal(C.keptHand(chosen),null)
const info=C.keptHand(end)
assert.deepEqual(info.actual,G.hand(second))
assert.deepEqual(info.natural,G.hand(without))
assert.equal(info.removed,G.hand(without).find(x=>!G.hand(second).includes(x)))
const different=fight(G.swap(chosen))
const trial=C.rekeep(different,null)
assert.deepEqual(G.file(trial),G.file(without))
assert.deepEqual(C.rekeep(different,k),second)
assert.deepEqual(C.rekeep(fight(G.pick(without,G.hand(without)[0])),k),second)
assert.deepEqual(C.snapshot(different,2).kept,k)
console.log('留一件 · 只留首手未领取的合法件，自然命中不换位，不留、放弃、重布、旧档、换敌、同槽、回放与逐潮对照通过')
