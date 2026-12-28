'use strict'
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {TrialHeroes:H,TrialKit:K,TrialGrowth:G,TrialRun:R,TrialSetupCode:C,Lab,Heroes}=require('../trials/engine.cjs').simulation()
const entry=path.resolve(__dirname,'../trials/heroes-study.cjs')
assert.ok(fs.existsSync(entry),'应能复算英雄、单项专精、驻点和五潮开局')
const {study,report,output}=require(entry)
const data=study()
const roster=['',...Heroes.ids]
const totals={less:0,same:0,more:0,silent:0}
assert.deepEqual(data.waves.map(row=>row.wave),['dense','charge','air','escort','siege'])
for (const {wave,rows} of data.waves) {
  assert.deepEqual(rows.map(r=>r.hero),roster)
  for (const {hero,leaks,cards} of rows) {
    let p=K.withHero(K.fresh(wave),hero)
    if (hero) p=K.rally(p,0,5)
    assert.equal(leaks,Lab.measure(K.config(p)).leaks)
    assert.deepEqual(cards.map(c=>c.id),H.list(hero))
    for (const card of cards) {
      const live=R.finish(R.create(K.equip(p,card.id)))
      const key=K.parts[card.id].skill
      assert.equal(card.leaks,R.outcome(live).leaks)
      assert.equal(card.casts,live.s.stats.heroCasts[key])
      assert.equal(card.starts,live.s.stats.heroStarts[key])
      totals[card.leaks===leaks?'same':card.leaks<leaks?'less':'more']++
      if (!card.casts) totals.silent++
    }
  }
}
assert.deepEqual(data.totals,totals)
assert.equal(totals.less+totals.same+totals.more,105)
assert.ok(totals.more && totals.less && totals.same && totals.silent)
assert.deepEqual(data.posts.map(r=>r.x),[-2.25,-2,-1.75,-.25,0,.25,1.75,2,2.25])
for (const {x,withCard,without} of data.posts) {
  const p=K.rally(K.withHero(K.fresh('charge'),'ranger'),x,5)
  assert.equal(without.leaks,Lab.measure(K.config(p)).leaks)
  assert.equal(withCard.leaks,Lab.measure(K.config(K.equip(p,'skill_finish'))).leaks)
}
assert.deepEqual(data.first.map(r=>r.hero),roster)
for (const {hero,code,hand} of data.first) {
  let j=G.create(C.decode(code))
  if (hero) j=G.rally(j,0,5)
  const play=t=>G.settle(t,R.finish(G.begin(t)))
  j=play(j)
  assert.equal(G.core(j),18)
  assert.deepEqual(hand.map(v=>v.id),G.hand(j))
  for (const {id,sides} of hand) {
    const d=G.pick(j,id)
    assert.deepEqual(sides,[G.core(play(d)),G.core(play(G.swap(d)))])
  }
}
assert.ok(data.routes.some(r=>r.phase==='lost') && data.routes.some(r=>r.core===18))
for (const {code,picks,cores,phase} of data.routes) {
  let j=G.create(C.decode(code))
  for (const id of [...picks,null]) {
    j=G.settle(j,R.finish(G.begin(j)))
    if (id) j=G.pick(j,id)
  }
  assert.equal(G.phase(j),phase)
  assert.deepEqual(j.rounds.map(r=>r.result.coreLeft),cores)
}
const text=report(data)
assert.equal(fs.readFileSync(output,'utf8').replaceAll('\r\n','\n'),text)
assert.doesNotMatch(text,/undefined|NaN/)
console.log('英雄观测 · 五组来敌、105 项单件对照、九处驻点、八种首手与完整五潮复算通过')
