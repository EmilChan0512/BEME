'use strict'
// Self-contained level, sharing the campaign's meshes, silhouettes, sound and controls.
const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.resolve(__dirname,'src',file),'utf8').replace(/\r\n/g,'\n').trimEnd()
const scripts=['content','monsters','campaign','combat','skins','geometry','models','pilot','sound','icons','bridge/terrain','bridge/growth','bridge/fortune','bridge/rules','bridge/voyage','bridge/branches','bridge/heroes','bridge/pile','bridge/physics','bridge/magic','bridge/magic-art','bridge/branch-art','bridge/physics-art','bridge/lab','bridge/draw','bridge/field-draw','bridge/oddities','bridge/fortune-ui','bridge/letters','bridge/fieldbook','bridge/research-ui','bridge/voyage-ui','bridge/chimes','bridge/hero-art','bridge/lab-help','bridge/hero-ui','bridge/inspect','bridge/lab-ui','bridge/play']
module.exports={scripts}
if(require.main===module){
const js=require('./sound-bank.cjs')(scripts.map(n=>'// '+n+'.js\n'+read(n+'.js')).join('\n\n'))
Function(js)
if(/<\/script/i.test(js))throw Error('Unexpected script end tag')
const plates=fs.readFileSync(path.join(__dirname,'src/bridge/angels.webp')).toString('base64')
const css=read('style.css')+'\n'+read('bridge/stage.css')+'\n'+read('bridge/lab.css')+'\n'+read('bridge/hero.css')+'\n'+read('bridge/research.css').replace('ANGEL_PLATES',plates)
const html=read('bridge/index.html').replace('/* styles */',()=>css).replace('/* scripts */',()=>js)+'\n'
const target=path.resolve(__dirname,'../折阵·断桥.html')
if(process.argv.includes('--check')){
 if(fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n')!==html)throw Error('Run node bridge.cjs')
}else fs.writeFileSync(target,html,'utf8')
console.log(path.basename(target),Buffer.byteLength(html)+' bytes')
}
