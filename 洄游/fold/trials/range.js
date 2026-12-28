'use strict'
const TrialRange = (() => {
  const K=TrialKit, R=TrialRun, S=TrialStudy, A=TrialArt, P=TrialPanels
  const desk=$('rangeDesk'), box=$('deskBody')
  const compact=()=>matchMedia('(max-width:1090px),(max-height:610px)').matches
  const groups=[
    ['rail','双弩',['railRate','railRange','railDelay','aimed']],
    ['mortar','抛石台',['mortarRate','mortarRange','mortarBlind','mortarDelay','mortarVelocity','fuse','blast']],
    ['wall','折墙与碰撞',['wallHP','stackLimit','drag','transfer']],
    ['magic','法阵',['site','area','period','holdTime']],
    ['well','回收井',['per','wellRange']],
    ...['bell','saw','pod'].map(id=>[id,Growth.groups[id][0],[]]),
  ]
  const Params=TrialParameters, display=Params.display
  let folded=false, current='', mobile=false
  function layout(app) {
    const small=compact()
    if (small!==mobile) { mobile=small; desk.close() }
    if (app.growth()) desk.close()
    else if (!small && !folded && !desk.open) desk.show()
    document.body.dataset.dock=desk.open && !small?'yes':'no'
    $('deskToggle').hidden=app.growth() || desk.open
  }
  function open(app) {
    if (app.growth()) return
    folded=false
    layout(app)
    if (mobile && !desk.open) {
      if (app.live()) app.pause(true)
      desk.showModal()
      $('deskToggle').hidden=true
    }
    TrialSurface.fit()
    if (!mobile) $('closeDesk').focus()
  }
  function changed(app,p,baseline=app.state().range.baseline) {
    if (app.live() || !K.valid(p)) return
    if (!K.same(app.plan(),p)) TrialJournal.checkpoint(app,{predictedOnly:true})
    const slot=app.state().range
    slot.plan=p
    slot.baseline=baseline
    slot.run=null
    app.refresh()
  }
  function value(app,key) {
    return +(K.value(stage.lab,key)-K.gain(app.plan().parts,key)).toFixed(8)
  }
  function control(app,key) {
    return Params.row(key,value(app,key),app.plan().parts,app.live())
  }
  function section(app,id,title,keys,opened) {
    const {branches,rune,muted}=stage.lab
    if (id==='magic' && rune==='none' || id==='well' && muted.well) return ''
    const extra=id==='magic'?Magic.extra[rune]:branches[id]?Branches.fields(branches[id]):[]
    const fields=[...keys,...extra]
    if (!fields.length) return ''
    return '<details data-section="'+id+'" '+(opened.has(id)?'open':'')+'><summary>'+title+
      '</summary>'+fields.map(k=>control(app,k)).join('')+'</details>'
  }
  function presets(app) {
    const p=app.plan(), well=p.wave==='salvage', slots=well?1:p.v===2?4:2
    const choices=well?['magnet','forge']:p.v===2?[...TrialHeroes.list(p.hero),...K.common]:['anchor','frost','sticky','spring','plate','flare','shock','star','tether']
    const labels=well?{base:'普通井'}:{base:'原型',ice:'锚箭 · 霜棺',impact:'寄雷 · 弹墙'}
    const buttons=Object.entries(labels).map(([id,title])=>{
      const items=K.routes[id] || []
      const pressed=p.parts.length===items.length && items.every(k=>p.parts.includes(k))
      return '<button data-preset="'+id+'" aria-pressed="'+pressed+'">'+title+'</button>'
    })
    const cards=choices.map(id=>{
      const part=K.parts[id], active=p.parts.includes(id)
      const replacements=p.parts.filter(k=>k!==id && K.clash(k,id))
      const replacement=replacements[0]
      const disabled=!active && (replacements.length>1 || !replacement && p.parts.length>=slots)
      return '<button data-part="'+id+'" class="poolCard" aria-pressed="'+active+'" title="'+part.detail+
        '" '+(disabled?'disabled':'')+'>'+A.gem(id)+'<span>'+part.name+
        (replacement?'<small>替换'+K.parts[replacement].name+'</small>':'')+'</span></button>'
    })
    const aid=K.support(p)
    return '<fieldset '+(app.live()?'disabled':'')+'><legend>部件 '+p.parts.length+' / '+slots+'　·　'+Lab.results(stage).cost+' 零件'+
      (p.parts.length && !app.live()?'　·　点已装部件卸下':'')+'</legend>'+
      '<div class="tools presets">'+buttons.join('')+'</div>'+
      (aid?'<p class="deskTip">援塔 '+Growth.groups[aid.tower][0]+' · '+(aid.at+1)+' 号位</p>':'')+
      '<div class="parts">'+cards.join('')+'</div></fieldset>'+
      '<div class="descriptions">'+p.parts.map(id=>'<p><b>'+K.parts[id].name+'</b>'+K.parts[id].detail+'</p>').join('')+'</div>'
  }
  function sync(app) {
    const mode=app.state().mode
    if (mode!==current) folded=false
    layout(app)
    const same=current===mode
    current=mode
    if (app.growth()) return
    const build=mode==='build', p=app.plan(), wave=K.waves[p.wave]
    const top=same?box.scrollTop:0
    const expanded=same?new Set([...box.querySelectorAll('details[open]')].map(node=>node.dataset.section)):new Set(build?[]:['foes'])
    $('deskTitle').textContent=build?'构筑实验室':'遭遇实验室'
    box.innerHTML='<div class="threat">'+P.select('chooseWave','来敌预设',Object.fromEntries(Object.entries(K.waves).map(([k,w])=>[k,w.name])),p.wave)+
      '<p>'+wave.note+'</p></div>'+
      '<button class="minor" id="rangeHeroes">'+(p.v===2?TrialHeroes.name(p.hero)+' · 切换英雄':'选英雄 · 扩展构筑')+'</button>'+
      (app.live()?'<p class="deskTip">战中调整按帧记录。灰色参数只能在布防时修改。</p>':'')+
      (build?presets(app):section(app,'foes','主力与队列',K.threatKeys.filter(id=>id!=='every'||wave.guest),expanded))+
      groups.map(([id,name,keys])=>section(app,id,name,keys,expanded)).join('')+
      (build?'':'<p>切换来敌会还原本组队列参数。进入或离开残片争用会恢复默认塔位与部件。</p>')
    box.scrollTop=top
    $('chooseWave').disabled=app.live()
    $('rangeHeroes').onclick=()=>TrialRoster.selector(app)
    $('chooseWave').onchange=e=>changed(app,K.wave(app.plan(),e.target.value))
    $('pinBaseline').disabled=app.live()
    $('swapBaseline').disabled=app.live() || !app.state().range.baseline
    $('resetValues').disabled=app.live()
    $('applyLast').hidden=!app.live()
    $('quick').hidden=app.live()
    $('quickReport').hidden=true
    $('compareDesk').disabled=app.live()
    $('applyLast').disabled=!app.run()?.inputs.some(i=>i.command.type==='tune')
  }
  function modify(app,input,commit,exact) {
    const parent=input.closest('[data-param]')
    if (!parent || input.disabled) return
    const key=parent.dataset.param
    const number=parent.querySelector('input[type=number]'), slider=parent.querySelector('input[type=range]')
    let n=exact??input.valueAsNumber
    if (input===slider && !commit) n=Params.snap(key,n)
    const gateConflict=stage.lab.rune==='gate' && ['site','exitX'].includes(key) && !K.validGate({...stage.lab.magic,[key]:n})
    if (!K.inRange(key,n) || gateConflict) {
      if (!commit && input===number) { number.setAttribute('aria-invalid','true');return }
      if (commit && gateConflict) app.notice('出口须比入口靠前超过 0.25 格，请先调整另一扇门')
      n=value(app,key)
    } else if (exact!==undefined || Math.abs(n-value(app,key))>1e-7) {
      if (app.live()) {
        if (!app.act({type:'tune',key,value:n})) n=value(app,key)
        $('applyLast').disabled=!app.run().inputs.some(i=>i.command.type==='tune')
      } else app.retune(K.tuned(app.plan(),key,n))
      $('quickReport').hidden=true
    }
    number.removeAttribute('aria-invalid')
    if (input!==number || commit) number.value=display(n)
    slider.value=display(n)
    $('effective-'+key).textContent='生效值 '+display(K.value(stage.lab,key))
  }
  function init(app) {
    $('closeDesk').innerHTML=A.icon('close')
    $('closeDesk').onclick=()=>{
      folded=true
      desk.close()
      layout(app)
      TrialSurface.fit()
    }
    desk.addEventListener('close',()=>{ if (!desk.open) { layout(app);TrialSurface.fit() } })
    $('deskToggle').onclick=()=>open(app)
    desk.addEventListener('keydown',e=>{
      if (e.key==='Escape' && desk.querySelector('.labHelp[aria-expanded=true]')) e.preventDefault()
    },true)
    box.addEventListener('keydown',e=>Params.keyStep(e,(key,n)=>modify(app,$('n-'+key),true,n)))
    box.addEventListener('click',e=>{
      const b=e.target.closest('button')
      if (!b || b.matches(':disabled')) return
      if (b.dataset.default) {
        const key=b.dataset.default
        modify(app,$('n-'+key),true,Params.defaults(app.plan(),key))
        return
      }
      if (app.live()) return
      if (b.dataset.part) {
        const p=app.plan(), id=b.dataset.part
        if (id==='gate' && !K.validGate(p.tune)) {
          const next=structuredClone(p)
          delete next.tune.site
          delete next.tune.exitX
          return P.confirm('调整双门位置','当前阵心和出口太近或顺序相反。装备双门时还原入口和出口的位置，其余调参保留。取消可回到原布防。',
            'useDefaultGate','还原位置并装备',()=>changed(app,K.equip(next,id)))
        }
        changed(app,K.equip(p,id))
      }
      if (b.dataset.preset) changed(app,{...structuredClone(app.plan()),parts:[...(K.routes[b.dataset.preset]||[])]})
    })
    box.addEventListener('input',e=>modify(app,e.target,false))
    box.addEventListener('change',e=>modify(app,e.target,true))
    box.addEventListener('focusout',e=>{
      if (e.target.hasAttribute('aria-invalid')) modify(app,e.target,true)
    })
    $('pinBaseline').onclick=()=>{
      app.state().range.baseline=structuredClone(app.plan())
      app.save()
      $('swapBaseline').disabled=false
      $('quickReport').hidden=false
      $('quickReport').textContent='已保存基线 · '+K.waves[app.plan().wave].name
    }
    $('swapBaseline').onclick=()=>{
      const range=app.state().range, p=range.baseline
      if (p && !app.live()) changed(app,p,structuredClone(range.plan))
    }
    $('resetValues').onclick=()=>changed(app,{...structuredClone(app.plan()),tune:{}})
    $('applyLast').onclick=()=>{
      app.pause(true)
      P.confirm('以终值重新布防','先保存当前战斗，再从开局使用刚才调出的数值。停火、集火与施法指令不会自动执行。','confirmLast','采用终值',()=>{
        const p=R.finalPlan(app.run())
        TrialJournal.checkpoint(app)
        app.state().range.run=null
        changed(app,p)
      })
    }
    $('quick').onclick=()=>{
      const b=S.evaluate(app.plan()).result
      $('quickReport').hidden=false
      $('quickReport').textContent=b.status==='timeout'?'超时 · 在场 '+b.alive+' / 待出 '+b.queued:
        '无手动输入　漏伤 '+b.leaks+'　逃脱 '+b.escaped+'　墙 '+Math.ceil(b.wall)+'　'+b.seconds.toFixed(1)+' 秒'
    }
    $('compareDesk').onclick=()=>compare(app)
  }
  const compare=app=>TrialCompare.open(app)
  return {init,layout,sync,open,compact,compare,applyPlan:changed}
})()
