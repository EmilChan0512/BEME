'use strict'
// NODE_PATH=… node test/crossing-facing.cjs
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch}=require('./browser.cjs')
const game=path.resolve(__dirname,'../../折阵·星环渡.html')
const story=require('node:fs').existsSync(game)
const url=pathToFileURL(story?game:path.resolve(__dirname,'../../折阵·断桥-美术试作.html')).href
launch(async({p,size})=>{
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>1})
 for(const [w,h] of [[1440,900],[390,844]]){
  await size(w,h)
  await p.goto(url+'?width='+w+(story?'#first':'#heroes/mage'))
  const samples=await p.evaluate(story=>{
   if(stage.phase!=='plan')throw Error('Expected a fresh battle')
   if(story)Game.perform()
   const s=story?stage:{...stage,phase:'fight',goal:{x:10.5,y:5},hero:{...stage.hero}}
   const h=s.hero,rows=[]
   function until(test){
    while(!test()&&s.phase==='fight'&&s.t<10)Crossing.tick(s)
    if(!test())throw Error('Missing action at '+s.t)
   }
   // Read the actual belt and both eye transforms. Local -Y is forward.
   // Averaging the eyes cancels their opposite angles on the curved face.
   function check(label,q){
    const draw=inset,eyes=new Set(),counts=[faces.n,lines.n,shadows.n]
    let body
    inset=(m,x,y,z,width,height,color,...rest)=>{
     if(color==='gold')body=m
     if(color==='onyx')eyes.add(m)
     draw(m,x,y,z,width,height,color,...rest)
    }
    try{HeroArt.model(s,s.t)}finally{
     inset=draw
     ;[faces.n,lines.n,shadows.n]=counts
    }
    if(!body||eyes.size!==2)throw Error('Missing mage geometry')
    const dx=q.x-h.x,dy=q.y-h.y
    function error(parts){
     let x=0,y=0
     for(const m of parts){x-=m[6];y-=m[7]}
     return Math.abs(Math.atan2(x*dy-y*dx,x*dx+y*dy))*180/Math.PI
    }
    rows.push({label,body:error([body]),face:error(eyes)})
   }
   // The shared renderer also ships without the standalone level. Exercise
   // its real mage geometry with a moving target and a queued ground spell.
   if(!story){
    useMaterials(Orrery.skin)
    const enemy={x:h.x-4,y:h.y,z:0,r:.4},point={x:h.x+4,y:h.y}
    h.wind={k:'prism',q:enemy,loc:{...enemy},from:0,end:.18}
    s.pendingStar=point
    check('折光起手',enemy)
    enemy.y+=2
    check('折光追踪',enemy)
    h.wind={k:'nova',q:point,loc:point,from:0,end:.54}
    check('反向指定星落',point)
    return rows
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
   if(!s.pendingStar)throw Error('Expected queued Starfall at '+s.t+' with cooldown until '+h.ready.nova)
   check('星落排队期间的引星涡',h.wind.loc)
   until(()=>h.wind?.k==='nova')
   check('反向指定星落',point)
   until(()=>!h.wind)
   check('星落出手',point)
   return rows
  },story)
  for(const row of samples)assert(row.body<.01&&row.face<3,w+'px '+JSON.stringify(row))
  console.log(w+'px',samples.map(r=>r.label).join('、'),'朝向通过')
 }
}).catch(e=>{console.error(e);process.exitCode=1})
