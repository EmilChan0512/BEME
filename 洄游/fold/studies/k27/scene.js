function openScene(canvas){
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
 if(!context)return printMode(canvas)
 const G=castings(canvas,context),sputnik=observatory(G),works=civilWorks(G,sputnik),unit=manufacture(G)
 const scan=plotter()
 if(entry==='bridge'){
  let book
  thumbnail=(c,k)=>(book??=miniatures())(c,k)
 }
 const layer=document.getElementById('kSky'),control=document.getElementById('rig')
 let key='',target=0,turn=0,spread=0,px=0,py=0,press,last
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function background(v,poster,realm){
  const k=[v.width,v.height,poster,realm].join('/')
  if(key!==k){horizon(layer,v.width,v.height,poster,realm);key=k}
 }
 function inspect(){
  target=1-target
  control.setAttribute('aria-pressed',!!target)
  control.querySelector('span').textContent=target?'合拢组件':'拆解核心'
  if(reduced.matches&&last){spread=target;home(last)}
 }
 if(control){
  control.onclick=inspect
  const area=document.getElementById('sphere')
  area.onpointerdown=e=>{
   area.setPointerCapture(e.pointerId)
   press=[e.clientX,e.clientY,turn]
  }
  area.onpointermove=e=>{
   px=e.clientX/innerWidth-.66;py=e.clientY/innerHeight-.5
   if(press){
    turn=press[2]+(e.clientX-press[0])*.009
    if(reduced.matches&&last)home(last)
   }
  }
  area.onpointerup=e=>{
   if(press&&hypot(e.clientX-press[0],e.clientY-press[1])<7)inspect()
   press=null
  }
  area.onpointercancel=()=>{press=null}
  area.onpointerleave=()=>{px=py=0}
 }
 function home(snapshot){
  last=snapshot
  const {time:t,view:v}=snapshot,{width:w,height:h}=v
  const tall=w<h*.89
  const k=min(w*(tall?.282:.163),h*(tall?.132:.289))
  const x=w*(tall?.53:.721),y=h*(tall?.289:.49)
  background(v,true,'')
  G.lens(w,h,k,0,0,0,0,.999999,true)
  G.rim.position.set(6,5,-1)
  G.sun.position.set(-2.8,4,4.7)
  G.sun.intensity=2.14
  spread+=(target-spread)*.129
  if(!press)turn*=.932
  G.group((x-w/2)/k,(h/2-y)/k+.048*sin(t*.97),0,-.31+.048*sin(.83*t),.17+py*.26+.073*cos(t*.81),-.707+.067*cos(t*.66)+turn+px*.56,1.02)
  sputnik(t,spread)
  G.end()
  G.flush()
 }
 function frame(f){
  const v=f.view,{width:w,height:h,scale,yaw,slope,center:[x,y]}=v
  const t=f.close?f.heroTime:f.time
  background(v,false,f.realm)
  G.lens(w,h,scale,x,y,0,yaw,slope,false)
  G.sun.intensity=2.51
  G.rim.position.set(4,5,1.5)
  if(!f.close){
   works(f,t)
   for(let u of f.towers)unit.arsenal(f,u,t)
   for(let e of f.enemies)unit.hostile(e,t)
   unit.impacts(f,t)
  }else{
   const p=f.hero
   G.disc(p.x,p.y,p.z-.14,1.51,.3,ink)
   for(let i=0;i<36;i++){
    let a=t*.3+i*tau/36
    G.box(p.x+1.32*cos(a),p.y+1.32*sin(a),p.z+.016,.19,.075,.025,i%3?stone:red,a)
   }
   for(let i=0;i<4;i++)G.ring(p.x,p.y,p.z-.32*i,1.47+.13*i,red,true)
  }
  unit.walker(f,f.hero,t)
  G.flush()
  scan(f)
 }
 return {context,frame,home,hand:unit.hand,idleMs:31,floorAlpha:.38,nova:true,
  camera:{yaw:.30,slope:.644},pad(p,hot){return hot?{radius:1.19,stroke:'#ffbe48',fill:'#ffec822f',width:3}:{}},
  scale:({width,height,native,low})=>min(low?1:max(1,native),sqrt(2700000/(width*height))),
  effects:{target:'#ffcf56',reach:'#ffbd65',outline:'#172226',fill:'#2fe7d71a',rim:'#8fffee'}}
}
