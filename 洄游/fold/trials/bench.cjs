'use strict'
// An explicit list of experimental inputs is deliberate. Adding a new preset
// or mechanism to the interactive range must not silently expand this study.
const fs = require('node:fs')
const path = require('node:path')
const {simulation} = require('./engine.cjs')
const {TrialKit:K,TrialStudy:S} = simulation()
const output = path.resolve(__dirname,'evidence/baseline.md')
const waves = ['dense','sparse','charge','air']
const span = n=>Math.round(n*100)/100

function survey() {
  const splits = [], grid = [], pilot = [], resource = []
  function split(wave,route,tune={},label=K.waves[wave].name) {
    const rows = S.measure(K.split({...K.fresh(wave),tune},route))
    splits.push({wave,route,label,rows,interaction:S.interaction(rows)})
  }
  function point(wave,tune) {
    const plan = {...K.fresh(wave),tune}
    const paired = S.deployment(plan)
    const losses = paired.rows.map(row=>row.result.leaks)
    const best = paired.delta.includes(null)?null:
      Math.min(losses[0],losses[1])-Math.min(losses[2],losses[3])
    return {wave,...tune,...paired,best}
  }
  for (const wave of waves) {
    const w = K.waves[wave]
    for (const route of ['ice','impact']) split(wave,route)
    for (const scale of [.875,1,1.125]) for (const offset of [0,.02]) {
      pilot.push(point(wave,{count:Math.round(w.count*scale),spacing:span(w.spacing+offset)}))
    }
    for (const scale of [1,1.25,1.5,1.75,2]) {
      const series = [-.02,0,.02].map(offset=>
        point(wave,{hp:Math.round(w.hp*scale),spacing:span(w.spacing+offset)}))
      const [lo,mid,hi] = series
      mid.lower = S.repeats(mid,lo)
      mid.higher = S.repeats(mid,hi)
      grid.push(...series)
    }
  }
  split('charge','impact',{ram:0},'撞角 · 无冲撞')
  split('charge','impact',{wallHP:1},'撞角 · 墙耐久 1')
  for (const per of [2,100]) {
    const rows = S.measure([[],['magnet'],['forge']].map(parts=>({...K.fresh('salvage',parts),tune:{per}})))
    resource.push({per,rows})
  }
  return {splits,pilot,grid,resource}
}

