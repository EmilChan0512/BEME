'use strict'
// A specialization changes the original skill's inputs. The selector, cast,
// interruptions, cooldowns, effects and damage accounting still belong to Heroes.
const TrialHeroes=(()=>{
  const changes={
    nova:['群星骤雨','3 只起手','三只即可起手，星落从五颗增至七颗。小群来敌可能提前用掉大招。',{min:3,count:7}],
    vortex:['广域引星','+0.9 格','聚群半径扩大到 3.7 格，牵引速度升至 13。能拉拢更远的后队。',{radius:3.7,pull:13}],
    prism:['七重折光','7 次','折光最多命中七只，跳跃半径扩大到 3.3 格。',{count:7,radius:3.3}],
    brace:['临危列盾','护盾 175','生命低于或等于一半才列盾，护盾由 95 提高到 175。',{limit:50,shield:175}],
    bash:['长驱拒马','冲量 23','反撞冲量升至 23，冷却减至 2.3 秒。地面重甲或冲锋者近身时触发。',{push:23,cooldown:2.3}],
    quake:['震地崩山','2 只起手','两只地敌近身即可起手，震飞半径扩大到 3.2 格。',{min:2,radius:3.2}],
    net:['捕风缚翼','定身 2.5 秒','浮翼和移速至少 2.5 的目标都可缚住，定身延长至 2.5 秒。',{speed:2.5,time:2.5}],
    finish:['破阵追命','80% 以下','生命不高于 80% 就射击，伤害升至 109。只有击杀才能快速再射。',{limit:80,power:109}],
    pierce:['阔羽贯日','半宽 1.5 格','贯穿半宽拓至 1.5 格，前摇减至 0.2 秒。重新选驻点让更多敌人排成一线。',{width:1.5,cast:.2}],
    shatter:['雪崩','半径 3.5 格','碎雪波及半径扩大到 3.5 格，冷却减至 2.2 秒。仍须存在冰封目标。',{radius:3.5,cooldown:2.2}],
    winter:['永夜霜域','持续 4 秒','两只成群即可布下白夜，霜域持续四秒。每只敌人只冻结一次。',{min:2,time:4}],
    lance:['封脉冰棘','冰封 2 秒','冰棘冻结两秒，冷却减至 2.6 秒。可为碎雪保留目标。',{freeze:2,cooldown:2.6}],
    repair:['隔阵铸补','半径 8 格','铸补覆盖八格，墙损至 95% 即可修复。墙倒后无效。',{radius:8,limit:95}],
    overdrive:['远程超频','半径 7.5 格','超频半径扩大到 7.5 格，持续时间增至五秒。出手时锁定圈内开火塔。',{radius:7.5,time:5}],
    swarm:['五蜂齐鸣','5 架','鸣蜂由三架增到五架，攻击间隔减至 0.55 秒。蜂群守在出手地点。',{count:5,gap:.55}],
    cull:['抢先收刃','75% 以下','敌人生命不高于 75% 就能突袭，伤害升至 106。若没有击杀就按原冷却等待。',{limit:75,power:106}],
    dance:['满月旋刃','半径 3.2 格','旋刃的选群和环斩半径扩大到 3.2 格，前摇减到 0.12 秒。',{radius:3.2,cast:.12}],
    wound:['深痕割脉','流血 5 秒','割脉流血延长到五秒，每秒 24 点。同一目标带伤时不会重复施放。',{time:5,bleed:24}],
    verdict:['越界天裁','警戒线 0','敌人越过桥心或墙耐久不高于 90% 即可拔剑。天裁前摇缩至 0.35 秒。',{line:0,limit:90,cast:.35}],
    seal:['灼痕烙印','塔伤 +110%','烙印持续六秒，塔对该目标增伤 110%。可集火标记目标。',{time:6,vulnerable:110}],
    vow:['封路禁行','定身 2.2 秒','禁行警戒线前移至 −1.5 格，定住目标及周围敌人 2.2 秒。',{line:-1.5,time:2.2}],
  }
  const cards={}
  for (const hero of Heroes.ids) for (const [key,skill] of Object.entries(Heroes.book[hero].skills)) {
    const [name,amount,note,effect]=changes[key], id='skill_'+key
    cards[id]={slot:id,hero,skill:key,name,amount,effect,detail:skill.name+' · '+note}
  }
  const list=id=>Object.keys(cards).filter(k=>cards[k].hero===id)
  const validId=id=>id==='' || Heroes.ids.includes(id)
  const name=id=>Heroes.ids.includes(id)?Heroes.book[id].name:'空位'
  const position=id=>!id?null:['guard','shade'].includes(id)?{x:-1,y:5}:{x:.6,y:3.75}
  function validPost(id,p) {
    if (!id) return p===null
    if (!p || typeof p!=='object' || Array.isArray(p) || Object.keys(p).length!==2 ||
      !Object.hasOwn(p,'x') || !Object.hasOwn(p,'y') || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return false
    const at=Pile.rally('pile',p.x,p.y)
    return at.x===p.x && at.y===p.y
  }
  function command(s,c,shape) {
    const id=s.hero.role
    if (!id) return false
    if (c.type==='rally') return shape(c,['type','x','y']) && validPost(id,{x:c.x,y:c.y}) &&
      (s.hero.home.x!==c.x || s.hero.home.y!==c.y) && Heroes.order(s,c.x,c.y)
    const b=structuredClone(Heroes.profile(s))
    if (!b.order.includes(c.skill)) return false
    if (c.type==='priority') {
      if (!shape(c,['type','skill']) || b.order[0]===c.skill) return false
      b.order=[c.skill,...b.order.filter(k=>k!==c.skill)]
    } else if (c.type==='skill') {
      if (!shape(c,['type','skill','on']) || typeof c.on!=='boolean' || b.skills[c.skill].on===c.on) return false
      b.skills[c.skill].on=c.on
    } else return false
    Heroes.strategy(s,b)
    return true
  }
  function summary(s) {
    const h=s.hero, stats=s.stats
    return {id:h.role,damage:h.damage,kills:h.kills,basic:h.strikes,down:stats.heroDown,blocked:stats.heroBlocked,
      boosted:stats.heroBoost,healed:stats.heroHealing,repair:stats.heroRepair,absorbed:stats.heroAbsorb,frozen:stats.heroFrozen,
      starts:{...stats.heroStarts},casts:{...stats.heroCasts},performance:structuredClone(stats.heroPerformance)}
  }
  return {cards,list,validId,validPost,name,position,command,summary}
})()
