'use strict'
const scenery=$('ground'),g=scenery.getContext('2d')
const inkOf=(color,a)=>'#'+color+Math.round(255*clamp(a)).toString(16).padStart(2,'0')
function pool(c,x,y,w,h,color,alpha){
  c.save()
  c.translate(x,y);c.scale(w,h)
  const wash=c.createRadialGradient(0,0,0,0,0,1)
  wash.addColorStop(0,inkOf(color,alpha));wash.addColorStop(.42,inkOf(color,alpha*.38));wash.addColorStop(1,inkOf(color,0))
  c.fillStyle=wash;c.fillRect(-1,-1,2,2);c.restore()
}
function path(c,points,color,width=1,fill=false){
  c.beginPath();c.moveTo(...points[0])
  for(let i=1;i<points.length;i++)c.lineTo(...points[i])
  if(fill){c.closePath();c.fillStyle=color;c.fill()}
  else{c.lineWidth=width;c.strokeStyle=color;c.stroke()}
}
function ringLine(c,x,y,w,h,color,width=.014,start=0,end=TAU){
  c.beginPath();c.ellipse(x,y,w,h,0,start,end);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
const polar=(a,r)=>[r*cos(a),r*sin(a)]
const lit=(c,a)=>inkOf(c,a)
function temple(rand){
  const lace=lit(hue,.3),brass=lit(hue,.5)
  for(let j=0;j<36;j++){
    const a=TAU*j/36,span=TAU/36-.004
    const r=6.66+.07*rand(),outer=10.3-1.54*rand()
    if(j%11===4)continue
    path(g,[polar(a,r),polar(a+span,r),polar(a+span,outer),polar(a,outer)],lit('9f8a77',rand()*.157+.055),1,true)
    path(g,[polar(a,r),polar(a,outer)],'#0009',.046)
    path(g,[polar(a+.007,r),polar(a+.007,outer)],lace,.014)
    const u=a+span/2
    path(g,[polar(u,7),polar(u,7.32),polar(u-.023,7.59),polar(u,7.92),polar(u+.023,7.59),polar(u,7.32)],lace,.021)
  }
  for(let i=0;i<12;i++){
    g.save();g.rotate(i*P/6)
    for(const k of [1,-1]){
      g.beginPath();g.moveTo(1.66,0);g.bezierCurveTo(2.52,k*.67,4.32,k*1.76,6.43,0)
      g.strokeStyle=lace;g.lineWidth=.026;g.stroke()
      g.beginPath();g.moveTo(1.63,0);g.bezierCurveTo(2.36,k*.57,4.2,k*1.66,6.13,0)
      g.strokeStyle=lit(hue,.157);g.stroke()
    }
    ringLine(g,5.18,0,.28,.28,brass)
    g.restore()
  }
  for(const r of [1.42,1.53,1.71,6.44,6.53,6.65,8.51,8.66])ringLine(g,0,0,r,r,lace,.025)
  for(let j=0;j<180;j++){
    const a=TAU*j/180
    path(g,[polar(a,6.51),polar(a,j%15?6.64:6.97)],brass,.016)
  }
  for(let n=0;n<13;n++){
    g.save();g.rotate(n*.463)
    let p=[4+rand()*4,0]
    for(let j=0;j<14;j++){
      const q=[p[0]+rand()*.51,p[1]+rand()*.42-.24]
      path(g,[p,q],'#080606c7',rand()*.054);p=q
    }
    g.restore()
  }
}
function veins(rand){
  for(let i=0;i<24;i++){
    const a=TAU*i/24,gap=TAU/24
    const edge=4.1+rand()*2.16
    const q=polar(a,edge)
    g.beginPath();g.moveTo(...q)
    g.bezierCurveTo(...polar(a-.13,edge+1),...polar(a+.08,8.45),...polar(a,11.8))
    g.lineTo(...polar(a+gap,12))
    g.bezierCurveTo(...polar(a+gap+.11,7),...polar(a+gap,5.7),...q)
    g.fillStyle=lit(hue,rand()*.09+.043);g.fill()
    g.lineWidth=.034;g.strokeStyle=lit(hue,.16);g.stroke()
  }
  function sprout(x,y,a,n,w){
    let p=[x,y]
    for(let j=0;j<n;j++){
      const f=1-j/n
      a+=.82*(rand()-.5)
      const l=.13+rand()*.284,q=[p[0]+l*cos(a),p[1]+l*sin(a)]
      path(g,[p,q],'#0602089b',w*f*2.1)
      path(g,[[p[0],p[1]-.031],[q[0],q[1]-.031]],lit(hue,.26+rand()*.23),w*f*.61)
      if(j%4===0&&n>10)sprout(...q,a+(rand()>.5?1:-1)*.82,Math.round(n*.4),w*.43)
      p=q
    }
  }
  g.lineCap='round'
  for(let i=0;i<31;i++){
    const a=TAU*i/31
    sprout(...polar(a,10.2),a+P,20+Math.round(rand()*10),.205*rand()+.061)
  }
  for(let j=0;j<5;j++){
    const r=1.52+j*.061
    ringLine(g,0,0,r,r,lit(hue,.24),.027)
  }
}
function iron(rand){
  const coil=lit(hue,.39)
  g.save();g.rotate(.43)
  for(let i=-6;i<6;i++)for(let j=-7;j<7;j++){
    const x=i*2.62,y=j*1.93
    g.fillStyle='#030406a1';g.fillRect(x,y,2.62,1.93)
    g.fillStyle=lit('686661',.15+rand()*.19);g.fillRect(x+.044,y+.039,2.55,1.85)
    path(g,[[x+.044,y+1.88],[x+.048,y+.04],[x+2.59,y+.04]],'#d2b78e40',.021)
    for(const h of [.139,1.773])for(const k of [.15,2.465])ringLine(g,x+k,y+h,.044,.044,'#040405b7',.034)
    if(rand()<.25)for(let n=0;n<11;n++){
      const u=x+.56+n*.148
      path(g,[[u,y+.57],[u-.24,y+1.3]],'#040508a8',.085)
    }
  }
  g.restore()
  for(const r of [1.45,1.58,1.93,5.89,6.1,6.65,6.88,8.13]){
    ringLine(g,0,0,r,r,'#050407d9',.167)
    ringLine(g,0,0,r-.076,r-.076,'#ffe0ae39',.031)
    if(r===6.1||r===1.58)ringLine(g,0,0,r,r,coil,.041)
  }
  for(let j=0;j<80;j++){
    const a=j*TAU/80
    path(g,[polar(a,6.13),polar(a+.039,6.63)],j%10<5?'#ce8c4670':'#070809a0',.15)
    if(j%5===1){
      g.save();g.rotate(a)
      pool(g,7.21,0,.45,1.1,hue,.26)
      for(let k=-3;k<4;k++)path(g,[[6.99,k*.135],[7.49,k*.135]],lit(hue,.67),.049)
      g.restore()
    }
  }
}
function water(rand){
  const coast=lit(hue,.4)
  for(let j=0;j<4;j++){
    const r=1.12+j*.18
    ringLine(g,0,0,r,r,coast,.018)
  }
  for(let i=0;i<56;i++){
    const r=3.51+rand()**.55*6,a=rand()*TAU
    ringLine(g,0,0,r,r,lit(hue,.1+rand()*.26),rand()*.025+.007,a,a+.63*rand())
  }
  for(let n=0;n<19;n++){
    const v=rand()*TAU,p=polar(v,4+rand()*6.2)
    for(let i=0;i<3;i++){
      const r=.18+rand()*.76
      ringLine(g,...p,r,r,lit(hue,.22*rand()),.016)
    }
  }
  for(let i=0;i<2100;i++){
    const x=rand()*23-11.5,y=rand()*19-9.5,r=rand()**3*.423
    path(g,[[x,y],[x+r*.47,y+.013],[x+r,y]],lit(i%4?hue:aux,rand()*.22),.013+rand()*.022)
  }
  for(let i=0;i<13;i++){
    const a=i*TAU/13
    g.save();g.rotate(a)
    const r=6.68+.25*rand()
    path(g,[[r,0],[r+.54,-.128],[r+.92,0],[r+.54,.126],[r,0]],coast,.017)
    g.restore()
  }
}
function dream(rand){
  for(const [x,y,w,h,tone] of [[-6,-4,6,5,hue],[5,-6,7,4,hue],[1,7,9,3,aux]]){
    pool(g,x,y,w,h,tone,.127)
    for(let i=0;i<75;i++){
      const u=x+(rand()-.5)*w*1.4,v=y+(rand()-.5)*h*1.2
      const r=.371+rand()**2*2.462
      pool(g,u,v,r,r*(.42+rand()),i%4?i%3?tone:hue:bed,i%4?.046:.51)
    }
  }
  for(let j=0;j<21;j++){
    const [x,y]=polar(rand()*TAU,rand()**.65*8.4+1.27)
    const r=.24+rand()*.69
    for(let i=1;i<=4;i++){
      const w=r*i*.36
      ringLine(g,x,y,w,w,lit(j%3?hue:aux,.28-i*.058),.016,-1.45,j%3?4.813:2.52)
    }
  }
  for(let j=0;j<1200;j++){
    const [x,y]=polar(rand()*TAU,rand()**.46*11)
    const r=rand()**4*.36
    path(g,[[x-r,y],[x+r,y-.018]],lit(j%3?hue:aux,rand()*.17),.008+rand()*.028)
  }
  for(let i=0;i<54;i++){
    const p=polar(rand()*TAU,4.9+rand()*6.21)
    const u=.023+rand()**2*.32
    pool(g,...p,u,u/C,i%2?hue:aux,.21)
  }
}
function drawGround(){
  const rand=seeded(631971+which*17)
  const haze=which===2?'96512f':blend(bed,hue,.42)
  g.setTransform(1,0,0,1,0,0)
  g.fillStyle='#'+bed;g.fillRect(0,0,W,H)
  pool(g,cx,cy,11*S,7.2*S,haze,.45)
  pool(g,cx-S*2,cy-S*3.7,5.4*S,5.1*S,which===1?aux:hue,.116)
  g.save();g.translate(cx,cy);g.scale(S,C*S)
  ;[temple,veins,iron,water,dream][which](rand)
  if(which===4){
    // The bare patch stays dry where the canopy reaches beyond the pod.
    const [x,y]=seats[2]
    pool(g,x-.97,-y+.082,1.04,1.11,'0a0522',.97)
    pool(g,x-1.03,-y+.185,.64,.678,'694792',.41)
    ringLine(g,x-.49,-y,1.25,1.25,lit(aux,.27),.019,1.92,4.17)
  }
  for(let i=0;i<(which===4?0:1100);i++){
    const r=rand()**.53*10,a=rand()*TAU
    const [x,y]=polar(a,r)
    const k=.012+rand()**4*(r<5?.053:.165)
    path(g,[[x-k,y],[x+.52*k,y-k],[x+k,y+.52*k]],i%4?'#06050762':lit(hue,.19),1,true)
  }
  g.restore()
  const spread=()=>rand()+rand()+rand()-1.5
  for(let i=0;i<130;i++){
    const x=rand()*W,y=rand()*H
    g.save();g.translate(x,y)
    g.rotate(-.36+.27*spread())
    pool(g,0,0,S*(.67+2.84*rand()),S*(.046+.61*rand()),i%3?bed:i%2?hue:aux,i%3?.267:.05)
    g.restore()
  }
  for(const [x,y,r] of seats){
    const [u,v]=project(x,y)
    pool(g,u+.27*S*r,v+.11*S*r,S*r*1.66,C*S*r*1.12,'000002',.92)
    pool(g,u,v,S*r,C*S*r*.79,'000002',.95)
    if(which>=3){
      for(let i=0;i<68;i++){
        const k=rand()
        const x0=u+S*r*spread()*.44
        path(g,[[x0-k*S*r*.34,v+S*r*k],[x0+k*S*r*.34,v+S*r*k]],lit(y<-1?aux:hue,.11*(1-k)),S*.024)
      }
    }
  }
  for(let i=0;i<4;i++){
    const a=i*Q+P/4
    const [u,v]=project(...polar(a,9))
    pool(g,u,v,3*S,2*S,'000003',.43)
  }
  const fade=g.createRadialGradient(cx,cy,S*2,cx,cy,Math.max(W,H)*.66)
  fade.addColorStop(0,'#02030500');fade.addColorStop(.57,'#01020524');fade.addColorStop(1,'#010205ed')
  g.fillStyle=fade;g.fillRect(0,0,W,H)
  const im=g.getImageData(0,0,W,H)
  for(let j=0;j<im.data.length;j+=4){
    const v=(rand()-.5)*(which>=3?7:12)
    im.data[j]+=v;im.data[j+1]+=v;im.data[j+2]+=v
  }
  g.putImageData(im,0,0)
}
