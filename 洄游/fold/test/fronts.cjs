'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
const points=[[0,1,'front'],[-1,0,'left'],[0,-1,'back'],[1,0,'right']]
for(const [x,y,side] of points){
  const s=g.newRun()
  assert(g.room(s,12*x,12*y,'rail'),'外圈应可建造 '+side)
  assert(!g.room(s,15*x,15*y,'rail'))
  assert(g.station(s,13*x,13*y))
  assert(g.build(s,10*x,10*y,'wall'))
  assert(!g.room(s,10*x+1.8*y,10*y-1.8*x,'rail'),'墙的长边随朝向旋转')
  assert(g.room(s,8*x,8*y,'rail'))
  assert(g.deserialize(g.serialize(s)))
  s.enemies=[];s.queue=[]
  g.begin(s)
  const e=g.addEnemy(s,'drum',x*12,y*12)
  assert(g.guide(s,x*6,y*6))
  for(let i=0;i<100;i++)g.tick(s)
  assert.equal(e.lane,side)
  assert(e.blocked,'这面墙应截住滚筒 '+side)
  assert(g.release(s,3))
  assert(s.shots.filter(p=>p.kind==='rod').every(p=>p.dx*x+p.dy*y>9))
  e.push=.6
  const d=Math.hypot(e.x,e.y)
  g.tick(s)
  assert(Math.hypot(e.x,e.y)>d,'击退应远离浮核')
}
for(const mode of ['rush','journey']){
  for(const seed of [3,29,88,307]){
    const s=g.newRun({mode,seed})
    assert(new Set(s.enemies.map(e=>e.lane)).size>=2,'开局同时出现两面来敌')
    assert(s.enemies.every(e=>Math.hypot(e.x,e.y)>14))
    assert(g.layout(s).cap>=10)
    s.index=s.info.total-1
    g.prepare(s)
    assert.equal(new Set(s.packs.filter(p=>p.k!=='husk').map(p=>p.lane)).size,4)
    assert.deepEqual(s.packs,g.deserialize(g.serialize(s)).packs)
    const tail=s.packs.filter(p=>p.at===s.info.seconds)
    assert(new Set(tail.map(p=>p.lane)).size>=3,'审判者和护卫分头来袭')
    s.money=300
    while(g.expand(s)){}
    const cap=g.layout(s).cap
    assert(cap>=24)
    for(const [x,y] of points)for(const r of [3,5,7,9,11,13]){
      for(const d of [-2,2])g.build(s,x*r+y*d,y*r-x*d,'rail')
    }
    assert.equal(s.towers.length,cap)
    assert(g.deserialize(g.serialize(s)))
  }
}
{
  const s=g.newRun({mode:'journey'})
  s.enemies=[];s.queue=[]
  g.begin(s)
  for(const x of [-1,1])for(let i=0;i<6;i++)g.hit(s,g.addEnemy(s,'bud',9*x,0),99,s.towers[0],'blade')
  for(let i=0;i<70;i++)g.tick(s)
  assert.equal(s.report.intercept,2)
  assert.equal(s.money,8+s.report.parts)
  assert(g.deserialize(g.serialize(s)))
}
{
  const old=JSON.parse(g.serialize(g.newRun()))
  delete old.arena
  const s=g.deserialize(JSON.stringify(old))
  assert(s&&!g.room(s,0,-7,'rail')&&s.enemies.every(e=>e.y>10))
}
console.log('四向行军、拦截、反击、驻守、外圈战利品、扩建、夹击与旧存档通过')
