'use strict'
const assert=require('node:assert/strict')
const {B,E,G}=require('./voyage.cjs')
const tick=(s,n=1)=>{while(n--)B.tick(s)}
const close=(actual,expected)=>assert(Math.abs(actual-expected)<.001,actual+' != '+expected)
function testStage(kind,skills={},perks=[],map='mine'){
 const s=B.create(map)
 s.run={skills,perks,weather:'calm',step:'battle',rewinds:3}
 s.money=50
 if(kind!=='hero'&&kind!=='pod')assert(B.build(s,kind==='wall'?'back':'south',kind))
 B.start(s);s.queue=[]
 if(kind!=='hero')s.hero.cd=999
 if(kind!=='pod')B.on(s,'nest').cd=999
 return s
}
function enemy(s,y,x=.33,k='ram'){
 const e=B.spawn(s,k,false)
 Object.assign(e,{x,y,hp:5000,max:5000,speed:0})
 return e
}
{
 const s=testStage('rail',{},['tempo']),t=B.on(s,'south')
 s.origin='forge'
 Object.assign(s.hero,{x:t.x,y:t.y,z:t.z})
 assert(B.forgeCovers(s,t))
 close(B.attackRate(s,t),1.28*1.24)
 assert(!B.forgeCovers(s,B.on(s,'nest')))
 assert(!B.forgeCovers(s,t,{...s.hero,z:t.z+3}))
 s.hero.x+=3.61
 assert(!B.forgeCovers(s,t))
 close(B.attackRate(s,t),1.24)
}
for(const k of ['rail','bell','saw','mortar','hero','pod']){
 const skills={[k+'Power']:2,[k+'Rate']:2,[k+'Range']:2,allPower:1,allRate:1}
 const s=testStage(k,skills)
 const t=k==='hero'?s.hero:B.on(s,k==='pod'?'nest':'south')
 close(B.reach(t,s),B.reach(t)+G.value(s,k+'Range'))
 const pos=k==='mortar'?8:4
 const e=enemy(s,pos)
 tick(s,120)
 assert(t.damage>0,k+' 未命中')
 const base=testStage(k)
 const b=k==='hero'?base.hero:B.on(base,k==='pod'?'nest':'south')
 enemy(base,pos)
 tick(base,120)
 assert(t.damage>b.damage,k+' 伤害强化无效')
 assert(B.attackRate(s,t)>B.attackRate(base,b))
}
{
 const s=testStage('saw',{sawWidth:4},['coldBlade','twinBlade'])
 const a=enemy(s,5),b=enemy(s,7),fly=enemy(s,5,1,'wing')
 tick(s)
 assert.equal(s.shots.length,6)
 tick(s,35)
 assert(a.slow>0&&b.hp<b.max)
 const low=a.hp
 tick(s,32)
 assert(a.hp<low&&fly.hp===fly.max)
 assert(s.stats.procs.twinBlade&&s.stats.procs.coldBlade)
 assert(B.retry(s));assert.equal(s.shots.length,0)
}
{
 const s=testStage('mortar',{mortarBlast:4},['quake','aftershock'])
 const near=enemy(s,4),a=enemy(s,9),b=enemy(s,9,2.55),fly=enemy(s,9,1,'wing')
 tick(s,10)
 assert.equal(a.hp,a.max)
 assert.equal(s.shots[0].kind,'shell')
 tick(s,40)
 assert(a.hp<a.max&&b.hp<b.max&&a.stun>0)
 const low=a.hp
 tick(s,42)
 assert(a.hp<low&&near.hp===near.max&&fly.hp===fly.max)
 assert(s.stats.procs.quake&&s.stats.procs.aftershock)
}
{
 const s=testStage('wall',{wallLife:2,wallGuard:2})
 const w=B.on(s,'back')
 assert.equal(w.hp,148)
 const e=enemy(s,4.88,0)
 tick(s,60)
 close(w.hp,148-32*.84)
}
{
 const s=testStage('bell',{bellSlow:2})
 const e=enemy(s,4)
 tick(s);close(e.slow,1.68)
}
{
 const s=testStage('hero',{heroMove:3})
 assert(B.moveHero(s,{x:0,y:0,z:0}))
 close(s.hero.cd,.41)
}
{
 const s=testStage('rail',{railWidth:4,allHeavy:2})
 const a=enemy(s,4),b=enemy(s,6,1.12)
 tick(s)
 close(a.max-a.hp,20*1.32*1.1)
 assert(b.hp<b.max)
}
{
 const s=testStage('pod',{podFinish:2,allLight:1})
 const e=enemy(s,3,-2,'bud');e.hp=1000
 tick(s);close(1000-e.hp,8*1.28*1.05)
}
{
 const s=testStage('rail',{allAir:2})
 const e=enemy(s,5,.33,'wing');tick(s);close(e.max-e.hp,22*1.14)
}
{
 const s=testStage('rail',{wellRange:2,wellVulnerable:2},[],'valley')
 const e=enemy(s,6.1,0)
 tick(s);close(e.max-e.hp,20*1.32*1.16)
 e.hp=1;B.on(s,'south').cd=0;tick(s)
 assert.equal(s.stats.scrap,3)
}
{
 const s=testStage('wall',{wallCrash:2,dropPower:2,dropRange:4,dropStun:2})
 const w=B.on(s,'back')
 Object.assign(w,{y:6.3})
 const e=enemy(s,9,0,'drum');e.upper=true;e.z=3
 const b=enemy(s,11.78,0)
 B.cut(s);tick(s,37)
 assert(b.hp<b.max&&b.stun>1.3)
 close(e.max-e.hp,42*1.2)
 close(w.max-w.hp,77*.76)
}
for(const [k,normal,rare] of [['saw','coldBlade','twinBlade'],['mortar','quake','aftershock']]){
 let s=E.start(0,'arc')
 B.build(s,'south',k)
 for(const id of [normal,rare]){
  while(s.phase==='plan'){
   B.start(s);s.queue=[];B.tick(s)
   if(!B.next(s))break
  }
  assert(E.finish(s))
  if(!E.offers(s).includes(id))E.flip(s)
  assert(E.pick(s,id),id)
  assert(E.trade(s,'supply'))
  s=E.restore(E.pack(s));assert(s)
  if(id===normal){
   Object.assign(s.run.skills,{campParts:1,campHeal:1})
   s.hp=8
   const next=E.travel(s,'delta')
   assert.equal(next.money,s.money+15+2);assert.equal(next.hp,9)
   s=next;assert(B.build(s,'right',k))
  }
 }
}
console.log('两种新塔、四件专属改装、各类战斗与入场属性效果通过')
