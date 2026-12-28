'use strict'
// A code is deliberately narrower than a replay. No journal entry or
// active battle ever leaves this panel, even when opened from a review.
const TrialCodePanel=(()=>{
  const P=TrialPanels, K=TrialKit, C=TrialSetupCode, D=TrialSupply
  const name=id=>K.parts[id].name
  function description(o) {
    const rules=[D.courses[o.course],D.supplyName(o),D.profileName(o)]
    if (o.trial) rules.push(name(o.trial.id)+' · '+D.offers[o.trial.offer]+'，换下'+name(TrialNext.removed(o)))
    else if (o.profile==='packed') rules.push(D.pool(o).map(name).join('、'))
    return '局号 '+o.seed+'　'+rules.join(' · ')
  }
  function confirm(app,next) {
    P.confirm('按组局码开新局',description(next)+'。从第一潮重新布防，原有试玩进度会先留档。',
      'confirmCode','开始新局',()=>app.restart(next))
  }
  function invite(app,text) {
    if ($('sheet').open || $('rangeDesk').matches(':modal') || TrialReel.active()) return
    if (app.live()) app.pause(true)
    let next
    try { next=C.decode(text) } catch {
      P.open('无法打开这组试玩','<p>请核对组局码和试炼场版本。原有进度已保留。</p>')
      return
    }
    confirm(app,next)
  }
  function open(app,o=app.journey().options,back=null) {
    const code=C.encode(o)
    const current=back?'这份记录的开局':'本局开局'
    P.open(D.lengthName(o)+'组局码',
      '<div class="codeSource"><label for="codeCurrent">'+current+'</label>'+
      '<div class="codeRow"><input id="codeCurrent" class="field" readonly spellcheck="false">'+
      '<button id="copyCode" class="minor">复制</button></div>'+
      '<p id="copyStatus" role="status"></p><p id="codeOrigin"></p>'+
      '<p>请用同版试炼场打开。只分享组局条件，不含布防、成绩、履历和试玩反馈。</p>'+
      '<p class="version">试炼场版本　'+TrialBuild+'</p></div>'+
      (back?'<footer><button id="backToRecord" class="minor">返回记录</button></footer>':
        '<div class="codeJoin"><label for="codeEntry">用组局码开局</label>'+
        '<input class="field" id="codeEntry" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="输入或粘贴组局码" aria-describedby="codePreview">'+
        '<p id="codePreview" role="status"></p><footer><button class="primary" id="codeStart" disabled>从第一潮开始</button></footer></div>'),
      'code')
    const field=$('codeCurrent'), report=$('copyStatus')
    $('codeOrigin').textContent=description(o)
    field.value=code
    field.onclick=()=>field.select()
    $('copyCode').onclick=async()=>{
      try {
        await navigator.clipboard.writeText(code)
        report.textContent='已复制组局码'
      } catch {
        if (!field.isConnected || !$('sheet').open) return
        field.focus()
        field.select()
        report.textContent='已选中组局码，请手动复制。'
      }
    }
    if (back) {
      $('backToRecord').onclick=back
      return
    }
    const input=$('codeEntry'), preview=$('codePreview'), start=$('codeStart')
    function validate() {
      let next
      try {
        next=C.decode(input.value)
        preview.textContent=description(next)
      } catch (err) {
        preview.textContent=input.value.trim()?err.message:'核对条件后，从原位和 18 点星核起步。'
      }
      input.setAttribute('aria-invalid',String(!!input.value.trim() && !next))
      start.disabled=!next
      return next
    }
    input.oninput=()=>{report.textContent='';validate()}
    start.onclick=()=>{
      const next=validate()
      if (!next) return
      confirm(app,next)
    }
    validate()
  }
  return {open,invite}
})()
