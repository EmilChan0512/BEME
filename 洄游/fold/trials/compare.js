'use strict'
const TrialCompare = (() => {
  const K=TrialKit, S=TrialStudy, P=TrialPanels
  const unit = n=>n===null?'—':n>0?'+'+n:String(n)
  const format = x=>typeof x==='number'?String(+x.toFixed(3)):x
  const label = p=>p.parts.map(id=>K.parts[id].name).join(' + ')||'原型'
  function comparison(p,baseline,key) {
    if (key==='baseline') {
      const rows=S.measure([baseline,p]), changes=S.diff(baseline,p)
      const valid=rows.every(({result:r})=>r.status==='finished')
      const delta=valid?unit(rows[1].result.leaks-rows[0].result.leaks):'—'
      const diff=changes.map(d=>'<li><span>'+d.label+'</span><b>'+format(d.before)+' → '+format(d.after)+'</b></li>')
      return {rows,labels:['基线','当前'],note:'当前漏伤减基线漏伤为 '+delta+'。同时改变多项时不能归因给单件。',
        extra:'<h3>配置差异</h3><ul id="differences">'+(diff.join('')||'<li>两份方案相同</li>')+'</ul>'}
    }
    if (key==='well') {
      return {rows:S.measure([[],['magnet'],['forge']].map(parts=>({...p,parts}))),
        note:'同一口回收井，磁井和铸补互斥。实际击杀位置会改变残片供给。'}
    }
    if (key==='positions') {
      const pairs=S.deployment(p)
      return {rows:pairs.rows,labels:['锚霜 · 甲','锚霜 · 乙','寄弹 · 甲','寄弹 · 乙'],
        note:'甲为当前布防，乙为互换。甲减乙的漏伤差为 '+pairs.delta.map(unit).join(' 和 ')+
          (pairs.delta.includes(null)?'。超时组不可比较。':pairs.reversal?'。方向相反，还要更改间隔复查。':'。本次未见反向偏好。')}
    }
    const rows=S.measure(K.split(p,key)), d=S.interaction(rows)
    return {rows,note:d===null?'存在超时。该组不计算交互差值。':
      '交互差值 '+unit(d)+'。两个单件的漏伤相加，再减去合用和原型的漏伤。正值仍需追查触发时机。'}
  }
  function open(app,key) {
    const range=app.state().range, p=range.plan
    const tabs=p.wave==='salvage'?{well:'回收井'}:{ice:'锚箭与霜棺',impact:'寄雷与弹墙',positions:'布防交叉'}
    if (range.baseline) tabs.baseline='与基线比'
    const initial=p.parts.some(id=>['sticky','spring'].includes(id))?'impact':Object.keys(tabs)[0]
    if (!Object.hasOwn(tabs,key)) key=initial
    const data=comparison(p,range.baseline,key)
    const nav=Object.entries(tabs).map(([id,name])=>'<button data-comparison="'+id+'" aria-pressed="'+(key===id)+'">'+name+'</button>')
    const head=['方案','漏伤','逃脱','剩余墙','用时','在场 / 待出']
    const body=data.rows.map(({result:r,plan},i)=>{
      const name=data.labels?.[i]||label(plan)
      return '<tr><th><button class="chooseResult" data-use="'+i+'" title="设为当前方案">'+name+'</button></th>'+
        '<td data-loss>'+(r.status==='timeout'?'超时':r.leaks)+'</td><td>'+r.escaped+'</td><td>'+format(r.wall)+'</td>'+
        '<td>'+r.seconds.toFixed(2)+' s</td><td>'+r.alive+' / '+r.queued+'</td></tr>'
    }).join('')
    const list=data.rows.map(({first,plan,result:r},i)=>{
      const show=event=>event?'第 '+event.frame+' 帧':'无'
      const source={mortar:'抛石',rail:'双弩',impact:'落地',shard:'碎片',sticky:'寄雷',collision:'碰撞'}
      const ice='护冰 '+r.protect+'　破冰 '+r.shatters+'　同帧峰值 '+r.chain+
        '　首次 '+show(first.crack)+(first.crack?' · '+(source[first.crack.source]||'未明'):'')
      const impact='挂雷 '+r.planted+'　引爆 '+r.triggered+'　命中 '+r.hits+'　反弹 '+r.spring+'　碰撞 '+r.collisions+
        '　首次引爆 '+show(first.trigger)
      const resource='残片收入 '+r.found+'　消耗 '+r.spent+'　牵引 '+r.magnet+'　修复 '+format(r.repair)+'　重甲越中线 '+r.heavyPassed
      const notes=plan.wave==='salvage'?resource:key==='ice'?ice:key==='impact'?impact:
        '击破 '+r.kills+'　空中逃脱 '+r.airEscaped+'　首次漏怪 '+show(first.leak)+'　破墙 '+show(first.breach)
      return '<li><b>'+(data.labels?.[i]||label(plan))+'</b><span>'+notes+'</span></li>'
    }).join('')
    P.open('机器对照','<div class="comparisonTabs">'+nav.join('')+'</div>'+
      '<p>'+K.waves[p.wave].name+'　·　17 零件　·　无手动输入　·　限时 180 秒</p>'+
      '<div class="scrollTable"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'+
      '<p id="explanation">'+data.note+'</p>'+(data.extra||'')+
      '<h3>触发与失效</h3><ul class="eventsList">'+list+'</ul>'+
      '<p>点方案名带回布防。机器观测不代表人工体验结论。</p>','compare')
    for (const b of document.querySelectorAll('[data-comparison]')) b.onclick=()=>open(app,b.dataset.comparison)
    for (const b of document.querySelectorAll('[data-use]')) b.onclick=()=>{
      const selected=structuredClone(data.rows[Number(b.dataset.use)].plan)
      P.close()
      TrialRange.applyPlan(app,selected)
    }
  }
  return {open,comparison}
})()
