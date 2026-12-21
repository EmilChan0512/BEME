'use strict'
const g = require('./load.cjs')
const assert = require('node:assert/strict')

// Fixed legal build orders. Each run faces its own seed and can only spend earned parts.
// "skip" deliberately never spends a part. Everything else is driven through game actions.
const slots = [
 [0,3.25,'rail'], [3.87,5.53,'bell'], [-3.35,1.51,'rail'],
 [1.76,4,'saw'], [-.8,1.36,'pod'], [-4.76,4.6,'pod'],
 [-4.09,6.67,'wall'], [4.12,7.4,'wall'], [4.8,2.75,'rail']
]
const focus = ['frost','magnet','hedge','bloom','bank','echo','grind','overdrive','repair','shell','quiver','tide','reel','seedbed','relay','thorns','forge','jump']
const paths={saw:1,wall:1,pod:2,rail:1,bell:2,well:1}
function adapt(s,style='mixed'){
  if(s.phase==='gift'){
    const options=g.offer(s.seed,s.info.day,s.owned)
    const pick=style==='skip'?options[0]:options.sort((a,b)=>focus.indexOf(a)-focus.indexOf(b))[0]
    assert(g.choose(s,pick))
  }
  if(style==='skip')return
  if(s.hp<11&&s.money>=7)g.repair(s)
  if(style==='risky')g.risk(s)
  const mono=['saw','rail','pod','bell','wall'].includes(style)
  if(mono&&s.index===0)for(let i=s.towers.length-1;i>=0;i--)g.sell(s,i)
  const choices = mono ? [[-2.55,4.25],[.1,6.35],[2.7,2.1],...slots].map(([x,y])=>[x,y,style]) : slots
  const buy=()=>{
    for(const [x,y,k] of choices)if(g.build(s,x,y,k))return true
    return false
  }
  const tier=(n)=>{
    const byType=style==='pod'?['pod']:style==='saw'?['saw']:['rail','pod','saw','bell','wall','well']
    for(const k of byType){
      for(let i=0;i<s.towers.length;i++){
        const t=s.towers[i]
        if(t.k===k&&t.l===n-1&&g.upgrade(s,i,n===3?paths[k]:0))return true
      }
    }
    return false
  }
  for(let j=0;j<22;j++){
    if(s.towers.length<6&&buy())continue
    if(tier(2))continue
    if(tier(3))continue
    if(s.towers.length<9&&buy())continue
    break
  }
}
function play({mode='rush',seed=1,origin='arc',style='mixed',danger=false,debug=false,until=29,silent=true}={}){
  const s=g.newRun({seed,mode,origin,danger})
  s.silent=silent
  const record=[]
  while(['plan','gift'].includes(s.phase)){
    if(s.index===until)return {s,record}
    adapt(s,style)
    const order=s.towers.map(t=>t.k+'/'+t.l).join(' ')
    const n=s.index
    const snap=g.serialize(s)
    assert(g.deserialize(snap),'存档失效 '+snap)
    assert(g.begin(s))
    let ticks=0
    while(s.phase==='fight'){
      g.tick(s)
      if(!Number.isFinite(s.hp)||++ticks>180/g.dt)throw Error('战斗未结束 '+[mode,seed,origin,n,s.t,JSON.stringify(s.enemies[0])])
    }
    assert(g.deserialize(g.serialize(s)))
    const log={index:n+1,hp:s.hp,parts:s.money,time:Math.round(ticks*g.dt),kills:s.report.killed,star:s.report.star,
      waveParts:s.report.parts,kit:order,card:s.owned.at(-1)}
    record.push(log)
    if(debug)console.log(log.index,log.hp,log.parts,log.time,log.kills,log.star,log.kit,log.card)
  }
  return {s,record}
}
module.exports={play,adapt,slots}
if(require.main===module){
  const mode=process.argv[2]||'rush'
  const n=Number(process.argv[3]||3)
  const origin=process.argv[4]||'arc'
  const danger=process.argv.includes('--hard')
  const batch=+(process.env.BATCH_START||1)
  const styles=(process.env.BUILD_LIST||'skip,mixed,rail,pod,saw,risky').split(',')
  for(const style of styles){
    const result=[]
    for(let seed=batch;seed<batch+n;seed++){
      const {s}=play({seed,mode,style,origin,danger,debug:process.argv.includes('--debug')})
      result.push(s.phase==='won'?'+'+s.hp:'x'+(s.index+1))
    }
    console.log(mode,origin,style,result.filter(x=>x[0]==='+').length+'/'+n,result.join(' '))
  }
}
