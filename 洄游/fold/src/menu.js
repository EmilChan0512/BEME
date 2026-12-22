'use strict'

let slot=recover()
let game=slot.game || newRun()
let cover=newRun({mode:'rush',origin:game.origin})
const settings=()=>slot.settings
const ui={
  screen:'title', tape:null, view:null, practice:null, modal:'', parent:'', selected:null, moving:null, cursor:null, hoverType:null,
  paused:false, stationing:false, pilotDrag:null, zone:false, placing:false, aim:null, rate:0, undo:[], tab:'enemies', message:0, previousFocus:null,
  config:{mode:'journey',origin:game.origin,danger:false,seed:''}
}
const rates=[1,2,4,8]
const actions=Object.create(null)
let pendingSlot=null
function frozen(){
  return !!(ui.paused||ui.modal||document.hidden)
}
function toast(message,ms=2100){
  clearTimeout(ui.message)
  const el=$('toast')
  el.textContent=message
  el.hidden=!message
  ui.message=setTimeout(()=>{el.hidden=true},ms)
}
function writeSlot(){
  if(!persist(slot)&&!slot.volatile){
    slot.volatile=true
    toast('浏览器无法保存。可在设置里导出存档。',4000)
  }
}
function checkpoint(){
  if(ui.practice)return
  slot.game=game
  discover(slot.book,game)
  writeSlot()
}
function syncEffects(){
  applySkin(settings().skin)
  document.body.classList.toggle('calm',settings().calm)
  if(view.low!==settings().low){
    view.low=settings().low
    resize()
  }
  audioEngine?.levels(settings(),document.hidden)
}
function titleView(){
  resetClock()
  ui.screen='title'
  toast('')
  ui.tape=null
  ui.paused=false
  clearSheet()
  clearDrawer()
  $('intro').hidden=false
  $('field').hidden=true
  $('setup').hidden=true
  $('welcome').hidden=false
  $('coverTools').hidden=false
  canvas.style.cursor='default'
  const saved=slot.game
  let links=''
  if(saved){
    const last=saved.phase==='won'||saved.phase==='lost'
    const label=last?'上局战报':saved.phase==='gift'?'继续改装':'继续防守'
    links=btn('continue',label+icon('arrow'),'primary')+
      '<p class="resumed">'+modeName(saved.mode)+'　·　'+cnDay(saved.info.day)+'　'+saved.info.name+'　·　'+formations[saved.origin].title+'</p>'
  }else links=btn('new','开始游戏'+icon('arrow'),'primary')
  links+='<div class="minor">'+(saved?btn('new','新的一局'):'')+
    btn('archive',icon('book')+'图鉴')+btn('manual',icon('tip')+'玩法')+'</div>'
  $('homeActions').innerHTML=links
  $('coverTools').innerHTML=skinShortcut()+btn('mute',icon(settings().muted?'mute':'sound'),'','',false,settings().muted?'打开声音':'关闭声音')+
    btn('settings',icon('settings'),'','',false,'设置')
  cover=newRun({mode:'rush',origin:ui.config.origin})
  fit()
}
function buildSetup(){
  resetClock()
  ui.screen='setup'
  $('welcome').hidden=true
  $('coverTools').hidden=true
  $('setup').hidden=false
  const c=ui.config,short=c.mode==='rush',hero=formations[c.origin]
  if(cover.origin!==c.origin)cover=newRun({mode:'rush',origin:c.origin})
  const locked=!unlock(slot.book,'swarm')
  $('setup').innerHTML='<div class="bar"><h2>新的七日</h2>'+btn('home',icon('back')+'返回','text')+'</div>'+
    '<h3>时长</h3><div class="options">'+selectBtn('mode','journey','七日长局',!short)+selectBtn('mode','rush','七日速战',short)+'</div>'+
    sub(short?'每天一波，原速约 5 分钟。可回溯 1 次。':'每天四波，原速约 35 分钟。可回溯 3 次。')+
    '<h3>开局阵容</h3><div class="options">'+
    Object.entries(formations).map(([k,f])=>selectBtn('origin',k,icon(locked&&k==='swarm'?'lock':k)+f.name,k===c.origin)).join('')+
    '</div><div class="charInfo"><strong>'+hero.title+'　·　'+hero.skill+'</strong>'+sub(hero.text)+'</div>'+
    (slot.book.legacy?.length?btn('legacy',icon('gift')+'遗传　'+(c.inherited?gifts[c.inherited].name:'未选择')+
      '<span class="stretch"></span>开局 '+price(hero.parts-(c.inherited?legacyFee:0))+icon('arrow'),'legacyLine'):'')+
    '<div class="optionSettings">'+checkBtn('hard','','险境',c.danger)+
    '<input id="seed" value="'+esc(c.seed)+'" placeholder="随机种子" aria-label="种子编号，留空则随机" inputmode="numeric" maxlength="10"></div>'+
    (c.danger?sub('险境中敌人耐久提高 22%，失守无法回溯。'):'')+
    btn('play','进入第一日'+icon('arrow'),'primary fill')
  $('seed').oninput=e=>{
    e.currentTarget.value=e.currentTarget.value.replace(/[^0-9]/g,'')
    c.seed=e.currentTarget.value
  }
}
function legacyChoice(){
  const hero=formations[ui.config.origin],current=ui.config.inherited||''
  const list=slot.book.legacy||[]
  const entry=k=>{
    const a=gifts[k],active=current===k
    return btn('inherit',icon(a?a.k:'part')+'<span><strong>'+(a?a.name:'保留全部零件')+
      '</strong>'+(active?'　<b>已选</b>':'')+'<small>'+(a?a.desc:'不携带改装，保留 '+hero.parts+' 个开局零件。')+'</small></span>',
      'trait'+(active?' active':''),k)
  }
  modal('legacy','遗传',sub('把一项旧改装带到第一天，开局少拿 '+legacyFee+' 个零件。通关时用过的改装会永久收录。')+
    '<div class="inventory traits">'+entry('')+Object.keys(gifts).filter(k=>list.includes(k)).map(entry).join('')+'</div>',
    {wide:true,kicker:'已收录 '+list.length+' / '+Object.keys(gifts).length})
}
function modal(key,title,body,opts={}){
  toast('')
  heldKeys.clear()
  clearGestures()
  if(!ui.modal)ui.previousFocus=document.activeElement
  ui.modal=key;ui.parent=opts.parent||''
  $('screen').inert=true
  $('veil').hidden=false
  $('veil').classList.toggle('victory',!!opts.victory)
  const sheet=$('sheet')
  sheet.className=opts.wide?'wide':''
  sheet.innerHTML=(opts.kicker?'<p class="kicker">'+opts.kicker+'</p>':'')+
    '<div class="bar sheetHeader"><h2 id="sheetTitle">'+title+'</h2>'+(opts.lock?'':closeBtn())+'</div>'+body
  sheet.scrollTop=0
  sheet.focus({preventScroll:true})
}
function clearSheet(){
  ui.modal='';ui.parent=''
  $('screen').inert=false
  $('veil').hidden=true
  $('veil').classList.remove('victory')
  $('sheet').innerHTML=''
  if(ui.previousFocus?.isConnected)ui.previousFocus.focus({preventScroll:true})
  ui.previousFocus=null
}
function back(){
  const parent=ui.parent
  if(ui.modal==='gift'||ui.modal==='result'||ui.modal==='practiceEnd')return
  if(parent==='menu')return openMenu()
  if(parent==='settings')return showSettings()
  if(parent==='result')return resultView()
  if(parent==='gift')return giftView()
  if(parent==='forecast')return forecast()
  if(parent==='archive'){
    const pos=ui.exhibit?.pos||0
    archive()
    $('sheet').scrollTop=pos
    ui.exhibit=null
    return
  }
  clearSheet()
  if(ui.screen==='field')hud()
  else if(ui.screen==='title')titleView()
}
function openMenu(){
  if(ui.practice)return practiceMenu()
  const resume=game.phase==='plan'?'返回布防':'返回战场'
  modal('menu',cnDay(game.info.day)+'　'+game.info.name,
    sub(modeName(game.mode)+(game.danger?' · 险境':'')+'　种子 '+game.seed+'　剩余回溯 '+game.retries+' 次')+
    '<div class="stack">'+
    btn('back',resume+icon('arrow'),'solid')+btn('loadout','本局改装'+icon('gift'))+
    btn('manual','玩法说明'+icon('tip'))+btn('archive','图鉴与战绩'+icon('book'))+
    btn('settings','设置与存档'+icon('settings'))+btn('leave','保存并返回标题'+icon('heroBack'))+'</div>'+
    (game.phase==='fight'?sub('返回标题或刷新后，从本波开战前恢复。'):''))
}
function showSettings(){
  const pref=settings(),unlocked=checkBadges(slot.book)
  const control=(id,label)=>'<label class="setting"><strong>'+label+'</strong><input type="range" min="0" max="100" value="'+pref[id]+'" data-audio="'+id+'"></label>'
  modal('settings','设置',
    '<div class="options looks" aria-label="界面皮肤">'+Object.keys(skins).map(k=>selectBtn('skin',k,skinChoice(k),k===pref.skin)).join('')+'</div>'+
    control('volume','音效')+control('music','音乐')+
    [['muted','静音'],['low','节能渲染'],['calm','减少动态效果'],['warnings','来袭预警'],['tips','操作提示']].map(([k,label])=>
      '<div class="setting">'+checkBtn('setting',k,label,pref[k])+'</div>').join('')+
    heading('角色装饰')+'<div class="options">'+
    ['原装','白冠','双环'].map((name,i)=>selectBtn('decor',i,(!i||unlocked.includes(i===1?'win':'hard')?'':icon('lock'))+name,pref.decor===i)).join('')+
    '</div>'+heading('本机存档')+sub(slot.volatile?'当前浏览器限制本地存储。请在退出前导出。':'布防和跨日选择自动保存。换设备或移动文件前可导出备份。')+
    '<div class="actions">'+btn('export',icon('download')+'导出存档','line')+btn('import',icon('upload')+'读取备份','line')+
    '<input type="file" id="importFile" accept="application/json,.json" hidden></div>',
    {parent:ui.screen==='field'?'menu':''})
  $('importFile').onchange=async e=>{
    const file=e.target.files?.[0]
    if(!file)return
    e.target.value=''
    try{
      if(file.size>512000)throw Error()
      pendingSlot=decodeSlot(await file.text())
      if(!pendingSlot)throw Error()
      const name=pendingSlot.game?cnDay(pendingSlot.game.info.day)+' · '+modeName(pendingSlot.game.mode):'没有进行中的战局'
      modal('confirmImport','读取备份？',
        '<p class="lead">'+name+'。这会替换本机战局、图鉴与设置。</p><div class="actions">'+
        btn('back','取消','line')+btn('loadFile','确认替换','solid')+'</div>',{parent:'settings'})
    }catch{toast('无法读取，请选择游戏导出的完整存档。')}
  }
}
function manual(){
  modal('manual','如何守住七天',
    '<p class="lead">保护中央浮核。守住前三天的来袭，留意逐渐出现的征兆。第七日还有一位旧造物会回来。</p>'+
    (ui.screen==='title'?heading('试守　·　不占存档')+
      sub('试试第五日的异种夹击、第七日防线，或接管两场残局。可以反复尝试。')+
      '<div class="lessons">'+Object.entries(lessons).map(([k,l])=>btn('lesson',icon(k==='trio'?'bell':k==='fort'?'mortar':k==='wall'?'wall':'saw')+
        '<span><strong>'+l.title+'</strong><small>'+l.skill+'</small></span>'+icon('arrow'),'line',k)).join('')+'</div>':'')+
    item('布防','点空地建塔。长按拖动可挑选落点，按 G 临时查看可建区域。点现有的塔迁移、升级、回收。回收会退还全部造价。建筑每波重组，浮核受到的伤害会保留。')+
    item('四面布防','箭头标记本波来向。折墙随位置自动朝外，空中敌人会飞越墙体。按 G 或长按空地查看外圈，虚线外每击破 6 个，守住后多得 1 个零件，速战多得 2 个。每波最多两次，终局不结算。')+
    item('第一波可以直接开战','飞锯会离塔切入，花瓣兵自行追击。点折墙可向正面扫射。从墙上按住拖动，时间放慢，松手让墙杆在指定位置交叉。拖回墙心或按 Esc 取消。射完就失去这段拦截。')+
    item('角色与回程','布防时直接拖动角色，松手驻守。战斗中拖动角色跟随指针，也可以点地面或按方向键临时移动。接管后，飞出的锯片会绕到角色所在位置再回塔。走远了，下一次齐射也会晚一些。点归位可解除引导。')+
    item('敌人等级','敌人随天数从 1 升至 7 级，生命、移速和攻墙能力随之成长。第二日起可能出现带变异的领头个体，额外升一级，上限仍为七级。暂停后点选敌人查实时属性。')+
    item('眠茧',foe.husk.tip)+
    item('来敌与零件','打开敌情查看本波。侦察能揭示所有队伍并短暂削弱它们。引敌可换额外零件，也会增加风险。回收井集满后可等波末结算，或点井消耗库存震退敌人。')+
    item('局内成长','每天结束选一项改装，持续到本局结束。三级塔可选一个专精。图鉴中的建筑模型可切换等级查看。点击浮核可修复或扩建，操控失误时可在布防阶段撤销。')+
    item('试守','打开本波战报，回放到想改变的一刻，点「从这里试守」。可以反复练习射墙、收养和接锯。试守不改原战果，也不消耗回溯。')+
    item('遗传','通关后，选过的改装会记入图鉴里的手记。开始新局时，可以用 '+legacyFee+' 个开局零件换一项已收录的改装。')+
    item('镜头与快捷键','拖动平移，滚轮或双指缩放。空格开战或暂停，X 倍速，F 复位视角，Z 撤销，WASD 移动，R 归位，Esc 返回或菜单。')+
    sub('常规长局可回溯三次，速战一次。险境没有回溯。审判者受到的减速较弱，冲入浮核时会直接摧毁它。'),
    {wide:true,parent:ui.screen==='field'?'menu':''})
}
function journal(b){
  const reached=Math.max(b.day||0,b.wins?7:0,...b.history.map(r=>runInfo(r.mode,r.index).day))
  const unlocked=b.legacy||[]
  const entries=journalPages.slice(0,reached).map(([title,body],i)=>
    '<section class="entryDay"><h3>'+cnDay(i+1)+'　'+title+'</h3><p>'+body+'</p></section>').join('')
  const endings=b.judges.map(k=>'<section class="entryEnd"><h3>第八日　'+foe[k].name+'</h3><p>'+afterwords[k]+'</p></section>').join('')
  const entriesLeft=reached<7?sub('进入'+cnDay(reached+1)+'后可以读到下一页。'):''
  const legacy='<details class="heredity"><summary>遗传目录　'+unlocked.length+' / '+Object.keys(gifts).length+'</summary>'+
    sub('通关时持有的改装会保留下来。开始新局时，少拿 '+legacyFee+' 个零件就能带走一项。')+
    '<div class="inventory">'+Object.entries(gifts).filter(([k])=>unlocked.includes(k)).map(([,a])=>
      '<div class="item">'+icon(a.k)+'<div><h3>'+a.name+'</h3><p>'+a.desc+'</p></div></div>').join('')+'</div></details>'
  return legacy+heading('值夜手记　'+reached+' / 7')+
    '<div class="pages">'+entries+entriesLeft+'</div>'+heading('尾声　'+b.judges.length+' / 3')+
    (endings||sub('守住第七日，留下一页尾声。'))
}
function archive(){
  const b=slot.book,marks=checkBadges(b)
  let html='<div class="options">'+[['enemies','敌人'],['towers','建筑'],['marks','徽记'],['history','战绩'],['journal','手记']]
    .map(([k,n])=>selectBtn('tab',k,n,k===ui.tab)).join('')+'</div>'
  if(ui.tab==='enemies'){
    html+=sub('已遇见 '+b.seen.length+' / '+Object.keys(foe).length+' 种。遇见五种后开放花群阵容。点模型可旋转查看，对比各级属性。')
    html+='<div class="inventory">'+Object.entries(foe).map(([k,e])=>
      b.seen.includes(k)?'<div class="item">'+modelThumb(k)+
       '<div><h3>'+e.name+'</h3><p>'+e.tip+'</p><p class="dim">'+(e.boss?'审判者 · 不可漏过':e.special?'可收养':'撞击伤害 '+e.hit)+'</p></div></div>':
       '<div class="item lock">'+icon('lock')+'<h4>'+(e.boss?'未知审判者':'未遇见')+'</h4></div>').join('')+'</div>'
  }else if(ui.tab==='towers'){
    html+=sub('点建筑缩略图，切换等级和两种专精，左右拖动可旋转。')+'<div class="inventory">'+Object.entries(types).map(([k,t])=>
      '<div class="item">'+modelThumb(k)+'<div><h3>'+t.name+'　'+price(t.cost[0])+'</h3><p>'+t.desc+'</p>'+
      t.branches.map(a=>'<p><b>'+a[0]+'</b>　'+a[1]+'</p>').join('')+'</div></div>').join('')+'</div>'
  }else if(ui.tab==='marks'){
    html+=sub('已点亮 '+marks.length+' / '+badges.length+' 枚徽记。')+'<div class="inventory">'+badges.map(a=>
      '<div class="item '+(marks.includes(a.id)?'tint':'lock')+'">'+icon(marks.includes(a.id)?'badge':'lock')+
      '<div><h3>'+a.name+'</h3><p>'+a.desc+'</p></div></div>').join('')+'</div>'
  }else if(ui.tab==='journal'){
    html+=journal(b)
  }else{
    html+=sub('已通关 '+b.wins+' 局　失守 '+b.losses+' 局。保留最近 16 局。')
    html+=b.history.length?b.history.map(r=>item((r.won?'守住':'失守')+' · '+formations[r.origin].title+' · '+modeName(r.mode)+(r.danger?' · 险境':''),
      cnDay(runInfo(r.mode,r.index).day)+'　击破 '+r.kills+'　'+asClock(r.seconds)+'　种子 '+r.seed)).join(''):sub('第一局结束后，这里会留下记录。')
  }
  modal('archive','图鉴',html,{wide:true,parent:ui.screen==='field'?'menu':''})
  renderThumbs()
}
function giftStatus(k){
  const n=game.record.uses[k]||0
  return item(gifts[k].name+(game.inherited===k?' · 遗传':''),gifts[k].desc,'<div class="giftStat"><strong>'+n+'</strong><small>'+giftUnits[k]+'</small></div>')
}
function loadout(){
  const hero=formations[game.origin]
  modal('loadout','本局改装',item(hero.title+' · '+hero.skill,hero.effect)+
    (game.owned.length?game.owned.map(giftStatus).join(''):sub('守住第一天，即可选择第一次改装。'))+
    heading('阵地')+'<div class="inventory">'+game.towers.map(t=>'<div class="item">'+icon(t.k)+'<div><h3>'+types[t.k].name+'　'+['Ⅰ','Ⅱ','Ⅲ'][t.l-1]+'</h3><p>'+
    (t.path?types[t.k].branches[t.path-1][0]:types[t.k].level[t.l-1])+'</p></div></div>').join('')+'</div>',{wide:true,parent:'menu'})
}

