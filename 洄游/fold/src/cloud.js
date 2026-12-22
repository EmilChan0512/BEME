'use strict'

// Violet models are articulated clouds of 3D Gaussians. Sample in local
// rest space so spots stay attached to their parts as joints rotate.
const mistModels=(()=>{
  const templates=new WeakMap()
  function profileFor(g){
    if(g.rings)return [[g.rings[0][0],0],...g.rings,[g.rings.at(-1)[0],0]]
    const top=g.top
    if(!g.cap)return [[-.42,0],[-.32,.29],[0,.49],[.32,.29],[.42,0]]
    return [[-.5,0],[-.5,.38],[-.44,.5],[.41,top*.5],[.5,top*.38],[.5,0]]
  }
  function template(g,around,across){
    let store=templates.get(g)
    if(!store){store=new Map();templates.set(g,store)}
    const key=around*1024+across
    if(store.has(key))return store.get(key)
    // Corner cutting rounds the profile itself, including the rims of the
    // tower bases. No triangle centres or face normals enter this pass.
    let curve=profileFor(g)
    for(let k=0;k<2;k++){
      const next=[curve[0]]
      for(let i=1;i<curve.length;i++)for(const t of [.25,.75]){
        const a=curve[i-1],b=curve[i]
        next.push([mix(a[0],b[0],t),mix(a[1],b[1],t)])
      }
      curve=[...next,curve.at(-1)]
    }
    const lengths=[0]
    for(let i=1;i<curve.length;i++){
      const [z,r]=curve[i],[pz,pr]=curve[i-1]
      lengths.push(lengths[i-1]+Math.hypot((z-pz)*across,(r-pr)*around/Math.PI))
    }
    const rows=Math.max(3,Math.ceil(lengths.at(-1)))
    const step=lengths.at(-1)/rows,profile=t=>{
      let i=1
      while(i<lengths.length-1&&lengths[i]<t)i++
      const f=(t-lengths[i-1])/(lengths[i]-lengths[i-1]||1)
      return [mix(curve[i-1][0],curve[i][0],f),mix(curve[i-1][1],curve[i][1],f)]
    }
    const points=[],rand=seeded(32912+key)
    for(let i=0;i<rows;i++){
      const mid=(i+.5)*step
      const [z,r]=profile(mid),[za,ra]=profile(mid-step*.5),[zb,rb]=profile(mid+step*.5)
      const n=Math.max(1,Math.round(around*r*2))
      for(let j=0;j<n;j++){
        const theta=TAU*(j+i*.381+(rand()-.5)*.34)/n
        const jitter=(rand()-.5)*.39
        const c=cos(theta),s=sin(theta),square=g.corners===4?.34:0
        const gear=g.cap?1:.90+.11*cos(12*theta)
        const x=c*(1+square*s*s)*gear,y=s*(1+square*c*c)*gear
        const radius=r+(rb-ra)*jitter,height=z+(zb-za)*jitter
        const dx=-s*(1+square*(s*s-2*c*c))*gear
        const dy=c*(1+square*(c*c-2*s*s))*gear
        const tilt=g.offset||0
        const arc=Math.min(TAU/n,2.3)*r
        // Two independent tangents span each anisotropic kernel.
        points.push(x*radius,y*radius+tilt*(height+.5),height,
          dx*arc,dy*arc,x*(rb-ra),y*(rb-ra)+tilt*(zb-za),zb-za,
          rand(),rand())
      }
    }
    const data=new Float32Array(points)
    if(store.size>=32)store.delete(store.keys().next().value)
    store.set(key,data)
    return data
  }

  // Project the covariance to two screen axes, then draw in depth order.
  // The orthographic camera makes the Jacobian constant for one joint.
  const stride=9,levels=16384,head=new Int32Array(levels)
  let slots=8192,links=new Int32Array(slots),raw=new Float32Array(slots*stride),ordered=new Float32Array(slots*stride)
  let count=0,foreground=false,catalogue=false
  function emit(x,y,z,u,v,w,r,g,b,opacity){
    if(count===slots){
      slots*=2
      const data=new Float32Array(slots*stride),next=new Int32Array(slots)
      data.set(raw);next.set(links);links=next;raw=data;ordered=new Float32Array(data.length)
    }
    const layer=clamp(8192+Math.floor(z*240),0,levels-1)
    links[count]=head[layer];head[layer]=count+1
    let k=count++*stride
    raw[k++]=x;raw[k++]=y;raw[k++]=u;raw[k++]=v;raw[k++]=w
    raw[k++]=r;raw[k++]=g;raw[k++]=b;raw[k]=opacity
  }
  function order(){
    let j=0
    for(let i=0;i<levels;i++){
      for(let p=head[i]-1;p>=0;p=links[p]-1){
        const from=p*stride
        for(let k=from;k<from+stride;k++)ordered[j++]=raw[k]
      }
      head[i]=0
    }
    count=0;foreground=catalogue=false
    return ordered.subarray(0,j)
  }
  function part(m,g,w,d,h,color,shade){
    const X=cx+S*(A*m[0]+B*m[1]),side=B*m[0]-A*m[1]
    const Y=cy+S*(C*side-V*m[2])
    const Z=side*V+C*m[2]+(foreground?24:0)
    const scale=S*Math.hypot(m[3],m[4],m[5])
    const wide=w*scale,deep=d*scale,high=h*scale
    const span=Math.max(wide,deep,high)
    if(span<.05||!catalogue&&(X<-span||Y<-span||X>W+span||Y>H+span))return
    const xx=S*w*(A*m[3]+B*m[4]),yx=S*d*(A*m[6]+B*m[7]),zx=S*h*(A*m[9]+B*m[10])
    const bx=B*m[3]-A*m[4],by=B*m[6]-A*m[7],bz=B*m[9]-A*m[10]
    const xy=S*w*(C*bx-V*m[5]),yy=S*d*(C*by-V*m[8]),zy=S*h*(C*bz-V*m[11])
    const xz=S*w*(V*bx+C*m[5]),yz=S*d*(V*by+C*m[8]),zz=S*h*(V*bz+C*m[11])
    const col=palette[color]
    const feature=foreground||scale>120&&span<scale*.61
    const spacing=catalogue?3.3:view.low&&!feature?5.8:feature?clamp(scale*.019,1.65,4.2):
      clamp(2.05+scale*.038,2.33,7.2)
    if(!catalogue&&shade&&wide+deep>scale*.95&&high>scale*.15&&span>9){
      const footprint=(wide+deep)*.21
      emit(X+S*.15*m[2],Y+V*S*m[2],-31,footprint,0,footprint*C,.035,.014,.11,.33)
    }
    const floor=catalogue?.15:Math.max(.29,W/canvas.width*.4)
    if(span<spacing*1.13){
      const a=.085*(xx*xx+yx*yx+zx*zx)+floor*floor
      const b=.085*(xx*xy+yx*yy+zx*zy)
      const c=.085*(xy*xy+yy*yy+zy*zy)+floor*floor
      const u=Math.sqrt(a),v=b/u
      emit(X,Y,Z,u,v,Math.sqrt(Math.max(.01,c-v*v)),...col[1],.98)
      return
    }
    const around=clamp(2*Math.ceil(Math.PI*Math.max(wide,deep)/spacing*.5),5,140)
    const across=clamp(Math.ceil(high/spacing),1,52)
    const data=template(g,around,across)
    for(let i=0;i<data.length;i+=10){
      const ax=xx*data[i+3]+yx*data[i+4],ay=xy*data[i+3]+yy*data[i+4]
      const ux=xx*data[i+5]+yx*data[i+6]+zx*data[i+7]
      const uy=xy*data[i+5]+yy*data[i+6]+zy*data[i+7]
      const nz=ay*ux-ax*uy
      if(nz<=0)continue
      const az=xz*data[i+3]+yz*data[i+4],uz=xz*data[i+5]+yz*data[i+6]+zz*data[i+7]
      const nx=az*uy-ay*uz,ny=ax*uz-az*ux
      const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-12)
      const edge=1-nz*inv
      const px=xx*data[i]+yx*data[i+1]+zx*data[i+2]+X
      const py=xy*data[i]+yy*data[i+1]+zy*data[i+2]+Y
      const pz=(xz*data[i]+yz*data[i+1]+zz*data[i+2])/S+Z
      const seed=data[i+8],noise=data[i+9]
      const light=(-.51*nx-.72*ny+.46*nz)*inv
      const value=clamp(2.98-3.18*light+.53*(noise-.5),0,3.999)
      const lo=Math.floor(value),f=value-lo,c0=col[lo],c1=col[lo+1]
      const rim=edge*edge*.49
      const r=mix(c0[0],c1[0],f)+rim*.31
      const green=mix(c0[1],c1[1],f)+rim*.33
      const blue=mix(c0[2],c1[2],f)+rim*.64
      // Cov = T diag(sigma^2) T^t + a pixel footprint. The Cholesky
      // factor keeps both foreshortening and rotation without eigensolves.
      const variance=.285+.18*seed
      const thickness=floor*floor+(.028+.025*edge)*Math.min(spacing*spacing,ax*ax+ay*ay+ux*ux+uy*uy)
      const u=Math.sqrt((ax*ax+ux*ux)*variance+thickness)
      const v=(ax*ay+ux*uy)*variance/u
      const radius=Math.sqrt(Math.max(.01,(ay*ay+uy*uy)*variance+thickness-v*v))
      emit(px,py,pz,u,v,radius,r,green,blue,.9+.1*noise)
      if(!view.low&&span>20&&seed<.13&&edge>.39&&color!=='onyx'){
        const off=(.95+noise*2.9)*Math.min(spacing,span*.13)
        const size=clamp(spacing*.151,.54,1.23)
        emit(px+off*nx*inv,py+off*ny*inv,pz+.005,size,0,size,r+.18,green+.22,blue+.21,.38+.48*noise)
      }
    }
  }
  return {part,order,hero(){foreground=true},gallery(){catalogue=true}}
})()

