'use strict'

const sideName=x=>laneName[x<-1.7?'left':x>1.7?'right':'mid']
const fromName=p=>p.lane?laneName[p.lane]:sideName(p.x)
function directions(packs){
  return [...new Set(packs.filter(p=>p.k!=='husk').map(fromName))].join('、')
}
const levelName=['Ⅰ','Ⅱ','Ⅲ']
function lastSummary(r){
  if(!r)return ''
  const hit=r.leaks?(laneName[r.lane]||'浮核')+'受击 '+r.leaks+' 次':'无损守住'
  return hit+'　+'+r.parts+' 零件'
}
function trialClue(s){
  const {trial,info,intel}=s
  if(info.final||info.day===7)return '审判者 · '+foe[trial.boss].name+'。'+foe[trial.boss].tip
  if(intel.length>=2)return trial.echo+'　'+foe[trial.boss].tip
  if(info.day>=5)return trial.echo
  if(info.day>=3||intel.length)return trial.sign
  return '前线暂时安静。侦察可以提前找到第七日的线索。'
}
function hud(){
  if(ui.screen!=='field')return
  const s=game,r=s.info,plan=s.phase==='plan',fight=s.phase==='fight'
  $('field').classList.toggle('closed',!plan&&!fight)
  $('wave').innerHTML='<strong>'+cnDay(r.day)+'</strong><span class="mark">/  七日</span><span class="name">'+r.name+'</span>'
  $('wave').dataset.act=ui.practice?'endPractice':'forecast'
  $('wave').setAttribute('aria-label',ui.practice?'结束试守':'敌情与来袭顺序')
  if(ui.practice)$('wave').innerHTML='<strong class="tint">‹ 试守</strong><span class="name">'+(ui.practice.lesson?.title||'返回录像')+'</span>'
  $('purse').innerHTML='<span class="hp'+(s.hp<6?' low':'')+'">'+icon('core')+s.hp+'</span><span>'+icon('part')+s.money+'</span>'
  $('menu').innerHTML=icon('menu')
  $('speed').textContent=ui.aim?'慢速':rates[ui.rate]+'×'
  $('start').innerHTML=icon(plan||ui.paused?'go':'pause')+(plan?'开战':ui.paused?'继续':'暂停')
  $('start').disabled=!plan&&!fight||ui.moving!=null||ui.stationing
  $('coreButton').innerHTML=icon('part')+'<span>工房</span>'
  $('coreButton').setAttribute('aria-label','工房')
  $('bookButton').innerHTML=icon('eye')+'<span>敌情</span>'
  $('bookButton').setAttribute('aria-label','敌情')
  $('undo').innerHTML=icon('undo')
  $('undo').hidden=!plan||!ui.undo.length
  $('recall').innerHTML=icon('pilot')+'<span>归位</span>'
  $('recall').hidden=!(fight&&s.hero.manual||plan&&s.rally)
  $('recall').setAttribute('aria-label','归位')
  $('fit').innerHTML=icon('fit')
  $('paused').hidden=!fight||!ui.paused
  let tip=''
  const phone=W<740
  if(ui.pilotDrag)tip=!ui.pilotDrag.ok?(plan?'这里不能驻守':'超出活动范围'):plan?'松手驻守':ui.paused?'松手设定目标':'跟随中　·　松手定下落点'
  else if(ui.aim)tip=phone?'松手集火\n拖回墙心取消':'松手集火　 /　拖回墙心或按 Esc 取消'
  else if(ui.paused&&settings().tips)tip=phone?'点敌人查属性':'点敌人查属性　 /　点空地指定角色位置'
  else if(ui.practice?.lesson===lessons.trio)tip=plan?(phone?lessons.trio.short:'正面折跃会穿墙，右翼棱盾有治疗掩护　 /　用 5 零件造一座震钟'):(phone?'暂停点怪查属性':'异种试守　 /　暂停后点敌人查属性')
  else if(ui.practice?.lesson?.plan)tip=plan?(phone?'点二级塔选专精':'点二级塔选专精　 /　可自由迁移和回收，试守不影响存档'):(phone?'试守中 · 不计战绩':'第七日试守　 /　保留折墙挡下投矛，或拖墙瞄准反击')
  else if(ui.practice?.lesson)tip=phone?ui.practice.lesson.short:ui.practice.lesson.skill
  else if(ui.practice)tip=phone?'试守中 · 不计战绩':'试守　/　'+asClock(ui.practice.at*dt)+' 起　·　不消耗回溯，不改写战果'
  else if(ui.stationing)tip=phone?'点空地驻守\n点角色取消':'点空地驻守，每波自动就位　 /　点角色取消'
  else if((ui.placing||ui.zone)&&s.arena&&!r.final)tip=phone?'虚线外击破 6 个\n额外 +'+(r.short?2:1)+' 零件':'浅色区域可建塔　 /　虚线外每击破 6 个，守住后多得 '+(r.short?2:1)+' 零件，每波最多两次'
  else if(ui.placing)tip=phone?'浅色区域内\n松手选位置':'拖到浅色区域，松手选择位置'
  else if(ui.moving!=null)tip=phone?'点空地迁移\n点原塔取消':'点空地迁移建筑　 /　点原塔取消'
  else if(ui.selected)tip=''
  else if(settings().tips&&plan){
    if(s.index===0&&s.arena)tip=phone?'点空地建塔\n拖角色驻守':'守住中央浮核　 /　点空地建塔，拖角色驻守，按 G 查看外圈'
    else if(s.index===0)tip=phone?'点空地建塔\n也可以直接开战':'守住中央浮核　 /　点空地建塔，点塔改装，拖角色驻守'
    else if(s.report&&!phone)tip=lastSummary(s.report)+'　·　'+(s.report.intercept?'含外圈截击 +'+s.report.intercept:s.report.star?types[s.report.star].name+'输出最高':'查看敌情')
    else tip=lastSummary(s.report)
  }else if(settings().tips&&fight){
    if(s.hero.manual)tip=phone?'接管中 · 可归位':'接管中　 /　拖动角色移动，按 R 归位'
    else if(s.index===0){
      const wall=s.walls.some(t=>t.hp>0)
      const skill=s.origin==='forge'?'靠近双弩为它加速':s.origin==='swarm'?'靠近敌人自动支援':'引导飞锯回程'
      tip=phone?'拖动角色接管\n'+(wall?'拖墙瞄准，点墙齐射':skill):'拖动角色或点地面移动，'+skill+(wall?'　 /　点墙齐射，拖墙瞄准':'')
    }
    else if(!phone&&s.arena&&!r.final)tip='外圈截击　'+Math.min(12,s.outerKills)+' / 12　 ·　'+(s.wells.length?'点井震退敌人':'拖动角色接管')
    else if(s.wells.length)tip='点回收井可消耗库存震退敌人'
    else if(!phone)tip=formations[s.origin].title+'　 /　点地面接管'
  }
  if(plan&&!ui.pilotDrag&&!ui.zone&&s.report?.rows&&tip&&ui.moving==null&&!ui.placing&&!ui.stationing){
    $('tip').innerHTML=reportLink(phone?lastSummary(s.report):tip)
  }else $('tip').textContent=tip
  if(plan){
    const marks=r.short?'':'<div class="lineup">'+Array.from({length:r.perDay},(_,i)=>'<i class="'+(i+1<r.beat?'done':i+1===r.beat?'current':'')+'"></i>').join('')+'</div>'
    const sign=(s.overrun?' · 引敌':'')+(s.scouted?' · 已侦察':'')
    const label=(r.short?'速战':r.beat+' / '+r.perDay+' 波')+'　'+(W>1000?days[r.day-1]:r.name)+sign+'　›'
    $('strip').innerHTML=marks+btn('forecast',label)
  }else if(fight){
    $('strip').innerHTML='<div class="stagebar"><b id="progress"></b></div><button id="arrival" data-act="forecast"></button>'
  }else $('strip').innerHTML=''
  progress()
}
function progress(){
  const s=game
  const boss=s.enemies.find(e=>foe[e.k].boss)
  $('boss').hidden=!boss
  if(boss){
    $('boss').innerHTML=foe[boss.k].name+'　Lv.'+boss.level+'<div><b style="width:'+clamp(boss.hp/boss.max*100,0,100)+'%"></b></div>'
  }
  if(s.phase!=='fight'||!$('progress'))return
  $('progress').style.width=Math.min(100,100*s.t/s.info.seconds)+'%'
  const p=s.queue[0]
  const time=p?Math.ceil(p.at-s.t):0
  const brief=W<740
  let next=''
  if(settings().warnings&&p&&(s.scouted||time<=3)){
    next='　'+fromName(p)+(p.flank?'突袭':'')+(s.scouted?' '+foe[p.k].name:'')+' '+time+'s'
  }
  $('arrival').textContent=(brief?'':'第 '+s.info.beat+' 波　')+(p?asClock(s.t):s.husks.length?'眠茧 '+s.husks.length:'余敌 '+s.enemies.length)+next
}
function profileGrid(e,live=false){
  const row=(label,value)=>'<span>'+label+'<b>'+value+'</b></span>'
  const speed=live?(e.stun>0||e.blocked||e.windup?0:strideSpeed(e)):e.speed
  return '<div class="enemyGrid">'+row('生命',(live?Math.ceil(e.hp)+'/':'')+e.max)+
    row('移速',speed.toFixed(2))+row('攻墙 / 秒',e.bite||'—')+row('撞核',e.impact)+
    (e.barrier?row('晶盾',Math.ceil(e.barrier)):'')+'</div>'
}
function mutationNote(trait){
  const m=mutations[trait]
  return m?'<p class="emphasis">'+m.name+'　'+m.tip+'</p>':''
}
function enemyAt(x,y){
  let target,nearest=Infinity
  for(const e of game.enemies){
    const d=foe[e.k]
    const [u,v]=project(e.x,e.y,d.air?1.69:d.r)
    const delta=Math.hypot(u-x,v-y)
    if(delta<Math.max(15,S*(d.r+.23))&&delta<nearest){target=e;nearest=delta}
  }
  return target
}
function examine(e){
  const d=foe[e.k],states=[e.blocked?'抵墙':'',e.stun>0?'震晕':'',e.slow>0?'减速':'',e.windup?'蓄力':'',
    e.k==='blink'&&e.charged?'已消耗闪跃':'',e.trait==='haste'&&e.hp<e.max*.5?'狂奔中':''].filter(Boolean)
  modal('examine',d.name+'　Lv.'+e.level,profileGrid(e,true)+mutationNote(e.trait)+
    (states.length?sub(states.join(' · ')):'')+'<p class="lead">'+d.tip+'</p>'+btn('back','返回战场','line fill'),
    {kicker:fromName(e)+'　/　'+(d.boss?'审判者':d.air?'飞行':d.heavy?'重甲':'地面')})
}
function forecast(index=game.index){
  const s=game,shop=layout(s),last=s.info.day*s.info.perDay-1
  if(!s.scouted||!whole(index,s.index,last))index=s.index
  const now=index===s.index,r=runInfo(s.mode,index),plan=s.phase==='plan'&&now
  const packs=now?s.packs:waveData({...s,index,overrun:false})
  const visible=packs.filter(p=>s.scouted||p.at<=(s.phase==='fight'?s.t+3:0))
  const seen=[...new Set(visible.map(p=>p.k).concat(now?s.enemies.map(e=>e.k):[],now&&s.husks.length?['husk']:[]))]
  const detail=visible.filter(p=>!now||plan||p.at>=s.t)
  const stage={mode:s.mode,index,arena:s.arena,danger:s.danger,overrun:now&&s.overrun}
  const events=detail.map(p=>'<div class="row"><time>'+asClock(p.at)+'</time><strong>'+fromName(p)+'</strong><span>'+foe[p.k].name+' × '+p.n+(p.trait?' · '+mutations[p.trait].name:'')+'</span>'+(p.risk?'<span class="tint">引敌</span>':p.flank?'<span class="tint">突袭</span>':'')+'</div>').join('')
  const extra=r.short?3:1
  let body=''
  if(s.scouted&&last>s.index){
    body+='<div class="options forecasts">'+Array.from({length:last-s.index+1},(_,i)=>{
      const k=s.index+i
      return selectBtn('preview',k,i?'第 '+runInfo(s.mode,k).beat+' 波':'当前波',k===index)
    }).join('')+'</div>'
  }
  body+=now?sub(trialClue(s)):sub('今日第 '+r.beat+' 波　·　预计 '+r.seconds+' 秒后最后一批入场。预览不含主动引敌。')
  if(s.arena)body+=item('本波来向　'+directions(packs),'折墙自动朝外架设。正面在右上，后方在左下，左翼在左上，右翼在右下。')
  const siege=packs.filter(p=>p.k==='siege')
  if(siege.length&&!seen.includes('siege'))body+=item(directions(siege)+'出现投矛架',foe.siege.tip)
  if(packs.some(p=>p.flank))body+=sub('本波有侧翼突袭。双箭头标记来向，留意另一翼的重甲。')
  if(packs.some(p=>p.k==='husk')&&!seen.includes('husk'))body+=item('侧翼出现了眠茧的征兆',foe.husk.tip)
  if(plan){
    body+=item(s.scouted?'今日已侦察':'侦察今日来敌', '揭示当日各波的来袭顺序。敌人出现后 3.5 秒内多受 15% 伤害。',s.scouted?icon('check'):btn('scout','侦察 '+price(shop.scoutFee),'line','',s.money<shop.scoutFee))
    if(!r.final)body+=item('引敌 · 额外 '+extra+' 零件','额外来敌，普通敌人耐久提高 26%。守住即计入徽记，浮核在战斗中未受伤才奖励零件。',btn('risk',s.overrun?'取消引敌':'主动引敌',s.overrun?'solid':'line'))
  }
  body+=heading(s.scouted?'来袭顺序':'已观察到的敌人')
  if(events)body+='<div class="events">'+events+'</div>'
  else if(s.scouted)body+=sub('来敌已全部入场。')
  for(const k of seen){
    const d=foe[k]
    if(d.special){body+=item(d.name,d.tip);continue}
    const stats=monsterStats(k,stage)
    const variant=visible.find(p=>p.k===k&&p.trait)
    body+='<section class="item"><h3>'+d.name+'　Lv.'+stats.level+'</h3>'+profileGrid(stats)+sub(d.tip)
    if(variant){
      const v=monsterStats(k,stage,variant.trait)
      body+=sub(fromName(variant)+'领头个体　Lv.'+v.level+' · 生命 '+v.max+' · 移速 '+v.speed.toFixed(2))+mutationNote(v.trait)
    }
    body+='</section>'
  }
  if(!s.scouted)body+=sub(settings().warnings?'后续增援将在入场前三秒预警。':'来袭预警已在设置中关闭。')
  if(s.report&&plan){
    const m=s.report
    body+=heading('上一波')+reportLink('上波战报')+sub(lastSummary(m)+'。击破 '+m.killed+' 个，拦住 '+m.blocks+' 次，接锯 '+m.catches+' 枚。'+
      (m.tamed?'收养 '+m.tamed+' 名花瓣兵。':'')+(m.star?types[m.star].name+'造成的伤害最高。':'')+(m.well?'回收井产出 '+m.well+' 个零件。':''))
  }
  modal('forecast',cnDay(r.day)+' · '+r.name,body+btn('back','返回战场','solid fill bottom'))
}
function coreShop(){
  const s=game,l=layout(s),plan=s.phase==='plan'
  let html='<div class="results"><span>浮核耐久<strong>'+s.hp+' / '+s.maxHp+'</strong></span><span>零件<strong>'+s.money+'</strong></span><span>建筑<strong>'+s.towers.length+' / '+l.cap+'</strong></span></div>'
  if(plan){
    html+=item('修复浮核',s.repaired?'本波已修复。':'恢复 3 点耐久，每波一次。',btn('repair','修复 '+price(3),'line','',s.repaired||s.hp>=s.maxHp||s.money<3))
    html+=item('扩建阵地',s.arena?(l.canExpand?'增加 2 个建筑位。每天还会自动增加 1 个，最多 24 个。':'四次扩建已完成，建筑位仍随天数增加，最多 24 个。'):(l.canExpand?'建筑上限 +1。第三天和第五天还会各增加一席。':'已完成三次扩建。'),l.canExpand?btn('expand','扩建 '+price(l.expandFee),'line','',s.money<l.expandFee):icon('check'))
    html+=sub('回收返还全部投入。最多放置两口回收井。')
    if(s.arena&&!s.info.final)html+=item('外圈截击','按 G 或长按空地查看虚线。每在圈外击破 6 个敌人，守住后多得 '+(s.info.short?2:1)+' 个零件，每波最多两次。')
    html+=item('角色驻守',s.rally?'已驻守，每波自动到位。战斗中归位仅对当波生效。':'指定位置后，角色会在每一波开始时自动接锯。',btn('setPost',s.rally?'更换位置':'指定位置','line'))
    if(!s.info.final)html+=item('本波守住可得 '+moneyFor(s.mode,s.index,s.arena)+' 零件','未花完的零件会留到下一波。',btn('forecast','侦察与引敌','line'))
  }else html+=sub('战斗结束后可修复浮核和扩建。')
  html+=heading('本局成长')+
    sub(formations[s.origin].title+'　'+formations[s.origin].effect)+
    (s.owned.length?s.owned.map(giftStatus).join(''):sub('守住一天后，从三项改装中选一项带入下一日。'))
  modal('core','浮核工房',html+btn('back','返回战场','solid fill bottom'))
}
function giftView(){
  const s=game,r=s.info,cards=offer(s.seed,r.day,s.owned)
  const html=sub('带一项改装进入下一天，本局持续生效。守住本波获得 '+s.report.parts+' 个零件。')+
    '<div class="grid">'+cards.map(k=>{
      const a=gifts[k]
      return btn('gift',icon(a.k)+'<strong>'+a.name+'</strong><small>'+a.desc+'</small><b>选择　→</b>','gift',k)
    }).join('')+'</div>'+sub('下一日　·　'+days[r.day-1]+'。'+trialClue(s))
  modal('gift','选择改装',html+reportLink(),{lock:true,wide:true,kicker:cnDay(r.day-1)+' 守住了　 /　'+s.hp+' 点耐久'})
}
function resultView(){
  const s=game,win=s.phase==='won',r=s.info
  let headline=win?'第八日':'浮核破碎'
  const m=s.report
  const defeat=(m?.lane?laneName[m.lane]+'失守。':'')+
    (r.final?foe[s.trial.boss].tip:'可以把后排火力向漏敌方向挪一点，给接锯手留出回程。')
  const lead=win?s.trial.story+' 天亮了，浮核还在。':defeat
  const reward=s.danger?2:1,wearing=settings().decor===reward
  const prize=win?'<div class="prize">'+icon('badge')+'<div class="stretch"><strong>'+
    (reward===2?'双环':'白冠')+'</strong><small>'+(reward===2?'险境通关':'七日通关')+' · 角色装饰</small></div>'+
    btn('wear',wearing?'已佩戴':'佩戴','line small',reward,wearing)+'</div>':''
  const html='<p class="lead">'+lead+'</p>'+
    '<div class="results"><span>守住波次<strong>'+s.record.repelled+'</strong></span><span>击破<strong>'+s.record.kills+'</strong></span>'+
    '<span>无损波次<strong>'+s.record.perfect+'</strong></span><span>战斗用时<strong>'+asClock(Math.round(s.record.seconds))+'</strong></span></div>'+
    sub('角色接锯 '+s.record.catches+' 枚，射出折墙 '+s.record.walls+' 次。'+(s.record.tamed?'收养花瓣兵 '+s.record.tamed+' 名。':'')+(s.owned.length?(win?'可遗传的改装有':'本局改装有')+s.owned.map(k=>gifts[k].name).join('、')+'。':''))+
    prize+reportLink(canReview()?'战报与回放':'本波战报')+sub('种子 '+s.seed+'　'+modeName(s.mode)+(s.danger?' · 险境':''))+
    '<div class="actions">'+(!win&&s.retries?btn('retry','回溯本波 · 余 '+s.retries,'solid'):'')+
    btn('replay','同种子重开','line')+btn('finish','返回标题',!win&&s.retries?'line':'solid')+'</div>'
  modal('result',headline,html,{lock:true,victory:win,kicker:(win?'已击退 '+foe[s.trial.boss].name:cnDay(r.day)+' · '+r.name)+'　 /　'+formations[s.origin].title})
}
function settle(){
  if(!slot.reported&&saveResult(slot.book,game))slot.reported=true
}
function phaseChange(){
  clearGestures();heldKeys.clear()
  if(ui.practice)return practiceResult()
  ui.paused=false;ui.undo=[]
  clearDrawer()
  if(game.phase==='won'||game.phase==='lost'&&!game.retries)settle()
  const locked=!unlock(slot.book,'swarm')
  checkpoint()
  hud()
  if(game.phase==='gift')giftView()
  else if(game.phase==='won'||game.phase==='lost')resultView()
  else if(game.report)toast(lastSummary(game.report),1550)
  if(locked&&unlock(slot.book,'swarm'))toast('已解锁花群开局',2350)
}
function change(fn){
  const raw=serialize(game)
  if(!fn())return false
  ui.undo.push(raw)
  if(ui.undo.length>36)ui.undo.shift()
  clearDrawer()
  playSound('buy')
  checkpoint()
  hud()
  return true
}

