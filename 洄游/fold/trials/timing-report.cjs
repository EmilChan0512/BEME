'use strict'
module.exports=({T,K,D,C,pairs,stable},{seeds,groups,core})=>{
  const part=id=>K.parts[id]?.name||'空手'
  const name=g=>K.waves[g.wave].name+' '+g.side
  const row=values=>'| '+values.join(' | ')+' |'
  const header=values=>[row(values),row(values.map(()=>'---'))]
  const fmt=v=>v===null?'超时':v===0?'失':String(v)
  const hp=m=>fmt(m.result.status==='timeout'?null:m.result.coreLeft)
  const sign=n=>n===null?'？':n>0?'＋':n<0?'−':'平'
  const offset=n=>n?(n>0?'+':'')+n.toFixed(2):'原间隔'
  const cells=groups.flatMap(g=>g.cells), all=cells.flatMap(c=>Object.values(c.byPart).flatMap(Object.values))
  const attempts=all.flatMap(m=>m.attempts)
  const early=attempts.filter(a=>a.type!=='focus'), focused=attempts.filter(a=>a.type==='focus')
  const valid=events=>events.filter(a=>!a.missed).length
  const failed=type=>attempts.filter(a=>a.missed===type).length
  const doc=[
    '# 出手对照 · 提前释放在什么时候值得做','',
    '机器观测，**待人工试玩**。按 [试算前的约定](../timing-protocol.md)（提交 `1db1803`）复算。同一敌种、塔位、预算和间隔内比较。实验结果不改变正式游戏，也不代表真人胜率。','',
    '在 `洄游/fold` 运行 `node trials/timing-study.cjs --check` 复核本页。加 `--json` 导出全部条件、起始进度、每次出手的帧与目标、未执行原因、逐帧可重演的指令和结果。','',
    '## 先看限制','',
    '- 直接扩池，自由三选一。'+seeds.map(s=>'局号 '+s.seed+' 首手为'+s.hand.map(part).join('、')).join('。')+'。均用甲布防守过第一潮，第二潮开始时星核为 '+core+'，预算 17 零件。',
    '- 第二潮只换来敌与布防。甲为双弩 5 号、抛石 10 号，乙互换。撞角 11 只，原间隔 0.48 秒。浮翼混编 26 只，原间隔 0.24 秒。间隔另取前后 0.01、0.02 秒。只有实际发到手的三件和原间隔可以按这局直接复现。',
    '- 每组测两种法阵各九种操作、其余六件及空手各三种操作。共 '+cells.length+' 组，'+all.length+' 场第二潮，每场均重演过保存的指令并核对终态。超时 '+all.filter(m=>m.result.status==='timeout').length+' 场。',
    '- 施法后 30 帧主动破冰或落星，执行 '+valid(early)+' / '+early.length+' 次。第 120 帧集火，执行 '+valid(focused)+' / '+focused.length+' 次。未执行包括已无释放目标 '+failed('released')+' 次、提前结束 '+failed('ended')+' 次、无集火目标 '+failed('noTarget')+' 次。均未补发。',
    '', '## 两种操作会不会互相换优','',
    '每格左、右对应两种部件。＋ 表示行内前一种做法保留更多星核，− 表示后一种更好，平包括同时失守。？ 表示缺少可比较的操作或超时。提前释放按整套策略比较，至少执行一次才可归入。有些后续释放会落空，另列实际执行数。','',
    '只有两个方向相反，且原间隔和前后 0.01 秒三次均保持各自的方向，才留下线索。前后 0.02 秒是边界检验。','',
    ...header(['来敌与布防','操作对照','部件顺序',...C.offsets.map(offset),'稳定反转']),
  ]
  const kept=[]
  for (const g of groups) for (const [key,p] of Object.entries(pairs)) {
    const comparisons=g.cells.map(c=>c.pairs[key])
    const signs=side=>comparisons.map(v=>v[side].sign)
    const keep=comparisons[2].opposite && stable(signs('left')) && stable(signs('right'))
    if (keep) kept.push({g,p})
    doc.push(row([name(g),p.name,part(p.a)+' / '+part(p.b),...comparisons.map(v=>sign(v.left.sign)+' / '+sign(v.right.sign)),keep?'是':'否']))
  }
  doc.push('', '共 '+groups.length*Object.keys(pairs).length+' 条对照，保留 '+kept.length+' 条继续查看。')
  for (const {g,p} of kept) {
    doc.push('', '### '+name(g)+' · '+p.name,'',
      '数字为剩余星核。下表前后操作顺序与上表一致。执行数仅计额外的集火、破冰或落星，分母包含未能执行的尝试。每次施法列出实际帧和当时命中的目标数。','',
      ...header(['间隔变化','部件','出手方式','剩余星核','漏伤','施法帧 × 目标数','额外操作执行数']))
    for (const c of g.cells) for (const id of [p.a,p.b]) for (const rule of [p.x,p.y]) {
      const m=c.byPart[id][rule]
      doc.push(row([offset(c.delta),part(id),T.labels[rule],hp(m),m.result.leaks,
        m.casts.map(t=>t.at+' × '+t.targets.length).join('、')||'无',m.attempts.length?valid(m.attempts)+' / '+m.attempts.length:'无']))
    }
    const center=g.cells[2].byPart
    doc.push('', '原间隔下，'+[p.a,p.b].map(id=>part(id)+'从'+T.labels[p.y]+'的 '+hp(center[id][p.y])+
      ' 变成'+T.labels[p.x]+'的 '+hp(center[id][p.x])).join('，')+'。')
  }
  doc.push('', '在浮翼混编乙站位，见一只就施法，两种法阵对提前释放的偏好相反。原间隔的星井在 840 帧还能再施法，但 870 帧已无可提前落下的目标。两边后续捕获的目标数也会变化。**不能把整局的差异归因给某一次按键。** 间隔放宽 0.02 秒后，两种法阵都偏好提前释放。',
    '', '## 原间隔 · 自动、手动与放弃施法','',
    '表内为剩余星核。半秒后表示沿用同一施法条件，并在每次施法后第 30 帧尝试破冰或落星。集火列使用原自动，单次按 E 或 Shift + E，分别选当时存活的最小或最大敌人编号。前后排指编号顺序，实际位置可能因移动和叠起而变化。','',
    ...header(['来敌与布防','部件',...Object.values(T.labels)]))
  for (const g of groups) for (const id of ['frost','star']) {
    const m=g.cells[2].byPart[id]
    doc.push(row([name(g),part(id),...Object.keys(T.labels).map(rule=>hp(m[rule]))]))
  }
  doc.push('', '## 原间隔 · 牵索与旧双弩','',
    '牵索列另记收索次数和前排实际回拉次数。收索发生不等于产生回拉，回拉也不保证守住。','',
    ...header(['来敌与布防','部件','不集火','集火前排','集火后排','收索与回拉，按前三列顺序']))
  for (const g of groups) for (const id of ['none','anchor','tether']) {
    const items=['auto','front','back'].map(rule=>g.cells[2].byPart[id][rule])
    doc.push(row([name(g),part(id),...items.map(hp),id==='tether'?items.map(m=>m.result.tether+' / '+m.result.pullbacks).join('，'):'无']))
  }
  doc.push('', '撞角甲站位的牵索从集火前排的失守变为集火后排的剩余 9 点。锚箭两种集火都满耐久。撞角乙站位原间隔下，牵索与锚箭的集火偏好相反，但放宽 0.01 秒后牵索持平。该条未通过约定的相邻间隔检验。',
    '', '## 原手牌能否改走另一条路','',
    '每件取本次全部适用操作里的最高剩余星核。并列全部保留。这里没有补发手牌外的部件。','',
    ...header(['局号','来敌与布防','第一项','第二项','第三项','能守住的选项数']))
  for (const g of groups) for (const hand of g.cells[2].hands) {
    doc.push(row([hand.seed,name(g),...hand.cards.map(c=>part(c.id)+' '+fmt(c.hp)),hand.cards.filter(c=>c.hp>0).length]))
  }
  doc.push('', '## 新部件相对初始池的上限','',
    '每一行只比同条件下的最高剩余星核。初始池列从六件及其适用操作中取最好结果，列出能达到该结果的部件。这里允许替换为局外候选以检查解锁带来的差异，不能当作当局发牌。','',
    ...header(['来敌与布防','间隔变化','初始池最高','达到该值的旧部件','重力星井','牵索']))
  for (const g of groups) for (const {delta,best} of g.cells) {
    const winners=[...new Set(best.base.winners.map(w=>part(w.id)))]
    doc.push(row([name(g),offset(delta),fmt(best.base.hp),winners.join('、')||'无',fmt(best.star.hp),fmt(best.tether.hp)]))
  }
  doc.push('', ['star','tether'].map(id=>part(id)+'严格超过旧池最佳结果 '+cells.filter(c=>c.best[id].strict).length+' / '+cells.length+' 组').join('，')+'。本次可选操作里，旧部件已经可以保住满耐久。解锁可能改变操作，现有数据不足以证明它扩大了有效的战术空间。',
    '', '## 人工复试','',
    '先不看结果，局号 20、直接扩池、自由三选一、先翼后冲。首潮原位守住。选一种法阵后，对调双弩和抛石。第二潮比较见一只就施法后自然结束与半秒后主动释放。换另一法阵，交换两种操作的试玩顺序。最后允许玩家自行决定等几只、何时施法。','',
    '分别记录玩家是否看见了机会、能否在原速自行做到、为何改动、愿不愿意再试。记录使用暂停与机器提示的情况。原自动能满耐久时，主动操作是否仍有明确价值，需要玩家回答。未收到原话，判断待定。','')
  return doc.join('\n')
}
