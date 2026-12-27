'use strict'
// Debugger settings belong to this page only. A breakpoint never edits a
// battle or its tape. Turning off autocast at the start is an explicit input.
const TrialWatch=(()=>{
  const R=TrialRun, P=TrialPanels, A=TrialArt
  const wishes=new WeakMap(), cursors=new WeakMap()
  const labels={
    none:'不暂停',frame:'指定帧',ready:'可手动施法',cast:'施放法阵',crack:'破冰',protect:'护冰',thaw:'自然解冻',
    pin:'钉住',drop:'落星',plant:'挂雷',trigger:'寄雷引爆',lostBomb:'寄雷失效',spring:'反弹',tether:'收索',
    ram:'冲撞',breach:'折墙倒塌',leak:'漏伤',magnet:'磁吸',forge:'铸补',heavy:'重甲过中线',
  }
  function available(plan) {
    const keys=['none','frame','leak','breach','ram']
    if (plan.wave==='salvage') keys.push('heavy')
    const byId={
      frost:['ready','cast','crack','thaw'],star:['ready','cast','drop'],anchor:['pin'],
      sticky:['plant','trigger','lostBomb'],spring:['spring'],magnet:['magnet'],forge:['forge'],tether:['tether'],
    }
    for (const id of plan.parts) keys.push(...(byId[id]||[]))
    if (plan.parts.includes('anchor') && plan.parts.includes('frost')) keys.push('protect')
    return Object.fromEntries(keys.map(id=>[id,labels[id]]))
  }
  const empty=()=>({key:'none',frame:0,manual:false})
  const branch=app=>app.growth()?app.state().growth:app.state().range
  function wish(app) {
    const owner=branch(app)
    if (!wishes.has(owner)) wishes.set(owner,empty())
    const setup=wishes.get(owner), possible=available(app.plan())
    if (!possible[setup.key]) setup.key='none'
    if (!possible.cast) setup.manual=false
    return setup
  }
  function cursor(r) {
    if (!cursors.has(r)) cursors.set(r,{...empty(),n:r.events.length,latest:r.events.at(-1),hit:''})
    return cursors.get(r)
  }
  function launch(app) {
    const r=app.run(), setup=wish(app)
    Object.assign(cursor(r),setup)
    if (setup.manual) R.play(r,{type:'auto',on:false})
    wishes.delete(branch(app))
  }
  function check(r) {
    const c=cursor(r), key=c.key
    c.hit=''
    let match=null
    for (;c.n<r.events.length;c.n++) {
      const next=r.events[c.n]
      if (next.type===key) match??=next
      if (!c.latest || next.frame!==c.latest.frame || ['leak','breach','cast','trigger'].includes(next.type)) c.latest=next
    }
    if (key==='none' || !R.active(r)) return false
    if (!match && !(key==='frame' && r.frame>=c.frame) && !(key==='ready' && Magic.canCast(r.s))) return false
    c.hit=match?TrialReel.describe(match):key==='frame'?'抵达第 '+r.frame+' 帧':labels[key]
    c.key='none'
    return true
  }
  function tick(app) {
    const live=app.live()
    $('watch').hidden=!live && app.phase()!=='deploy'
    if ($('watch').hidden) return
    const r=app.run(), c=live?cursor(r):wish(app)
    if (live && !app.paused()) c.hit=''
    const message=live && c.latest && r.frame-c.latest.frame<96?TrialReel.describe(c.latest):''
    const trigger=c.key==='frame'?'第 '+c.frame+' 帧':labels[c.key]
    const text=c.hit || (c.key!=='none'?'停在 · '+trigger:message || (c.manual && !live?'开局手动':'战斗观察'))
    if ($('watchEvent').textContent!==text) {
      $('watchEvent').textContent=text
      $('watch').title=text+' · 战斗观察 T'
    }
    $('watch').classList.toggle('match',!!c.hit || c.key!=='none')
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
      P.select('stopEvent','下次停在',options,c.key)+
      '<label class="setting" id="stopAt"><span>目标帧</span><input id="stopFrame" type="number" min="'+(at+1)+
      '" max="'+R.limit+'" value="'+(c.frame>at?c.frame:Math.min(at+60,R.limit))+'"></label>'+
      (manual?'<label id="manualHead"><input type="checkbox" id="startManual" '+(c.manual?'checked':'')+'>开局关闭自动施法，记作第 0 帧操作</label>':'')+
      '</div><p id="stopInfo"></p><div class="buttons"><button id="setStop" class="primary"></button></div>'+log,'watch')
    function update() {
      const key=$('stopEvent').value, onFrame=key==='frame'
      $('stopAt').hidden=!onFrame
      $('setStop').disabled=onFrame && (!$('stopFrame').validity.valid || !$('stopFrame').value)
      $('setStop').textContent=!r?'保存观察设置':key==='none'?'继续战斗':'继续至触发'
      const auto=r?r.s.lab.magic.auto:!$('startManual')?.checked
      $('stopInfo').textContent=$('setStop').disabled?'目标帧应在 '+(at+1)+' 到 '+R.limit+' 之间。':
        key==='ready' && auto?'自动施法可能先发动。要控制出手时机，请先关闭自动施法。':
        key==='none'?'不设暂停条件。观察设置不会写入回放。':
        '命中后暂停一次。未触发则继续到结算。刷新页面后条件清除。'
    }
    $('stopEvent').onchange=$('stopFrame').oninput=update
    if (manual) $('startManual').onchange=update
    update()
    $('setStop').onclick=()=>{
      if (r!==app.run()) return
      c.key=$('stopEvent').value
      c.frame=c.key==='frame'?$('stopFrame').valueAsNumber:0
      if (manual) c.manual=$('startManual').checked
      P.close()
      if (r) app.pause(false)
      tick(app)
    }
    if (!r) return
    const entries=[
      ...r.events.map(e=>({at:e.frame,event:true,desc:TrialReel.describe(e)})),
      ...r.inputs.map(e=>({at:e.at,desc:'操作 · '+TrialReel.command(e.command)})),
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
        TrialReel.open(app,R.tape(r),()=>open(app),entry.at)
      }
      list.append(el)
    }
  }
  return {launch,check,tick,open}
})()
