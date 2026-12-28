'use strict'
// Compare clean starts without importing any victory conditions from Story.
const TrialStudy = (() => {
  const K = TrialKit, R = TrialRun
  function evaluate(plan) {
    const r = R.finish(R.create(plan)), first = {}
    for (const event of r.events) first[event.type] ??= event
    return {plan:r.plan,result:R.outcome(r),first}
  }
  function measure(plans) {
    if (!Array.isArray(plans) || !plans.length || !plans.every(K.valid)) throw Error('对照方案无效')
    return plans.map(evaluate)
  }
  // Keep one post even for melee vs ranged. An empty post uses the
  // centre of the bridge, rather than different defaults per hero.
  function lineup(p) {
    const post=p.post||{x:0,y:5}
    const plain=K.withHero(p,'')
    return measure([plain,...Heroes.ids.map(id=>K.rally(K.withHero(plain,id),post.x,post.y))])
  }
  function removal(p) {
    const plans=[p,...p.parts.map(id=>K.equip(p,id))]
    if (p.parts.length>1) plans.push({...p,parts:[]})
    return measure(plans)
  }
  const complete = rows => rows.every(row=>row.result.status==='finished')
  function interaction(rows) {
    if (rows.length!==4) throw Error('需要原型、两个单件和合用的四组结果')
    const [o,a,b,ab] = rows.map(r=>r.plan.parts)
    const fixed = rows[0].plan
    if (o.length || a.length!==1 || b.length!==1 || a[0]===b[0] || ab.length!==2 ||
      !ab.includes(a[0]) || !ab.includes(b[0]) || !rows.every(({plan,result})=>
        K.same({...plan,parts:[]},fixed) && result.budget===rows[0].result.budget)) throw Error('四组必须只改变指定部件')
    if (!complete(rows)) return null
    const [zero,left,right,both] = rows.map(row=>row.result.leaks)
    return left+right-both-zero
  }
  function deployment(p) {
    if (!K.valid(p) || p.wave==='salvage') throw Error('该场景不支持双路线对照')
    const rows = measure(Object.values(K.routes).flatMap(parts=>[{...p,parts},{...K.swap(p),parts}]))
    const delta = [0,2].map(i=>complete(rows.slice(i,i+2)) ? rows[i].result.leaks-rows[i+1].result.leaks : null)
    return {rows,delta,reversal:delta.every(n=>n!==null && Math.abs(n)>=1) && delta[0]*delta[1]<0}
  }
  function repeats(a,b) {
    return a.reversal && b.reversal && a.delta.every((n,i)=>n*b.delta[i]>0)
  }
  function diff(a,b) {
    const left=K.config(a), right=K.config(b), rows=[]
    function add(key,label,before,after) {
      if (before!==after) rows.push({key,label,before,after})
    }
    const parts=p=>p.parts.slice().sort().map(id=>K.parts[id].name).join(' + ')||'原型'
    add('wave','遭遇',K.waves[a.wave].name,K.waves[b.wave].name)
    add('hero','英雄',TrialHeroes.name(a.hero),TrialHeroes.name(b.hero))
    const post=p=>p.post?p.post.x+' / '+p.post.y:'无'
    add('post','英雄驻点',post(a),post(b))
    add('rail','双弩位置',a.rail+1,b.rail+1)
    add('mortar','抛石位置',a.mortar+1,b.mortar+1)
    add('parts','部件',parts(a),parts(b))
    for (const [key,[label]] of Object.entries(K.controls)) add(key,label,K.value(left,key),K.value(right,key))
    return rows
  }
  return {evaluate,measure,lineup,removal,interaction,deployment,repeats,diff}
})()
