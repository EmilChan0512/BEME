'use strict'
// Independent, offline output. Neither the art lab nor Story is regenerated.
const path = require('node:path')
const fs = require('node:fs')
const {createHash} = require('node:crypto')
const {read,scripts} = require('./engine.cjs')
const {sources} = require('../studies/art/build.cjs')
const output = path.resolve(__dirname,'../../折阵·试炼场.html')
const graphics = [
  'monsters.js','skins.js','geometry.js','models.js','pilot.js','icons.js',
  ...['magic-art','branch-art','physics-art','draw','field-draw','oddities','fortune-ui'].map(id=>'bridge/'+id+'.js'),
  ...['orrery','footing','order','foundry','enemies','sky','sigils','impacts','pageant','realms'].map(id=>'art/'+id),
  'bridge/hero-art.js',
]
function visual(name) {
  const source = sources.find(js=>js.split('\n',1)[0]==='// '+name)
  if (!source) throw Error('缺少绘制模块 '+name)
  return name==='art/realms' ? once(source,"typeof FoldProfile==='undefined'?'fold.art.orrery.v1.realm':","") : source
}
function once(src,anchor,replacement) {
  const sections = src.split(anchor)
  if (sections.length!==2) throw Error('绘制接口已变化 '+anchor)
  return sections.join(replacement)
}
function sound() {
  const bank = JSON.parse(require('../sound-bank.cjs')('LAB_AUDIO_BANK'))
  const cues = ('bow mortar wall hit crack scatter gear leak ice star step land blast clash thaw arc vault '+
    'win wind tap paper equip pick place upgrade start focus flip fall quake').split(' ')
  const samples = Object.fromEntries(cues.map(id=>{
    if (!bank[id]) throw Error('缺少音效 '+id)
    return [id,bank[id]]
  }))
  const mixer = once(read('../src/bridge/chimes.js'),"typeof FoldProfile==='undefined'?'fold.bridge.lab.mix':","")
  return once(mixer,'LAB_AUDIO_BANK',JSON.stringify(samples))
}
function page() {
  const seals = once(read('../story/seals.js'),'Crossing.prepare(Crossing.fresh())','Lab.create(TrialKit.config(TrialKit.fresh()))')
  const labHelp = once(read('../src/bridge/lab-help.js'),"const root=$('lab')","const root=$('rangeDesk')")
  const layers = ['surface','insignia','controls','storage','hud','deal','panels','code-panel','odds-view','parameters','range','compare',
    'collection-panel','journal','reel','pair-panel','keep-panel','choice-panel','timing-panel','next-panel','trace-panel','watch','app'].map(id=>read(id+'.js'))
  const code = ["const FoldProfile='fold.trials.v1.'",scripts(),
    ...graphics.map(visual),sound(),seals,labHelp,...layers].join('\n\n')
  const sky = fs.readFileSync(path.join(__dirname,'../studies/art/vespers.webp')).toString('base64')
  const css = once(['style','hud','dialog','range','journal','choice','next','trace'].map(id=>read(id+'.css')).join('\n'),'@asset(vespers)','url("data:image/webp;base64,'+sky+'")')
  const template=read('index.html')
  // A build label identifies identical offline content on different devices.
  // It is independent of the compatible recording format and the Git branch.
  const stamp=createHash('sha256').update(template).update(css).update(code).digest('hex').slice(0,10)
  const js="'use strict'\nconst TrialBuild='"+stamp+"'\n"+code
  return {js,css,template,stamp}
}
function html() {
  const {js,css,template} = page()
  Function(js)
  if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw Error('内联资源含结束标签')
  return once(once(template,'/* styles */',css),'/* scripts */',js)+'\n'
}
if (require.main===module) {
  const doc = html()
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n')!==doc) throw Error('请重新构建折阵试炼场')
  } else fs.writeFileSync(output,doc)
  console.log(path.basename(output),Buffer.byteLength(doc)+' bytes')
}
module.exports = {output,page,html}
