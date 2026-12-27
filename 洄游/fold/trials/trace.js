'use strict'
// Read the events of this run only. A release can affect several enemies but
// remains one action. A zero and an unavailable part have different meanings.
const TrialTrace=(()=>{
  const rules={
    anchor:{pin:'钉住未护冰',protect:'护冰'},
    frost:{cast:'冰封',crack:'破冰',thaw:'自然解冻'},
    spring:{spring:'反弹'},
    flare:{aimed:'仰射出手'},
    plate:{lowWall:'首次余墙 ≤ 55'},
    shock:{fringe:'外圈命中'},
    star:{cast:'升空',manualDrop:'主动落星',timedDrop:'定时落星'},
    tether:{tether:'收索',pullback:'回拉前排'},
    sticky:{plant:'挂雷',trigger:'引爆',lostBomb:'失效'},
    magnet:{magnet:'磁吸'},
    forge:{forge:'铸补'},
  }
  function read(r) {
    const rows=r.plan.parts.map(id=>({id,metrics:Object.entries(rules[id])
      .map(([key,label])=>({key,label,n:0,at:null,last:null,firstEvent:null,lastEvent:null}))}))
    const index=new Map(rows.flatMap(row=>row.metrics.map(m=>[m.key,m])))
    for (const [i,e] of r.events.entries()) {
      const key=e.type==='drop'?(e.manual?'manualDrop':'timedDrop'):e.type
      const m=index.get(key)
      if (!m) continue
      m.n++
      m.at??=e.frame
      m.last=e.frame
      m.firstEvent??=i
      m.lastEvent=i
    }
    return rows
  }
  return {read}
})()
