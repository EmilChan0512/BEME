'use strict'
// Offline running-game captures. Use "node look.cjs 1440 900 watch cue:nova nova".
const {launch,makeOutput}=require('../../test/browser.cjs')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(__dirname,'../../../折阵·断桥-美术试作.html')).href
const args=process.argv.slice(2)
const width=+args.shift()||1440,height=+args.shift()||900
const dir=process.env.ART_SHOTS||makeOutput('orrery')
console.log(dir)
fs.mkdirSync(dir,{recursive:true})
launch(async({p,tap,shot,errors})=>{
 if(process.env.NO_GL) await p.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:get.call(this,type,...args)}
 })
 await p.goto(url)
 await p.waitForFunction(()=>stage?.hero.role==='mage')
 await p.evaluate(()=>document.fonts.ready)
 const draw=async()=>{
  await p.evaluate(()=>{bridgeScene(stage,stage.phase==='plan'?elapsed:stage.t,arenaUI);LabUI.meter()})
 }
 for(const cmd of args){
  let [op,arg,extra]=cmd.split(':')
  if(op==='hero') {await tap('labHero',arg||'');continue}
  if(op==='wave') {await p.locator('[data-hero-wave]').selectOption(arg);continue}
  if(op==='scene'){await p.locator('[data-choice=scene]').selectOption(arg);continue}
  if(op==='tap'){await tap(arg,extra);continue}
  if(op==='show'){await p.locator(arg).first().click();continue}
  if(op==='zoom') {await p.evaluate(z=>{view.zoom=z;bridgeCamera()},+arg);continue}
  if(op==='steps'){
   await p.evaluate(n=>{for(let i=0;i<n&&stage.phase==='fight';i++)Bridge.tick(stage)},+arg)
   await draw()
   if(!extra)continue
  }else if(op==='time'){
   await p.evaluate(t=>{
    if(stage.phase==='plan')LabUI.action('labRun')
    arenaUI.paused=true
    while(stage.t<t&&stage.phase==='fight')Bridge.tick(stage)
   },+arg)
   await draw()
   if(!extra)continue
  }else if(op==='cue'){
   if(arg)await p.locator('[data-hero-cue]').selectOption(arg)
   await p.locator('[data-hero-phase]').selectOption(extra||'release')
   await tap('labCue')
   await p.waitForFunction(()=>arenaUI.paused||stage.phase!=='fight',null,{timeout:15000})
   await draw()
   continue
  }
  const label=extra||op
  await p.waitForTimeout(250)
  await shot(dir,label)
  console.log(label,await p.evaluate(()=>[stage.phase,stage.t.toFixed(2),S.toFixed(1),stage.hero.role,stage.enemies.length,gl?.getError(),document.querySelector('.labScroll').scrollWidth-document.querySelector('.labScroll').clientWidth]))
  if(errors.length)throw Error(errors.join('\n'))
 }
},{viewport:{width,height},deviceScaleFactor:Number(process.env.ART_DPR||1),isMobile:width<800}).catch(e=>{console.error(e);process.exitCode=1})
