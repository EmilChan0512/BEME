'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
function setup(path=0){
  const s=g.newRun()
  while(s.towers.length)g.sell(s,0)
  assert(g.build(s,0,-2.8,'mortar'),'可在后排建抛石台')
  if(path){
    assert(g.upgrade(s,0))
    assert(g.upgrade(s,0,path))
  }
  assert(g.deserialize(g.serialize(s)))
  s.queue=[];s.enemies=[]
  assert(g.begin(s))
  return s
}
{
  const s=setup()
  g.addEnemy(s,'wing',0,7)
  g.addEnemy(s,'drum',0,-5)
  g.addEnemy(s,'drum',0,15)
  for(let j=0;j<30;j++)g.tick(s)
  assert(!s.shots.some(q=>q.kind==='shell'),'不打空中目标、近处和射程外')
}
for(const path of [0,1,2]){
  const s=setup(path)
  const far=g.addEnemy(s,'drum',0,7)
  const fliers=g.addEnemy(s,'wing',.1,7)
  const pack=g.addEnemy(s,'drum',.48,7)
  const isolated=g.addEnemy(s,'drum',-6.5,-2.5)
  g.tick(s)
  assert(s.shots.some(q=>q.kind==='shell'))
  assert.equal(far.hp,far.max,'弹丸需要飞行时间')
  for(let i=0;i<62;i++)g.tick(s)
  assert(far.hp<far.max&&pack.hp<pack.max)
  assert.equal(isolated.hp,isolated.max,'瞄准更密集的队伍')
  assert.equal(fliers.hp,fliers.max)
  if(path===1)assert(far.stun>0)
  if(path===2)assert(s.shots.some(q=>q.kind==='shell'&&q.secondary),'落地再分裂')
}
console.log('后排抛射、内圈盲区、对地群伤、重砸和二次爆裂通过')
