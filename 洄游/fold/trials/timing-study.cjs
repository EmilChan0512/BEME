'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const {TrialTiming:T,TrialRun:R,TrialGrowth:G,TrialKit:K,TrialChoice:C,TrialSupply:D}=require('./engine.cjs').simulation()
const output=path.join(__dirname,'evidence/timing.md')
const pairs={
  wait:{a:'frost',b:'star',x:'three',y:'one',name:'等三只 / 见一只'},
  autoEarly:{a:'frost',b:'star',x:'autoEarly',y:'auto',name:'原自动 · 半秒后 / 自然'},
  oneEarly:{a:'frost',b:'star',x:'oneEarly',y:'one',name:'见一只 · 半秒后 / 自然'},
  threeEarly:{a:'frost',b:'star',x:'threeEarly',y:'three',name:'等三只 · 半秒后 / 自然'},
  frontBack:{a:'tether',b:'anchor',x:'back',y:'front',name:'集火后排 / 前排'},
}
const acted=m=>m.attempts.some(a=>!a.missed)
function compare(key,options) {
  const {x,y}=pairs[key], a=options[x], b=options[y]
  const margin=T.direction(a,b)
  const valid=key==='frontBack'?acted(a)&&acted(b):
    a.casts.length>0 && b.casts.length>0 && (key==='wait'||acted(a))
  return {sign:valid?margin:null,margin,valid}
}
const stable=signs=>signs.length===5 && !!signs[2] && signs[1]===signs[2] && signs[2]===signs[3]
function prefix(parts) {
  for (let seed=0;seed<256;seed++) {
    const o={...D.defaults(seed),profile:'expanded'}
    const hand=D.draw(o,[])
    if (!parts.every(id=>hand.includes(id))) continue
    const j=G.create(o)
    const first=G.settle(j,R.finish(G.begin(j)))
    assert.deepEqual(G.hand(first),hand)
    return {seed,hand,prefix:G.file(first)}
  }
  throw Error('找不到约定的首手')
}
function bestOf(byPart,ids) {
  const choices=ids.flatMap(id=>Object.entries(byPart[id]).map(([rule,m])=>({
    id,rule,hp:m.result.status==='timeout'?null:m.result.status==='finished'?m.result.coreLeft:0})))
  if (choices.some(c=>c.hp===null)) return {hp:null,winners:[]}
  const hp=Math.max(...choices.map(c=>c.hp))
  return {hp,winners:hp>0?choices.filter(c=>c.hp===hp):[]}
}
function measure(plan,core) {
  return Object.fromEntries(T.rules(plan).map(rule=>{
    const m=T.measure(plan,core,rule)
    const replay=R.replay(m.tape)
    assert.deepEqual(R.outcome(replay),m.result)
    assert.deepEqual(R.tape(replay),m.tape)
    assert.deepEqual(m.casts,replay.events.filter(e=>e.type==='cast').map(e=>({at:e.frame,targets:e.targets,manual:e.manual})))
    assert.deepEqual(m.attempts.filter(a=>!a.missed),m.tape.inputs
      .filter(i=>['focus','shatter','drop'].includes(i.command.type)).map(i=>({at:i.at,...i.command})))
    return [rule,m]
  }))
}
function cell(seeds,wave,side,delta,core) {
  const byPart={}
  for (const id of ['none',...D.all]) {
    const blank=K.fresh(wave,id==='none'?[]:[id]), plan=side==='甲'?blank:K.swap(blank)
    plan.tune=G.encounter(wave,1)
    if (delta) plan.tune.spacing=+(K.waves[wave].spacing+delta).toFixed(2)
    byPart[id]=measure(plan,core)
  }
  const contrasts=Object.fromEntries(Object.entries(pairs).map(([key,{a,b}])=>{
    const left=compare(key,byPart[a]),right=compare(key,byPart[b])
    const opposite=left.sign===null||right.sign===null?null:left.sign*right.sign<0
    return [key,{left,right,opposite}]
  }))
  const best={base:bestOf(byPart,D.base)}
  for (const id of ['star','tether']) {
    const side=bestOf(byPart,[id])
    best[id]={...side,strict:side.hp===null||best.base.hp===null?null:side.hp>best.base.hp}
  }
  const hands=seeds.map(({seed,hand})=>({seed,
    cards:hand.map(id=>({id,...bestOf(byPart,[id])})),best:bestOf(byPart,hand)}))
  return {delta,byPart,pairs:contrasts,best,hands}
}
function run() {
  const seeds=[prefix(['frost','star','tether']),prefix(['anchor','tether'])]
  const [a,b]=seeds.map(({prefix})=>G.restore(prefix))
  assert.deepEqual(a.rounds,b.rounds)
  const core=G.core(a)
  const groups=[]
  for (const wave of ['charge','air']) for (const side of ['甲','乙']) {
    const cells=C.offsets.map(delta=>cell(seeds,wave,side,delta,core))
    groups.push({wave,side,cells})
  }
  return {seeds,groups,core}
}
const report=data=>require('./timing-report.cjs')({T,G,K,D,C,pairs,stable},data)
if (require.main===module) {
  const data=run()
  if (process.argv.includes('--json')) process.stdout.write(JSON.stringify(data)+'\n')
  else {
    const doc=report(data)
    if (process.argv.includes('--check')) {
      assert.ok(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n')===doc,'出手对照记录发生变化')
    } else fs.writeFileSync(output,doc)
    console.log('出手 · 原手牌、时机、提前释放和集火对照',output)
  }
}
module.exports={pairs,compare,stable,run,report,output}
