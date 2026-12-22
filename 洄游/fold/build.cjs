'use strict'
// Standalone, deterministic local build. Nothing to fetch, install or run on the player's machine.
const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'src',file),'utf8').replace(/\r\n/g,'\n').trimEnd()
const scripts=['content','monsters','campaign','combat','records','replay','skins','geometry','cloud','splats','models','pilot','world',
  'sound','icons','storage','menu','hud','review','showcase','input','main']
const js=scripts.map(name=>'// '+name+'.js\n'+read(name+'.js')).join('\n\n')
Function(js)
if(/<\/script/i.test(js))throw Error('Unexpected script end tag')
const html=read('index.html').replace('/* styles */',()=>read('style.css')+'\n'+read('violet.css')).replace('/* scripts */',()=>js)+'\n'
const file=path.resolve(__dirname,'../折阵·第七日.html')
if(process.argv.includes('--check')){
  if(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')!==html)throw Error('Playable file is out of date. Run node build.cjs.')
}else fs.writeFileSync(file,html,'utf8')
console.log(path.basename(file),Buffer.byteLength(html),'bytes')
