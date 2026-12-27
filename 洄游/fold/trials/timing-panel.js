'use strict'
// The sheet never settles a journey, saves a tape or queues a simulated move.
// Applying a row only prepares practice stops for the next real fight.
const TrialTimingPanel=(()=>{
  const T=TrialTiming, P=TrialPanels, K=TrialKit, G=TrialGrowth, A=TrialArt
  const failure=m=>m.result.status==='timeout'?'超时':m.result.status==='lost'?'失守':''
  const count=m=>m.attempts.filter(a=>!a.missed).length
  const ready=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  function row(m) {
    const b=m.result
    const remaining=failure(m)||(b.coreLeft===null?Math.ceil(b.wall):b.coreLeft)
    const extra=m.attempts.length?count(m)+' / '+m.attempts.length:'—'
    return '<button class="timingLine" data-timing="'+m.rule+'" data-leaks="'+b.leaks+
      '" data-left="'+(b.coreLeft??'')+'" data-casts="'+b.casts+'"><span>'+T.labels[m.rule]+
      '</span><b>'+remaining+'</b><span>'+b.leaks+'</span><span>'+b.casts+'</span><span>'+extra+'</span></button>'
  }
  function timeline(m) {
    const items=m.casts.map(c=>({at:c.at,key:'cast',text:(c.manual?'手动':'自动')+'施法 · '+c.targets.length+' 只'}))
    for (const a of m.attempts) {
      const text=a.missed?'未执行 · '+T.missed[a.missed]:TrialReel.command(a)
      const key=a.missed?'':'i'+m.tape.inputs.findIndex(e=>e.at===a.at && e.command.type===a.type)
      items.push({at:a.at,text,missed:a.missed,key})
    }
    return items.sort((a,b)=>a.at-b.at).map(a=>{
      const label='<b>'+a.at+' 帧</b><span>'+a.text+'</span>'
      if (a.at>m.tape.frames) return '<div>'+label+'</div>'
      return '<button data-time-frame="'+a.at+'" data-time-key="'+a.key+'" class="'+(a.missed?'skipped':'')+'">'+label+A.icon('play')+'</button>'
    }).join('')
  }
  function hint(id) {
    if (id==='off') return '开局关闭自动施法。是否出手仍由你决定。'
    if (id==='front'||id==='back') return '在第 120 帧暂停。按 '+(id==='front'?'E 选最小':'Shift + E 选最大')+'编号，或在场上点选目标。'
    const s=T.settings(id)
    return (s.need?'开局手动。阵内有 '+s.need+' 只时暂停。':'保留原自动。')+
      (s.after?'施法半秒后若仍能释放就暂停，按 Q 或点主按钮。':'不设提前释放提示。')
  }
  async function open(app,apply) {
    if (app.phase()!=='deploy') return
    const plan=structuredClone(app.plan()), mode=app.state().mode
    const core=app.growth()?G.core(app.journey()):null
    const rules=T.rules(plan), list=[]
    const same=()=>app.phase()==='deploy' && mode===app.state().mode && K.same(plan,app.plan()) &&
      (!app.growth()||G.core(app.journey())===core)
    P.open('出手对照 · 机器测算','<p role="status" id="timingProgress"></p>','timing')
    const progress=$('timingProgress')
    for (const rule of rules) {
      progress.textContent='按当前布防进行独立测算　'+(list.length+1)+' / '+rules.length
      await ready()
      if (!progress.isConnected || !$('sheet').open || !same()) return
      list.push(T.measure(plan,core,rule))
    }
    const meta=K.waves[plan.wave].name+'　双弩 '+(plan.rail+1)+' / 抛石 '+(plan.mortar+1)+
      (core===null?'':'　星核 '+core)+'　'+(plan.parts.map(id=>K.parts[id].name).join(' + ')||'原型')
    const how=(rules.length>3?'见一只或等三只均按阵内可命中数施法。半秒后尝试破冰或落星。':'')+
      '集火在第 120 帧选最小或最大编号。额外操作显示实际执行数 / 尝试数。'
    function table(initial='auto',top=0) {
      if (!same()) return
      P.open('出手对照 · 机器测算','<p>'+meta+'</p>'+
        '<div id="timingBoard"><div id="timingGrid" role="group" aria-label="出手方案"><div class="timingLine"><span>出手方式</span><span>'+
        (core===null?'剩墙':'星核')+'</span><span>漏伤</span><span>施法</span><span>额外操作</span></div>'+
        list.map(row).join('')+'</div><section id="timingDetail" aria-live="polite"></section></div>'+
        '<p class="machineNote">'+how+' 测算不会留档。练习仅覆盖下场的观察设置，不会代你出手。</p>'+
        '<footer class="buttons" id="timingActions"><button class="minor" id="timingReplay">测算回放</button>'+
        '<button class="primary" id="useTiming">用此设置练习</button></footer>','timing')
      const rows=$('timingGrid').querySelectorAll('[data-timing]')
      function select(m) {
        for (const btn of rows) btn.setAttribute('aria-pressed',String(btn.dataset.timing===m.rule))
        const b=m.result, details=$('timingDetail')
        const desc=(failure(m)||'结束')+'　'+b.seconds.toFixed(2)+' 秒　逃脱 '+b.escaped+'　剩墙 '+Math.ceil(b.wall)
        const special=plan.parts.includes('tether')?'　收索 '+b.tether+'　回拉 '+b.pullbacks:''
        const events=timeline(m)
        const missing=m.attempts.length-count(m)
        details.innerHTML='<strong>'+T.labels[m.rule]+'</strong><p>'+desc+special+'</p>'+
          (missing?'<p class="missedCount">未执行 '+missing+' 次 · '+[...new Set(m.attempts.filter(a=>a.missed).map(a=>T.missed[a.missed]))].join('、')+'</p>':'')+
          (events?'<div id="timingEvents">'+events+'</div>':'')+'<p>'+hint(m.rule)+'</p>'
        function watch(at,key) {
          const pos=$('sheetBody').scrollTop
          const scroll=$('timingEvents')?.scrollTop||0
          P.close()
          TrialReel.open(app,m.tape,()=>{
            table(m.rule,pos)
            if ($('timingEvents')) $('timingEvents').scrollTop=scroll
          },at,'machine',key)
        }
        for (const b of details.querySelectorAll('[data-time-frame]')) b.onclick=()=>watch(Number(b.dataset.timeFrame),b.dataset.timeKey)
        $('timingReplay').onclick=()=>watch(0)
        $('useTiming').onclick=()=>{
          if (!same()) return
          P.close()
          apply(T.settings(m.rule))
          app.notice('下一场练习 · '+T.labels[m.rule])
        }
      }
      for (const [i,btn] of rows.entries()) btn.onclick=()=>select(list[i])
      select(list.find(m=>m.rule===initial))
      $('sheetBody').scrollTop=top
    }
    table()
  }
  return {open}
})()
