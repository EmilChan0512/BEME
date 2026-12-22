'use strict'
// Standalone art study. No dependency on the player's save or build.
const fs=require('node:fs'),path=require('node:path')
const read=n=>fs.readFileSync(path.resolve(__dirname,n),'utf8').replace(/\r\n/g,'\n').trimEnd()
const core=n=>read('../../src/'+n+'.js')
const code=[core('content'),core('skins'),core('geometry'),core('cloud'),core('pilot'),read('forms.js'),read('stage.js')].join('\n\n')
Function(code)
const html=read('index.html').replace('/* script */',()=>code)+'\n'
const output=path.resolve(__dirname,'../../../飞锯塔·四种暗色.html')
if(process.argv.includes('--check')){
  if(read(output)!==html.trimEnd())throw Error('请重建样稿')
}else fs.writeFileSync(output,html,'utf8')
console.log(path.basename(output),Buffer.byteLength(html),'bytes')
