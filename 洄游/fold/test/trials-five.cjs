'use strict'
const assert=require('node:assert/strict')
const {TrialKit:K,TrialSupply:D,TrialGrowth:G,TrialChoice:B,TrialRun:R,Heroes,TrialSetupCode:C,TrialArchive:L,TrialSession:U,TrialPair:P}=
  require('../trials/engine.cjs').simulation()
assert.equal(typeof D.arsenal,'function','需能建立携带英雄的扩展牌局')
const finish=j=>G.settle(j,R.finish(G.begin(j)))
const options=D.arsenal('smith',4)
assert.equal(C.encode(options),'F2-4-AS5-SMITH')
assert.equal(D.pool(options).length,24)
assert.equal(D.pool(D.arsenal('',1)).length,21)
assert.equal(D.pool(D.defaults(4)).length,6)
assert.equal(C.encode(G.create().options),'F1-4-AFS')
const cards=new Set()
let hands=0
for (const hero of ['',...Heroes.ids]) for (const seed of [0,4,21,72,638,4294967295]) {
  const extended=D.arsenal(hero,seed)
  for (const supply of ['free','reroll','keep',...(hero?['signature']:[])]) for (const tides of [3,5]) {
    const o={...extended,supply,tides}
    assert.deepEqual(C.decode(C.encode(o)),o)
    assert.equal(G.order(G.create(o)).length,tides)
    assert.ok(D.pool(o).every(id=>!K.parts[id].hero || K.parts[id].hero===hero))
    assert.deepEqual(D.draw({...o,course:'charge'},[]),D.draw({...o,course:'air'},[]))
    const owned=[]
    for (let i=1;i<tides;i++) {
      const hand=D.draw(o,owned)
      assert.deepEqual(D.draw(C.decode(C.encode(o)),owned),hand)
      assert.equal(hand.length,3)
      assert.equal(new Set(hand).size,3)
      assert.ok(hand.every(id=>K.legal([...owned,id],4) && !owned.includes(id)))
      hand.forEach(id=>cards.add(id))
      hands++
      if (supply==='signature' && owned.filter(id=>K.parts[id].hero).length<3) {
        assert.equal(hand.filter(id=>K.parts[id].hero).length,1)
      }
      if (supply==='reroll') {
        const next=D.draw(o,owned,true)
        assert.equal(next.length,3)
        assert.equal(new Set(next).size,3)
        const remaining=D.eligible(o,owned).filter(id=>!hand.includes(id))
        assert.equal(next.filter(id=>!hand.includes(id)).length,Math.min(3,remaining.length))
      }
      owned.push(hand[i%3])
    }
    assert.throws(()=>D.draw(o,owned))
  }
}
assert.equal(cards.size,42,'通用和每位英雄的三项专精都必须能从牌局拿到')
for (const code of ['F2-4-AS5-NONE','F2-4-AR9-SMITH','F2-4-AG3-MAGE','F2-04-AS3-MAGE','F2-4294967296-AS3-MAGE',
  'F2-1-WF5-CONSTRUCTOR','F2-1-WS5-<script>','F2-4-AS5-SMITH-N']) assert.throws(()=>C.decode(code),/组局码/)
assert.throws(()=>G.create({...options,hero:''}))
assert.throws(()=>G.create({...options,extra:true}))
assert.throws(()=>G.create({...options,pack:D.all}))
assert.throws(()=>D.draw(options,['skill_nova']))
assert.throws(()=>D.draw(options,['spring','echo']))
const saved=j=>JSON.parse(JSON.stringify(G.file(j)))
let j=G.create(C.decode('F2-4-CS5-MAGE'))
assert.equal(G.plan(j).hero,'mage')
assert.equal(G.plan(j).v,2)
assert.equal(G.order(j)[0],'dense')
assert.equal(G.order(j)[1],'charge')
assert.equal(G.order(j)[2],'air')
const fourth=G.order(j)[3],fifth=G.order(j)[4]
assert.notEqual(fourth,fifth)
for (let i=0;i<5;i++) {
  assert.equal(G.phase(j),'deploy')
  j=G.rally(j,i*.25,4.5)
  assert.deepEqual(G.plan(j).post,{x:i*.25,y:4.5})
  assert.deepEqual(G.restore(saved(j)),j)
  const r=G.begin(j)
  assert.ok(R.play(r,{type:'rally',x:-.5,y:4.75}))
  j=G.settle(j,R.finish(r))
  assert.equal(j.rounds.length,i+1)
  const retry=G.retry(j)
  assert.deepEqual(G.plan(retry),j.rounds.at(-1).tape.plan)
  assert.deepEqual(G.restore(saved(j)),j)
  if (i===4) break
  assert.equal(G.phase(j),'pick','应能到达第 '+(i+1)+' 手')
  const hand=G.hand(j)
  assert.deepEqual(G.hand(B.snapshot(j,i+1)),hand)
  const take=hand.find(id=>id==='bond'||id==='frost')||hand.find(id=>K.parts[id].hero)||hand[0]
  const after=G.pick(j,take)
  assert.deepEqual(G.rechoose(after),j)
  const table=B.table(j,G.plan(j).wave)
  const picked=table.rows.find(row=>row.id===take).options[0]
  assert.deepEqual(picked.plan,G.plan(after),'机器对照不能漏掉驻点和英雄')
  assert.deepEqual(picked.result,R.outcome(R.finish(G.begin(after))))
  j=after
}
assert.equal(j.picks.length,4)
assert.deepEqual(G.restore(saved(j)),j)
assert.deepEqual(G.plan(G.retry(j)),j.rounds[4].tape.plan)
const log=L.capture({...U.fresh(),growth:{journey:j,run:null}})
assert.ok(L.valid(log))
assert.deepEqual(L.load(log).growth.journey,j)
for (let n=1;n<=4;n++) {
  const before=B.snapshot(j,n)
  assert.equal(G.phase(before),'pick')
  assert.ok(G.hand(before).includes(j.picks[n-1]))
  assert.deepEqual(G.plan(before).post,j.rounds[n].tape.plan.post)
}
assert.equal(P.compare(log,log,4,4).left.context.pick,K.parts[j.picks.at(-1)].name)
for (const change of [f=>f.options.hero='oath',f=>f.rounds[1].plan.hero='guard',f=>f.post.x=66,
  f=>f.rounds[2].core=1,f=>f.options.tides=3,f=>f.picks[0]='skill_brace',f=>f.rounds.push(f.rounds.at(-1))]) {
  const data=saved(j)
  change(data)
  assert.throws(()=>G.restore(data))
}
const first=finish(G.create(C.decode('F2-1-WK5-FROST')))
const take=G.hand(first)[0], kept=D.keepable(first.options,take)[0]
const second=finish(G.pick(first,take,kept))
assert.ok(G.hand(second).includes(kept))
const third=finish(G.pick(second,kept))
assert.ok(!G.hand(third).includes(kept))
assert.deepEqual(G.restore(saved(third)),third)
let end=G.create(C.decode('F2-4-CR5-MAGE'))
for (let n=1;n<=4;n++) {
  end=finish(end)
  if (n===4) end=G.swapHand(end)
  const hand=G.hand(end)
  end=G.pick(end,hand[0])
}
assert.equal(end.reroll,4)
assert.deepEqual(G.restore(saved(end)),end)
assert.equal(G.hand(B.snapshot(end,4)).length,3)
console.log('新牌局 · '+hands+' 手，42 张牌可达，五潮四选、途中驻点、留牌、第四手换牌、对照与记录复验')
