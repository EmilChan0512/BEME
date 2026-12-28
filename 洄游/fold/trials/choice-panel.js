'use strict'
const TrialChoicePanel=(()=>{
  const K=TrialKit, G=TrialGrowth, C=TrialChoice, A=TrialArt, P=TrialPanels
  const title=id=>id?K.parts[id].name:'不添新件'
  const name=wave=>K.waves[wave].name
  const stages=['','起步 · 第一手','成形 · 第二手','应变 · 第三手','决战 · 第四手']
  const count=j=>Math.min(G.total(j)-1,j.rounds.filter(r=>r.result.status==='finished').length)
  function history(r,allowRetry) {
    if (!r || r.status!=='spent') return ''
    const parts=ids=>ids.map(title).join('、')||'无'
    const row=(label,ids)=>'<div><dt>'+label+'</dt><dd>'+parts(ids)+'</dd></div>'
    return '<details id="redrawPast"><summary>换牌记录 · 新换入 '+r.fresh+' 件 · 重复 '+r.kept.length+' 件</summary>'+
      '<dl>'+row('换牌前',r.old)+row('换出',r.removed)+row('换入',r.added)+row('重复',r.kept)+'</dl>'+
      (allowRetry?'<button class="minor" id="redrawBack">从换牌前另试</button>':'')+'</details>'
  }
  function open(app,step=count(app.journey()),show=false) {
    const source=app.journey(), j=C.snapshot(source,step), plan=G.plan(j), hand=G.hand(j)
    const active=G.phase(source)==='pick' && step===count(source)
    const redraw=C.redraw(j), spent=redraw?.status==='spent'
    const tabs=Array.from({length:count(source)},(_,i)=>'<button data-turn="'+(i+1)+
      '" aria-pressed="'+(i+1===step)+'">'+stages[i+1]+'</button>').join('')
    const taken=source.picks[step-1], b=source.rounds[step]?.result
    const past=taken?'<p>原选择 · '+title(taken)+(b?'　星核 '+b.coreStart+' → '+b.coreLeft:'')+'</p>':''
    const belt=hand.map(id=>'<span>'+A.gem(id)+title(id)+'</span>').join('')
    P.open('成长对照',
      '<div id="turns">'+tabs+'</div>'+
      '<div id="turnMeta">局号 '+j.options.seed+'　·　星核 '+G.core(j)+' / '+G.capacity+'　·　'+
      name(plan.wave)+(plan.hero?'　·　'+TrialHeroes.name(plan.hero):'')+
      (j.picks.length?'　·　已带'+j.picks.map(title).join('、'):'')+'</div>'+
      '<div id="snapshotHand">'+belt+'</div>'+past+
      history(redraw,!active && !!source.rounds[step])+
      (step===2?TrialKeepPanel.history(source):'')+
      '<div id="choiceActions">'+(active?'<button class="minor" id="choiceNote">写预测</button>':
        '<button class="minor" id="returnTurn">回到这手牌</button>')+
      '<button class="minor" id="choiceRecords">实验记录</button></div>'+
      '<div id="beforeMeasure"><p>看到这手牌，想守哪一段桥？准备换位置、等一次施法，还是保留现在的布防？</p>'+
      '<button class="minor" id="peekOptions">展开机器对照</button>'+
      '<p>对照会显示不同选法的结果。可先关闭此窗，自行试玩。</p></div>'+
      '<div id="pressures" hidden></div>','choice')
    for (const btn of $('turns').querySelectorAll('button')) {
      btn.onclick=()=>open(app,Number(btn.dataset.turn),!$('pressures').hidden)
    }
    $('choiceRecords').onclick=()=>TrialJournal.open(app)
    if ($('rekeep')) $('rekeep').onclick=()=>{
      TrialKeepPanel.offer(C.snapshot(source,1),source.picks[0],kept=>{
        if (app.journey()===source) app.resumeChoice(C.rekeep(source,kept))
      },()=>open(app,step),true)
    }
    if ($('redrawBack')) $('redrawBack').onclick=()=>P.confirm('从换牌前另试',
      '当前局会先留档。按上潮结束时的星核和塔位，从原手牌重新选择。本次复试仍是全局一次换牌。',
      'confirmRedraw','开始复试',()=>{
        if (app.journey()===source) app.resumeChoice(C.revisit(source,step))
      })
    function apply(next) {
      if (app.journey()!==source) return
      if (active) {
        P.close()
        app.resumeChoice(next,true)
      } else P.confirm('回到'+stages[step],'将先存下当前进度。回退后保留此前的战斗、耐久和已使用的换牌机会。',
        'confirmTurn','回到此处',()=>{if (app.journey()===source) app.resumeChoice(next)})
    }
    if (active) $('choiceNote').onclick=()=>TrialJournal.predict(app)
    else $('returnTurn').onclick=()=>apply(j)
    function evaluate() {
      $('beforeMeasure').hidden=true
      const view=$('pressures')
      view.hidden=false
      const threats=Object.fromEntries(C.threatsFor(j).map(k=>[k,name(k)+(k===plan.wave?' · 本潮':'')]))
      const offsets=Object.fromEntries(C.offsets.map(n=>[n,n?(n>0?'+':'')+n.toFixed(2)+' 秒':'原间隔']))
      view.innerHTML=(spent?'<div id="handSwitch" role="group" aria-label="测算手牌">'+
        '<button id="oldHand">换牌前</button><button id="currentHand">换牌后</button></div>':'')+
        '<div id="trialFilters">'+P.select('choiceThreat','来敌',threats,plan.wave)+
        P.select('choiceOffset','间隔',offsets,0)+'</div><p id="choiceContext"></p>'+
        '<table id="choiceRows"></table><section id="trialResult" aria-live="polite"></section>'+
        '<div class="buttons"><button class="minor" id="viewOption">测算回放</button>'+
        '<button class="primary" id="takeOption">按此布防</button></div>'+
        '<p class="machineNote">只测下一潮 · 自动施法，无手动输入。点剩余星核查看详情。测算不会写入战斗记录。</p>'
      let table, selected, old=false
      const resolve=(id,side)=>table.rows.find(r=>r.id===id).options[side==='a'?0:1]
      function choose(id,side) {
        selected={id,side}
        const option=resolve(id,side)
        const {result:r,first}=option
        const key=(id||'none')+'-'+side
        for (const el of view.querySelectorAll('[data-option]')) {
          el.setAttribute('aria-pressed',String(el.dataset.option===key))
        }
        const lead=['leak','breach','cast','pin','tether','spring','crack','drop'].map(k=>first[k]).filter(Boolean)
        const describe=e=>(e.frame/60).toFixed(2)+' 秒 · '+TrialReel.describe(e)
        const points=[first.leak,first.breach,lead.find(e=>e!==first.leak && e!==first.breach)].filter(Boolean)
        const state=r.status==='lost'?'星核失守':r.status==='timeout'?'超时':'守住'
        $('trialResult').innerHTML='<strong>'+title(id)+' · '+(side==='a'?'甲':'乙')+'　'+state+'</strong>'+
          '<span>漏伤 '+r.leaks+'　逃脱 '+r.escaped+'　剩余墙 '+Math.ceil(r.wall)+'　'+r.seconds.toFixed(2)+' 秒</span>'+
          (r.status==='timeout'?'<span>在场 '+r.alive+'　待出 '+r.queued+'　不计胜负</span>':'')+
          '<small>'+points.sort((a,b)=>a.frame-b.frame).map(describe).join('　')+'</small>'
        $('takeOption').hidden=!id || !table.live
        $('takeOption').textContent=active?'领牌并布防':'回退并布防'
        $('takeOption').onclick=()=>{
          if (!id || !table.live) return
          TrialKeepPanel.offer(j,id,kept=>{
            const next=G.pick(j,id,kept)
            apply(side==='a'?next:G.swap(next))
          },()=>open(app,step,true))
        }
        $('viewOption').onclick=()=>{
          P.close()
          TrialReel.open(app,option.tape,()=>{
            open(app,step,true)
            $('choiceThreat').value=table.wave
            $('choiceOffset').value=String(table.delta)
            if (old) $('oldHand').click()
            else $('choiceOffset').onchange()
            const el=document.querySelector('[data-option="'+key+'"]')
            el.click()
            el.focus()
          },0,'machine')
        }
      }
      function render() {
        if (spent) {
          $('oldHand').setAttribute('aria-pressed',String(old))
          $('currentHand').setAttribute('aria-pressed',String(!old))
        }
        table=(old?C.previousTable:C.table)(j,$('choiceThreat').value,Number($('choiceOffset').value))
        const setup=K.config(table.rows[0].options[0].plan)
        $('choiceContext').textContent=(old?'换牌前 · 仅供回放':table.live?'本潮 · 可领牌':'假设 · 仅供回放')+'　'+setup.count+' 只　间隔 '+setup.spacing+
          ' 秒　甲为双弩 '+(table.rail+1)+' / 抛石 '+(table.mortar+1)+'，乙对调'
        const rows=table.rows.map(row=>{
          const id=row.id
          const cells=row.options.map(({result:r},i)=>{
            const value=r.status==='lost'?'失守':r.status==='timeout'?'超时':String(r.coreLeft)
            return '<td><button data-option="'+(id||'none')+'-'+(i?'b':'a')+'" data-condition="'+r.status+
              '" aria-label="'+title(id)+' 布防'+(i?'乙':'甲')+' 星核 '+value+'">'+value+'</button></td>'
          }).join('')
          return '<tr><th scope="row">'+title(id)+'</th>'+cells+'</tr>'
        }).join('')
        $('choiceRows').innerHTML='<thead><tr><th scope="col">强化</th><th scope="col">甲 · 剩星核</th>'+
          '<th scope="col">乙 · 剩星核</th></tr></thead><tbody>'+rows+'</tbody>'
        for (const el of $('choiceRows').querySelectorAll('button')) el.onclick=()=>{
          const [id,side]=el.dataset.option.split('-')
          choose(id==='none'?null:id,side)
        }
        const id=selected?selected.id:taken
        choose(table.hand.includes(id)?id:null,selected?.side||'a')
      }
      if (spent) {
        $('oldHand').onclick=()=>{old=true;render()}
        $('currentHand').onclick=()=>{old=false;render()}
      }
      $('choiceThreat').onchange=$('choiceOffset').onchange=render
      render()
    }
    $('peekOptions').onclick=evaluate
    if (show) evaluate()
  }
  return {open}
})()
