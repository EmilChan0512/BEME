// node 洄游/白垒测试.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const html=fs.readFileSync(path.join(__dirname,'白垒.html'),'utf8')
const sim=html.split('<script id="siege">')[1].split('</script>')[0]
const {town,build,undo,upgrade,sell,repair,flag,begin,tick,waves,types,pads,ledger,restore,plan,pack}=new Function(sim+';return {town,build,undo,upgrade,sell,repair,flag,begin,tick,waves,types,pads,ledger,restore,plan,pack}')()
function run(s){
  assert(begin(s))
  assert(!begin(s))
  assert(!build(s,2,'bow'))
  assert(!sell(s,0))
  assert(!flag(s,1))
  assert(!undo(s))
  for(let j=0;j<4500&&s.phase==='fight';j++)tick(s)
  assert.notEqual(s.phase,'fight')
  assert(s.hp>=0&&s.hp<=20)
}
assert.equal(waves.length,15)
assert.equal(pads.length,12)
assert.equal(Object.keys(types).length,8)
{
  const s=town(),initial=pack(s)
  assert(!build(s,-1,'bow'));assert(!build(s,1,'xxx'))
  assert(build(s,1,'bow'));assert.equal(s.gold,10)
  assert(!build(s,1,'mill'))
  assert(upgrade(s,1));assert.equal(s.buildings[1].level,2)
  assert(!upgrade(s,1))
  assert(sell(s,1));assert(!s.buildings[1])
  assert(undo(s));assert.equal(s.buildings[1].level,2)
  assert(undo(s));assert(undo(s));assert(!undo(s))
  assert.equal(pack(s),initial)
  assert(!repair(s))
  assert(flag(s,2));assert(undo(s))
  assert.equal(pack(s),initial)
  assert.equal(restore('bad'),null)
  assert.equal(restore('{"gold":-1}'),null)
}
// 重载只能恢复布防，不得复制战斗中的金币或丢掉哨位。
{
  const s=town()
  build(s,2,'saw');build(s,9,'bow')
  const saved=pack(s)
  begin(s);for(let f=0;f<120;f++)tick(s)
  assert.equal(pack(s),saved)
  assert.equal(pack(restore(saved)),saved)
}
for(const key of Object.keys(types)){
  const s=town()
  s.gold=100
  assert(build(s,2,key))
  assert(upgrade(s,2));assert(upgrade(s,2));assert(!upgrade(s,2))
  const prev=s.gold,round=plan(s).length
  run(s)
  assert.equal(s.wave,2)
  assert.equal(s.last.total,round)
  assert.equal(s.gold,prev+s.last.income)
  assert.equal(s.last.market>0,key==='mill')
  if(key!=='mill')assert(s.last.actions[2]>0,'没有参与第一波 '+key)
}
{
  const s=town()
  for(let j=0;j<15&&s.phase==='plan';j++)run(s)
  assert.equal(s.phase,'lost')
  assert.equal(s.hp,0)
}
function campaign(until){
  const s=town()
  const order=['0bow','8bow','6mill','4bow','2saw','10saw','5bomb','1ray','9ray','7ice','3camp','11wall']
  const queue=[...order,...order.filter(a=>!a.includes('mill')),...order.filter(a=>!a.includes('mill'))]
  while(s.phase==='plan'){
    while(queue.length){
      const [,n,k]=queue[0].match(/^(\d+)(.*)$/)
      const i=+n
      if(s.buildings[i]?upgrade(s,i):build(s,i,k))queue.shift()
      else break
    }
    if(s.wave===until)break
    begin(s)
    for(let j=0;j<4500&&s.phase==='fight';j++)tick(s)
  }
  return s
}
{
  const s=campaign(16)
  assert.equal(s.phase,'won')
  assert.equal(s.wave,15)
  assert(s.hp>0)
  console.log('15 波全程使用结算收入布防，通过，击退 '+s.totalKills+' 人，城堡剩余 '+s.hp)
}
{
  const s=town()
  assert(build(s,3,'wall'))
  assert(build(s,7,'mill'))
  const initial=pack(s)
  assert(!build(s,2,'mill'))
  assert.equal(pack(s),initial)
  assert(begin(s))
  let blocked=false
  while(s.phase==='fight'){
    tick(s)
    if(s.walls[0]?.open===1&&s.units.some(u=>u.blocked&&u.d>=283))blocked=true
  }
  assert(blocked)
}
console.log('白垒 · 地块、金库、升级、撤回、读档、八类建筑作战与战败验证通过')
