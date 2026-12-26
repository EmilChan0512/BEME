'use strict'
// A transparent depth-tested model pass over a camera-aligned seabed or sky.
// The painted dial, preview arrows and gates all use the combat paths.
const Oddities=(()=>{
 const layer=$('depths'),g=layer.getContext('2d')
 const help={
  vault:'天桥从两条地面路线正上方穿过。每次坠落多得 1 个零件，最多 4 个。末波须同时拦住两名铁冕。',
  tide:'每波可倒潮一次，钟盘内的敌人原地掉头，后来者也按新方向行进。每让 3 个已过半圈的敌人折返，多得 1 个零件，最多 4 个。还没过半的敌人会更快抵达！',
  rift:'入口在最上层。过门瞬间按当前出口传送，浮翼也会穿门。让一个重甲走金门就多得 1 个零件，每波最多 4 个。收起 ① 可让重甲提前坠落，绕开星门。'
 }
 const positions=s=>[Bridge.point(s.field.lanes[0],s.field.lanes[0].length-1),Bridge.point(s.field.lanes[1],0),Bridge.point(s.field.lanes[4],0)]
 const active=(s,i)=>!i||i===(s.shifted?2:1)
 function meter(s,fight){
  if(!fight)return
  const b=$('shiftAction'),dial=s.map==='tide'
  b.hidden=false;b.disabled=dial?s.shifted:s.cooldown>0
  const n=dial?Bridge.tideCount(s):0
  b.textContent=dial?s.shifted?'已倒潮':'倒潮 · +'+Math.min(4,Math.floor(n/3)):s.cooldown>0?'冷却 '+Math.ceil(s.cooldown)+' 秒':s.shifted?'转长桥':'转近门'
  if(W>710&&!b.disabled)b.textContent+='　T'
 }
 const rand=seeded(107)
 const motes=Array.from({length:380},()=>[rand(),rand(),rand(),rand()*TAU])
 let scene=''
 function paint(s,t){
  const id=s.pile?'bench':help[s.map]||s.map==='spire'||s.map==='bench'?s.map:''
  if(scene!==id){
   scene=id;layer.hidden=!id
   document.body.dataset.realm=id
   const base=skins.minimal
   useMaterials(id?{...base,paint:true,shadow:id==='spire'?'172445':id==='bench'?'8ea8c3':id==='rift'?'2b164f':'1b747c',
    tones:{...base.tones,gold:['fff4cb','ffdc89','ffc448','c07923','875125'],aqua:['eeffff','95f7ec','4ccece','0c868a','105762']}}:base)
  }
  if(!id)return
  if(layer.width!==overlay.width||layer.height!==overlay.height){
   layer.width=overlay.width;layer.height=overlay.height
  }
  g.setTransform(D,0,0,D,0,0)
  if(id==='spire'){shaft(s,t);return}
  if(id==='bench'){bench(s);return}
  const sea=id==='tide',eclipse=id==='vault'
  const fill=g.createLinearGradient(0,0,W*.3,H)
  fill.addColorStop(0,eclipse?'#1a0f2a':sea?'#c3ebe2':'#0d1537')
  fill.addColorStop(.47,eclipse?'#732d37':sea?'#7fc7c6':'#352065')
  fill.addColorStop(1,eclipse?'#180d24':sea?'#438f9f':'#151635')
  g.fillStyle=fill;g.fillRect(0,0,W,H)
  if(!sea&&!eclipse){
   const x=W*(H>W?.76:.8),y=H*(H>W?.216:.26),r=Math.min(W,H)*.13
   const glow=g.createRadialGradient(x,y,0,x,y,r*4)
   glow.addColorStop(0,'#fe96e5a1');glow.addColorStop(1,'#9557ea00')
   g.fillStyle=glow;g.fillRect(0,0,W,H)
   const orb=g.createLinearGradient(x,y-r,x,y+r)
   orb.addColorStop(0,'#ffdebb');orb.addColorStop(.16,'#ff96cf');orb.addColorStop(.76,'#8551bf');orb.addColorStop(1,'#55328e')
   g.fillStyle=orb;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
   for(const k of [1.54,1.62,1.78]){
    g.beginPath();g.ellipse(x,y,r*k,r*.26,-.39,-.38,Math.PI+.39)
    g.strokeStyle=k===1.62?'#ffcec677':'#ffe3d2b0';g.lineWidth=k===1.62?.07*r:1;g.stroke()
   }
  }
  for(const [u,v,z,a] of motes){
   const x=u*W+sin(t*.27+a)*6,y=v*H+cos(t*.33+a)*3
   if(!sea&&Math.hypot(x-W*(H>W?.76:.8),y-H*(H>W?.216:.26))<Math.min(W,H)*.13)continue
   g.globalAlpha=.27+.2*sin(a+t*1.2)+z*.26
   g.fillStyle=sea?'#e8fff9':'#fff9ff'
   g.fillRect(x,y,sea?z*11+1:z*2+.42,z*1.45+.35)
   if(z>.955&&!sea){g.fillRect(x-2,y,6,1);g.fillRect(x+.5,y-3,1,7)}
  }
  g.globalAlpha=1
  g.save()
  g.setTransform(D*S*A,D*S*C*B,D*S*B,-D*S*C*A,D*cx,D*cy)
  if(sea)dial(s,t)
  else if(eclipse)corona(s,t)
  else nebula(s)
  g.restore()
 }
 function ring(x,y,r,width,color,a=0,b=TAU){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(x,y,r,a,b);g.stroke()
 }
 function line(nodes,width,color){
  g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round'
  g.beginPath();for(const [x,y] of nodes)g.lineTo(x,y)
  g.stroke()
 }
 // Each slab recoils locally. Camera, actors and screen-space controls stay stable.
 function testLane(s){
  const jolts=s.fx.filter(q=>q.kind==='quake'||q.kind==='breach'||q.kind==='smash')
  const strip=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  const f=s.field,wide=f===Pile.arena,width=f.half*2,len=f.lanes[0].length
  if(wide){
   g.beginPath()
   for(const [x,y] of f.outline)g.lineTo(x,y)
   g.closePath();g.fillStyle='#f3f8fe';g.fill()
   g.strokeStyle='#4c6285';g.lineWidth=.14;g.stroke()
   for(const section of f.sections)line(section,.06,'#afc4dd')
  }
  strip(-10.08,5-f.half,len+.16,width-.12,'#4c6285')
  for(let i=0;i<len;i++){
   const x=i-10
   let z=0
   for(const q of jolts){
    const d=Math.abs(q.x-x-.5),f=q.age/q.life-.42*d/q.r
    if(d<q.r&&f>0)z+=.23*(1-d/q.r)*sin(f*TAU*1.8)*(1-f)
   }
   const y=5-f.half+.14+clamp(z,-.17,.22),w=Math.min(.98,len-i)
   strip(x,y,w,width-.28,'#afc4dd')
   strip(x,y+.13,w,width-.48,i%2?'#f3f8fe':'#f9fcff')
   strip(x+.43,y+.16,.06,i%5===0?.31:.14,'#60769b')
   for(const b of [0,width-.4])strip(x+.17,y+b,.64,.095,i===0?'#128d86':i>=len-2?'#d77827':'#718dae')
  }
  for(const y of wide?[1.55]:[2.35,7.65]){
   strip(-9.85,y-.08,19.7,.16,'#99afc7')
   strip(-9.85,y+.09,19.7,.04,'#fff')
  }
  for(const {x,y} of f.pads){
   const t=s.towers.find(q=>q.x===x&&q.y===y)
   if(!t){ring(x,y,.21,.07,'#839bb9');continue}
   const col=t.silent?'#99afc7':'#2249b0'
   strip(x-1.23,y-1.31,2.46,2.5,t.silent?'#9eb5cd':'#45587b')
   strip(x-1.18,y-1.13,2.36,2.36,t.silent?'#eaf2fc':'#f7faff')
   ring(x,y,1.03,.045,col)
   for(const dx of [-1,1])for(const dy of [-1,1])strip(x+dx-.07,y+dy-.07,.14,.14,col)
   if(!t.silent)strip(x-.67,y-1.12,1.34,.11,'#3555c9')
   else{strip(x-.39,y-.05,.78,.1,'#476488');strip(x-.05,y-.42,.1,.84,'#476488')}
  }
 }
 function bench(s){
  const wash=g.createLinearGradient(0,0,0,H)
  wash.addColorStop(0,'#eef3fd');wash.addColorStop(1,'#c9dbec')
  g.fillStyle=wash;g.fillRect(0,0,W,H)
  g.save()
  g.setTransform(D*S*A,D*S*C*B,D*S*B,-D*S*C*A,D*cx,D*cy)
  for(let i=-64;i<=64;i++){
   const ink=i%5?'#6584a51a':'#5782a333'
   line([[i,-50],[i,80]],.025,ink);line([[-68,i],[68,i]],.025,ink)
  }
  if(s.pile){testLane(s);BranchArt.floor(s,g);MagicArt.floor(s,g);if(s.hero.role)HeroArt.floor(s,g);g.restore();return}
  line(s.field.tracks[0],2.59,'#627398');line(s.field.tracks[0],2.45,'#f6f9ff')
  for(const p of s.slots)if(!p.wall&&!p.z){
   g.fillStyle='#eaf2fc';g.fillRect(p.x-1.2,p.y-1.2,2.4,2.4)
   g.strokeStyle='#7889ad';g.lineWidth=.06;g.strokeRect(p.x-1.2,p.y-1.2,2.4,2.4)
  }
  g.restore()
 }
 // The lift cage recedes below the playable floor. Rings follow camera zoom and pan.
 function shaft(s,t){
  const [u,v]=project(0,14),r=30*S
  const sky=g.createLinearGradient(0,0,0,H)
  sky.addColorStop(0,'#19233e');sky.addColorStop(.28,'#427599')
  sky.addColorStop(.66,'#1c3759');sky.addColorStop(1,'#080f24')
  g.fillStyle=sky;g.fillRect(0,0,W,H)
  g.save();g.translate(u,v);g.scale(S,S)
  const halo=g.createRadialGradient(-4,-33,1,-4,-33,34)
  halo.addColorStop(0,'#fff3c5');halo.addColorStop(.18,'#9de4ffbc');halo.addColorStop(.64,'#72d6ff38');halo.addColorStop(1,'#297de300')
  g.fillStyle=halo;g.fillRect(-40,-68,72,72)
  for(let i=0;i<22;i++){
   const x=32*cos(i*TAU/22),y=11*sin(i*TAU/22)
   if(y>0)continue
   const a=(i%3)*.48
   line([[x,-78],[x,y+20]],1.6+a,'#0d23434d')
   line([[x+.74+a/2,-78],[x+.74+a/2,y+20]],.07,'#a4e6f373')
   for(let k=-7;k<2;k++){
    const dy=6*k+y
    line([[x-.48,dy],[x+.48,dy]],.16,'#9cc7dc6b')
   }
  }
  // Lanterns travelling along the two outer rails.
  for(const sign of [-1,1])for(let j=0;j<4;j++){
   const x=sign*(26+j*4),y=((t*(1+j*.12)+j*17+sign*9+80)%58)-39
   line([[x,-68],[x,33]],.09,'#b3e4f05a')
   line([[x,y+1.2],[x,y-4]],.17,'#ffdda746')
   line([[x,y-1.25],[x+.45,y],[x,y+1.25],[x-.45,y],[x,y-1.25]],.11,'#ffdda7')
   line([[x,y-.58],[x,y+.58]],.24,'#fff8cf')
  }
  for(const h of [-30,-18,-6]){
   g.save();g.translate(0,h);g.scale(1,.35)
   ring(0,0,31,1.3,'#173a599e',Math.PI,TAU)
   ring(0,0,30.2,.17,'#abdeff7d',Math.PI,TAU)
   ring(0,0,32.4,.09,'#b9ecffc2',Math.PI,TAU)
   for(let i=0;i<30;i++){
    const a=Math.PI+i*Math.PI/30
    ring(0,0,31,.35,i%3?'#6cb7cc':'#ffd89d',a,a+.052)
   }
   g.restore()
  }
  for(const [x,w] of [[-12,5],[2,1.6],[7,2.6],[13,.9]]){
   g.fillStyle='#f4f9ff0c';g.beginPath();g.moveTo(x,-39);g.lineTo(x+w,-39);g.lineTo(x-7+w,4);g.lineTo(x-7,4);g.fill()
  }
  g.save();g.scale(1,C)
  g.fillStyle='#0b1931';g.beginPath();g.arc(0,0,30,0,TAU);g.fill()
  for(let i=6;i>=0;i--){
   const y=2.3*i,rad=29-i*3
   ring(0,y,rad,.82,i?'#1a3857':'#638ba5')
   ring(0,y,rad+.53,.11,i?'#427595':'#ffe5ac')
   for(let j=0;j<24;j++){
    const a=j*TAU/24
    ring(0,y,rad,.24,j%3?'#51789b':'#c3ebff',a,a+.10)
   }
  }
  g.restore();g.restore()
  g.save()
  g.setTransform(D*S*A,D*S*C*B,D*S*B,-D*S*C*A,D*cx,D*cy)
  for(const l of s.field.lanes){
   const route=l.nodes.filter(p=>!p[2])
   line(route,3.02,'#091f3e');line(route,2.7,'#92bbce');line(route,2.45,'#aec8d9')
   line(route,2.13,'#dae6eb')
  }
  for(const p of s.slots)if(!p.wall&&!p.z){
   g.fillStyle='#355773';g.beginPath();g.arc(p.x,p.y,1.13,0,TAU);g.fill()
   ring(p.x,p.y,1.13,.1,'#96dbed');ring(p.x,p.y,.96,.1,'#183455')
  }
  ring(0,0,2.31,.33,'#61c8dc');ring(0,0,2.7,.09,'#fff2bb')
  g.restore()
  for(const [x,y,k,a] of motes){
   if(Math.abs(x*W-u)>r*1.5)continue
   g.fillStyle=k>.8?'#fff3be94':'#daffff56'
   g.fillRect(x*W+sin(t*.35+a)*7,H*((1+y-t*.014*k%1)%1),1.6*k+.4,3*k+.4)
  }
 }
 function corona(s,t){
  const x=0,y=13
  const halo=g.createRadialGradient(x,y,5,x,y,21)
  halo.addColorStop(0,'#ffebb3');halo.addColorStop(.08,'#ff8227');halo.addColorStop(.31,'#fa631d69');halo.addColorStop(1,'#ff942300')
  g.fillStyle=halo;g.fillRect(-24,-11,48,48)
  for(let i=0;i<64;i++){
   const a=i*TAU/64+t*.07,r=6.2+1.7*Math.abs(sin(t*1.6+i*17))
   line([[x+5.6*cos(a),y+5.6*sin(a)],[x+r*cos(a),y+r*sin(a)]],.12,'#ffdc8573')
  }
  for(const l of s.field.lanes.filter(q=>!q.high)){
   line(l.nodes,2.62,'#d08854');line(l.nodes,2.43,'#492539')
  }
  g.fillStyle='#1b102a';g.beginPath();g.arc(x,y,5.22,0,TAU);g.fill()
  ring(x,y,5.33,.21,'#fff3b0')
  for(let i=0;i<8;i++)ring(x,y,5.95+.25*sin(i+t),.11,'#ffe990',i*.785+t*.28,i*.785+.45+t*.28)
  ring(0,0,2.2,.15,'#ffc278')
 }
 function dial(s,t){
  const sign=s.flow===1?-1:1
  for(let j=0;j<3;j++){
   const drift=(t*.25+j*.33)%1
   ring(0,0,14.6+3.6*drift,.08,'rgba(225,255,255,'+(.56*(1-drift))+')')
  }
  g.fillStyle='#c7f0e7';g.beginPath();g.arc(0,0,14.35,0,TAU);g.fill()
  for(const [r,w,color] of [[14.35,.38,'#225664'],[14.26,.12,'#fff6c5'],[13.62,.93,'#31747c'],[10.4,.16,'#519ca0'],[9.95,.085,'#71acae'],[7.3,.1,'#86b7b4'],[4.3,.28,'#f9ffed'],[3.89,.12,'#749fa0']])ring(0,0,r,w,color)
  for(let i=0;i<60;i++){
   const a=TAU*i/60,big=i%5===0
   line([[cos(a)*14,sin(a)*14],[cos(a)*(big?13.19:13.65),sin(a)*(big?13.19:13.65)]],big?.18:.08,big?'#ffe5a6':'#d6f9ee')
   if(big){
    const r=i%15===0?7.3:5.75,b=a+.09
    line([[0,0],[r*cos(a),r*sin(a)],[2*cos(b),2*sin(b)]],.09,'#94c6c4')
   }
  }
  const lane=s.field.tracks[s.flow]
  line(lane,1.9,'#6fb5b7');line(lane,1.68,'#f5fff3')
  const phase=sign*t*.28
  for(let i=0;i<12;i++){
   const a=phase+i*TAU/12
   ring(0,0,10.82,.2,'#259b99',a,a+.23)
   const b=sign>0?a+.23:a
   line([[10.56*cos(b-sign*.03),10.56*sin(b-sign*.03)],[10.82*cos(b),10.82*sin(b)],[11.08*cos(b-sign*.03),11.08*sin(b-sign*.03)]],.16,'#166c77')
  }
  line([[0,0],[8*cos(phase),8*sin(phase)]],.38,'#956323')
  line([[0,0],[8*cos(phase),8*sin(phase)]],.21,'#ffe296')
  ring(0,0,1.8,.43,'#217978')
 }
 function nebula(s){
  line([[-16,0],[0,0]],2.45,'#ad9ad6')
  for(const i of [2,3,4]){
   const road=s.field.tracks[i]
   line(road,2.62,'#190f3c88');line(road,2.48,i===4?'#ffcf7b':'#b294df')
   line(road,2.32,i===4?'#f8dbb599':'#afa4df')
  }
  for(const q of s.slots)if(!q.z&&!q.wall){
   g.fillStyle='#7a74ba';g.beginPath();g.arc(q.x,q.y,1.22,0,TAU);g.fill()
   ring(q.x,q.y,1.24,.09,'#c5dfffca')
   ring(q.x,q.y,1.05,.18,'#45357696')
  }
  ring(0,0,2.2,.16,'#cfecff');ring(0,0,2.55,.07,'#ceb2ff')
 }
 function model(s,time){
  if(s.map==='tide'){
   for(let i=0;i<12;i++){
    const a=i*TAU/12
    if(i===3)continue
    const m=at(14.4*cos(a),14.4*sin(a),.15,-a)
    roadPiece(m,1.36,.99,.44,'dark')
    roadPiece(joint(m,0,0,.33),1.18,.84,.32,'gold')
    roadPiece(joint(m,0,0,.63),.8,.55,.39,'white')
    if(i%3===0)diamond(joint(m,0,0,1.46,time*.73),.74,1.39,'aqua')
   }
   return
  }
  if(s.map!=='rift')return
  for(const [i,p] of positions(s).entries()){
   const color=i===2?'gold':i?'violet':'glass',bright=active(s,i)
   const m=at(p.x,p.y,p.z+1.64,-Math.atan2(B,A),-.34)
   for(let j=0;j<20;j++){
    const a=j*TAU/20
    const q=joint(m,1.9*sin(a),0,1.9*cos(a),0,0,a)
    roadPiece(q,.62,.38,.32,j%5?'dark':'white',.6)
    roadPiece(joint(q,0,-.21,0),.55,.12,.19,color,0)
    const b=a+time*(i===2?-.8:.8)
    if(bright&&j%5===0)diamond(joint(m,2.38*sin(b),0,2.38*cos(b),time,0,b),.43,.83,color)
   }
  }
  for(const [x,y,z,len] of [[-21,14,1,3],[-17,9,4,1.7],[-2,24,4,3.4],[16,26,1,2.5],[21,16,2,2],[-9,-4,.8,2]]){
   const m=at(x,y,z+.3*sin(time+x),.4,.28)
   diamond(m,len*.62,len,'lilac')
   diamond(joint(m,.65*len,.21,-.58),len*.32,len*.57,'grape')
  }
 }
 function marks(s,plan){
  if(s.map==='tide'){
   const p=project(0,-14.5)
   if(plan&&view.zoom<1.2)label2d([clamp(p[0],35,W-35),p[1]+15],s.flow===1?'顺潮 ↻':'逆潮 ↺',milk,'center',13,'#175260')
   return
  }
  if(s.map!=='rift')return
  const pos=positions(s).map(p=>screenPt(p,1.64))
  const [x,y]=pos[0],[u,v]=pos[s.shifted?2:1]
  const color=s.shifted?'#ffe69d':'#efb8ff'
  for(const [i,[px,py]] of pos.entries()){
   const radius=S*1.72,h=radius*(V*cos(.34)+C*sin(.34))
   const tint=['#91eaff','#f6b4ff','#ffd269'][i]
   ctx.save();ctx.translate(px,py);ctx.scale(radius,h)
   const glow=ctx.createRadialGradient(0,0,.05,0,0,1)
   glow.addColorStop(0,'#33125688');glow.addColorStop(.5,tint+'42');glow.addColorStop(1,tint+'d1')
   ctx.globalAlpha=active(s,i)?1:.44
   ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,1,0,TAU);ctx.fill()
   ctx.lineWidth=.052;ctx.strokeStyle=tint;ctx.stroke()
   const angle=(plan?elapsed:s.t)*(i===0?1:-1)
   for(let j=0;j<4;j++){
    const a=angle+TAU*j/4
    ctx.beginPath();ctx.arc(0,0,.8,a,a+1.05);ctx.stroke()
    ctx.beginPath();ctx.arc(.56*cos(-a),.56*sin(-a),.073,0,TAU)
    ctx.fillStyle=milk;ctx.fill()
   }
   ctx.restore()
  }
  ctx.save()
  ctx.shadowColor=color;ctx.shadowBlur=7
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+u)/2,Math.min(y,v)-S*4,u,v)
  ctx.setLineDash([5,8]);ctx.lineDashOffset=-s.t*35
  ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke()
  ctx.restore()
  if(plan)for(let i=0;i<3;i++)label2d(offset(pos[i],0,-S*2.25-8),['星门','长桥','近门'][i],i===2?'#ffeaaf':milk,'center',12,'#291b52')
 }
 return {paint,model,marks,meter,help}
})()
