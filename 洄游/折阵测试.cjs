// node 洄游/折阵测试.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const code=fs.readFileSync(path.join(__dirname,'折阵.html'),'utf8').match(/<script id="rules">([\s\S]*?)<\/script>/)[1]
const {create,place,improve,sell,move,begin,launch,tick,restore,pack,fee}=Function(code+';return {create,place,improve,sell,move,begin,launch,tick,restore,pack,fee}')()
function run(s,n=2700){for(let i=0;i<n&&s.phase==='fight';i++)tick(s)}
const a=create()
assert.equal(a.phase,'plan')
assert.equal(a.units.length,3)
assert(a.enemies.length>6)
assert(!place(a,0,0,'rail'))
assert(!place(a,0,10,'rail'))
assert(!place(a,0,6.3,'saw'))
assert(!move(a,1,0,0))
assert(move(a,1,.1,6.5))
let start=a.money
assert(place(a,-4,2,'rail'))
assert.equal(a.money,start-fee('rail',1))
assert(!improve(a,3))
assert(sell(a,3))
assert.equal(a.money,start)
assert(improve(a,0))
assert(!improve(a,0))
const snapshot=pack(a)
assert.deepEqual(pack(restore(snapshot)),snapshot)
assert(!restore('broken'))
assert(begin(a))
assert(!begin(a))
assert(!sell(a,0)&&!move(a,0,-4,3)&&!place(a,-4,3,'rail'))
assert(!launch(a,1))
let blades=false,open=false,stopped=false
for(let i=0;i<480&&a.phase==='fight';i++){
 tick(a)
 blades ||= a.shots.some(s=>s.kind==='blade')
 open ||= a.units.some(u=>u.open>.92)
 if(a.enemies.some(e=>e.blocked)){stopped=true;break}
}
assert(blades&&open&&stopped,JSON.stringify({blades,open,stopped}))
assert(launch(a,1))
assert(!launch(a,1))
assert(a.shots.filter(s=>s.kind==='rod').length>=7)
run(a)
assert.equal(a.wave,2)
assert(a.money>0&&a.hp>0)
assert(a.towers[1].hp>0)
const b=create()
b.towers=[]
for(let i=0;i<7&&b.phase==='plan';i++){begin(b);run(b)}
assert.equal(b.phase,'lost')
assert(!begin(b))
console.log('布防、存档、拦截、飞锯、花舱、射墙、失败通过')
const winOrder=[[0,3.4,'rail'],[3.45,5.55,'bell'],[-3,1.7,'pod'],0,3,1,2,4,3,0]
const pairOrder=[[0,3.4,'rail'],[-3,1.7,'rail'],[3.45,5.55,'saw'],3,0,1,4,3,0,4,2]
function finish(order,manual=false,until=8){
 const s=create()
 let pos=0
 while(s.phase==='plan'){
  while(pos<order.length){
   const v=order[pos]
   if(typeof v==='number'?improve(s,v):place(s,...v))pos++
   else break
  }
  if(s.wave===until)return s
  if(!restore(pack(s)))throw Error('存档错误')
  begin(s)
  let timeout=0
  while(s.phase==='fight'){
   if(++timeout>2800)throw Error('超时')
   if(manual&&s.towers[1].hp<s.towers[1].max*.3)launch(s,1)
   tick(s)
  }
 }
 return s
}
const win=finish(winOrder)
assert.equal(win.phase,'won')
assert.equal(win.wave,7)
assert(!begin(win))
assert.equal(finish(pairOrder).phase,'lost')
const volley=finish(pairOrder,true)
assert.equal(volley.phase,'won')
console.log('七波全自动与手动射墙均可过关，浮核耐久',win.hp,volley.hp)
