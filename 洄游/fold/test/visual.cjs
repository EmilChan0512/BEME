// Render fixed poses in an offline browser for regression review.
'use strict'
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.join(__dirname,'..','src')
const read=k=>fs.readFileSync(path.join(root,k+'.js'),'utf8')
const src=['content','monsters','campaign','combat','records','skins','geometry','models','pilot','world'].map(read).join('\n')
const out=fs.mkdtempSync(path.join(process.env.QA_OUTPUT||require('os').tmpdir(),'art-'))
console.log(out)
;(async()=>{
  const browser=await chromium.launch({headless:true,channel:'chrome'})
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900},offline:true})
    const errors=[]
    page.on('pageerror',e=>{errors.push(e);console.log(e)})
    await page.setContent('<body style="margin:0;background:#afadae"><style>canvas{width:100vw;height:100vh;position:fixed;inset:0}</style><canvas id="world"></canvas><canvas id="marks"></canvas><script>'+src+'</script>')
    async function pose(label,screen,origin,day,t=0,decor=0){
      const r=await page.evaluate(({screen,origin,day,t,decor})=>{
        resize()
        const s=newRun({seed:1000,mode:'rush',origin})
        s.index=day-1
        prepare(s)
        if(t){begin(s);for(let i=0;i<t*60;i++)tick(s)}
        drawWorld(s,t||1.55,{screen,decor})
        return [canvas.width,canvas.height,gl&&gl.getError()]
      },{screen,origin,day,t,decor})
      assert.equal(r[2],0)
      await page.screenshot({path:path.join(out,label+'.png')})
    }
    await pose('title','title','arc',1)
    await pose('forge','title','forge',1,0,1)
    await pose('swarm','title','swarm',1,0,2)
    await pose('opening','field','arc',1)
    await pose('wall','field','arc',1,3.56)
    await pose('wing','field','swarm',3,.34)
    await pose('ram','field','forge',4,1)
    await page.setViewportSize({width:390,height:844})
    await pose('mobile','title','arc',1)
    await pose('phone','field','arc',1,1.27)
    assert.equal(errors.length,0)
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
