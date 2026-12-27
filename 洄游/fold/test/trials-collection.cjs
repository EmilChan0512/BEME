'use strict'
const assert=require('node:assert/strict')
const {TrialSession:S,TrialRun:R,TrialGrowth:G,TrialArchive:L,TrialCollection:C}=require('../trials/engine.cjs').simulation()
assert.ok(C,'需要可分步核对、只带出已选战局的试玩记录包')
const now=Date.UTC(2026,11,28)
const state=S.fresh()
const comments={...L.notes(),goal:'个人目标',prediction:'个人预测',person:'个人代号',quote:'个人原话',action:'个人行动',
  date:'2026-12-28',decision:'accept',basis:'个人判断'}
const first=L.capture(state,comments,now)
const trial=state.growth
const r=G.begin(trial.journey)
R.finish(r)
trial.journey=G.settle(trial.journey,r)
trial.journey=G.pick(trial.journey,G.hand(trial.journey)[0])
trial.run=G.begin(trial.journey)
R.step(trial.run,120)
assert.ok(R.play(trial.run,{type:'hold',tower:'rail',on:true}))
R.step(trial.run,5)
const second=L.capture(state,{...comments,decision:'drop'},now+1)
state.mode='encounter'
state.range.run=R.create(state.range.plan)
R.finish(state.range.run)
const third=L.capture(state,L.notes(),now+2)
const rows=[third,second,first], before=structuredClone(rows)
const finish=it=>{let step;do {step=it.next()} while(!step.done);return step.value}
const run=C.pack(rows)
for (let i=1;i<=rows.length;i++) assert.deepEqual(run.next(),{done:false,value:i})
const redacted=run.next().value, text=C.encode(redacted)
assert.equal(redacted.feedback,false)
assert.ok(!text.includes('个人'))
assert.ok(!text.includes('2026-12-28'))
const restored=finish(C.read(JSON.parse(text)))
assert.equal(restored.length,rows.length)
for (const [i,v] of restored.entries()) {
  assert.deepEqual(v.notes,L.notes(),'事前预测和人工决定均要清空')
  assert.equal(v.created,rows[i].created)
  assert.deepEqual(v.scene,rows[i].scene)
  assert.ok(L.valid(v))
}
assert.equal(L.summary(restored[1]).status,'paused')
assert.equal(L.tapes(restored[1])[1].inputs[0].at,120)
const full=finish(C.pack(rows,true))
const incoming=finish(C.read(JSON.parse(C.encode(full))))
assert.deepEqual(incoming,before)
assert.deepEqual(C.additions([null,first],[...incoming,second]),[third,second])
assert.deepEqual(C.additions(rows,incoming),[])
const revised=L.annotate(first,{...comments,quote:'另一次反馈'})
assert.deepEqual(C.additions([first],[revised]),[revised],'同一时刻的不同反馈不可相互覆盖')
const extra={...full,session:S.file(state)}
for (const invalid of [null,{},extra,{...full,v:2},{...full,revision:'other'},{...full,product:'another-game'},
  {...full,feedback:'false'},{...full,feedback:false},{...full,records:[]},{...full,records:Array(C.max+1).fill(first)}]) {
  assert.throws(()=>finish(C.read(invalid)))
}
const bad=structuredClone(second)
bad.scene.journey.rounds[0].frames--
assert.ok(!L.valid(bad))
for(const invalid of [null,bad,{...second,notes:{...second.notes,person:'',decision:'accept'}}]) {
  const it=C.read({...full,records:[first,invalid,third]})
  assert.equal(it.next().value,1)
  assert.throws(()=>it.next(),/第 2 份/)
  assert.throws(()=>finish(C.pack([first,invalid])),/第 2 份/)
}
assert.throws(()=>finish(C.pack([])))
assert.throws(()=>finish(C.pack(rows,1)))
assert.throws(()=>C.encode({data:'汉'.repeat(C.bytes/2)}),/过大/)
incoming[0].notes.person='更改副本'
assert.deepEqual(rows,before)
console.log('试玩交接 · 分步复演、清除全部文字与决定、仅追加不同记录、控制大小和整包拒绝损坏输入通过')