const choices = {ice:'锚箭 / 霜棺',impact:'寄雷 / 弹墙'}
const origin = {mortar:'抛石',rail:'双弩',impact:'落地',collision:'碰撞',shard:'碎冰',sticky:'寄雷',other:'未明'}
const row = fields => '| '+fields.join(' | ')+' |'
const item = (plan,sep=' + ')=>plan.parts.map(id=>K.parts[id].name).join(sep)||'原型'
const sign = n=>n===null?'—':n>0?'+'+n:String(n)
const time = e=>e?(e.frame/60).toFixed(2)+' s':'—'
const leaks = rows=>rows.map(({result:r})=>r.status==='finished'?r.leaks:'超时').join(' / ')
const rounded = n=>Math.round(n*10)/10
function render({splits,pilot,grid,resource}) {
  const all = [...splits,...pilot,...grid,...resource].flatMap(g=>g.rows)
  const complete = grid.filter(r=>r.best!==null)
  const mid = grid.filter(r=>'lower' in r)
  const a = complete.filter(r=>r.best<0).length, b = complete.filter(r=>r.best>0).length
  const lines = [
    '# 折阵试炼场 · 第一轮机器观测',
    '',
    '**待人工试玩。** 以下为相同输入下的确定性战斗结果。没有真人样本，不能推算玩家胜率或体验偏好。正式集成未批准。',
    '',
    '基线为 BEME 的 `599d0db`。从 `洄游/fold` 执行 `node trials/bench.cjs --check` 复核本表。使用 `--json` 可导出每行配置、终态和首次事件。假设和筛选办法见[试炼场约定](../README.md)。',
    '',
    '双弩一级、抛石一级、折墙二级，共 17 零件。甲为双弩 5 号、抛石 10 号，乙为互换。无随机发牌和手动输入，每秒 60 帧。主动法阵按原逻辑自动释放。每场最多 10,800 帧。',
    '',
    '共执行 '+all.length+' 场，含重复基线。超时 '+all.filter(r=>r.result.status==='timeout').length+' 场。超时不计入交互和布防结论。零漏伤仍需查看墙况、敌人逃脱和实际触发。',
    '',
    '## 拆件与反例',
    '',
    '四列顺序为原型、第一件、第二件、合用。交互差值等于两件各自的漏伤之和，减去合用和原型的漏伤。正值不保证合用最优，负值也可能受到零漏伤下限影响。',
    '',
    '| 遭遇 | 部件 | 四组漏伤 | 交互差值 | 合用逃脱 | 合用剩余墙 |',
    '| --- | --- | --- | ---: | ---: | ---: |',
  ]
  for (const g of splits) {
    const b = g.rows[3].result
    lines.push(row([g.label,choices[g.route],leaks(g.rows),sign(g.interaction),b.escaped,rounded(b.wall)]))
  }
  lines.push('','### 结算和触发明细','',
    '护冰统计锚箭命中已冻结目标的次数。冰列为护冰 / 破冰 / 同帧连爆峰值 / 抛石爆风命中。雷列为挂上 / 引爆 / 爆炸命中。回弹列为弹墙触发 / 全部滑动碰撞。空中逃脱单列。','',
    '| 遭遇 | 方案 | 漏伤 | 逃脱 / 其中空中 | 墙 | 秒 | 在场 / 待出 | 冰 | 首次破冰 | 雷 | 回弹 |',
    '| --- | --- | ---: | --- | ---: | ---: | --- | --- | --- | --- | --- |')
  for (const group of splits) for (const {plan,result:r,first} of group.rows) {
    if (group.route==='impact' && !plan.parts.length && !Object.keys(plan.tune).length) continue
    lines.push(row([group.label,item(plan),r.leaks,r.escaped+' / '+r.airEscaped,rounded(r.wall),r.seconds.toFixed(2),
      r.alive+' / '+r.queued,[r.protect,r.shatters,r.chain,r.blastHits].join(' / '),
      first.crack?time(first.crack)+' '+(origin[first.crack.source]||'未明'):'—',
      [r.planted,r.triggered,r.hits].join(' / '),r.spring+' / '+r.collisions]))
  }
  lines.push('','## 同一遭遇内交换布防','',
    '先看甲漏伤减乙漏伤。负数偏向甲，正数偏向乙，两条路线同时异号才算该格反转。只有中间行和相邻间隔方向一致才计复现。最优差为两路线各自较小漏伤之差，负数表示锚箭配霜棺漏伤更少。','',
    '探索的 '+pilot.length+' 格中有 '+pilot.filter(r=>r.reversal).length+' 格反转。固定数量的 '+grid.length+' 格中有 '+grid.filter(r=>r.reversal).length+' 格反转。'+
    mid.length+' 个原间隔中，至少一侧复现 '+mid.filter(r=>r.lower||r.higher).length+' 个，两侧复现 '+mid.filter(r=>r.lower&&r.higher).length+' 个。','',
    '比较各自较好布防。锚箭配霜棺漏伤更少 '+a+' 格，寄雷配弹墙更少 '+b+' 格，持平 '+(complete.length-a-b)+' 格。','',
    '| 遭遇 | 主力生命 | 间隔 | 锚霜甲 / 乙 | 寄弹甲 / 乙 | 两个布防差 | 最优差 | 反转 | 原间隔复核 |',
    '| --- | ---: | ---: | --- | --- | --- | ---: | --- | --- |')
  for (const g of grid) {
    const status = !('lower' in g)?'—':!g.reversal?'无反转':g.lower&&g.higher?'两侧':g.lower?'缩短侧':g.higher?'延长侧':'未复现'
    lines.push(row([K.waves[g.wave].name,g.hp,g.spacing.toFixed(2),leaks(g.rows.slice(0,2)),leaks(g.rows.slice(2)),
      g.delta.map(sign).join(' / '),sign(g.best),g.reversal?'是':'否',status]))
  }
  lines.push('','### 探索记录','',
    '下表完整保留初筛，包含未复现和不满足条件的样本。与上表重叠的输入不计作独立证据。','',
    '| 遭遇 | 数量 | 间隔 | 锚霜甲 / 乙 | 寄弹甲 / 乙 | 两个布防差 | 反转 |',
    '| --- | ---: | ---: | --- | --- | --- | --- |')
  for (const g of pilot) lines.push(row([K.waves[g.wave].name,g.count,g.spacing.toFixed(2),leaks(g.rows.slice(0,2)),
    leaks(g.rows.slice(2)),g.delta.map(sign).join(' / '),g.reversal?'是':'否']))
  lines.push('','## 回收井的互斥选择','',
    '三组都启用固定在 11 号位的一级回收井。每 5 只中有一只滚筒。花费 100 是资源不足对照。通过井心指重甲首次到达桥中线的只数。拉回和修补会改变后续击杀位置，获得的残片也可能随之改变。','',
    '| 消耗门槛 | 方案 | 获得 / 花费 / 剩余 | 磁吸次数 | 修复耐久 | 通过井心 | 剩余墙 | 漏伤 |',
    '| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: |')
  for (const group of resource) for (const {plan,result:r} of group.rows) {
    lines.push(row([group.per,item(plan),[r.found,r.spent,r.found-r.spent].join(' / '),r.magnet,
      rounded(r.repair),r.heavyPassed,rounded(r.wall),r.leaks]))
  }
  return lines.join('\n')+'\n'
}

if (require.main===module) {
  const mode = process.argv[2]
  const data = survey()
  if (mode==='--json') process.stdout.write(JSON.stringify(data)+'\n')
  else if (mode==='--write') {
    fs.mkdirSync(path.dirname(output),{recursive:true})
    fs.writeFileSync(output,render(data))
    console.log('已写入',output)
  } else if (mode==='--check') {
    if (fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n')!==render(data)) throw Error('结果不同，请检查变量及战斗版本')
    console.log('第一轮机器观测复跑一致')
  } else process.stdout.write(render(data))
}
module.exports = {survey,render,output}
