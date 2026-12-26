// The jelly renderer is assembled in one closure, separate from all simulation state.
// Local model axes are X right, Y up, +Z forward. The game uses X, -Z, Y.
const T=THREE, {Clay,turn,v}=ClayTools, PI=Math.PI, HPI=PI/2, sides=[-1,1]
const TAU=2*PI,{sin,cos}=Math
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n))
const mix=(a,b,t)=>a+(b-a)*t
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
let view,jellyGL
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const tint={
  navy:0x27375e,deep:0x102c43,blue:0x1076c2,sea:0x059d9d,cove:0x086772,
  aqua:0x4ae9ec,glass:0xbdfdf7,gold:0xf1a638,lemon:0xffda64,rim:0xffe8a4,
  wood:0x753e2b,oak:0xae6335,honey:0xeab26e,cocoa:0x572e25,plank:0xd99855,
  iron:0x344858,ironDark:0x202939,cream:0xfff3cf,white:0xfffef8,red:0xec393f,
  rose:0xa52044,berry:0x702449,ink:0x281c37,melon:0xff7553,leaf:0x57aa5d
}
const {navy,deep,blue,sea,cove,aqua,glass,gold,lemon,rim,wood,oak,honey,cocoa,plank,
  iron,ironDark,cream,white,red,rose,berry,ink,melon,leaf}=tint
const zero=turn()
const lathe=(n,draw)=>Array.from({length:n},(_,i)=>draw(TAU*i/n,i))
const clay=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.026})
const jelly=new T.MeshStandardMaterial({vertexColors:true,roughness:.245,metalness:.035})
const unlit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const glassTile=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.26,depthWrite:false})
class Model extends Clay {
  cyl(x,y,z,r,h,c,top=r,n=14){
    this.pole([x,y-h/2,z],[x,y+h/2,z],r,c,top,n)
  }
  bead(x,y,z,r,c,n=8){this.oval(x,y,z,r,r,r,c,n)}
  // A smooth ellipsoid with additional rings on the visible shoulders.
  blob(x,y,z,w,h,d,c,q=zero,n=16){
    this.place(x,y,z,q,()=>{
      this.layers(c,[[-.999,.044,.68],[-.88,.475,.76],[-.56,.828,.90],
        [-.18,.986,.97],[.18,.986,1],[.56,.828,1.045],[.88,.475,1.06],[.999,.044,1.09]]
        .map(([a,b,k])=>[a*h,b*w,b*d,k]),n)
    })
  }
  ring(x,y,z,r,w,c,q=zero,n=18){
    this.place(x,y,z,q,()=>this.tube(lathe(n,t=>[r*cos(t),0,r*sin(t)]),w,c,6,true))
  }
  jewel(x,y,z,r,h,c,q=zero,n=6){
    this.place(x,y,z,q,()=>this.layers(c,[[-h*.55,.018*r,.018*r,.72],[-h*.08,r,r,.93],
      [h*.26,r*.84,r*.84,1.05],[h*.5,r*.17,r*.17,1.45]],n))
  }
  // Faceted compass stars, standing on the XY plane and facing the lens.
  star(x,y,z,r,c,points=5,q=zero,ratio=.51){
    this.place(x,y,z,q,()=>{
      const rim=lathe(points*2,(a,i)=>[sin(a)*r*(i%2?ratio:1),cos(a)*r*(i%2?ratio:1),0])
      for(let i=0;i<rim.length;i++){
        const a=rim[i],b=rim[(i+1)%rim.length]
        this.face(c,[0,0,r*.31],b,a)
        this.face(c,[0,0,-r*.16],a,b)
      }
    })
  }
  crest(x,y,z,k,c,q=zero){
    this.place(x,y,z,q,()=>{
      this.star(0,0,0,.86,c,4,zero,.41)
      this.ring(0,0,0,.519,.055,c,turn(HPI),12)
    },v(k,k,k))
  }
  band(x,y,z,r,h,c,n=14){
    this.place(x,y,z,zero,()=>this.layers(c,[[-h/2,r*.91,r*.91,.69],[-h*.24,r],[h*.26,r],[h*.5,r*.92,r*.92,1.13]],n))
  }
  bolt(x,y,z,w=.05,c=lemon){this.cyl(x,y,z,w,.025,c,w*.86,6)}
  // The paths and meadow are built in map coordinates. Everything attached
  // to one moving part is baked together, including its small decorations.
  at(x,y,h,yaw,fn,k=1){this.place(x,h,-y,turn(0,yaw),fn,v(k,k,k))}
  bake(mat=clay){
    const mesh=this.finish(mat)
    mesh.geometry.computeBoundingSphere()
    return mesh
  }
}
function makeModel(fn,mat=clay){
  const b=new Model()
  fn(b)
  return b.bake(mat)
}
const vec1=v(1,1,1)
function matrix(x=0,y=0,z=0,yaw=0,tilt=0,roll=0,k=1){
  const scale=k?.isVector3?k:k===1?vec1:v(k,k,k)
  return new T.Matrix4().compose(v(x,y,z),turn(tilt,yaw,roll),scale)
}
const child=(parent,...args)=>matrix(...args).premultiply(parent)
const place=(x,y,z=0,...r)=>matrix(x,z,-y,...r)
const atUnit=(p,h=0,...r)=>place(p.x,p.y,(p.z||0)+h,...r)
// One GPU batch per moving part, shared between a single toy and a swarm.
// Each batch grows geometrically. No geometry or materials are allocated per tick.
const actors=new T.Group(), batches=new Map(), whiteTone=new T.Color(0xffffff)
function part(name,pose,build,mat=clay,color=whiteTone){
  let bucket=batches.get(name)
  if(!bucket){
    const sample=makeModel(build,mat)
    bucket={model:sample,used:0}
    batches.set(name,bucket)
  }
  let mesh=bucket.mesh
  if(!mesh||bucket.used>=mesh.instanceMatrix.count){
    const cap=mesh?mesh.instanceMatrix.count*2:2
    const next=new T.InstancedMesh(bucket.model.geometry,mat,cap)
    next.frustumCulled=false
    next.name=name
    next.castShadow=mat!==unlit&&mat!==glassTile
    next.receiveShadow=true
    next.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if(mesh){
      next.instanceMatrix.array.set(mesh.instanceMatrix.array)
      next.setColorAt(0,whiteTone)
      next.instanceColor.array.set(mesh.instanceColor.array)
      actors.remove(mesh);mesh.dispose()
    }
    mesh=bucket.mesh=next
    actors.add(mesh)
  }
  mesh.setMatrixAt(bucket.used,pose)
  mesh.setColorAt(bucket.used++,color)
}
function commitParts(){
  for(const b of batches.values()){
    const mesh=b.mesh
    mesh.count=b.used
    mesh.visible=!!b.used
    if(b.used)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    b.used=0
  }
}
function scatter(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function coin(b,x,y,z,r,c=gold){
  b.band(x,y,z,r,.075,c,12)
  b.bolt(x,y+.035,z,r*.58,rim)
}
function crate(b,x,y,z,k=.65,yaw=.23){
  b.at(x,-z,y,yaw,()=>{
    b.box(0,.5,0,1,1,1,oak,.042)
    for(const d of sides){
      b.box(.45*d,.5,0,.1,1.08,1.07,honey,.023)
      b.box(0,.5,.45*d,.93,1.08,.1,honey,.023)
      b.box(0,.5,.511*d,.115,1.25,.068,plank,.012,turn(0,0,.78))
    }
    b.box(0,1.024,0,.105,.063,1.23,honey,.018,turn(0,.76))
  },k)
}
