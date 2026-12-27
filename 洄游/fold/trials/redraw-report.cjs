'use strict'
module.exports=({D,K,policies,contrasts},data)=>{
  const lines=[], line=s=>lines.push(s??'')
  const name=id=>K.parts[id].name
  const cards=ids=>ids.map(name).join('、')
  const scope=g=>D.profiles[g.profile]+' · '+D.courses[g.course]
  const dirs=row=>[row.better,row.equal,row.worse,row.unknown].join(' / ')
  const score=r=>r.status==='won'?String(r.left):r.status==='lost'?'失守':'超时'
  const keys=Object.keys(policies)
  const total=data.groups.reduce((a,b)=>a+b.count,0)
  line('# 全局一次换牌 · 现在解围，还是留给下一潮')
  line()
  line('2026-12-28。基线为 BEME `ff4108a`。[先行约定](../redraw-protocol.md)在 `eff9229`。仅为机器观测，待真人试玩。')
  line()
  line('每组从原位、18 点星核开始。第一潮无操作。每次只比较当前三件在甲乙两种位置守下一潮的结果。守住优先，再看剩余星核，同分时优先不挪塔，最后按手牌从左到右。另把最后一步改为从右到左复核。甲为双弩 5 号位、抛石 10 号位，乙互换。自动施法。')
  line()
  line('三种池子各走两种敌序，局号均为 0 至 4095。选带六件用星井与牵索换下加固板与扩散弹。共 '+total+' 组开局，每组四种换牌时机和两种同分顺序。按实际开局耐久和完整战斗计划共计算 '+data.fights+' 种不同战斗，逐一按记录重放核对终态。相同战斗反复使用，不当作独立玩家或独立试打。')
  line()
  line('**如何读这份对照**　不用、先换、后换分别指始终不换、首手一定换、到第二手才换。有损再换在首次发现当手六种选法都要受损时才换。脚本能测眼前一潮，不能预看换后手牌或未来战斗。失守立刻停止。两边均失守视为相同，任一超时单列。')
  line()
  line('## 先看可实际输入的例子')
  line()
  line('先用组局码独立试玩，再查下面的过程。选样只在局号 0 至 255 中按约定次序取首例。多个条件落在同一局时合并展示。')
  const labels={early:'先换占优且布防改变',late:'后换占优且布防改变',rescue:'有损再换的终局更差'}
  const unique=new Map()
  for (const key of Object.keys(labels)) {
    const example=data.examples[key]
    if (!example) {line();line('未找到'+labels[key]+'的例子。');continue}
    if (!unique.has(example.code)) unique.set(example.code,{example,reasons:[]})
    unique.get(example.code).reasons.push(labels[key])
  }
  for (const {example,reasons} of unique.values()) {
    line()
    line('### `'+example.code+'` · '+reasons.join('，'))
    line()
    line('| 做法 | 第一手与第二潮 | 第二手与末潮 | 最后星核 |')
    line('| --- | --- | --- | ---: |')
    for (const id of keys) {
      const row=example.paths[id]
      const turn=t=>t?cards(t.old)+(t.spent?' → 换成'+cards(t.hand):'')+
        '<br>取'+name(t.id)+' · '+t.side+' · 剩 '+t.left:'未抵达'
      line('| '+policies[id]+' | '+turn(row.turns[0])+' | '+turn(row.turns[1])+' | '+score(row)+' |')
    }
  }
  line()
  line('## 两种时机的结果能否跨过平手顺序的变化')
  line()
  line('表中四项依次为先换比后换好、相同、差、不可判。最后两列只计两种同分顺序下方向一致，而且两次都在双方实际经历过的同一潮改变了塔位的局号。未打到的潮次不计布防差异。同一个局号在两种顺序中只计一次。')
  for (const start of [0,256]) {
    const groups=data.groups.filter(g=>g.start===start)
    line()
    line(start?'### 局号 256 至 4095 · 每行 3840 组':'### 局号 0 至 255 · 每行 256 组')
    line()
    line('| 条件 | 左起 | 右起 | 先换占优且换位 | 后换占优且换位 |')
    line('| --- | --- | --- | ---: | ---: |')
    for (const g of groups) line('| '+[scope(g),dirs(g.left.pairs.when),dirs(g.right.pairs.when),g.stable.early,g.stable.late].join(' | ')+' |')
    const both=groups.filter(g=>g.stable.early && g.stable.late).length
    line()
    line('在 '+groups.length+' 组池子与敌序中，有 '+both+' 组同时出现两种方向。这只说明给定的时机和当手取法有不同后果。首选改变后，后续可发池、持有件和入场星核都可能改变，不可归为某一个部件的净效果。')
  }
  line()
  line('## 有损再换相对不用，眼前和整局是否一致')
  line()
  line('只取局号 256 至 4095，平手从左起。眼前四项只统计真正花掉换牌的组，分别计减少损失、相同、增加损失和不可判。整局四项与不用比较，包含未换的组。两列分母不同。')
  line()
  line('| 条件 | 实际换牌组 | 眼前好 / 同 / 差 / 未知 | 整局好 / 同 / 差 / 未知 |')
  line('| --- | ---: | --- | --- |')
  for (const g of data.groups.filter(g=>g.start)) {
    line('| '+[scope(g),g.count-g.left.runs.rescue.spent[0],dirs(g.left.rescue),dirs(g.left.pairs.rescue)].join(' | ')+' |')
  }
  line()
  line('先看当前一手能否避免受损，会忽略留下哪种强化进入第三潮。即使眼前损失减少，也要对照实际终局和不换的结果。若两边都能守住，再问玩家是否在意这点耐久、是否更愿意继续。')
  line()
  line('## 分组原始计数')
  line()
  line('整局列为守住、失守、超时。保满指通关时仍有 18 点。重复数列只计实际换牌，按 0、1、2、3 件与原手相同分列。差异列依次为比不用好、同、差、未知。异位只统计终局有优劣且在共同潮次出现站位差异的局号。')
  for (const start of [0,256]) for (const order of ['left','right']) {
    line()
    line('### '+(start?'复查区间 256 至 4095':'首例区间 0 至 255')+' · 同分从'+(order==='left'?'左':'右')+'起')
    line()
    line('| 条件 | 做法 | 守住 / 失守 / 超时 | 保满 | 未换 / 首手 / 第二手 | 重复数 0 / 1 / 2 / 3 | 相对不用 | 异位 |')
    line('| --- | --- | --- | ---: | --- | --- | --- | ---: |')
    for (const g of data.groups.filter(g=>g.start===start)) {
      const s=g[order]
      for (const id of keys) {
        const r=s.runs[id], pair=s.pairs[id]
        line('| '+[scope(g),policies[id],[r.won,r.lost,r.timeout].join(' / '),r.full,r.spent.join(' / '),
          r.repeat.join(' / '),pair?dirs(pair):'—',pair?.changed??'—'].join(' | ')+' |')
      }
    }
  }
  line()
  line('## 复验与决定')
  line()
  line('在 `洄游/fold` 运行 `node trials/redraw-study.cjs --check` 重算并检查本文，`--json` 输出分组、首例与它们的实际存档。运行 `node test/trials-redraw-report.cjs` 再用已有成长对照表交叉验证。')
  line()
  line('**决定待定**　保留正反例供人工复试。确认玩家看懂放弃的选择、能描述预期和实际结果后，再判断是否保留这条规则。没有观察到玩家偏好，不据此改变正式奖励或平衡。')
  return lines.join('\n')+'\n'
}
