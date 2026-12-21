'use strict'
// Let the tactical AI make no inputs during combat. The nearest approach of a live
// enemy, breach frequency and the day of defeat help distinguish pacing from raw win rate.
const g=require('./load.cjs')
const {adapt}=require('./strategy.cjs')
function measure({mode,seed,origin,style='mixed',danger=false}){
  const s=g.newRun({mode,seed,origin,danger})
  const rows=[]
  s.silent=true
  while(s.phase==='plan'||s.phase==='gift'){
    adapt(s,style)
    const {index,info}=s
    const row={i:index+1,day:info.day,near:20,kills:s.record.kills,breach:0,down:0,spare:s.money,seconds:0,towers:s.towers.length,wall:0,
      blocked:0,idle:0,skirmish:0,boss:0,ending:0}
    let last=0
    g.begin(s)
    for(let frame=0;s.phase==='fight';frame++){
      if(frame%9===0){
        for(const e of s.enemies){
          const r=Math.hypot(e.x,e.y)
          row.near=Math.min(row.near,r)
          if(g.foe[e.k].boss){row.boss+=.15;row.ending=Math.round(100*e.hp/e.max)}
        }
        if(s.enemies.length===0)row.idle+=.15
        if(s.walls.some(t=>!t.hp))row.wall=1
        if(s.enemies.some(e=>e.y<=4.25))row.skirmish+=.15
      }
      last=s.t
      if(last>180)throw Error('超时 '+seed+' '+s.index)
      g.tick(s)
    }
    row.seconds=last
    row.kills=s.record.kills-row.kills
    row.breach=s.report.lostHp
    row.blocked=s.report.blocks
    row.down=Number(s.phase==='lost')
    if(row.boss&&s.phase==='won')row.ending=0
    rows.push(row)
  }
  return rows
}
function summary({mode='rush',origin='arc',style='mixed',danger=false,count=8,start=1,daily=false}){
  const runs=Array.from({length:count},(_,i)=>measure({mode,origin,style,danger,seed:start+i}))
  const won=runs.filter(r=>!r.at(-1).down).length
  const list=runs.flat()
  console.log([mode,origin,style,danger?'hard':'normal','win',won+'/'+count].join(' '))
  const out=[]
  for(let i=1;i<=(mode==='rush'||daily?7:28);i++){
    const same=list.filter(row=>daily?row.day===i:row.i===i)
    if(!same.length)break
    const sum=k=>same.reduce((a,b)=>a+b[k],0)
    const avg=k=>Math.round(sum(k)/same.length*10)/10
    const date=mode==='journey'&&!daily?g.runInfo(mode,i-1).name:'日 '+i
    const pct=k=>Math.round(100*sum(k)/same.length)
    out.push([date,same.length,sum('down'),avg('kills'),avg('near'),avg('breach'),pct('wall')+'%',avg('blocked'),avg('idle'),avg('skirmish'),avg('ending')+'%'].join('\t'))
  }
  console.log('场次\t次数\t败\t击杀\t最近\t失血\t破墙\t阻挡\t空窗\t近防\t残余\n'+out.join('\n'))
}
if(require.main===module){
 const [, ,mode='rush',origin='arc',style='mixed',count='8']=process.argv
 summary({mode,origin,style,count:+count,daily:process.argv.includes('--day'),danger:process.argv.includes('--hard')})
}
module.exports={measure,summary}
