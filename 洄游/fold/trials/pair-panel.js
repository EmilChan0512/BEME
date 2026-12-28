'use strict'
const TrialPairPanel=(()=>{
  const P=TrialPanels, L=TrialArchive, K=TrialKit
  const reasons={
    plan:'包含未开战的布防方案。只核对条件，不比较战果。',
    opening:'开局条件不同。请逐项核对，不能把差异归给某次操作。',
    context:'局号、手牌或供给条件不同。暂不把差异归给某次操作。',
    unfinished:'包含战中记录或超时。仅比较共有时间内的操作与事件。',
    inputs:'开局相同，已记录的操作不同。',
    same:'开局与操作一致。',
  }
  const status={running:'战中',finished:'结束',lost:'失守',timeout:'超时'}
  const value=n=>n==null?'—':typeof n==='number'?String(+n.toFixed(5)):String(n)
  const parts=p=>p.parts.map(id=>K.parts[id].name).join(' + ')||'原型'
  const instructions=(side,command)=>{
    if (!side) return command?'无此操作':'无此事件'
    return command?TrialReel.command(side):TrialReel.describe(side)
  }
  function open(app,a,b,back,download,escape,i,j,position=0) {
    const result=TrialPair.compare(a,b,i,j)
    const {left,right,limit,shift,reason,input,event}=result
    const sides=[left,right], logs=[a,b]
    const change=shift===null?'':' 漏伤 B 减 A 为 '+(shift>0?'+':'')+shift+'。'
    const message=reasons[reason]+change
    const meta=(s,k)=>{
      const t=s.context
      const title=(t?'局号 '+t.seed+' · 第 '+t.tide+' 潮':K.waves[s.plan.wave].name)+' · '+parts(s.plan)
      return (k?'B':'A')+'　'+title
    }
    const menu=(side,id,k)=>{
      const options=Object.fromEntries(side.options.map(o=>[String(o.index),o.label]))
      return '<div><b>'+meta(side,k)+'</b><small>'+new Date(logs[k].created).toLocaleString('zh-CN',{hour12:false})+'</small>'+
        P.select(id,'查看',options,String(side.index))+'</div>'
    }
    const metrics=[
      ['状态',s=>s.result?status[s.result.status]:'未开战'],
      ['双弩 / 抛石',s=>(s.plan.rail+1)+' / '+(s.plan.mortar+1)],
      ['星核',s=>s.core===null?'—':s.core+(s.result?' → '+s.result.coreLeft:'')],
      ['漏伤 / 逃脱',s=>s.result?s.result.leaks+' / '+s.result.escaped:'—'],
      ['剩余墙',s=>s.result?Math.ceil(s.result.wall):null],['击破',s=>s.result?.kills],
      ['施法 / 操作',s=>s.result?s.result.casts+' / '+s.tape.inputs.length:'—'],
      ['帧数',s=>s.result?.frame],
    ].filter(([label])=>label!=='星核'||left.context)
    const stats=metrics.map(([label,get])=>[label,...sides.map(side=>value(get(side)))])
    if (left.context && logs.some(log=>log.scene.journey.options.supply==='keep')) {
      stats.push(['留给第二手',left.context.kept,right.context.kept])
    }
    const diffs=[...result.context,...result.differences].map(d=>[d.label,value(d.before),value(d.after)])
    function table(rows) {
      return '<table class="paired"><thead><tr><th scope="col">项目</th><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody>'+
        rows.map(([label,x,y])=>'<tr><th scope="row">'+escape(label)+'</th><td>'+escape(x)+'</td><td>'+
          escape(y)+'</td></tr>').join('')+'</tbody></table>'
    }
    const steps=[['pairInput','首个操作差异',input,true],['pairEvent','首个记录事件差异',event,false]]
    function step([id,title,at,command]) {
      const buttons=at?['left','right'].map((side,index)=>'<button data-pair-watch="'+side+
        '" data-at="'+at.frame+'">'+TrialArt.icon('play')+'<span>'+(index?'B':'A')+' · '+
        escape(instructions(at[side],command))+'</span></button>').join(''):''
      return '<div class="pairedStep" id="'+id+'" '+(limit===null?'hidden':'')+'><b>'+title+' · '+
        (at?at.frame+' 帧':'共有时段内相同')+'</b>'+(buttons?'<div>'+buttons+'</div>':'')+'</div>'
    }
    const notes=logs.map((l,k)=>{
      const testimony=Object.entries(L.labels).filter(([id])=>l.notes[id]).map(([id,label])=>[label,l.notes[id]])
      return {title:(k?'B':'A')+' · '+L.decisions[l.notes.decision],testimony}
    })
    const evidence=notes.map(n=>'<h3>'+n.title+'</h3><dl class="testimony">'+(n.testimony.length?
      n.testimony.map(([label,v])=>'<div><dt>'+label+'</dt><dd>'+escape(v)+'</dd></div>').join(''):'<dd>尚未填写</dd>')+'</dl>').join('')
    const limitText=limit===null?'':('仅核对第 0 至 '+limit+' 帧内的输入与已记录事件。事件差异不等于画面的首次变化。')
    P.open('两份记录对照','<div class="logActions"><button id="pairBack" class="minor">返回 A</button>'+
      '<button id="swapPair" class="minor">交换 A / B</button><button id="pairExport" class="minor">导出对照文本</button></div>'+
      '<div class="pairedSelect">'+menu(left,'pairLeft',0)+menu(right,'pairRight',1)+'</div>'+
      '<p id="pairKind">'+message+'</p><div class="pairedBoard"><div>'+table(stats)+'</div><div>'+
      steps.map(step).join('')+(limitText?'<p class="limit">'+limitText+'</p>':'')+
      '<section id="pairDifferences"><h3>开局与条件差异</h3>'+(diffs.length?table(diffs):'<p>未发现不同</p>')+'</section></div></div>'+
      '<details id="pairFeedback"><summary>查看两份记录的预测、原话与决定</summary>'+evidence+'</details>'+
      '<p class="limit">反馈对应整份记录。导出包含试玩人和原话，分享前请检查个人信息。</p>','pair')
    const again=(x,y)=>open(app,a,b,back,download,escape,x,y)
    $('pairLeft').onchange=()=>again(Number($('pairLeft').value),right.index)
    $('pairRight').onchange=()=>again(left.index,Number($('pairRight').value))
    $('pairBack').onclick=()=>back(a)
    $('swapPair').onclick=()=>open(app,b,a,back,download,escape,right.index,left.index)
    $('sheetBody').scrollTop=position
    for (const b of document.querySelectorAll('[data-pair-watch]')) b.onclick=()=>{
      const pos=$('sheetBody').scrollTop, side=result[b.dataset.pairWatch]
      const operation=!!b.closest('#pairInput'), value=(operation?input:event)[b.dataset.pairWatch]
      const key=!value?null:operation?'i'+side.tape.inputs.findIndex(e=>e.command===value):'e'+side.events.indexOf(value)
      P.close()
      TrialReel.open(app,side.tape,()=>{
        open(app,logs[0],logs[1],back,download,escape,left.index,right.index,pos)
      },Number(b.dataset.at),'pair',key)
    }
    $('pairExport').onclick=()=>{
      const kind=left.context?[...new Set(logs.map(log=>TrialSupply.lengthName(log.scene.journey.options)))].join('与')+'成长':'自由对照场'
      const lines=['折阵 · '+kind+' · 两份实验记录',message,limitText,'']
      for (const [k,side] of sides.entries()) {
        const log=logs[k]
        lines.push(meta(side,k),'记录版本 '+log.revision+'　'+new Date(log.created).toISOString(),
          '原始档案 fold-'+log.mode+'-'+log.created+'.json','开局配置 '+JSON.stringify(side.plan))
        if (side.context) {
          const c=side.context
          const options=log.scene.journey.options
          lines.push('组局码 '+TrialSetupCode.encode(options))
          if (options.supply==='keep') lines.push('首手留牌 '+c.kept)
          lines.push(c.course+'　'+c.profile+'　'+c.supply+'　'+c.reroll,'局间试用 '+c.trial,'候选池 '+c.pool,'本手 '+c.hand+'　领取 '+c.pick)
        }
        lines.push('')
      }
      lines.push('项目　|　A　|　B',...stats.map(r=>r.join('　|　')),'','条件差异',...(diffs.length?diffs.map(r=>r.join('　|　')):['无']))
      if (limit!==null) for (const [,title,at,command] of steps) {
        lines.push('',title+'　'+(at?at.frame+' 帧':'共有时段内相同'))
        if (at) lines.push('A　'+instructions(at.left,command),'B　'+instructions(at.right,command))
      }
      for (const n of notes) lines.push('',n.title,...n.testimony.map(([label,v])=>label+'　'+v))
      lines.push('','此文本用于评审。实际行动按原始档案回放核对。人工意见不自动授权集成。','')
      download('fold-compare-'+a.created+'-'+b.created+'.txt',lines.join('\n'),'text/plain;charset=utf-8')
    }
  }
  return {open}
})()
