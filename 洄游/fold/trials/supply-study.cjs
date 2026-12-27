'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {TrialSupply:D,TrialOdds:O,TrialKit:K}=require('./engine.cjs').simulation()
const output=path.join(__dirname,'evidence/supply.md')
const pair=['anchor','frost']
const profiles={
  starter:D.defaults(),
  expanded:{...D.defaults(),profile:'expanded'},
  packed:{...D.defaults(),profile:'packed',pack:['anchor','frost','spring','flare','star','tether']},
}
// Apply the declared policy directly to the real dealer. Combat never runs.
function sample(options,firstSeed,count,ordered) {
  if (!Number.isInteger(count) || count<1 || !Number.isInteger(firstSeed) || firstSeed<0 ||
    firstSeed+count>2**32 || !D.valid(options) || typeof ordered!=='boolean') throw Error('无效发牌样本')
  const o=structuredClone(options)
  const result={count,first:0,complete:0,rerollFirst:0,rerollSecond:0}
  const pick=hand=>hand.includes('anchor')?'anchor':!ordered && hand.includes('frost')?'frost':null
  for (o.seed=firstSeed;o.seed<firstSeed+count;o.seed++) {
    let swap=o.supply==='reroll'
    let part=pick(D.draw(o,[]))
    if (!part && swap) {
      part=pick(D.draw(o,[],true))
      result.rerollFirst++
      swap=false
    }
    if (!part) continue
    result.first++
    const other=part==='anchor'?'frost':'anchor'
    let found=D.draw(o,[part]).includes(other)
    if (!found && swap) {
      found=D.draw(o,[part],true).includes(other)
      result.rerollSecond++
    }
    if (found) result.complete++
  }
  return result
}
function rows() {
  const result=[]
  for (const ordered of [false,true]) for (const base of Object.values(profiles)) {
    for (const supply of Object.keys(D.supplies)) {
      const o={...base,supply}
      result.push({o,ordered,theory:O.measure(o,pair,ordered),actual:sample(o,0,65536,ordered)})
    }
  }
  return result
}
const percent=O.percent
function report(cases) {
  const lines=['# 供给对照 · 两次选择能否拿齐锚箭与霜棺',
    '', '输入冻结于 BEME `61a5034`。运行 `node trials/supply-study.cjs --check` 从发牌器复算本页。仅考察发牌，假定两次选择均能到达。**待人工试玩**，不可用来估算实际胜率或玩家行为。',
    '', '## 固定策略',
    '',
    '- 任意顺序时，先看到哪件就取哪件，同时出现时优先锚箭。另测严格先锚箭后霜棺。第二手只追剩下那件。只有看不见当前目标才换牌，第一手用掉后第二手不能再换。没有追到首件即退出这次追牌计数。',
    '- 每手三件不重复，第二手排除已取项与同槽项。引导模式只在第二手生效，按该件的首个合法关联项保留一席。换牌先用未出现项补满，不足才从原手中随机补。选带样例去掉加固板与扩散弹，加入重力星井和牵索。',
    '- 规则列按均匀独立的洗牌模型逐手枚举。首件一列含首手换牌。补齐一列的分母是已获得首件的分支。两次拿齐的分母为全部起局。先后顺序不同的分支按实际权重合并。',
    '- 局号列以程序真实发牌为准，每行复用固定的 0 至 65,535 号。换牌栏分别记录第一手和第二手实际使用的次数。每行是同一批局号的配对比较，不能把各行相加当独立样本。',
  ]
  for (const ordered of [false,true]) {
    lines.push('',ordered?'## 先锚箭再霜棺':'## 任意顺序','',
      '| 牌池 | 供给 | 首件 | 补齐条件机会 | 两次拿齐 | 局号首件数 | 局号拿齐数 / 65,536 | 局号拿齐占比 | 换牌次数（一 / 二） |',
      '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
    for (const {o,theory:t,actual:a} of cases.filter(r=>r.ordered===ordered)) {
      lines.push('| '+[D.profiles[o.profile],D.supplies[o.supply],percent(t.first),percent(t.second),percent(t.complete),
        a.first,a.complete,percent(a.complete/a.count),a.rerollFirst+' / '+a.rerollSecond].join(' | ')+' |')
    }
  }
  lines.push('', '## 每一种选带六件 · 任意顺序下的规则计算', '',
    '| 移出哪两件 | 锚箭后可发数 | 霜棺后可发数 | 自由 | 关联 | 一次换牌 |',
    '| --- | ---: | ---: | ---: | ---: | ---: |')
  let missing=0
  for (const pack of O.hands(D.all,6)) {
    const removed=D.all.filter(k=>!pack.includes(k)).map(id=>K.parts[id].name)
    const o={...profiles.packed,pack}
    const free=O.measure(o,pair)
    if (free.reason) missing++
    const sizes=pair.map(id=>pack.includes(id)?D.eligible(o,[id]).length:'缺此件')
    const chances=Object.keys(D.supplies).map(supply=>percent(O.measure({...o,supply},pair).complete))
    lines.push('| '+[removed.join('、'),...sizes,...chances].join(' | ')+' |')
  }
  const fixed=cases.filter(c=>!c.ordered && c.o.supply==='free').map(c=>percent(c.theory.complete))
  lines.push('', '## 如何解读', '',
    '自由三选一时，初始、直接扩池、指定选带的规则结果依次为 '+fixed.join('、')+'。直接扩池让旧路线更难凑齐。指定选带保留了两个目标和各自的同槽替代件，第二手可发数由五变四，反而更容易补齐。八选六共有 28 种，移走目标的 '+missing+' 种无论如何发牌都拿不齐。',
    '', '保留关联项只影响第二手，第一手仍可能错过目标。这里锚箭和霜棺互为首选关联，其他组合可能被引导挤出。换牌用在第一手后，第二手就无法再换。是否因此少了临场转向，要用同一手牌、不同来敌和玩家实操复核。',
    '', '**研发决定**　保留三种供给对照，不默认奖励任何指定配方。优先检查只取一件和完全转向是否仍能存活。无人工结论，未批准正式集成。','')
  return lines.join('\n')
}
if (require.main===module) {
  const doc=report(rows())
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n')!==doc) throw Error('供给报告已变化')
  } else fs.writeFileSync(output,doc)
  console.log('供给 · 18 组局号复验，28 种选带组合，已核对 '+output)
}
module.exports={profiles,rows,report,sample,output}
