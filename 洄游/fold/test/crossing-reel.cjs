'use strict'
// Decode the delivered file, not the source frames.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const out=makeOutput('inspect-reel')
const file=path.resolve(process.argv[2]||path.join(__dirname,'../../折阵·星环渡-实机预览.mp4'))
console.log(out)
launch(async({p,shot})=>{
 await p.goto(pathToFileURL(file).href)
 await p.waitForFunction(()=>document.querySelector('video')?.readyState>1,null,{timeout:12000})
 const [w,h,d]=await p.evaluate(()=>{
  const v=document.querySelector('video')
  v.pause();v.muted=true;v.controls=false
  document.body.style.cssText='margin:0;overflow:hidden;background:#000'
  v.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain'
  return [v.videoWidth,v.videoHeight,v.duration]
 })
 assert.equal(w,1280);assert.equal(h,720);assert(d>=25&&d<40)
 for(const [t,name] of [[1.54,'opening'],[8.03,'title'],[11,'deployment'],[14.46,'cast'],[20.9,'hand'],[27.5,'boss'],[36,'result']]){
  await p.evaluate(at=>new Promise((resolve,reject)=>{
   const v=document.querySelector('video')
   v.onseeked=resolve;v.onerror=reject;v.currentTime=Math.min(at,v.duration-.3)
  }),t)
  await shot(out,name)
 }
 console.log('MP4 可离线解码，七个分镜可定位',w,h,d)
},{viewport:{width:1280,height:720}}).catch(e=>{console.error(e);process.exitCode=1})
