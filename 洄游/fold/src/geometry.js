'use strict'
// All meshes share a world-space Z axis. Orthographic camera, one hard planar shadow pass,
// flat face colours and a separate depth-tested ink pass for creases and silhouettes.
const $=id=>document.getElementById(id),canvas=$('world'), overlay=$('marks'),ctx=overlay.getContext('2d')
const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:false})
const rgb=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4),16)/255]
const ground=rgb('afadae'),shadow=rgb('0824b6'),ink=rgb('242633')
const palette={
 white:['fdfbfb','ebe9ec','b9bbc4','828799','585f75'],
 metal:['f6f6fc','cbced9','939aad','606778','343848'],
 dark:['888ca2','59627b','3c455e','272c3e','15182a'],
 light:['ffffff','ffffff','ffffff','ffffff','f8f9ff'],
 blue:['aabeea','5273fa','2746dd','1129ad','112267'],
 lilac:['f7eaff','e7bdff','d7a1ff','bf8dee','9959d7'],
 violet:['ebc6ff','cd8aff','ad59ee','8742c2','622a9a'],
 grape:['cb89ff','a05ae7','8334c3','541f9e','37146d'],
 lime:['edffa9','c4ef4f','a3d436','79aa24','487720'],
 hair:['ffffff','f8f7ff','d8dce7','a4acc4','7b839c'],
 porcelain:['fffcfa','f7f3f3','e7e3e8','c9c9d2','abaebc'],
 onyx:['4c5061','323848','252939','181d2d','111528'],
 glass:['dce6ff','b3caff','6d91f6','4565db','243f9d'],
 glow:['efffc5','deff67','c1ff2f','94f637','85de19']
}
for(const k in palette)palette[k]=palette[k].map(rgb)
let W,H,D,S,A,B,scale0,cx,cy
const view={zoom:1,x:0,y:0,low:false}
let C,V
function camera(){
 const ratio=W/H,theta=clamp(.14+(ratio-.58)*.79,.105,1.13)
 A=cos(theta);B=sin(theta)
 C=mix(.795,.695,clamp((ratio-.56)*1.45));V=Math.sqrt(1-C*C)
 const top=H<480?55:82,foot=H<480?43:72
 const spanX=(ratio<.68?11.95:11.5)*A+(ratio<.68?11.85:14.2)*B,spanY=(10.5*B+13.1*A)*C
 scale0=Math.min((W-16)/spanX,(H-top-foot)/(spanY+.22))
 S=scale0*view.zoom
 cx=W*.5+view.x-S*B*5.88
 cy=(H+top-foot)*.5+view.y+S*(C*A*5.88+.44)
}
function project(x,y,z=0){return [cx+S*(A*x+B*y),cy+S*(C*(B*x-A*y)-V*z)]}
function unproject(x,y){
 const u=(x-cx)/S,v=(y-cy)/S/C
 return [A*u+B*v,B*u-A*v]
}
function resize(){
 W=innerWidth;H=innerHeight;D=Math.min(2,Math.max(1,devicePixelRatio))
 // At 1×, a crease can be thinner than one screen pixel. Resolve the world at
 // twice the display resolution when it fits. Keep HUD and input in CSS pixels.
 const native=Math.min(2,devicePixelRatio)
 const target=native<1.6?Math.max(1,2*native):native
 const renderScale=view.low?Math.min(D,1.25):Math.min(target,Math.sqrt(8294400/(W*H)))
 canvas.width=Math.max(1,Math.round(W*renderScale))
 canvas.height=Math.max(1,Math.round(H*renderScale))
 overlay.width=Math.round(W*D);overlay.height=Math.round(H*D)
 ctx.setTransform(D,0,0,D,0,0);camera()
}
const flat=gl?null:canvas.getContext('2d')
let program,buffer,dim,vertexColor
if(gl){
 const shader=(type,source)=>{
  const o=gl.createShader(type);gl.shaderSource(o,source);gl.compileShader(o)
  if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o))
  return o
 }
 program=gl.createProgram()
 gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 p,col; uniform vec2 wh; varying lowp vec3 c; void main(){gl_Position=vec4(p.xy/wh*vec2(2.,-2.)+vec2(-1.,1.),-p.z/64.,1.);c=col;}'))
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float; varying lowp vec3 c; void main(){gl_FragColor=vec4(c,1.);}'))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 dim=gl.getUniformLocation(program,'wh')
 for(const [attr,off] of [['p',0],['col',12]]){
  const a=gl.getAttribLocation(program,attr)
  if(attr==='col')vertexColor=a
  gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,off)
 }
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
}
class Triangles{
 constructor(){this.data=new Float32Array(70000);this.n=0}
 tri(a,b,c,tone){
  if(this.n+18>this.data.length){
   const bigger=new Float32Array(this.data.length*2);bigger.set(this.data);this.data=bigger
  }
  this.vertex(a,tone);this.vertex(b,tone);this.vertex(c,tone)
 }
 vertex(p,c){
  const f=this.data;let n=this.n
  f[n++]=p[0];f[n++]=p[1];f[n++]=p[2];f[n++]=c[0];f[n++]=c[1];f[n++]=c[2];this.n=n
 }
 draw(pilotBegin=this.n){
  if(!this.n)return
  gl.bufferData(gl.ARRAY_BUFFER,this.data.subarray(0,this.n),gl.DYNAMIC_DRAW)
  gl.drawArrays(gl.TRIANGLES,0,pilotBegin/6)
  if(pilotBegin<this.n){
   // Paint a pale silhouette only where the scene hides the pilot. Test against
   // the scene depth without writing to it, then draw the visible facets normally.
   const first=pilotBegin/6,count=(this.n-pilotBegin)/6
   gl.depthMask(false)
   gl.depthFunc(gl.GREATER)
   gl.disableVertexAttribArray(vertexColor)
   gl.vertexAttrib3f(vertexColor,.67,.76,1)
   gl.drawArrays(gl.TRIANGLES,first,count)
   gl.enableVertexAttribArray(vertexColor)
   gl.depthFunc(gl.LEQUAL)
   gl.depthMask(true)
   gl.drawArrays(gl.TRIANGLES,first,count)
  }
  this.n=0
 }
}
const shadows=new Triangles(),faces=new Triangles(),lines=new Triangles()
function flush(pilotBegin=faces.n,pilotLines=lines.n){
 if(gl){
  gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(dim,W,H)
  gl.clearColor(...ground,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  shadows.draw();faces.draw(pilotBegin);lines.draw()
 }else{
  // Painter's fallback for browsers with hardware acceleration disabled.
  flat.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);flat.fillStyle='#afadae';flat.fillRect(0,0,W,H)
  const batch=[]
  for(const layer of [shadows,faces,lines]){
   const f=layer.data
   for(let i=0;i<layer.n;i+=18){
    const actor=layer===faces&&i>=pilotBegin||layer===lines&&i>=pilotLines
    batch.push([f,i,f[i+2]+f[i+8]+f[i+14]+(actor?90:0)])
   }
   layer.n=0
  }
  batch.sort((a,b)=>a[2]-b[2])
  for(const [f,i] of batch){
   flat.fillStyle='rgb('+[f[i+3],f[i+4],f[i+5]].map(x=>Math.round(x*255)).join(',')+')'
   flat.beginPath();flat.moveTo(f[i],f[i+1]);flat.lineTo(f[i+6],f[i+7]);flat.lineTo(f[i+12],f[i+13]);flat.fill()
  }
 }
}
function edge(a,b,w,tone){
 const x=a[0]-b[0],y=a[1]-b[1],len=Math.hypot(x,y)
 if(len<.25)return
 // Bias by a fraction of a screen pixel. A large depth offset exposes hidden
 // strokes through the pod walls when a nearly end-on edge turns toward us.
 const dx=y*w*.5/len,dy=-x*w*.5/len,d=.36/S
 const v=[a[0]+dx,a[1]+dy,a[2]+d],u=[b[0]-dx,b[1]-dy,b[2]+d]
 lines.tri(v,u,[a[0]-dx,a[1]-dy,a[2]+d],tone)
 lines.tri(v,u,[b[0]+dx,b[1]+dy,b[2]+d],tone)
}
const origin=[0,0,0,1,0,0,0,1,0,0,0,1]
function turn(m,x,y,z){
 return [m[3]*x+m[6]*y+m[9]*z,m[4]*x+m[7]*y+m[10]*z,m[5]*x+m[8]*y+m[11]*z]
}
function joint(m,x,y,z,a=0,pitch=0,roll=0){
 const u=turn(m,x,y,z),a0=cos(a),a1=sin(a),c=cos(pitch),s=sin(pitch),r=cos(roll),q=sin(roll)
 return [u[0]+m[0],u[1]+m[1],u[2]+m[2],
  ...turn(m,a0*r+a1*s*q,-a1*r+a0*s*q,-c*q),
  ...turn(m,a1*c,a0*c,s),...turn(m,a0*q-a1*s*r,-a1*q-a0*s*r,c*r)]
}
const at=(...args)=>joint(origin,...args)
const cache=new Map()
function solid(poly,top=1,offset=0,cap=true){
 const n=poly.length,pts=[],sides=[],edges=new Map()
 for(let z=0;z<=1;z++)for(const [x,y] of poly)pts.push([x*(z?top:1),y*(z?top:1)+z*offset,z-.5])
 for(let i=0;i<n;i++){const j=(i+1)%n;sides.push([i,j,j+n,i+n])}
 if(cap){
  const a=poly.map((_,i)=>i);sides.push(a.map(i=>i+n),a.reverse())
 }else{
  pts.push([0,0,-.5],[0,0,.5])
  for(let i=0;i<n;i++){const j=(i+1)%n;sides.push([2*n,j,i],[2*n+1,n+i,n+j])}
 }
 sides.forEach((f,i)=>{
  for(let j=0;j<f.length;j++){
   const a=f[j],b=f[(j+1)%f.length]
   if(a>=2*n||b>=2*n)continue
   const k=Math.min(a,b)*1000+Math.max(a,b)
   if(edges.has(k))edges.get(k).push(i)
   else edges.set(k,[a,b,i])
  }
 })
 return {pts,sides,edges:[...edges.values()]}
}
function mesh(n=4,top=1,offset=0){
 const key=[n,top,offset].join('/')
 if(!cache.has(key)){
  const poly=n===4?[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]:Array.from({length:n},(_,i)=>[cos(i*TAU/n)*.5,sin(i*TAU/n)*.5])
  cache.set(key,solid(poly,top,offset))
 }
 return cache.get(key)
}
function scaled(m,x,y=x,z=x){
 return m.slice(0,3).concat(m.slice(3,6).map(v=>v*x),m.slice(6,9).map(v=>v*y),m.slice(9,12).map(v=>v*z))
}
const softEdge=rgb('636577'),seam=rgb('414455')
function shape(m,g,w,d,h,color='white',pen=1,shade=true){
 const pts=[],drops=[],front=[],col=palette[color]
 for(const [x,y,z] of g.pts){
  const p=turn(m,x*w,y*d,z*h),X=p[0]+m[0],Y=p[1]+m[1],Z=p[2]+m[2]
  const a=X*A+Y*B,b=X*B-Y*A
  const u=cx+S*a,v=cy+S*(C*b-V*Z)
  pts.push([u,v,b*V+C*Z])
  if(shade)drops.push([u+S*Z*.85,v+S*Z*(V-.43),-40])
 }
 for(const f of g.sides){
  const a=pts[f[0]],b=pts[f[1]],c=pts[f[2]]
  const x=(b[0]-a[0])/S,y=(b[1]-a[1])/S,z=b[2]-a[2]
  const l=(c[0]-a[0])/S,r=(c[1]-a[1])/S,t=c[2]-a[2]
  const nx=z*r-y*t,ny=x*t-z*l,nz=y*l-x*r
  front.push(nz>0)
  if(nz<=0){
   if(shade)for(let j=2;j<f.length;j++)shadows.tri(drops[f[0]],drops[f[j-1]],drops[f[j]],shadow)
   continue
  }
  const light=(-.85*nx+(.43*C-V)*ny+(.43*V+C)*nz)/(Math.hypot(nx,ny,nz)||1)
  const tint=col[light>1.15?0:light>.74?1:light>.19?2:light>-.65?3:4]
  for(let j=2;j<f.length;j++){
   faces.tri(a,pts[f[j-1]],pts[f[j]],tint)
   if(shade)shadows.tri(drops[f[0]],drops[f[j-1]],drops[f[j]],shadow)
  }
 }
 if(pen>0){
  const width=clamp(S*.018,.94,1.55)*pen
  for(const [a,b,c,d] of g.edges){
   if(front[c]!==front[d])edge(pts[a],pts[b],width,ink)
   else if(front[c]&&pen>=.68)edge(pts[a],pts[b],width*.67,pen<.92?softEdge:seam)
  }
 }
}
const box=(m,w,d,h,col='white',top=1,pen=1,offset=0)=>shape(m,mesh(4,top,offset),w,d,h,col,pen)
const disc=(m,w,d,h,col='white',n=12,top=1,pen=.8)=>shape(m,mesh(n,top),w,d,h,col,pen)
