'use strict'
module.exports=({D,K,O},data)=>{
  const lines=[],line=(text='')=>lines.push(text)
  const name=id=>K.parts[id].name, cards=ids=>ids.map(name).join('、')
  const cell=v=>v===null?'超时':v===0?'失守':String(v)
  const label={same:'候选未变',up:'留牌后更好',down:'留牌后更差',flat:'候选改变但结果相同',disjoint:'最佳塔位无交集'}
  line('# 留一件 · 眼前要拿的和以后想要的')
  line()
  line('2026-12-28。基线为 BEME `c4a1d46`，[先行约定](../keep-protocol.md)在 `f51a141`。仅为机器观测，待真人体验验收。')
  line()
  line('## 能否更常拿到两件目标')
  line()
  line('假定能到第二手。先见先拿锚箭或霜棺，同时出现则先拿锚箭。只有两件同手时才把霜棺留下。理论值枚举独立均匀的三选一。另按实际发牌器逐个核对局号 0 至 4095。换敌不改发牌，不将同局号两种敌序重复计数。选带六件用重力星井与牵索换下加固板和扩散弹。')
  line()
  line('| 牌池 | 理论自由 | 理论留牌 | 首手见目标 | 实际留牌 | 自由拿齐 | 留牌拿齐 | 多拿齐 |')
  line('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
  for (const s of data.supply) line('| '+[D.profiles[s.profile],O.percent(s.expectedFree),O.percent(s.expectedKeep),s.first,s.held,s.free,s.keep,s.added].join(' | ')+' |')
  line()
  line('多拿齐仅表示首手同时看到两件而原本第二手没有霜棺。牌本来会来时，留牌不改变其位置。没有估计真实玩家的选择或通关率。')
  line()
  line('## 牌变了，结果和布防变不变')
  line()
  line('初始六件，两个敌序分别核对局号 0 至 255。每局首手三件依次单独领取。前两潮始终原位、自动施法、无手动输入。第二潮守住才测试不留和分别留其余两件。每个留牌分支只与同首选、同星核、同来敌的不留分支对照。')
  line()
  line('末潮逐一测算三件候选的甲、乙两种布防。甲为双弩 5 号位、抛石台 10 号位。乙交换两塔。守住看剩余星核，全部失守按 0 计，超时单列。机器事后取最好结果。相同开局参数与星核的战斗复用结算，共 '+data.fights+' 场不同战斗，'+data.replays+' 场按实录逐帧复演并核对终态。')
  line()
  line('| 敌序 | 首选数 | 第二潮失守 | 第二潮超时 | 留牌分支 | 候选未变 | 更好 | 更差 | 改牌但持平 | 超时 | 最佳塔位无交集 |')
  line('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
  for (const g of data.groups) line('| '+[D.courses[g.course],g.tried,g.earlyLost,g.earlyTimeout,g.branches,g.same,g.up,g.down,g.flat,g.unknown,g.disjoint].join(' | ')+' |')
  line()
  line('最佳塔位无交集要求两边都能守住，在各自最优的所有牌中，一边只能用甲，另一边只能用乙。此列可与更好、更差或持平重合。不同分支共享同一个参照，不能据此估计玩家换位的频率。')
  line()
  line('## 可复查的首例')
  line()
  line('按局号、首手牌序、可留牌序取每类首例。同一分支命中多类时合并。输入下表组局码，分别选择不留与指定留牌。每格数字为最后一潮甲 / 乙的剩余星核。')
  for (const g of data.groups) {
    line()
    line('### '+D.courses[g.course])
    const groups=new Map()
    for (const [key,title] of Object.entries(label)) {
      const s=g.examples[key]
      if (!s) {line();line('未出现「'+title+'」。');continue}
      if (!groups.has(s)) groups.set(s,[])
      groups.get(s).push(title)
    }
    for (const [s,types] of groups) {
      line()
      line('**'+types.join('、')+'**　`'+s.code+'`　先拿'+name(s.first)+'，备选留'+name(s.kept)+'。进入末潮时星核 '+s.left+'。')
      line()
      line('| 分支 | 第一位 | 第二位 | 第三位 | 最好 | 最佳塔位 |')
      line('| --- | --- | --- | --- | ---: | --- |')
      for (const [key,t] of [['不留',s.a],['留牌',s.b]]) {
        const values=t.hand.map((id,i)=>name(id)+' '+cell(t.cells[i*2].value)+' / '+cell(t.cells[i*2+1].value))
        line('| '+[key,...values,cell(t.best),t.sides.join('、')||'无'].join(' | ')+' |')
      }
      const removed=s.a.hand.filter(id=>!s.b.hand.includes(id))
      line()
      line(removed.length?'被挤掉的是'+cards(removed)+'。':'自然发牌已有该件。')
    }
  }
  line()
  line('## 真人复试')
  line()
  line('先让玩家在第一手自行判断先拿什么、要不要留、愿意让出什么。下一手先听选择，再复查原本会来的三件。保留改主意、不留、失守和退出。若只为了多一次点击或总觉得非领不可，退回自由组。自动化结果不授权正式集成。')
  return lines.join('\n')+'\n'
}
