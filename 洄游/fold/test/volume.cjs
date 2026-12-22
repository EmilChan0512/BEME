'use strict'
const {launch,url,makeOutput}=require('./browser.cjs')
const assert=require('node:assert/strict')
const out=makeOutput('volume')
console.log(out)
async function run(mode){
  const cpu=mode==='cpu'
  await launch(async({p,tap,shot,size})=>{
    if(cpu)await p.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl'?null:get.call(this,k,...args)}
    })
    if(mode==='basic')await p.addInitScript(()=>{
      const get=WebGLRenderingContext.prototype.getExtension
      WebGLRenderingContext.prototype.getExtension=function(name){
        return name==='ANGLE_instanced_arrays'?null:get.call(this,name)
      }
    })
    await p.goto(url)
    assert.equal(await p.evaluate(()=>!!gl),!cpu)
    const pic=k=>shot(out,mode+k)
    await pic('cover')
    const samples=await p.evaluate(()=>{
      const probe=document.createElement('canvas')
      probe.width=canvas.width;probe.height=canvas.height
      const g=probe.getContext('2d',{willReadFrequently:true})
      function sample(object){
        camera(true);S=115
        object()
        flush()
        g.clearRect(0,0,probe.width,probe.height)
        g.drawImage(canvas,0,0)
        const px=g.getImageData(0,0,probe.width,probe.height).data
        let solid=0,mist=0
        for(let i=3;i<px.length;i+=4){
          if(px[i]>210)solid++
          // Exclude dark ground shadows from the model's soft edge.
          else if(px[i]>12&&px[i]<188&&px[i-1]>80)mist++
        }
        return [solid,mist]
      }
      return [
        sample(()=>pilot({...game,hero:{...game.hero,x:0,y:0}},.5,true)),
        sample(()=>towerModel(game.towers[0],game,.5)),
        sample(()=>foeModel({...game.enemies[0],x:0,y:0},.5,true)),
        sample(()=>heart(game,.5))
      ]
    })
    // Soft edge size scales with perimeter, not projected area.
    for(const [solid,mist] of samples)assert(solid>100&&mist>4*Math.sqrt(solid),'独立模型应有实体和渐隐点云 '+JSON.stringify(samples))
    await tap('manual');await tap('lesson','trio')
    await pic('field')
    await tap('start')
    await p.waitForFunction(()=>game.t>1.9)
    await pic('fight')
    await tap('start')
    await size(390,844);await pic('phone')
    assert.equal(await p.evaluate(()=>gl?.getError()||0),0)
    console.log(mode,samples)
  })
}
run('gpu').then(()=>run('basic')).then(()=>run('cpu')).catch(e=>{console.error(e);process.exitCode=1})
