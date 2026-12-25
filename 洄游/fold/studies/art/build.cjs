'use strict'
// Independent entry point. Never execute the upstream writer.
const fs = require('node:fs'), path = require('node:path')
const root = path.resolve(__dirname, '../..')
const target = path.resolve(root,'../折阵·断桥-美术试作.html')
const read = file => fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n').trimEnd()
const original = name => read(path.join(root,'src',name))
const art = name => read(path.join(__dirname,name))
const inline = file => fs.readFileSync(file).toString('base64')
function once(source, anchor, insert) {
  const parts = source.split(anchor)
  if(parts.length!==2) throw Error('Upstream integration point changed: '+anchor)
  return parts.join(insert)
}
const order = read(path.join(root,'bridge.cjs')).match(/const scripts=\[([\w\/,' -]+)\]/)
if (!order) throw Error('Missing entry list')
const scripts = [...order[1].matchAll(/'([\w\/\-]+)'/g)].map(m=>m[1])
if(scripts.at(-1)!=='bridge/play'||scripts.join(',')!==order[1].replaceAll("'",'')) throw Error('Check upstream script order')
const prefix = 'fold.art.orrery.v1.'
const replacements = {
  'geometry': [
    ["const pts=[],drops=[],front=[],col=palette[color]", "if(materials.orrery)shade=false\n const pts=[],drops=[],front=[],col=palette[color]"]
  ],
  // Capture damage only at the HP write, after all modifiers. The sixth
  // argument carries visual provenance and is never read by the rules.
  'bridge/rules': [
    ["function hurt(s,e,damage,t,source){","function hurt(s,e,damage,t,source,contact){"],
    ["e.hp=Math.max(0,e.hp-damage);e.flash=.105",`const oldHP=e.hp
  e.hp=Math.max(0,e.hp-damage);e.flash=.105
  if(s.pile&&s===stage&&oldHP>e.hp)Impacts.hit(s,e,oldHP,t,source,contact)`],
    ["hurt(s,e,baseDamage(t)*(q.fragment?.45:q.echo?.7:1),t)","hurt(s,e,baseDamage(t)*(q.fragment?.45:q.echo?.7:1),t,undefined,{origin:q})"]
  ],
  'bridge/heroes': [
    ["if(type)paint(s,e,type,.32,.23,{start:here(origin)})","if(type)paint(s,e,type,.32,.23,{start:here(origin),victim:e.id,fromUnit:origin.r?origin.id:null})"],
    ["Bridge.hurt(s,e,damage,h)","Bridge.hurt(s,e,damage,h,undefined,{kind:type==='bleed'?type:event?.k||type,origin})"],
    ["for(const e of foes(s,center,p.blast))hit(s,e,p.power,null,z)","for(const e of foes(s,center,p.blast))hit(s,e,p.power,null,center,z.event)"],
    ["hit(s,e,p.power*(frozen?1.6:1))","hit(s,e,p.power*(frozen?1.6:1),null,q,h.event)"]
  ],
  'bridge/physics': [
    ["Bridge.hurt(s,e,amount,t)","Bridge.hurt(s,e,amount,t,undefined,{kind:id})"],
    ["Bridge.hurt(s,next,t.spec.damage*(i?.45:.7),t)","Bridge.hurt(s,next,t.spec.damage*(i?.45:.7),t,undefined,{origin:prev})"]
  ],
  'bridge/physics-art': [
    ["function model(s){", "function model(s){\n  Impacts.shards(s)"],
    ["const frame=scaled(pivot,k*", "const frame=scaled(battle?Impacts.pose(s,e,pivot):pivot,k*"],
    ["try{foeModel(e,time,battle)}finally{", "try{Adversary.body(e,time,battle)}finally{"]
  ],
  'bridge/oddities': [
    ["const id=s.pile?'bench'", "const id=s.pile?'orrery'"],

    ["useMaterials(id?{...base", "useMaterials(s.pile?Orrery.skin:id?{...base"],
    ["if(id==='spire'){shaft(s,t);return}", "if(s.pile){Orrery.paint(s,t,g);return}\n  if(id==='spire'){shaft(s,t);return}"]
  ],
  'bridge/field-draw': [
    ["const theta=f.heights?", "const theta=stage.pile?(W<800&&H>625?.32:.252):f.heights?"],
    ["C=f.heights?", "C=stage.pile?.615:f.heights?"],
    ["if(s.map!=='bench')fieldRoute(lane,opt.peek,plan)", "if(!s.pile&&s.map!=='bench')fieldRoute(lane,opt.peek,plan)"],
    ["if(chain.length>1)stroke2d(chain,cobalt+'af',", "if(s.pile&&chain.length>1)Orrery.reach(chain)\n   else if(chain.length>1)stroke2d(chain,cobalt+'af',"]
  ],
  'bridge/inspect': [
    ["const [u,v]=screenPt(q,h)", "const [u,v]=Impacts.screen(s,q,h)"],
    ["p=screenPt(q,tower?0:q.air?1.3:0)", "p=Impacts.screen(stage,q,tower?0:q.air?1.3:0)"],
    ["const [x,y]=screenPt(q,tower?", "const [x,y]=Impacts.screen(stage,q,tower?"],
    ["const color=tower?cobalt:violet", "const color=stage.pile?(tower?'#0f6b79':'#ae3c37'):tower?cobalt:violet"]
  ],
  'bridge/draw': [
    ["ctx.fillStyle='#f6f5f8';ctx.fillRect(u-w/2-1,v-1,w+2,5)",`if(stage.pile){
  ctx.fillStyle='#08122cf2';ctx.fillRect(u-w/2-1,v-1,w+2,5)
  ctx.fillStyle=hue===cobalt?'#74f0ff':hue===violet?'#ff826b':hue
  ctx.fillRect(u-w/2,v,w*clamp(f),3);return
 }
 ctx.fillStyle='#f6f5f8';ctx.fillRect(u-w/2-1,v-1,w+2,5)`],
    ["r*C,cobalt+'b8','#e8f0ff19'", "r*C,s.pile?'#81e2e9a6':cobalt+'b8',s.pile?'#75dfe912':'#e8f0ff19'"],
    ["inner*C,violet+'c9','#7c398a22'", "inner*C,s.pile?'#ff9f91ce':violet+'c9',s.pile?'#ff8a7621':'#7c398a22'"],
    ["conditionBar(screenPt(e,(e.k===","conditionBar(Impacts.screen(s,e,(e.k==="],
    ["flush(n)", "flush(n)\n if(s.pile)Orrery.light(s,time)"],
    ["if(t.l>1&&!t.silent&&(!t.wall||t.hp))label2d","if(s.pile&&t.l>1&&!t.silent&&(!t.wall||t.hp))Orrery.rank(t)\n  else if(t.l>1&&!t.silent&&(!t.wall||t.hp))label2d"],
    ["if(q.kind==='burst'||q.kind==='smash'){", "if(q.kind==='burst'||q.kind==='smash'){\n  if(s.pile&&q.kind==='burst'&&Impacts.replaced(s,q))continue"],
    ["LabInspect.mark()", "if(s.pile)Impacts.marks(s)\n  LabInspect.mark()"],
    ["if(s.pile&&t.wall)PhysicsArt.wall(body)", "if(s.pile&&t.wall)Foundry.wall(body,s)\n  else if(s.pile)Foundry.tower(body,s,time)"]
  ],
  'bridge/hero-ui': [
    ["<summary><b>'+name+'</b>","<summary><b>'+Sigils.skill(k)+name+'</b>"]
  ],
  'bridge/lab-ui': [
    ['fold.bridge.lab.v1',prefix+'lab'],
    ["const active=Heroes.book[stage.hero.role]", `const active=Heroes.book[stage.hero.role]
  document.body.classList.toggle('orrery',!!stage.pile)
  root.dataset.portrait=stage.hero.role||''
  root.dataset.scene=stage.pile?c.scene:''
  root.dataset.edit=side`],
    ["stage=priorState.stage", "stage=priorState.stage;document.body.classList.remove('orrery')"],
    ["if(W>=800)return {left:folded?", `if(stage.pile&&H<=480){
   const left=W<800?Math.min(300,W*.85)+4:Math.min(380,Math.max(320,W*.265))+25
   const twoRows=folded?W<547:W<=1130
   return {left:folded?10:left,top:stage.hero.role?(twoRows?79:50):42,bottom:W<800&&!folded?64:78}
  }
  if(stage.pile&&W<800&&H>480&&H<=700){
   return {left:6,top:stage.hero.role?94:48,bottom:(folded?0:Math.min(269,H*.416))+62}
  }
  if(W>=800)return {left:folded?`],
    ["!folded&&W<=1040?131:87", "!folded&&W<=(stage.pile?1130:1040)?(stage.pile?145:131):stage.pile?96:87"],
    ["(stage.pile?'物理实验室':'实验室')","(stage.pile?'群青星仪':'实验室')"]
  ],
  'bridge/voyage-ui': [['fold.bridge.voyage.v1',prefix+'voyage']],
  'bridge/play': [['fold.bridge.checkpoint.v1',prefix+'checkpoint'],
    ['restoreStage(initialMap());resizeStage()', `if(!location.hash){
  try{history.replaceState(null,'','#heroes/mage')}catch{location.hash='heroes/mage'}
}
restoreStage(initialMap());resizeStage()`]]
}
const sources = scripts.map(name=>{
  let js = name==='bridge/hero-art'?art('invocations.js'):original(name+'.js')
  for(const [where,repl] of replacements[name]||[]) js = once(js,where,repl)

  return '// '+name+'.js\n'+js
})
const study = ['orrery','order','foundry','enemies','sky','sigils','impacts']
sources.splice(scripts.indexOf('bridge/hero-art'),0,...study.map(name=>'// art/'+name+'\n'+art(name+'.js')))
const js = sources.join('\n\n')
Function(js)
if(/<\/script|fold\.bridge\.(?:lab|voyage|checkpoint)/i.test(js)) throw Error('Check script and local storage paths')
const plates = inline(path.join(root,'src/bridge/angels.webp'))
const css = ['style','bridge/stage','bridge/lab','bridge/hero','bridge/research']
  .map(name=>original(name+'.css')).join('\n').replace('ANGEL_PLATES',plates)
  +'\n'+art('orrery.css').replaceAll(/@asset\(([\w-]+)\)/g,(_,id)=>
    'url("data:image/webp;base64,'+inline(path.join(__dirname,id+'.webp'))+'")')
let html = once(original('bridge/index.html'),'<title>折阵 · 断桥</title>','<title>折阵 · 断桥　群青星仪</title>')
html = html.replace('#afadae','#071428')
html = once(once(html,'/* styles */',css),'/* scripts */',js)+'\n'
if(process.argv.includes('--check')) {
  if(read(target)!==html.trimEnd()) throw Error('Rebuild art edition')
} else fs.writeFileSync(target,html,'utf8')
console.log(path.basename(target),Buffer.byteLength(html)+' bytes')
