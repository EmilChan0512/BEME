'use strict'
// A common playable causeway, six illustrated horizons. Cache the masonry and
// the distant architecture separately so panning the board never repaints a city.
const Realms=(()=>{
 const labels=presentation.realms||{orrery:'群青星仪',nave:'倒悬教堂',titan:'巨人遗骸',library:'无尽书库',sea:'受难之海',babel:'巴别塔外壁',moon:'月球墓园'}
 const palette={
  nave:['#532236','#f8a24b','#ffdb83','#ae4459'],
  titan:['#354942','#e3c477','#aedbc4','#739377'],
  library:['#43291f','#f3b975','#ffe1a3','#b67342'],
  sea:['#451828','#eb6861','#ffaf77','#a53a47'],
  babel:['#2e4954','#ffbc6c','#ffe699','#cb8760'],
  moon:['#37316a','#bca8ed','#abffff','#5783ca']
 }
 const key=typeof FoldProfile==='undefined'?'fold.art.orrery.v1.realm':FoldProfile+'realm',sky=document.createElement('canvas')
 let current='orrery',cache='',g,rand
 const requested=new URLSearchParams(location.search).get('realm')
 try{const id=localStorage.getItem(key);if(Object.hasOwn(labels,id))current=id}catch{}
 if(Object.hasOwn(labels,requested))current=requested
 function choose(id){
  if(!Object.hasOwn(labels,id))return
  current=id;lastDraw=-1e3
  try{localStorage.setItem(key,id)}catch{}
  const header=$('labDesk')?.querySelector('header>b')
  if(header)header.textContent=labels[id]
  if(requested)try{
   const u=new URL(location.href);u.searchParams.set('realm',id);history.replaceState(null,'',u.href)
  }catch{}
 }
 const pi=Math.PI
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function grad(x,y,v,w,...colors){
  const a=g.createLinearGradient(x,y,v,w)
  colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a
 }
 function path(points,c,b,w=1){
  g.beginPath()
  for(const v of points){
   if(v.length===2)g.lineTo(...v)
   else if(v.length===4)g.quadraticCurveTo(...v)
   else g.bezierCurveTo(...v)
  }
  if(c){g.closePath();g.fillStyle=c;g.fill()}
  if(b){g.lineWidth=w;g.strokeStyle=b;g.stroke()}
 }
 const line=(p,b,w)=>path(p,null,b,w)
 function ring(x,y,r,c,b,w=1,h=r){
  g.beginPath();g.ellipse(x,y,r,h,0,0,TAU)
  if(c){g.fillStyle=c;g.fill()}
  if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke()}
 }
 function haze(x,y,r,c,a=1){
  const d=g.createRadialGradient(x,y,0,x,y,r)
  d.addColorStop(0,c);d.addColorStop(.45,c+'6b');d.addColorStop(1,c+'00')
  g.save();g.globalAlpha*=a;rect(x-r,y-r,r*2,r*2,d);g.restore()
 }
 function star(x,y,r,c){
  path([[x-r,y],[x-.14*r,y-r*.15],[x,y-1.6*r],[x+.14*r,y-r*.15],[x+r,y],[x+.14*r,y+r*.15],[x,y+r*1.6],[x-.14*r,y+r*.15]],c)
 }
 function local(x,y,scale,angle,fn){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);fn();g.restore()
 }
 function both(fn){
  for(const j of [-1,1]){g.save();g.scale(j,1);fn(j);g.restore()}
 }
 function wash(...colors){rect(-5000,-2500,10000,6000,grad(0,0,0,940,...colors))}
 function peaks(y,height,c){
  const a=[[-2200,2000]]
  for(let x=-2200;x<=2200;x+=13)a.push([x,y-height*(.47*sin(x*.014)+.25*sin(.026*x)+.19*sin(.053*x)+.18*rand())])
  path([...a,[2200,2000]],c)
 }
 function stars(n){
  for(let i=0;i<n;i++){
   const x=rand()*2400-1200,y=rand()*1080-40
   if(i%79)ring(x,y,rand()*1.42,i%3?'#fdfddf81':'#ffffff40')
   else{star(x,y,rand()*4+2,'#ffffda');haze(x,y,14,'#ffcf77',.48)}
  }
 }
 function clouds(y,tint){
  for(let i=0;i<24;i++){
   const x=rand()*2180-1160,v=y+rand()*362
   local(x,v,.5+rand(),-.075,()=>{
    for(let k=0;k<6;k++){
     const q=rand()*14+k*5
     path([[-189,q],[2-210*rand(),q-9],[46,-52*rand(),107,q-4],[216,q+2],[103,q+8],[-78,q+5]],tint)
    }
   })
  }
 }
 function cable(x,y,u,v,bow,color,w=3){
  line([[x,y],[(x+u)/2,(y+v)/2+bow,u,v]],color,w)
  for(let i=1;i<=15;i++){
   const f=i/16,a=x+(u-x)*f,b=y+(v-y)*f+2*bow*f*(1-f)
   ring(a,b,w*1.65,color,'#ffcf7d69',.92)
   if(!(i%4)){rect(a-1,b,2,22,color);star(a,b+24,4,'#ffc675')}
  }
 }
 function cross(x,y,w,c){
  rect(x-.08*w,y,w*.16,1.45*w,c);rect(x-w*.5,y+.38*w,w,.13*w,c)
 }
 function spire(x,y,z,body,light){
  local(x,y,z,0,()=>{
   rect(-22,-126,44,332,body)
   path([[-25,-117],[0,-218],[25,-117]],body)
   line([[0,-217],[19,-122],[19,118]],light,2)
   rect(-29,-117,58,7,body);rect(-30,-112,60,2,light)
   for(let k=-1;k<=1;k++)path([[k*11-3,-84],[k*11,-103],[k*11+3,-84],[k*11+3,-22],[k*11-3,-22]],light)
   cross(0,-236,18,body)
  })
 }
 function rose(x,y,r){
  local(x,y,r/160,0,()=>{
   ring(0,0,164,'#23152e','#ffcb6c',5)
   for(const a of [103,106,123,146,155])ring(0,0,a,null,'#f0a959',2)
   for(let i=0;i<24;i++)local(0,0,1,TAU*i/24,()=>{
    path([[-17,-132],[0,-160],[17,-132],[0,-108]],i%2?'#a83552':'#df5a42','#f3aa5b',2)
    ring(0,-135,7,'#ffbc6a')
    if(i%2)return
    path([[0,-112],[-42,-71,-9,-32],[0,-21],[9,-32],[42,-71,0,-112]],i%4?'#c13748':'#882752','#facc7a',3)
    path([[0,-104],[-12,-72],[0,-48],[12,-72]],'#ff9d4f','#ffe3a3',1.4)
    ring(0,-74,6,'#ffe09b')
   })
   ring(0,0,33,'#6e2949','#ffcf68',4);star(0,0,23,'#fff5aa')
   haze(0,0,219,'#fb5b35',.33)
  })
 }
 function nave(){
  wash('#1b112e','#c24b46','#ffb257','#853039','#1a1029','#100d20')
  haze(43,303,429,'#ffbd53')
  for(let i=-15;i<=15;i++)spire(79*i,480+rand()*101,.42+rand()*.81,'#5b23387a','#ffd27681')
  peaks(671,101,'#541e38');peaks(711,130,'#2a1531')
  g.save();g.translate(0,20);g.scale(1,-1)
  for(let i=-10;i<=10;i++)spire(i*80,-5,.6+rand()*1.36,'#461632','#e9814c')
  both(()=>{
   for(let i=0;i<3;i++)spire(326+i*118,4,1.32+.53*i,'#1f1329','#d65e42')
   path([[145,110],[700,110],[700,-488],[534,-380],[420,2,153,-6]],'#120f25')
   for(let i=0;i<4;i++)line([[135,1+i*12],[432,12+12*i,532+10*i,-376]],i%2?'#a25d48':'#593345',5)
   for(let i=0;i<7;i++)rect(220+i*37,-26-26*i,13,180+26*i,'#201329')
  })
  g.restore()
  cable(-751,2,0,46,357,'#33142a',4);cable(0,46,710,-70,360,'#33142a',4)
  rose(0,159,160)
  for(let i=-24;i<=24;i++){
   const x=i*13,d=Math.abs(x)
   if(d>166||i%3===0)continue
   rect(x,277-d*.41,1.4,60+45*rand(),'#ffefa1ac')
  }
  for(let i=0;i<18;i++){
   const x=rand()*830-415
   path([[x*.3,118],[x,621],[x+rand()*90,681]],'#fff4a71a')
  }
  clouds(378,'#ff966408')
 }
 function titan(){
  wash('#102b37','#4c9790','#f5cca0','#486359','#142034','#0b1521')
  haze(309,119,427,'#f7d68f',.79)
  ring(349,153,79,'#fff2b5');clouds(22,'#ffe7a50e')
  peaks(373,164,'#426066');peaks(503,190,'#253f47')
  const rim='#f9d68f',bone='#af9972',voids='#112431'
  local(99,302,1.16,.24,()=>{
   // Broken halo and the crown of the sleeper.
   for(const r of [213,228,256])ring(0,-22,r,null,'#f3c473c4',2.2)
   for(let i=0;i<50;i++)local(0,-22,1,TAU*i/50,()=>{
    line([[0,-250],[0,i%5?-258:-286]],rim,i%5?1:4)
    if(!(i%5))star(0,-231,9,rim)
   })
   both(j=>{
    for(let i=0;i<5;i++){
     const x=98+i*27
     path([[x-47,-78],[x+33,-230+rand()*44],[x+78,-283+rand()*100],[x+31,-69]],'#384a49',rim,3)
     line([[x,-80],[x+42,-184]],'#ae9766',5)
    }
    path([[120,-47],[168,-97,224,-51],[254,-43,305,-128],[315,-37,234,4],[169,43,139,25]],'#6c725c',rim,4)
    for(let i=0;i<4;i++)line([[171+i*18,-57],[168+i*18,-19,197+i*18,11]],'#344941',6)
    path([[31,121],[112,108],[138,191],[87,251],[28,246]],'#82795f',rim,3)
   })
   path([[-163,-24],[-180,-194,-71,-203],[42,-249,126,-183,153,-97],[188,-28,145,37],[159,107],[93,130],[64,187],[-79,166],[-98,110],[-165,100],[-148,44]],
    grad(-136,0,144,-108,'#263f42','#646958','#bcaa7a','#f0d393'),rim,3)
   both(j=>{
    path([[23,-16],[101,-51],[137,-18],[128,35],[81,73],[37,50]],voids,'#5d6252',10)
    path([[14,-18],[110,-77],[140,-30],[100,-43],[20,1]],'#676a54',rim,2)
    path([[44,79],[143,42],[161,75],[76,119]],'#455451',bone,3)
    for(let i=0;i<4;i++){
     const x=7+20*i
     path([[x,127-i],[x+17,126-i],[x+13,154+rand()*21],[x,159]],'#c9b081','#3f4641',3)
    }
    for(let i=0;i<13;i++){
     const x=89+i*7
     line([[x,40],[x+9,69],[x-6,118+139*rand()]],'#23423adb',2.5+rand()*5)
    }
    if(j===1){haze(76,18,56,'#6cfcbf',.55);star(76,19,12,'#b7ffd3')}
   })
   path([[-34,110],[-6,31],[27,105],[0,89]],voids)
   line([[-110,-180],[-44,-99],[-56,-83],[-13,-4],[-19,26]],'#2f4746',6)
   line([[-48,-89],[37,-130],[41,-164]],'#2f4746',3)
   line([[49,-199],[104,-108],[91,-58]],'#594f3e',4)
  })
  for(let i=0;i<5;i++)local(-311-67*i,688,1-i*.08,.28-i*.12,()=>{
   path([[-125,122],[-273,-240,-47,-483,131,-439],[-101,-383,-107,-180],[-46,152]],grad(-181,0,65,0,'#304848','#887f5e','#ead394'),rim,3)
   line([[-153,-95],[-164,-323,48,-426]],'#425852',6)
  })
  peaks(678,120,'#183338');clouds(341,'#c8ffdf13')
 }
 function books(x,y,w,h){
  rect(x,y,w,h,'#1a101a')
  const tones=['#7b2f2f','#875232','#683224','#265150','#52454a','#452b31','#935730','#22403d']
  let i=0
  while(i<w-9){
   const size=4+rand()*8,a=h*(.42+rand()*.52),b=x+i,z=y+h-a
   rect(b,z,size-1,a,tones[Math.floor(rand()*tones.length)])
   for(const f of [.12,.21,.86])rect(b+1,z+a*f,size-3,1.3,'#ffbd6199')
   if(rand()>.46)rect(b+2,z+.39*a,size-5,.19*a,'#d292526e')
   i+=size
  }
  rect(x,y,w,h,grad(x,y,x,y+h,'#140e19ba','#27121400','#d58b310c','#210f1a65'))
  rect(x-3,y+h,w+6,7,'#6e3528');rect(x-3,y+h,w+6,1.5,'#e29853')
 }
 function library(){
  wash('#331021','#c26a2c','#ffedb5','#603627','#100e19')
  haze(0,239,271,'#ffdb76')
  both(()=>{
   for(let k=0;k<5;k++){
    const x=51*1.59**k,z=x/205
    g.save();g.translate(x,121);g.transform(z,.24*z,0,z,0,0)
    for(let i=0;i<4;i++){
     const dx=135*i
     for(let j=-9;j<17;j++)books(dx,64*j,125,57)
     rect(dx-14,-640,16,1880,'#2a1220')
     rect(dx-14,-640,3,1880,'#955436')
     for(let j=-3;j<8;j++){
      const y=192*j
      rect(dx-25,y,159,16,'#36181c')
      for(let n=0;n<10;n++)rect(dx+13*n,y-29,3,29,'#d89a4b')
      rect(dx-18,y-29,159,4,'#e6b567')
      rect(dx-23,y,159,3,'#ffbd69')
      ring(dx-5,y-31,5,'#ffda7a')
      haze(dx-5,y-31,30,'#ffa337',.81)
     }
    }
    g.restore()
    if(k<4)rect(x-7,-300,1.1*x,1710,'#ed994a2d')
   }
   for(const r of [105,228,351,480]){
    line([[r,880],[r,116],[r,91-r*.32,0,38-r*.36]],'#180e19',15)
    line([[r-6,880],[r-6,116],[r-6,91-r*.32,0,38-r*.36]],'#b57445',3)
   }
  })
  // Stair treads recede to a common vanishing point.
  for(let i=0;i<107;i++){
   const a=i*.151,r=23+i*3.66,x=r*sin(a),y=180+i*4.62-r*.15*cos(a)
   if(i>18&&cos(a)<-.48)g.globalAlpha=.4
   const w=r*.28
   path([[x-w*.6,y],[x+w*.6,y],[x+w*.46,y+w*.22],[x-w*.67,y+w*.21]],'#693021','#eea254',1.5)
   line([[x+w*.6,y],[x+w*.6,y-w*.65]],'#42151c',2)
   ring(x+w*.6,y-w*.65,2,'#ffd762')
   g.globalAlpha=1
  }
  cable(-443,-35,-36,41,244,'#2f1521')
  cable(134,-33,501,-17,191,'#39131e')
  for(let i=0;i<16;i++){
   const x=rand()*890-445,y=21+rand()*289
   rect(x,-10,1.1,y+11,'#ffc26381');local(x,y,rand()*.6+.5,0,()=>{
    path([[0,-9],[10,7],[6,29],[0,41],[-6,29],[-10,7]],'#fff4aa','#a65623',3)
    haze(0,21,54,'#ff9d2d',.85)
   })
  }
  rect(-175,-80,350,982,grad(-175,0,175,0,'#fec76900','#ffc76547','#ffe09850','#ffca6600'))
 }
 function sea(){
  wash('#1b1026','#bd3446','#fd8e59','#742435','#1b122c')
  const x=57,y=196
  haze(x,y,316,'#ffb449')
  ring(x,y,132,'#ffba72');ring(x-7,y-8,124,'#300f25','#ffefae',3)
  ring(x,y,159,null,'#ffc16b83',2);ring(x,y,166,null,'#ffc16b63')
  clouds(23,'#48152919')
  peaks(338,67,'#651832');peaks(365,43,'#391528')
  rect(-2000,359,4000,1600,grad(0,358,0,889,'#dd5344','#622437','#351729','#130f20'))
  for(let i=0;i<3550;i++){
   const d=rand(),a=(rand()-.5)*1831,b=359+694*d**1.8
   rect(a,b,rand()*63+6,1+rand()*2.5,Math.abs(a-x)<151*d+rand()*36?'#ff995b91':i%3?'#ff875d33':'#1f102541')
  }
  for(let i=-13;i<14;i++){
   if(!i||i===1)continue
   const z=(.31+rand()*.74)*(Math.abs(i)%4===0?2:1),x=i*92,y=380+rand()*134
   local(x,y,z,rand()*.42-.21,()=>{
    cross(0,-169,125,'#210f1e')
    line([[-9,0],[-9,-171],[8,-171]],'#c35841',2)
    ring(0,-112,33,null,'#210f1e',5)
    path([[-27,0],[-34,-23],[8,-38],[23,-17],[45,3]],'#261324')
    line([[-45,0],[52,0]],'#ffc280',1.5)
   })
  }
  cable(-768,-80,-329,171,213,'#140f20',6);cable(331,182,681,-132,216,'#190f22',7)
  cable(-481,99,376,148,429,'#2b0e21',3)
  for(let i=0;i<27;i++){
   const x=rand()*2000-1000
   local(x,846+235*rand(),rand()*2+.6,rand()-.5,()=>cross(0,-90,101,'#0b0b19'))
  }
 }
 function babel(){
  wash('#245179','#ffbf7b','#ffdea5','#57748d','#182b4c')
  haze(-162,127,320,'#ffd075')
  ring(-165,137,68,'#fff4b4')
  clouds(-20,'#fff4c515');peaks(420,98,'#746167')
  for(let i=-8;i<9;i++)spire(134*i,411+rand()*188,.76+rand(),'#38475c8e','#f4b86a')
  // Splayed arcades turn around the cylindrical exterior of the tower.
  for(let k=-2;k<11;k++){
   const r=109+k*38,y=45+k*97,x=157-k*6
   const face=grad(x-r,y,x+r,y,'#f2c26c','#c17642','#51374c','#293554','#112844')
   ring(x,y,r,face,null,0,12)
   rect(x-r,y,r*2,110,face)
   ring(x,y+110,r,face,null,0,12)
   for(let i=0;i<24;i++){
    const a=pi*(i+.5)/24,z=sin(a),u=x-r*cos(a),v=y+z*14,d=r*z*.047
    path([[u-d,v+91],[u-d,v+41],[u,v+9,u+d,v+41],[u+d,v+91]],'#201c36')
    path([[u-d*.72,v+89],[u-d*.72,v+43],[u,v+24,u+d*.68,v+43],[u+d*.68,v+89]],i%4?'#422e3b':'#de8243')
    rect(u-d-2,v+33,2,57,'#ffc582')
    if(i%5===1)path([[u-d-2,v+8],[u+d+1,v+8],[u+d,v+58],[u,v+76],[u-d,v+54]],'#ae332e','#f6ac58')
   }
   for(const [dy,w,c] of [[0,17,'#583847'],[-8,5,'#f1c474'],[7,2,'#df975b']]){
    g.beginPath();g.ellipse(x,y+dy,r+5,14,0,0,pi);g.lineWidth=w;g.strokeStyle=c;g.stroke()
   }
  }
  for(let i=0;i<3;i++){
   const y=260+102*i,x=-585+49*i
   path([[x,y],[40,y+135],[22,y+158],[x,y+49]],'#3b3345','#ffe398',3)
   for(let j=0;j<7;j++){
    const u=x+j*79,v=y+49+17*j
    rect(u,v-18,29,314,'#39334a')
    line([[u,v],[u+31,v+18,u+31,v+96]],'#ffd499',3)
   }
  }
  clouds(328,'#ffda941b');clouds(568,'#839bdc21')
 }
 function moon(){
  wash('#0b122d','#232254','#484687','#181331','#070c1b');stars(1210)
  local(102,221,1,-.32,()=>{
   haze(0,0,366,'#6392f6',.75)
   for(const r of [213,218,255])ring(0,0,r,null,'#a6e3ff9a',1.5)
   ring(0,0,184,grad(-123,-167,116,157,'#f9fffb','#83e1f4','#5189c0','#494993'),'#ccffff',5)
   g.save();g.clip()
   for(let i=0;i<281;i++){
    const x=rand()*373-185,y=rand()*368-184,r=rand()**3*25+2
    ring(x,y,r,'#3148852b','#bef3ff5c',1.42,r*.81)
   }
   g.restore()
   ring(-55,-42,155,'#18234d')
   stars(130)
   for(let i=0;i<5;i++){
    const a=.44+i*.22
    local(0,0,1,a,()=>{
     path([[100,-23],[194,-51],[147,-16],[210,-15],[101,0]],'#20234b')
     path([[219,-45],[262,-52],[237,-8]],'#78c9ed','#cffaff',2)
    })
   }
   ring(0,0,376,null,'#aeebff9c',2,65)
   ring(0,0,384,null,'#e2bdfdc9',1,72)
   for(let i=0;i<38;i++){
    const a=i*2.4;star(376*cos(a),65*sin(a),i%4?2:6,'#dbfdff')
   }
  })
  for(let i=0;i<45;i++){
   const x=(rand()-.5)*1950,y=283+635*rand(),z=.25+rand()*1.6
   local(x,y,z,rand()*.47-.23,()=>{
    path([[-42,1],[-21,-14],[20,-17],[49,1],[9,42],[-16,31]],'#21224a','#7c8ac6')
    path([[-29,-4],[-29,-72],[0,-104],[29,-72],[29,-4]],'#25204a','#a1addd',2)
    path([[-20,-4],[-20,-67],[0,-89],[20,-67],[20,-4]],'#0b1635','#575386')
    cross(0,-72,19,'#afc5f4')
    for(let j=0;j<3;j++)rect(-8,-32+6*j,16,2,'#6772a3')
    haze(0,-59,26,'#6faaff',.47)
   })
  }
 }
 const art={nave,titan,library,sea,babel,moon}
 function horizon(layer,t){
  if(current==='orrery')return
  const b=LabUI.bounds(),x=(W+b.left)/2,y=H<520?0:Math.min(52,b.top*.32)
  const s=Math.max(.27,Math.min((W-b.left)/884,(H-b.bottom-y)/762))
  const id=[current,W,H,D,s,x,y].join('/')
  if(id!==cache){
   sky.width=Math.round(W*D);sky.height=Math.round(H*D)
   g=sky.getContext('2d')
   g.setTransform(D*s,0,0,D*s,x*D,y*D)
   rand=seeded(1718);g.lineJoin='round'
   art[current]()
   // Screen-space grain is fixed, so fine carving stays still while paused.
   g.setTransform(D,0,0,D,0,0);g.globalAlpha=.078
   for(let i=0;i<29100;i++)rect(rand()*W,rand()*H,rand()*3+1,1.4,i%2?'#ffffca':'#03051b')
   g.globalAlpha=1
   rect(0,0,W,H,grad(0,0,0,H,'#00062049','#090d2311','#0a122456','#071025b3'))
   cache=id
  }
  g=layer;g.save();g.drawImage(sky,0,0,W,H)
  g.translate(x,y);g.scale(s,s)
  motion(t);g.restore()
 }
 function motion(t){
  rand=seeded(218)
  if(current==='nave'){
   haze(0,159,151,'#ffae52',.21+.14*sin(t*1.6))
   for(let i=0;i<16;i++){
    const a=TAU*i/16+t*.16;star(174*cos(a),159+174*sin(a),i%2?2:6,'#ffec9c')
   }
  }else if(current==='sea'){
   for(let i=0;i<359;i++){
    const x=rand()*1440-720,y=rand()*1200
    const v=(y+t*235)%1200-94
    line([[x-v*.2,v],[x-v*.2-6,v+30]],'#ffdfae4f',1.2)
   }
   for(let i=0;i<29;i++)rect(66+sin(i*3+t*.7)*94,357+(i*27+t*6)%263,30+19*cos(t+i),2.3,'#ffca86ab')
  }else if(current==='titan'){
   for(let i=0;i<12;i++){
    const x=(t*31+i*43)%1430-316,y=95+sin(i*349)*56+sin(t*.77+i)*11
    const f=sin(t*5+i)*6
    line([[x-12,y-f],[x-4,y-4,x,y],[x+4,y-4,x+12,y-f]],'#14252e',2.3)
   }
  }else if(current==='library'){
   for(let i=0;i<42;i++){
    const x=rand()*1440-720,y=(i*78+t*(21+rand()*23))%1050-54
    local(x+42*cos(t+i),y,.45+rand()*.79,sin(i+t)*1.1,()=>{
     g.scale(.12+.88*Math.abs(cos(i+t)),1)
     path([[-12,-17],[8,-12],[10,10],[1,18],[-10,13]],'#ffdf9d','#aa6644')
     for(let k=-2;k<3;k++)rect(-7,k*3,12,1,'#ac7245')
    })
   }
  }else if(current==='babel'){
   for(let i=0;i<4;i++){
    const x=650-(t*13+i*396+923)%1510
    local(x,95+49*i+7*cos(i+t),.8+.39*sin(i),.028*sin(t),()=>{
     path([[-39,4],[38,4],[13,23],[-25,17]],'#2e2334','#ebae60',2)
     for(let k=0;k<2;k++){
      const a=-17+30*k
      rect(a,-43,3,53,'#292640')
      path([[a,-41],[a-26,-19,a-19,0],[a,0]],k?'#fff0bf':'#bd463b','#411b29')
     }
    })
   }
  }else{
   for(let i=0;i<6;i++){
    const x=920-((t*.071+i*.31)%1)*1890,y=101+rand()*255-.34*x
    line([[x,y],[x+139,y-47]],grad(x,y,x+139,y-47,'#f2f8ff','#80c7ff00'),1.68)
    star(x,y,4,'#e2fcff')
   }
  }
 }
 return {id:()=>current,theme:()=>palette[current],labels,choose,horizon}
})()
