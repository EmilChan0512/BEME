const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 const p=await b.newPage({offline:true,viewport:{width:1440,height:900}})
 try{
  await p.goto(pathToFileURL(path.resolve(__dirname,'../../../../DEMO-N08.html')).href)
  const metrics=await p.evaluate(async()=>{
   let t=performance.now(),n=0
   while(performance.now()-t<3400){await new Promise(requestAnimationFrame);n++}
   return {n,elapsed:performance.now()-t,screen:document.body.dataset.screen,sim:stage.t}
  })
  console.log(metrics)
 }finally{await b.close()}
})()
