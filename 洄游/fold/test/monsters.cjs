'use strict'
const assert=require('node:assert/strict')
const g=require('./load.cjs')
const breeds=['prism','mender','blink']
for(const k of breeds)assert.ok(g.foe[k],k+' 需要独立敌种')
for(const mode of ['rush','journey']){
  const s=g.newRun({mode,seed:1943})
  const seen=new Set(),traits=new Set()
  for(let i=0;i<s.info.total;i++){
    s.index=i;g.prepare(s)
    assert.deepEqual(s.packs,g.waveData(s))
    for(const p of s.packs){
      seen.add(p.k)
      if(p.trait)traits.add(p.trait)
      if(s.info.day===1)assert(!p.trait&&!breeds.includes(p.k))
      if(g.foe[p.k].boss)assert(s.info.final&&!p.trait)
    }
    for(const e of s.enemies){
      assert.equal(e.level,Math.min(7,s.info.day+Number(!!e.trait)))
      assert(e.speed>0&&e.bite>=0&&e.impact>0)
    }
  }
  assert(breeds.every(k=>seen.has(k)))
  assert.deepEqual([...traits].sort(),['armor','haste','resolve'])
}
function stripped(day=1){
  const s=g.newRun({mode:'rush'})
  s.towers=[];s.index=day-1;g.prepare(s);g.begin(s)
  s.enemies=[];s.queue=[]
  return s
}
{
  const a=g.addEnemy(stripped(),'drum',0,12),b=g.addEnemy(stripped(7),'drum',0,12)
  assert.equal(a.level,1);assert.equal(b.level,7)
  assert(b.speed>a.speed&&b.max>a.max&&b.bite>a.bite)
}
{
  const s=stripped(),e=g.addEnemy(s,'prism',0,11),max=e.max,shield=e.barrier
  assert(shield>12)
  const tower={stats:g.statsFor()}
  g.hit(s,e,6,tower,'bell')
  assert.equal(tower.stats.damage,12,'破盾贡献计入战报')
  assert.equal(e.barrier,shield-12);assert.equal(e.hp,max)
  g.hit(s,e,e.barrier+7,null,'blade')
  assert.equal(e.barrier,0);assert.equal(e.hp,max-7)
}
{
  const s=stripped()
  g.addEnemy(s,'mender',0,14)
  const buddy=g.addEnemy(s,'drum',1,14),far=g.addEnemy(s,'drum',-8,14)
  buddy.hp=far.hp=80
  for(let i=0;i<150;i++)g.tick(s)
  assert(buddy.hp>80&&buddy.hp<=buddy.max)
  assert.equal(far.hp,80)
}
{
  const s=stripped()
  const crystal=g.addEnemy(s,'prism',0,15)
  const max=crystal.barrier
  crystal.barrier=4
  g.addEnemy(s,'mender',1,15)
  for(let i=0;i<130;i++)g.tick(s)
  assert(crystal.barrier>4&&crystal.barrier<=max)
  crystal.barrier=0
  for(let i=0;i<130;i++)g.tick(s)
  assert.equal(crystal.barrier,0,'已破的盾不会再生')
}
for(const chilled of [false,true]){
  const s=g.newRun()
  g.begin(s);s.queue=[];s.enemies=[];s.t=1
  const e=g.addEnemy(s,'blink',0,6.88)
  if(chilled){e.slow=2;e.ice=.6}
  g.tick(s)
  assert.equal(e.blocked,chilled)
  if(!chilled)assert(e.y<6)
}
{
  const s=stripped(3)
  const add=trait=>g.addEnemy(s,'drum',0,15,'front',trait)
  const a=add('armor'),b=add('haste'),c=add('resolve')
  g.hit(s,a,10,null,'blade');g.hit(s,b,10,null,'blade')
  assert(a.hp>b.hp)
  const hp=a.hp
  g.hit(s,a,10,null,'bolt');assert.equal(a.hp,hp-10)
  c.slow=1;c.ice=.6;b.hp=1
  g.tick(s)
  assert(b.y<a.y&&c.y>a.y&&15-c.y>(15-a.y)*.4)
}
console.log('七级成长、三种变异、护盾破除、治疗范围和减速拦截通过')
{
  const s=g.newRun({mode:'rush',seed:4})
  s.index=4;g.prepare(s)
  const trio=s.enemies.filter(e=>breeds.includes(e.k))
  assert.equal(new Set(trio.map(e=>e.k)).size,3,'异种试守需要开局同时出现三个敌种')
  const first=k=>trio.find(e=>e.k===k)
  assert.equal(first('prism').lane,first('mender').lane)
  assert.notEqual(first('blink').lane,first('mender').lane)
  assert(trio.some(e=>e.trait))
  const identity=e=>[e.k,e.trait,e.lane]
  const start=trio.map(identity)
  g.risk(s)
  assert.deepEqual(s.enemies.filter(e=>breeds.includes(e.k)).map(identity),start)
  assert(s.enemies.find(e=>e.k==='prism').max>first('prism').max)
  assert.deepEqual(s.packs,g.deserialize(g.serialize(s)).packs)
  g.begin(s)
  const tape=g.openTape(s)
  while(s.phase==='fight')g.captureStep(s,tape)
  const viewer=g.openReplay(tape)
  g.seekReplay(viewer,tape.frames)
  assert.deepEqual(viewer.s.report,s.report)
  console.log('第五日异种夹击、引敌和存档回放一致')
}