function initMistGPU(){
  const inst=gl.getExtension('ANGLE_instanced_arrays')
  const prog=gl.createProgram()
  function shader(type,code){
    const s=gl.createShader(type)
    gl.shaderSource(s,code);gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(prog,s);gl.deleteShader(s)
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec2 corner, center;
    attribute vec3 axes;
    attribute vec4 pigment;
    uniform vec2 extent;
    varying mediump vec2 delta;
    varying lowp vec4 tone;
    void main(){
      delta=corner;
      tone=pigment;
      vec2 p=center+corner.x*axes.xy+vec2(0.,corner.y*axes.z);
      gl_Position=vec4(p/extent*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
    }`)
  shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying mediump vec2 delta;
    varying lowp vec4 tone;
    void main(){
      float a=tone.a*exp(-.5*dot(delta,delta));
      gl_FragColor=vec4(tone.rgb*a,a);
    }`)
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  const extent=gl.getUniformLocation(prog,'extent')
  const corners=gl.createBuffer(),splats=gl.createBuffer()
  const attrs=['corner','center','axes','pigment'].map(k=>gl.getAttribLocation(prog,k))
  const meshAttrs=[gl.getAttribLocation(program,'p'),vertexColor]
  const quad=new Float32Array([-3,-3,3,-3,-3,3,3,3])
  gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.bufferData(gl.ARRAY_BUFFER,quad,gl.STATIC_DRAW)
  let expanded=new Float32Array(0)
  return data=>{
    gl.useProgram(prog)
    gl.uniform2f(extent,W,H)
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
    gl.disable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    for(const loc of attrs)gl.enableVertexAttribArray(loc)
    if(inst){
      gl.bindBuffer(gl.ARRAY_BUFFER,corners)
      gl.vertexAttribPointer(attrs[0],2,gl.FLOAT,false,0,0)
      gl.bindBuffer(gl.ARRAY_BUFFER,splats)
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW)
      for(let i=1;i<4;i++){
        gl.vertexAttribPointer(attrs[i],i+1,gl.FLOAT,false,36,[0,0,8,20][i])
        inst.vertexAttribDivisorANGLE(attrs[i],1)
      }
      inst.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP,0,4,data.length/9)
      for(let i=1;i<4;i++)inst.vertexAttribDivisorANGLE(attrs[i],0)
    }else{
      // WebGL 1 without instancing uses the same kernel and sorted samples.
      const len=data.length/9*66
      if(expanded.length<len)expanded=new Float32Array(len*2)
      let dest=0
      const sequence=[0,2,4,4,2,6]
      for(let i=0;i<data.length;i+=9)for(const v of sequence){
        expanded[dest++]=quad[v];expanded[dest++]=quad[v+1]
        for(let j=i;j<i+9;j++)expanded[dest++]=data[j]
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,splats)
      gl.bufferData(gl.ARRAY_BUFFER,expanded.subarray(0,len),gl.STREAM_DRAW)
      for(let i=0;i<4;i++)gl.vertexAttribPointer(attrs[i],[2,2,3,4][i],gl.FLOAT,false,44,[0,8,16,28][i])
      gl.drawArrays(gl.TRIANGLES,0,len/11)
    }
    gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)
    for(const loc of attrs)gl.disableVertexAttribArray(loc)
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    for(let i=0;i<meshAttrs.length;i++){
      const loc=meshAttrs[i]
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,i*12)
    }
  }
}
let mistGPU,mistFrame
const falloff=Float32Array.from({length:2305},(_,i)=>Math.exp(-i/512))
// A CPU compositor for the catalogue and devices without WebGL. Pixels are
// accumulated with premultiplied alpha and unpremultiplied for ImageData.
function rasterMist(data,target,width,height,surface,fit=false){
  const w=target.canvas.width,h=target.canvas.height
  if(!surface||surface.width!==w||surface.height!==h)surface=target.createImageData(w,h)
  const pixels=surface.data
  pixels.fill(0)
  let sx=w/width,sy=h/height,ox=0,oy=0
  if(fit){
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
    for(let i=0;i<data.length;i+=9){
      const r=data[i+2]*2,t=Math.hypot(data[i+3],data[i+4])*2
      left=Math.min(left,data[i]-r);right=Math.max(right,data[i]+r)
      top=Math.min(top,data[i+1]-t);bottom=Math.max(bottom,data[i+1]+t)
    }
    sx=sy=.89*Math.min(w/(right-left),h/(bottom-top))
    ox=w*.5-(left+right)*sx*.5;oy=h*.5-(top+bottom)*sy*.5
  }
  for(let i=0;i<data.length;i+=9){
    const x=ox+data[i]*sx-.5,y=oy+data[i+1]*sy-.5
    const a=data[i+2]*sx,b=data[i+3]*sy,c=data[i+4]*sy
    const radius=Math.sqrt(b*b+c*c)
    const y0=Math.max(0,Math.ceil(y-3*radius)),y1=Math.min(h,Math.ceil(y+3*radius))
    const red=data[i+5]*255,green=data[i+6]*255,blue=data[i+7]*255
    const shear=a*b/(radius*radius),sigma=a*c/radius
    for(let j=y0;j<y1;j++){
      const dx=x+shear*(j-y),dv=(j-y)/radius
      const extent=sigma*Math.sqrt(Math.max(0,9-dv*dv))
      const start=Math.max(0,Math.ceil(dx-extent)),end=Math.min(w,Math.ceil(dx+extent))
      for(let k=start;k<end;k++){
        const du=(k-dx)/sigma
        const alpha=data[i+8]*falloff[Math.floor(256*(du*du+dv*dv))]
        const index=4*(j*w+k),keep=1-alpha
        pixels[index]=red*alpha+pixels[index]*keep
        pixels[index+1]=green*alpha+pixels[index+1]*keep
        pixels[index+2]=blue*alpha+pixels[index+2]*keep
        pixels[index+3]=255*alpha+pixels[index+3]*keep
      }
    }
  }
  for(let i=0;i<pixels.length;i+=4){
    const a=pixels[i+3]
    if(!a||a===255)continue
    pixels[i]*=255/a;pixels[i+1]*=255/a;pixels[i+2]*=255/a
  }
  target.putImageData(surface,0,0)
  return surface
}
function drawMist(){
  const data=mistModels.order()
  if(gl){
    if(!mistGPU)mistGPU=initMistGPU()
    mistGPU(data)
  }else mistFrame=rasterMist(data,flat,W,H,mistFrame)
}
