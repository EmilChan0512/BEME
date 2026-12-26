'use strict'
// node story/build.cjs [--check]  ·  playable, offline, no lab DOM or save.
const fs=require('node:fs'),path=require('node:path')
const {sources:source}=require('../studies/art/build.cjs')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replace(/\r\n/g,'\n').trimEnd()
const omit=['sound.js','bridge/chimes.js','bridge/letters.js','bridge/fieldbook.js','bridge/research-ui.js','bridge/voyage-ui.js',
 'bridge/inspect.js','bridge/lab-help.js','bridge/lab-ui.js','bridge/hero-ui.js','bridge/play.js','art/studio','art/chimes']
const name=js=>js.split('\n',1)[0].slice(3)
const scripts=source.filter(js=>!omit.includes(name(js))).map(js=>js
 .replace('const Pile=createPile()','const Pile=createPile(StarCrossing)')
 .replace('const tower=Bridge.on(s,p.id)||','const tower=p.previewUnit||Bridge.on(s,p.id)||')
 .replace('if(occupied.length>=(S<24?5:9))break','if(s.preview||occupied.length>=(S<24?5:9))break')
 // The laboratory prints the spell and its timer above the mage. In game
 // the charge is shown on the cast circle and the hero portrait.
 .replace('  if(h.wind||!h.hp)label(offset(above,0,-14),HeroDesk.mode(s),c)\n','')
 .replace("if(s.phase==='fight')conditionBar(above,", "if(!s.preview&&s.phase==='fight'&&h.hp<h.max)conditionBar(above,")
 .replace(' if(s.pain>0)conditionBar(screenPt(core,3),s.hp/Bridge.maxHP(s),violet)\n','')
 .replaceAll('fold.art.orrery.v1.','fold.crossing.v1.'))
const engine=[read('level.js'),...scripts].join('\n\n')
if(!engine.includes('const Pile=createPile(StarCrossing)')||engine.includes('const LabUI=')||
  /\bLetters\b|fold\.bridge\.lab/.test(engine))throw Error('Check art integration')
function simulation(){
 const files=['content.js',...['terrain','growth','fortune','rules','voyage','branches','heroes',
  'pile','physics','magic','lab'].map(k=>'bridge/'+k+'.js')]
 const code=[read('level.js'),...scripts.filter(js=>files.includes(name(js)))].join('\n\n')
 return Function(code+'\nlet stage;return {Crossing,Bridge,Heroes,Pile,Lab,dt}')()
}
function page({illustrations=true}={}){
 const css=['scene.css','rewards.css','battle.css','interlude.css'].map(read).join('\n').replace(/@asset\(([\w-]+)\)/g,(_,id)=>{
  if(!illustrations)return 'none'
  const dir=['vespers','medallions'].includes(id)?'../studies/art/':''
  return 'url("data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,dir+id+'.webp')).toString('base64')+'")'
 })
 const js=[engine,require('./sound.js'),...['architecture','seals','rewards','battle','controls','cinema','accents','interlude','play'].map(id=>read(id+'.js'))].join('\n\n')
 return {css,js,html:read('index.html')}
}
module.exports={engine,simulation,page}
if(require.main===module){
 const {js,css,html:template}=page()
 Function(js)
 if(/<\/script/i.test(js))throw Error('Unexpected script end tag')
 const html=template.replace('/* styles */',()=>css).replace('/* scripts */',()=>js)+'\n'
 function emit(name,body){
  const target=path.join(__dirname,'../../'+name+'.html')
  if(process.argv.includes('--check')){
   if(fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n')!==body)throw Error('Rebuild '+name)
  }else fs.writeFileSync(target,body)
  console.log(path.basename(target),Buffer.byteLength(body)+' bytes')
 }
 emit('折阵·星环渡',html)
 emit('折阵·奖励演武',html.replace('<body>','<body data-entry="rewards">')
  .replace('<title>折阵 · 星环渡</title>','<title>折阵 · 奖励演武</title>'))
}
