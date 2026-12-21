'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
for(const mode of ['journey','rush']){
  for(const seed of [0,1,2,314,8746552]){
    const eggs=[]
    for(let index=0;index<(mode==='rush'?7:28);index++){
      const r=g.runInfo(mode,index)
      const h=g.schedule(seed,mode,index).filter(p=>p.k==='husk')
      if(r.day===1)assert.equal(h.length,0)
      for(const a of h){
        assert(a.at>4&&a.at<r.seconds-4)
        assert(Math.abs(a.x)<5&&a.y<=6.1&&a.y>=4)
        eggs.push(a)
      }
    }
    assert(eggs.length>=4)
  }
}
{
  const s=g.newRun({mode:'rush',seed:4})
  s.index=1
  g.prepare(s)
  const p=s.queue.find(p=>p.k==='husk')
  assert(g.build(s,p.x,p.y,'bell'))
  g.begin(s)
  const site=s.queue.find(p=>p.k==='husk')
  assert(Math.hypot(site.x-p.x,site.y-p.y)>1.45,'眠茧应寻找没有建筑的落点')
  assert(Math.sign(site.x)===Math.sign(p.x))
  assert(Math.abs(site.x)<=5.35)
}
function event(){
  const s=g.newRun({mode:'rush',seed:4})
  s.index=1
  g.prepare(s)
  g.begin(s)
  const p=s.queue.find(p=>p.k==='husk')
  assert(p)
  s.enemies=[]
  s.queue=[{...p,at:g.dt}]
  g.tick(s)
  assert.equal(s.husks.length,1)
  assert(s.record.seen.includes('husk'))
  return s
}
{
  const s=event()
  const {x,y}=s.husks[0]
  assert(g.guide(s,x,y))
  const n=s.units.length
  for(let i=0;i<145&&s.husks.length;i++)g.tick(s)
  assert.equal(s.husks.length,0)
  assert.equal(s.record.tamed,1)
  assert.equal(s.units.length,n+1)
  assert.equal(s.enemies.length,0)
  assert(Number.isFinite(s.units.at(-1).x))
  for(let i=0;i<95;i++)g.tick(s)
  assert.equal(s.phase,'gift')
  assert.equal(s.report.tamed,1)
  assert.equal(s.units.length,n)
  const copy=g.deserialize(g.serialize(s))
  assert(copy&&copy.record.tamed===1)
}
{
  const s=event()
  for(let i=0;i<255&&s.husks.length;i++)g.tick(s)
  assert.equal(s.husks.length,0)
  assert.equal(s.record.tamed,0)
  assert(s.enemies.length>=3)
  assert.equal(s.phase,'fight')
  assert(s.enemies.every(e=>e.k==='seed'||e.k==='bud'))
  for(let i=0;i<2100&&s.phase==='fight';i++)g.tick(s)
  assert.notEqual(s.phase,'fight')
}
console.log('眠茧定时出现、接管收养、孵出幼芽、战后离场、跨波记录通过')
