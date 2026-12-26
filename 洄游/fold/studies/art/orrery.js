'use strict'
// 群青星仪 | Scene pass for Pile, shared by all 31 physics rooms.
// All scenery is projected using the same basis as the unit meshes and touch tests.
const Orrery=(()=>{
 const skin={...skins.minimal,paint:true,orrery:true,shadow:'17233a',ink:'0e1126',seam:'212a46',soft:'334762',
  tones:{...skins.minimal.tones,
   gold:['fffbd8','ffda81','e8a64d','a36534','643844'],
   bronze:['ffdc99','d7995b','a45c39','723951','462341'],
   white:['fff9da','eadab9','bcc2bf','8495a4','536480'],
   dark:['4a6686','324663','263050','151f3e','0c1129'],
   metal:['dfefef','93b9cb','597697','3a4a6d','202a4d'],
   blue:['bafaff','55c9d4','207faf','254883','192558'],
   aqua:['e7fff9','8fffea','2bcecb','197e9c','224079'],
   glass:['edffff','aff6ff','64c5fd','4783ec','3545ab'],
   grape:['996ae4','643eb7','432879','2c215f','181435'],
   lilac:['f9eeff','dabfff','b78cfd','8771cc','5a4c99'],
   violet:['dbb2ff','a976f5','8143df','5737a0','39227d'],
   hair:['ffffea','f6eadb','d7d0de','b3a3c7','7f6995'],
   porcelain:['fff7d9','ffe0c1','efbc9e','c07c77','754656'],
   onyx:['635475','3b3558','292546','171632','0c1028'],
   glow:['fcffff','cdfaff','6efcf7','21dbe8','4c91f2'],
   red:['ffd1a2','ff7860','df4354','a52143','581a3b'],
   lime:['ffcdab','ff806b','df4952','8f2e53','561f44'],
   ember:['fff8ba','ffdf87','ff9f54','ff6039','ea3950'],
   teal:['b4ffde','56d3ad','118e86','145876','113959'],
   tan:['ffdbb1','efac83','cd7757','a05442','74313b'],
   blush:['ffb497','fb9385','e8736b','c17270','963b60'],
   copper:['ffda73','ffad45','de6a2f','ac3927','581e30'],
   pine:['80bfa6','2c806c','20515a','142b3b','091831'],
   icehair:['f5fffe','d5f4ff','9fcafb','7296e1','5770c5'],
   rust:['ff856e','e24c41','b32a46','791c38','390f2b'],
   ash:['694656','402939','302338','211930','140e1d'],
   bone:['fff5d6','ffcf93','e09569','8f4a4e','642342']
  }}
 const PI=Math.PI
 const field=document.createElement('canvas')
 let cacheKey='',g
 const col={deep:'#09102b',navy:'#101e3e',slate:'#2b4261',rim:'#678299',gold:'#d2a459',shine:'#ffe495',bronze:'#865037',ink:'#0c142a',bright:'#fdf4c4'}
 function path(p,close=false){
  g.beginPath()
  for(let i=0;i<p.length;i++){
   const [x,y]=p[i]
   if(!i)g.moveTo(x,y)
   else g.lineTo(x,y)
  }
  if(close)g.closePath()
 }
 function line(p,c,w=.03){path(p);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 function face(p,c,b=null,w=.025){
  path(p,true);g.fillStyle=c;g.fill()
  if(b){g.lineWidth=w;g.strokeStyle=b;g.stroke()}
 }
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function ring(x,y,r,c,w=.03,b=null){
  g.beginPath();g.arc(x,y,r,0,TAU)
  if(b){g.fillStyle=b;g.fill()}
  if(c){g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 }
 function fade(x,y,u,v,...colors){
  const d=g.createLinearGradient(x,y,u,v)
  colors.forEach((c,i)=>d.addColorStop(i/(colors.length-1),c))
  return d
 }
 function glow(x,y,r,c,a=1){
  const d=g.createRadialGradient(x,y,0,x,y,r)
  d.addColorStop(0,c);d.addColorStop(1,c+'00')
  g.save();g.globalAlpha*=a;rect(x-r,y-r,2*r,2*r,d);g.restore()
 }
 function star(x,y,r,c,n=4){
  const pts=[]
  for(let j=0;j<2*n;j++){
   const a=PI*j/n,d=j%2?.27:n===8&&j%4?.61:1
   pts.push([x+cos(a)*r*d,y+sin(a)*r*d])
  }
  face(pts,c)
 }
 function plane(z=0){
  g.setTransform(D*S*A,D*S*C*B,D*S*B,-D*S*C*A,D*cx,D*(cy-z*V*S))
 }
 // Positive ordinate descends below deck in the facade's local coordinates.
 function facade(y,x=0){
  const [u,v]=project(x,y)
  g.setTransform(D*S*A,D*S*C*B,0,D*S*V,D*u,D*v)
 }
 function end(x,y=0){
  const [u,v]=project(x,y)
  g.setTransform(D*S*B,-D*S*C*A,0,D*S*V,D*u,D*v)
 }
 function screen(){g.setTransform(D,0,0,D,0,0)}
 const oct=(x,y,r,w=.42)=>[[x-r,y-r*w],[x-w*r,y-r],[x+w*r,y-r],[x+r,y-r*w],[x+r,y+r*w],[x+w*r,y+r],[x-w*r,y+r],[x-r,y+r*w]]
 // Three pointed spans. Nested archivolts follow the same curve, including the intrados.
 function arcade(x,y,w,palette){
  facade(y,x)
  const a=w/2
  const arch=(inset=0)=>{
   g.beginPath();g.moveTo(-a,-.03);g.lineTo(a,-.03);g.lineTo(a,6.8)
   g.lineTo(a-inset,6.8);g.lineTo(a-inset,4.15)
   g.bezierCurveTo(a-inset,2.44+inset*.22,1.34,1.35+inset,0,.79+inset)
   g.bezierCurveTo(-1.34,1.35+inset,-a+inset,2.44+inset*.22,-a+inset,4.15)
   g.lineTo(-a+inset,6.8);g.lineTo(-a,6.8);g.closePath()
  }
  arch(.15);g.fillStyle=palette[0];g.fill()
  for(const [r,c] of palette.slice(1)){arch(r);g.strokeStyle=c;g.lineWidth=.074;g.stroke()}
  if(y<4){
   const grad=fade(0,.2,0,4,'#48618c','#1a3152','#132442')
   for(const d of [-1,1]){
    g.save();g.scale(d,1)
    face([[.87,.33],[a-.24,.36],[a-.24,2.46],[a-.75,1.56]],grad,'#132849')
    line([[.99,.46],[a-.39,.46],[a-.39,2]],'#7d755f')
    ring(a-.87,.87,.35,'#17203a',.085,'#131d35')
    ring(a-.87,.87,.27,'#668a93')
    star(a-.87,.87,.22,'#648a96')
    for(let j=0;j<5;j++){
     g.save();g.translate(.34+j*.47,.97+j*(.19+.05*j));g.rotate(.39+.19*j)
     line([[0,-.3],[0,-.04]],'#0e1f38',.044)
     g.restore()
    }
    g.restore()
   }
   face([[-.23,.27],[.23,.27],[.17,.8],[0,1.12],[-.17,.8]],'#23395a','#957444')
   line([[0,.34],[0,.94]],'#b19b6b',.044)
  }
 }
 function pier(x,y,rear=false){
  const b=rear?'#102346':'#0e1a34'
  end(x+.67,y)
  rect(0,0,1.18,10,fade(0,0,.96,0,'#111d35','#0a162f'))
  for(let i=1;i<9;i++)rect(0,i,1.17,.045,'#060e276b')
  facade(y,x)
  rect(-.67,0,1.34,12,fade(-.68,0,.67,0,'#354e73','#1c3352','#162441',b))
  rect(-.56,0,1.12,12,b)
  for(const d of [-1,1]){
   g.save();g.scale(d,1)
   rect(.48,.6,.14,8,'#25395a')
   rect(.48,.65,.036,8,'#415376')
   rect(.34,.65,.046,8,'#455478')
   rect(.71,.7,.12,6,'#182d4e')
   face([[.64,1.14],[1.08,1.6],[1.08,3.22],[.69,4.64]],'#162b49','#293b57')
   line([[.9,1.49],[.9,3.27],[.68,4.13]],'#43607a')
   g.restore()
  }
  for(const v of [.2,3.41,5.21,8.56]){
   rect(-.86,v,1.72,.23,'#263e60')
   rect(-.86,v+.21,1.72,.12,'#0c1a32')
   rect(-.81,v+.04,1.62,.045,'#766a55')
  }
  for(let j=-1;j<=1;j++){
   const u=.19*j,h=3.78+.16*Math.abs(j)
   face([[u-.05,h+.19],[u,h],[u+.05,h+.19],[u+.05,4.99],[u-.05,4.99]],rear?'#4c7291':'#da9759')
   for(let n=0;n<3;n++)rect(u-.05,4.34+n*.18,.1,.026,'#151d35')
  }
  if(!rear)glow(0,4.27,.96,'#ffb04e',.23)
 }
 function pennon(x,y,width,id){
  facade(y,x)
  g.save();g.translate(0,.32);g.scale(width,width)
  rect(-.49,0,.98,.16,'#060f21')
  rect(-.52,.025,1.04,.066,'#b49362')
  for(const j of [-1,1])ring(j*.54,.08,.081,'#130e21',.034,'#e9bc6f')
  const red=id===0
  const theme=Realms.theme()
  const silk=theme?[theme[0],theme[3],theme[0],theme[3],theme[0]]:red?['#742842','#b8474c','#6d1d37','#99384a','#521734']:['#142e6d','#1e6287','#174169','#245f7c','#10234c']
  face([[-.39,.09],[.39,.09],[.39,1.88],[.36,1.78],[.33,2.23],[.23,2.36],[.04,2.9],[-.05,2.75],[-.12,2.89],[-.26,2.31],[-.31,2.39],[-.39,2.16]],fade(-.49,0,.49,0,...silk),'#111529',.046)
  line([[-.32,.13],[-.32,2.07],[0,2.64],[.31,2.06],[.31,.13]],'#d1a466',.032)
  line([[-.32,.84],[0,.5],[.31,.84]],'#d1a466')
  line([[0,.28],[0,2.22]],'#efc975',.025)
  ring(0,1.33,.26,'#e6b363')
  star(0,1.33,.34,'#ffd782',8)
  face([[0,2.47],[.08,2.24],[0,2.07],[-.08,2.24]],'#e8bd73')
  g.restore()
 }
 function masonry(f){
  const wide=f===Pile.arena,span=wide?4.8:5.7,front=5-f.half-.06,len=f.lanes[0].length+.78
  const piers=wide?[-8.8,-4,.8,5.6,10.4]:[-8.55,-2.85,2.85,8.55]
  for(const y of [5.9,4.74,front+.44,front]){
   for(let j=1;j<piers.length;j++)arcade(piers[j]-span/2,y,span,y>4?['#0b1833',[.12,'#152845']]:
    [fade(0,.35,0,4,'#1f3554','#182d4b','#1a3859'),[.12,'#455b79'],[-.07,'#0e1a36'],[-.16,'#a48d63'],[-.26,'#132543']])
   if(y!==4.74)for(const x of piers)pier(x,y,y>4)
  }
  for(const y of [5+f.half-.14,front]){
   facade(y)
   rect(-10.3,-.02,len,.49,col.deep)
   rect(-10.3,.05,len,.23,fade(-10,0,9,0,'#263151','#486182','#233a61','#1e2b4b'))
   for(let j=-10;j<len-10;j++){
    rect(j,.068,.033,.195,'#142641')
    rect(j+.16,.14,.6,.046,'#95815d')
   }
   rect(-10.3,.328,len,.045,'#ad8b4c')
  }
  end(len-10.3,front);rect(0,-.02,2*f.half-.08,.51,col.deep)
  for(const x of piers){
   const adjacent=stage.towers.some(q=>Math.abs(q.x-x)<1&&q.y<3)
   if(!adjacent)pennon(x,front-.01,1.12,0)
  }
 }
 // Engraved slabs and directional inlays are quiet enough to read silhouettes against.
 function paving(f){
  plane()
  const half=f.half,len=f.lanes[0].length,n=Math.ceil(len),rows=f===Pile.arena?5:3
  const pitch=(half*2-.255)/rows
  rect(-10.3,4.94-half,len+.78,2*half+.08,'#15243b')
  Footing.reset()
  const rand=seeded(303),width=(len+.36)/n
  for(let i=0;i<n;i++){
   const x=-10.14+i*width
   for(let k=0;k<rows;k++){
    const y=5.09-half+k*pitch,dx=x+.014,w=width-.025,h=pitch-.025
    const cuts=[[.045,0],[w-.044,0],[w,.047],[w,h-.05],[w-.04,h],[.054,h],[0,h-.045],[0,.042]]
    const v=(i*19+k*5)%4
    const tile=['#6f8299','#8291a7','#798ca2','#6e87a1'][v]
    const slab=cuts.map(([a,b])=>[dx+a,y+b])
    Footing.add(dx+w/2,y+h/2,slab)
    face(slab,fade(dx,y,dx+w*.45,y+h,tile,k===(rows-1)/2?'#96a7ba':'#7688a5'))
    line([[dx,y+.05],[dx,y+h-.03],[dx+.05,y+h],[dx+w-.04,y+h]],'#bcd9df90',.026)
    for(let j=0;j<8;j++){
     const a=dx+.09+rand()*.81,b=y+.09+rand()*.71
     line([[a,b],[a+.04*rand(),b+.04*rand()]],j%2?'#f1f0da38':'#192d4938',.02+rand()*.036)
    }
    if((i+k*7)%6===3){
     const u=dx+.48+rand()*.13
     line([[u,y],[u-.14,y+.19],[u-.08,y+.27],[u-.2,y+.4]],'#3c536f89',.018)
    }
   }
   for(const y of [5.165-half,4.755+half]){
    rect(x+.1,y,width-.2,.043,'#293957')
    rect(x+.11,y+.035,width-.22,.032,'#e6c483')
   }
  }
  rect(-10.15,5.06-half,len+.4,half*2-.2,fade(-.3,5.06-half,-.3,4.86+half,'#202c5094','#8185b408','#f6b6650c','#26345e9f'))
  for(const x of [-8.55,-5.7,-2.85,0,2.85,5.7,8.55]){
   ring(x,5,.79,'#26324b79',.038)
   ring(x,5,.69,'#fff2b559',.033)
   g.save();g.translate(x,5);g.rotate(PI/4);g.scale(.93,.93);star(0,0,.83,'#33405b4d',8);g.restore()
   star(x,5,.51,'#dfe2cf6d')
  }
  for(const [y,d] of [[5-half,1],[4.98+half,-1]]){
   rect(-10.3,y-.07,len+.78,.14,fade(-10,0,9,0,'#9c7050','#f5da99','#986848','#f7d589','#9f764f'))
   for(let i=-10;i<len-9;i++){
    rect(i-.044,y-.07,.088,.14,'#172541')
    line([[i+.24,y+d*.13],[i+.24,y+d*.27]],'#e2cc957c',.038)
   }
   for(const x of [-9.86,len-10.22]){
    const q=x<0?'#ff765f':'#68f5ee'
    rect(x-.32,y-.12,.64,.24,col.navy)
    rect(x-.21,y-.054,.42,.11,q)
   }
  }
  for(const x of [-10.15,len-9.82]){
   rect(x-.1,4.93-half,.2,2*half+.08,'#383b50')
   rect(x-.08,4.93-half,.034,2*half+.08,'#d7a56c')
   rect(x+.07,4.93-half,.034,2*half+.08,'#d7a56c')
  }
 }
 // An arc of dressed stone wraps the pair of central emplacements.
 // Subdivide the same cross-sections as the route instead of stretching
 // the straight bridge texture around a corner.
 function gallery(f){
  const [deep,edge,light,stone]=Realms.theme()||['#192744','#d6ab69','#ffe8ac','#617693']
  plane()
  const rails=[0,1].map(i=>f.sections.map(pair=>pair[i]))
  for(const rail of rails){
   for(let i=1;i<rail.length;i++){
    const a=rail[i-1],b=rail[i],lower=([x,y])=>[x-.12,y-.54]
    face([a,b,lower(b),lower(a)],'#17243d','#0a142c',.044)
    line([lower(a),lower(b)],'#a58052',.06)
   }
  }
  face(f.outline,deep)
  const between=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
  for(let i=1;i<f.sections.length;i++){
   const [a,b]=f.sections[i-1],[c,d]=f.sections[i]
   const count=Math.ceil(f.lanes[1].segments[i].size)
   const point=(u,v)=>between(between(a,c,u/count),between(b,d,u/count),v/3)
   for(let j=0;j<count;j++)for(let k=0;k<3;k++){
    const slab=[point(j,k),point(j+1,k),point(j+1,k+1),point(j,k+1)]
    const [x,y]=point(j+.5,k+.5)
    Footing.add(x,y,slab)
    face(slab,fade(x,y-.6,x+.22,y+.65,k===1?'#7e91a6':'#526788',
     (i+j+k)%2?'#9cacbc':'#8fa4b9'),deep,.032)
    line([point(j+.04,k+.04),point(j+.96,k+.04)],'#e1f6f69c',.029)
   }
  }
  if(Realms.theme())face(f.outline,stone+'61')
  for(const rail of rails){
   line(rail,deep,.27);line(rail,edge,.156);line(rail,light,.047)
   for(const [x,y] of rail.slice(1,-1)){
    face(oct(x,y,.157),deep,edge,.043);star(x,y,.123,light)
   }
  }
  // Gilded clock at the apex, echoed by the half dials at the two junctions.
  for(const [x,y,r] of f.dials||[[-4.25,11.95,1.26],[-8.55,6.97,.69],[.32,6.97,.69]]){
   ring(x,y,r,deep,.09,'#283f5c9c');ring(x,y,r,edge,.044)
   ring(x,y,r*.75,light,.025);ring(x,y,r*.57,deep,.03)
   for(let i=0;i<24;i++){
    const a=i*TAU/24,p=m=>[x+cos(a)*r*m,y+sin(a)*r*m]
    line([p(i%3?.84:.69),p(.96)],light,.032)
   }
   star(x,y,r*.68,light,8);star(x,y,r*.49,deep,8)
   ring(x,y,r*.16,edge,.04,'#6fdded')
  }
 }
 function socket(x,y,t){
  const active=t&&!t.silent,back=y>5,d=back?1:-1
  const height=back?.22:t?.65:.34,r=t?1.18:.39
  if(t&&!back){
   facade(y-r,x)
   rect(-.55,0,1.1,.8,'#12233e')
   rect(-.6,.54,1.2,.11,'#956b43')
   pennon(x,y-r,.82,1)
  }
  const pts=oct(x,y,r,.57)
  for(const j of [1,2,0,7]){
   const next=(j+1)%8
   const a=pts[j],b=pts[next]
   const panel=[a,b,[b[0],b[1],-height],[a[0],a[1],-height]]
   screen()
   face(panel.map(p=>project(...p)),j===5?'#1b2e48':j===6?'#0b182e':j===7?'#16203c':'#263b54',col.ink,.6)
   line([a,b].map(p=>project(...p,-height*.71)),'#99744b',Math.max(S*.04,.8))
  }
  plane()
  if(!t){
   rect(x-.16,y-d*1.21,.32,d*.86,col.slate)
   rect(x-.024,y-d*1.21,.048,d*.86,'#ac8957')
   face(pts,col.slate,col.ink,.04)
   ring(x,y,.29,'#607b8d',.045,col.navy)
   star(x,y,.23,'#90795a')
   return
  }
  face(pts,fade(x-r,y,x+r,y,'#796143','#f5d694','#986744','#f2c379'),col.ink,.04)
  face(oct(x,y,1.08,.57),active?'#314364':'#263552',col.navy,.065)
  ring(x,y,.94,active?'#e3ba6b':'#7d938d',.032,'#111e34')
  ring(x,y,.83,'#596989',.026)
  for(let j=0;j<8;j++){
   const u=x+cos(j*PI/4)*1.02,v=y+sin(j*PI/4)*1.02
   star(u,v,.095,active?'#fff9c0':'#a4855b')
  }
  if(!active) {
   // Four open points still read as an empty mount at phone scale.
   glow(x,y,.75,'#4e7bbf',.43)
   ring(x,y,.51,'#9e8b6266',.025)
   star(x,y,.543,'#9bb7dd85',8)
   star(x,y,.462,'#becddd')
   star(x,y,.277,'#465682')
   ring(x,y,.075,null,0,'#ffdc87')
  }else glow(x,y,1,'#24f8fd',.44)
 }
 function alcoves(s){
  for(const {x,y} of s.sites||s.field.pads){
   const t=s.towers.find(o=>!o.wall&&o.x===x&&o.y===y)
   socket(x,y,t||(s.sites?{silent:true}:null))
  }
 }
 const lamps=[[-9.86,6.56,1.45],[-9.86,3.3,.55],[9.05,6.57,1.83],[9.07,3.3,.68]]
 const galleryLamps=[[-9.98,7.4,1.4],[-9.86,2.62,.55],[-9.16,11.98,.86],
  [.64,12.02,1.18],[11.49,7.33,1.83],[11.5,2.62,.68]]
 const lights=s=>s.field.lamps||(s.field===Pile.arena?galleryLamps:lamps)
 function lantern([x,y,z]){
  const fire=x<0?'#ff7c40':'#80ffff'
  facade(y,x)
  const brass=fade(-.29,-z,.26,-z,'#5e4546','#e7c681','#7d5940','#392e3c')
  rect(-.15,-z,.3,z,brass)
  rect(-.09,-z,.18,z,col.navy)
  rect(-.23,-.19,.46,.19,brass)
  rect(-.25,-z+.29,.5,.1,col.deep)
  rect(-.32,-z+.24,.64,.076,brass)
  face([[0,-z-.94],[.14,-z-.55],[.35,-z-.32],[-.35,-z-.32],[-.14,-z-.55]],col.slate,col.deep,.05)
  line([[0,-z-.89],[0,-z-.36]],col.gold,.027)
  star(0,-z-.93,.09,col.shine)
  rect(-.23,-z-.35,.46,.59,col.deep)
  for(const d of [-1,1]){
   rect(d*.09-.06,-z-.27,.12,.46,fire)
   rect(d*.09-.034,-z-.17,.068,.29,'#fffacd')
  }
  rect(-.3,-z-.36,.6,.09,brass)
  glow(0,-z,.93,fire,.37)
 }
 function trim(f){
  const [deep,edge,light,stone]=Realms.theme(),len=f.lanes[0].length,half=f.half
  g.save();plane()
  rect(-10.3,4.94-half,len+.78,2*half+.08,fade(0,5-half,0,5+half,deep+'83',stone+'78',deep+'81'))
  for(const y of [4.98-half,4.96+half]){
   rect(-9.5,y,len-.95,.044,light)
   for(let x=-8;x<len-10;x++)star(x,y,.103,edge)
  }
  g.restore()
 }
 function undercroft(f){
  const id=Realms.id(),[deep,edge,light,stone]=Realms.theme()
  // The new horizons have their own undersides, with clear space for front sockets.
  facade(4.94-f.half)
  for(const x of f===Pile.arena?[-8.8,-4,.8,5.6,10.4]:[-8.55,-2.85,2.85,8.55]){
   g.save();g.translate(x,.36)
   if(id==='nave'||id==='moon'){
    const n=id==='moon'?1:5
    for(let i=0;i<n;i++){
     const d=i-(n-1)*.5,w=n===1?.66:.244,h=n===1?4.4:5.66-Math.abs(d)*1.15
     const a=d*.51
     face([[a-w,0],[a+w,0],[a+w,h*.62],[a,h],[a-w,h*.62]],fade(a-w,0,a+w,0,deep,stone,deep),edge,.036)
     line([[a,.12],[a,h-.17]],light,.03);star(a,h*.68,.131,light)
    }
   }else if(id==='library'){
    rect(-1.03,.23,2.06,4.94,deep)
    for(let row=0;row<6;row++){
     const y=.84+row*.69
     for(let k=0;k<11;k++){
      const h=.32+.18*cos(row+13*k)
      rect(-.94+k*.174,y-h,.15,h,[stone,'#136861','#731e32'][k%3])
      rect(-.94+k*.174,y-.08,.14,.025,light)
     }
     rect(-1.06,y,2.12,.046,edge)
    }
   }else if(id==='sea'){
    for(let k=0;k<12;k++){
     const a=k*.29
     ring(-1.13,a,.184,deep,.068);ring(-1.13,a,.154,edge,.022)
    }
    rect(-1.21,3.49,.16,1.4,deep);rect(-1.65,3.86,1.04,.13,edge)
    line([[-1.71,4.46],[-1.13,4.99],[-.55,4.46]],edge,.13)
   }else if(id==='titan'){
    for(const j of [-1,1]){
     g.save();g.scale(j,1)
     face([[.51,.1],[1.52,.1],[1.72,1.98],[1.33,3.24],[.43,4.86],[.94,3.19],[1.05,2.01]],fade(.4,0,1.72,0,deep,stone,edge),light,.026)
     g.restore()
    }
   }else{
    for(let k=0;k<4;k++){
     rect(-1,k*1.29+.56,2,.19,edge)
     for(let i=-2;i<=2;i++)rect(i*.39,k*1.29+.71,.14,.95,stone)
    }
   }
   g.restore()
  }
  rect(-10.3,.22,f.lanes[0].length+.78,.11,edge)
 }
 function structure(s){
  if(field.width!==Math.round(W*D)||field.height!==Math.round(H*D)){
   field.width=Math.round(W*D);field.height=Math.round(H*D)
  }
  g=field.getContext('2d');screen();g.clearRect(0,0,W,H)
  g.lineCap='round';g.lineJoin='round'
  const f=s.field
  masonry(f)
  if(Realms.theme())undercroft(f)
  // Distance haze is clipped to the stonework only.
  facade(4.94-f.half)
  g.save()
  g.globalCompositeOperation='source-atop'
  const theme=Realms.theme()
  rect(-20,-2,44,19,theme?fade(0,0,0,6,theme[0]+'55',theme[0]+'cc'):fade(0,.7,0,6,'#2566ae00','#285e9748','#083971ba'))
  g.globalCompositeOperation='destination-in'
  rect(-20,-2,44,20,fade(0,2.45,0,8.7,'#ffffff','#ffffffcc','#ffffff00'))
  g.restore()
  f.architecture?.bridge(s,g)
  paving(f)
  if(theme)trim(f)
  if(f===Pile.arena)gallery(f)
  alcoves(s)
  if(f.architecture)f.architecture.lamps(s,g)
  else for(const p of lights(s))lantern(p)
 }
 function clipDeck(c,f,x=0,y=0){
  c.beginPath()
  c.rect(-10.15-x,5-f.half-y,f.lanes[0].length+.33,2*f.half)
  if(f.outline){
   const [a,...rest]=f.outline
   c.moveTo(a[0]-x,a[1]-y)
   for(const [u,v] of rest)c.lineTo(u-x,v-y)
   c.closePath()
  }
  c.clip()
 }
 function shadow(p,rx,ry,z,opacity=.72){
  g.save();g.translate(p.x+.12,p.y+.06);g.scale(rx*(.95+.1*z),ry)
  glow(0,0,1.45,'#080c23',opacity/(1+.42*z))
  if(z<.05)glow(-.13,0,.85,'#08081e',.75)
  g.restore()
 }
 function washes(s,t){
  const actors=s.phase==='plan'?fieldSamples(s):s.enemies
  const plan=s.phase==='plan'
  if(plan){
   const wave=(t*.42)%1
   for(const lane of s.field.lanes)if(!s.approach||s.approach.includes(lane.id))for(let d=2.75;d<lane.length-1;d+=2){
    if(lane.id&&Math.abs(d-lane.length/2)<1.3)continue
    const p=Terrains.point(lane,d)
    g.save();g.translate(p.x,p.y);g.rotate(-p.heading-PI/2)
    g.globalAlpha=.62+.37*sin(TAU*(wave-d/17))
    const arrow=[[-.09,-.22],[.1,0],[-.09,.22]]
    line(arrow,'#324062',.11);line(arrow,'#fee9a5',.054)
    g.restore()
   }
  }
  if(hold?.moved&&hold.item?.kind==='tower'&&!hold.item.unit.wall){
   for(const [i,p] of s.field.pads.entries()){
    const hot=i===hold.tile
    ring(p.x,p.y,1.07,hot?'#fff3a5':'#72e5f8',hot?.1:.065,hot?'#f5ca5057':'#48cae12b')
   }
  }
  // Just one contact shadow for each ground position, including the queue
  // at the mouth of the bridge. Clip to the actual width of the deck.
  const contacts=new Set()
  g.save()
  clipDeck(g,s.field)
  for(const a of actors){
   const projected=Impacts.shadow(s,a)
   const cell=Math.round(5*projected.x)*128+Math.round(5*projected.y)
   if(contacts.has(cell))continue
   contacts.add(cell)
   const r=a.r||foe[a.k]?.r||.4
   shadow(projected,r*1.6,r*1.4,projected.z)
  }
  g.restore()
  for(const a of s.towers)if(!a.silent){
   if(a.wall){
    if(!a.hp)continue
    rect(a.x-.32,5-s.field.half,1,2*s.field.half,fade(a.x-.3,5,a.x+.7,5,'#09142cdf','#151d377a','#17284300'))
   }else shadow(a,1.14,1.06,0)
  }
  if(s.hero.role)shadow(s.hero,.86,.64,0,.85)
 }
 const rand=seeded(587)
 const dust=Array.from({length:142},()=>[rand(),rand(),rand(),rand()*TAU])
 function plinth(s,t){
  const [x,y]=screenPt(s.hero),r=S*1.82
  rect(0,0,W,H,'#05091c77')
  glow(x,y-r*.77,r*1.9,Orrery.style(s.hero.role).color,.32)
  g.save();g.translate(x,y-r*.77)
  for(const m of [1.13,1.17,1.41])ring(0,0,m*r,'#fad38368',1)
  for(let i=0;i<80;i++){
   const a=TAU*i/80+t*.051,c=cos(a)*r,d=sin(a)*r
   if(i%10===0)star(c*1.17,d*1.17,r*.072,'#ffe5a2')
   else line([[c*1.13,d*1.13],[c*1.17,d*1.17]],'#ffda8c85',1.4)
  }
  g.restore()
  g.save();g.translate(x,y);g.scale(1,.38)
  ring(0,.2*r,r,'#eec77e',2,'#09122e')
  ring(0,.14*r,r,'#ffc568',1.3,'#29334c')
  ring(0,0,r,'#eec77e',2,fade(-r,0,r,0,'#344364','#0d1a31','#45577d'))
  for(let i=0;i<12;i++){
   const a=i*PI/6
   star(.864*r*cos(a),.864*r*sin(a),r*.068,'#ffd894')
  }
  for(const m of [.94,.784,.74])ring(0,0,r*m,'#efc67f99',2.3)
  ring(0,0,.42*r,'#bce9ff8c',2,'#08152b')
  g.restore()
 }
 function paint(s,t,layer){
  const key=[Realms.id(),W,H,D,cx,cy,A,C,S,...s.towers.flatMap(a=>[a.x,a.y,a.silent])].join('/')
  if(!Studio.showing(s)&&key!==cacheKey){structure(s);cacheKey=key}
  g=layer
  g.save();screen();g.clearRect(0,0,W,H)
  Realms.horizon(g,t)
  for(const [u,v,z,a] of dust){
   const x=W*u+sin(t*.26+a)*17,y=H*((1+v-t*(.011+z*.012)%1)%1)
   const r=.6+z*.92
   g.globalAlpha=.45+.37*cos(1.7*t+a)
   if(z>.91){
    star(x,y,r*2.35,'#ffde88')
    glow(x,y,r*4,'#ffc676',.35)
   }else rect(x,y,r,r,z>.6?'#ffdd93':'#94e5fc')
  }
  g.globalAlpha=1
  if(Studio.showing(s)){plinth(s,Studio.clock(s,t));g.restore();return}
  Pageant.draw(s,g,field)
  g.drawImage(field,0,0,W,H)
  Footing.draw(s,g,field)
  plane()
  washes(s,t)
  BranchArt.floor(s,g);MagicArt.floor(s,g)
  if(s.hero.role)HeroArt.floor(s,g)
  g.restore()
 }
 function light(s,t){
  g=ctx;g.save()
  g.globalCompositeOperation='lighter'
  for(const [x,y,z] of lights(s)){
   const [u,v]=project(x,y,z)
   glow(u,v,S*(.41+sin(t*6+x)*.04),x<0?'#ff7a33':'#67e4e5',.47)
  }
  g.restore()
 }
 // Keep the reach test in fieldReach(). This pass only styles each connected
 // run and puts an endpoint marker at either end of a blind zone.
 function reach(chain){
  const w=clamp(.112*S,2.7,5)
  ctx.save()
  ctx.lineCap='round'
  stroke2d(chain,'#192c49ac',w+1.37)
  stroke2d(chain,'#6af2eacf',w*.67)
  for(const p of [chain[0],chain.at(-1)]){
   Firmament.compass(p,w*1.66,'#ffd580',4,0,'#142440')
  }
  ctx.restore()
 }
 const pigment={mage:'#cdacff',guard:'#ffb661',ranger:'#6affe1',frost:'#8befff',smith:'#ffcd64',shade:'#ff7695',oath:'#ffe593'}
 function style(id){return {...Heroes.book[id],color:pigment[id]}}
 function rank(t){
  const p=screenPt(t,t.wall?t.spec.height+.06:.058)
  const x=p[0]+(t.wall?S*.42:0),y=p[1]+(t.wall?0:S*.61)
  g=ctx;g.save()
  const w=clamp(S*.147,3,6)*t.l
  face([[x-w*.64,y-4],[x+w*.64,y-4],[x+w*.64,y+3],[x,y+6],[x-w*.64,y+3]],'#17273d','#f3c681',.78)
  for(let k=0;k<t.l;k++)rect(x+(k-(t.l-1)*.5)*w/t.l-.86,y-2.5,1.72,5,col.shine)
  g.restore()
 }
 return {skin,paint,light,style,rank,reach,clipDeck}
})()
