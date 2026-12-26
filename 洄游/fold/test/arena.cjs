'use strict'
// node test/arena.cjs
const assert=require('node:assert/strict')
const {L,B,P,H}=require('./hero-bench.cjs').load()
function battle(edit=()=>{}){
 const c=L.pileDefaults('heroes')
 c.heroes.id=''
 c.muted.rail=true
 edit(c)
 assert(L.valid(c))
 const s=L.create(c)
 B.start(s)
 return s
}

// Stop the leading unit at successive points on both ramps, the crest,
// the straight and the merge. The follower must pass without clipping it.
for(const lane of [0,1])for(let at=2;at<=12;at++){
 const s=battle()
 s.queue=[]
 B.on(s,'wall').hp=0
 const spawn=run=>{
  const e=B.spawn(s,'bud',false,lane)
  e.run=run;e.file=0;B.locate(s,e)
  return e
 }
 const a=spawn(at),b=spawn(at-1.8)
 a.stun=10
 for(let i=0;i<270&&b.run<a.run+.6;i++){
  B.tick(s)
  assert(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r,'body overlap on '+lane+' at '+at)
 }
 assert(a.run===at&&b.run>=at+.6,'blocked on '+lane+' at '+at)
}

// With a solid wall, arrivals on both paths must attack the same defense.
for(const lane of [0,1]){
 const s=battle()
 s.queue=[]
 const wall=B.on(s,'wall'),e=B.spawn(s,'bud',false,lane)
 let peak=0
 for(let frame=0;frame<600;frame++){
  B.tick(s)
  peak=Math.max(peak,e.y)
  assert(e.x<wall.x&&e.hp)
 }
 assert.equal(peak>10,!!lane)
 assert(e.lane===0&&wall.hp<wall.max)
}

const stress=battle(c=>{c.count=120;c.spacing=.05;c.guest=''})
assert.deepEqual(new Set(stress.queue.map(q=>q.lane)),new Set([0,1]))
assert(stress.field.half>P.field.half&&stress.field.lanes[0].length>P.field.lanes[0].length)
while(stress.phase==='fight'&&stress.t<90)B.tick(stress)
const result=L.results(stress)
assert.equal(result.kills+result.escaped,120)
assert.deepEqual(result,L.measure(stress.lab))
assert(battle(c=>{c.enemy='wing';c.guest=''}).queue.every(q=>!q.lane))
const setup=L.pileDefaults('heroes')
Object.assign(setup.heroes,{x:-4.25,y:12})
P.place(setup,'rail',2)
assert(L.valid(JSON.parse(JSON.stringify(setup))))
const stage=L.create(setup)
assert.equal(B.on(stage,'rail').y,stage.field.pads[2].y)
assert(H.order(stage,9.8,5))
for(const scene of Object.keys(P.scenes))if(scene!=='heroes'){
 const c=L.pileDefaults(scene)
 assert.equal(L.create(c).field,P.field)
 assert(!H.valid(setup.heroes,scene))
}
console.log('双路 22 处绕行、合流攻墙、120 只密集波、飞行、驻点和塔位存档通过')
