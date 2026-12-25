'use strict'
// Small upgrades live on the expedition, separate from the map reward deck.
// Amounts below use the units shown on the cards. Percentages stack additively.
const Growth=(()=>{
 const groups={
  rail:['双弩','rail'],bell:['震钟','bell'],saw:['飞锯','saw'],mortar:['抛石台','mortar'],
  pod:['花舱','pod'],wall:['折墙','wall'],well:['回收井','well'],hero:['领队','pilot'],
  drop:['坠落','down'],all:['全队','forge'],camp:['换图','part']
 }
 const list={}
 function add(group,key,label,step,unit='%',note=''){
  const id=group+key
  list[id]={group,label,step,unit,note}
 }
 for(const [group,power,rate,range] of [
  ['rail',6,5,.3],['bell',9,6,.22],['saw',7,6,.28],['mortar',8,6,.55],['pod',8,6,.28],['hero',8,7,.25]
 ]){
  add(group,'Power','伤害',power)
  add(group,'Rate','攻速',rate)
  add(group,'Range',group==='bell'?'震荡半径':'射程',range,' 格')
 }
 add('rail','Width','贯穿半宽',.07,' 格','平射更容易扫到邻列')
 add('bell','Slow','减速时间',.15,' 秒')
 add('saw','Width','锯片半径',.08,' 格','去程与回程都生效')
 add('mortar','Blast','爆炸半径',.18,' 格')
 add('pod','Finish','收尾伤害',14,'%','目标生命低于 35% 时')
 add('hero','Move','移动后冷却',-.08,' 秒')
 add('wall','Life','耐久',18,' 点')
 add('wall','Guard','敌军攻墙伤害',-8,'%')
 add('wall','Crash','受坠落伤害',-12,'%')
 add('well','Range','回收半径',.65,' 格')
 add('well','Vulnerable','井内增伤',8,'%','全队攻击井区地面目标')
 add('drop','Power','冲击伤害',10,'%','重甲自伤与砸击')
 add('drop','Range','冲击半径',.16,' 格','也会波及附近的折墙')
 add('drop','Stun','眩晕时间',.14,' 秒')
 add('all','Power','伤害',3)
 add('all','Rate','攻速',3)
 add('all','Heavy','对重甲伤害',5,'%')
 add('all','Air','对浮翼伤害',7,'%')
 add('all','Light','对轻兵伤害',5,'%','芽群与疾刺')
 add('camp','Parts','入场零件',2,' 个','之后每张图入场时')
 add('camp','Heal','浮核修复',1,' 点','之后每张图入场时')
 const max=4
 const rank=(s,id)=>s.run?.skills?.[id]??0
 const value=(s,id)=>rank(s,id)*(list[id]?.step??0)
 const count=s=>Object.values(s.run?.skills||{}).reduce((a,b)=>a+b,0)
 const format=(id,n)=>{
  const a=list[id],v=Number((a.step*n).toFixed(2))
  return (v>0?'+':'')+v+a.unit
 }
 function valid(s){
  const r=s.run
  if(r.skills===undefined)r.skills={}
  if(!r.skills||typeof r.skills!=='object'||Array.isArray(r.skills))return false
  if(!Object.entries(r.skills).every(([id,n])=>Object.hasOwn(list,id)&&Number.isInteger(n)&&n>0&&n<=max))return false
  const prior=r.trail.filter(a=>a.map!==s.map).reduce((n,a)=>n+a.waves-1,0)
  if(count(s)>prior+s.wave)return false
  if(r.redraw===undefined)r.redraw=-1
  return Number.isInteger(r.redraw)&&r.redraw>=-1&&r.redraw<=s.wave&&r.redraw<Bridge.waveCount(s)-1
 }
 const ready=s=>s.phase==='clear'&&s.run?.step==='battle'&&s.wave<Bridge.waveCount(s)-1
 function options(s){
  if(!ready(s))return []
  const r=s.run,used=new Set(s.towers.map(t=>t.k))
  const rng=seeded(r.seed^Math.imul(502919,Object.keys(Bridge.maps).indexOf(s.map)+1)^Math.imul(s.wave+1,930217))
  const pool=shuffle(rng,Object.keys(list).filter(id=>{
   const g=list[id].group
   if(rank(s,id)>=max||g==='camp'&&['spire','vault'].includes(s.map))return false
   if(g==='well'&&!used.has(g))return false
   return true
  }))
  const group=id=>list[id].group
  const specialty=id=>used.has(group(id))&&group(id)!=='pod'
  const general=id=>['all','camp','hero','drop'].includes(group(id))
  const active=id=>used.has(group(id))||general(id)
  // Draw two disjoint hands in one pass so reloading never rerolls a reward.
  const hand=[]
  for(let page=0;page<=(r.redraw===s.wave?1:0);page++){
   hand.length=0
   function draw(...preferences){
    const different=id=>!hand.some(other=>group(other)===group(id))
    const id=preferences.map(f=>pool.find(k=>different(k)&&f(k))).find(Boolean)||pool.find(different)||pool[0]
    hand.push(id);pool.splice(pool.indexOf(id),1)
   }
   const close=id=>{
    const recipe=Fortune.evolutions[group(id)]
    return recipe?.[1]===id&&used.has(group(id))&&Fortune.has(s,recipe[2])
   }
   draw(id=>(s.wave+page)%3!==2&&close(id),specialty,id=>used.has(group(id)),active)
   draw(general)
   draw(id=>rank(s,id)>0&&active(id),active)
  }
  return hand
 }
 function redraw(s){
  if(!ready(s)||s.run.redraw>=0)return false
  s.run.redraw=s.wave
  return true
 }
 function take(s,id){
  if(!options(s).includes(id))return false
  s.run.skills[id]=rank(s,id)+1
  return Bridge.next(s)
 }
 return {groups,list,max,rank,value,count,format,valid,options,redraw,take}
})()
