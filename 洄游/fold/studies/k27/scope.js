function plotter(){
 const code=document.getElementById('scope'),dish=document.getElementById('aerial')
 if(!code)return ()=>{}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const lens=document.getElementById('plot'),c=lens.getContext('2d')
 let enabled=false
 const toggle=()=>{
  enabled=!enabled
  code.setAttribute('aria-pressed',String(enabled))
  lens.hidden=!enabled
  document.body.classList.toggle('scanning',enabled)
 }
 code.onclick=dish.onclick=toggle
 document.addEventListener('keydown',e=>{
  if(e.code==='KeyV'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&document.body.dataset.screen==='battle'&&
   !document.getElementById('battle').inert)toggle()
 })
 return f=>{
  if(document.body.dataset.screen!=='battle')return
  const {center:[X,Y],width:w,height:h,slope:C,yaw,scale:S}=f.view
  const A=cos(yaw),B=sin(yaw),V=sqrt(1-C*C)
  const point=(x,y,z=0)=>[w/2+S*(A*(x-X)+B*(y-Y)),h/2+S*(C*(B*(x-X)-A*(y-Y))-V*z)]
  const [u,v]=point(7.86,13,.83),r=max(18,min(76,S*.92))
  dish.hidden=u<0||u>w||v<74||v>h-91
  dish.style.cssText='left:'+u+'px;top:'+v+'px;width:'+r*2+'px;height:'+r*2+'px'
  if(!enabled)return
  const d=min(devicePixelRatio,2)
  if(lens.width!==Math.round(w*d)||lens.height!==Math.round(h*d)){
   lens.width=Math.round(w*d);lens.height=Math.round(h*d)
  }
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
  const t=reduced.matches?0:f.time
  const label=(x,y,text,bg,fg)=>{
   c.font='bold 12px Consolas, monospace'
   const l=c.measureText(text).width+11
   c.fillStyle=bg;c.fillRect(x-l/2,y-9,l,18)
   c.fillStyle=fg;c.textAlign='center';c.fillText(text,x,y+4)
  }
  c.strokeStyle='#7effde21';c.lineWidth=1
  c.beginPath()
  for(let i=-16;i<=24;i++){
   c.moveTo(...point(-17,i));c.lineTo(...point(17,i))
   c.moveTo(...point(i,-8));c.lineTo(...point(i,24))
  }
  c.stroke()
  const cyan='#8cfff3',bg='#12292a',gold='#ffd77d'
  for(let l of f.field.lanes){
   const color=l.id?gold:cyan
   c.beginPath()
   for(let p of l.nodes)c.lineTo(...point(...p))
   c.strokeStyle=bg;c.lineWidth=3.8;c.stroke()
   c.setLineDash([12,6]);c.lineDashOffset=-t*33
   c.strokeStyle=color;c.lineWidth=2;c.stroke()
   c.setLineDash([])
  }
  for(const [i,p] of f.sites.entries()){
   const [x,y]=point(p.x,p.y,-.92)
   label(x,y,'0'+(i+1),bg,cyan)
  }
  for(const e of f.enemies){
   const [x,y]=point(e.x,e.y,e.z+(e.air?1.57:0)+e.r)
   const r=max(6,S*e.r*1.35)
   c.lineWidth=1.6;c.strokeStyle='#ff623a'
   for(let i=0;i<4;i++){
    const a=PI*.5*i+.42*sin(t)
    c.beginPath();c.arc(x,y,r,a,a+.81);c.stroke()
   }
  }
  if(f.enemies.length){
   const distance=p=>hypot(p.x-f.goal.x,p.y-f.goal.y)
   const first=f.enemies.reduce((a,b)=>distance(a)<distance(b)?a:b)
   const [x,y]=point(first.x,first.y,first.z+(first.air?1.57:0)+first.r)
   const dist=distance(first)
   c.strokeStyle='#ff7046';c.beginPath();c.moveTo(x,y-8);c.lineTo(x+19,y-38);c.stroke()
   label(x+20,y-43,'Δ '+dist.toFixed(1)+' 格','#ad3117','#fff2c9')
  }
 }
}
function miniatures(){
 const lens=document.createElement('canvas')
 lens.width=lens.height=240
 const ctx=lens.getContext('webgl2',{alpha:true,antialias:true})
 if(!ctx)return ()=>false
 const g=castings(lens,ctx),unit=manufacture(g),eye=observatory(g)
 const thumbs=new Map()
 return (el,k)=>{
  if(!thumbs.has(k)){
   const tower=['rail','bell','saw','pod','well','wall','mortar'].includes(k)
   const pilot={arc:'mage',forge:'smith',swarm:'frost'}[k]
   const origin={x:0,y:0,z:0,k}
   g.lens(240,240,tower?55:74,0,0,k==='core'?0:pilot||tower?1:.64,.54,.56,true)
   if(k==='core'){g.group(0,0,0,-.17,.98);eye(0,0,true);g.end()}
   else if(pilot)unit.walker({},{...origin,role:pilot,aim:3.14,zones:[],drones:[]},0)
   else if(tower)unit.arsenal({phase:'fight'},{...origin,wall:k==='wall',l:2,aim:3.75,hp:1,max:1,orbits:[],petals:[]},1)
   else unit.hostile({...origin,heading:0,r:k==='king'||k==='crown'?.68:.88,id:1},0)
   g.flush()
   thumbs.set(k,paint(240,240,c=>{
    c.fillStyle='#ddceb0';c.fillRect(0,0,240,240)
    c.fillStyle='#f8edd0';c.beginPath();c.arc(108,122,98,0,tau);c.fill()
    c.drawImage(lens,0,0)
   }))
  }
  el.getContext('2d').drawImage(thumbs.get(k),0,0,el.width,el.height)
  el.removeAttribute('data-figure')
  return true
 }
}
// Offline systems without a GPU get the same coordinates on a flat route map.
function printMode(canvas){
 const c=canvas.getContext('2d')
 if(!c)return null
 document.documentElement.dataset.k27='schematic'
 const sky=document.getElementById('kSky'),rig=document.getElementById('rig')
 const scan=plotter()
 const paper='#f1e4c4',red='#d73619',black='#18252a',sea='#58cbc1'
 let key='',split=false,angle=0
 function base(v,poster,realm){
  const k=[v.width,v.height,realm,poster].join()
  if(k!==key){key=k;horizon(sky,v.width,v.height,poster,realm)}
  c.setTransform(canvas.width/v.width,0,0,canvas.height/v.height,0,0)
  c.clearRect(0,0,v.width,v.height)
 }
 function disk(x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function beam(a,b,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()
 }
 function home({view:v,time:t}){
  base(v,true,'')
  const w=v.width,h=v.height,tall=w<h*.89
  const k=min(w*(tall?.28:.164),h*(tall?.129:.29))
  c.save();c.translate(w*(tall?.53:.721),h*(tall?.289:.49));c.scale(k,k);c.rotate(angle+t*.04)
  disk(0,0,1.016,black)
  for(let i=0;i<12;i++){
   c.rotate(tau/12)
   c.fillStyle=i%4?paper:red
   c.beginPath();c.arc(split?.22:0,0,.96,-.244,.244);c.lineTo(.18,0);c.fill()
   if(i%3===0)beam([1,0],[1.97,-.38],black,.041)
  }
  for(const [r,col] of [[.694,black],[.611,red],[.54,black],[.39,paper],[.33,black],[.19,red],[.08,'#fffada']])disk(-.22,0,r,col)
  c.restore()
 }
 if(rig){
  rig.onclick=()=>{
   split=!split;rig.setAttribute('aria-pressed',String(split))
   rig.querySelector('span').textContent=split?'合拢组件':'拆解核心'
  }
  const area=document.getElementById('sphere')
  area.onpointermove=e=>{if(e.buttons)angle+=e.movementX*.01}
 }
 function frame(f){
  const v=f.view,{center:[X,Y],width:w,height:h,slope:C,yaw,scale:S}=v
  const A=cos(yaw),B=sin(yaw),V=sqrt(1-C*C)
  base(v,false,f.realm)
  const point=({x,y,z=0})=>[w/2+S*(A*(x-X)+B*(y-Y)),h/2+S*(C*(B*(x-X)-A*(y-Y))-V*z)]
  const path=(a,b,width=2.1)=>{
   beam(point(a),point(b),black,(width+.16)*S*C)
   beam(point(a),point(b),paper,width*S*C)
  }
  if(f.field){
   for(let l of f.field.lanes){
    if(f.pile)l.nodes.slice(1).forEach(([x,y],i)=>path({x:l.nodes[i][0],y:l.nodes[i][1]},{x,y},3.6))
    else for(let [a,b] of l.spans)if(!f.glass||!a.z)path(a,b)
   }
  }else{
   const {y,z,gap}=f.road
   path({x:0,y:19},{x:0,y:0})
   if(!f.glass){
    path({x:-12,y,z},{x:-gap,y,z});path({x:gap,y,z},{x:10,y,z})
    if(!f.open)path({x:-gap,y,z},{x:gap,y,z})
    if(f.map==='valley'){path({x:9,y,z},{x:9,y:2.85});path({x:9,y:2.85},{x:0,y:0})}
   }
  }
  for(let g of f.gates)if(!g.open&&!g.glass)disk(...point(g),S*1.83,'#d7a752')
  function badge(p,r,color,label){
   let [x,y]=point(p)
   disk(x,y,S*r+.9,black);disk(x,y,S*r*.85,color)
   c.fillStyle=black;c.textAlign='center';c.textBaseline='middle'
   c.font='bold '+max(9,S*r*.84)+'px sans-serif';c.fillText(label,x,y)
  }
  if(f.goal||!f.lab)badge(f.goal||{x:0,y:0},1.26,'#ffb03d','27')
  for(let p of f.sites||f.slots)badge(p,.81,paper,'+')
  for(let p of f.towers)if(!p.silent&&(!p.wall||p.hp))badge(p,1,sea,({wall:'墙',rail:'弩',mortar:'炮',pod:'舱',saw:'锯',bell:'钟',well:'井'})[p.k])
  if(f.hero.role||!f.lab)badge(f.hero,.77,'#fff5b3','★')
  for(let e of f.enemies)badge(e,e.r*1.28,red,e.air?'↑':'')
  for(let p of f.shots)if(Number.isFinite(p.x+p.y+p.z))disk(...point(p),S*.18,'#ff9819')
  if(f.goal){const [x,y]=point({x:7.86,y:13});disk(x,y,S*.69,black);disk(x,y,S*.38,red)}
  scan(f)
 }
 return {context:c,frame,home,scale:({native})=>native,idleMs:48}
}
