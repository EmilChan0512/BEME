'use strict'

const badges = [
  {id:'first',name:'亮灯',desc:'守住第一波',test:b=>b.best>0},
  {id:'swarm',name:'萌发',desc:'遇见 5 种敌人，解锁花群开局',test:b=>b.seen.length>=5},
  {id:'relay',name:'折返',desc:'一局接住 20 枚锯片',test:b=>b.caught>=20},
  {id:'wall',name:'离弦',desc:'一局发射 6 面墙',test:b=>b.walls>=6},
  {id:'risk',name:'逆流',desc:'一局守住 3 次引敌，受损也计数',test:b=>b.risk>=3},
  {id:'win',name:'第八日',desc:'守住第七天，解锁白冠装饰',test:b=>b.wins>0},
  {id:'perfect',name:'无缺',desc:'一局内浮核从未受伤，抵达终局',test:b=>b.perfect>0},
  {id:'all',name:'重逢',desc:'击退三位不同的审判者',test:b=>b.judges.length===3},
  {id:'hard',name:'孤注',desc:'在险境中通关，解锁双环装饰',test:b=>b.hard>0}
]
function emptyBook(){
  return {v:version,seen:[],judges:[],legacy:[],day:0,wins:0,losses:0,best:0,caught:0,walls:0,risk:0,perfect:0,hard:0,history:[]}
}
function parseBook(raw){
  try{
    const b=JSON.parse(raw)
    if(b?.v!==version||!oneOf(b.seen,k=>typeof k==='string'&&Object.hasOwn(foe,k))||
      !oneOf(b.judges,k=>typeof k==='string'&&foe[k]?.boss))return emptyBook()
    if(b.day!==undefined&&!whole(b.day,0,7))return emptyBook()
    if(b.legacy!==undefined&&!oneOf(b.legacy,k=>typeof k==='string'&&Object.hasOwn(gifts,k)))return emptyBook()
    const counters=['wins','losses','best','caught','walls','risk','perfect','hard']
    if(!counters.every(k=>count(b[k])))return emptyBook()
    if(!Array.isArray(b.history)||b.history.length>16||!b.history.every(r=>
      ['journey','rush'].includes(r.mode)&&typeof r.origin==='string'&&Object.hasOwn(formations,r.origin)&&
      whole(r.index,0,r.mode==='journey'?27:6)&&whole(r.seed,0,4294967295)&&count(r.kills)&&
      typeof r.danger==='boolean'&&typeof r.won==='boolean'&&whole(r.hp,0,maxHP)&&count(r.seconds)
    ))return emptyBook()
    return b
  }catch{return emptyBook()}
}
function discover(book,s){
  for(const k of s.record.seen)if(!book.seen.includes(k))book.seen.push(k)
  book.day=Math.max(book.day||0,runInfo(s.mode,s.index).day)
  book.best=Math.max(book.best,s.record.repelled)
  book.caught=Math.max(book.caught,s.record.catches)
  book.walls=Math.max(book.walls,s.record.walls)
  book.risk=Math.max(book.risk,s.record.extra)
}
function saveResult(book,s){
  if(s.phase!=='won'&&s.phase!=='lost')return false
  discover(book,s)
  const won=s.phase==='won'
  if(won){
    const {boss}=trialInfo(s.seed)
    if(!book.judges.includes(boss))book.judges.push(boss)
    book.legacy=[...new Set([...(book.legacy||[]),...s.owned])]
    book.wins++
    if(s.danger)book.hard++
    if(s.record.perfect===s.record.repelled)book.perfect++
  }else book.losses++
  const {mode,index,seed,origin,danger,hp,record}=s
  book.history.unshift({mode,index,seed,origin,danger,hp,kills:record.kills,seconds:Math.round(record.seconds),won})
  book.history.length=Math.min(book.history.length,16)
  return true
}
function unlock(book,origin){
  return origin==='arc'||origin==='forge'||(origin==='swarm'&&book.seen.length>=5)
}
function checkBadges(book){
  return badges.filter(a=>a.test(book)).map(a=>a.id)
}
