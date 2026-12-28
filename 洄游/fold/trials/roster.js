'use strict'
// This selector only edits the next trial plan. The original range keeps its
// own hero builds, camera, sound preferences and physics presets.
const TrialRoster=(()=>{
  const P=TrialPanels, K=TrialKit, H=TrialHeroes, D=TrialSupply, G=TrialGrowth, A=TrialArt
  const heroFace=id=>id?Seals.face(id):'<span class="noHero">'+A.icon('close')+'</span>'
  const labLink=id=>'折阵·断桥.html#heroes'+(id?'/'+id:'')
  const methods=id=>Object.fromEntries(Object.entries(D.heroSupplies).filter(([k])=>id||k!=='signature'))
  const help={
    signature:'每手一张英雄专精、两张通用牌。专精领完后发三张通用牌。',
    free:'从剩余可用牌中随机发三张，同槽不再出现。',
    keep:'第一手可另留一张兼容的牌给第二手。仍然三选一。',
    reroll:'整局可换一次。优先发新牌，不足三张时补回原牌。',
  }
  function book(id) {
    const groups=[
      ['英雄专精',H.list(id)],['法阵',['frost','star','gate','bond']],
      ['工事分支',['anchor','tether','sticky','pit','spring']],
      ['援塔 · 至多一座',K.common.filter(k=>K.parts[k].support)],
      ['数值',['flare','plate','shock']],
    ]
    return '<p>通用 '+K.common.length+' 张，七人专精共 '+Object.keys(H.cards).length+' 张。'+
      (id?'本局只加入'+H.name(id)+'的 '+H.list(id).length+' 张专精。':'空位不带专精。')+
      '同一槽位只能选一张，援塔最多一座。</p>'+groups.filter(([,ids])=>ids.length).map(([title,ids])=>
      '<h3>'+title+' · '+ids.length+'</h3><div class="gearList">'+ids.map(k=>{
        const part=K.parts[k]
        const unit=part.support?Growth.groups[part.support][0]+' · ':''
        return '<div data-gear="'+k+'">'+A.gem(k)+'<div><b>'+unit+part.name+'</b><small>'+part.detail+'</small></div></div>'
      }).join('')+'</div>').join('')
  }
  function bio(id) {
    if (!id) return '<div class="emptyHero"><strong>空位对照</strong><p>只带工事，不派英雄。保留全部通用牌，专精牌不入池。</p></div>'
    const h=Heroes.book[id]
    const skills=Heroes.build(id).order.map(key=>{
      const k=h.skills[key]
      return '<li>'+Sigils.skill(key)+'<span><b>'+k.name+'</b><small>'+k.when+'</small></span><em>'+k.values.cooldown+' 秒</em></li>'
    }).join('')
    return '<div class="bioHero" style="--light:'+h.light+'">'+heroFace(id)+
      '<div><strong>'+h.name+'</strong><span>'+h.title+'</span><p><b>'+h.trait+'</b> · '+h.rule+'</p></div></div>'+
      '<ul class="knownSkills">'+skills+'</ul>'
  }
  function selector(app,requested,forceGrowth=false) {
    if (app.live()) app.pause(true)
    aim(false)
    const current=app.plan(), j=app.journey(), growth=forceGrowth||app.growth()
    const preferred=requested??(growth?j.options.hero:current.hero)??'smith'
    const draft=G.extended(j)?structuredClone(j.options):{...D.arsenal(preferred,j.options.seed),course:j.options.course}
    const well=!growth && current.wave==='salvage'
    const list=[...Heroes.ids,''].map(id=>'<button data-hero="'+id+'" aria-pressed="false">'+heroFace(id)+
      '<b>'+H.name(id)+'</b><small>'+(Heroes.book[id]?.title||'对照')+'</small></button>').join('')
    const settings=growth?
      '<div id="heroSettings">'+P.select('heroTides','潮数',{3:'三潮 · 领两张',5:'五潮 · 领四张'},String(draft.tides))+
        P.select('heroSupply','供给',methods(preferred),draft.supply)+
        P.select('heroCourse','敌序',D.courses,draft.course)+
        '<label class="setting"><span>局号</span><span class="seedField"><input type="number" min="0" max="4294967295" step="1" inputmode="numeric" id="heroSeed" value="'+draft.seed+'">'+
        '<button id="heroRandom" class="icon" aria-label="随机局号">'+A.icon('shuffle')+'</button></span></label></div>'+
        '<p id="heroRule"></p>':'<p>沿用当前塔位和遭遇，换人时卸下上一位的专精。'+
        (well?'残片争用保留原有的两种井分支。':'扩展构筑最多四件。援塔另计零件，优先占用预设空位。')+'</p>'
    P.open(growth?'选英雄 · 成长':'选英雄 · 自由对照',
      '<div id="heroRow">'+list+'</div>'+
      (well?'':'<details id="poolBook"><summary><span id="heroPool"></span><b>查看牌库</b></summary><div id="gearShelf"></div></details>')+
      '<div id="heroColumns">'+
      '<section id="heroBio"></section><section id="heroDraft">'+settings+
      '<a id="oldHero" target="_blank" rel="noopener"></a></section></div>'+
      '<footer class="rosterFoot"><button id="classic" class="minor">'+(growth?'原三潮组局':'原双件对照')+
      '</button><button id="deployHero" class="primary"></button></footer>','roster')
    function update() {
      const id=draft.hero
      const ready=!growth || D.valid(draft)
      if (growth) {
        $('heroSeed').setAttribute('aria-invalid',String(!ready))
        $('heroRule').textContent=ready?help[draft.supply]:'局号需为 0 至 4294967295 之间的整数。'
      }
      $('deployHero').disabled=!ready
      $('deployHero').textContent=(id?H.name(id)+'出战':'空位对照')+(growth?' · '+(draft.tides===5?'五潮':'三潮'):'')
    }
    function choose(id) {
      if (!H.validId(id)) return
      for (const b of $('heroRow').children) b.setAttribute('aria-pressed',String(b.dataset.hero===id))
      if (growth) {
        if (!id) draft.supply=draft.supply==='signature'?'free':draft.supply
        else if (draft.hero==='' && draft.supply==='free') draft.supply='signature'
        $('heroSupply').innerHTML=P.optionsFor(methods(id),draft.supply)
      }
      draft.hero=id
      $('heroBio').innerHTML=bio(id)
      $('oldHero').href=labLink(id)
      $('oldHero').textContent=(id?'去英雄实验室调试'+H.name(id):'打开原英雄实验室')+' ↗'
      if (!well) {
        $('heroPool').textContent='全库 '+(K.common.length+Object.keys(H.cards).length)+' 张　·　本局 '+K.deck(id).length+' 张'
        $('gearShelf').innerHTML=book(id)
      }
      update()
    }
    $('heroRow').onclick=e=>{
      const b=e.target.closest('[data-hero]')
      if (b) {choose(b.dataset.hero);Chimes.interact('pick')}
    }
    if (growth) {
      $('heroSeed').oninput=()=>{draft.seed=$('heroSeed').valueAsNumber;update()}
      $('heroRandom').onclick=()=>{
        $('heroSeed').value=Math.floor(Math.random()*1000000)
        $('heroSeed').oninput()
      }
      $('heroTides').onchange=()=>{draft.tides=Number($('heroTides').value);update()}
      $('heroSupply').onchange=()=>{draft.supply=$('heroSupply').value;update()}
      $('heroCourse').onchange=()=>{draft.course=$('heroCourse').value;update()}
    }
    function setRange(p) {
      const go=()=>{
        TrialJournal.checkpoint(app,{skipFresh:true})
        app.state().range.run=null
        TrialRange.applyPlan(app,p)
      }
      if (app.live()) P.confirm('重新布防','当前战斗将先保存到记录。','confirmRange','重新布防',go)
      else { P.close();go() }
    }
    $('classic').onclick=()=>{
      if (growth) {
        if (!app.growth()) { P.close();app.mode('growth') }
        P.setup(app,D.defaults(Number.isInteger(draft.seed)?draft.seed:4))
      } else setRange(K.fresh(current.wave))
    }
    $('deployHero').onclick=()=>{
      if (!growth) {
        const next=K.withHero(current,draft.hero)
        if (current.hero===draft.hero) next.post=structuredClone(current.post)
        setRange(next)
      } else if (D.valid(draft)) {
        if (app.state().growth.run || j.rounds.length) {
          P.confirm('开始英雄试炼','现有成长进度会先保存到记录，新局从第一潮开始。','confirmHero','开始新局',()=>app.restart(draft))
        } else { P.close();app.restart(draft) }
      }
    }
    choose(preferred)
  }
  function orders(app) {
    if (app.live()) app.pause(true)
    aim(false)
    const h=stage.hero, role=h.role, hero=Heroes.book[role]
    const profile=Heroes.profile(stage)
    const row=(k,index)=>{
      const skill=profile.skills[k], base=hero.skills[k], part=K.parts['skill_'+k]
      const note=app.plan().parts.includes('skill_'+k)?'<small>'+part.name+' · '+part.detail+'</small>':''
      const status=app.live()?HeroDesk.reason(stage,k)+' · 已出手 '+stage.stats.heroCasts[k]+' 次':'冷却 '+skill.cooldown+' 秒'
      return '<li>'+Sigils.skill(k)+'<span><b>'+base.name+'</b>　'+status+'<small>'+base.when+'</small>'+note+'</span>'+
        (app.live()?'<button class="minor" data-priority="'+k+'" '+(index===0?'disabled':'')+'>'+(index===0?'首选':'优先')+'</button>'+
          '<button class="minor" data-toggle-skill="'+k+'" aria-pressed="'+skill.on+'">'+(skill.on?'停用':'启用')+'</button>':'')+'</li>'
    }
    const boost=role==='smith'?'<p>'+HeroDesk.overdriveInfo(stage)+'</p>':''
    P.open(hero.name+' · '+hero.title,
      '<p>生命 '+Math.ceil(h.hp)+' / '+h.max+'　驻点 '+h.home.x+'，'+h.home.y+'　'+HeroDesk.mode(stage)+'</p>'+
      '<ul class="knownSkills">'+profile.order.map(row).join('')+'</ul>'+boost+
      '<p>'+(app.live()?'调整顺序和开关只影响本潮。移动或停用正在吟唱的技能会打断这次出手。':'战中可暂停调整技能优先级和开关。')+'</p>'+
      '<div class="buttons"><button id="changeHero" class="minor">换英雄</button><button id="setPost" class="primary">选择驻点</button></div>'+
      '<a class="heroLink" href="'+labLink(role)+'" target="_blank" rel="noopener">原英雄演武 · 全参数调试 ↗</a>','orders')
    for (const b of document.querySelectorAll('[data-priority],[data-toggle-skill]')) b.onclick=()=>{
      const skill=b.dataset.priority||b.dataset.toggleSkill
      if (app.act(b.dataset.priority?{type:'priority',skill}:{type:'skill',skill,on:!profile.skills[skill].on})) orders(app)
    }
    $('changeHero').onclick=()=>selector(app)
    $('setPost').onclick=()=>{ P.close();app.select('');aim(true) }
  }
  function aim(on) {
    if (HeroDesk.aiming()!==on) HeroDesk.aim(on)
    $('cancelPost').hidden=!on
    lastDraw=-1e3
  }
  function hud(app) {
    const role=stage.hero.role, b=$('roster')
    $('heroLab').href=labLink(role)
    aim(false)
    b.innerHTML=role?heroFace(role)+'<span><b>'+H.name(role)+'</b><small id="heroStatus"></small></span>':
      '<span class="faces">'+['mage','guard','ranger'].map(heroFace).join('')+'</span><span><b>选英雄</b><small>7 人 · 扩展牌库</small></span>'
    b.setAttribute('aria-label',role?H.name(role)+' · 调整驻点与技能':'选英雄 · 七人和扩展牌库')
    b.onclick=()=>role?orders(app):selector(app)
    $('cancelPost').onclick=()=>aim(false)
    tick()
  }
  function tick() {
    const out=$('heroStatus')
    if (!out || !stage.hero.role) return
    const h=stage.hero
    const line=stage.phase==='plan'?'驻点 · 技能':Math.ceil(h.hp)+'　'+HeroDesk.mode(stage)
    if (out.textContent!==line) out.textContent=line
  }
  return {selector,orders,hud,tick,aim}
})()
