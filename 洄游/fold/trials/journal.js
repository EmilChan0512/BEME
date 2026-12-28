'use strict'
const TrialJournal = (() => {
  const L=TrialArchive, R=TrialRun, G=TrialGrowth, D=TrialSupply, K=TrialKit
  const Store=TrialStorage, P=TrialPanels, A=TrialArt
  const name=log=>log.mode==='growth'?D.lengthName(log.scene.journey.options)+'成长':log.mode==='build'?'构筑':'遭遇'
  const checkedTrials=new WeakMap()
  const statuses={deploy:'待开战',paused:'暂停',finished:'已结束',pick:'待选牌',lost:'失守',timeout:'超时'}
  const records=Store.read('records',list=>{
    if (!Array.isArray(list)) throw Error('无效记录')
    // Validate each row when rendering. An unreadable entry stays in place
    // and can be exported separately without hiding everyone else's notes.
    return list
  },()=>[])
  const drafts=Store.read('drafts',data=>({range:L.review(data.range),growth:L.review(data.growth)}),
    ()=>({range:L.notes(),growth:L.notes()}))
  const scope=app=>app.growth()?'growth':'range'
  const date=new Intl.DateTimeFormat('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
  function escape(text) {
    return String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
  }
  const labels=parts=>parts.map(id=>K.parts[id].name).join(' + ')||'原型'
  function file(name,text,type='application/json') {
    const blob=new Blob([text],{type})
    const link=document.createElement('a'), url=URL.createObjectURL(blob)
    link.href=url
    link.download=name
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  const json=value=>JSON.stringify(value,null,2)+'\n'
  const download=value=>file('fold-'+value.mode+'-'+value.created+'.json',json(value))
  function add(record) {
    records.unshift(record)
    Store.write('records',records)
    return 0
  }
  function clearDraft(key) {
    drafts[key]=L.notes()
    Store.write('drafts',drafts)
  }
  function capture(app,consume=false) {
    const key=scope(app)
    const record=L.capture(app.state(),drafts[key])
    const index=add(record)
    if (consume) clearDraft(key)
    return index
  }
  // Store a branch point once. Two completed plays of the same battle still
  // receive separate records, since their human feedback can be different.
  function checkpoint(app,{mode=app.state().mode,predictedOnly=false,skipFresh=false}={}) {
    const key=mode==='growth'?'growth':'range'
    const draft=drafts[key], written=Object.keys(L.labels).some(id=>draft[id].trim())
    if (predictedOnly && !written) return
    const record=L.capture({...app.state(),mode},draft)
    const scene=JSON.stringify(record.scene)
    if (skipFresh && !written && scene===JSON.stringify(TrialSession.file(TrialSession.fresh())[key])) return
    const saved=records.some(other=>other?.mode===mode && other.revision===L.revision && JSON.stringify(other.scene)===scene &&
      (!written || Object.keys(L.labels).every(id=>!draft[id] || draft[id]===other.notes?.[id])) && readable(other))
    if (!saved) add(record)
    if (written) clearDraft(key)
  }
  function fields(ids,comments) {
    return ids.map(id=>{
      const short=['date','person'].includes(id)
      const control=short?'<input id="note-'+id+'" class="field" type="'+(id==='date'?'date':'text')+'" maxlength="80">':
        '<textarea id="note-'+id+'" class="field" rows="2" maxlength="2000"></textarea>'
      return '<label for="note-'+id+'">'+L.labels[id]+control+'</label>'
    }).join('')+(ids.includes('basis')?
      P.select('note-decision','人工意见',L.decisions,comments.decision):'')
  }
  function edit(app,index) {
    const before=index===null
    if (before && !['deploy','pick'].includes(app.phase())) return
    const comments=before?drafts[scope(app)]:records[index].notes
    const ids=before?L.intent:Object.keys(L.labels).filter(id=>!L.intent.includes(id))
    const intent=before?'':L.intent.filter(id=>comments[id]).map(id=>
      '<div><dt>'+L.labels[id]+'</dt><dd>'+escape(comments[id])+'</dd></div>').join('')
    P.open(before?'记录试玩前的预测':'试玩反馈',
      '<p>'+(before?'预测会随这个模式的下一场结算留档。':'只填写实际发生的行动和真人反馈。人工意见不会改变正式游戏，也不授权集成。')+'</p>'+
      (before?'':intent?'<h3>事前记录 · 只读</h3><dl class="testimony">'+intent+'</dl>':'<p>本场没有事前记录。可在下次布防或选牌时写预测。</p>')+
      (before?'':'<p>请在行动里注明是否使用练习暂停、减速或机器提示。</p>')+
      '<div class="notesForm">'+fields(ids,comments)+'</div><p role="alert" id="noteError"></p>'+
      '<footer><button id="saveNotes" class="primary">保存记录</button></footer>','notes')
    for (const id of ids) $('note-'+id).value=comments[id]
    $('saveNotes').onclick=()=>{
      const n={...comments}
      for (const id of ids) n[id]=$('note-'+id).value
      try {
        if (before) {
          drafts[scope(app)]=L.review(n)
          Store.write('drafts',drafts)
          P.close()
          if ($('reward').open) revealNote()
          else app.notice('预测已保存，将随下一场结算留档')
        } else {
          n.decision=$('note-decision').value
          records[index]=L.annotate(records[index],n)
          Store.write('records',records)
          detail(app,index)
        }
      } catch (error) { $('noteError').textContent=error.message }
    }
  }
  function readable(record) {
    try {
      L.inspect(record)
      if (record.mode!=='growth') return K.valid(record.scene.plan)
      const j=record.scene.journey
      if (!D.valid(j.options)) return false
      const deck=D.pool(j.options), limit=G.total(j)
      return Array.isArray(j.rounds) && j.rounds.length<=limit &&
        K.legal(j.picks,limit-1) && j.picks.every(id=>deck.includes(id)) &&
        (!Object.hasOwn(j,'kept') || D.keepable(j.options,j.picks[0]).includes(j.kept))
    } catch { return false }
  }
  function item(record,index,select=false) {
    if (!readable(record)) return '<button class="logRow" data-broken="'+index+'"><span>记录 '+(index+1)+
      ' · 版本不符或内容损坏</span><span>导出原文</span></button>'
    const growth=record.mode==='growth'
    const {journey:j,plan:p}=record.scene
    const hero=growth?j.options.hero:p.hero
    const info=(hero!==undefined?TrialHeroes.name(hero)+' · ':'')+
      (growth?'局号 '+j.options.seed+'　·　已打 '+j.rounds.length+' 潮':K.waves[p.wave].name)
    const parts=growth?j.picks:p.parts
    const run=record.scene.run
    const hint=(run && Number.isInteger(run.frames)?' · '+run.frames+' 帧':
      growth?' · '+D.courses[D.course(j.options)]:' · 布防')+
      (growth && j.options.trial?' · '+TrialNextPanel.label(j.options):'')+
      (growth && j.options.supply==='keep' && j.picks.length?' · '+(j.kept?'留牌 '+K.parts[j.kept].name:'不留牌'):'')
    const status=record.notes.decision==='pending'?'待定':L.decisions[record.notes.decision]
    const kind=select?'data-select-log':'data-record'
    const notes=record.notes, excerpt=notes.action || notes.prediction || notes.goal
    const brief=[notes.person,excerpt].filter(Boolean).join(' · ')
    const who=select && brief?'<small class="reviewer">'+escape(brief.slice(0,58))+(brief.length>58?'…':'')+'</small>':''
    return '<button class="logRow" '+kind+'="'+index+'"><span><b>'+name(record)+'　'+info+
      '</b><small>'+labels(parts)+hint+'</small>'+who+'</span><span><time>'+date.format(record.created)+
      '</time><small>'+status+(select?'':'　›')+'</small></span></button>'
  }
  function open(app,reference=null) {
    const pair=!!reference, raw=Store.originals()
    const list=records.map((log,i)=>pair && (log===reference||!readable(log)||
      (log.mode==='growth')!==(reference.mode==='growth'))?'':item(log,i)).filter(Boolean)
    const files={session:'进度',records:'档案',drafts:'预测'}
    const warnings=Store.messages().map(text=>'<p class="storeAlert">'+escape(text)+'</p>').join('')+
      [...raw.keys()].map(key=>'<button class="minor" data-raw-file="'+key+'">导出'+files[key]+'原文</button>').join(' ')
    const tools=pair?'<button class="minor" id="cancelPair">返回 A</button><p>选择记录 B。成长按潮次比较，自由对照场只和同类记录比较。</p>':
      '<div class="logActions"><button class="primary" id="pinRecord">保存当前</button>'+
      '<button class="minor" id="prediction">写预测</button><button class="minor" id="importRecord">导入</button>'+
      '<button class="minor" id="selectRecords">勾选导出</button>'+
      '<input type="file" id="importFile" accept=".json,application/json" hidden></div>'+
      '<p>结算和中途重布会自动留档。换牌、换局或载入前的预测留在原方案。记录只保存在本浏览器，导出后可跨设备复查。</p>'+
      warnings
    P.open(pair?'选择第二份记录':'实验记录',tools+
      '<div class="logSearch"><input type="search" id="findRecord" class="field" placeholder="局号、部件或原话" aria-label="搜索实验记录">'+
      '<output id="recordCount" for="findRecord"></output></div><output id="importProgress" aria-live="polite"></output>'+
      '<p role="alert" id="importError"></p><div class="logList">'+
      (list.join('')||'<p>'+(pair?'还需要同类实验的另一份记录。':'尚未留下战斗记录。可以先写预测，或保存当前配置。')+'</p>')+'</div>','records')
    const search=[...document.querySelectorAll('.logList button')].map(button=>{
      const log=records[Number(button.dataset.record)]
      const words=[button.textContent,log?Object.values(log.notes).join(' '):'']
      if (log?.mode==='growth') {
        const o=log.scene.journey.options
        words.push(D.profileName(o),D.supplyName(o))
      }
      return {button,text:words.join(' ').toLowerCase()}
    })
    $('findRecord').oninput=()=>{
      const filter=$('findRecord').value.trim().toLowerCase().split(/\s+/)
      let count=0
      for (const {button,text} of search) {
        button.hidden=!filter.every(token=>text.includes(token))
        if (!button.hidden) count++
      }
      $('recordCount').textContent=count+' / '+search.length
      if (!pair) $('selectRecords').disabled=!search.some(({button})=>!button.hidden && button.hasAttribute('data-record'))
    }
    $('findRecord').oninput()
    if (pair) {
      const back=log=>detail(app,records.indexOf(log))
      $('cancelPair').onclick=()=>back(reference)
      for (const b of document.querySelectorAll('[data-record]')) b.onclick=()=>{
        const other=records[Number(b.dataset.record)]
        try { TrialPairPanel.open(app,reference,other,back,file,escape) }
        catch (error) { $('importError').textContent='不能对照。'+error.message }
      }
      return
    }
    $('pinRecord').onclick=()=>detail(app,capture(app))
    $('prediction').hidden=!['deploy','pick'].includes(app.phase())
    $('prediction').onclick=()=>edit(app,null)
    const back=()=>open(app)
    $('selectRecords').onclick=()=>{
      const rows=search.filter(({button})=>!button.hidden && button.hasAttribute('data-record')).map(({button})=>{
        const index=Number(button.dataset.record), row=records[index]
        return {row,markup:item(row,index,true)}
      })
      if (rows.length) TrialCollectionPanel.selection(rows,back,file)
    }
    $('importRecord').onclick=()=>$('importFile').click()
    $('importFile').onchange=async e=>{
      const file=e.target.files?.[0]
      if (!file) return
      const error=$('importError'), progress=$('importProgress'), button=$('importRecord')
      if (button.disabled) return
      button.disabled=true
      error.textContent=''
      try {
        if (file.size>TrialCollection.bytes) throw Error('记录过大，无法载入')
        const data=JSON.parse(await file.text())
        if (!error.isConnected || !$('sheet').open) return
        if (data?.product===TrialCollection.product) {
          await TrialCollectionPanel.preview(data,records,progress,back,add=>{
            records.unshift(...add)
            const saved=Store.write('records',records)
            open(app)
            $('importProgress').textContent='已追加 '+add.length+' 份记录'+(saved?'':'，仅在当前页面保留')
          })
          return
        }
        if (!L.valid(data)) throw Error('记录格式或战斗回放不一致')
        if (error.isConnected && $('sheet').open) {
          const snapshot=JSON.stringify(data)
          const index=records.findIndex(r=>r?.created===data.created && JSON.stringify(r)===snapshot)
          detail(app,index<0?add(data):index)
        }
      } catch (err) {
        error.textContent='导入失败。'+(err instanceof SyntaxError?'文件不是有效 JSON。':err.message)
      } finally {
        button.disabled=false
        progress.textContent=''
        e.target.value=''
      }
    }
    for (const b of document.querySelectorAll('[data-record]')) b.onclick=()=>detail(app,Number(b.dataset.record))
    for (const b of document.querySelectorAll('[data-broken]')) b.onclick=()=>{
      const i=Number(b.dataset.broken)
      file('fold-unreadable-'+(i+1)+'.json',json(records[i]))
    }
    for (const b of document.querySelectorAll('[data-raw-file]')) b.onclick=()=>{
      const id=b.dataset.rawFile
      file('fold-unreadable-'+id+'.txt',raw.get(id),'text/plain;charset=utf-8')
    }
  }
  function roundInfo(tape,i,j) {
    const {plan,inputs,frames}=tape, b=j?.rounds[i]?.result || R.outcome(R.replay(tape))
    const before=j && i>0 ? D.draw(j.options,j.picks.slice(0,i-1),j.reroll===i,i===2?j.kept:null) : null
    const supply=before?'<p>候选 '+before.map(id=>K.parts[id].name).join(' / ')+
      '　领取 '+K.parts[j.picks[i-1]].name+(j.reroll===i?'　已换牌':'')+'</p>':''
    return '<section class="logRound"><header><b>'+(j?A.waves[i]+' · ':'')+K.waves[plan.wave].name+
      '</b><button class="minor" data-watch="'+i+'">'+A.icon('play')+'回放</button></header>'+
      '<p>'+labels(plan.parts)+'　双弩 '+(plan.rail+1)+' / 抛石 '+(plan.mortar+1)+'　'+inputs.length+' 次操作</p>'+supply+
      '<p>'+frames+' 帧　漏伤 '+b.leaks+'　逃脱 '+b.escaped+'　击破 '+b.kills+'　剩余墙 '+Math.ceil(b.wall)+'</p>'+
      (b.coreStart!==null?'<p>星核 '+b.coreStart+' → '+b.coreLeft+'</p>':'')+
      (b.status==='timeout'?'<p>超时　待出 '+b.queued+'　在场 '+b.alive+'</p>':'')+
      (b.hero?'<p>'+TrialHeroes.name(b.hero.id)+'　击破 '+b.hero.kills+'　伤害 '+Math.round(b.hero.damage)+'　倒下 '+b.hero.down+' 次</p>':'')+
      (plan.parts.length || plan.hero?'<button class="traceArchive" data-trace-archive="'+i+'">'+A.icon('journal')+TrialTracePanel.label(plan)+'</button>':'')+
      '<details><summary>开战参数</summary><pre>'+escape(JSON.stringify(plan,null,2))+'</pre></details></section>'
  }
  function detail(app,index) {
    const log=records[index]
    let summary
    try { summary=L.summary(log) } catch {
      P.open('无法验证记录','<p>战斗输入和本版本不一致，未覆盖现有进度。</p><button id="exportRecord" class="minor">导出原文</button>')
      $('exportRecord').onclick=()=>download(log)
      return
    }
    const {status,journey:j,plan}=summary, notes=log.notes, tapes=L.tapes(log)
    const info=j?'局号 '+j.options.seed+'　'+D.profileName(j.options)+'　'+D.supplyName(j.options)+
      '　'+D.courses[D.course(j.options)]:K.waves[plan.wave].name+'　'+labels(plan.parts)
    const testimony=Object.entries(L.labels).filter(([k])=>notes[k]).map(([k,label])=>
      '<div><dt>'+label+'</dt><dd>'+escape(notes[k])+'</dd></div>').join('')
    P.open(name(log)+' · '+(status==='won'?'守住'+D.lengthName(j.options):statuses[status]),
      '<div class="logActions"><button class="minor" id="allRecords">全部记录</button>'+
      '<button class="minor" id="compareRecord">对照另一份</button>'+
      (j?'<button class="minor" id="recordCode">组局码</button>':'')+
      '<button class="minor" id="exportRecord">导出 JSON</button><button class="minor" id="loadRecord">载入</button></div>'+
      '<p>'+info+'</p>'+(j?.options.supply==='keep' && j.picks.length?
        '<p>首手留牌　'+(j.kept?K.parts[j.kept].name:'不留')+'</p>':'')+
      (j?.options.trial?'<p>'+TrialNextPanel.label(j.options)+' · 换下 '+
        K.parts[TrialNext.removed(j.options)].name+'<br>'+TrialNextPanel.note(j)+'</p>':'')+
      '<p class="version">'+date.format(log.created)+'　·　'+log.revision+'</p>'+
      (tapes.length?tapes.map((t,i)=>roundInfo(t,i,j)).join(''):
        '<details><summary>布防方案</summary><pre>'+escape(JSON.stringify(plan,null,2))+'</pre></details>')+
      '<h3>人工意见 · '+L.decisions[notes.decision]+'</h3>'+
      (!notes.person||!notes.quote?'<p>待人工试玩。数据由战斗记录计算。</p>':'')+
      '<dl class="testimony">'+testimony+'</dl><button id="editNotes" class="minor">'+A.icon('note')+'记录反馈</button>','detail')
    $('allRecords').onclick=()=>open(app)
    $('compareRecord').onclick=()=>open(app,log)
    if (j) $('recordCode').onclick=()=>TrialCodePanel.open(app,j.options,()=>detail(app,index))
    $('editNotes').onclick=()=>edit(app,index)
    $('exportRecord').onclick=()=>download(log)
    $('loadRecord').onclick=()=>P.confirm('载入实验记录','当前方案会先另存一份记录。载入只改变对应模式的进度。','confirmLoad','载入',()=>{
      const before=app.state(), next=L.apply(log,before)
      const mode=log.mode
      checkpoint(app,{mode})
      app.restore(next)
    })
    for (const b of document.querySelectorAll('[data-trace-archive]')) b.onclick=()=>{
      const pos=$('sheetBody').scrollTop
      TrialTracePanel.open(app,tapes[Number(b.dataset.traceArchive)],()=>{detail(app,index);$('sheetBody').scrollTop=pos})
    }
    for (const b of document.querySelectorAll('[data-watch]')) b.onclick=()=>{
      const tape=tapes[Number(b.dataset.watch)]
      P.close()
      TrialReel.open(app,tape,()=>detail(app,index))
    }
  }
  function review(app) {
    const log=L.capture(app.state())
    const key=JSON.stringify(log.scene)
    const found=records.findIndex(r=>r?.mode===log.mode && JSON.stringify(r.scene)===key && readable(r))
    detail(app,found<0?add(log):found)
  }
  function revealNote() {
    const active=L.intent.some(k=>drafts.growth[k].trim())
    $('dealNote').textContent=active?'预测已记录 · 随下一潮留档':''
    $('dealNote').hidden=!active
  }
  return {capture,checkpoint,open,review,revealNote,predict:app=>edit(app,null),
    trialHistory:()=>TrialNext.scan(records,checkedTrials)}
})()
