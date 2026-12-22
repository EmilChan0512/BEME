'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
for(const mode of ['rush','journey']){
  const s=g.newRun({seed:41,mode})
  assert(!s.packs.some(p=>p.k==='siege'))
  s.index=g.runInfo(mode,0).perDay
  g.prepare(s)
  const pack=s.packs.find(p=>p.k==='siege')
  assert(pack&&pack.lane,'第二日出现可预判方位的远程敌人')
  assert(g.risk(s))
  assert.deepEqual(s.packs.find(p=>p.k==='siege'),pack)
}
for(const [x,y] of [[0,1],[0,-1],[1,0],[-1,0]]){
  for(const defence of ['empty','wall','kill']){
    const s=g.newRun()
    while(s.towers.length)g.sell(s,0)
    if(defence==='wall')assert(g.build(s,6*x,6*y,'wall'))
    s.enemies=[];s.queue=[]
    g.begin(s)
    const e=g.addEnemy(s,'siege',x*12,y*12)
    for(let i=0;i<160;i++)g.tick(s)
    assert(e.windup>0&&Math.hypot(e.x,e.y)>10)
    assert.equal(s.hp,18)
    if(defence==='kill')g.hit(s,e,999,null,'pilot')
    for(let i=0;i<250;i++)g.tick(s)
    if(defence==='empty'){
      assert.equal(s.hp,16)
      assert.equal(s.impacts.length,1)
      assert.equal(s.impacts[0].lane,e.lane)
      assert(Math.hypot(e.x,e.y)>7)
    }else {
      assert.equal(s.hp,18)
      if(defence==='wall')assert(s.towers[0].hp<s.towers[0].max)
    }
  }
}
console.log('投矛预告、四面蓄力、击杀中止、折墙代挡与远程伤害归因通过')
