'use strict'
const path = require('node:path'), fs=require('node:fs')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../../折阵·第七日.html'))).href
function makeOutput(prefix) {
  return fs.mkdtempSync(path.join(process.env.QA_OUTPUT || require('node:os').tmpdir(), prefix+'-'))
}
async function launch(callback,options={}){
  const b=await chromium.launch({channel:process.env.FOLD_BROWSER||'chrome',headless:true})
  try{
    const c=await b.newContext({viewport:{width:1440,height:900},offline:true,hasTouch:true,...options})
    const p=await c.newPage()
    p.setDefaultTimeout(4000)
    const errors=[]
    p.on('pageerror',e=>{errors.push(e);console.error(e)})
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected network '+r.url())})
    const tap=async(action,arg)=>p.locator('[data-act="'+action+'"]'+(arg===undefined?'':'[data-arg="'+arg+'"]')).filter({visible:true}).first().tap()
    const pos=async(x,y,z=0)=>p.evaluate(([x,y,z])=>project(x,y,z),[x,y,z])
    const hit=async(...v)=>p.touchscreen.tap(...await pos(...v))
    const size=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(135)}
    const shot=async(out,label)=>{await p.waitForTimeout(135);await p.screenshot({path:path.join(out,label+'.png')})}
    const state=async()=>p.evaluate(()=>[game.phase,game.index,game.money,game.towers.length,game.hp])
    await callback({p,c,b,errors,tap,pos,hit,size,shot,state})
    if(errors.length)throw Error(errors.join('\n'))
  }finally{await b.close()}
}
module.exports={launch,url,makeOutput}
