'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const source = fs.readFileSync(path.join(__dirname, '../src/content.js'), 'utf8')
const { schedule, chapters, seeded, formations, judgeTypes, trialInfo, enemies, days, runInfo } =
  Function(source + '\nreturn {schedule,chapters,seeded,formations,judgeTypes,trialInfo,enemies,days,runInfo}')()

for (const mode of ['journey','rush']) {
  const total = mode === 'journey' ? 28 : 7
  let time = 0
  const seen = new Set()
  for (let i = 0; i < total; i++) {
    const r = runInfo(mode,i)
    assert.equal(r.day, 1 + Math.floor(i / (total / 7)))
    assert.equal(r.final, i === total-1)
    assert.equal(r.night, (i+1) % (total/7) === 0)
    const deck = schedule(5701,mode,i)
    assert.deepEqual(deck,schedule(5701,mode,i),'同一局可重现')
    assert(deck.length>=4)
    assert.equal(deck[0].at,0)
    assert(!deck.some((wave,j)=>j && wave.at < deck[j-1].at))
    time += deck.at(-1).at
    for(const pack of deck){
      assert(Number.isFinite(pack.at) && pack.at >= 0)
      assert(Object.hasOwn(enemies,pack.k))
      assert(Number.isInteger(pack.n) && pack.n>0)
      assert(Math.abs(pack.x)<=4.25)
      seen.add(pack.k)
    }
    const boss = deck.filter(d=>enemies[d.k].boss)
    assert.equal(boss.length,r.final?1:0)
    if(r.final)assert.equal(boss[0].k,trialInfo(5701).boss)
  }
  if(mode==='journey')assert(time>=1800,'标准七日的实际来敌时间至少三十分钟')
  else assert(time>=100&&time<420)
  assert(seen.size>=9)
  assert.notDeepEqual(schedule(5701,mode,total-1),schedule(5702,mode,total-1))
  console.log(mode,total,'阵',time,'秒',seen.size,'种敌人')
}
assert.equal(days.length,7)
assert.equal(chapters.length,28)
assert.equal(new Set(Array.from({length:120},(_,i)=>trialInfo(i+1).boss)).size,3)
assert.equal(seeded(77)(),seeded(77)())
assert.equal(Object.keys(formations).length,3)
console.log('战役生成检查通过')
for(const mode of ['rush','journey']){
  for(let i=0;i<(mode==='rush'?7:28);i++){
    const r=runInfo(mode,i)
    const events=schedule(317,mode,i).filter(p=>p.flank)
    if(r.day>=2&&r.day<=5)assert(events.length>=2)
    if(i===0||r.day>5)assert.equal(events.length,0)
    for(const a of events)assert(a.y>7.25&&a.y<=11&&a.at>3&&a.at<r.seconds-1)
  }
}
console.log('第一波安全区、侧袭方向与时机通过')
