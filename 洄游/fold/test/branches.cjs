'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const modules=['content','bridge/terrain','bridge/growth','bridge/fortune','bridge/rules','bridge/voyage','bridge/branches','bridge/heroes','bridge/pile','bridge/physics','bridge/magic','bridge/lab']
const [B,L,P]=Function(modules.map(n=>fs.readFileSync(path.join(__dirname,'../src/'+n+'.js'),'utf8')).join('\n')+';return [Bridge,Lab,Pile]')()
const cases={rail:['anchor','tether'],bell:['gather','hammer'],saw:['rotor','bounce'],mortar:['sticky','pit'],pod:['seed','arcnet'],wall:['spring','echo'],well:['magnet','forge']}
const failures=[]
for(const [tower,ids] of Object.entries(cases))for(const id of ids){
 assert(Object.hasOwn(P.scenes,id),id+' preset')
 const c=L.pileDefaults(id)
 assert(L.valid(c),id)
 assert.equal(c.tower,tower)
 assert.equal(c.branches[tower],id)
 const r=L.measure(c)
 console.log(id,r[id],r.kills,r.escaped,Number(r.elapsed.toFixed(2)))
 if(!r[id]||r.elapsed>=180)failures.push(id)
 assert.deepEqual(r,L.measure(JSON.parse(JSON.stringify(c))))
 if(id==='anchor')assert(r.anchorIce&&r.shatters&&r.blastHits)
 if(id==='tether')assert(r.pullbacks>0&&r.tether>=5)
 if(id==='gather')assert(r.collisions>0&&r.blastHits)
 if(id==='hammer')assert(r.slams>0)
 if(id==='rotor')assert(r.rotorHits>r.rotor&&r.rotor>r.shots)
 if(id==='bounce')assert(r.longestBounce>=3&&r.longestBounce<=c.tuning.bounce)
 if(id==='sticky')assert(r.planted>=r.sticky&&r.trapHits>=r.sticky&&r.spring>0)
 if(id==='pit')assert(r.pit<45&&r.pitTime<14)
 if(id==='seed')assert(r.kills&&r.seed)
 if(id==='arcnet')assert(r.netDamage>0&&r.kills>=10)
 if(id==='spring')assert(r.spring>2&&r.collisions>r.spring)
 if(id==='echo'){
  const s=L.create(c)
  B.start(s)
  while(s.phase==='fight'&&s.t<180)B.tick(s)
  assert(r.reflectedHits>0&&r.echo<=B.on(s,'bell').strikes)
 }
 if(tower==='well')assert(r.spent===c.towers.well[0].per*r[id]&&r.parts===0)
 if(id==='forge')assert(r.patchHP>0)
 assert.equal(r.kills+r.escaped,c.count)
 assert(!L.valid({...c,branches:{...c.branches,[tower]:'bogus'}}))
 assert(!L.valid({...c,tuning:{...c.tuning,[id]:Infinity}}))
 c.branches[tower]=''
 assert.equal(L.measure(c)[id],0)
 if(id==='spring')assert(L.measure(c).escaped>r.escaped)
 if(id==='anchor')assert(L.measure(c).anchorIce===0)
 if(tower==='well')assert(L.measure(c).parts>0)
}
assert.deepEqual(failures,[])
{
 const c=L.pileDefaults('rotor')
 const cuts=L.measure(c).rotor
 c.tuning.cutInterval=.75
 assert(L.valid(c)&&L.measure(c).rotor<cuts)
 const d=L.pileDefaults('bounce')
 const jumps=L.measure(d).bounce
 d.tuning.jumpRange=.25
 assert(L.valid(d)&&L.measure(d).bounce<jumps)
 d.tuning.jumpRange=4
 const damage=L.measure(d).primary
 d.tuning.jumpPower=.5
 assert(L.valid(d)&&L.measure(d).primary<damage)
}
const old=L.pileDefaults('ladder')
for(const key of ['levels','muted','tiles'])delete old[key].well
delete old.branches;delete old.tuning
assert(L.valid(L.upgrade(old)))
assert(old.muted.well)
assert.equal(L.measure(old).scaled,21)
assert(!L.defaults().branches)
// The same support rule applies to every attack source, even while paused.
for(const k of ['rail','bell','saw','pod','mortar']){
 const s=L.create(L.pileDefaults('ladder'))
 B.start(s);s.queue=[]
 const base=B.spawn(s,'bud',false,0),mid=B.spawn(s,'bud',false,0),top=B.spawn(s,'bud',false,0)
 mid.support=base;top.support=mid;mid.z=1;top.z=2
 B.hurt(s,base,1,B.on(s,k))
 assert(!mid.flight&&!top.flight)
 B.hurt(s,base,base.hp,B.on(s,k))
 assert(mid.flight&&top.flight&&!mid.support&&!top.support&&s.stats.collapses===2,k)
}
for(const rate of [1.1,4,10]){
 const c=L.pileDefaults('pit')
 c.towers.mortar[0].rate=rate;c.towers.mortar[0].damage=0
 const s=L.create(c)
 B.start(s)
 const next=new Map()
 while(s.phase==='fight'&&s.t<25){
  B.tick(s)
  for(const e of s.enemies)if(e.trapEnd>s.t&&e.trap==='pit'&&next.get(e.id)!==e.trapEnd){
   assert(e.trapEnd-s.t<=c.tuning.pitStop+.001)
   assert(s.t>=(next.get(e.id)||-10)+c.tuning.pitGrace-.001)
   next.set(e.id,e.trapEnd)
  }
 }
 assert(next.size>0&&s.stats.contact>0)
}
for(const id of ['rotor','bounce']){
 const c=L.pileDefaults(id),s=L.create(c)
 B.start(s)
 const blades=new Map()
 let hits=0
 while(s.phase==='fight'&&s.t<180){
  B.tick(s)
  for(const q of s.shots){
   if(q.mode!==id)continue
   if(!blades.has(q))blades.set(q,{x:q.tx,y:q.ty,seen:new Set()})
   const a=blades.get(q)
   if(id==='rotor'&&q.stationed){
    assert.equal(q.x,a.x);assert.equal(q.y,a.y)
    assert(s.t-q.start<=c.tuning.rotor)
    hits++
   }else if(id==='bounce'){
    for(const v of a.seen)assert(q.hit.has(v))
    assert(!q.hit.has(q.target.id))
    hits+=q.hit.size-a.seen.size
    a.seen=new Set(q.hit)
   }
  }
 }
 assert(hits>0&&blades.size>1)
}
for(const [past,now] of [['sever','rotor'],['wire','bounce'],['tether','tether']]){
 const c=L.pileDefaults(now)
 c.scene=c.branches[c.tower]=past
 if(past==='sever'){
  c.delays.saw=6.3
  c.towers.saw[0].width=.38;c.towers.saw[1].width=.72
 }
 if(past==='tether')c.delays.rail=0
 c.tuning.sever=.5;c.tuning.wire=2.6
 for(const k of ['rotor','bounce','pitStop','pitGrace','cutInterval','jumpRange','jumpPower'])delete c.tuning[k]
 c.towers.saw[0].damage=77
 assert(L.valid(L.upgrade(c))&&c.scene===now&&c.branches[c.tower]===now&&c.towers.saw[0].damage===77)
 if(past==='sever')assert(c.towers.saw[0].width===1.15&&c.towers.saw[1].width===.72&&c.delays.saw===4.6)
 if(past==='tether')assert.equal(c.delays.rail,1.5)
}
console.log('14 个分支、原型对照、存档升级与隔离通过')
