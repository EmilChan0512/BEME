'use strict'
// The study uses the offline game's Gaussian renderer and rig. It has no save, combat or network dependency.
const fs=require('node:fs'),path=require('node:path')
const read=n=>fs.readFileSync(path.resolve(__dirname,n),'utf8').replace(/\r\n/g,'\n').trimEnd()
const core=n=>read('../../src/'+n+'.js')
const js=[...['content','skins','geometry','cloud','pilot','models'].map(core),read('../saw/forms.js'),read('colors.js'),read('terrain.js'),read('miniatures.js'),read('scene.js')].join('\n\n')
Function(js)
const html=read('index.html').replace('/* script */',()=>js)+'\n'
const output=path.resolve(__dirname,'../../../折阵·四境定调.html')
if(process.argv.includes('--check')){
  if(read(output)!==html.trimEnd())throw Error('请重建四境样稿')
}else fs.writeFileSync(output,html,'utf8')
console.log(path.basename(output),Buffer.byteLength(html),'bytes')
