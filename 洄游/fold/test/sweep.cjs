'use strict'
// These deterministic build orders are termination and persistence checks.
// Their results do not estimate a human player's chance of winning.
const g=require('./load.cjs')
const {adapt}=require('./strategy.cjs')
const assert=require('node:assert/strict')
const n=Number(process.argv[2]||20)
const book=g.emptyBook()
const start=Date.now()
let runs=0,waves=0
const summary=[]
const gifts=Object.keys(g.gifts)
function test(seed,mode,origin,danger,inherited){
  const s=g.newRun({mode,origin,danger,seed,inherited})
  s.silent=true
  let left=29
  const log=[]
  while(['plan','gift'].includes(s.phase)){
    assert(--left>0)
    adapt(s)
    assert(s.money>=0)
    assert.equal(s.owned.length,s.info.day-1+Number(!!inherited))
    assert.equal(s.owned.length,new Set(s.owned).size)
    const raw=g.serialize(s)
    assert.equal(g.serialize(g.deserialize(raw)),raw)
    assert(g.begin(s))
    let f=0
    while(s.phase==='fight'){
      g.tick(s)
      assert(++f<=60*180,'超过单波上限 '+[mode,seed,origin,s.index].join(' '))
    }
    const report=s.report
    assert.equal(report.frames,f)
    assert.equal(report.leaks,report.impacts.length)
    assert.equal(report.lostHp,report.impacts.reduce((a,x)=>a+x.damage,0))
    assert(report.healed>=0&&report.healed<=2)
    assert(report.rows.every(t=>Number.isInteger(t.damage)&&t.damage>=0))
    log.push(report)
    const saved=g.deserialize(g.serialize(s))
    assert(saved)
    waves++
  }
  assert(['won','lost'].includes(s.phase))
  assert.equal(log.reduce((a,x)=>a+x.killed,0),s.record.kills)
  assert.equal(log.reduce((a,x)=>a+x.parts,0),s.record.parts)
  if(s.phase==='won'){
    assert(s.trialDown)
    assert.equal(s.record.repelled,mode==='journey'?28:7)
    if(mode==='journey')assert(s.record.seconds>=1800)
  }else{
    assert.equal(s.hp,0)
    assert.equal(!!g.retry(s),!danger)
  }
  assert(g.saveResult(book,s))
  assert.deepEqual(g.parseBook(JSON.stringify(book)),book)
  runs++
  return s
}
for(const mode of ['rush','journey'])for(const origin of Object.keys(g.formations)){
  const group=[]
  for(let i=0;i<n;i++)group.push(test(i+1,mode,origin,false,''))
  const wins=group.filter(s=>s.phase==='won')
  const clocks=wins.map(s=>Math.round(s.record.seconds))
  console.log([mode,origin,'通关',wins.length+'/'+n,'用时',clocks.length?[Math.min(...clocks),Math.max(...clocks)].join('–'):'—','秒'].join(' '))
  summary.push(group.length)
}
for(const origin of Object.keys(g.formations)){
  for(const [i,trait] of gifts.entries())test((0xffffffff-i*263)>>>0,'rush',origin,true,trait)
}
assert.equal(runs,summary.reduce((a,b)=>a+b,0)+gifts.length*3)
assert.equal(book.wins+book.losses,runs)
assert.equal(book.history.length,16)
console.log('结束',runs,'局',waves,'波',book.judges.length,'种终局',book.seen.length,'个模型',book.legacy.length,'种传承',Math.round((Date.now()-start)/1000)+'s')
