'use strict'
// Each cell represents a separate run. Never infer prevented damage from
// the number of times a part's signal appeared.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {TrialKit:K,TrialRun:R,TrialSupply:D,TrialTrace:H}=require('./engine.cjs').simulation()
const output=path.join(__dirname,'evidence/trace.md')
function results() {
  const groups=[]
  for (const wave of ['dense','sparse','charge','air','salvage']) {
    const options=wave==='salvage'?[null,'magnet','forge']:[null,...D.all,'sticky']
    for (const id of options) {
      const base=K.fresh(wave,id?[id]:[])
      const variants=['甲','乙'].map(side=>{
        const plan=side==='甲'?base:K.swap(base)
        const r=R.finish(R.create(plan))
        return {side,plan,result:R.outcome(r),rows:H.read(r),events:r.events}
      })
      groups.push({wave,id,variants})
    }
  }
  return groups
}
function report(groups) {
  const metric=(wave,id,key)=>groups.find(g=>g.wave===wave && g.id===id).variants[0]
    .rows[0].metrics.find(m=>m.key===key)
  const event=(id,key)=>metric('charge',id,key)
  const lines=['# 第五轮 · 强化实录和触发时刻','',
    '2026-12-28　机器观测，待人工试玩。见[预先约定](../trace-protocol.md)。试炼场版本为 BEME 63c4813。','',
    '从游戏根运行 `node test/trials-trace.cjs`，在独立加载的原战斗与观察版之间逐帧核对敌人位置、血量、折墙、统计和结束结果。运行 `node trials/trace-study.cjs --json` 可取得这批配置和相应事件。`node test/trials-trace-play.cjs` 在离线 Chrome 检查选择、定位与返回。','',
    '## 哪些现象值得回看','',
    '- 撞角甲位的牵索首次收索在第 '+event('tether','tether').at+' 帧，到第 '+event('tether','pullback').at+' 帧才观测到前排位移超过 0.25 格。共收索 '+event('tether','tether').n+' 次，实际回拉 '+event('tether','pullback').n+' 次。回拉本身不保证守住。',
    '- 扩散弹在撞角甲位观测到 '+event('shock','fringe').n+' 次外圈命中，浮翼混编甲位 '+metric('air','shock','fringe').n+' 次。只统计石弹发射时半径最外侧 0.45 格。范围和推力可能同时影响结果。',
    '- 加固板看存活中的低耐久区间。直接从 55 点以上掉到零不计入。追星矢看仰射出手。没有发生此类事件也不能断定没有收益。',
    '- 星井本批未主动落星。自然坠落按释放次数计，和受影响的敌人数分开。主动释放和原自动的结果另见[出手对照](timing.md)。','',
    '## 同条件单件实录','',
    '全部 '+groups.length*2+' 场均为自由对照场，按各遭遇默认参数、原自动、无额外输入。甲为双弩 5 号、抛石 10 号，乙为互换。回收遭遇只更换资源井。先列漏伤，右侧为各事件的次数与首次发生帧。0 表示未触发，原型没有对应的强化计数。','',
    '| 来敌 | 部件 | 漏伤 甲 / 乙 | 甲 · 次数（首次帧） | 乙 · 次数（首次帧） |',
    '| --- | --- | --- | --- | --- |']
  const value=v=>v.rows.flatMap(r=>r.metrics.map(m=>m.label+' '+m.n+(m.at===null?'':'（'+m.at+'）'))).join('、')||'—'
  for (const {id,wave,variants} of groups) {
    lines.push('| '+[K.waves[wave].name,id?K.parts[id].name:'原型',variants.map(v=>v.result.leaks).join(' / '),
      ...variants.map(value)].join(' | ')+' |')
  }
  lines.push('','## 下一步','',
    '先询问刚领的部件改变了什么，再打开强化实录，定位一次真实触发或未触发的例子。记录原话、是否改选或换位，以及哪一条提示让人误判。若数字让人只追次数，就把它留作调试信息。','',
    '**决定待定。** 实录只还原已发生的事实。未在正式关卡增加提示，也未把次数换算成奖励、排名或验收结论。','')
  return lines.join('\n')
}
if (require.main===module) {
  const groups=results()
  if (process.argv.includes('--json')) process.stdout.write(JSON.stringify(groups)+'\n')
  else {
    const doc=report(groups)
    if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n'),doc)
    else fs.writeFileSync(output,doc)
    console.log('强化实录 · '+2*groups.length+' 场',output)
  }
}
module.exports={output,results,report}
