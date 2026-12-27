'use strict'
const assert=require('node:assert/strict')
const {TrialKit:K,TrialRun:R,TrialTiming:T,TrialChoice:C,Magic}=require('../trials/engine.cjs').simulation()
assert.ok(T,'需要在同一份战斗运行逻辑中重演出手时机对照')
const withMagic=K.fresh('dense',['frost'])
assert.deepEqual(T.rules(K.fresh()),['auto','front','back'])
assert.equal(T.rules(withMagic).length,9)
assert.throws(()=>T.measure(K.fresh(),18,'off'))
assert.throws(()=>T.measure(withMagic,18,'unplayed'))
assert.throws(()=>T.measure({...withMagic,wave:'bad'},18,'auto'))
assert.throws(()=>T.measure(withMagic,-1,'auto'))
const check=m=>{
  assert.equal(m.tape.frames,m.result.frame)
  const r=R.replay(m.tape)
  assert.deepEqual(R.outcome(r),m.result)
  assert.deepEqual(r.events.filter(e=>e.type==='cast').map(e=>({at:e.frame,targets:e.targets,manual:e.manual})),m.casts)
  assert.equal(m.casts.length,m.result.casts)
  const active=m.attempts.filter(a=>!a.missed)
  for (const a of active) assert.ok(m.tape.inputs.some(i=>i.at===a.at && i.command.type===a.type))
  assert.equal(m.tape.inputs.filter(i=>i.command.type!=='auto' && i.command.type!=='cast').length,active.length)
  for (const i of m.tape.inputs) assert.notEqual(i.command.type,'tune')
  for (const a of m.attempts.filter(a=>a.missed)) {
    assert.ok(['ended','released','noTarget'].includes(a.missed))
    assert.ok(!m.tape.inputs.some(i=>i.at===a.at && i.command.type===a.type))
  }
}
for (const rune of ['frost','star']) for (const wave of ['charge','air','dense']) {
  const plan=K.fresh(wave,[rune]), initial=structuredClone(plan)
  for (const id of T.rules(plan)) {
    const m=T.measure(plan,18,id)
    assert.deepEqual(plan,initial)
    assert.equal(m.rule,id)
    assert.equal(m.result.budget,17)
    assert.equal(m.tape.core,18)
    check(m)
    if (id==='auto') {
      const baseline=C.simulate(plan,18)
      assert.deepEqual(m.result,baseline.result)
      assert.deepEqual(m.tape,baseline.tape)
    }
    if (id==='off') {
      assert.equal(m.casts.length,0)
      assert.deepEqual(m.tape.inputs,[{at:0,command:{type:'auto',on:false}}])
    }
    if (id.startsWith('one') || id.startsWith('three')) {
      const n=id.startsWith('one')?1:3
      assert.ok(m.casts.every(c=>c.manual && c.targets.length>=n))
      const state=R.create(plan,18)
      R.play(state,{type:'auto',on:false})
      while (R.active(state) && (!Magic.canCast(state.s) || Magic.targets(state.s).length<n)) R.step(state)
      assert.equal(m.casts[0]?.at,R.active(state)?state.frame:undefined)
    }
    if (id.endsWith('Early')) {
      assert.deepEqual(m.attempts.map(a=>a.at),m.casts.map(c=>c.at+30))
      for (const a of m.attempts) assert.equal(a.type,rune==='star'?'drop':'shatter')
    } else if (['front','back'].includes(id)) {
      assert.equal(m.attempts.length,1)
      const at=m.attempts[0]
      assert.equal(at.at,120)
      if (!at.missed) {
        const raw=R.step(R.create(plan,18),120)
        const ids=raw.s.enemies.filter(e=>e.hp).map(e=>e.id)
        assert.equal(at.id,id==='front'?Math.min(...ids):Math.max(...ids))
      }
    } else assert.equal(m.attempts.length,0)
  }
}
const clipped={...K.fresh('dense',['frost']),tune:{count:1,hp:1,railRange:20}}
const short=T.measure(clipped,null,'front')
assert.equal(short.attempts[0].missed,'ended')
assert.equal(short.tape.inputs.length,0)
check(short)
const melted={...K.fresh('dense',['frost']),tune:{holdTime:.2}}
const late=T.measure(melted,null,'oneEarly')
assert.ok(late.attempts.length>0)
assert.ok(late.attempts.every(a=>a.missed==='released'||a.missed==='ended'))
check(late)
const few=T.measure({...K.fresh('dense',['star']),tune:{count:2}},18,'threeEarly')
assert.deepEqual(few.casts,[])
assert.deepEqual(few.attempts,[])
const raw=R.step(R.create(withMagic,18),120)
const first=T.focus(raw),last=T.focus(raw,true)
assert.notEqual(first.id,last.id)
assert.ok(R.play(raw,first))
assert.deepEqual(T.focus(raw,true),last)
const fake=(status,coreLeft)=>({result:{status,coreLeft}})
const dead=fake('lost',0), win=fake('finished',8), perfect=fake('finished',18), timeout=fake('timeout',18)
assert.equal(T.direction(dead,win),-1)
assert.equal(T.direction(win,dead),1)
assert.equal(T.direction(win,perfect),-1)
assert.equal(T.direction(win,win),0)
assert.equal(T.direction(dead,dead),0)
assert.equal(T.direction(win,timeout),null)
console.log('试炼场 · 施法门槛、施法后半秒操作、前后排集火、未执行标记和逐帧复演一致通过')
