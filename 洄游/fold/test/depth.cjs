'use strict'
const {launch,url}=require('./browser.cjs')
const assert=require('node:assert/strict')
async function render(force){
 const list=[]
 await launch(async({p})=>{
  if(force)await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(k,...rest){
      return k.startsWith('webgl')?null:original.call(this,k,...rest)
    }
  })
  await p.goto(url)
  await p.locator('[data-act="skin"][data-arg="minimal"]').tap()
  assert.equal(await p.evaluate(()=>!!gl),!force)
  for(const pose of ['arc','forge','swarm','fight']){
   const b64=await p.evaluate(pose=>{
     const battle=pose==='fight'
     const s=newRun({seed:8,mode:'rush',origin:battle?'arc':pose})
     if(battle){
       begin(s)
       guide(s,-2.9,4.35)
       for(let i=0;i<127;i++)tick(s)
     }
     drawWorld(s,2.12,{screen:battle?'field':'title',decor:1})
     const probe=document.createElement('canvas')
     probe.width=W;probe.height=H
     const g=probe.getContext('2d')
     g.drawImage(canvas,0,0,W,H)
     const src=g.getImageData(0,0,W,H).data
     let result=''
     for(let i=0;i<src.length;i+=24576)result+=btoa(String.fromCharCode(...src.subarray(i,i+24576)))
     return result
   },pose)
   list.push(Buffer.from(b64,'base64'))
  }
 },{viewport:{width:850,height:530}})
 return list
}
async function compare(){
 const hw=await render(false),cpu=await render(true)
 const errors=[]
 for(let j=0;j<hw.length;j++){
   const a=hw[j],b=cpu[j]
   assert.equal(a.length,b.length)
   let diff=0,used=0
   for(let i=0;i<a.length;i+=4){
     if(Math.abs(a[i]-175)>4||Math.abs(a[i+2]-174)>4)used++
     if(Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])))>69)diff++
   }
   assert(used>7000)
   errors.push(+(diff*100/used).toFixed(2))
 }
 console.log('相同姿势的显著颜色偏差占主体百分比',errors)
 assert(errors.every(e=>e<1.4))
}
compare().catch(e=>{console.error(e);process.exitCode=1})
