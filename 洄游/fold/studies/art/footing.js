'use strict'
// A contact displaces a handful of inlaid bridge stones, below actors, spells
// and contact shadows. The cached field and the world projection stay fixed.
const Footing=(()=>{
 const quiet=matchMedia('(prefers-reduced-motion: reduce)')
 const slabs=[]
 function reset(){slabs.length=0}
 function add(x,y,outline){
  const path=new Path2D()
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(const [a,b] of outline){
   const [u,v]=project(a,b)
   path.lineTo(u,v)
   left=Math.min(left,u);right=Math.max(right,u)
   top=Math.min(top,v);bottom=Math.max(bottom,v)
  }
  path.closePath()
  // Copy only this stone, aligned to the source pixels even on HiDPI.
  const u=Math.floor(left*D)-1,v=Math.floor(top*D)-1
  const w=Math.ceil(right*D)+1-u,h=Math.ceil(bottom*D)+1-v
  slabs.push({x,y,path,u,v,w,h})
 }
 function draw(s,g,field){
  if(quiet.matches||!s.fx.length)return
  const contacts=s.fx.filter(q=>(q.kind==='quake'||q.landing)&&q.age<.29)
  if(!contacts.length)return
  const depth=Math.min(3,S*.064)
  for(const slab of slabs){
   let fall=0,slip=0
   for(const q of contacts){
    const dx=slab.x-q.x,dy=slab.y-q.y
    const light=q.landing&&!q.landing.heavy
    const reach=light?1.17:1.8
    const d2=dx*dx+dy*dy
    if(d2>=reach*reach)continue
    // The loaded slab sinks first. A smaller recoil reaches its neighbours
    // a few ticks later. Use simulation age so pause and seeking agree.
    const t=q.age-Math.sqrt(d2)*.027
    if(t<=0||t>=.25)continue
    const force=q.landing?(light?.42:1.08)*clamp(q.landing.speed/11,.48,1.1):1
    // A broad heavy foot also bears on the exposed stones either side.
    const load=1-(d2/(reach*reach))**2
    const drop=depth*force*load*1.54*sin(37*t)*Math.exp(-11*t)
    // Superposed contacts share one stone and never amplify each other.
    if(Math.abs(drop)>Math.abs(fall)){fall=drop;slip=dx*drop*.22}
   }
   if(Math.abs(fall)*D<.14)continue
   const {path,u,v,w,h}=slab
   g.save()
   // As the face sinks, its rear joint opens. On the rebound the near
   // edge rises above the next slab. Keep the stone itself fully opaque.
   g.globalAlpha=Math.min(1,Math.abs(fall)*D)
   g.fillStyle='#14223b'
   g.fill(path)
   g.globalAlpha=1
   if(fall>0)g.clip(path)
   g.translate(slip,fall)
   g.clip(path)
   g.drawImage(field,u,v,w,h,u/D,v/D,w/D,h/D)
   g.restore()
  }
 }
 return {reset,add,draw}
})()
