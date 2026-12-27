'use strict'
module.exports=({K,O,T,D,N},{pairs,runs})=>{
  const out=[], add=(...rows)=>out.push(...rows), count=(xs,test)=>xs.filter(test).length
  const name=id=>K.parts[id].name
  const row=(...cells)=>add('| '+cells.join(' | ')+' |')
  const heads=(...cells)=>{row(...cells);row(...cells.map(()=> '---'))}
  const parts=hand=>hand.map(name).join('、')
  const samples=runs.flatMap(e=>e.battles)
  const at=(id,course,side,rule)=>runs.find(r=>r.o.seed===4 && r.o.course===course &&
    r.o.trial.id===id && r.o.trial.offer==='reserve').battles.find(b=>b.side===side && b.rule===rule)
  const star=(course,side)=>['auto','oneEarly'].map(rule=>at('star',course,side,rule).result.coreLeft).join(' → ')
  add('# 第四轮 · 下局试用的代价与触发','',
    '2026-12-28　机器观测，待人工试玩。预先约定见[第四轮方案](../next-protocol.md)。规则来自 BEME aab7a50，离线界面见 25d4130。','',
    '从游戏根运行 `node trials/next-study.cjs --check` 核对本页。加 `--json` 取得分组计数、实际首手、完整前缀、第二潮操作与结果。','',
    '## 先看玩家需要作出的选择','',
    '- 能把试用件留在首手，也就可能挤走原先的选择。换下加固板时，星井与牵索的保留组都降低了两手凑齐锚箭、霜棺的机会。换下锚箭或霜棺本身则没有这条路线。',
    '- 固定首手领取重力星井。先冲后翼时，原自动改为见一只即施法、半秒后落星，第二潮末星核在甲位为 '+star('charge','甲')+'，乙位为 '+star('charge','乙')+'。先翼后冲则是甲位 '+star('air','甲')+'，乙位 '+star('air','乙')+'。该对照同时改变了施法门槛和释放时刻，不能单独归因于落星。',
    '- 牵索在撞角甲位发生过收索后未回拉，也发生过回拉后失守。记录进度与存活分开。是否因此愿意再试、是否感到不得不领取，仍须询问实际玩家。','',
    '## 两次三选一的机会','',
    '每个试用件从初始池换下一件。仍然只带六件，初始 18 点星核、17 零件。没有关联候选和换牌。下表有 '+pairs.length*2+' 个条件。均匀洗牌枚举与实际局号分列。每格实测均跑局号 0 至 4095，合计 '+(pairs.length*2*4096).toLocaleString('en-US')+' 次发牌测算。使用相同局号，组间并非独立玩家。','',
    '旧路线按先见先取锚箭或霜棺，同时出现先取锚箭。只统计有两次选牌机会时的供给，不计能否守到第二次选牌，也不要求实际领取试用件。缺牌行保留原分母。','')
  heads('试用','换下','发牌','首手见到 · 理论','实测次数','旧路线 · 理论','实测次数')
  for (const p of pairs) for (const [k,label] of Object.entries(D.offers)) {
    const r=p[k], m=r.model
    row(name(p.id),name(p.out),label,O.percent(m.first),r.seen,m.old.reason?'缺牌':O.percent(m.old.complete),r.complete)
  }
  add('','### 哪些旧选择受到了影响','',
    '同局号自然首手里已经有试用件时，逐张核对未变化。否则只换一个位置。每对条件都检查了共同首选下的第二手，未发现差异。牌池按固定次序排列，试用件在末位，重复出现的计数来自共同局号和共同排列。','',
    '“失去”和“新增”分别指从自然切到保留后，原来能拿齐、现在不能的局号数，和原来不能、现在能的局号数。即使总量下降，个别局号也可能相反。','')
  heads('试用','换下','被换位置 1 / 2 / 3','锚箭 / 霜棺被换走','共同首选复核','失去 / 新增')
  for (const p of pairs) row(name(p.id),name(p.out),p.slots.join(' / '),
    [p.replaced.anchor||0,p.replaced.frost||0].join(' / '),p.common,p.lostRoute+' / '+p.gainedRoute)
  add('','下列反例从换下加固板的样本中按局号取最早一例，供核对先见先取的规则。','')
  heads('试用','旧路线','局号','发牌','首手','先取','第二手')
  for (const p of pairs.filter(p=>p.out==='plate')) for (const [action,seed] of Object.entries(p.examples)) {
    if (seed===null) continue
    for (const [offer,label] of Object.entries(D.offers)) {
      const o=N.make(D.defaults(seed),p.id,p.out,offer)
      const h=D.draw(o,[]), first=['anchor','frost'].find(k=>h.includes(k))
      row(name(p.id),action==='lost'?'失去':'新增',seed,label,parts(h),first?name(first):'无目标',
        first?parts(D.draw(o,[first])):'无法凑齐')
    }
  }
  add('','## 固定局号实战','',
    '首潮按甲位，无操作。实际守住以后才看首手。每组均换下加固板。两个来敌顺序不会影响发牌，第二潮分别对照撞角、浮翼。'+runs.length+
      ' 组中有 '+count(runs,r=>!r.battles.length)+' 组首手未出现，按约定止于首手。其余运行 '+samples.length+' 场第二潮，全部按原始输入重新演算。','')
  heads('试用','局号','敌序','发牌','首手','第二潮场次')
  for (const {o,hand,battles} of runs) row(name(o.trial.id),o.seed,D.courses[o.course],D.offers[o.trial.offer],
    parts(hand),battles.length||'未出现')
  add('','### 拿到同一件后','',
    '第一手实际拿到同一件后，同来敌、同站位、同出手方式的第二潮配置与结果相同。局号 4 的保留组和局号 20 的两组覆盖相同场景，以下合并展示。原始分支见 JSON。','',
    '甲为双弩 5 号位、抛石台 10 号位，乙为对调。集火在第 120 帧选一次目标。星井的触发次数只看实际执行的主动落星指令，自然坠落不计。牵索只看实际拉回次数。守住必须与触发在同一潮。','')
  heads('试用','来敌','塔位','出手','潮末星核','收索 / 坠落','目标触发','未执行','触发且守住')
  for (const r of runs.filter(r=>r.o.seed===4)) for (const b of r.battles) {
    const {result:v,progress:p}=b
    row(name(r.o.trial.id),K.waves[r.o.course].name,b.side,T.labels[b.rule],
      v.status==='lost'?'失守':v.status==='timeout'?'超时':v.coreLeft,v.tether+' / '+v.drops,p.count,
      count(b.attempts,a=>a.missed),p.achieved===2?'是':'否')
  }
  add('','## 下一次人工试玩','',
    '让试玩者先说愿意换下什么，为什么想再开一局。相同局号和来敌下分别体验自然与首手保留。另一名试玩者交换顺序。记下实际选择、触发、改选、重布或离开的原因，并保留原话。','',
    '**决定待定。** 先保持两种试用均可退出。若只是更容易看到某张牌，未形成自发的重试或策略调整，就停止扩充同类奖励。正式集成未批准。','')
  return out.join('\n')
}
