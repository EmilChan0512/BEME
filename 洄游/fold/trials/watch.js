'use strict'
// Debugger settings belong to this page only. A breakpoint never edits a
// battle or its tape. Turning off autocast at the start is an explicit input.
const TrialWatch=(()=>{
  const R=TrialRun, P=TrialPanels, A=TrialArt
  const wishes=new WeakMap(), cursors=new WeakMap()
  const labels={
    none:'不暂停',frame:'指定帧',ready:'可手动施法',cast:'施放法阵',crack:'破冰',protect:'护冰',thaw:'自然解冻',
    heroStart:'英雄起手',heroCast:'英雄出手',heroDown:'英雄倒下',heroRevive:'英雄复起',
    returns:'双门回送',echoes:'红线传伤',pit:'陷入弹坑',gather:'引潮',hammer:'落槌',echo:'鸣墙',rotor:'驻锯切割',
    bounce:'锯片弹跳',seed:'藤蔓缠绕',arcnet:'电网截击',
    pin:'钉住',drop:'落星',plant:'挂雷',trigger:'寄雷引爆',lostBomb:'寄雷失效',spring:'反弹',tether:'收索',
    ram:'冲撞',breach:'折墙倒塌',leak:'漏伤',magnet:'磁吸',forge:'铸补',heavy:'重甲过中线',
    pullback:'实际回拉前排',fringe:'扩散弹外圈命中',aimed:'追星矢仰射',lowWall:'余墙首次降到 55 以内',
  }
  function available(plan) {
    const keys=['none','frame','leak','breach','ram']
    if (plan.hero) keys.push('heroStart','heroCast','heroDown','heroRevive')
    if (plan.wave==='salvage') keys.push('heavy')
    const byId={
      frost:['ready','cast','crack','thaw'],star:['ready','cast','drop'],anchor:['pin'],
      sticky:['plant','trigger','lostBomb'],spring:['spring'],magnet:['magnet'],forge:['forge'],tether:['tether','pullback'],
      shock:['fringe'],flare:['aimed'],plate:['lowWall'],
    }
    for (const id of plan.parts) {
      const part=TrialKit.parts[id]
      if (part.counter) keys.push(part.counter)
      if (id==='bond' || id==='gate') keys.push('ready','cast')
      keys.push(...(byId[id]||[]))
    }
    if (plan.parts.includes('anchor') && plan.parts.includes('frost')) keys.push('protect')
    const options=Object.fromEntries(keys.map(id=>[id,labels[id]]))
    if (plan.hero) for (const [key,skill] of Object.entries(Heroes.book[plan.hero].skills)) {
      options['heroStart:'+key]=skill.name+' · 起手'
      options['heroCast:'+key]=skill.name+' · 出手'
    }
    return options
  }
  const empty=()=>({key:'none',frame:0,manual:false,need:0,after:0})
  const training=c=>!!(c.need||c.after)
  const trainingText=c=>[c.need&&c.need+' 只入阵',c.after&&'施法后 '+c.after+' 帧'].filter(Boolean).join(' · ')
  const branch=app=>app.growth()?app.state().growth:app.state().range
  function wish(app) {
    const owner=branch(app)
    if (!wishes.has(owner)) wishes.set(owner,empty())
    const setup=wishes.get(owner), possible=available(app.plan())
    if (!possible[setup.key]) setup.key='none'
    if (!possible.cast) Object.assign(setup,{manual:false,need:0,after:0})
    return setup
  }
  function cursor(r) {
    if (!cursors.has(r)) cursors.set(r,{...empty(),n:r.events.length,latest:r.events.at(-1),hit:''})
    return cursors.get(r)
  }
  function launch(app) {
    const r=app.run(), setup=wish(app)
    Object.assign(cursor(r),setup,{trigger:available(r.plan)[setup.key]})
    if (setup.manual) R.play(r,{type:'auto',on:false})
    wishes.delete(branch(app))
  }
  // A practice stop only suspends the clock. Skipping one must not fire a
  // command or pause repeatedly while the same group remains in range.
  function practice(r,c) {
    const s=r.s
    if (c.follow && r.frame>=c.follow.due) {
      const {start}=c.follow
      c.follow=null
      const action=start===s.seal.start && TrialTiming.release(r)
      if (action) return action.type==='drop'?'可落星':'可破冰 #'+action.id
    }
    if (c.need) {
      const count=!s.lab.magic.auto && Magic.ready(s)?Magic.targets(s).length:0
      const before=c.inRange
      c.inRange=count>=c.need
      if (c.inRange && !before) return count+' 只入阵'
    }
    return ''
  }
  function check(r) {
    const c=cursor(r), key=c.key
    c.hit=''
    let match=null
    for (;c.n<r.events.length;c.n++) {
      const next=r.events[c.n]
      if (next.type===key || next.skill && next.type+':'+next.skill===key) match??=next
      if (next.type==='cast') {
        c.inRange=false
        if (c.after) c.follow={due:next.frame+c.after,start:r.s.seal.start}
      }
      if (!c.latest || next.frame!==c.latest.frame || ['leak','breach','cast','trigger'].includes(next.type)) c.latest=next
    }
    if (!R.active(r)) return false
    const tip=training(c)?practice(r,c):''
    const once=!!match || key==='frame' && r.frame>=c.frame || key==='ready' && Magic.canCast(r.s)
    if (!once && !tip) return false
    c.hit=tip || (match?TrialReel.describe(match):key==='frame'?'抵达第 '+r.frame+' 帧':labels[key])
    if (once) c.key='none'
    return true
  }
  function tick(app) {
    const live=app.live()
    $('watch').hidden=!live && app.phase()!=='deploy'
    if ($('watch').hidden) return
    const r=app.run(), c=live?cursor(r):wish(app)
    if (live && !app.paused()) c.hit=''
    const message=live && c.latest && r.frame-c.latest.frame<96?TrialReel.describe(c.latest):''
    const trigger=c.key==='frame'?'第 '+c.frame+' 帧':labels[c.key]||c.trigger||available(app.plan())[c.key]
    const guide=training(c)?trainingText(c):c.manual && !live?'开局手动':'战斗观察'
    const text=c.hit || (c.key!=='none'?'停在 · '+trigger:message || guide)
    if ($('watchEvent').textContent!==text) {
      $('watchEvent').textContent=text
      $('watch').title=text+' · 战斗观察 T'
    }
    $('watch').classList.toggle('match',!!c.hit || c.key!=='none'||training(c))
  }
  const thresholds={0:'不设门槛',1:'入阵 1 只',2:'入阵 2 只',3:'入阵 3 只',4:'入阵 4 只'}
  const delays={0:'不暂停',15:'0.25 秒 · 15 帧',30:'0.50 秒 · 30 帧',45:'0.75 秒 · 45 帧',60:'1 秒 · 60 帧'}
  function drill(c,live) {
    if (live) return training(c)?'<div id="practiceState"><span>练习暂停 · '+trainingText(c)+'</span>'+
      '<button id="stopPractice" class="minor">结束练习暂停</button></div>':''
    return '<fieldset id="drill"><legend>出手练习 · 反复暂停</legend>'+
      P.select('enterPause','可施法时',thresholds,String(c.need))+
      P.select('releasePause','施法后',delays,String(c.after))+
      '<p>选入阵数量会关闭自动施法。暂停时可按 Q 出手，或直接继续。已经破冰、落地或阵内没有目标时跳过释放提示。</p></fieldset>'
  }
  function open(app) {
    if (!app.live() && app.phase()!=='deploy') return
    if (app.live()) app.pause(true)
    const r=app.run(), c=r?cursor(r):wish(app), options=available(app.plan())
    const at=r?.frame||0
    const manual=!r && options.cast
    const intro=r?'第 '+at+' 帧　·　'+(at/60).toFixed(2)+' 秒　·　'+r.inputs.length+' 次操作':
      '设好观察条件再迎战。仅本次战斗生效。'
    const log=r?'<h3>战斗过程 · 新近事件在前</h3><div id="watchHistory"></div>':''
    P.open('战斗观察','<p>'+intro+'</p><div class="settings">'+
      P.select('stopEvent','单次暂停',options,c.key)+
      '<label class="setting" id="stopAt"><span>目标帧</span><input id="stopFrame" type="number" min="'+(at+1)+
      '" max="'+R.limit+'" value="'+(c.frame>at?c.frame:Math.min(at+60,R.limit))+'"></label>'+
      (manual?'<label id="manualHead"><input type="checkbox" id="startManual" '+(c.manual?'checked':'')+'>开局关闭自动施法，记作第 0 帧操作</label>':'')+
      (options.cast?drill(c,!!r):'')+
      '</div><p id="stopInfo"></p><div class="buttons">'+
      (r?'':'<button class="minor" id="timingCompare">展开机器对照</button>')+
      (r && (r.plan.parts.length || r.plan.hero)?'<button class="minor" id="traceWatch">'+TrialTracePanel.label(r.plan)+'</button>':'')+
      '<button id="setStop" class="primary"></button></div>'+log,'watch')
    if (!r) $('timingCompare').onclick=()=>TrialTimingPanel.open(app,setup=>{
      Object.assign(c,setup)
      tick(app)
    })
    if ($('traceWatch')) $('traceWatch').onclick=()=>TrialTracePanel.open(app,R.tape(r),()=>open(app))
    function update() {
      const key=$('stopEvent').value, onFrame=key==='frame'
      $('stopAt').hidden=!onFrame
      $('setStop').disabled=onFrame && (!$('stopFrame').validity.valid || !$('stopFrame').value)
      $('setStop').textContent=!r?'保存观察设置':key==='none'?'继续战斗':'继续至触发'
      const auto=r?r.s.lab.magic.auto:!$('startManual')?.checked
      const repeat=manual?(Number($('enterPause').value)||Number($('releasePause').value)):training(c)
      $('stopInfo').textContent=$('setStop').disabled?'目标帧应在 '+(at+1)+' 到 '+R.limit+' 之间。':
        key==='ready' && auto?'自动施法可能先发动。要控制出手时机，请先关闭自动施法。':
        repeat?'练习会在每次符合条件时暂停。单次暂停另计。刷新清除观察设置，保留已执行的操作。':
        key==='none'?'不设暂停条件。观察设置不会写入回放。':
        '命中后暂停一次。未触发则继续到结算。刷新页面后条件清除。'
    }
    $('stopEvent').onchange=$('stopFrame').oninput=update
    if (manual) {
      const toggle=$('startManual')
      let requested=c.manual && !c.need
      toggle.onchange=()=>{requested=toggle.checked;update()}
      $('releasePause').onchange=update
      $('enterPause').onchange=()=>{
        toggle.disabled=Number($('enterPause').value)>0
        toggle.checked=toggle.disabled||requested
        update()
      }
      $('enterPause').onchange()
    }
    if ($('stopPractice')) $('stopPractice').onclick=()=>{
      Object.assign(c,{need:0,after:0,follow:null,hit:'',inRange:false})
      $('practiceState').hidden=true
      update()
      tick(app)
    }
    update()
    $('setStop').onclick=()=>{
      if (r!==app.run()) return
      c.key=$('stopEvent').value
      c.trigger=options[c.key]
      c.frame=c.key==='frame'?$('stopFrame').valueAsNumber:0
      if (manual) {
        c.manual=$('startManual').checked
        c.need=Number($('enterPause').value)
        c.after=Number($('releasePause').value)
      }
      P.close()
      if (r) app.pause(false)
      tick(app)
    }
    if (!r) return
    const entries=[
      ...r.events.map((e,i)=>({at:e.frame,key:'e'+i,event:true,desc:TrialReel.describe(e)})),
      ...r.inputs.map((e,i)=>({at:e.at,key:'i'+i,desc:'操作 · '+TrialReel.command(e.command)})),
    ].sort((a,b)=>b.at-a.at)
    const list=$('watchHistory')
    if (!entries.length) list.textContent='尚无事件'
    for (const entry of entries) {
      const el=document.createElement('button')
      el.dataset[entry.event?'jumpEvent':'jumpInput']=entry.at
      el.innerHTML='<b>'+entry.at+' 帧</b><span></span>'+A.icon('play')
      el.querySelector('span').textContent=entry.desc
      el.onclick=()=>{
        P.close()
        TrialReel.open(app,R.tape(r),()=>open(app),entry.at,'observe',entry.key)
      }
      list.append(el)
    }
  }
  return {launch,check,tick,open}
})()
