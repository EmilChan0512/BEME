'use strict'
// All meshes share a world-space Z axis. Orthographic camera, one hard planar shadow pass,
// flat face colours and a separate depth-tested ink pass for creases and silhouettes.
const $=id=>document.getElementById(id),canvas=$('world'), overlay=$('marks'),ctx=overlay.getContext('2d')
// An optional presentation owns the world canvas. The host always owns the
// overlay, projection, and pointer coordinates, including software fallback.
const presentation=typeof FoldAppearance==='undefined'?{}:FoldAppearance
const sceneRenderer=presentation.attach?.(canvas)
const gl=sceneRenderer?.context||canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:false})
const rgb=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4),16)/255]
let ground,shadow,ink,palette,softEdge,seam,markColors,materials
function useMaterials(skin){
 materials=skin
 ground=rgb(skin.floor);shadow=rgb(skin.shadow);ink=rgb(skin.ink)
 softEdge=rgb(skin.soft);seam=rgb(skin.seam);markColors=skin.marks
 palette=Object.fromEntries(Object.entries(skin.tones).map(([k,v])=>[k,v.map(rgb)]))
}
useMaterials(skins.minimal)
let W,H,D,S,A,B,scale0,cx,cy
const view={zoom:1,x:0,y:0,low:false}
let C,V
function camera(arena=view.arena){
 view.arena=!!arena
 if(arena){
  // Diagonal approaches leave the top and bottom centre clear for the HUD.
  A=cos(.76);B=sin(.76)
  C=mix(.79,.63,clamp((W/H-.55)/1.13));V=Math.sqrt(1-C*C)
  const margins=H<480?76:134
  scale0=Math.min((W-24)/clamp(W/H*19,24.8,32),(H-margins)/(C*26.6+1.25))
  S=scale0*view.zoom
  cx=W*.5+view.x
  cy=H*.5+view.y+S*.48
  return
 }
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
 const renderScale=sceneRenderer?.scale?.({width:W,height:H,native,low:view.low})??
  (materials.cloud?Math.min(view.low?1:D,(view.low?900:1730)/W,1800/H):view.low?Math.min(D,1.25):Math.min(target,Math.sqrt((gl?8294400:3538944)/(W*H))))
 canvas.width=Math.max(1,Math.round(W*renderScale))
 canvas.height=Math.max(1,Math.round(H*renderScale))
 overlay.width=Math.round(W*D);overlay.height=Math.round(H*D)
 ctx.setTransform(D,0,0,D,0,0);camera()
}
const flat=gl?null:canvas.getContext('2d')
let program,buffer,dim,vertexColor
if(gl&&!sceneRenderer){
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
 if(materials.cloud)return drawMist()
 if(gl){
  gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(dim,W,H)
  if(materials.paint)gl.clearColor(0,0,0,0);else gl.clearColor(...ground,1)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  shadows.draw();faces.draw(pilotBegin);lines.draw()
 }else{
  flushSoftware(pilotBegin)
 }
}
// Canvas fallback. Interpolate depth over each scanline; sorting whole triangles
// by their centres can put a character's far sleeve in front of the torso.
let raster=null
const littleEndian=new Uint8Array(new Uint32Array([1]).buffer)[0]===1
function pixel(r,g,b){
 const x=Math.round(255*r),y=Math.round(255*g),z=Math.round(255*b)
 return littleEndian?0xff000000|z<<16|y<<8|x:x<<24|y<<16|z<<8|255
}
function flushSoftware(pilotBegin,target=flat,width=W,height=H,surface=null){
 const w=target.canvas.width,h=target.canvas.height
 if(target===flat)surface=raster
 if(!surface||surface.image.width!==w||surface.image.height!==h){
  const image=target.createImageData(w,h)
  surface={image,rgba:new Uint32Array(image.data.buffer),depth:new Float32Array(w*h)}
  if(target===flat)raster=surface
 }
 const {image,rgba,depth}=surface
 rgba.fill(materials.paint&&target===flat?0:pixel(...ground))
 depth.fill(-64)
 const xScale=w/width,yScale=h/height
 const ghost=pixel(.67,.76,1)
 function paint(layer,first,end,mode){
  const data=layer.data
  for(let index=first;index<end;index+=18){
   let a=index,b=a+6,c=a+12,tmp
   if(data[a+1]>data[b+1]){tmp=b;b=a;a=tmp}
   if(data[b+1]>data[c+1]){tmp=b;b=c;c=tmp}
   if(data[a+1]>data[b+1]){tmp=b;b=a;a=tmp}
   const xa=data[a]*xScale-.5,xb=data[b]*xScale-.5,xc=data[c]*xScale-.5
   const ya=data[a+1]*yScale-.5,yb=data[b+1]*yScale-.5,yc=data[c+1]*yScale-.5
   const start=Math.max(0,Math.ceil(ya)),stop=Math.min(h,Math.ceil(yc))
   if(stop<=start||Math.max(xa,xb,xc)<0||Math.min(xa,xb,xc)>=w)continue
   const za=data[a+2],zb=data[b+2],zc=data[c+2]
   const area=(xb-xa)*(yc-ya)-(xc-xa)*(yb-ya)
   if(Math.abs(area)<1e-6)continue
   const dzdx=((zb-za)*(yc-ya)-(zc-za)*(yb-ya))/area
   const dzdy=((zc-za)*(xb-xa)-(zb-za)*(xc-xa))/area
   const ac=(xc-xa)/(yc-ya),ab=yb>ya?(xb-xa)/(yb-ya):0,bc=yc>yb?(xc-xb)/(yc-yb):0
   const color=pixel(data[a+3],data[a+4],data[a+5])
   for(let row=start;row<stop;row++){
    const x1=xa+(row-ya)*ac,x2=row<yb?xa+(row-ya)*ab:xb+(row-yb)*bc
    const x=Math.max(0,Math.ceil(Math.min(x1,x2))),right=Math.min(w,Math.ceil(Math.max(x1,x2)))
    if(right<=x)continue
    const from=w*row+x,to=w*row+right
    if(mode===0){rgba.fill(color,from,to);continue}
    let z=za+dzdx*(x-xa)+dzdy*(row-ya)
    for(let k=from;k<to;k++,z+=dzdx){
     if(mode===2){if(z<depth[k])rgba[k]=ghost}
     else if(z>=depth[k]-1e-6){depth[k]=z;rgba[k]=color}
    }
   }
  }
 }
 paint(shadows,0,shadows.n,0)
 paint(faces,0,pilotBegin,1)
 paint(faces,pilotBegin,faces.n,2)
 paint(faces,pilotBegin,faces.n,1)
 paint(lines,0,lines.n,1)
 shadows.n=faces.n=lines.n=0
 target.putImageData(image,0,0)
 return surface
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
 return {pts,sides,edges:[...edges.values()],cap,top,offset,corners:n}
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
function shape(m,g,w,d,h,color='white',pen=1,shade=true){
 if(materials.cloud)return mistModels.part(m,g,w,d,h,color,shade)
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
