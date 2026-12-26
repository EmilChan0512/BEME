const wind={value:0}
const sweep=new T.MeshStandardMaterial({vertexColors:true,roughness:.79})
const prairie=new T.MeshStandardMaterial({roughness:.88})
const petalMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.59})
// Gentle spatially varying wind on upper vertices. A single time uniform
// keeps leaves moving with the flowers even when simulation time is paused.
function breeze(amplitude){
  return shader=>{
    shader.uniforms.uWind=wind
    shader.vertexShader='uniform float uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
      '#include <begin_vertex>',
      'vec3 stem = instanceMatrix[3].xyz;',
      'float sway = sin(stem.x * .77 + stem.z * .54 + uWind * 2.7) + .42*sin(uWind * 4.3 + stem.x*.44);',
      'transformed.x += sway * '+amplitude.toFixed(3)+' * max(0., position.y);',
      'transformed.z += .014 * sin(uWind * 2.34 + stem.z) * max(0., position.y);'
    ].join('\n'))
  }
}
sweep.onBeforeCompile=breeze(.029)
petalMat.onBeforeCompile=breeze(.164)
sweep.customProgramCacheKey=()=>'canopy'
petalMat.customProgramCacheKey=()=>'flowers'
prairie.onBeforeCompile=shader=>{
  shader.uniforms.uWind=wind
  shader.vertexShader='varying vec2 lawn;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nlawn = position.xz;')
  shader.fragmentShader=[
    'varying vec2 lawn; uniform float uWind;',
    'float seed(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}',
    'float mottling(vec2 p){vec2 q=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);',
    'return mix(mix(seed(q),seed(q+vec2(1.,0.)),f.x),mix(seed(q+vec2(0.,1.)),seed(q+1.),f.x),f.y);}'
  ].join('\n')+'\n'+shader.fragmentShader.replace('#include <color_fragment>',[
    '#include <color_fragment>',
    'float tuft = mottling(lawn * 3.34) + .42*mottling(lawn*14.23);',
    'float meadow = mottling(lawn * .287)*.62 + .25*mottling(lawn)+.13*tuft;',
    'float cloud = smoothstep(.165,.63,mottling(.142*lawn + vec2(.063,-.024)*uWind));',
    'diffuseColor.rgb *= (.87+.17*cloud)*(.89+tuft*.10)*mix(vec3(.42,.725,.99),vec3(1.21,1.08,.73),meadow);'
  ].join('\n'))
}
const inkmap=new Map()
function tone(hex,factor){
  if(!inkmap.has(hex))inkmap.set(hex,new T.Color(hex))
  return inkmap.get(hex).clone().multiplyScalar(factor)
}
function deciduous(b,leaves,i){
  b.pole([0,0,0],[.034,1.59,0],.254,0x785038,.147,9)
  for(let j=0;j<5;j++){
    const a=j*TAU/5
    b.pole([0,.18,0],[cos(a)*.417,.011,sin(a)*.417],.124,0x855434,.037,6)
    b.pole([0,.671,0],[cos(a)*.731,1.66,sin(a)*.731],.123,0x8b5c36,.046,7)
  }
  const rand=scatter(137+i*173)
  for(let j=0;j<9;j++){
    const a=j*TAU/9
    const r=.657+.186*rand()
    b.oval(r*cos(a),1.766+.292*rand(),r*sin(a),.723,.806,.756,tone(leaves,.516+.494*rand()),10,turn(.143,a,.127))
  }
  for(let j=0;j<5;j++){
    const a=j*TAU/5
    b.blob(.59*cos(a),2.321+.21*rand(),.539*sin(a),.799,.874,.728,tone(leaves,1.01+.18*rand()),turn(.031,a,.012),11)
  }
  b.blob(.027,2.864,-.14,.889,.782,.91,tone(leaves,1.32),turn(.037,0,-.11),12)
  for(let j=0;j<11;j++){
    const a=j*TAU/11,r=1.13+.183*rand(),h=2.41+rand()*.319
    for(const d of sides)b.oval(r*cos(a)+d*.081,h,r*sin(a),.116,.202,.047,
      i%2&&j%4===0?0xffce53:tone(leaves,1.61),7,turn(-.493,a,.732*d))
  }
}
function conifer(b,leaves,variant){
  b.pole([0,.01,0],[0,2.83,0],.196,wood,.078)
  for(let j=0;j<3;j++){
    const r=1.231-j*.263,h=.721+j*.809
    b.layers(tone(leaves,.78+j*.218),[[h,.85*r,.85*r,.61],[h+.17,r],[h+.29,r*.96],[h+1.117,r*.413],
      [h+1.791,.058]],12,true,a=>1+.11*cos(a*6+variant))
  }
}
function bush(b,col,i){
  const rand=scatter(i*222+78)
  for(let j=0;j<7;j++){
    const a=j*TAU/6,r=j===6?0:.399,t=.346+rand()*.184
    b.oval(cos(a)*r,j===6?.493:.253,sin(a)*r,t,t*1.13,t,tone(col,.687+rand()*.525),8,turn(0,a))
  }
  if(i)for(let j=0;j<5;j++){
    const a=j*TAU/5
    b.bead(.556*cos(a),.596+rand()*.129,.564*sin(a),.083,i>1?lemon:0xff7745,7)
  }
}
function boulder(b,i){
  const shades=[0x9a9a86,0xa5a799,0x8a9189]
  const c=shades[i%3]
  b.layers(c,[[-.176,.841,.706,.46],[.172,.909,.641,.89],[.544,.683,.528,1,.108],[.656,.482,.34,1.19,.166]],
    7,true,a=>1+.124*sin(a*3+i))
  b.oval(.443,.167,.472,.46,.337,.292,tone(c,.846),7,turn(.084,-.179,.113))
}
function florets(b,col,i){
  for(let j=0;j<(i?3:1);j++){
    const h=.263+(j%2)*.168,x=j?.181*(j===1?1:-1):0,z=j?.189:-.079
    b.pole([0,0,0],[x,h,z],.022,0x4a9942,.021,4)
    b.place(x,h,z,turn(.3+j*.28,j,.16*(i-1)),()=>{
      for(let n=0;n<5;n++){
        const a=n*TAU/5
        b.oval(.081*cos(a),0,.081*sin(a),.094,.055,.071,i===1&&j?col:cream,6,turn(0,-a))
      }
      b.bead(0,.047,0,.061,0xffbf2e,6)
    })
  }
}
function shoot(b,i){
  const c=[0x89c348,0xbfe658,0x65b948][i]
  for(let n=0;n<4;n++){
    const a=n*2.555+.31*i
    const h=.17+.15*(n%3)/2
    const tip=[.193*sin(a),h,.181*cos(a)]
    const x=.077*cos(a),z=-.077*sin(a)
    b.face(c,[x,0,z],[-x,0,-z],tip)
    b.face(c,[x,0,z],tip,[-x,0,-z])
  }
}
const contact=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x22521e,opacity:.39})
const shadowGeometry=new T.PlaneGeometry(2,2)
shadowGeometry.rotateX(-HPI)
{
  const im=document.createElement('canvas'),size=64
  im.width=im.height=size
  const g=im.getContext('2d'),f=g.createRadialGradient(32,32,0,32,32,32)
  f.addColorStop(0,'rgba(255,255,255,1)');f.addColorStop(.46,'rgba(255,255,255,.61)');f.addColorStop(1,'rgba(255,255,255,0)')
  g.fillStyle=f;g.fillRect(0,0,size,size)
  contact.map=new T.CanvasTexture(im)
}
const flora=new Map()
function planting(theme,kind,i){
  const key=theme+kind+i
  if(!flora.has(key)){
    const [,,leaves,flower]=gardens[theme]
    const build={tree:b=>deciduous(b,leaves,i),pine:b=>conifer(b,leaves,i),stone:b=>boulder(b,i),
      bush:b=>bush(b,theme==='orrery'?(i===1?0x529f3d:0x57ac55):leaves,i),
      flower:b=>florets(b,flower,i),blade:b=>shoot(b,i)}
    const material=['pine','tree','bush'].includes(kind)?sweep:['blade','flower'].includes(kind)?petalMat:clay
    flora.set(key,kind==='shadow'?new T.Mesh(shadowGeometry,contact):makeModel(build[kind],material))
  }
  return flora.get(key)
}
function grow(theme,group,list){
  const meshes=new Map()
  function add(kind,index,matrix){
    const key=kind+index
    if(!meshes.has(key))meshes.set(key,{kind,index,poses:[]})
    meshes.get(key).poses.push(matrix)
  }
  for(const [kind,i,x,y,k,yaw,h] of list){
    add(kind,i,place(x,y,h-.012,yaw,0,0,k))
    if(kind!=='blade'){
      const r=({tree:1.64,pine:1.28,bush:1.056,stone:1.151,flower:.374})[kind]*k
      add('shadow',0,place(x,y,h+.018,0,0,0,v(r,1,r*.904)))
    }
  }
  for(const {kind,index,poses} of meshes.values()){
    const p=planting(theme,kind,index)
    const mesh=new T.InstancedMesh(p.geometry,p.material,poses.length)
    poses.forEach((m,i)=>mesh.setMatrixAt(i,m))
    mesh.castShadow=!['blade','shadow'].includes(kind)
    mesh.receiveShadow=kind!=='shadow'
    group.add(mesh)
  }
}
function pasture(s,theme,layout,close){
  const group=new T.Group(),plan=[],rand=scatter(916519),lobby=!s
  const height=(x,y)=>{
    const outside=lobby?Math.hypot(x,y)-2:s.pile?Math.max(Math.abs(x)-13,Math.abs(y-7.16)-8)
      :s.field?Math.max(Math.abs(x)-27,Math.abs(y-9)-29):Math.max(Math.abs(x)-13,Math.abs(y-9)-12)
    return -.169+clamp(outside*.233)*(.498+.467*sin(x*.67+y*.303)+.385*sin(y*.825-x*.103))
  }
  const geometry=new T.PlaneGeometry(280,280,224,224)
  geometry.rotateX(-HPI)
  const pos=geometry.attributes.position
  for(let i=0;i<pos.count;i++)pos.setY(i,height(pos.getX(i),-pos.getZ(i)))
  geometry.computeVertexNormals()
  const ground=new T.Mesh(geometry,prairie)
  ground.receiveShadow=true
  prairie.color.setHex(gardens[theme][1])
  group.add(ground)
  function plant(kind,x,y,k=1,i=Math.floor(rand()*3)){
    plan.push([kind,i,x,y,k,rand()*TAU,height(x,y)])
  }
  const near=(x,y,r)=>{
    if(lobby||close)return Math.hypot(x-(s?.hero.x||0),y-(s?.hero.y||0))<r+2.23
    if(layout.pads.some(p=>(p.x-x)**2+(p.y-y)**2<(r+1.165)**2))return true
    for(const [a,b,c,d] of layout.footprints){
      const u=(a[0]+b[0])/2,w=(a[1]+b[1])/2
      const dx=(c[0]+d[0])/2-u,dy=(c[1]+d[1])/2-w
      const v=clamp(((x-u)*dx+(y-w)*dy)/(dx*dx+dy*dy||1))
      const radius=r+Math.hypot(b[0]-a[0],b[1]-a[1])*.5
      if((x-u-v*dx)**2+(y-w-v*dy)**2<radius*radius)return true
    }
    return false
  }
  function grove(x,y,k,i){
    const n=i%4
    plant(n===2||theme==='babel'?'pine':'tree',x,y,k,i%3)
    if(n===0)plant('tree',x-1.663*k,y+1.22*k,k*.752,(i+1)%3)
    for(let j=0;j<4;j++){
      const a=TAU*j/4+.29*i
      const u=x+cos(a)*k*1.288,w=y+sin(a)*k*1.183
      if(!near(u,w,k*.51))plant(j===1?'stone':'bush',u,w,k*(.51+.36*rand()))
    }
    for(let j=0;j<5;j++){
      const a=TAU*rand(),d=1.55+rand()*.642
      if(!near(x+cos(a)*d,y+sin(a)*d,.29))plant('flower',x+cos(a)*d,y+sin(a)*d,.85+.38*rand())
    }
  }
  if(lobby||close){
    const x=close?s.hero.x:0,y=close?s.hero.y:0
    ;[[-6,5.3,1.141],[2,5.7,1.32],[4.91,1.92,.86],[-4,-2.2,.59],[5.21,-3.34,.62]].forEach(([i,j,k],n)=>grove(x+i,y+j,k,n))
  }else if(s.pile){
    const loop=!!s.field.sections
    ;[[-12.87,10.02,1.01],[-8.616,13.4,.87],[-4.83,15.7,1.18],[4.91,loop?15.44:12.06,1.12],
      [7.86,loop?12.91:10.11,1.22],[11.38,10.42,.786],[14.54,6.642,.939],
      [-13.8,.004,1.09],[-9.68,-2.97,1.04],[-3.82,-4.35,.669],[1.304,-5.47,.851],
      [7.25,-4.019,.641],[14.81,-.749,.782],[-16.04,4.141,1.103]].forEach(([x,y,k],i)=>{
       if(!near(x,y,1.468*k))grove(x,y,k,i)
    })
  }
  for(let i=0;i<87;i++){
    const x=rand()*82-41,y=rand()*72-30,k=.725+rand()*.71
    if(near(x,y,k*2.541))continue
    const farEnough=lobby||close?Math.hypot(x-(s?.hero?.x||0),y-(s?.hero?.y||0))>9:s.pile?
      Math.abs(x)>17||Math.abs(y-6.54)>11.4:s.field?Math.abs(x)>22||Math.abs(y-10)>20:Math.abs(x)>10.8||Math.abs(y-9.4)>11.64
    if(farEnough&&(!s?.pile||y>5||y< -9||Math.abs(x)>16))grove(x,y,k,i)
  }
  const broad=s?.field&&!s.pile
  for(let i=0;i<(broad?2400:1460);i++){
    const x=(rand()-.5)*(broad?64:39),y=(rand()-.5)*(broad?58:31)+(lobby?0:6.39)
    if(near(x,y,.214))continue
    const chance=rand()
    const kind=chance<.824?'blade':chance<.931?'flower':chance<.968?'stone':'bush'
    let k=.453+rand()*.674
    if(kind==='stone'||kind==='bush'){
      k*=near(x,y,1.013)||broad?.224:.564
      if(lobby||close)k*=.72
    }
    plant(kind,x,y,k)
    if(kind==='blade'&&i%3===0)plant('blade',x-.147,y-.087,k*.831)
  }
  grow(theme,group,plan)
  return {group,dispose(){
    geometry.dispose()
    for(const mesh of group.children)if(mesh.isInstancedMesh)mesh.dispose()
  }}
}
// Tiny wing beats around the verge, clear of the playable center.
function flutter(time,originX=0,originY=0,large=false){
  for(let i=0;i<6;i++){
    const t=time*(.458+i*.051)+1.341*i
    const x=originX+(large?(i%2?9.235:-10.146)+.82*i:(i%2?2.417:-3.811))+.852*sin(t)
    const y=originY+(large?(i%3<1?-5.66:5.39):-.863+.569*i)+.712*cos(t)
    const z=.513+.224*sin(t*2.37)+.048*sin(t*12)
    const pose=place(x,y,z,t+.427,0,.216*sin(t*2.91),large?1:.755)
    for(const d of sides)part('wings'+(i%2),child(pose,0,0,0,d<0?PI:0,0,.663+.536*sin(time*14.31+i)),b=>{
      const hue=i%2?lemon:0xeffefe
      b.oval(.149,0,.054,.161,.026,.104,hue)
      b.oval(.089,0,-.096,.103,.026,.086,hue)
    },unlit)
  }
}
