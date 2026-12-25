'use strict'
// Inspect the actual projected mesh, independently of colour changes and particles.
// A strike must move the victim, leave misses alone, and preserve the simulation.
const assert=require('node:assert/strict')
const sharp=require('sharp')
const {launch}=require('../../test/browser.cjs')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(__dirname,'../../../折阵·断桥-美术试作.html')).href
launch(async({p,tap})=>{
 await p.goto(url)
 await p.waitForFunction(()=>stage.hero.role==='mage')
 const report=await p.evaluate(()=>{
  function bounds(s,e){
   const start=faces.n,edgeStart=lines.n
   PhysicsArt.body(s,e,s.t,true)
   const xs=[],ys=[]
   for(let i=start;i<faces.n;i+=6){xs.push(faces.data[i]);ys.push(faces.data[i+1])}
   faces.n=start;lines.n=edgeStart
   return [(Math.min(...xs)+Math.max(...xs))*.5/S,(Math.max(...ys)-Math.min(...ys))/S]
  }
  function delta(e){
   // A copy in a fresh arena has the identical walking pose, without the impact.
   const clean=bounds({...stage},{...e}),live=bounds(stage,e)
   return live.map((n,i)=>n-clean[i])
  }
  function run(){
   LabUI.action('labRun');arenaUI.paused=true
  }
  function rail(from,kind,amount){
   run()
   const s=stage,e=Bridge.spawn(s,kind,false)
   Object.assign(e,{x:0,y:5,entry:0})
   const gun=Bridge.on(s,'rail')
   gun.x=from;gun.y=5
   Bridge.hurt(s,e,amount,gun)
   const before=[e.x,e.y,e.z,e.run,e.hp,e.skid,e.stun]
   s.t+=.1
   const recoil=delta(e)
   const click=LabInspect.hit(s,...project(e.x+recoil[0],e.y,Dynamics.center(e)))?.unit===e
   s.t+=.78
   const late=delta(e)
   return {recoil,late,click,before,after:[e.x,e.y,e.z,e.run,e.hp,e.skid,e.stun]}
  }
  const right=rail(4,'bud',28),left=rail(-4,'bud',28),heavy=rail(4,'king',28),zero=rail(4,'bud',0)
  run()
  const s=stage
  while(!s.stats.heroMeteors&&s.t<6)Bridge.tick(s)
  const hit=s.enemies.filter(e=>e.hp<e.max&&e.flash>.06)
  const moves=hit.map(e=>delta(e))
  const unhurt=s.enemies.filter(e=>e.hp===e.max).map(e=>delta(e))
  // The vortex collapses most of the first group onto the centre. The next
  // landing is offset and has distinct survivors on both sides.
  while(s.stats.heroMeteors<2&&s.t<6)Bridge.tick(s)
  const drop=s.fx.find(q=>q.type==='strike'&&q.age===0)
  const victims=s.enemies.filter(e=>e.flash>.06).map(e=>({e,x:e.x-drop.x,y:e.y-drop.y}))
  for(let f=0;f<6;f++)Bridge.tick(s)
  const spread=victims.filter(v=>Math.abs(v.x)>.48&&Math.abs(v.x)>Math.abs(v.y)*.65).map(v=>[v.x,delta(v.e)[0]])
  return {right,left,heavy,zero,moves,unhurt,spread}
 })
 console.log('Rail displacement (tiles)',report.right.recoil[0].toFixed(3),report.left.recoil[0].toFixed(3),'Heavy',report.heavy.recoil[0].toFixed(3))
 assert(report.right.recoil[0]<-.08,'right-hand rail must kick the body left')
 assert(report.left.recoil[0]>.08,'left-hand rail must kick the body right')
 assert(Math.abs(report.heavy.recoil[0])<Math.abs(report.right.recoil[0]),'heavy armor should resist more')
 assert.deepEqual(report.zero.recoil,[0,0],'zero damage should not displace enemies')
 for(const result of [report.left,report.right,report.heavy]){
  assert.deepEqual(result.after,result.before,'rendering changed game state')
  assert.deepEqual(result.late,[0,0],'body did not settle')
  assert(result.click,'recoiling enemy not selectable')
 }
 assert.equal(report.moves.length,8,'first meteor fixture changed')
 assert(report.moves.every(([,height])=>height<-.025),'the first meteor should compress each victim on contact')
 assert(report.unhurt.every(([x,h])=>x===0&&h===0),'a missed unit recoiled')
 assert(report.spread.length>=2&&report.spread.every(([x,dx])=>x*dx>0),'meteor recoil must radiate from the landing site')
 await tap('labRepeat')
 await tap('labCue')
 await p.waitForFunction(()=>arenaUI.paused&&stage.stats.heroMeteors>0)
 await p.waitForTimeout(300)
 const frame=()=>p.screenshot({clip:{x:460,y:320,width:450,height:210}}).then(b=>sharp(b).removeAlpha().raw().toBuffer())
 const a=await frame(),clock=await p.evaluate(()=>stage.t)
 await p.waitForTimeout(360)
 const b=await frame()
 assert.equal(await p.evaluate(()=>stage.t),clock)
 // Chrome may re-rasterize a few anti-aliased pixels on a repeated GPU draw.
 let changed=0
 for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>12)changed++
 assert(changed<a.length*.002,'paused impact evolved: '+changed+' channels')
 const shock=await p.evaluate(()=>{
  const s=stage,events=s.fx
  const visible=events.find(e=>e.type==='strike'&&e.age<.15)
  const [x,y]=screenPt(visible)
  const ground=()=>{
   Oddities.paint(s,s.t)
   return document.querySelector('#depths').getContext('2d').getImageData(D*x-35,D*y-30,70,60).data
  }
  const struck=ground()
  s.fx=events.filter(e=>e!==visible)
  const clean=ground()
  s.fx=events
  return struck.reduce((n,v,i)=>n+Number(Math.abs(v-clean[i])>35),0)
 })
 assert(shock>120,'the meteor blast should illuminate the bridge behind the bodies')
 const result=await p.evaluate(()=>{
  // Two otherwise identical killing shots should throw the pieces in
  // opposite directions. Measure the fallen enemy's mesh, without particles.
  function fragments(from){
   LabUI.action('labRun');arenaUI.paused=true
   const s=stage,e=Bridge.spawn(s,'bud',false)
   Object.assign(e,{x:-4,y:5,entry:0})
   const gun=Bridge.on(s,'rail')
   gun.x=from;gun.y=5
   Bridge.hurt(s,e,1000,gun)
   s.enemies=[]
   s.t+=.18
   const start=faces.n,edgeStart=lines.n
   PhysicsArt.model(s)
   let sum=0,n=0
   for(let i=start;i<faces.n;i+=6){
    sum+=(faces.data[i]-project(-4,5)[0])/S;n++
   }
   faces.n=start;lines.n=edgeStart
   return n?sum/n:0
  }
  return [fragments(3),fragments(-8)]
 })
 assert(result[0]<-.1&&result[1]>.1,'kills should break apart along the incoming shot: '+result)
 await tap('labHero','oath')
 const steel=await p.evaluate(()=>{
  LabUI.action('labRun');arenaUI.paused=true
  while(!stage.stats.heroCasts.verdict&&stage.phase==='fight'&&stage.t<45)Bridge.tick(stage)
  if(!stage.stats.heroPerformance.verdict.damage)return -1
  bridgeScene(stage,stage.t,arenaUI)
  // Look halfway up the projected blade at the very first damage tick.
  // A sword still hanging in the sky leaves these pixels empty.
  const [x,y]=project(.4,5,3.72)
  const data=ctx.getImageData(x*D-5,y*D-9,10,18).data
  let n=0
  for(let i=0;i<data.length;i+=4)if(data[i]>200&&data[i+1]>145&&data[i+3]>170)n++
  return n
 })
 assert(steel>90,'verdict dealt damage before its blade landed: '+steel)
 console.log('Contact, mass, direction, return, misses, targeting, pause, fracture, ground wave and sword timing passed.')
}).catch(e=>{console.error(e);process.exitCode=1})
