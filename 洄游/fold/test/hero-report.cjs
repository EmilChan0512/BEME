'use strict'
// Read a search log. Every row compares one decision policy to the default on
// exactly the same wave. Positive delta = fewer enemies through the line.
// node test/hero-report.cjs <directory> [hero] [minimum batch]
const fs=require('node:fs'),path=require('node:path')
const [dir,hero,min=0]=process.argv.slice(2)
const [header,...items]=fs.readFileSync(path.join(dir,'pairs.jsonl'),'utf8').trim().split('\n').map(JSON.parse)
const round=n=>+n.toFixed(2)
for(const key of header.names){
 if(hero&&key!==hero)continue
 const rows=items.filter(v=>v.key===key&&v.i>=min)
 if(!rows.length)continue
 const table=header.policies[key].map((policy,i)=>{
  const vals=rows.map(r=>r.rr[i])
  const total=k=>vals.reduce((s,r)=>s+r[k],0)
  // Normalized losses prevent a wave of 120 swarming units from
  // outweighing entire groups of mini-boss encounters.
  const gains=rows.map(row=>(row.rr[0].lost-row.rr[i].lost)*100/row.count)
  const delta=gains.reduce((s,v)=>s+v,0)/gains.length
  const se=Math.sqrt(gains.reduce((s,v)=>s+(v-delta)**2,0)/Math.max(1,gains.length-1)/gains.length)
  return {i,delta:round(delta),se:round(se),win:gains.filter(v=>v>0).length,loss:gains.filter(v=>v<0).length,
   leaks:total('leak'),lost:total('lost'),limit:total('limited'),wall:round(total('wall')*100/rows.length),
   down:total('down'),miss:round(100*total('miss')/Math.max(1,total('spent'))),duration:round(total('duration')/rows.length)}
 })
 if(hero){console.log(key,rows.length);console.table(table)}
 else console.log(key,rows.length,table.map(t=>t.delta).join(' '),'best',table.slice().sort((a,b)=>b.delta-a.delta)[0].i)
}
