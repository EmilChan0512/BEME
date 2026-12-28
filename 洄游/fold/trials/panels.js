'use strict'
const TrialPanels = (() => {
  const A=TrialArt, K=TrialKit, G=TrialGrowth, D=TrialSupply
  const sheet=$('sheet'), body=$('sheetBody')
  const close=()=>sheet.close()
  $('closeSheet').innerHTML=A.icon('close')
  $('closeSheet').onclick=close
  function open(title,markup,kind='') {
    $('sheetTitle').textContent=title
    sheet.dataset.view=kind
    body.innerHTML=markup
    body.scrollTop=0
    if (!sheet.open) sheet.showModal()
    $('closeSheet').focus({preventScroll:true})
  }
  function optionsFor(book,selected) {
    return Object.entries(book).map(([id,text])=>'<option value="'+id+'" '+(id===selected?'selected':'')+'>'+text+'</option>').join('')
  }
  function select(id,title,book,value) {
    return '<label class="setting"><span>'+title+'</span><select id="'+id+'">'+optionsFor(book,value)+'</select></label>'
  }
  function confirm(title,description,id,text,accept) {
    open(title,'<p>'+description+'</p><div class="buttons"><button id="cancelAction" class="minor">取消</button>'+
      '<button id="'+id+'" class="primary">'+text+'</button></div>','confirm')
    $('cancelAction').onclick=close
    $(id).onclick=()=>{close(); accept()}
    $('cancelAction').focus()
  }
  const confirmRetry=app=>confirm(app.growth()?'重布这一潮':'重新布防',
    app.growth()?'先保存当前战斗。保留手牌和开战前的星核耐久，回到本潮布防。':'先保存当前战斗，再按初始配置重新布防。可从记录找回本场操作和调参。',
    'goBack','返回布防',app.retry)
  const help = {
    free:'每次从可用部件中等机会抽取三件，选择其中一件。',
    guided:'第二次尽量保留一个关联选项。组合没有额外伤害加成。',
    reroll:'两次选择共用一次换牌机会。优先换出未出现过的部件，不足三件时从原手牌中补足。',
    keep:'首选后可将剩下的一件留到下一手。留牌只占一个候选位，仍需三选一。同槽的不能留。',
  }
  const exercises={
    threat:['同牌换敌 · 4','首潮后先想好拿哪件。再点「同牌换敌」，看你会不会改选。',{course:'charge'}],
    scarce:['缺件应变 · 14','先选定想凑的两件。第二手少了其中一件时，你会改拿什么，又会把塔放在哪？',{course:'air',seed:14}],
    reroll:['保留换牌 · 4','全局只有一次换牌机会。先想好什么情况下会用掉。',{course:'air',supply:'reroll'}],
    keep:['留一件 · 4','首手先解决哪一潮？想把哪件留到下一手？也可以不留。',{course:'charge',supply:'keep'}],
    pack:['选带六件 · 4','带两件解锁部件，再试一次同局号的初始池。留意新选择替换了什么。',{
      course:'charge',profile:'packed',pack:D.all.filter(id=>!['plate','shock'].includes(id)),
    }],
    timing:['出手时机 · 20','首潮不动塔。选法阵后对调工事，试试立即施法或等后排入阵。战斗观察可设置暂停时机。',{
      course:'air',profile:'expanded',seed:20,
    }],
    target:['集火前后排 · 7','首潮不动塔。第二潮在战斗观察设定第 120 帧暂停，分别试一次 E 与 Shift + E。',{
      course:'charge',profile:'expanded',seed:7,
    }],
  }
  const presets=Object.fromEntries(Object.entries(exercises).map(([id,[,,settings]])=>[id,{...D.defaults(4),...settings}]))
  const presetLabels={custom:'自定义',...Object.fromEntries(Object.entries(exercises).map(([id,[label]])=>[id,label]))}
  function identify(o) {
    return Object.keys(presets).find(id=>{
      const p=presets[id]
      return ['seed','course','supply','profile'].every(k=>p[k]===o[k]) &&
        (o.profile!=='packed'||o.pack.length===6 && p.pack.every(k=>o.pack.includes(k)))
    })||'custom'
  }
  function setup(app,draft) {
    const j=app.journey(), o=structuredClone(draft || j.options)
    if (D.extended(o)) return TrialRoster.selector(app)
    if (o.trial) return TrialNextPanel.open(app)
    open('三潮组局',
      '<div class="setupIntro"><p>守住三潮。星核共 18 点，折墙每潮重建。前两潮结束各选一件。</p>'+
      '<button id="nextSetup" class="minor">局间成长</button></div>'+
      '<button id="heroSetup" class="minor">选英雄 · 三潮或五潮 · 扩展牌库</button>'+
      '<div class="settings">'+select('exercise','复试预设',presetLabels,identify(o))+
      '<p id="exerciseHint" role="status" hidden></p>'+
      '<label class="setting"><span>局号</span><span class="seedField"><input type="number" min="0" max="4294967295" step="1" inputmode="numeric" id="seed" value="'+o.seed+'">'+
      '<button type="button" id="randomSeed" class="icon" aria-label="随机局号">'+A.icon('shuffle')+'</button></span></label>'+
      select('course','来敌顺序',D.courses,o.course)+
      select('supply','供给方式',D.supplies,o.supply)+
      select('profile','解锁对照',D.profiles,o.profile)+
      '</div><p id="supplyHint"></p><div class="poolHead"><h3 id="poolTitle"></h3>'+
      '<button class="minor" id="showOdds">供给推演</button></div><div id="pool"></div>'+
      '<footer><p id="poolInfo" role="status"></p><button id="create" class="primary">按此配置开局</button></footer>','setup')
    function validate() {
      const ok=Number.isInteger(o.seed) && o.seed>=0 && o.seed<=0xffffffff
      const ready=ok && (o.profile!=='packed' || o.pack.length===6)
      const id=identify(o)
      $('exercise').value=id
      $('exerciseHint').hidden=id==='custom'
      $('exerciseHint').textContent=exercises[id]?.[1]||''
      $('seed').setAttribute('aria-invalid',String(!ok))
      $('supplyHint').textContent=help[o.supply]
      $('poolInfo').textContent=!ok?'局号需为 0 至 4294967295 之间的整数。':!ready?'需要选带六件，已选 '+o.pack.length+' 件。':
        '疾刺先行　→　'+(D.course({...o,pack:o.profile==='packed'?o.pack:D.base})==='air'?'浮翼混编　→　撞角冲锋':'撞角冲锋　→　浮翼混编')
      $('create').disabled=!ready
      $('nextSetup').disabled=!ok
      $('showOdds').disabled=!ready
    }
    function deck() {
      const edit=o.profile==='packed', pool=edit?o.pack:o.profile==='starter'?D.base:D.all
      $('poolTitle').textContent=edit?'从八件中选带六件':'本局可得 · '+pool.length+' 件'
      $('pool').innerHTML=(edit?D.all:pool).map(id=>
        '<button type="button" class="poolCard" data-pack="'+id+'" aria-pressed="'+pool.includes(id)+
        '" title="'+K.parts[id].detail+'">'+A.gem(id)+'<span>'+K.parts[id].name+'</span></button>').join('')
      validate()
    }
    $('pool').onclick=e=>{
      const id=e.target.closest('button[data-pack]')?.dataset.pack
      if (!id) return
      if (o.profile!=='packed') { $('poolInfo').textContent=K.parts[id].detail; return }
      o.pack=o.pack.includes(id)?o.pack.filter(k=>k!==id):[...o.pack,id]
      deck()
      $('pool').querySelector('[data-pack="'+id+'"]').focus({preventScroll:true})
    }
    $('randomSeed').onclick=e=>{
      e.preventDefault()
      o.seed=Math.floor(Math.random()*1000000)
      $('seed').value=o.seed
      validate()
    }
    $('seed').oninput=()=>{ o.seed=$('seed').valueAsNumber;validate() }
    $('exercise').options[0].disabled=true
    $('exercise').onchange=()=>{
      const chosen=presets[$('exercise').value]
      if (!chosen) return
      Object.assign(o,structuredClone(chosen))
      for (const k of ['seed','supply','profile','course']) $(k).value=o[k]
      deck()
    }
    $('showOdds').onclick=()=>TrialOddsView.open(o,next=>setup(app,next))
    $('nextSetup').onclick=()=>TrialNextPanel.open(app,o)
    $('heroSetup').onclick=()=>TrialRoster.selector(app)
    for (const k of ['supply','profile','course']) $(k).onchange=()=>{o[k]=$(k).value;deck()}
    $('create').onclick=()=>{
      if (o.profile!=='packed' && o.pack.length!==6) o.pack=[...D.base]
      if (!D.valid(o)) return
      if (j.rounds.length || app.live()) {
        confirm('开始新一局','当前成长进度会先留档。自由对照场和已保存的实验记录会保留。','confirmNew','开始新局',()=>app.restart(o))
      } else { close();app.restart(o) }
    }
    deck()
  }
  let hints=TrialStorage.read('hints',value=>{
    if (typeof value!=='boolean') throw Error('未知提示设置')
    return value
  },()=>true)
  function showHints(app,value) {
    hints=value
    TrialStorage.write('hints',value)
    if (app.growth() && app.phase()==='deploy' && !TrialSurface.tower()) TrialHUD.commands(app)
  }
  function hint(app) {
    if (!hints || app.phase()!=='deploy') return ''
    const j=app.journey(), n=j.picks.length
    const line=!n?'守住这潮，三选一':n===G.total(j)-1?'守住最后一潮':'可换位，再守一潮'
    return '<button id="quickGuide" aria-label="'+line+'。查看守桥要领" aria-haspopup="dialog">'+
      '<span>'+line+'</span><i aria-hidden="true">?</i></button>'
  }
  function guide(app) {
    const j=app.journey(), items=j.picks.map(id=>K.parts[id].name)
    const picked=items.length?'已领'+items.join('、')+'。点菱形图标看效果。':''
    const max=G.total(j)-1
    const rules=items.length===max?'这一潮守住就通关。':'每守住一潮，选一件强化迎战下一潮。'
    const row=(icon,title,body)=>'<li><i>'+icon+'</i><div><strong>'+title+'</strong><p>'+body+'</p></div></li>'
    open('守桥要领','<ul class="bridgeGuide">'+
      row(A.icon('health'),'守住星核 · '+G.core(j)+' / '+G.capacity,
        '漏过桥的敌人会损耗星核。'+D.lengthName(j.options)+'共用这些耐久，归零就失守。折墙每潮重建。')+
      row(Seals.face('rail')+Seals.face('mortar'),'布防，再迎战',
        '拖动双弩或抛石台换位，也可以原地迎战。开战后工事自动攻击，点敌人集火。')+
      row(A.icon('cards'),'强化 · '+items.length+' / '+max,picked+rules)+'</ul>'+
      '<div class="buttons"><button id="hideGuide" title="可从试炼设置恢复">隐藏布防提示</button>'+
      '<button id="backToBridge" class="primary">返回桥面</button></div>','guide')
    $('backToBridge').onclick=close
    $('hideGuide').onclick=()=>{
      close()
      showHints(app,false)
      $('launch').focus({preventScroll:true})
      app.notice('可在试炼设置中重新打开布防提示')
    }
  }
  function options(app) {
    open('试炼设置','<div class="settings">'+
      select('theme','战场背景',Realms.labels,Realms.id())+
      select('guideSetting','布防提示',{on:'显示守桥要领',off:'隐藏'},hints?'on':'off')+
      '<label class="setting"><span>音量</span><span class="seedField"><input id="volume" type="range" min="0" max="100" value="'+
      Chimes.settings.master+'"><output id="volumeValue">'+Chimes.settings.master+'</output></span></label></div>'+
      (app.growth()?'<button id="codeSettings" class="minor">'+A.icon('seed')+D.lengthName(app.journey().options)+'组局码</button>':'')+
      '<h3>布防与战斗</h3><p>点工事后再点塔位，或直接拖动。也可从底部选择编号。点敌人集火，再点一次取消。停火时仍会装填，冷却结束后才能单发。</p>'+
      '<p>手动冰封和升空需要阵内有目标。破冰优先当前集火目标，未选中时从最早入场的冰棺开始。落星不重置冷却。</p>'+
      '<p>按 T 或点右上方战斗观察，可在指定帧或某次触发时自动暂停。点记录中的一行即可回放到该帧。开局手动施法会留下第 0 帧操作。</p>'+
      '<h3>快捷键</h3><dl class="keys">'+
      [['空格','迎战或暂停'],['1 / 2','选择双弩或抛石台'],['1 / 2 / 3','领取对应位置的强化'],
       ['H','选英雄或调整英雄指令'],['R','选择或取消英雄驻点'],['T','战斗观察与事件停帧'],
       ['Q','集火、施法、破冰或落星'],['E / ⇧E','依次集火下一个或上一个敌人'],['A','切换自动施法'],
       ['X','切换倍速'],['.','暂停时推进一帧'],['F','重置视角'],['Esc','取消驻点或工事选择、解除集火或暂停']].map(([key,action])=>
        '<div><dt><kbd>'+key+'</kbd></dt><dd>'+action+'</dd></div>').join('')+
      '</dl><p>进度只存于本浏览器的试炼场。自动试打用于核对规则，实际体验待人工试玩。</p>'+
      '<p class="version">试炼场版本　'+TrialBuild+'</p>','options')
    $('theme').onchange=()=>{Realms.choose($('theme').value);app.draw()}
    $('guideSetting').onchange=()=>showHints(app,$('guideSetting').value==='on')
    if ($('codeSettings')) $('codeSettings').onclick=()=>TrialCodePanel.open(app)
    $('volume').oninput=()=>{
      const n=$('volume').valueAsNumber
      $('volumeValue').textContent=n
      Chimes.change('master',n)
      if (n && Chimes.settings.mute) Chimes.change('mute',false)
      TrialHUD.audio()
    }
    $('volume').onchange=()=>Chimes.interact('tap')
  }
  return {open,close,confirm,confirmRetry,setup,options,select,optionsFor,hint,guide,
    range:app=>TrialRange.open(app),compare:app=>TrialRange.compare(app),
    records:app=>TrialJournal.open(app),review:app=>TrialJournal.review(app)}
})()
