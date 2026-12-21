'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
function simulate(s,seconds) {
  for(let i=0;i<seconds*60&&s.phase==='fight';i++)g.tick(s)
}
function scene(k='drum',x=0,y=7.3){
  const s=g.newRun({seed:5})
  s.enemies=[]; s.queue=[]
  g.begin(s)
  const e=g.addEnemy(s,k,x,y)
  return [s,e]
}
{
  const [s,e]=scene()
  assert(!g.release(s,1))
  simulate(s,1.05)
  assert(e.blocked && s.towers[1].hp<s.towers[1].max)
  assert(s.shots.some(p=>p.kind==='blade'))
  assert(s.units.some(p=>p.open>.45))
  assert(g.release(s,1))
  assert(!g.release(s,1))
  assert(s.shots.filter(p=>p.kind==='rod').length>=5)
  simulate(s,.6)
  assert.equal(s.towers[1].hp,0)
  assert(s.record.walls===1)
}
{
  const [s,e]=scene('wing')
  simulate(s,.8)
  assert(!e.blocked)
  assert(!g.guide(s,NaN,1))
  assert(!g.guide(s,0,33))
}
{
  const [s,e]=scene('split')
  g.hit(s,e,1000,s.towers[0],'blade')
  assert.equal(s.enemies.filter(e=>e.k==='seed').length,2)
  assert.equal(s.record.kills,1)
  g.hit(s,e,1000,s.towers[0],'blade')
  assert.equal(s.record.kills,1)
}
{
  const [s,e]=scene('king')
  assert(g.guide(s,3.3,4.1))
  simulate(s,3.15)
  assert(Math.abs(s.hero.x-3.3)<.03)
  assert(s.record.catches>0)
  assert(g.guide(s,null,null))
  simulate(s,1.5)
  assert(!s.hero.manual)
}
{
  const [s]=scene('bud',0,.45)
  g.tick(s)
  assert.equal(s.hp,17)
  assert.equal(s.breaches,1)
}
{
  const [s]=scene('king',0,.45)
  g.tick(s)
  assert.equal(s.phase,'lost')
  assert(g.retry(g.deserialize(g.serialize(s))))
}
{
  const s=g.newRun({seed:123,mode:'rush'})
  assert(g.build(s,0,3.35,'well'))
  g.begin(s)
  for(let i=0;i<8;i++){
    const e=g.addEnemy(s,'bud',.2,3.35)
    g.hit(s,e,99,s.towers[2],'dart')
  }
  assert.equal(s.towers[3].charge,8)
  assert(g.release(s,3))
  assert.equal(s.towers[3].charge,0)
  assert(!g.release(s,3))
  simulate(s,80)
  assert.equal(s.phase,'gift')
  assert.equal(s.index,1)
  const copy=g.deserialize(g.serialize(s))
  assert(copy)
  const card=g.offer(123,2,[])[0]
  assert(!g.choose(copy,'?'))
  assert(g.choose(copy,card))
  assert.deepEqual(copy.owned,[card])
  assert.equal(copy.phase,'plan')
  assert(!g.choose(copy,card))
}
console.log('射墙、追击、越墙、分裂、接锯、漏敌、回溯、回收井与跨日改装通过')
