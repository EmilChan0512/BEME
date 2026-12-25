'use strict'
const assert=require('node:assert/strict')
const {B,F}=require('./voyage.cjs')
const {tick}=require('./fortune.cjs')
function unit(k){
 const s=B.create('mine'),[,id,mod]=F.evolutions[k]
 s.run={skills:{[id]:3},perks:[mod],weather:'calm'}
 assert(!F.evolved(s,k))
 s.run.skills[id]++
 assert(F.evolved(s,k))
 s.run.perks=[]
 assert(!F.evolved(s,k))
 s.run.perks=[mod]
 const pad=k==='wall'?'back':k==='pod'?'nest':'south'
 if(k!=='pod')assert(B.build(s,pad,k))
 B.start(s);s.queue=[];s.hero.cd=999
 if(k!=='pod')B.on(s,'nest').cd=999
 const t=B.on(s,pad)
 function add(x,y){
  const e=B.spawn(s,'bud',false)
  Object.assign(e,{x,y,speed:0,hp:500,max:500})
  return e
 }
 return {s,t,add}
}
{
 const {s,t,add}=unit('saw')
 t.cd=900
 const e=add(t.x+2.95,t.y)
 tick(s,1)
 assert(e.hp<500,'环锯独立于普通攻击')
}
{
 const {s,t,add}=unit('bell')
 const e=add(0,5)
 tick(s,1);assert(e.stun<=0)
 t.cd=0;tick(s,1);assert(e.stun<=0)
 t.cd=0;tick(s,1);assert(e.stun===2&&e.frozen>s.t)
}
{
 const {s,add}=unit('mortar')
 const e=add(0,10)
 tick(s,1)
 assert.equal(s.shots.filter(a=>a.fragment).length,3)
 tick(s,90)
 assert.equal(s.shots.length,0)
 assert(Math.abs(e.hp-(500-36*(1+.7+3*.45)))<.001,'主炮、余震和三颗小陨石')
}
{
 const {s,t,add}=unit('wall')
 const e=add(0,6)
 tick(s,1);assert.equal(e.hp,475)
 t.hp=0;tick(s,80);assert.equal(e.hp,475)
}
{
 const {s,add}=unit('rail')
 const targets=[add(0,4),add(3,6),add(-3,6)]
 tick(s,1);assert(targets.every(e=>e.hp<500))
}
{
 const {s,t,add}=unit('pod')
 const e=add(-2,3),p=add(-6,10)
 p.markUntil=5
 for(let i=0;i<4;i++){t.cd=0;tick(s,1)}
 assert(e.hp<450&&p.hp<500&&!p.markUntil)
}
console.log('六条隐藏进化配方、触发条件与攻击效果通过')
