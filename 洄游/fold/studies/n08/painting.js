function openScene(canvas){
 const g=canvas.getContext('2d',{alpha:false})
 const cache=document.createElement('canvas'),floor=cache.getContext('2d',{alpha:false})
 const shade=document.createElement('canvas')
 shade.width=shade.height=360
 const silhouette=shade.getContext('2d')
 const shadows={}
 let currentView=null,homeView=null
 plates.oath.addEventListener('load',()=>{
  if(homeView&&document.body.dataset.screen==='home')home(homeView)
 })
 let last='',tip=null,rev=0
 for(const im of Object.values(plates))im.addEventListener('load',()=>rev++)
 function prepare(v){
  g.setTransform(canvas.width/v.w,0,0,canvas.height/v.h,0,0);g.imageSmoothingEnabled=true
 }
 function mote(x,y,r,color='#ffda7c'){
  wash(g,x,y,r*3.4,color+'68')
  ring(g,x,y,r,r,null,color)
 }
 function gleam(x,y,r,t,warm='#ffb337'){
  g.save();g.globalCompositeOperation='lighter'
  wash(g,x,y,r*1.72,warm+'5e')
  wash(g,x,y,r*.59,'#ffecabb5')
  g.translate(x,y);g.rotate(t*.14)
  for(let i=0;i<8;i++){
   const h=i%2?r*.41:r
   line(g,[[0,h],[-.046*r,0],[.046*r,0]],null,0,true,'#ffea9bc7')
   g.rotate(PI/4)
  }
  g.restore()
 }
 function embers(w,h,t,n,fade=1){
  if(reduceMotion.matches)return
  g.save();g.globalCompositeOperation='lighter'
  for(let i=1;i<=n;i++){
   const v=((i*.618+t*(.016+.002*(i%9)))%1),x=w*(i*.432154%1)+24*sin(i+t*.45)
   g.globalAlpha=fade*sin(v*PI)**2*(.46+.33*sin(t*1.8+i))
   mote(x,h*(1-v),.6+i%4*.43)
  }
  g.restore()
 }
 function feedback(){
  const now=performance.now()
  pointer.bursts=pointer.bursts.filter(o=>now-o.start<830)
  for(const p of pointer.bursts){
   const f=(now-p.start)/830
   g.save();g.globalAlpha=(1-f)**2;g.globalCompositeOperation='lighter'
   ring(g,p.x,p.y,6+f*72,6+f*72,'#eeb753',null,1.3)
   for(let i=0;i<18;i++){
    const a=2.4*i,r=(26+i%6*15)*(1-(1-f)**3)
    mote(p.x+r*cos(a),p.y+r*sin(a)+65*f*f,1+i%3*.45)
   }
   g.restore()
  }
 }
 let contact=0,lastHome=0
 function home({time:t,view}){
  homeView={time:t,view}
  const v=optics(view),{w,h}=v,im=plates.oath
  prepare(v);last=''
  if(!im.naturalWidth)return
  const portrait=w/h<.94
  const k=portrait?Math.max(w/im.width,h*.60/im.height):Math.max(w/im.width,h/im.height)
  const W=im.width*k,H=im.height*k,X=(w-W)*(portrait?.642:.49),Y=(h-H)*.22*(portrait?0:1)
  g.fillStyle='#061215';g.fillRect(0,0,w,h)
  g.drawImage(im,X,Y,W,H)
  const x=X+.4698*W,y=Y+.335*H,r=.037*W
  pointer.star={x,y,r:r*2.35}
  contact+=((pointer.hold?1:0)-contact)*(1-Math.exp(-7*Math.min(.12,t-lastHome)))
  lastHome=t
  const p=reduceMotion.matches?0:Math.max(0,1-hypot(pointer.x-x,pointer.y-y)/(r*5))
  g.save();g.globalCompositeOperation='lighter'
  wash(g,x,y,r*(3.25+p),'#ff991f'+(p>.4?'54':'34'))
  gleam(x,y,r*(.84+.18*sin(2*t)+p+contact),t)
  if(contact>.01){
   const tilt=Math.atan2(pointer.y-y,pointer.x-x)
   g.save();g.translate(x,y);g.rotate(tilt)
   const R=r*(2.06+contact*1.14)
   g.globalAlpha=contact*.73
   g.setLineDash([.02*R,.027*R])
   ring(g,0,0,R,R,'#fcd991',null,1);g.setLineDash([])
   for(let j=0;j<3;j++){
    g.rotate(t*.33+PI*.52)
    ring(g,0,0,R,.52*R,'#ffb74ca6',null,1)
    gleam(R*cos(j+t),R*.52*sin(j+t),r*.17,t)
   }
   g.restore()
   const dx=pointer.x-x,dy=pointer.y-y
   for(let i=0;i<60;i++){
    const u=(i*.382+.7*t)%1
    g.globalAlpha=contact*sin(PI*u)
    mote(x+dx*u+r*sin(u*PI)*cos(t*3+i)*.37,y+dy*u-r*sin(PI*u)*(.4+.37*sin(t*3+i)),r*.026)
   }
   gleam(pointer.x,pointer.y,r*.45,t)
  }
  for(let i=0;i<27;i++){
   const a=t*(.18+i%3*.12)+i*2.39,d=r*(1.12+i%7*.27)
   g.globalAlpha=.54+.42*sin(i+t*2)
   mote(x+cos(a)*d,y+sin(a)*d*.89,r*(.012+i%3*.006))
  }
  g.restore()
  if(portrait){
   const tint=g.createLinearGradient(0,.27*h,0,.59*h)
   tint.addColorStop(0,'#05111400');tint.addColorStop(1,'#061215')
   g.fillStyle=tint;g.fillRect(0,0,w,h)
  }
  embers(w,h,t,110);feedback()
 }
 function shadow(key,x,y,size,alpha){
  const glyph=glyphs[key]
  if(!glyph||!plates[glyph.plate].naturalWidth)return
  if(!shadows[key]){
   silhouette.clearRect(0,0,360,360);stamp(silhouette,key,180,360,360)
   silhouette.globalCompositeOperation='source-in';silhouette.fillStyle='#16141b';silhouette.fillRect(0,0,360,360)
   silhouette.globalCompositeOperation='source-over'
   const c=shadows[key]=document.createElement('canvas')
   c.width=c.height=160;c.getContext('2d').drawImage(shade,0,0,160,160)
  }
  g.save();g.translate(x,y);g.transform(.9,0,.76,-.28,0,0);g.globalAlpha*=alpha
  g.drawImage(shadows[key],-size*.5,-size,size,size)
  g.restore()
 }
 function frame(f){
  const v=optics(f.view),{w,h,c,s,A,B,V,at,pos}=v,hero=f.hero
  currentView=v
  const t=reduceMotion.matches&&f.phase==='plan'?0:f.time
  // Resolve moving scenery once per CSS pixel. Foreground pieces retain the display scale.
  const movie=document.body.dataset.screen==='cinema'
  const fw=movie?Math.min(canvas.width,w):canvas.width,fh=movie?Math.min(canvas.height,h):canvas.height
  const state=[fw,fh,...f.view.center,s,v.a,c,f.layout,f.open,f.glass,f.scrapped,f.realm,rev, ...f.gates.flatMap(q=>[q.open,q.glass,Math.min(.31,q.age)]),Math.min(.31,f.bridgeAge)].join(':')
  prepare(v)
  if(last!==state){
   if(cache.width!==fw||cache.height!==fh){cache.width=fw;cache.height=fh}
   floor.setTransform(cache.width/w,0,0,cache.height/h,0,0)
   masonry(floor,v,f);last=state
  }
  g.drawImage(cache,0,0,w,h)
  // Light caught on individual wave crests, sampled only over open water.
  if(!reduceMotion.matches){
   g.save();g.globalCompositeOperation='lighter'
   for(let i=1;i<=38;i++){
    const u=(i*.618%1),a=w*(.58+.21*u)+8*sin(i+t),b=h*(.09+.078*sin(i*12.23))
    g.globalAlpha=.22*(.5+.5*sin(i*2.17+t*1.88))**3
    wash(g,a,b,w*(.004+.015*(i%4)/4),'#ffbd5b',.071)
   }
   g.restore()
  }
  if(f.close){
   g.fillStyle='#070e14b8';g.fillRect(0,0,w,h)
   wash(g,...pos(hero,1),s*3,'#da9a4466')
  }
  const queue=[]
  function add(p,k,m,opt={}){
   const push=opt.foe?p.kick:null
   const impact=opt.tower&&p.rattle>f.t?.07*sin((p.rattle-f.t)*43):0
   const [x,y]=at(p.x+(push?.x||0)+impact,p.y+(push?.y||0),(p.z||0)+(push?.z||0)+(p.air?1.36+(p.bob||0):0)),size=s*m
   if(x<-size||x>w+size||y<0||y>h+size)return
   const z=p.z||0
   queue.push({...opt,x,y,size,k,p,depth:y+z*V*s*.9+(opt.order||0)})
  }
  if(!f.close){
   if(f.pile){
    const relic=f.goal||{x:10.47,y:5,z:1.9}
    add({...relic,z:0},'core',3.68,{bloom:true})
    if(f.sites){
     add({x:6.08,y:9.12},'victory',3.16)
     add({x:-7.74,y:1.38},'eagle',2.22)
    }
    const lamps=f.sites?[[-9.78,7.04],[-9.79,3.05],[-9.19,12.33],[-4.8,14.4],[-.1,14.36],[4.01,12.16],[11.26,7.07],[11.32,3.02]]:[[-9.77,7.1],[-9.83,2.98],[-5.37,13.41],[-3.1,13.41],[11.2,7.1],[11.3,3.04]]
    lamps.forEach(([x,y],i)=>add({x,y},'fire',i===1||i===7?.91:1.12))
    if(f.sites&&f.phase==='plan'){
     for(const p of f.sites){
      const [x,y]=pos(p)
      if(!f.towers.find(u=>!u.silent&&hypot(u.x-p.x,u.y-p.y)<.2)){
       const near=hypot(pointer.x-x,pointer.y-y)<s*1.22
       if(near||document.querySelector('.site.lit')){
        ring(g,x,y,s,c*s,'#fff6b8','#ffce5842',2)
        wash(g,x,y,s*1.5,'#ffca5576')
       }
      }
     }
    }
   }else{
    if(!f.lab)add({x:0,y:0},'core',3.25,{bloom:true})
    for(const p of f.deposits)add(p,p.hp?'well':'pillar',2.3)
    for(const p of f.portals){
     const [x,y]=pos(p)
     ring(g,x,y,s,.55*s,'#ffdc96','#39082bba',2)
     gleam(x,y,s*.7,t,'#c370ff')
    }
    if(f.crate)add(f.crate,'mortar',1.25)
    for(const p of f.luck?.carts||[])add(p,'siege',1.55)
    for(const p of f.luck?.stones||[])add(p,'prism',1.06)
   }
   for(const u of f.towers){
    if(u.silent)continue
    const scale=u.k==='wall'?Math.min(3.75,1.58+.5*(u.height||u.l)):2.32+.14*(u.l-1)
    add(u,u.k,scale,{tower:true,flip:['rail','mortar'].includes(u.k)&&u.strikes>0&&sin(u.aim)*A+cos(u.aim)*B>.03})
    for(const p of [...u.orbits,...u.petals])add(p,u.k==='pod'?'fire':'saw',.68)
   }
   for(const q of f.enemies){
    const size=q.k==='crown'||q.k==='king'?2.55:q.k==='ram'?2.1:q.k==='wing'||q.k==='gale'?1.8:q.k==='dart'?1.46:Math.min(2.16,.82+q.r*1.46)
    const phase=t*(q.air?5:12)+q.id*2.517
    const step=q.air?.09*sin(phase):q.preview?.009*sin(2*t+q.id):!q.frozen&&!q.stun?.067*Math.abs(sin(phase)):0
    add(q,q.k,size,{foe:true,step,flip:sin(q.heading)*A+cos(q.heading)*B>.1})
   }
  }
  if(hero.role&&hero.hp>0){
   const [x,y]=pos(hero),radius=s*.74
   ring(g,x,y,radius,radius*c,'#6a371b','#ffe39b44',s*.06)
   ring(g,x,y,radius,radius*c,'#fff1c1',null,s*.034)
   const turn=!!(hero.acted||hero.wind||hero.move)&&sin(hero.aim)*A+cos(hero.aim)*B>.08
   add(hero,hero.role,2.53,{hero:true,flip:turn,step:hero.move?.05*Math.abs(sin(hero.walk*6)):0,order:s*.32})
  }else if(!hero.role&&!f.pile&&!f.lab){
   const [x,y]=pos(hero)
   ring(g,x,y,s*.71,s*.71*c,'#f3c683','#184048',s*.055)
   ring(g,x,y,s*.6,s*.6*c,'#c38b44',null,s*.03)
   add(hero,leaders[f.origin]||'guard',1.58,{hero:true})
  }
  for(const z of hero.zones){
   const [x,y]=pos(z),r=z.radius*s
   if(r>0){
    g.save();g.translate(x,y);g.scale(1,c);g.rotate(t*(z.k==='nova'?.42:-.38));g.globalAlpha=.72
    dial(g,0,0,r);g.restore()
   }
  }
  for(const p of hero.drones)add(p,'eagle',.62)
  queue.sort((a,b)=>a.depth-b.depth)
  for(const o of queue){
   const {x,y,k,size,p}=o
   const flying=p.air||p.flight
   const foot=y+(p.air?V*s*1.36:p.flight?V*s*(p.z||0):0)
   wash(g,x,foot,size*.61,'#170f11a3',.31)
   shadow(k,x,foot,size,flying?.2:.37)
  }
  tip=null
  for(const o of queue){
   const {x,k,size,p}=o
   const y=o.y-(o.step||0)*s+size*(k==='ram'?.13:k==='dart'?.22:o.foe?.045:o.hero?.058:.135)
   g.save()
   if(p.flash>0||p.lit||p.iced||p.frozen||p.burnUntil>f.t)g.filter=p.frozen||p.iced?'brightness(1.34) hue-rotate(174deg)':p.burnUntil>f.t?'saturate(2) brightness(1.26)':'brightness(1.8)'
   if(f.glass&&p.z>=2.9&&!o.foe)g.globalAlpha=.58
   const recoil=o.tower&&p.kick?Math.min(.1,p.kick)*s:0
   stamp(g,k,x+(o.flip?-recoil:recoil),y,size,o.flip)
   g.restore()
   if(o.tower&&f.phase==='plan'&&p.l>1&&!p.wall){
    for(let i=0;i<Math.min(p.l,4);i++)mote(x+(i-(p.l-1)/2)*s*.23,o.y+s*.23,s*.07)
   }
   if(k==='fire'){
    const a=x+.06*size,b=y-size*.71
    gleam(a,b,size*(.21+.044*sin(t*7+x)),t,'#fc6d1e')
    for(let i=0;i<7;i++){
     const d=(i/7+t*.74+x)%1
     mote(a+size*(.15*sin(i+x)-d*.2),b-d*size*.48,size*.022*(1-d),'#ffaf39')
    }
   }
   if(o.bloom){
    const Y=y-size*.684
    gleam(x,Y,size*(.14+.025*sin(2.48*t)),t)
    for(let i=0;i<13;i++){
     const a=t+i*2.398
     mote(x+size*.34*cos(a),Y+size*.25*sin(a),size*(.004+.003*(1+sin(a*3))))
    }
   }
   if(o.tower&&(p.charge>0||p.kick>0)&&k!=='wall'){
    gleam(x+(o.flip?1:-1)*size*.32,y-size*.72,size*(.1+Math.min(.22,p.kick||0)),t)
   }
   if(o.hero){
    const hx=x+(o.flip?1:-1)*size*.326,hy=y-size*.856
    const dx=(hx-x)/s,dz=(y-hy)/s/V
    tip={x:p.x+A*dx,y:p.y+B*dx,z:(p.z||0)+dz-size*.058/(V*s)}
    if(k==='mage'||k==='frost')gleam(hx,hy,size*(hero.wind?.25:.115+.018*sin(3*t)),t,k==='frost'?'#77dcff':'#ffaf31')
    if(hero.wind&&hero.track){
     const [a,b]=pos(hero.track)
     const r=s*(hero.wind.radius||1)
     ring(g,a,b,r,c*r,'#fff9b8','#ffcc492f',2)
     gleam(a,b,r*hero.wind.progress*.38,t)
    }
   }
  }
  for(const shot of f.shots){
   if(!Number.isFinite(shot.x+shot.y))continue
   const [x,y]=pos(shot)
   if(shot.kind==='blade'){
    g.save();g.translate(x,y);g.rotate(shot.age*15);stamp(g,'saw',0,s*.46,s*.93);g.restore()
   }else{
    const r=s*(shot.kind==='shell'?.21:.082)
    wash(g,x,y,r*3.4,'#ff5d13df')
    ring(g,x,y,r,r,'#ffd678',shot.kind==='shell'?'#4a1f0a':'#fff6ad',1.8)
    gleam(x,y,r*1.23,t)
   }
  }
  for(const q of f.fx){
   if(!Number.isFinite(q.x+q.y)||q.life<=0)continue
   const [x,y]=pos(q),u=q.age/q.life
   if(u<0||u>1)continue
   const nova=q.type==='nova'
   if(!nova&&!['blast','pop','hit','break','burst','pulse','thump','heroFX'].includes(q.kind))continue
   const r=(q.r||.62)*s
   g.save();g.globalCompositeOperation='lighter';g.globalAlpha=1-u
   if(nova){
    const beam=g.createLinearGradient(0,0,0,Math.max(1,y))
    beam.addColorStop(0,'#fdb44e00');beam.addColorStop(1,'#ffe992ba')
    for(let i=0;i<18;i++){
     const d=sin(i*4.4)*r*.77,span=r*(.02+.14*cos(i*14)**2)
     g.save();g.globalAlpha*=.4
     line(g,[[x+d*.7,y+d*.11],[x+r*1.35+d,-20],[x+r*1.35+d+span,-20],[x+d*.7+span*.85,y+d*.11]],null,0,true,beam)
     g.restore()
    }
    for(let i=0;i<50;i++){
     const k=(i*.397+u*1.3)%1
     const a=x+sin(i*3.7)*r*.77+r*k,b=y-k*2.7*r
     line(g,[[a,b],[a+r*.03,b-r*.084]],'#ffc76a99',s*.025)
    }
    ring(g,x,y,r*(.66+.44*u),r*c*(.66+.44*u),'#ffebae',null,3)
   }
   gleam(x,y,(nova?.83:.44)*r*(.8+u),t)
   for(let i=0;i<(nova?56:10);i++){
    const a=i*2.4,d=r*(i%5*.17+.31)*(1-(1-u)**3)
    mote(x+cos(a)*d,y+c*sin(a)*d-r*4*u*(1-u)*((i%7)*.13+.16),s*.034)
   }
   g.restore()
  }
  embers(w,h,t,54,.67);feedback()
 }
 return {context:g,home,frame,hand:()=>tip,idleMs:35,scale:({width,height,native,low})=>Math.min(low?1:Math.max(1.3,native),Math.sqrt(4e6/width/height)),camera:{yaw:.238,slope:.666},
  pad(p,hot){
   if(!currentView)return false
   const {pos,s,at}=currentView,[x,y]=pos(p),r=s*.74
   g.save()
   if(p.wall){
    const a=p.heading??(p.face==='left'?-PI/2:0)
    const points=[-1,1].map(n=>at(p.x+n*1.04*cos(a),p.y-n*1.04*sin(a),p.z))
    for(const [color,d] of [['#2f211d',.22],[hot?'#ffde7f':'#e6bc7e',.115]]){
     line(g,points,color,s*d)
     for(const [x,y] of points)line(g,[[x,y-s*.28],[x,y+s*.12]],color,s*d)
    }
   }else{
    ring(g,x,y,r,r*.79,'#402918',hot?'#a44722':'#102938',s*.12)
    ring(g,x,y,r*.89,r*.71,hot?'#ffedab':'#c89652',null,s*.05)
    for(const d of [0,1])line(g,[[x-r*.44*d,y-r*.44*(1-d)],[x+r*.44*d,y+r*.44*(1-d)]],hot?'#fff':'#ffe6b4',Math.max(1.7,r*.13))
   }
   g.restore();return true
  },nova:true,floorAlpha:.67,effects:{outline:'#4f3624',rim:'#ffe8a9',fill:'#e8a53829',target:'#f99637',reach:'#805527'}}
}
