'use strict'
// Keep unlimited-core range results separate from a real journey. Both use
// the same combat code as the playable page, with no manual inputs.
const fs=require('node:fs'), path=require('node:path')
const {TrialHeroes:H,TrialKit:K,TrialStudy:S,TrialRun:R,TrialSetupCode:C,TrialGrowth:G,Heroes}=require('./engine.cjs').simulation()
const output=path.join(__dirname,'evidence','heroes.md')
const play=j=>G.settle(j,R.finish(G.begin(j)))
function measure(row,id) {
  const {status,leaks,hero}=row.result
  if (status!=='finished') throw Error('构筑测算未结束')
  const key=K.parts[id].skill
  return {id,leaks,starts:hero.starts[key],casts:hero.casts[key]}
}
function firstHand(hero) {
  const code='F2-4-C'+(hero?'S':'F')+'5-'+(hero||'none').toUpperCase()
  const start=G.create(C.decode(code))
  const j=play(hero?G.rally(start,0,5):start)
  const hand=G.hand(j).map(id=>{
    const p=G.pick(j,id)
    return {id,sides:[p,G.swap(p)].map(d=>G.core(play(d)))}
  })
  return {hero,code,hand}
}
function route(code,picks) {
  let j=G.create(C.decode(code))
  for (const id of picks) j=G.pick(play(j),id)
  j=play(j)
  return {code,picks,cores:j.rounds.map(r=>r.result.coreLeft),phase:G.phase(j),core:G.core(j)}
}
function study() {
  const totals={less:0,same:0,more:0,silent:0}
  const waves=['dense','charge','air','escort','siege'].map(wave=>{
    const rows=S.lineup(K.fresh(wave)).map(({plan,result})=>{
      const {hero}=plan, {leaks}=result
      if (result.status!=='finished') throw Error('对照未完成')
      const cards=H.list(hero).map(id=>{
        const card=measure(S.evaluate(K.equip(plan,id)),id)
        totals[card.leaks<leaks?'less':card.leaks===leaks?'same':'more']++
        if (!card.casts) totals.silent++
        return card
      })
      return {hero,leaks,cards}
    })
    return {wave,rows}
  })
  const posts=[-2,0,2].flatMap(center=>[-.25,0,.25].map(offset=>{
    const x=center+offset, id='skill_finish'
    const [withCard,without]=S.removal(K.rally(K.withHero(K.fresh('charge',[id]),'ranger'),x,5))
    return {x,withCard:measure(withCard,id),without:measure(without,id)}
  }))
  const first=['',...Heroes.ids].map(firstHand)
  const routes=[
    route('F2-4-CS5-MAGE',['skill_nova','skill_vortex','skill_prism','magnet']),
    route('F2-4-AS5-SMITH',['skill_repair','skill_overdrive','skill_swarm','magnet']),
    route('F2-4-CF5-NONE',['spring']),
  ]
  return {waves,totals,posts,first,routes}
}
function report({waves,totals,posts,first,routes}) {
  const lines=[], line=(s='')=>lines.push(s)
  const row=cells=>line('| '+cells.join(' | ')+' |')
  const table=cells=>{row(cells);row(cells.map(()=>'---'))}
  const name=id=>K.parts[id].name
  const detail=card=>card.leaks+'（'+card.starts+' / '+card.casts+'）'
  line('# 英雄和专精 · 第九轮机器观测')
  line()
  line('基线为 BEME `30f4044`。见[体验目标与保留清单](../heroes-protocol.md)。在洄游/fold 运行 `node trials/heroes-study.cjs --check` 可复算。真人反馈与决定待补，不能据此批准正式集成。')
  line()
  line('## 同场换人')
  line()
  line('构筑实验室的默认参数，双弩 5 号位、抛石台 10 号位、无强化、无手动操作，英雄都站在（0，5）。下表为全场漏伤。测算会继续到清场，漏伤可以超过成长局的星核上限。')
  line()
  table(['来敌',...waves[0].rows.map(r=>H.name(r.hero))])
  for (const {wave,rows} of waves) row([K.waves[wave].name,...rows.map(r=>r.leaks)])
  line()
  line('## 只装一张专精')
  line()
  line('每位英雄三张，五种来敌，合计 105 次单张对照。相对同人同场不带牌，漏伤减少 '+totals.less+' 次，持平 '+totals.same+' 次，增加 '+totals.more+' 次。其中对应技能一次也没有放出的有 '+totals.silent+' 次。持平不等于出手过程相同，放出也不保证命中。')
  line()
  line('每格为漏伤（起手次数 / 出手次数）。各列来敌与上表一一对应。')
  line()
  table(['英雄','单张专精',...waves.map(s=>K.waves[s.wave].name)])
  for (const [i,{hero,cards}] of waves[0].rows.entries()) {
    for (const [j,{id}] of cards.entries()) row([H.name(hero),name(id),...waves.map(s=>detail(s.rows[i].cards[j]))])
  }
  line()
  line('## 驻点会不会改变同一张牌的结果')
  line()
  line('探索样本。南翎对撞角冲锋，驻点纵坐标为 5，每行仅装卸「破阵追命」。括号里记录追命的起手和出手。正差值表示装牌后漏得更多。可在构筑的「对照表 → 逐件卸下」复查。')
  line()
  table(['驻点横坐标','无专精','破阵追命','漏伤差'])
  for (const {x,withCard,without} of posts) row([x,detail(without),detail(withCard),withCard.leaks-without.leaks])
  line()
  line('## 真实首手与布防')
  line()
  line('局号 4，先冲后翼，五潮。全部从星核 18、原塔位开始，英雄驻点（0，5），首潮都守住 18。每张牌独立领取，数字为第二潮结束的剩余星核，依次为原位 / 交换两塔。七人使用专精保留，空位用自由三选一。牌面不同，不能把差异只算给英雄。')
  line()
  table(['英雄','组局码','左','中','右'])
  for (const {hero,code,hand} of first) row([H.name(hero),'`'+code+'`',...hand.map(c=>name(c.id)+' '+c.sides.join(' / '))])
  line()
  line('## 让五潮实际结算')
  line()
  line('以下都用该英雄的默认驻点，保留原塔位与自动施法，全程无手动输入。逐手只能领实际发出的牌。选例包含提前失守和全程无漏伤，未穷举路径，不能推算玩家胜率。')
  line()
  table(['组局码','依次领取','逐潮剩余星核','结局'])
  for (const r of routes) row(['`'+r.code+'`',r.picks.map(name).join('、'),r.cores.join(' → '),({won:'守成',lost:'失守',timeout:'超时'})[r.phase]])
  line()
  line('## 真人复试仍需回答')
  line()
  line('先让试玩者自己选英雄、选牌和布防，不预告表中结果。听他解释想让哪招打中谁，再查实录。换位后还会拿同一张吗？第四、五潮有没有产生新的取舍？若自动就能清场，记录哪些选择可以完全忽略。若带牌反而多漏，记录玩家能否在出手或命中时发现原因。')
  return lines.join('\n')+'\n'
}
if (require.main===module) {
  const data=study(), text=report(data)
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(output,'utf8').replaceAll('\r\n','\n')!==text) throw Error('英雄观测与当前实现不符')
  } else fs.writeFileSync(output,text)
  console.log(output,data.totals)
}
module.exports={study,report,output}
