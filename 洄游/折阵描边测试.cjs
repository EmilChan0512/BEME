// 在浏览器里实际量一条移动的细斜线，避免只检查抗锯齿开关。
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('node:path')
const file=require('node:url').pathToFileURL(path.join(__dirname,'折阵.html')).href
function measure(){
 if(!gl)return null
 const x0=12,y0=16,run=224,rise=33,width=.78
 const patch=document.createElement('canvas')
 patch.width=250;patch.height=70
 const ctx=patch.getContext('2d',{willReadFrequently:true})
 // 在 1× 屏幕上逐列积分，理想情况下每一列的线条覆盖量均相同。
 const ideal=width*Math.hypot(run,rise)/run
 let sum=0,worst=0,n=0
 for(let k=0;k<4;k++){
  const y=y0+k/4
  edge([x0,y,0],[x0+run,y+rise,0],width,ink)
  flush()
  ctx.drawImage(canvas,0,0,W,H)
  const data=ctx.getImageData(0,0,patch.width,patch.height).data
  for(let j=2;j<run-2;j++){
   let column=0
   for(let row=10;row<60;row++){
    const red=data[4*(patch.width*row+x0+j)]/255
    column+=(ground[0]-red)/(ground[0]-ink[0])
   }
   sum+=(column-ideal)**2;worst=Math.max(worst,Math.abs(column-ideal));n++
  }
 }
 return {samples:gl.getParameter(gl.SAMPLES),rms:Math.sqrt(sum/n),worst}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:720},deviceScaleFactor:1})
  await p.goto(file)
  const result=await p.evaluate(measure)
  console.log(result)
  assert(result,'描边采样测试需要 WebGL')
  assert(result.rms<.075&&result.worst<.2,'细斜线移动时粗细不均')
  for(const [w,h] of [[1280,720],[1920,1080],[2560,1440]]){
   await p.setViewportSize({width:w,height:h})
   await p.waitForFunction(width=>W===width,w)
   const [area,overlayWidth,delta]=await p.evaluate(()=>{
    const world=unproject(...project(2,-1))
    return [canvas.width*canvas.height,overlay.width,Math.hypot(world[0]-2,world[1]+1)]
   })
   assert(area<=8400000)
   assert.equal(overlayWidth,w)
   assert(delta<1e-6)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