function clearDrawer(){
  ui.zone=false
  ui.cursor=null
  ui.selected=null
  ui.moving=null
  ui.stationing=false
  ui.hoverType=null
  $('drawer').hidden=true
  $('drawer').innerHTML=''
}
function locate(){
  if(!ui.selected)return
  const el=$('drawer'),t=ui.selected.i!=null?game.towers[ui.selected.i]:ui.selected
  const [x,y]=project(t.x,t.y,t.k?.56:0),w=el.offsetWidth,h=el.offsetHeight
  const left=x<W/2?x+S*1.36+15:x-w-S*1.36-15
  const vert=W<650&&H>W
  el.style.left=clamp(vert?(W-w)/2:left,9,W-w-15)+'px'
  el.style.top=clamp(vert?(y>H*.5?Math.max(9,Math.min(54,y-h-25)):H-h-15):y-h*.46,9,H-h-15)+'px'
}
function showDrawer(selection){
  toast('')
  clearDrawer()
  ui.selected=selection
  const t=game.towers[selection.i]
  const title=t?types[t.k].name+'　'+levelName[t.l-1]:'建造　'+game.towers.length+' / '+layout(game).cap
  let html='<div class="bar"><h2>'+title+'</h2>'+closeBtn('dismiss')+'</div>'
  if(t){
    const v=types[t.k]
    html+='<p>'+v.desc+'</p><p class="accent">'+(t.path?v.branches[t.path-1].join(' · '):v.level[t.l-1])+'</p>'+
      '<div class="bar actions">'+btn('relocate',icon('pin')+'迁移')+btn('sell','回收 +'+invested(t.k,t.l))+'</div>'
    if(t.l<3){
      const cost=fee(t.k,t.l+1),poor=game.money<cost,space=room(game,t.x,t.y,t.k,selection.i,t.l+1)
      if(!space)html+=sub('两侧空间不足。迁移后才能加宽。')
      else if(t.l===1){
        html+=btn('upgrade','升至 Ⅱ　'+v.level[1]+' · '+cost,'solid fill',0,poor)
      }else{
        html+='<h4>Ⅲ　选择专精</h4>'+v.branches.map(([name,desc],i)=>btn('upgrade',
          '<span><strong>'+name+'</strong><small>'+desc+'</small></span>'+price(cost),'fork',i+1,poor)).join('')
      }
      if(poor)html+=sub('升级还差 '+(cost-game.money)+' 个零件。')
    }
  }else{
    const l=layout(game),full=game.towers.length>=l.cap
    if(full)html+=btn('core','建筑已满 · 去工房扩建','solid fill bottom')
    else html+='<div class="catalog">'+keys.map(k=>{
      const def=types[k],cost=def.cost[0]
      const space=room(game,selection.x,selection.y,k)
      const limit=k==='well'&&game.wells.length>=2
      const desc=!space?'这里放不下':limit?'已达两口上限':def.tag
      return btn('build',icon(k)+'<div><b>'+def.name+'</b><small>'+desc+'</small></div>'+price(cost),'',k,game.money<cost||!space||limit)
    }).join('')+'</div>'
    if(!full&&game.money<3)html+=sub('零件不足。守住下一波，或回收已有建筑。')
  }
  const el=$('drawer')
  el.hidden=false;el.innerHTML=html
  for(const b of el.querySelectorAll('[data-act="build"]')){
    b.onpointerenter=b.onfocus=()=>ui.hoverType=b.dataset.arg
    b.onpointerleave=b.onblur=()=>ui.hoverType=null
  }
  locate()
  hud()
}
function start(){
  if(ui.modal||ui.aim||ui.pilotDrag||ui.stationing||ui.moving!=null||ui.screen!=='field')return
  clearDrawer()
  if(game.phase==='plan'){
    if(!game.towers.length){
      toast('请先在浮核附近建一座塔。')
      return
    }
    checkpoint()
    begin(game)
    ui.tape=openTape(game)
    game.sounds.length=0
    playSound('go')
    ui.undo=[];ui.paused=false
    resetClock()
    toast('')
  }else if(game.phase==='fight')ui.paused=!ui.paused
  hud()
}
function enterField(s){
  game=s
  ui.tape=null
  ui.screen='field'
  $('intro').hidden=true
  $('field').hidden=false
  ui.undo=[];ui.paused=false
  clearSheet()
  clearDrawer()
  fit()
  resetClock()
  hud()
  if(s.phase==='gift')giftView()
  if(['won','lost'].includes(s.phase))resultView()
}
function endToTitle(){
  settle()
  slot.game=null
  writeSlot()
  titleView()
}
function askEnd(playAgain){
  const s=game
  if(s.phase==='lost'&&s.retries>0)
    return modal('endChoice','放弃剩余回溯？',sub('本局将以失守结束，并计入战绩。')+
      '<div class="actions">'+btn('back','返回战报','line')+btn(playAgain?'againConfirmed':'endConfirmed','确认结束','solid')+'</div>',{parent:'result'})
  if(playAgain)again()
  else endToTitle()
}
function again(){
  const {mode,origin,seed,danger,inherited}=game
  settle()
  startRun({mode,origin,seed,danger,inherited})
}
Object.assign(actions,{
  core(){clearDrawer();coreShop()},
  forecast(){clearDrawer();forecast()},
  preview(index){forecast(Number(index))},
  menu(){clearDrawer();openMenu()},
  start,
  speed(){ui.rate=(ui.rate+1)%rates.length;hud()},
  fit(){fit()},
  setPost(){
    if(game.phase!=='plan')return
    const active=ui.stationing
    clearSheet();clearDrawer()
    ui.stationing=!active
    hud()
  },
  recall(){
    if(game.phase==='plan'){
      if(change(()=>station(game,null,null)))toast('已取消驻守',1100)
    }else if(guide(game,null,null))hud()
  },
  retry(){
    const next=retry(game)
    if(!next)return toast('这次回溯不可用。')
    slot.reported=false
    enterField(next)
    checkpoint()
    toast('回到开战前　·　剩余 '+game.retries+' 次')
  },
  wear(arg){
    if(game.phase!=='won'||+arg!==(game.danger?2:1))return
    settings().decor=+arg
    writeSlot()
    playSound('gift')
    resultView()
  },
  replay(){askEnd(true)},
  finish(){askEnd(false)},
  againConfirmed:again,endConfirmed:endToTitle,
  gift(key){
    if(choose(game,key)){
      playSound('gift')
      clearSheet()
      checkpoint()
      hud()
      toast('获得改装　·　'+gifts[key].name)
    }
  },
  build(k){
    const t=ui.selected
    if(t&&!change(()=>build(game,t.x,t.y,k)))toast('这里暂时无法建造。')
  },
  undo(){
    if(game.phase!=='plan'||!ui.undo.length)return
    game=deserialize(ui.undo.pop())
    clearDrawer()
    checkpoint()
    hud()
    toast('已撤销',760)
  },
  repair(){
    if(change(()=>repair(game))){coreShop();toast('浮核已修复',1000)}
  },
  expand(){
    if(change(()=>expand(game))){coreShop();toast(game.arena?'建筑上限 +2':'建筑上限 +1',1000)}
  },
  scout(){if(change(()=>scout(game)))forecast()},
  risk(){if(change(()=>risk(game)))forecast()},
  sell(){change(()=>sell(game,ui.selected.i))},
  upgrade(branch){
    const t=game.towers[ui.selected.i]
    if(change(()=>upgrade(game,ui.selected.i,+branch))){
      const tag=t.path?'　·　'+types[t.k].branches[t.path-1][0]:''
      toast(types[t.k].name+' '+levelName[t.l-1]+tag,1350)
    }
  },
  relocate(){
    const i=ui.selected.i
    clearDrawer()
    ui.moving=i
    hud()
  },
  dismiss(){clearDrawer();hud()}
})
