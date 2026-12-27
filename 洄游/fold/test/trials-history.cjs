'use strict'
const assert=require('node:assert/strict')
const {TrialNext:N,TrialGrowth:G,TrialRun:R,TrialTiming:T,TrialSupply:D,TrialSession:S,TrialArchive:L}=require('../trials/engine.cjs').simulation()
assert.equal(typeof N.scan,'function','需要分步复验长档案，不在打开试用页时同步复演所有旧战斗')
const capture=j=>L.capture({...S.fresh(),growth:{journey:j,run:null}})
const settle=(j,rule)=>G.settle(j,R.replay(T.measure(G.plan(j),G.core(j),rule).tape))
function example(id,rule) {
  const start=G.create(N.make({...D.defaults(4),course:'charge'},id,'plate','reserve'))
  const first=settle(start,'auto')
  const second=settle(G.pick(first,id),rule)
  return {start,first,second,last:G.phase(second)==='pick'?settle(G.pick(second,G.hand(second)[0]),'auto'):second}
}
const a=example('star','auto'), b=example('star','oneEarly'), c=example('tether','auto'), d=example('tether','back')
const old=capture(a.last), achieved=capture(b.last), fallen=capture(c.last), rope=capture(d.last)
assert.equal(N.progress(a.last).level,2)
assert.equal(N.progress(b.last).level,4)
assert.equal(N.progress(c.last).level,3)
assert.equal(N.progress(d.last).level,4)
const invalid=structuredClone(achieved)
invalid.scene.journey.rounds[1].frames++
const logs=Array.from({length:160},(_,i)=>({...structuredClone(old),created:i}))
const pending=[capture(a.start),capture(a.first),capture(b.second),capture(d.second),capture(G.create())]
const loaded=L.load
let n=0
L.load=record=>{n++;return loaded(record)}
const stamp=performance.now()
assert.deepEqual(N.history(logs),{star:2,tether:0})
assert.equal(n,1,'已核实领过，未下落星指令的旧档无法提高履历')
console.log('160 份同类结算 · 复演 '+n+' 次 · '+Math.round(performance.now()-stamp)+' ms')
const mixed=[null,{},invalid,...pending,...logs,fallen,rope,achieved]
const cache=new WeakMap()
function walk(entries) {
  const it=N.scan(entries,cache)
  let result
  do {
    const before=n
    result=it.next()
    assert.ok(n-before<=1,'每步最多完整复演一份档案')
    if (!result.done) assert.ok(result.value.star<=4 && result.value.tether<=4)
  } while (!result.done)
  return result.value
}
n=0
assert.deepEqual(walk(mixed),{star:4,tether:4})
const firstCost=n
assert.ok(firstCost<=8 && firstCost>=4)
assert.deepEqual(walk(mixed),{star:4,tether:4})
assert.equal(n,firstCost,'页面内读同一份已验证档案不重复演算')
assert.deepEqual(walk([invalid,null,...pending]),{star:0,tether:0},'不能从附带错误的旧记录或未结算进度授予履历')
assert.deepEqual(walk([old,fallen]),{star:2,tether:3},'查询其他子集不能沿用整个档案的最高等级')
assert.deepEqual(N.history([old,fallen,invalid,...pending]),{star:2,tether:3})
assert.deepEqual(N.history([...mixed].reverse()),{star:4,tether:4})
for (const scene of [
  null, {}, {run:null,journey:{options:{trial:{id:'__proto__'}}}},
  {run:null,journey:{options:old.scene.journey.options,rounds:[{},null,[]],picks:['star','frost']}},
  {run:null,journey:{options:old.scene.journey.options,rounds:[{inputs:'x'},{}],picks:['star']}},
]) assert.deepEqual(N.history([{...old,scene}]),{star:0,tether:0})
assert.deepEqual(N.history([capture(G.retry(d.last))]),{star:0,tether:0})
assert.deepEqual(N.history([capture(G.rechoose(G.pick(d.first,'tether')))]),{star:0,tether:0})
console.log('试炼场 · 长档案按记录分步核实、最高等级上界、暂停重入、局中和损坏记录隔离通过')
