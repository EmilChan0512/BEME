'use strict'
const TrialNextPanel=(()=>{
  const K=TrialKit, D=TrialSupply, N=TrialNext, G=TrialGrowth, O=TrialOdds, A=TrialArt, P=TrialPanels
  const parts=Object.fromEntries(D.base.map(k=>[k,K.parts[k].name]))
  const goals={star:'主动落星',tether:'前排回拉'}
  const levels=['暂无记录','见过','已领过','已触发','触发并守住']
  const about={
    star:'敌人升空后，在自然坠落前点「落星」或按 Q。试着守住这潮。',
    tether:'让双弩先后命中两只不同的地面敌人。试着拉回前排并守住这潮。只有收索不算回拉。',
  }
  const label=o=>K.parts[o.trial.id].name+' · '+D.offers[o.trial.offer]
  function checkHistory() {
    const deck=document.querySelector('.nextChoice'), history=TrialJournal.trialHistory()
    function step() {
      if (!deck.isConnected || !$('sheet').open) return
      const {value,done}=history.next()
      for (const k of D.extras) {
        const mark=deck.querySelector('[data-trial="'+k+'"] small')
        const text=done || value[k]===4?levels[value[k]]:'核对中'
        if (mark.textContent!=='履历 · '+text) mark.textContent='履历 · '+text
      }
      if (done) deck.setAttribute('aria-busy','false')
      else requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  function note(j,hand=null) {
    const p=N.progress(j)
    if (!p) return ''
    const name=K.parts[p.id].name
    if (p.taken) {
      const result=goals[p.id]+' '+p.count+' 次'
      if (p.achieved) return result+' · '+A.waves[p.achieved-1]+'触发并守住'
      if (p.count) return result+' · 触发当潮未守住'
      if (j.rounds.length===p.taken) return '已领'+name+' · '+about[p.id]
      return result+' · '+(p.id==='star'?'自然坠落不计入':'只收索不计入')
    }
    if (hand && hand.includes(p.id)) return name+'在本手，可选其他强化。'+about[p.id]
    const locked=j.picks.find(k=>K.parts[k].slot===K.parts[p.id].slot)
    if (hand && locked) return '已领'+K.parts[locked].name+'。'+name+'与它同槽，本手不会出现。'
    return name+' · '+(p.seen?'见过，未领取':hand?'本手未出现':'尚未见到')
  }
  function status(j,r) {
    const {id}=j.options.trial
    const wave=A.waves[Math.min(j.rounds.length,2)]
    let line=K.parts[id].name+'试用'
    if (j.picks.includes(id)) {
      const n=r?N.count(id,r,r.s.stats):0
      line=goals[id]+(r?' '+n+' 次':'')
    } else if (j.picks.length) {
      line=K.parts[id].name+'未领'
    }
    return wave+'　◆　'+line
  }
  function open(app,draft) {
    const j=app.journey(), origin=draft||j.options
    const source=D.extended(origin)?{...D.defaults(origin.seed),course:origin.course}:origin
    let id=source.trial?.id||'star'
    const out=source.trial?N.removed(source):'plate'
    const pinned=source.trial?.offer||'random'
    const course=D.course({...source,pack:source.profile==='packed'&&source.pack.length===6?source.pack:D.base})
    const card=k=>'<button data-trial="'+k+'" aria-pressed="'+(k===id)+'" style="--tint:'+A.info[k][0]+'">'+
      A.gem(k)+'<strong>'+K.parts[k].name+'</strong><span>'+goals[k]+'</span>'+
      '<small>履历 · 核对中</small></button>'
    P.open('下局试用',
      '<p>'+(D.extended(origin)?'另开原三潮，不带英雄和专精。':'想试哪种打法？')+'从初始六件里换下一件。每局重新布防，星核回到 18 点。</p>'+
      '<div class="nextChoice" aria-busy="true">'+D.extras.map(card).join('')+'</div>'+
      '<p id="nextGoal" role="status"></p>'+
      '<div class="nextConfig"><div>'+P.select('nextOut','暂时换下',parts,out)+
      P.select('nextOffer','出现方式',D.offers,pinned)+'</div><div>'+
      '<label class="setting"><span>局号</span><span class="seedField"><input type="number" min="0" max="4294967295" step="1" inputmode="numeric" id="nextSeed" value="'+source.seed+'">'+
      '<button type="button" id="newNumber" class="icon" aria-label="新局号">'+A.icon('shuffle')+'</button></span></label>'+
      P.select('nextCourse','来敌顺序',{charge:D.courses.charge,air:D.courses.air},course)+'</div></div>'+
      '<p id="nextHint"></p><div id="nextOdds" role="status"></div>'+
      '<details id="nextRules"><summary>机会怎么算？记录从哪里来？</summary>'+
      '<p>每次选一件，排除已领和同槽。假设能选两次，先拿先看到的锚箭或霜棺，同时出现时优先锚箭。这里给出所有可能手牌的组合概率，未揭示这局的候选。</p>'+
      '<p>试用仅限本局。卡片显示本地可复演的结算记录中走到的最远一步，含已导入的记录。它不增加属性，也不能说明玩家是否喜欢。</p></details>'+
      '<footer><button class="minor" id="normalSetup">普通组局</button><button id="tryNext" class="primary"></button></footer>','next')
    const choice=()=>N.make({...D.defaults($('nextSeed').valueAsNumber),course:$('nextCourse').value},id,
      $('nextOut').value,$('nextOffer').value)
    function validate() {
      const seed=$('nextSeed').valueAsNumber
      const ok=Number.isInteger(seed) && seed>=0 && seed<=0xffffffff
      $('nextSeed').setAttribute('aria-invalid',String(!ok))
      $('tryNext').disabled=!ok
      $('tryNext').textContent=ok?'试用'+K.parts[id].name:'局号无效'
      return ok
    }
    function update() {
      for (const button of document.querySelectorAll('[data-trial]')) {
        button.setAttribute('aria-pressed',String(button.dataset.trial===id))
      }
      const out=$('nextOut').value, offer=$('nextOffer').value
      $('nextGoal').textContent=about[id]
      const hint=offer==='reserve'?'首手缺少试用件时，随机替换一张。':'首手照常抽取，不保证出现。'
      $('nextHint').innerHTML=hint+'可选其他强化。<br>本局不再出现「'+parts[out]+'」　'+K.parts[out].detail
      const row=key=>{
        const {first,old}=N.odds(N.make(D.defaults(),id,out,key))
        return '<tr class="'+(key===offer?'current':'')+'"><th scope="row">'+D.offers[key]+'</th><td>'+O.percent(first)+
          '</td><td>'+(old.reason?'缺牌':O.percent(old.complete))+'</td></tr>'
      }
      $('nextOdds').innerHTML='<table><thead><tr><th>发牌</th><th>首手见到'+(id==='star'?'星井':'牵索')+'</th><th>两手凑齐锚箭与霜棺</th></tr></thead><tbody>'+
        row('random')+row('reserve')+'</tbody></table>'
      validate()
    }
    for (const button of document.querySelectorAll('[data-trial]')) {
      button.onclick=()=>{id=button.dataset.trial;update()}
    }
    $('nextOut').onchange=$('nextOffer').onchange=update
    $('nextSeed').oninput=validate
    $('newNumber').onclick=e=>{
      e.preventDefault()
      $('nextSeed').value=Math.floor(Math.random()*1000000)
      validate()
    }
    $('normalSetup').onclick=()=>P.setup(app,draft||N.normal(source))
    $('tryNext').onclick=()=>{
      if (!validate()) return
      const o=choice()
      if (j.rounds.length || app.live()) {
        P.confirm('开始下局试用','保留当前进度。新局换下'+parts[N.removed(o)]+'，试用'+label(o)+
          '。首潮从头开始。','confirmNext','开始试用',()=>app.restart(o))
      } else { P.close();app.restart(o) }
    }
    update()
    checkHistory()
  }
  return {open,label,note,status}
})()
