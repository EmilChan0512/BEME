// node 洄游/逐香测试.cjs
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const html=fs.readFileSync(path.join(__dirname,'逐香.html'),'utf8')
const src=html.split('<script id="life">')[1]?.split('</script>')[0]
assert(src,'需要一份可以独立运行的生态模拟')
const {spawn,step,mark,scent,dist,add,choose,trace,alive}=new Function(src+';return {spawn,step,mark,scent,dist,add,choose,trace,alive}')()
function run(s,seconds){
  for(let i=0;i<seconds*30&&!s.result;i++)step(s)
}
function clear(mode=0){
  const s=spawn(mode,7)
  s.units=[];s.mines=[];s.trail=[];s.next=999
  return s
}
// 香味跟随活体。同伴和捕食者都得能闻到。袭击者也会成为同类的食物。
{
  const s=clear(),w=add(s,'worker',190,260),a=add(s,'hunter',600,250),b=add(s,'hunter',685,240)
  add(s,'worker',40,50).shield=10
  const food=s.food
  assert(mark(s,a,a.id));assert.equal(s.food,food-1)
  assert.equal(choose(s,b).id,a.id)
  assert.equal(choose(s,w).id,a.id)
  run(s,.3)
  assert(dist(scent(s),a)<1)
  run(s,2)
  assert(s.stats.bites>=1)
  assert.equal(scent(s).id,b.id)
  assert(b.max>3,'吞食者应继承猎物的体量')
  assert(!s.units.some(u=>u.id===a.id))
  run(s,8)
  assert(!scent(s))
}
// 几只猎手碰在一起时，也要让接过香味的个体有时间显形。
{
  const s=clear()
  add(s,'worker',60,60)
  const host=add(s,'hunter',410,250)
  add(s,'hunter',422,251)
  add(s,'hunter',429,249)
  mark(s,host,host.id)
  run(s,.2)
  assert.equal(s.stats.bites,1)
  run(s,.5)
  assert.equal(s.stats.bites,2)
}
// 一名空手个体能扎根，满载者要继续把矿带回家。
{
  const s=clear(),w=add(s,'worker',260,260),carrier=add(s,'worker',242,320)
  carrier.load=1
  add(s,'hunter',361,260)
  run(s,.7)
  assert(w.root>.8)
  assert.equal(carrier.root,0)
  assert(s.trail.length)
  run(s,2)
  assert(s.stats.returned>0)
}
// 只有行走者实际留下的气味会改变这两个寻路判断，旧痕迹最终会消失。
{
  const s=clear(),a=add(s,'worker',200,300),b=add(s,'hunter',602,320)
  const p={x:390,y:150}
  const old=choose(s,b)
  trace(s,p,3)
  assert.equal(choose(s,a).y,p.y)
  assert.equal(choose(s,b).y,p.y)
  assert.notEqual(old.y,p.y)
  add(s,'worker',70,143).shield=16
  run(s,14)
  assert(!s.trail.some(t=>t.x===390&&t.y===150))
}
// 带胚的捕食者被同类吃掉时，后代应在现场出现。
{
  const s=clear(1),w=add(s,'worker',500,260)
  add(s,'worker',114,70)
  add(s,'hunter',518,260)
  add(s,'hunter',582,260)
  assert(mark(s,w,w.id))
  run(s,2)
  assert(s.stats.hatched>=3)
  assert(s.units.filter(u=>u.kind==='worker').length>=4)
}
{
  const s=spawn(2,11),start=s.home.x
  assert(mark(s,{x:335,y:270}))
  run(s,1)
  assert(s.home.x>start+15)
  s.food=0
  assert.equal(mark(s,{x:200,y:100}),false)
  assert.equal(s.food,0)
}
// 连锁结束时，白塔能救回尚未逃走的胚胎。闭合队形不能让白塔彼此穿透。
{
  const s=clear(1),a=add(s,'worker',270,220),b=add(s,'worker',268,221)
  const red=add(s,'hunter',346,220)
  red.embryo=true;red.exit={x:990,y:200};red.stop=2;red.hp=1
  run(s,.9)
  assert.equal(s.stats.hatched,1)
  assert(dist(a,b)>28)
}
// 换开局应当从第一次放香前就能看到差别。
assert.notDeepEqual(spawn(0,81).units.map(a=>a.y),spawn(0,80).units.map(a=>a.y))
for(const mode of [0,1,2]){
  const s=spawn(mode,71)
  const start=structuredClone(s)
  assert(mark(s,{x:555,y:200}))
  run(s,4)
  const replay=structuredClone(start)
  assert(mark(replay,{x:555,y:200}))
  run(replay,4)
  assert.deepEqual(s,replay)
  for(let i=0;i<100&&!s.result;i++){
    if(i%4===1)mark(s,{x:575,y:300})
    run(s,1)
    assert(s.food>=0&&s.trail.length<2400)
    for(const u of s.units)assert(Number.isFinite(u.x+u.y+u.hp))
  }
}
// 三种开局均要能靠玩家可用的操作到达目标。
for(const mode of [0,1,2]){
  const s=spawn(mode,9)
  while(!s.result&&s.frame<3000){
    if(s.frame%195===0){
      const a=alive(s,mode===1?'worker':'hunter')[0]
      if(mode===2)mark(s,{x:Math.min(891,s.home.x+233),y:270})
      else if(a)mark(s,a,a.id)
    }
    step(s)
  }
  assert(s.won)
  assert(s.stats.casts>1)
  console.log(s.result,s.stats.casts+' 次放香')
}
console.log('逐香通过 · 追味、转移、扎根、足迹、寄生、迁巢和同局重放')
