// node 洄游/成长测试.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const html=fs.readFileSync(path.join(__dirname,'七日.html'),'utf8')
const sim=html.split('<script id="simulation">')[1].split('</script>')[0]
const {createRun,tick,select,pack,unpack,trait,codes,invest,tier,expansion,deposit,credit,reflex,broodSize,paths,price,checked}=new Function(sim+';return {createRun,tick,select,pack,unpack,trait,codes,invest,tier,expansion,deposit,credit,reflex,broodSize,paths,price,checked}')()
function replay(s){
  const code=pack(s),back=unpack(code)
  assert(back&&code.length<=2048)
  assert.deepEqual({...back,fx:[]},{...s,fx:[]})
  assert.equal(unpack(code.slice(0,-1)),null)
  return code
}
function reject(s,...args){
  const before=JSON.stringify(s)
  assert.equal(invest(s,...args),false)
  assert.equal(JSON.stringify(s),before)
}
for(const [code,total] of [['HY1-9-0-4A6-ADC-92',121],['HS1-9-0-4A6-ADA-50',327]]){
  const s=unpack(code)
  assert.equal(s.banked,total)
  assert.equal(s.food,46)
  assert(s.overflow>0)
  assert.equal(replay(s),code)
  assert(invest(s,'fork'))
  assert.equal(s.food,28)
  assert.equal(tier(s,'fork'),2)
  assert.equal(price(s,'fork'),42)
  reject(s,'fork',2)
  assert(invest(s,'expand'))
  assert(s.capacity>=70)
  assert.equal(s.history.length,3)
  assert(replay(s).startsWith(code.slice(0,2)+'2-'))
  while(!s.prompt)tick(s)
  replay(s)
  while(s.food<42&&!s.result){if(s.prompt)assert(select(s,'pass'));tick(s)}
  assert(invest(s,'fork',2))
  reject(s,'fork')
  assert.equal(s.paths.fork,2)
  replay(s)
}
{
  const s=createRun(1)
  reject(s,'expand');reject(s,'split');reject(s,'pass');reject(s,'toString')
  s.food=45
  deposit(s,s.workers[0]);deposit(s,s.workers[1])
  assert.equal(s.food,46)
  assert.equal(s.overflow,1)
  assert.equal(expansion(s).cost,23)
  assert(invest(s,'expand'))
  assert.equal(s.capacity,70)
  assert.equal(s.food,23)
  assert.equal(s.overflow,0)
  credit(s,47+36+48+11)
  assert.equal(expansion(s).count,2)
  assert(invest(s,'expand'))
  assert.deepEqual([s.capacity,s.food,s.overflow],[118,70,11])
  assert.equal(expansion(s).cost,49)
  s.day=7
  reject(s,'expand')
}
for(const hive of [false,true]){
  for(const k of codes.slice(0,-1)){
    const s=createRun(1,'',hive)
    s.level[k]=1;s.food=s.capacity=500
    assert.equal(tier(s,k),1)
    assert(paths(s,k).length>=2)
    reject(s,k,2)
    assert(invest(s,k))
    assert.equal(tier(s,k),2)
    const forks=paths(s,k).length>2
    if(!forks)reject(s,k,2)
    assert(invest(s,k,forks?2:1))
    assert.equal(tier(s,k),3)
    reject(s,k)
    assert(!s.history.length)
    for(let i=0;i<300;i++)tick(s)
    assert(Number.isFinite(s.food)&&Number.isFinite(s.home.hp))
  }
  // 同一帧先投资再选牌，以及选牌后再投资。恢复后提示、分支与扣款应完全一致。
  const s=createRun(9,'fork',hive)
  while(!s.prompt)tick(s)
  assert(select(s,'split'))
  while(!s.prompt)tick(s)
  assert(invest(s,'fork'))
  replay(s)
  assert(select(s,'pass'))
  if(s.food>=24)assert(invest(s,'expand'))
  replay(s)
  while(!s.result&&s.t<1891){
    if(s.prompt){
      const options=s.prompt.ids.filter(k=>trait(s,k)[2]<=s.food)
      assert(select(s,['guard','twin','eye','hunt','armor','shell','fang','hatch','seed'].find(k=>options.includes(k))||options[0]))
      if(expansion(s).cost===0)assert(invest(s,'expand'))
      for(const k of ['fork','guard','twin','eye','hunt','shell','armor','fang','hatch','seed']){
        if(tier(s,k)&&tier(s,k)<3&&s.food>=price(s,k)+12){
          assert(invest(s,k,tier(s,k)===2&&paths(s,k).length>2?2:1))
          break
        }
      }
    }
    tick(s)
    assert(s.food>=0&&s.food<=s.capacity&&s.overflow>=0)
  }
  assert.equal(s.day,7)
  assert.equal(s.history.length,30)
  assert(s.orders.length>5)
  reject(s,'expand')
  const code=replay(s)
  console.log(hive?'虫巢':'原生',s.result,s.history.length+' 次自然演化',s.orders.length+' 次主动投入',s.capacity+' 容量',code.length+' 字符')
}
// 即使格式和校验正确，也不接受买不起、尚未解锁或时序不可能的投入。
for(const token of ['00000A1','00001Y1','00020D2','4A6A0B1']){
  assert.equal(unpack(checked('HY2-9-0-1--'+token)),null)
}
for(const option of [1,2]){
  const s=createRun(92)
  s.food=s.capacity=100
  s.level.twin=1
  invest(s,'twin');invest(s,'twin',option)
  s.enemies=[-1,1].map(side=>({id:'enemy',side,x:330,y:20*side,hp:999}))
  for(let i=0;i<90;i++)reflex(s)
  assert.equal(s.symbiosis,option===1?0:1)
  assert.equal(s.food,option===1?40:41)
  assert.equal(s.shots,option===1?10:8)
}
{
  const s=createRun(6)
  s.food=s.capacity=100
  s.level.carry=1
  invest(s,'carry');invest(s,'carry')
  for(let i=0;i<4;i++)deposit(s,s.workers[0])
  assert.deepEqual([s.banked,s.deliveries,s.food],[5,4,45])
}
function fire(count,path){
  const s=createRun(1,'fork')
  s.food=s.capacity=100
  assert(invest(s,'fork'));assert(invest(s,'fork',path))
  s.workers[0].root=1;s.workers[0].threat=-1
  s.enemies=Array.from({length:count},(_,i)=>({x:320+i*30,y:0,side:-1,id:'enemy',hp:20}))
  reflex(s)
  assert.equal(s.scattered,Number(path===1&&count===3))
  assert.equal(s.focused,Number(path===2&&count===1))
  return s.enemies.map(e=>20-e.hp)
}
assert.deepEqual(fire(3,1),[3,4,3])
assert.deepEqual(fire(3,2),[3,4,0])
assert.deepEqual(fire(1,2),[6])
assert.deepEqual(fire(1,1),[3])
for(const path of [1,2]){
  const s=createRun(9,'',true)
  s.level.guard=1;s.food=s.capacity=100
  assert(invest(s,'guard'));assert(invest(s,'guard',path))
  assert.equal(broodSize(s),path===1?7:5)
}
console.log('成长测试通过。旧存档、满仓扩建、24 个方向、互斥专精、同帧操作、七日重放。')
