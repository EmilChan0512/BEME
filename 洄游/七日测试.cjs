// node 洄游/七日测试.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const html=fs.readFileSync(path.join(__dirname,'七日.html'),'utf8')
const scripts=[...html.matchAll(/<script id="(\w+)">([\s\S]*?)<\/script>/g)]
assert.equal(scripts.length,2)
new Function(scripts.map(m=>m[2]).join('\n'))
const {createRun,tick,select,STEP,traits,remember,pack,unpack}=new Function(scripts[0][2]+';return {createRun,tick,select,STEP,traits,remember,pack,unpack}')()
function checkCode(s){
 const code=pack(s)
 const back=unpack(code)
 assert(code.length<=96)
 assert.deepEqual({...back,fx:[]},{...s,fx:[]})
 assert.equal(unpack(code.slice(0,-1)),null)
 assert.equal(unpack(code+'x'),null)
 return back
}
assert.equal(unpack(''),null)
assert.equal(unpack('HY1-987-0-99999999999---'),null)
for(const legacy of ['fork','hunt','eye']){
 // 这组敌潮第一分钟就有两只敌人同时进入同一座塔的射程。
 const s=createRun(1,legacy)
 assert.equal(s.level[legacy],1)
 assert.equal(Object.values(s.level).reduce((a,b)=>a+b,0),1)
 assert.deepEqual(remember(s),[])
 while(!s.prompt)tick(s)
 assert.deepEqual(s.prompt.ids,['split','twin','pass'])
 checkCode(s)
 assert(select(s,'twin'))
 checkCode(s)
 while(!s.prompt&&s.t<120)tick(s)
 assert(s.prompt&&!s.prompt.ids.includes(legacy))
 assert.equal(s.prompt.ids.length,3)
 if(legacy==='fork')assert(s.extraHits>0)
 if(legacy==='hunt')assert(s.stolen>0)
 if(legacy==='eye')assert(s.informed)
}
// 母巢在终局最后一帧被击穿，不应再多打一帧。
{
 const s=createRun(12)
 s.day=7;s.frame=56699;s.t=s.frame*STEP
 s.home.hp=1;s.echo=true
 s.boss={id:'boss',hp:900,max:900,x:478,y:0,cool:0}
 tick(s)
 assert.equal(s.result,'延续')
 assert.equal(s.t,1890)
}
// 如果第二次选择前看不到扎根停工的代价，第一笔投入就失去了对照。
function opening(key){
 const s=createRun(71)
 while(!s.prompt&&s.t<60)tick(s)
 assert(s.prompt)
 const snapshot=JSON.stringify(s)
 assert(!select(s,'raid'))
 assert.equal(JSON.stringify(s),snapshot)
 assert(select(s,key))
 assert(!select(s,key))
 let towers=0
 while(!s.prompt&&s.t<120){
   tick(s)
   towers=Math.max(towers,s.workers.filter(w=>w.root===1).length)
 }
 assert(s.prompt)
 return [towers,s.banked]
}
const [single,more]=opening('split'),[double,less]=opening('twin')
assert.equal(single,1)
assert.equal(double,2)
assert(more>less)
// 重试同一开局，改变演化选择不应改动进攻时刻和敌群组成。
function firstDay(prefer){
 const s=createRun(5),waves=[]
 while(s.t<299&&!s.result){
   if(s.prompt){
     const ids=s.prompt.ids.filter(k=>traits[k][2]<=s.food)
     assert(select(s,prefer.find(k=>ids.includes(k))||ids[0]))
   }
   const n=s.wave
   tick(s)
   if(s.wave>n)waves.push([s.t,...s.queue.map(e=>e.side*(e.large?2:1))])
 }
 assert(s.t>=299)
 return {s,waves}
}
const towers=firstDay(['twin','fork','boost','guard'])
const scout=firstDay(['split','eye','hunt','guard'])
assert.deepEqual(towers.waves,scout.waves)
assert(towers.s.tandem>0&&towers.s.extraHits>0)
assert(!towers.s.informed&&scout.s.informed)
assert(scout.s.stolen>0)
function run(seed,plan,reload=false){
 let s=createRun(seed), count=0, record=[]
 while(!s.result&&s.t<2000){
   if(s.prompt){
     const check=JSON.stringify(s)
     tick(s)
     assert.equal(JSON.stringify(s),check)
     if(reload)s=JSON.parse(check)
     if(reload&&count===16)s=checkCode(s)
     const options=s.prompt.ids.filter(k=>traits[k][2]<=s.food)
     assert(options.length>0)
     const k=plan.map(p=>options.find(o=>o===p)).find(Boolean)||options[0]
     assert(select(s,k))
     record.push(k);count++
   }
   tick(s)
   if(reload&&s.frame===54876)s=checkCode(s)
   if(s.frame%300===0){
     assert(s.food>=0&&s.food<=s.capacity)
     assert(s.home.hp<=s.home.max)
     assert(s.workers.length<=4&&s.guards.length<=3)
     if(reload)s=JSON.parse(JSON.stringify({...s,fx:[]}))
   }
 }
 assert(s.result&&s.day<=7&&s.t<=1890)
 if(s.result==='猎杀')assert.equal(s.boss.hp,0)
 if(s.result==='坚守')assert(s.home.hp>0&&s.boss.hp>0&&s.t===1890)
 if(s.result==='延续')assert(s.echo&&!s.home.hp&&s.boss.hp>0)
 if(s.result==='覆灭')assert(!s.home.hp&&(s.day<7||!s.echo))
 if(s.day===7)assert.equal(s.boss.max,5100-s.stolen*80)
 if(reload)checkCode(s)
 if(s.result==='覆灭')assert.deepEqual(remember(s),[])
 else {
   assert.equal(remember(s).includes('eye'),s.informed)
   assert.equal(remember(s).includes('hunt'),s.stolen>0)
   assert.equal(remember(s).includes('fork'),s.extraHits>0)
 }
 const end=JSON.stringify(s)
 tick(s)
 assert(!select(s,'split'))
 assert.equal(JSON.stringify(s),end)
 if(s.result!=='覆灭'){
   assert.equal(s.day,7)
   assert(s.t>=1800)
   assert.equal(count,30)
 }
 return [s.result,s.t,s.home.hp,s.kills,s.banked,s.omen,record.join(',')]
}
const plans=[
 ['shell','twin','fork','guard','armor','heal','boost','thorn','vigor','absorb','lineage','rest'],
 ['split','guard','hunt','eye','fang','rush','armor','hatch','thorn','raid','boost','vigor','fork'],
 ['seed','split','save','root','lineage','carry','stock','pass'],
 ['seed','twin','guard','boost','shell','save','root','fork','carry','lineage','pass'],
 ['pass']
]
const counts={},omens=new Set()
for(let i=1;i<=Number(process.argv[2]||10);i++){
 for(const plan of plans){
  const res=run(i,plan)
  counts[res[0]]=(counts[res[0]]||0)+1;omens.add(res[5])
  if(i===1){console.log(res.slice(0,6).join(' '),res[6]);assert.deepEqual(res,run(i,plan,true))}
 }
}
console.log('结果',counts,'审判',...omens)
if(!process.argv[2]){
  assert.equal(omens.size,4)
  for(const key of ['猎杀','坚守','延续','覆灭'])assert(counts[key],key)
}
