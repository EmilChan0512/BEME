'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const src=['content','bridge/terrain','bridge/growth','bridge/fortune','bridge/rules','bridge/voyage','bridge/branches','bridge/heroes','bridge/pile','bridge/physics','bridge/magic','bridge/lab'].map(n=>path.join(__dirname,'../src/'+n+'.js'))
assert(fs.existsSync(src.at(-1)),'缺少独立实验场')
const [B,L,P,M]=Function(src.map(f=>fs.readFileSync(f,'utf8')).join('\n')+';return [Bridge,Lab,Pile,Magic]')()
const set=L.defaults()
assert.equal(Object.keys(set.towers).length,7)
assert.equal(Object.keys(set.foes).length,16)
const range=L.create(set)
assert(!range.run&&range.lab)
const t=range.towers[0]
assert.equal(t.k,'rail')
assert.equal(B.reach(t,range),7.6)
set.level=3
const p=set.towers.rail[2]
Object.assign(p,{damage:133,range:17,rate:5,heavy:1})
Object.assign(set.foes.bud,{hp:120,speed:2.5,hit:9,bite:55})
set.enemy='bud';set.count=11
const s=L.create(set)
assert.equal(B.interval(s.towers[0]),.2)
assert.equal(B.reach(s.towers[0],s),17)
assert.equal(B.baseDamage(s.towers[0]),133)
assert.equal(B.baseDamage({k:'rail',l:3}),36)
assert.equal(B.reach(t,range),7.6)
const e=B.spawn(s,'bud',false,0)
assert.deepEqual([e.hp,e.speed,e.hit],[120,2.5,9])
const result=L.measure(set)
assert.equal(result.kills,11)
assert.equal(result.damage,1320)
assert.deepEqual(result,L.measure(set))
set.towers.rail[2].damage=1
assert(L.measure(set).kills<11)
assert.equal(L.defaults().towers.rail[2].damage,36)
for(const k of Object.keys(set.towers)){
 set.tower=k;set.level=set.towers[k].length
 for(const map of ['bench','spire','coil']){
  set.map=map
  const test=L.create(set)
  assert(test.towers.some(t=>t.k===k),k)
  assert(B.start(test));B.tick(test)
 }
}
for(const k of Object.keys(set.foes)){
 set.enemy=k
 const test=L.create(set)
 assert(B.start(test));B.tick(test)
 assert.equal(test.enemies[0].k,k)
}
const fresh=L.defaults()
assert(L.valid(fresh))
assert(!L.valid({...fresh,count:1e10}))
assert(!L.valid({...fresh,towers:{}}))
assert(!L.valid({...fresh,slot:'invalid'}))
for(const map of Object.keys(L.maps))for(const [tower,specs] of Object.entries(fresh.towers)){
 const slot=L.slots({...fresh,tower,map})[0].id
 for(const [i,spec] of specs.entries()){
  const c={...fresh,tower,map,level:i+1,slot}
  assert(L.valid(c),map+' '+tower)
  const test=L.create(c)
  assert(B.start(test))
  assert.deepEqual(test.towers[0].spec,spec)
 }
}
const rapid=L.defaults()
rapid.foes.bud.hp=100000
rapid.count=1
const normal=L.measure(rapid)
rapid.towers.rail[0].rate=5
assert(L.measure(rapid).shots>normal.shots*3)
rapid.towers.rail[0].velocity=.1
assert.equal(L.measure(rapid).damage,0)
const guard=L.defaults()
guard.tower='wall';guard.slot='w0';guard.towers.wall[0].guard=100
const blocked=L.measure(guard)
assert.equal(blocked.remaining,guard.towers.wall[0].hp)
assert.equal(blocked.escaped,0)
assert(blocked.elapsed>=180)
guard.foes.bud.air=true
assert.equal(L.measure(guard).escaped,guard.count)
const narrow=L.defaults()
narrow.towers.mortar[0].blind=12
assert.equal(L.measure({...narrow,tower:'mortar'}).damage,0)
narrow.towers.mortar[0].blind=0
assert(L.measure({...narrow,tower:'mortar'}).damage>0)
const bad=structuredClone(fresh)
bad.towers.rail[0].extra=12
assert(!L.valid(bad))
assert(!L.valid({...fresh,tower:['rail']}))
assert(!L.valid({...fresh,preset:[0]}))
const well=L.measure({...fresh,tower:'well'})
assert(well.parts>=1,'回收井能在默认靶道收集残片')
assert(well.damage>0&&well.cost>0)
const one=L.measure({...fresh,level:3})
assert.equal(one.cost,fresh.towers.rail.reduce((n,v)=>n+v.cost,0))
const drop=L.create({...fresh,map:'spire',slot:'sky2',preset:[0,1]})
assert(B.start(drop))
assert.deepEqual(drop.preset,[0,1])
const sp=B.create('spire')
assert(sp.gates[0].z>=20&&sp.gates[1].z>=10)
assert.deepEqual(B.floors(sp),[24,12,0])
assert.equal(B.heightFromSave(sp,6),24)
assert.equal(B.heightFromSave(sp,3),12)
const setup=L.pileDefaults()
for(const [key,metric] of [['gate','returns'],['frost','shatters'],['star','drops'],['bond','sharedDamage']]){
 const cfg=L.pileDefaults(key)
 assert(L.valid(cfg)&&cfg.rune===key)
 const measured=L.measure(cfg)
 assert(measured.casts>0&&measured[metric]>0,key)
 assert.deepEqual(measured,L.measure(JSON.parse(JSON.stringify(cfg))))
 assert.equal(measured.kills+measured.escaped,cfg.count)
 assert(measured.damage<=cfg.foes[cfg.enemy].hp*cfg.count+.01||cfg.guest)
 if(key==='gate')assert(measured.airReturns>0&&measured.returns<=cfg.count)
 if(key==='frost')assert(measured.frostDamage>0&&measured.chainPeak>1)
 if(key==='star')assert(measured.slams>0&&measured.impactDamage>0)
 cfg.magic.auto=false
 assert.equal(L.measure(cfg)[metric],0)
 assert(!L.valid({...cfg,rune:'other'}))
 assert(!L.valid({...cfg,magic:{...cfg.magic,period:-1}}))
}
const oldProfile=structuredClone(setup)
delete oldProfile.rune;delete oldProfile.magic
assert(L.valid(L.upgrade(oldProfile))&&oldProfile.rune==='none')
{
 const c=L.pileDefaults('ladder'),base=L.measure(c)
 c.rune='gate';c.magic=M.defaults('gate')
 const r=L.measure(c)
 assert(r.airReturns>0&&r.scaled>base.scaled&&r.escaped<base.escaped)
}
// Keep the same three bodies one unit apart for isolated spell interactions.
function enchant(kind){
 const c=L.pileDefaults(kind)
 Object.assign(c.magic,{site:0,area:3,auto:false})
 const s=L.create(c)
 B.start(s);s.queue=[]
 s.towers.forEach(t=>t.silent=!t.wall)
 for(const x of [-2,-1,0]){
  const e=B.spawn(s,'bud',false,0)
  e.file=0;e.run=x+10;e.hp=e.max=100;B.locate(s,e)
 }
 assert(M.cast(s))
 assert(!M.cast(s))
 return s
}
{
 const s=enchant('bond'),[a,b,c]=s.enemies
 B.hurt(s,a,500,null)
 M.flush(s)
 assert.deepEqual([a.hp,b.hp,c.hp,s.stats.echoes,s.stats.sharedDamage],[0,55,55,2,90])
 M.flush(s)
 assert.equal(s.stats.sharedDamage,90)
}
{
 const s=enchant('frost'),[a,b,c]=s.enemies
 B.hurt(s,a,3,null)
 assert(a.iced)
 assert(B.shatter(s,a))
 assert(!B.shatter(s,a))
 assert.deepEqual([a.hp,b.hp,c.hp,s.stats.shatters,s.stats.chainPeak],[53,34,56,3,3])
 assert.deepEqual([s.stats.frostDamage,L.results(s).damage],[154,154])
}
{
 const s=enchant('gate'),e=s.enemies[2]
 e.flight=true;e.z=3;e.vz=5;e.knock=6;e.lastX=-.2
 M.gate(s,e)
 assert.deepEqual([e.z,e.vz,e.knock,s.stats.airReturns],[3,5,6,1])
 assert(Math.abs(e.x-s.lab.magic.exitX)<.001)
 e.run=10;B.locate(s,e);M.gate(s,e)
 assert.equal(s.stats.returns,1)
}
{
 const s=enchant('star')
 s.lab.magic.auto=true
 s.seal.next=s.seal.until
 advance(s,2.1)
 assert(s.stats.drops>=3&&s.stats.slams>=3)
}
// Keep the wall intact to distinguish climbing over it from walking through rubble.
function ladder(level,limit=4){
 const c=L.pileDefaults()
 c.levels.wall=level;c.physics.stackLimit=limit
 c.count=15;c.spacing=.18;c.foes.bud.bite=0
 for(const k of Object.keys(c.muted))c.muted[k]=k!=='wall'
 const s=L.create(c)
 B.start(s)
 return s
}
function advance(s,seconds){
 for(let n=0;n<seconds*60&&s.phase==='fight';n++)B.tick(s)
 return s
}
const low=advance(ladder(1,2),9),mid=advance(ladder(2,2),9)
assert(low.stats.scaled>0&&low.enemies.some(e=>e.run>B.on(low,'wall').run&&!e.flight))
assert.equal(low.stats.peak,2)
assert.equal(mid.stats.scaled,0)
assert.equal(mid.stats.peak,2)
assert(advance(ladder(2,3),9).stats.scaled>0)
const high=advance(ladder(3),9)
assert.equal(high.stats.peak,4)
assert.equal(high.stats.scaled,0)
assert(high.enemies.every(e=>e.run<B.on(high,'wall').run))
assert.equal(advance(ladder(1,1),9).stats.climbs,0)
const interrupted=ladder(1,2)
while(interrupted.t<7&&!interrupted.enemies.some(e=>e.support))B.tick(interrupted)
const climber=interrupted.enemies.find(e=>e.support)
assert(climber)
climber.support.hp=0
B.tick(interrupted)
assert(!climber.support&&!climber.scaling&&interrupted.stats.collapses>0)
const legacy=L.pileDefaults('pile')
delete legacy.physics.stackLimit
legacy.towers.wall.forEach(q=>delete q.height)
legacy.towers.wall[0].hp=789
const migrated=L.upgrade(legacy)
assert(L.valid(migrated)&&migrated.towers.wall[0].hp===789)
{
 // A v1 export had a single duration for both ongoing effects.
 const saved=L.pileDefaults('convoy')
 for(const q of Object.values(saved.foes))delete q.motion
 for(const [k,ids] of Object.entries(L.effects))for(const v of saved.towers[k])for(const id of ids)delete v[id]
 Object.assign(saved.physics,{stride:1.8,tremor:4.5,quake:0,shove:3,ram:0,runup:5,recoil:1,
  sway:1,bob:1,flutter:.5,arc:4,gust:5,burn:4,bleed:7,duration:3.3,chain:3,jolt:.2,pulse:22,lead:95,push:4,lift:12})
 const c=L.upgrade(saved)
 assert(L.valid(c)&&!('tremor' in c.physics)&&!('pulse' in c.physics))
 assert(Object.values(c.foes).every(q=>q.motion.quake===0&&q.motion.tremor===4.5))
 assert(c.towers.bell.every(v=>v.pulse===22))
 c.foes.king.motion.tremor=2
 c.towers.bell[1].pulse=7
 c.towers.saw[0].duration=1
 assert.equal(c.foes.bud.motion.tremor,4.5)
 assert.equal(c.towers.bell[0].pulse,22)
 assert.equal(c.towers.mortar[0].duration,3.3)
 assert.deepEqual(L.upgrade(JSON.parse(JSON.stringify(c))),c)
 c.foes.king.motion.runup=0
 assert(!L.valid(c))
 c.foes.king.motion.runup=5
 c.towers.bell[1].pulse=-1
 assert(!L.valid(c))
}
{
 // Both enemies reach the same wall without breaking it. Each one's
 // tremor radius should contribute independently, even during the same wave.
 const c=L.pileDefaults('stomp')
 Object.assign(c,{count:2,guest:'ram',every:2,spacing:1})
 for(const k of ['king','ram'])Object.assign(c.foes[k],{speed:2,bite:0})
 function quakes(a,b){
  c.foes.king.motion.tremor=a;c.foes.ram.motion.tremor=b
  const s=L.create(c)
  B.start(s)
  return advance(s,18).stats.quakes
 }
 const first=quakes(6,0),second=quakes(0,6)
 assert(first>0&&second>0)
 assert.equal(quakes(0,0),0)
 assert.equal(quakes(6,6),first+second)
}
{
 const c=L.pileDefaults('flight')
 Object.assign(c,{count:2,guest:'dart',every:2,spacing:.2})
 c.foes.dart.air=true;c.muted.rail=true
 Object.assign(c.foes.wing.motion,{bob:0,sway:0})
 const s=L.create(c)
 B.start(s);advance(s,1)
 const [a,b]=s.enemies
 assert.equal(a.y,5);assert.equal(a.z,0)
 assert(b.y!==5&&b.z!==0)
}
assert(!L.valid({...setup,physics:{...setup.physics,stackLimit:0}}))
const compare=L.pileDefaults('ladder')
assert(L.valid(compare))
const shallow=L.measure(compare)
compare.levels.wall=compare.level=2
const middle=L.measure(compare)
assert(shallow.scaled>middle.scaled&&middle.scaled>0)
assert(shallow.remaining>0&&middle.remaining>0)
compare.levels.wall=compare.level=3
assert.equal(L.measure(compare).scaled,0)
const raised=ladder(1,2)
while(raised.t<8&&!raised.enemies.some(e=>e.scaling))B.tick(raised)
assert(raised.enemies.some(e=>e.scaling))
B.on(raised,'wall').spec.height=3
advance(raised,2)
assert(raised.stats.catches>=1&&raised.stats.scaled===0)
const crowded=L.create(L.pileDefaults('cut'))
B.start(crowded)
while(crowded.phase==='fight'&&crowded.t<30){
 B.tick(crowded)
 for(const e of crowded.enemies){
  if(e.support?.support)assert.equal(e.tier,e.support.tier+1)
 }
}
assert.equal(crowded.stats.scaled,0)
// A fast saw crosses a small target between ticks, once per direction.
const cut=L.pileDefaults('cut')
cut.towers.saw[0].bleed=0
cut.muted.saw=true
Object.assign(cut.towers.saw[0],{velocity:250,width:.02,range:8,damage:5})
const sawStage=L.create(cut)
B.start(sawStage);sawStage.queue=[]
const saw=B.on(sawStage,'saw')
saw.x=0;saw.y=5
const victim=B.spawn(sawStage,'dart',false,0)
victim.r=.05;victim.run=12;victim.stun=1;B.locate(sawStage,victim)
sawStage.shots.push({kind:'blade',base:saw,age:0,x:0,y:5,z:0,tx:8,ty:5,hit:new Set(),power:5})
B.tick(sawStage)
assert.equal(victim.hp,victim.max-5)
for(let i=0;i<5;i++)B.tick(sawStage)
assert.equal(victim.hp,victim.max-10)
const jumper=L.pileDefaults('leap')
assert(L.valid(jumper))
const unsupported=L.measure(jumper)
assert(unsupported.vaults>0&&unsupported.escaped>0)
const counter=structuredClone(jumper)
counter.muted.rail=false
const defended=L.measure(counter)
assert(defended.pushes>0&&defended.vaults===0&&defended.escaped===0&&defended.slams>0)
jumper.physics.inertia=0
assert.equal(L.measure(jumper).vaults,0)
const escort=L.pileDefaults('convoy')
assert(L.valid(escort))
assert(!L.valid({...escort,guest:'toString'}))
const column=L.create(escort)
B.start(column)
assert.equal(column.queue.filter(q=>q.k===escort.guest).length,Math.floor(escort.count/escort.every))
const quake=L.measure(escort)
assert(quake.tossed>0&&quake.slams>0&&quake.impactDamage>0)
escort.foes.king.motion.shove=0
assert.equal(L.measure(escort).tossed,0)
const collision=L.pileDefaults('domino')
assert(L.valid(collision))
const strike=L.measure(collision)
assert(strike.collisions>=3&&strike.collisionDamage>0&&strike.series>=2)
collision.physics.transfer=0
assert.equal(L.measure(collision).collisions,0)
const testConfig=L.pileDefaults('charge')
testConfig.levels.bell=2
testConfig.towers.bell[1].pulse=8
const testGun=L.create(testConfig)
B.start(testGun)
for(let i=0;i<80;i++)B.tick(testGun)
const gun=B.on(testGun,'bell')
assert(gun.silent)
assert(B.single(testGun,gun))
assert.equal(gun.strikes,1)
assert(gun.silent&&testGun.shots.some(q=>q.kind==='wave'))
assert.equal(testGun.shots.find(q=>q.kind==='wave').speed,8)
assert(!B.single(B.create(),gun))
assert(!B.single(testGun,B.on(testGun,'wall')))
for(const scene of ['stomp','charge','flight','mortar','shock','cut']){
 const cfg=L.pileDefaults(scene)
 assert(L.valid(cfg))
 assert.equal(cfg.scene,scene)
 const r=L.measure(cfg)
 assert.equal(r.kills+r.escaped,cfg.count)
 assert.equal(r.scene,scene)
 assert.deepEqual(r,L.measure(cfg))
 if(scene==='stomp')assert(r.steps>3&&r.quakes>0)
 if(scene==='charge'){
  assert(r.breaches>0&&r.rams>0)
  cfg.foes.ram.motion.ram=0
  assert.equal(L.measure(cfg).breaches,0)
 }
 if(scene==='flight'){
  assert(r.dodged>0&&r.airHits>0)
  const trial=L.create(cfg)
  B.start(trial)
  const points=[]
  for(let i=0;i<110;i++){
   B.tick(trial)
   const e=trial.enemies[0]
   if(e)points.push([e.y,e.z])
  }
  for(const axis of [0,1])assert(Math.max(...points.map(p=>p[axis]))-Math.min(...points.map(p=>p[axis]))>.5)
 }
 if(scene==='mortar')assert(r.burnDamage>0&&r.blastHits>0)
 if(scene==='shock')assert(r.arcs>0&&r.shockTime>0)
 if(scene==='cut')assert(r.bleedDamage>0)
}
assert(L.valid(setup))
assert(!L.valid({...setup,physics:{...setup.physics,gravity:0}}))
function trajectory(heavy=false,change={}){
 const c=L.pileDefaults()
 c.foes.bud.heavy=heavy
 for(const [key,value] of Object.entries(change)){
  const target=key==='lift'?c.towers.bell[0]:key==='push'?c.towers.rail[0]:c.physics
  target[key]=value
 }
 const s=L.create(c)
 B.start(s);s.queue=[]
 s.towers.forEach(t=>t.silent=true)
 const e=B.spawn(s,'bud',false,0)
 e.run=9;B.locate(s,e)
 assert(P.toss(s,e))
 P.shove(s,e)
 let peak=0
 for(let i=0;i<300&&e.flight;i++){B.tick(s);peak=Math.max(peak,e.z)}
 assert.equal(s.stats.slams,1)
 return {peak,time:s.t,back:9-e.run,hp:e.hp}
}
const light=trajectory(),armored=trajectory(true)
assert(light.peak>armored.peak&&light.back>armored.back)
assert(trajectory(false,{gravity:10}).time>light.time)
assert(trajectory(false,{impact:0}).hp>light.hp)
assert(trajectory(false,{push:0}).back<light.back)
assert(trajectory(false,{lift:8}).peak<light.peak)
assert(!L.valid({...setup,levels:{}}))
const placed=L.pileDefaults('mortar')
assert.equal(placed.tiles.mortar,12)
assert(!L.valid({...placed,tiles:{...placed.tiles,saw:12}}))
assert(!L.valid({...placed,tiles:{...placed.tiles,saw:17}}))
assert(!L.valid({...placed,delays:{...placed.delays,rail:Infinity}}))
const original=L.create(placed)
P.place(placed,'mortar',placed.tiles.rail)
assert(L.valid(placed))
const moved=L.create(placed)
assert.equal(B.on(moved,'mortar').y,B.on(original,'rail').y)
assert.equal(B.on(moved,'rail').y,B.on(original,'mortar').y)
const delayed=L.pileDefaults('shock')
delayed.delays.pod=6
const time=L.create(delayed)
B.start(time)
for(let i=0;i<300;i++)B.tick(time)
assert.equal(B.on(time,'pod').strikes,0)
assert(L.measure(delayed).shots>0)
assert(L.measure(L.pileDefaults('relay')).spikes>0)
const trial=L.measure(setup)
assert(trial.peak>=3&&trial.collapses>=3)
assert(trial.scaled>0&&trial.escaped>0)
assert(trial.damage>=trial.kills*setup.foes.bud.hp&&trial.damage<=setup.count*setup.foes.bud.hp)
const guarded=structuredClone(setup)
guarded.levels.wall=3
const held=L.measure(guarded)
assert.equal(held.scaled,0)
assert.equal(held.damage,held.kills*guarded.foes.bud.hp)
assert(trial.impactDamage>0)
assert.equal(trial.kills+trial.escaped,setup.count)
assert(trial.climbs>0&&trial.lifts>0&&trial.pushes>0&&trial.slams>0&&trial.impacts>0)
assert.deepEqual(trial,L.measure(setup))
setup.muted.bell=true
const quiet=L.measure(setup)
assert(!quiet.lifts&&quiet.climbs>0&&quiet.collapses>0)
setup.foes.bud.air=true
assert(!L.measure(setup).climbs)
assert(!L.create(fresh).pile)
console.log('实验场、点选配置、叠敌、腾空、击退、连坠、重复测算和隔离通过')
