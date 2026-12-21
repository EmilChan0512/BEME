// node 洄游/虫巢测试.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const html=fs.readFileSync(path.join(__dirname,'七日.html'),'utf8')
const sim=html.split('<script id="simulation">')[1].split('</script>')[0]
const {createRun,tick,select,pack,unpack,trait,broodLimit}=new Function(sim+';return {createRun,tick,select,pack,unpack,trait,broodLimit}')()
function start(key){
  const s=createRun(9,'',true)
  while(!s.prompt&&s.t<20)tick(s)
  assert.equal(s.food,4)
  assert(select(s,key))
  const at=s.guards.length
  assert.equal(at,1,'选择本身不应凭空增加卫士')
  while(s.t<18)tick(s)
  assert.equal(s.hive.born,key==='guard'?4:2)
  while(!s.prompt&&s.t<70)tick(s)
  assert(s.prompt.ids.every(k=>trait(s,k)[2]<=s.food))
  assert(s.hive.born>2&&s.guards.length>at&&s.hive.spent>0)
  assert.equal(s.t,66)
  assert.deepEqual({...unpack(pack(s)),fx:[]},{...s,fx:[]})
  assert(pack(s).startsWith('HS1-'))
  return s
}
const ore=start('split'),mass=start('guard')
assert(ore.hive.mines>mass.hive.mines)
assert(ore.workers.length>mass.workers.length)
assert(mass.guards.length>ore.guards.length)
assert(mass.guards.length>3)
const starved=createRun(7,'',true)
starved.workers=[]
starved.guards=[]
while(starved.t<45&&!starved.result){
  if(starved.prompt)assert(select(starved,'pass'))
  tick(starved)
}
assert.equal(starved.hive.born,0)
const outcomes={},omens=new Set()
for(let i=1;i<=Number(process.argv[2]||8);i++){
 const s=createRun(i,'',true)
 const priority=['guard','split','twin','fork','eye','hunt','hatch','armor','shell','fang','vigor','save','seed','rush','lineage']
 let peak=0,dayOne=0
 while(!s.result&&s.t<1892){
   if(s.prompt){
     const affordable=s.prompt.ids.filter(k=>trait(s,k)[2]<=s.food)
     const k=priority.find(k=>affordable.includes(k))||affordable[0]
     assert(select(s,k))
   }
   tick(s)
   if(s.frame%90===0){
     assert(s.food>=0&&s.food<=s.capacity)
     assert(s.guards.length<=broodLimit(s))
     assert(s.workers.length<=2*s.hive.mines)
     assert.equal(new Set(s.guards.map(g=>g.slot)).size,s.guards.length)
     assert.equal(s.workers.length+s.guards.length+s.lost+s.level.seed,3+s.hive.born)
     peak=Math.max(peak,s.workers.length+s.guards.length)
     if(s.day===1)dayOne=peak
   }
 }
 assert(s.result&&s.t<=1890)
 assert(dayOne>=12&&peak>=25)
 if(s.day===7)assert.equal(s.history.length,30)
 if(i===1)assert.deepEqual({...unpack(pack(s)),fx:[]},{...s,fx:[]})
 outcomes[s.result]=(outcomes[s.result]||0)+1;omens.add(s.omen)
 console.log(i,s.omen,s.result,Math.floor(s.t),'第一天',dayOne,'峰值',peak,'孵化',s.hive.born,'死亡',s.lost,'运回',s.banked)
}
console.log(outcomes,...omens)
