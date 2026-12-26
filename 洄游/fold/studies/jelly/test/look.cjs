'use strict'
const {launch,makeOutput}=require('../../../test/browser.cjs')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const folder=process.env.QA_OUTPUT||makeOutput('jelly')
const url=lab=>pathToFileURL(path.resolve(__dirname,'../../../../'+(lab?'折阵·断桥-果冻3D':'折阵·星环渡-果冻3D')+'.html')).href
async function look(){
 await launch(async({p,errors,size,shot})=>{
  console.log(folder)
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
  const views=process.argv.slice(2)
  for(const key of views.length?views:['first','home','heroes/mage','rewards']){
    const [hash,viewport,wait]=key.split('@')
    const story=['intro','first','rewards','home','pause','bag','cast','fight','guide'].includes(hash)
    await p.goto('about:blank')
    if(viewport)await size(...viewport.split('x').map(Number))
    await p.goto(url(!story)+'#'+(!story||['rewards','intro'].includes(hash)?hash:hash==='home'?'intro':'first'))
    if(errors.length)break
    if(hash==='home')await p.click('#skip')
    if(hash==='pause'||hash==='bag')await p.click('#'+hash)
    if(hash==='fight'||hash==='cast')await p.click('#launch')
    await p.waitForTimeout(wait?+wait:hash==='fight'?3200:hash==='rewards'?1400:560)
    console.log(key,await p.evaluate(()=>[gl?.getError(),canvas.width,canvas.height,typeof stage!=='undefined'?stage?.phase:'?',S]))
    await shot(folder,(hash+(viewport?'-'+viewport:'')).replace(/\W/g,'-'))
    if(errors.length)break
  }
 })
}
if(require.main===module)look().catch(e=>{console.error(e);process.exitCode=1})
module.exports={folder,url}
