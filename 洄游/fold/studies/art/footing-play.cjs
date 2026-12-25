'use strict'
// Compare the three live render passes with and without a single real contact,
// keeping the combat tick, camera, spells, shadows and poses identical.
const assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch}=require('../../test/browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../../折阵·断桥-美术试作.html')).href

async function sample(p,scene,wall=false){
 await p.goto(url+'#'+(scene==='heroes'?'heroes/mage':'physics/'+scene))
 await p.waitForFunction(id=>stage?.lab?.scene===id,scene)
 return p.evaluate(({scene,wall})=>{
  LabUI.action('labRun');arenaUI.paused=true
  const s=stage,step=scene==='stomp'||scene==='heroes'
  let contact
  for(let i=0;i<1100&&!contact;i++){
   Bridge.tick(s)
   if(scene==='heroes'&&!s.stats.heroMeteors)continue
   if(scene==='stomp'&&s.stats.steps<4)continue
   contact=s.fx.find(q=>!q.age&&q.kind===(wall?'breach':step?'quake':'smash'))
  }
  if(!contact)throw Error('Missing contact in '+scene)
  for(let i=0;i<4;i++)Bridge.tick(s)
  const events=s.fx,rest=events.filter(q=>q!==contact)
  const [x,y]=screenPt(contact),r=Math.round(S*D*3.5),w=2*r
  const u=Math.round(x*D)-r,v=Math.round(y*D)-r
  const read=c=>c.getImageData(u,v,w,w).data
  // The mesh backing store supersamples independently of the 2D layers.
  const a=Math.round(x*canvas.width/W)-r,b=Math.round(y*canvas.height/H)-r
  function draw(fx){
   s.fx=fx
   bridgeScene(s,s.t,arenaUI)
   const units=new Uint8Array(w*w*4)
   if(gl)gl.readPixels(a,canvas.height-b-w,w,w,gl.RGBA,gl.UNSIGNED_BYTE,units)
   else units.set(flat.getImageData(a,b,w,w).data)
   return {units,marks:read(ctx),ground:read($('depths').getContext('2d'))}
  }
  function diff(a,b){
   let count=0,extent=0
   for(let i=0;i<a.length;i+=4){
    if(Math.max(...[0,1,2,3].map(c=>Math.abs(a[i+c]-b[i+c])))<10)continue
    count++
    const k=i/4
    extent=Math.max(extent,Math.hypot(k%w-r,Math.floor(k/w)-r)/(S*D))
   }
   return {count,extent}
  }
  // Chrome can change its Canvas raster backend after repeated pixel reads.
  draw(events);draw(events)
  const live=draw(events)
  const paused=diff(live.ground,draw(events).ground)
  const stacked=diff(live.ground,draw([...events,{...contact}]).ground)
  const late=draw([...rest,{...contact,age:.31}])
  const clean=draw(rest)
  const gait=s.enemies.map(e=>e.gait)
  for(const e of s.enemies)e.gait=0
  const plain=draw(rest)
  s.enemies.forEach((e,i)=>e.gait=gait[i])
  draw(events)
  return {scene,scale:S,marks:diff(live.marks,clean.marks).count,units:diff(live.units,clean.units).count,
   stones:diff(plain.units,clean.units).count,ground:diff(live.ground,clean.ground),
   paused:paused.count,stacked:stacked.count,settled:diff(late.ground,clean.ground).count,
   strike:rest.some(q=>q.kind==='heroFX'&&q.type==='strike')}
 },{scene,wall})
}
function check(q){
 assert.equal(q.marks,0,q.scene+' drew a ground contact over the actors')
 assert.equal(q.units+q.stones,0,q.scene+' threw extra meshes')
 assert(q.ground.count>8&&q.ground.extent<2.3,q.scene+' did not move just the nearby stone')
 assert.equal(q.paused+q.stacked+q.settled,0,'movement accumulated or failed to settle')
}
launch(async({p,size})=>{
 const frames=[]
 for(const id of ['stomp','pile','heroes','mortar'])frames.push(await sample(p,id))
 console.log(frames)
 frames.slice(0,3).forEach(check)
 assert(frames[2].strike,'missing simultaneous meteor')
 assert(frames[3].marks>80&&frames[3].units>0,'mortar lost its blast')
 const wall=await sample(p,'pile',true)
 assert.equal(wall.marks,0,'wall collision projected a second ring under landing enemies')
 assert(wall.units>0,'wall lost its debris')
 await size(390,844)
 const phone=await sample(p,'stomp')
 check(phone)
 await p.emulateMedia({reducedMotion:'reduce'})
 const quiet=await sample(p,'heroes')
 assert.equal(quiet.marks+quiet.units+quiet.stones+quiet.ground.count,0,'reduced motion')
 console.log('Desktop, phone, reduced motion, pause, stacking and recovery OK')
}).catch(e=>{console.error(e);process.exitCode=1})