function startRun(configuration){
  const c=configuration
  let seed=c.seed==='' ? 1+Math.floor(Math.random()*9999998) : Number(c.seed)
  if(!whole(seed,0,4294967295)){
    toast('请输入 0 至 4294967295 之间的数字。')
    return
  }
  if(!unlock(slot.book,c.origin)){
    toast('图鉴遇见五种敌人后开放花群。')
    return
  }
  if(slot.game?.phase==='lost'&&!slot.reported)saveResult(slot.book,slot.game)
  const inherited=slot.book.legacy?.includes(c.inherited)?c.inherited:''
  const fresh=newRun({seed,mode:c.mode,origin:c.origin,danger:c.danger,inherited})
  ui.config={mode:c.mode,origin:c.origin,danger:c.danger,seed:''}
  ui.rate=0
  slot.reported=false
  enterField(fresh)
  checkpoint()
  playSound('open')
}
Object.assign(actions,{
  new(){
    ui.config={mode:ui.config.mode,origin:ui.config.origin,danger:false,seed:''}
    buildSetup()
  },
  legacy:legacyChoice,
  inherit(arg){
    if(arg&&!slot.book.legacy?.includes(arg))return
    ui.config.inherited=arg
    clearSheet()
    buildSetup()
  },
  mode(arg){ui.config.mode=arg;buildSetup()},
  origin(arg){
    if(!unlock(slot.book,arg)){toast('遇见 5 种敌人可解锁花群，目前 '+slot.book.seen.length+' 种。');return}
    ui.config.origin=arg
    buildSetup()
  },
  hard(){ui.config.danger=!ui.config.danger;buildSetup()},
  play(){
    if(slot.game&&slot.game.phase!=='won'&&!(slot.game.phase==='lost'&&!slot.game.retries)){
      return modal('overwrite','开始新的一局？',
        '<p class="lead">将替换第 '+slot.game.info.day+' 日的存档。图鉴和已获得的徽记会保留。</p><div class="actions">'+
        btn('back','取消','line')+btn('overwrite','开始新局','solid')+'</div>')
    }
    startRun(ui.config)
  },
  overwrite(){startRun(ui.config)},
  home:titleView,manual,settings:showSettings,archive,back,loadout,
  continue(){
    if(!slot.game)return
    enterField(slot.game)
  },
  leave(){
    if(game.phase==='fight')game=deserialize(game.checkpoint)
    checkpoint()
    titleView()
  },
  tab(arg){ui.tab=arg;archive()},
  mute(){
    slot.settings.muted=!slot.settings.muted
    wakeAudio()
    syncEffects()
    writeSlot()
    titleView()
  },
  skin(key){
    if(!Object.hasOwn(skins,key))return
    settings().skin=key
    syncEffects()
    writeSlot()
    if(ui.modal==='settings'){
      for(const b of $('sheet').querySelectorAll('[data-act="skin"]'))b.setAttribute('aria-pressed',b.dataset.arg===key)
    }else titleView()
  },
  setting(arg){
    slot.settings[arg]=!slot.settings[arg]
    syncEffects()
    if(!slot.settings.muted)wakeAudio()
    writeSlot()
    const el=$('sheet').querySelector('[data-arg="'+arg+'"]')
    if(el)el.setAttribute('aria-pressed',slot.settings[arg])
    if(ui.screen==='field')hud()
  },
  decor(arg){
    const choice=+arg
    if(choice===1&&!slot.book.wins)return toast('守住第七天后获得白冠。')
    if(choice===2&&!slot.book.hard)return toast('在险境中通关后获得双环。')
    slot.settings.decor=choice
    writeSlot()
    showSettings()
  },
  export(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([fileData(slot)],{type:'application/json'}))
    a.download='折阵存档-'+(slot.game?.seed??'图鉴')+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),8000)
  },
  import(){$('importFile').click()},
  loadFile(){
    if(!pendingSlot)return
    slot=pendingSlot
    pendingSlot=null
    game=slot.game||newRun()
    ui.config={mode:game.mode,origin:game.origin,danger:game.danger,seed:''}
    syncEffects()
    writeSlot()
    titleView()
    toast('已读取备份')
  }
})
