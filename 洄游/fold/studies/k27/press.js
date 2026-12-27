const T=THREE,PI=Math.PI,tau=PI*2,{sin,cos,hypot,sqrt,min,max,abs}=Math
const sat=v=>min(1,max(0,v))
const ink=0x192227,coal=0x10181d,iron=0x455158,grey=0x79868a,
 bone=0xf5ebca,stone=0xc4baa1,red=0xe53a1a,darkRed=0x8c2216,
 brass=0xe69839,teal=0x238b90,chalk=0xfff8dd,ice=0x78fff3,hot=0xff4917
const rand32=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function paint(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 return c
}
function castings(canvas,context){
 const ren=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 ren.setClearColor(0,0)
 ren.shadowMap.enabled=true
 ren.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,330)
 const sun=new T.DirectionalLight(0xffebce,2.38)
 sun.castShadow=true
 sun.shadow.mapSize.set(1536,1536)
 sun.shadow.bias=-.00022
 const rim=new T.DirectionalLight(0xff7252,1.32)
 rim.position.set(6,5,-1)
 const sky=new T.HemisphereLight(0xe4f6ff,0xb4bdcc,1.27)
 sky.position.set(0,0,1)
 scene.add(sun,sun.target,rim,sky)
 // Cast metal, enamel and concrete share grain, oxide and a lightly pitted finish.
 const rand=rand32(742)
 const rough=new T.CanvasTexture(paint(512,512,(c,w,h)=>{
  const a=c.createImageData(w,h)
  for(let i=0;i<a.data.length;i+=4){
   let n=rand()<.015?50+rand()*120:192+rand()*62
   a.data.set([n,n,n,255],i)
  }
  c.putImageData(a,0,0)
  for(let i=0;i<800;i++){
   c.fillStyle='rgba(29,22,13,'+rand()*.28+')'
   c.fillRect(rand()*w,rand()*h,rand()*1.25,rand()**5*32+.6)
  }
  for(let i=0;i<24;i++){
   c.fillStyle='rgba(21,11,0,0.055)'
   c.fillRect(rand()*w,0,rand()*43,h)
  }
 }))
 rough.wrapS=rough.wrapT=T.RepeatWrapping
 rough.anisotropy=4
 const enamel=new T.MeshPhongMaterial({map:rough,shininess:27,specular:0x56595c})
 // The foundations fade into the same coloured haze as the distant skyline.
 enamel.onBeforeCompile=shader=>{
  shader.vertexShader='varying float altitude;\n'+shader.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n altitude = (instanceMatrix * vec4(transformed, 1.)).z;')
  shader.fragmentShader='varying float altitude;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
   'outgoingLight = mix(outgoingLight,vec3(.008,.025,.032),.97*smoothstep(1.7,14.,-altitude));\n#include <opaque_fragment>')
 }
 const glow=new T.MeshBasicMaterial()
 const pool=new Map(),types={},M=new T.Matrix4(),local=new T.Matrix4(),rotation=new T.Euler(),
  v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),col=new T.Color(),stack=[]
 const torus=new T.TorusGeometry(1,.035,6,56)
 const cyl=(n=32,a=1,b=1)=>new T.CylinderGeometry(a,b,1,n).rotateX(PI/2)
 Object.assign(types,{
  box:new T.BoxGeometry(),cyl:cyl(),bolt:cyl(8),cone:cyl(16,.01),cut:cyl(32,.78),
  orb:new T.SphereGeometry(1,24,16),shell:new T.SphereGeometry(1,88,58),
  tire:torus,hoop:new T.TorusGeometry(1,.008,6,96),
  blade:new T.CylinderGeometry(.6,1,1,3).rotateX(PI/2),
  jewel:new T.OctahedronGeometry(1)
 })
 const fade=new T.CanvasTexture(paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(let [t,a] of [[0,1],[.12,.74],[.33,.29],[.65,.066],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 }))
 const flare=new T.MeshBasicMaterial({map:fade,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const shadow=new T.MeshBasicMaterial({map:fade,color:0x141619,transparent:true,opacity:.93,depthWrite:false})
 types.flat=new T.PlaneGeometry()
 function batch(id,material){
  let b=pool.get(id)
  if(!b){b={geo:types[id.split(':')[0]],mat:material,used:0};pool.set(id,b)}
  if(!b.mesh||b.used>=b.mesh.instanceMatrix.count){
   const old=b.mesh
   const mesh=b.mesh=new T.InstancedMesh(b.geo,b.mat,old?old.instanceMatrix.count*2:8)
   mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.receiveShadow=mesh.castShadow=b.mat===enamel
   if(old){
    mesh.instanceMatrix.array.set(old.instanceMatrix.array)
    mesh.setColorAt(0,col);mesh.instanceColor.array.set(old.instanceColor.array)
    scene.remove(old);old.dispose()
   }
   scene.add(mesh)
  }
  return b
 }
 function pose(x,y,z,rz,rx,ry,w,h,d){
  return local.compose(v.set(x,y,z),q.setFromEuler(rotation.set(rx,ry,rz,'ZXY')),s.set(w,h,d))
 }
 function group(x,y,z,rz=0,rx=0,ry=0,size=1){
  const k=stack.length
  if(!frames[k])frames[k]=new T.Matrix4()
  stack.push(frames[k].copy(M))
  M.multiply(pose(x,y,z,rz,rx,ry,size,size,size))
 }
 const frames=[]
 function end(){M.copy(stack.pop())}
 function shape(id,x,y,z,w,h,d,color,rz=0,rx=0,ry=0,mat=enamel){
  const b=batch(id+(mat===glow?':glow':mat===shadow?':ao':mat===flare?':flare':''),mat)
  const i=b.used++
  b.mesh.setMatrixAt(i,pose(x,y,z,rz,rx,ry,w,h,d).premultiply(M))
  b.mesh.setColorAt(i,col.setHex(color))
 }
 const box=(x,y,z,w,h,d,c,a=0,b=0,t=0,m)=>shape('box',x,y,z,w,h,d,c,a,b,t,m)
 const disc=(x,y,z,r,h,c,k='cyl',m)=>shape(k,x,y,z,r,r,h,c,0,0,0,m)
 const orb=(x,y,z,r,c,k='orb',m)=>shape(k,x,y,z,r,r,r,c,0,0,0,m)
 const ring=(x,y,z,r,c,thin=false,m)=>shape(thin?'hoop':'tire',x,y,z,r,r,r,c,0,0,0,m)
 function line(a,b,r,c,mat,wide){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
  shape(wide?'box':'bolt',a[0]+dx/2,a[1]+dy/2,a[2]+dz/2,wide||r,wide?r:r,hypot(dx,dy,dz),c,
   Math.atan2(-dx,dy),-Math.atan2(hypot(dx,dy),dz),0,mat)
 }
 function ao(x,y,z,r){shape('flat',x,y,z+.016,r*3.4,r*3.4,1,0xffffff,0,0,0,shadow)}
 function light(x,y,z,r,c=hot){
  const b=batch('flat:flare',flare),i=b.used++
  v.set(x,y,z).applyMatrix4(M)
  b.mesh.setMatrixAt(i,local.compose(v,camera.quaternion,s.setScalar(r*M.getMaxScaleOnAxis())))
  b.mesh.setColorAt(i,col.setHex(c))
 }
 const tags={}
 function tag(label,x,y,z,w,h,color=bone,rz=0,rx=0){
  const id='label'+label
  if(!tags[id]){
   const texture=new T.CanvasTexture(paint(512,160,c=>{
    c.fillStyle='white';c.font='144px Impact,Arial Black,sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.scale(492/c.measureText(label).width,1);c.fillText(label,256/c.getTransform().a,86)
   }))
   texture.anisotropy=4
   tags[id]=new T.MeshBasicMaterial({map:texture,alphaTest:.45,side:T.DoubleSide})
   types[id]=types.flat
  }
  shape(id,x,y,z,w,h,1,color,rz,rx,0,tags[id])
 }
 function lens(w,h,scale,X,Y,Z,a,c,poster){
  const r=sqrt(1-c*c)
  camera.up.set(0,0,1)
  camera.position.set(X+sin(a)*r*145,Y-cos(a)*r*145,Z+c*145)
  camera.lookAt(X,Y,Z)
  let dx=w/scale/2,dy=h/scale/2
  Object.assign(camera,{left:-dx,right:dx,bottom:-dy,top:dy})
  camera.updateProjectionMatrix()
  const d=poster?2.45:max(10,min(43,dx*1.04+4))
  sun.position.set(X-d*1.6,Y-d*1.18,Z+d*2.15)
  sun.target.position.set(X,Y,Z)
  sun.shadow.normalBias=d*.0014
  Object.assign(sun.shadow.camera,{left:-d,right:d,bottom:-d,top:d,near:.1,far:d*6})
  sun.shadow.camera.updateProjectionMatrix()
  for(const b of pool.values())b.used=0
 }
 function flush(){
  for(const b of pool.values()){
   const m=b.mesh
   m.visible=b.used>0;m.count=b.used
   if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
  }
  ren.setViewport(0,0,canvas.width,canvas.height)
  ren.render(scene,camera)
 }
 return {box,disc,orb,ring,line,light,ao,group,end,shape,tag,glow,lens,flush,types,sun,rim,sky}
}
