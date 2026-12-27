'use strict'
module.exports=({G,D,K,summary,arrangements},{switches,position,runs})=>{
  const names=ids=>ids.map(id=>K.parts[id].name).join('、')
  const left=r=>r.status==='timeout'?'超':r.status==='lost'?'失':r.coreLeft
  const pair=row=>row.options.map(x=>left(x.result)).join(' / ')
  const tri=x=>x===null?'不可判':x?'是':'否'
  const offset=n=>n?(n>0?'+':'')+n.toFixed(2):'原间隔'
  const row=cols=>'| '+cols.join(' | ')+' |'
  const doc=['# 三潮成长 · 同手牌换敌与跨潮布防', '',
    '预先约定见 `61a5034` 与 `93a7993` 的 [试炼说明](../README.md)。本页只记录机器行动。**待人工试玩**，未批准集成。',
    '', '从 BEME 的 `洄游/fold` 运行 `node trials/growth-study.cjs --check` 复算。传 `--json` 输出所有记录，包括战斗输入、终态、逃脱、漏伤、存活与待出、耗时和关键触发。不会写浏览器进度。',
    '', '统一用 17 零件，一级双弩与抛石、二级折墙。星核最初 18 点。甲为双弩第 5 位、抛石第 10 位，乙为交换。固定 60 帧，自动施法，无手动指令。表中数字是**剩余星核**，每格为甲 / 乙。失守记“失”，达到 180 秒仍未结束记“超”，后者不纳入优劣计算。',
    '', '## 起步 · 同手牌下改选的理由','',
    '局号 4，初始六件，自由三选一，首潮甲守至 18 点。手牌依次为锚箭、加固板、霜棺连爆。来敌只在第二潮切换。撞角 11 只、间隔 0.48 秒。浮翼混编 26 只、间隔 0.24 秒。每张牌在甲乙中取较好的存活结果，并列全部保留。只有两种来敌的最优集合互不相交才算改选线索。原间隔已用于探索。',
    '', '| 间隔变化（秒） | 撞角最少漏伤 | 浮翼混编最少漏伤 | 最优集合不相交 |',
    '| --- | --- | --- | --- |']
  for (const test of switches) {
    doc.push(row([offset(test.offset),names(test.charge.best),names(test.air.best),tri(test.disjoint)]))
  }
  doc.push('', '下表另测原型和未上手的单件，均从同一星核值开始。未上手项不参与三选一。共 2 类来敌 × 5 档间隔 × 9 种装备 × 2 种布防，计 180 场。','',
    row(['来敌','间隔变化','原型',...D.all.map(k=>K.parts[k].name)]),row(Array(11).fill('---')))
  for (const test of switches) for (const k of ['charge','air']) {
    doc.push(row([K.waves[k].name,offset(test.offset),...test[k].rows.map(pair)]))
  }
  doc.push('', '四组相邻间隔都复现了改选理由。撞角优先锚箭，浮翼混编优先霜棺。原间隔下这两件各自面对擅长的来敌时，甲乙均能不失耐久。能区分敌种克制，尚不能认定换位有必要。',
    '', '## 成形 · 施加同一股冲锋后，换位是否值得','',
    '先翼后冲。前两潮均使用甲，先取霜棺，第三潮面对 12 只生命 210 的撞角。甲乙差异必须在同一场景内比较。扩散弹和追星矢至少各有一种布防能存活，且偏好相反才记“是”。第三件覆盖表示第三张牌在两个位置分别都不差于这两种目标牌。')
  for (const {seed,hand,tests} of position) {
    const other=K.parts[tests[0].third].name
    doc.push('', '### 局号 '+seed+(seed===4?' · 原手':' · 按手牌选择的缺锚箭例'), '',
      '第一手为'+names(hand)+'。第二手为'+names(tests[0].table.hand)+'。第三潮起始耐久 '+tests[0].table.core+'。','',
      row(['间隔变化','只持霜棺','再拿扩散弹','再拿追星矢','再拿'+other,'相反偏好','第三件覆盖']),
      row(Array(7).fill('---')))
    for (const {table,opposite,covered,third} of tests) {
      const result=id=>pair(table.rows.find(r=>r.id===id))
      doc.push(row([offset(table.delta),result(null),result('shock'),result('flare'),result(third),tri(opposite),tri(covered)]))
    }
  }
  doc.push('', '两张目标牌在原间隔和三个邻组有相反的布防偏好。延长 0.02 秒后，扩散弹两个站位都失守。局号 14 由 0 至 255 依次扫描首手有霜棺、领后有扩散弹与追星矢而无锚箭的第一组得到。该局号与局号 4 的两张目标牌是相同配置下的重复结果。',
    '', '**反例**　原间隔时第三张牌在两种站位都能保住 18 点。拿追星矢的表现又与只持霜棺相同。虽然两个目标方案要求的站位不同，但不能证明这手牌让玩家必须换位。也不能把每次改选都归因给新件。',
    '', '## 应变 · 同一局号的可达分支', '',
    '首潮固定甲。每次可选时枚举领取的三件和两种布防。若还有换牌机会，另走换牌后的三件。失守或超时就停，不虚构下一次发牌。先后两种敌序分别用真实星核和开局脚本。选带样本去掉加固板与扩散弹，加入星井和牵索。',
    '', '每行取局号 4。手牌、换牌时机或行动不同均是不同分支，权重不等。早停不会重复计入后续。未成套、两件皆无、纯数值和满耐久均是守住的子集，彼此可能重叠。打法只按第二、三潮的布防顺序合并，最多四种。表中的分支数量不能推算玩家胜率。',
    '', row(['牌池','供给','敌序','终止分支','守住','失守','超时','未成套','两件皆无','纯数值','满耐久','存活部署数']),
    row(Array(12).fill('---')))
  for (const {o,paths} of runs) {
    const x=summary(paths)
    doc.push(row([D.profiles[o.profile],D.supplies[o.supply],D.courses[o.course],paths.length,x.won,x.lost,x.timeout,
      x.withoutPair,x.neither,x.stats,x.full,x.ways]))
  }
  doc.push('', '### 初始六件 · 自由三选一的逐条结果', '',
    '甲乙两字依次表示第二、三潮的塔位。每格为结束时星核耐久。横线表示第二潮已终止，无法进入第三潮。提前终止的分支单列在表后。')
  for (const {o,paths} of runs.filter(x=>x.o.profile==='starter' && x.o.supply==='free')) {
    doc.push('', '#### '+D.courses[o.course], '',row(['第一件','第二件','甲甲','甲乙','乙甲','乙乙']),row(Array(6).fill('---')))
    const pairs=new Map(),early=[]
    for (const j of paths) {
      if (j.picks.length<2) {
        early.push(names(j.picks)+'、第二潮'+arrangements(j)+'，'+(G.phase(j)==='lost'?'失守':'超时'))
        continue
      }
      const key=j.picks.join('>')
      if (!pairs.has(key)) pairs.set(key,new Map())
      pairs.get(key).set(arrangements(j),left(j.rounds.at(-1).result))
    }
    for (const [picks,results] of pairs) {
      const [a,b]=picks.split('>')
      const col=seq=>results.get(seq)??'—'
      doc.push(row([K.parts[a].name,K.parts[b].name,...['甲甲','甲乙','乙甲','乙乙'].map(col)]))
    }
    if (early.length) doc.push('', '提前终止的分支为'+early.join('。另有')+'。每条只统计一次。')
  }
  doc.push('', '先冲后翼时，先拿加固板、再拿扩散弹，乙乙仅余 1 点。先翼后冲时，先拿加固板、再拿弹墙，甲甲剩 3 点。两者都没有锚箭和霜棺。还有大量其他手牌路径失守，不能把这两个样本推广到所有局号。',
    '', '**研发决定**　保留同牌换敌和缺牌转型作为试玩任务。基础池已存在不靠指定两件的守法。三种池都可以覆盖四种部署顺序，不能据此宣布解锁扩大了战术空间。先核对玩家为什么换位、为什么愿意放弃某张牌，再决定是否迭代供给和成长。','')
  return doc.join('\n')
}
