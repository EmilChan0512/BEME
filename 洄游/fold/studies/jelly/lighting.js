const camera3=new T.OrthographicCamera(-10,10,10,-10,.05,600)
const world3=new T.Scene(),focus3=v()
const skyLight=new T.HemisphereLight(0xfffcfc,0xc9e8dc,1.58)
const sunlamp=new T.DirectionalLight(0xfff2df,2.02)
const rimLight=new T.DirectionalLight(0xd0efff,1.383)
const bounceLight=new T.DirectionalLight(0xffdfcd,.59)
let renderer,landscape,terrain=null,destination='',topology=''
function lighting(scene){
  scene.add(skyLight,sunlamp,sunlamp.target,rimLight,bounceLight)
  sunlamp.castShadow=true
  sunlamp.shadow.mapSize.set(2048,2048)
  sunlamp.shadow.normalBias=.021
  sunlamp.shadow.bias=-.000167
  sunlamp.shadow.radius=2.3
  rimLight.position.set(3,7,-10)
  bounceLight.position.set(9,2,8)
}
function start(){
  if(!jellyGL)return false
  if(renderer)return true
  renderer=new T.WebGLRenderer({canvas,context:jellyGL,alpha:false,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  world3.background=new T.Color(0xa4db8c)
  lighting(world3)
  world3.add(actors)
  return true
}
function chart(s,close,realm){
  const layout=s?.layout||'title'
  if(s&&layout!==topology){
    if(terrain){
      world3.remove(terrain.mesh)
      terrain.mesh.geometry.dispose()
    }
    terrain=buildPaths(s)
    world3.add(terrain.mesh)
    topology=layout
  }
  const theme=!s||s.pile?realm:({spire:'babel',valley:'library',delta:'nave',rift:'moon',vault:'sea',cargo:'titan'}[s.map]||'orrery')
  const key=layout+theme+(close?'pose'+s.hero.x+','+s.hero.y:'')
  if(destination===key)return
  destination=key
  document.body.dataset.realm=theme
  const [,,,,sun,ground]=gardens[theme]
  sunlamp.color.setHex(sun)
  skyLight.groundColor.setHex(ground)
  if(landscape){
    world3.remove(landscape.group)
    landscape.dispose()
  }
  landscape=pasture(s,theme,terrain,close)
  world3.add(landscape.group)
  if(terrain)terrain.mesh.visible=!!s&&!close
}
const size3=new T.Vector2()
function lens(target,span,yaw,slope){
  const w=canvas.width,h=canvas.height
  renderer.getSize(size3)
  if(size3.x!==w||size3.y!==h)renderer.setSize(w,h,false)
  const half=span/2,vert=half*view.height/view.width
  focus3.copy(target)
  const arm=Math.sqrt(1-slope*slope)
  Object.assign(camera3,{left:-half,right:half,top:vert,bottom:-vert})
  camera3.position.set(sin(yaw)*arm,slope,cos(yaw)*arm).multiplyScalar(221).add(focus3)
  camera3.lookAt(focus3)
  camera3.updateProjectionMatrix()
  camera3.updateMatrixWorld()
  const extent=clamp(Math.max(half,vert)*1.27,6,71)
  const snap=x=>Math.round(x*1024/extent)*extent/1024
  const x=snap(focus3.x),z=snap(focus3.z)
  sunlamp.target.position.set(x,0,z)
  sunlamp.position.set(x-41,68,z+26)
  Object.assign(sunlamp.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:1,far:202})
  sunlamp.shadow.camera.updateProjectionMatrix()
}
function paint(t,portrait=false){
  commitParts()
  wind.value=quiet.matches?0:t
  finishFrame(portrait)
}
function welcome({time,view:viewport,realm}){
  if(!start())return
  view=viewport
  const {width:W,height:H}=view
  const t=quiet.matches?0:time
  chart(null,false,realm)
  const tall=H>W*1.14
  const span=tall?6.26:clamp(W/H*6.26,8.47,15.43)
  const pan=tall?0:-span*.171
  const yaw=.371+.061*sin(t*.323)
  const z=tall?span*H/W*.211:0
  lens(v(cos(yaw)*pan+sin(yaw)*z,1.175,-sin(yaw)*pan+cos(yaw)*z),span,yaw,tall?.383:.334)
  const wave=Math.max(0,sin(t*1.49-1.441))**5
  champion('mage',place(-.218,-.426,0,.073,0,0,1.308),t,{lift:.083+.79*wave,look:.318*wave})
  tower({x:1.981,y:1.56,z:-.041,k:'rail',l:1},{},t,true)
  beacon(place(-2.923,1.939,-.025,.141,0,0,.708),t,false)
  visitor({k:'bud',x:1.387,y:-1.46,id:1,r:.358,air:false,heading:.733},t)
  part('titleDais',matrix(),b=>{
    b.band(0,-.097,0,2.12,.202,0x978373,18)
    b.band(0,-.032,0,2.057,.133,0xf9dfa6,18)
    b.band(0,-.009,0,1.867,.102,0xf6cc91,18)
    b.ring(0,.058,0,1.557,.029,cream)
    for(let i=0;i<8;i++)b.star(1.571*cos(i*PI/4),.084,1.571*sin(i*PI/4),.182,lemon,4,turn(-HPI))
  })
  flutter(t)
  paint(t,true)
}
