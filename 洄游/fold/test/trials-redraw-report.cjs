'use strict'
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const file=path.resolve(__dirname,'../trials/redraw-study.cjs')
assert.ok(fs.existsSync(file),'缺少换牌时机对照')
const {choose,compare,shifted,run,report,output,play,book,policies}=require(file)
const {TrialSupply:D,TrialGrowth:G,TrialRun:R,TrialChoice:C}=require('../trials/engine.cjs').simulation()
const result=(coreLeft,status=coreLeft?'finished':'lost')=>({coreLeft,status})
const sample=(slot,swapped,core,status)=>({slot,swapped,result:result(core,status)})
const tie=[sample(1,false,9),sample(1,true,18),sample(2,false,18),sample(2,true,12),sample(3,false,18),sample(3,true,18)]
assert.equal(choose(tie,false),tie[2])
assert.equal(choose(tie,true),tie[4])
assert.equal(choose([tie[0],tie[1]],true),tie[1])
assert.equal(choose([...tie,sample(4,false,16,'timeout')],false),null)
assert.equal(compare({status:'won',left:1},{status:'lost',left:0}),1)
assert.equal(compare({status:'lost',left:0},{status:'lost',left:0}),0)
assert.equal(compare({status:'timeout',left:18},{status:'won',left:12}),null)
assert.equal(shifted({positions:'甲乙'},{positions:'甲'}),false)
assert.equal(shifted({positions:'甲乙'},{positions:'乙'}),true)
const data=run()
assert.deepEqual(Object.keys(policies),['never','early','late','rescue'])
assert.equal(data.groups.length,12)
assert.ok(data.fights>0 && data.verified===data.fights)
assert.equal(data.groups.reduce((s,g)=>s+g.count,0),4096*6)
for (const g of data.groups) {
  assert.ok([256,3840].includes(g.count))
  for (const stats of [g.left,g.right]) {
    for (const [key,p] of Object.entries(stats.runs)) {
      assert.equal(p.won+p.lost+p.timeout,g.count)
      assert.equal(p.spent.reduce((a,b)=>a+b),g.count)
      assert.equal(p.repeat.reduce((a,b)=>a+b),g.count-p.spent[0])
      assert.ok(p.full<=p.won)
      if (key==='never') assert.equal(p.spent[0],g.count)
      if (key==='late') assert.equal(p.spent[1],0)
      if (key==='early') assert.equal(p.spent[2],0)
    }
    const used=g.count-stats.runs.rescue.spent[0]
    assert.equal(Object.values(stats.rescue).reduce((a,b)=>a+b,0),used)
    for (const pair of Object.values(stats.pairs)) {
      assert.equal(pair.better+pair.equal+pair.worse+pair.unknown,g.count)
      assert.ok(pair.changed<=pair.better+pair.worse)
    }
    assert.ok(g.stable.early<=stats.pairs.when.better)
    assert.ok(g.stable.late<=stats.pairs.when.worse)
    assert.ok(g.stable.early+g.stable.late<=stats.pairs.when.changed)
  }
}
// Independently choose from all six outcomes using the existing UI table,
// then run the selected real battle, with no reuse across seed values.
const cache=book()
const battle=j=>G.settle(j,R.finish(G.begin(j)))
for (const [seed,course,profile,policy,reverse] of [
  [4,'charge','starter','never',false],[4,'air','starter','early',true],
  [21,'charge','expanded','late',false],[68,'air','expanded','rescue',true],
  [384,'charge','starter','rescue',false],[4095,'air','starter','late',true],
]) {
  const o={...D.defaults(seed),course,profile,supply:'reroll'}
  let j=battle(G.create(o))
  function best(j) {
    const table=C.table(j,G.plan(j).wave)
    const rows=table.rows.slice(1)
    if (reverse) rows.reverse()
    const options=[0,1].flatMap(side=>rows.map(row=>({side,id:row.id,score:row.options[side].result.coreLeft})))
    return options.sort((a,b)=>b.score-a.score)[0]
  }
  while (G.phase(j)==='pick') {
    const use=policy==='early'?j.rounds.length===1:policy==='late'?j.rounds.length===2:
      policy==='rescue'&&G.canSwapHand(j)&&best(j).score<G.core(j)
    if (use) j=G.swapHand(j)
    const {id,side}=best(j)
    j=G.pick(j,id)
    j=battle(side?G.swap(j):j)
  }
  const row=play(o,policy,reverse,cache)
  assert.deepEqual(G.file(row.journey),G.file(j))
  assert.equal(row.status,G.phase(j))
  assert.equal(row.left,G.core(j))
}
for (const [key,example] of Object.entries(data.examples)) {
  const {options,paths}=example
  assert.ok(options.seed<256)
  for (const row of Object.values(paths)) {
    const j=G.restore(row.file)
    assert.equal(G.phase(j),row.status)
    assert.equal(G.core(j),row.left)
    assert.equal(j.reroll,row.spent)
  }
  if (key==='rescue') assert.equal(compare(paths.rescue,paths.never),-1)
  else {
    assert.equal(compare(paths.early,paths.late),key==='early'?1:-1)
    assert.ok(shifted(paths.early,paths.late))
  }
}
assert.throws(()=>play(D.defaults(1),'early',false,cache))
assert.throws(()=>play({...D.defaults(1),supply:'reroll'},'unknown',false,cache))
assert.equal(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n'),report(data))
console.log('一次换牌 · 24,576 组四种时机、两种同分规则，'+data.fights+' 个独立战斗逐帧复演并与实际选牌表交叉核对')
