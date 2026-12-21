'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
function armed(){
  const s=g.newRun()
  s.enemies=[];s.queue=[]
  for(const t of s.towers)if(t.k!=='wall')t.disable=2
  g.begin(s)
  s.t=1
  return s
}
{
  const s=armed(),w=s.towers[1]
  assert.equal(g.release(s,1,{x:NaN,y:3}),false)
  assert.equal(g.release(s,1,{x:w.x,y:w.y}),false)
  assert.equal(w.hp,w.max)
  assert.equal(s.record.walls,0)
}
{
  const s=armed(),w=s.towers[1]
  w.hp=w.max*.52
  const aim={x:4,y:4}
  assert(g.release(s,1,aim))
  const rods=s.shots.filter(q=>q.kind==='rod')
  assert.equal(rods.length,7)
  for(const q of rods){
    const t=(aim.x-q.x)/q.dx
    assert(t>0&&t<q.ttl)
    assert(Math.abs(q.y+t*q.dy-aim.y)<1e-6)
    assert(Math.abs(Math.hypot(q.dx,q.dy)-10)<1e-6)
  }
  assert(!g.release(s,1,aim))
  assert.equal(s.record.walls,1)
}
{
  const s=armed(),t=s.towers[1]
  const target={x:4,y:5.1}
  const e=g.addEnemy(s,'drum',target.x,target.y)
  e.stun=1
  assert(g.release(s,1,target))
  for(let i=0;i<45;i++)g.tick(s)
  assert(e.hp<=0)
  assert.equal(t.stats.kills,1)
  assert.equal(s.record.walls,1)
}
{
  const s=armed(),t=s.towers[1]
  const e=g.addEnemy(s,'drum',4,5.1)
  e.stun=1
  assert(g.release(s,1))
  assert.equal(s.shots.length,9)
  assert(s.shots.every(q=>q.dy===10))
  for(let i=0;i<45;i++)g.tick(s)
  assert.equal(t.stats.damage,0)
}
console.log('折墙散射、拖动集火、残余弹药、无效点和锁定方向通过')
