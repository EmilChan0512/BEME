'use strict'
// Inspect the actual submitted Three.js instance matrices, including when
// a queued cast points in the opposite direction from the current action.
const assert=require('node:assert/strict')
const {launch}=require('../../../test/browser.cjs')
const {url}=require('./look.cjs')
launch(async({p,size})=>{
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>1})
 for(const [w,h] of [[1440,900],[390,844]]){
  await size(w,h)
  await p.goto(url(false)+'?width='+w+'#first')
  const rows=await p.evaluate(()=>{
   Game.perform()
   const s=stage,h=s.hero,rows=[]
   function until(test){
    while(!test()&&s.phase==='fight'&&s.t<10)Crossing.tick(s)
    if(!test())throw Error('Expected player action at '+s.t)
   }
   function check(label,q){
    const prototype=THREE.InstancedMesh.prototype,submit=prototype.setMatrixAt
    const parts={}
    prototype.setMatrixAt=function(i,matrix){
     if(['mage/tunic','eyes','mage/tool'].includes(this.name))parts[this.name]=matrix.clone()
     return submit.call(this,i,matrix)
    }
    try{bridgeScene(s,s.t,arenaUI)}finally{prototype.setMatrixAt=submit}
    const dx=q.x-h.x,dy=q.y-h.y
    function error(id){
     const matrix=parts[id].elements,x=matrix[8],y=-matrix[10]
     return Math.abs(Math.atan2(x*dy-y*dx,x*dx+y*dy))*180/Math.PI
    }
    const tip=new THREE.Vector3(0,.93,0).applyMatrix4(parts['mage/tool'])
    const [u,v]=project(tip.x,-tip.z,tip.y),[x,y]=sceneRenderer.hand()
    rows.push({label,body:error('mage/tunic'),eyes:error('eyes'),hand:Math.hypot(x-u,y-v)})
   }
   until(()=>h.wind?.k==='prism')
   const enemy=h.wind.q
   check('折光起手',enemy)
   until(()=>s.t>=h.wind.end-2*dt)
   check('折光追踪',enemy)
   until(()=>!h.wind)
   check('折光出手',h.history[0].place)
   until(()=>h.state==='attack')
   check('普攻',s.fx.findLast(f=>f.type==='basic'))
   until(()=>h.wind?.k==='vortex')
   const point={x:8,y:h.y}
   Game.perform(point)
   if(!s.pendingStar)throw Error('Starfall was not queued')
   check('星落排队中的引星涡',h.wind.loc)
   until(()=>h.wind?.k==='nova')
   check('反向指定星落',point)
   until(()=>!h.wind)
   check('星落出手',point)
   return rows
  })
  console.log(w+'px',rows.length,'casts, max eye error',Math.max(...rows.map(row=>row.eyes)).toFixed(2),'degrees')
  for(const row of rows)assert(row.body<.01&&row.eyes<3&&row.hand<.01,JSON.stringify(row))
 }
}).catch(e=>{console.error(e);process.exitCode=1})
