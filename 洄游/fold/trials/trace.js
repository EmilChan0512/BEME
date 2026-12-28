'use strict'
// Read the events of this run only. A release can affect several enemies but
// remains one action. A zero and an unavailable part have different meanings.
const TrialTrace=(()=>{
  const rules={
    ...Object.fromEntries(Object.entries(TrialHeroes.cards).map(([id,part])=>[id,{[id]:Heroes.book[part.hero].skills[part.skill].name+'出手'}])),
    anchor:{pin:'钉住未护冰',protect:'护冰'},
    frost:{cast:'冰封',crack:'破冰',thaw:'自然解冻'},
    spring:{spring:'反弹'},
    flare:{aimed:'仰射出手'},
    plate:{lowWall:'首次余墙 ≤ 55'},
    shock:{fringe:'外圈命中'},
    star:{cast:'升空',manualDrop:'主动落星',timedDrop:'定时落星'},
    tether:{tether:'收索',pullback:'回拉前排'},
    sticky:{plant:'挂雷',trigger:'引爆',lostBomb:'失效'},
    pit:{pit:'陷入弹坑'},gate:{cast:'开门',returns:'回送'},bond:{cast:'连线',echoes:'传伤结算'},
    gather:{gather:'牵引'},hammer:{hammer:'压落'},echo:{echo:'回声'},
    rotor:{rotor:'有效切割'},bounce:{bounce:'弹跳'},seed:{seed:'藤蔓缠绕'},arcnet:{arcnet:'电网截击'},
    magnet:{magnet:'磁吸'},
    forge:{forge:'铸补'},
  }
  const counter=(key,label)=>({key,label,n:0,at:null,last:null,firstEvent:null,lastEvent:null})
  function aggregate(r,rows,identify) {
    const index=new Map(rows.flatMap(row=>row.metrics.map(m=>[m.key,m])))
    for (const [i,e] of r.events.entries()) {
      const m=index.get(identify(e))
      if (!m) continue
      m.n+=e.delta??1
      m.at??=e.frame
      m.last=e.frame
      m.firstEvent??=i
      m.lastEvent=i
    }
    return rows
  }
  function read(r) {
    const rows=r.plan.parts.map(id=>({id,metrics:Object.entries(rules[id]).map(([k,label])=>counter(k,label))}))
    return aggregate(r,rows,e=>e.type==='heroCast'?'skill_'+e.skill:e.type==='drop'?(e.manual?'manualDrop':'timedDrop'):e.type)
  }
  function hero(r) {
    if (!r.plan.hero) return []
    const rows=Heroes.profile(r.s).order.map(skill=>({skill,metrics:[
      counter('heroStart_'+skill,'起手'),counter('heroCast_'+skill,'出手'),
    ]}))
    return aggregate(r,rows,e=>e.skill?e.type+'_'+e.skill:null)
  }
  return {read,hero}
})()
