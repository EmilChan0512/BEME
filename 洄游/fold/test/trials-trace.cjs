'use strict'
const assert=require('node:assert/strict')
const {engine,read,simulation}=require('../trials/engine.cjs')
const {TrialRun:R,TrialKit:K,TrialTrace:H,TrialTiming:T,TrialSupply:D,TrialGrowth:G,Bridge,Lab}=simulation()
assert.ok(H,'需要记录每件强化实际发生过的事实和时刻')
const plain=Function(engine.map(id=>read('../src/'+id+'.js')).join('\n')+'\nreturn {Lab,Bridge}')()
const idEvents={flare:'aimed',shock:'fringe',tether:'pullback',plate:'lowWall'}
const expected={
  anchor:['pin','protect'],frost:['cast','crack','thaw'],spring:['spring'],flare:['aimed'],
  plate:['lowWall'],shock:['fringe'],star:['cast','manualDrop','timedDrop'],tether:['tether','pullback'],
  sticky:['plant','trigger','lostBomb'],magnet:['magnet'],forge:['forge'],
}
const hp=s=>s.enemies.map(e=>[e.id,e.x,e.hp])
const count=(r,key)=>H.read(r).flatMap(row=>row.metrics).find(m=>m.key===key)?.n
function check(r) {
  const tape=R.tape(r), events=structuredClone(r.events)
  const rows=H.read(r)
  assert.deepEqual(rows.map(row=>row.id),r.plan.parts)
  assert.deepEqual(R.tape(r),tape)
  assert.deepEqual(r.events,events)
  for (const {id,metrics} of rows) {
    assert.deepEqual(metrics.map(m=>m.key),expected[id])
    for (const m of metrics) {
      assert.ok(m.label && Number.isInteger(m.n) && m.n>=0)
      const list=events.filter(e=>m.key==='manualDrop'?e.type==='drop' && e.manual:
        m.key==='timedDrop'?e.type==='drop' && !e.manual:e.type===m.key)
      assert.equal(m.n,list.length,m.key)
      assert.equal(m.at,list.at(0)?.frame??null)
      assert.equal(m.last,list.at(-1)?.frame??null)
      assert.deepEqual(m.n?r.events[m.firstEvent]:null,list[0]??null)
      assert.deepEqual(m.n?r.events[m.lastEvent]:null,list.at(-1)??null)
      if (m.n) {
        const first=R.replay(tape,m.at)
        assert.ok(count(first,m.key)>0)
        if (m.at>0) assert.equal(count(R.replay(tape,m.at-1),m.key),0)
      }
    }
  }
  assert.deepEqual(H.read(R.replay(tape)),rows)
  assert.deepEqual(R.replay(tape).events,events)
}
let runs=0
const found=new Set()
for (const wave of ['dense','sparse','charge','air','salvage']) {
  const choices=wave==='salvage'?[null,'magnet','forge']:[null,...D.all,'sticky']
  for (const id of choices) for (const swap of [false,true]) {
    const p=K.fresh(wave,id?[id]:[]),plan=swap?K.swap(p):p
    const r=R.create(plan), s=plain.Lab.create(K.config(plan))
    plain.Bridge.start(s)
    assert.ok(H.read(r).every(row=>row.metrics.every(m=>!m.n && m.at===null)))
    let low=null
    while (R.active(r)) {
      plain.Bridge.tick(s)
      R.step(r)
      assert.equal(r.s.phase,s.phase)
      assert.deepEqual(r.s.stats,s.stats)
      assert.deepEqual(hp(r.s),hp(s))
      const wall=plain.Bridge.on(s,'wall').hp
      if (id==='plate' && wall>0 && wall<=55) low??=r.frame
      assert.equal(Bridge.on(r.s,'wall').hp,wall)
    }
    assert.deepEqual(Lab.results(r.s),plain.Lab.results(s))
    assert.equal(r.frame,Math.round(s.t*60))
    assert.equal(r.events.filter(e=>e.type==='pullback').length,s.stats.pullbacks)
    assert.equal(r.events.find(e=>e.type==='lowWall')?.frame??null,low)
    if (id==='plate') assert.equal(count(r,'lowWall'),low===null?0:1)
    for (const [part,type] of Object.entries(idEvents)) {
      if (!r.events.some(e=>e.type===type)) continue
      assert.equal(id,part)
      found.add(type)
    }
    for (const e of r.events) {
      if (e.type==='aimed') assert.equal(e.power,34)
      if (e.type==='fringe') assert.ok(e.distance>e.base && e.distance<=e.radius &&
        Math.abs(e.radius-e.base-.45)<1e-8)
      if (e.type==='pullback') assert.ok(e.from-e.to>.25 && e.id!==e.other)
      if (e.type==='lowWall') assert.ok(e.hp>0 && e.hp<=55)
    }
    check(r)
    runs++
  }
}
assert.equal(runs,86)
assert.ok(found.has('aimed') && found.has('fringe') && found.has('pullback'))
const arrive=(wave,id)=>({...K.fresh(wave,[id]),tune:G.encounter(wave,1)})
const natural=R.replay(T.measure(arrive('charge','star'),18,'auto').tape)
const early=R.replay(T.measure(arrive('charge','star'),18,'oneEarly').tape)
assert.equal(count(natural,'manualDrop'),0)
assert.ok(count(natural,'timedDrop')>0)
assert.equal(count(early,'manualDrop'),early.inputs.filter(x=>x.command.type==='drop').length)
assert.ok(count(early,'manualDrop')>0)
const miss=R.replay(T.measure(arrive('charge','tether'),18,'front').tape)
assert.ok(count(miss,'tether')>0)
assert.equal(count(miss,'pullback'),0)
const ice=R.finish(R.create(K.fresh('dense',['anchor','frost'])))
assert.equal(count(ice,'protect'),ice.s.stats.anchorIce)
assert.equal(count(ice,'pin')+count(ice,'protect'),ice.s.stats.anchor)
for (const r of [ice,miss,early,natural]) check(r)
const witness=R.finish(R.create({...K.fresh('charge',['plate']),tune:{wallHP:1,ram:8}}))
assert.equal(count(witness,'lowWall'),1)
const broken=R.finish(R.create({...K.fresh('charge',['plate']),tune:{wallHP:45,ram:8}}))
assert.equal(R.outcome(broken).wall,0)
assert.equal(count(broken,'lowWall'),0,'从高于 55 直接破墙不能记作低耐久存活')
const shell=R.create(K.fresh('air',['shock']))
while (R.active(shell) && !shell.s.shots.some(q=>q.radius && q.base.k==='mortar')) R.step(shell)
assert.ok(R.active(shell))
const prev=shell.s.shots.find(q=>q.radius && q.base.k==='mortar').radius
assert.ok(R.play(shell,{type:'tune',key:'blast',value:.2}))
assert.equal(shell.s.shots.find(q=>q.radius && q.base.k==='mortar').radius,prev)
R.finish(shell)
assert.ok(shell.events.some(e=>e.type==='fringe' && e.radius===prev),'在途石弹按旧半径命中外圈')
assert.ok(shell.events.some(e=>e.type==='fringe' && Math.abs(e.radius-.65)<1e-8),'后续石弹使用新半径')
for (const e of shell.events.filter(e=>e.type==='fringe')) {
  assert.ok(e.radius===prev || Math.abs(e.radius-.65)<1e-8)
}
check(shell)
const fs=require('node:fs'),path=require('node:path')
const study=path.resolve(__dirname,'../trials/trace-study.cjs')
assert.ok(fs.existsSync(study),'强化实录需要可复跑的逐件记录')
const {results,report,output}=require(study)
const groups=results()
assert.equal(groups.length,43)
for (const {id,wave,variants} of groups) {
  assert.deepEqual(variants.map(v=>v.side),['甲','乙'])
  for (const {plan,result,rows} of variants) {
    assert.equal(plan.wave,wave)
    assert.deepEqual(plan.parts,id?[id]:[])
    assert.deepEqual(rows.map(r=>r.id),plan.parts)
    assert.equal(result.status,'finished')
  }
}
const doc=report(groups)
assert.equal(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n'),doc)
for (const word of ['待人工试玩','观测','位移','外圈','未触发','收索','第 161 帧','86 场']) assert.ok(doc.includes(word),word)
console.log('试炼场 · 86 场无观察器原内核逐帧同值，强化触发、未触发、首帧定位与在途石弹复演通过')
