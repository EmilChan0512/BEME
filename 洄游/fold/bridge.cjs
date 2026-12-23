'use strict'
// Self-contained level, sharing the campaign's meshes, silhouettes, sound and controls.
const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.resolve(__dirname,'src',file),'utf8').replace(/\r\n/g,'\n').trimEnd()
const scripts=['content','monsters','campaign','combat','skins','geometry','models','pilot','sound','icons','bridge/terrain','bridge/rules','bridge/draw','bridge/field-draw','bridge/play']
const js=scripts.map(n=>'// '+n+'.js\n'+read(n+'.js')).join('\n\n')
Function(js)
if(/<\/script/i.test(js))throw Error('Unexpected script end tag')
const html=read('bridge/index.html').replace('/* styles */',()=>read('style.css')+'\n'+read('bridge/stage.css')).replace('/* scripts */',()=>js)+'\n'
const target=path.resolve(__dirname,'../折阵·断桥.html')
if(process.argv.includes('--check')){
 if(fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n')!==html)throw Error('Run node bridge.cjs')
}else fs.writeFileSync(target,html,'utf8')
console.log(path.basename(target),Buffer.byteLength(html)+' bytes')
