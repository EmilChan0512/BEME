'use strict'
// node test/heroes.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const modules=['content','bridge/terrain','bridge/growth','bridge/fortune','bridge/rules','bridge/voyage','bridge/branches','bridge/heroes','bridge/pile','bridge/physics','bridge/magic','bridge/lab']
const [B,L,P,H]=Function(modules.map(n=>fs.readFileSync(path.join(__dirname,'../src/'+n+'.js'),'utf8')).join('\n')+';return [Bridge,Lab,Pile,Heroes]')()
const roster=['mage','guard','ranger','frost','smith','shade','oath']
function setup(id='mage'){
 const c=L.pileDefaults('heroes')
 c.heroes.id=id
 return c
}
function fixture(id,enemies=[],edit=()=>{}){
 const c=setup(id)
 c.heroes.x=0;c.heroes.y=5
 c.muted.rail=true
 edit(c.heroes.builds[id],c)
 const s=L.create(c)
 B.start(s)
 s.queue=[{at:120,k:'bud',lane:0}]
 for(const [k,x,hp=500,speed=0] of enemies){
  const e=B.spawn(s,k,false,0)
  e.run=10+x;e.speed=speed;e.hp=e.max=hp
  B.locate(s,e)
 }
 return s
}
function advance(s,n){for(let i=0;i<n;i++)B.tick(s)}
function only(p,key){for(const [k,v] of Object.entries(p.skills))v.on=k===key}
const cases=[],test=(name,fn)=>cases.push([name,fn])
test('No uninvited heroes in the campaign or old lab saves',()=>{
 const old=L.pileDefaults('gate')
 delete old.heroes
 assert(L.valid(L.upgrade(old)))
 const s=L.create(old)
 assert(!s.hero.role&&!B.create().hero.role&&!L.create(L.defaults()).hero.role)
 assert.equal(L.measure(old).returns,3)
})
test('Production defaults match the evaluated policies without changing stats',()=>{
 const {reference,apply,confirm}=require('./hero-search.cjs')
 const original=setup(),expected=setup()
 reference(expected)
 for(const id of ['mage','frost','ranger','shade'])apply(expected.heroes.builds[id],confirm[id][1])
 assert.deepEqual(original.heroes,expected.heroes)
})
test('Seven selectable characters use the real simulation and all three skills in mixed combat',()=>{
 for(const id of roster){
  const c=setup(id)
  assert(L.valid(c),id)
  const original=JSON.stringify(c),r=L.measure(c)
  assert.equal(JSON.stringify(c),original)
  assert.deepEqual(r,L.measure(JSON.parse(original)))
  console.log(id,Number(r.heroDamage.toFixed(1)),r.heroCasts,r.escaped,Math.round(r.elapsed*10)/10)
  assert(r.heroDamage>0&&r.heroBasic>0&&r.heroSkills>0&&r.elapsed<180,id)
  assert(Object.values(r.heroCasts).every(v=>v>0),id+' failed a trigger')
  assert(r.heroPerformance&&Object.values(r.heroPerformance).length===3)
  const direct=Object.values(r.heroPerformance).reduce((n,v)=>n+v.damage,0)
  assert(Math.abs(r.heroDamage-direct-r.heroAttackDamage)<.001,id+' double counted damage')
  for(const [k,score] of Object.entries(r.heroPerformance)){
   assert(score.landed<=r.heroCasts[k]&&score.targets>=score.landed&&score.hits>=score.targets,k+' totals')
  }
  assert.equal(r.escaped+r.kills,c.count)
  assert(r.damage>=r.heroDamage&&r.damage<=c.count*Math.max(c.foes[c.enemy].hp,c.foes[c.guest].hp)+.001)
 }
})
test('Changes in one build cannot invalidate or overwrite the others',()=>{
 const c=setup(),p=c.heroes.builds.mage
 for(const change of [
  v=>v.id='__proto__',v=>v.x=Infinity,v=>v.y=-5,
  v=>v.builds.mage.skills.nova.cooldown=0,
  v=>v.builds.mage.skills.nova.on=1,
  v=>v.builds.mage.skills.nova.count=1.5,
  v=>v.builds.mage.order.fill('nova'),
  v=>v.builds.mage.hp=-1,
  v=>delete v.builds.oath,v=>v.builds.shade.skills=null
 ]){
  const bad=structuredClone(c);change(bad.heroes);assert.equal(L.valid(bad),false)
 }
 p.power=99
 assert(L.valid(c)&&setup().heroes.builds.mage.power!==99)
})
test('Orders cancel windup without firing. Movement takes time and a later order wins',()=>{
 const s=fixture('mage',[['bud',-1]],p=>{only(p,'nova');p.skills.nova.min=1})
 const h=s.hero
 advance(s,2)
 assert.equal(h.state,'cast')
 assert(H.order(s,5,5))
 const first=s.enemies[0]
 advance(s,6)
 assert(h.x>0&&h.x<5&&h.state==='move'&&first.hp===500&&s.stats.heroSkills===0)
 assert(!H.order(s,NaN,5))
 assert(H.order(s,-4,4))
 advance(s,110)
 assert.equal(h.x,-4);assert.equal(h.y,4)
 assert.equal(s.lab.heroes.x,0,'mid-wave movement should not teleport the starting position for a rematch')
})
test('No targets or too few enemies leaves the meteor cooldown available',()=>{
 const s=fixture('mage',[['bud',-1]],p=>{only(p,'nova');p.skills.nova.min=2;p.power=0})
 advance(s,100)
 assert.equal(s.stats.heroCasts.nova,0)
 const next=B.spawn(s,'bud',false,0);next.run=9;B.locate(s,next)
 advance(s,160)
 assert.equal(s.stats.heroCasts.nova,1)
 assert(s.stats.heroMeteors>=2&&s.enemies[0].hp<500)
 const a=s.stats.heroPerformance.nova
 assert.equal(a.landed,1)
 assert(a.targets<=2&&a.hits>a.targets&&a.damage>0)
})
test('A missed spell registers as spent, with no fabricated hits or damage',()=>{
 const s=fixture('mage',[['bud',-1,500,6]],p=>{
  only(p,'nova')
  p.power=0
  Object.assign(p.skills.nova,{min:1,blast:.4,count:1,cast:1.6,lead:0})
 })
 advance(s,136)
 assert.equal(s.stats.heroCasts.nova,1)
 assert.deepEqual(s.stats.heroPerformance.nova,{landed:0,hits:0,targets:0,damage:0})
})
test('Predictive ground targeting leads advancing enemies, never stationary ones',()=>{
 for(const speed of [0,3.5]){
  const s=fixture('mage',[['bud',-3,500,speed]],p=>{
   only(p,'nova')
   Object.assign(p.skills.nova,{min:1,lead:100,blast:.65,count:1,cast:.72})
  })
  advance(s,52)
  assert.equal(s.stats.heroPerformance.nova.landed,1,'speed '+speed)
 }
 const legacy=setup()
 delete legacy.heroes.builds.mage.skills.nova.lead
 assert(L.valid(L.upgrade(legacy)))
})
test('Each star follows the advertised interval even when it falls between frames',()=>{
 const s=fixture('mage',[['bud',-1,9000]],p=>{
  only(p,'nova')
  Object.assign(p.skills.nova,{min:1,cast:.1,count:12,gap:.235})
 })
 const times=[]
 for(let i=0;i<200;i++){
  B.tick(s)
  if(s.stats.heroMeteors>times.length)times.push(s.t)
 }
 assert.equal(times.length,12)
 for(let i=0;i<12;i++)assert(Math.abs(times[i]-times[0]-i*.235)<=1/60+.0001,'impact '+i)
 assert.equal(s.stats.heroPerformance.nova.targets,1)
})
test('A boss can trigger a ground spell alone. Heavy regular enemies cannot',()=>{
 for(const [id,key] of [['mage','nova'],['frost','winter']]){
  for(const [k,on,should] of [['king',true,1],['king',false,0],['ram',true,0]]){
   const s=fixture(id,[[k,-2,1100]],p=>{
    only(p,key);p.skills[key].vsBoss=on
   })
   advance(s,75)
   assert.equal(s.stats.heroCasts[key],should,id+' '+k+' '+on)
   if(should)assert.equal(s.hero.history[0].reason,'首领')
  }
 }
 const c=setup()
 delete c.heroes.builds.mage.skills.nova.vsBoss
 delete c.heroes.builds.frost.skills.winter.vsBoss
 assert(L.valid(L.upgrade(c)))
 c.heroes.builds.frost.skills.winter.vsBoss=1
 assert(!L.valid(c))
})
test('The debugger explains a failed condition before falling back',()=>{
 const m=fixture('mage',[['bud',-4],['bud',-2]],p=>{p.skills.nova.min=p.skills.vortex.min=3})
 B.tick(m)
 assert.equal(m.hero.reasons.nova,'2 / 3')
 assert.equal(m.hero.wind.k,'prism')
 const g=fixture('guard',[['bud',-1]])
 B.tick(g)
 assert(g.hero.reasons.brace.includes('%'))
 const o=fixture('oath',[['bud',-1]])
 B.tick(o)
 assert.equal(o.hero.reasons.verdict,'封剑')
 const f=fixture('frost',[['bud',-1]],p=>{p.skills.shatter.min=2})
 B.tick(f)
 assert.equal(f.hero.reasons.shatter,'冰封 0/2')
})
test('The opening pull can feed a meteor strike while the vortex still exists',()=>{
 const s=fixture('mage',[['bud',-1],['bud',-1.5],['bud',-2],['bud',-2.5],['bud',-3]])
 B.tick(s)
 assert.equal(s.hero.wind.k,'vortex')
 advance(s,89)
 assert.equal(s.stats.heroCasts.nova,1)
 assert(s.hero.zones.some(z=>z.k==='vortex'))
 assert(s.stats.heroMeteors>0)
})
test('A new target order never spends a disabled skill',()=>{
 const c=setup('mage'),v=c.heroes.builds.mage
 v.skills.nova.on=false
 const r=L.measure(c)
 assert(!r.heroCasts.nova&&r.heroCasts.vortex>0&&r.heroCasts.prism>0)
})
test('Aim follows a marked enemy but not a committed ground spell',()=>{
 for(const [id,key] of [['ranger','net'],['mage','nova']]){
  const s=fixture(id,[['wing',-4,600,4]],p=>{
   only(p,key)
   Object.assign(p.skills[key],{cast:.8})
   if(key==='nova')p.skills.nova.min=1
  })
  B.tick(s)
  const x=H.aimPoint(s).x
  advance(s,19)
  assert(s.hero.wind)
  if(id==='mage')assert.equal(H.aimPoint(s).x,x)
  else assert(H.aimPoint(s).x>x+.35)
 }
})
test('Reordering preserves the current windup, disabling cancels without a free cast',()=>{
 const s=fixture('mage',[['bud',-1]],p=>{p.skills.nova.min=1})
 B.tick(s)
 const h=s.hero,b=structuredClone(H.profile(s))
 assert.equal(h.wind.k,'nova')
 assert.equal(s.stats.heroStarts.nova,1)
 b.order=['prism','vortex','nova']
 H.strategy(s,b)
 assert.equal(h.wind.k,'nova')
 b.skills.nova.on=false
 H.strategy(s,b)
 assert(!h.wind)
 advance(s,60)
 assert.equal(s.stats.heroCasts.nova,0)
 assert.equal(s.stats.heroCasts.prism,1)
 assert.equal(s.stats.heroStarts.nova,1)
 const ready=h.ready.prism
 b.skills.prism.on=false;H.strategy(s,b)
 b.skills.prism.on=true;H.strategy(s,b)
 assert.equal(h.ready.prism,ready)
 assert.equal(s.stats.heroCasts.prism,1)
})
test('A point-blank arrow cannot pierce targets behind its shooter',()=>{
 const s=fixture('ranger',[['bud',0],['bud',-2],['bud',2]],p=>{only(p,'pierce');p.skills.pierce.min=3})
 advance(s,40)
 assert.equal(s.stats.heroCasts.pierce,0)
})
test('Moving windups, target death, and changed priority select the next eligible leaf',()=>{
 const s=fixture('mage',[['bud',-1],['bud',-2],['bud',-3]],p=>{p.order=['prism','vortex','nova']})
 B.tick(s)
 assert.equal(s.hero.wind.k,'prism')
 B.hurt(s,s.hero.wind.q,800,B.on(s,'rail'))
 advance(s,12)
 assert.equal(s.stats.heroCasts.prism,0)
 assert.equal(s.hero.damage,0)
 advance(s,40)
 assert(s.stats.heroCasts.prism>0&&s.hero.damage>0)
})
test('Movement and resurrection release blocked enemies',()=>{
 const s=fixture('guard',[['ram',-.65,500,1]],p=>{only(p,'');p.hp=12;p.revive=1})
 const e=s.enemies[0],h=s.hero
 advance(s,10)
 assert(e.held&&h.hp<h.max)
 advance(s,40)
 assert.equal(h.state,'down')
 assert(!e.held&&e.x>-.65)
 H.order(s,-6,5)
 advance(s,80)
 assert(h.hp>0&&h.state!=='down')
})
test('Ranger shoots flyers first and the net slows them',()=>{
 const s=fixture('ranger',[['bud',1],['wing',-2,500,2]],p=>only(p,'net'))
 advance(s,26)
 assert(s.enemies[1].hp<500&&s.enemies[1].pinned>s.t&&s.enemies[0].hp===500)
})
test('An ice field sets up a shatter combo with no manual trigger',()=>{
 const s=fixture('frost',[['bud',1],['bud',.5],['bud',-1],['bud',-.5]])
 advance(s,130)
 assert(s.stats.heroCasts.winter===1&&s.stats.heroCasts.shatter>0&&s.stats.heroFrozen>0)
})
test('Mechanic repairs a living wall and accelerates nearby fire only',()=>{
 const s=fixture('smith',[['drum',1,2000]],(p,c)=>{c.muted.rail=false;p.skills.overdrive.radius=8})
 const w=B.on(s,'wall'),t=B.on(s,'rail')
 w.hp=w.max*.35
 advance(s,160)
 assert(w.hp>w.max*.35&&s.stats.heroRepair>0&&s.stats.heroBoost>0&&t.strikes>0)
 w.hp=0;advance(s,350)
 assert.equal(w.hp,0)
})
test('Overdrive previews the cast radius but retains the actual recipients until expiry',()=>{
 const s=fixture('smith',[['drum',1,2000]],(p,c)=>{
  c.muted.rail=false
  only(p,'overdrive')
  p.reach=1
  Object.assign(p.skills.overdrive,{radius:4,boost:65,time:2})
 })
 const t=B.on(s,'rail'),h=s.hero,skill=H.profile(s).skills.overdrive
 const at=dx=>({x:t.x-dx,y:t.y})
 assert.deepEqual(H.overdriveTargets(s,at(4)),[t])
 assert.deepEqual(H.overdriveTargets(s,at(4.01)),[])
 assert.equal(H.overdriveBonus(s,t),0)
 skill.on=false
 assert.deepEqual(H.overdriveTargets(s),[])
 skill.on=true
 for(let i=0;i<120&&!h.boostEnd;i++)B.tick(s)
 assert(h.boostEnd>s.t)
 assert.equal(H.overdriveBonus(s,t),65)
 assert.equal(H.overdriveBonus(s,B.on(s,'wall')),0)
 assert.equal(H.overdriveBonus(s,B.on(s,'well')),0)
 Object.assign(h,at(7))
 assert.deepEqual(H.overdriveTargets(s),[])
 assert.equal(H.overdriveBonus(s,t),65)
 t.silent=true
 assert.equal(H.overdriveBonus(s,t),0)
 t.silent=false
 skill.boost=30
 assert.equal(H.overdriveBonus(s,t),30)
 s.t=h.boostEnd
 assert.equal(H.overdriveBonus(s,t),0)
})
test('Duelist follows a low-health victim then returns to the player rally point',()=>{
 const s=fixture('shade',[['bud',-2,500]],p=>only(p,'cull'))
 s.enemies[0].hp=26
 advance(s,30)
 assert(s.stats.heroCasts.cull===1&&s.hero.kills===1)
 advance(s,60)
 assert.equal(s.hero.x,0);assert.equal(s.hero.y,5)
})
test('The oath stays sealed until the wall is in danger',()=>{
 const s=fixture('oath',[['drum',-1,2000]],p=>only(p,'verdict'))
 advance(s,140)
 assert.equal(s.stats.heroCasts.verdict,0)
 B.on(s,'wall').hp=1
 advance(s,90)
 assert(s.stats.heroCasts.verdict===1&&s.hero.damage>100)
})
let fail=0
for(const [name,fn] of cases){
 try{fn();console.log('ok',name)}catch(e){fail++;console.error(name,e)}
}
if(fail)process.exitCode=1
