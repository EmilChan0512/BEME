'use strict'

// A Gaussian kernel is evaluated once per pigment. Each instance stretches
// and rotates it in projected space. The sky is cached; only nearby lights,
// airborne motes and the energy on moving shots are redrawn every frame.
const pigment={iris:'8251ff',lilac:'c5a5ff',pink:'ff429d',ice:'5aeaff',white:'fff7ff'}
const brushes=new Map()
function gaussian(tint){
  if(brushes.has(tint))return brushes.get(tint)
  const tile=document.createElement('canvas')
  tile.width=tile.height=65
  const c=tile.getContext('2d'),im=c.createImageData(65,65)
  const col=rgb(pigment[tint])
  for(let y=0,i=0;y<65;y++)for(let x=0;x<65;x++,i+=4){
    const r2=(x-32)**2+(y-32)**2
    for(let k=0;k<3;k++)im.data[i+k]=255*col[k]
    im.data[i+3]=Math.round(255*Math.exp(-r2/162))
  }
  c.putImageData(im,0,0)
  brushes.set(tint,tile)
  return tile
}
function splat(g,tint,x,y,rx,ry,angle,power){
  const extent=Math.max(rx,ry)*3.6
  if(x<-extent||x>g.canvas.width+extent||y<-extent||y>g.canvas.height+extent||power<=0)return
  const u=cos(angle),v=sin(angle)
  g.setTransform(u,v,-v,u,x,y)
  g.globalAlpha=clamp(power)
  g.drawImage(gaussian(tint),-3.6*rx,-3.6*ry,7.2*rx,7.2*ry)
}
function starPixel(g,x,y,tint,arms,power){
  g.resetTransform()
  g.globalAlpha=clamp(power)
  g.fillStyle='#'+pigment[tint]
  x=Math.round(x);y=Math.round(y)
  g.fillRect(x-arms,y,arms*2+1,1)
  if(arms)g.fillRect(x,y-arms-1,1,arms*2+3)
}
let skyStamp=''
function nightSky(g,ratio,show,portrait){
  const {width:w,height:h}=g.canvas
  const stamp=[w,h,show,portrait,show?Math.round(cy):0,show?Math.round(S):0].join('/')
  if(skyStamp===stamp)return
  skyStamp=stamp
  g.resetTransform()
  g.globalCompositeOperation='source-over'
  g.globalAlpha=1
  g.fillStyle='#'+materials.floor
  g.fillRect(0,0,w,h)
  g.globalCompositeOperation='lighter'
  const rand=seeded(852207),span=Math.max(w,h*.79)
  const star=(x,y,t,a,n=0)=>starPixel(g,x,y,t,n,a)
  const scatter=()=>rand()+rand()+rand()+rand()-2
  const x=show?(cx+S*.94)*ratio:w*.51,y=show?(cy-S*1.36)*ratio:h*.5
  const r=show?S*2.29*ratio:Math.min(w,h)*.36
  splat(g,'iris',x,y,r*1.37,r*1.25,0,show?.43:.16)
  // Two torn ribbons of starlight. Leave the middle of the field quiet.
  for(let i=0;i<2;i++){
    const ax=show?x:!i?w*.1:w*.97,ay=show?y+(i?.54:-.62)*r:!i?h*.74:h*.23
    const slope=show?-.46:-.57
    const width=show?r*.43:span*.11
    for(let j=0;j<115;j++){
      const dx=scatter()*(show?r*1.48:span*.56)
      const dy=slope*dx+width*(scatter()*.63+sin(dx/span*13+.4)*.33)
      const f=show?clamp((ax+dx)/w*2-.5,.1,1):1
      splat(g,j%6?'iris':i?'pink':'ice',ax+dx,ay+dy,width*(.3+rand()),width*(.035+rand()*.32),slope+.15*scatter(),f*(show?.056:.023))
    }
    for(let j=0;j<(show?2150:850);j++){
      const dx=scatter()*(show?r*1.57:span*.5)
      const dy=slope*dx+width*(scatter()*.73+sin(dx/span*13+.4)*.33)
      const f=show?clamp((ax+dx)/w*2-.5,.1,1):1
      star(ax+dx,ay+dy,j%7?'lilac':'ice',rand()**4*(show?.58:.25)*f)
    }
  }
  if(show&&r>10){
    // A dark disc, a broken granular corona and two offset orbits.
    g.resetTransform()
    g.globalCompositeOperation='source-over'
    g.globalAlpha=.83
    g.fillStyle='#1a103a'
    g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
    g.globalCompositeOperation='lighter'
    for(let i=0;i<510;i++){
      const a=TAU*i/510,dx=cos(a),dy=sin(a)
      const lit=.56+.44*sin(a*2+.7)
      const color=dy<-.5?'lilac':dx<0?'ice':'pink'
      splat(g,color,x+dx*r,y+dy*r,r*.057,r*.007,a+TAU/4,lit*.135)
      if(i%3===0)splat(g,'iris',x+dx*r,y+dy*r,r*.14,r*.067,a+TAU/4,lit*.178)
      if(i%13!==0)star(x+r*dx,y+r*dy,'white',.31+lit*.45)
      for(let j=0;j<4;j++){
        const radius=r*(1+.145*scatter()*rand())
        star(x+radius*dx,y+radius*dy,color,rand()**2*.63)
      }
    }
    for(let j=0;j<2;j++){
      const k=j?1.185:1.09
      for(let i=0;i<1070;i++){
        const a=i/1070*TAU
        if(j?i%15:i%215>163)continue
        star(x+r*k*cos(a),y+r*k*sin(a),'lilac',j?.36:.2)
      }
    }
  }
  for(let i=0;i<Math.min(1150,w*h/215);i++){
    const px=w*rand(),py=h*rand(),f=rand()**4
    const tint=i%6?'lilac':'ice'
    const safe=show?(portrait?py>h*.22&&py<h*.63:px>w*.405||py<h*.19||py>h*.83):py>h*.135&&py<h*.89
    if(i%57===0&&safe){
      splat(g,tint,px,py,3.3,3.3,0,show?.43:.14)
      star(px,py,'white',show?.85:.41,show?1+i%2:1)
    }else star(px,py,tint,(safe?(show?.78:.35):.14)*f)
  }
  g.resetTransform()
  g.globalAlpha=1
}
function paintViolet(s,time,opt){
  const show=opt.screen==='title'||opt.screen==='victory'
  const sky=$('sky'),light=$('splats')
  const ratio=Math.min(W<600?.67:.5,(view.low?530:860)/Math.max(W,H*.76))
  for(const c of [sky,light]){
    const w=Math.ceil(W*ratio),h=Math.ceil(H*ratio)
    if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  }
  nightSky(sky.getContext('2d'),ratio,show,W<H)
  const g=light.getContext('2d'),w=light.width,h=light.height
  g.resetTransform();g.globalAlpha=1;g.clearRect(0,0,w,h)
  g.globalCompositeOperation='lighter'
  const t=opt.calm?0:time,scale=ratio*S
  const glow=(p,z,tint,sx,sy,intensity,angle=0)=>{
    const [x,y]=project(p.x,p.y,z)
    splat(g,tint,x*ratio,y*ratio,sx*scale,sy*scale,angle,intensity)
  }
  const orbit=(radius,z,num,alpha)=>{
    const x=cx*ratio,y=(cy-V*S*z)*ratio
    for(let i=0;i<num;i++){
      const a=i/num*TAU+t*.075
      const u=x+radius*scale*cos(a),v=y+radius*scale*C*sin(a)
      const large=i%(num/4)===0
      if(large)splat(g,'iris',u,v,3.1,3.1,0,.57)
      starPixel(g,u,v,large?'ice':'lilac',large?1:0,large?.92:alpha)
    }
  }
  if(show){
    glow(core,.13,'iris',1.49,.23,.49)
    glow(core,1.18,'ice',.63,.81,.075)
    orbit(1.56,.04,128,.62)
  }else{
    glow(core,.36,'iris',2.63,1.36,.3)
    glow(core,1.31,'ice',.69,.78,.35+.08*sin(t*3))
    orbit(2.09,.06,88,.54)
    if(s.arena&&!s.info.final)orbit(interceptRadius,.02,200,.29)
    for(const u of s.towers){
      if(u.k==='wall'&&u.hp<=0)continue
      glow(u,.1,'iris',1.03,.62,.24)
      if(u.k!=='wall')glow(u,1.55,'ice',.56,.4,u.kick>0?.61:.13)
    }
    glow(s.hero,.77,'ice',.54,.69,.26)
    for(const e of s.enemies){
      const r=foe[e.k].r
      glow(e,.16,'pink',r*1.81,r*.98,e.trait?.51:e.flash>0?.33:.19)
      if(e.barrier||e.windup||foe[e.k].boss)glow(e,.96,'pink',1.06,1.1,.26)
    }
    for(const p of s.shots){
      if(p.age<0)continue
      const blade=p.kind==='blade'
      const a=blade?p.angle:Math.atan2(C*(B*p.dx-A*p.dy),A*p.dx+B*p.dy)||0
      const z=p.z+(blade?p.air:p.travel&&p.kind!=='shell'?(p.kind==='dart'||p.kind==='pilot'?1.66:.52)*sin(Math.PI*clamp(p.time/p.travel)):0)
      glow(p,z,blade?'lilac':'ice',blade?.72:.54,blade?.54:.11,blade?.52:.61,a)
    }
    if(!view.low&&!opt.calm)for(const p of s.fx){
      if(p.kind!=='chip'||p.age<.07)continue
      const age=p.age
      glow({x:p.x+p.dx*age,y:p.y+p.dy*age},Math.max(.055,p.z+p.dz*age-8*age*age),p.tint==='violet'?'pink':'iris',.17,.13,.33*(1-age/p.life))
    }
  }
  if(!view.low)for(let i=0;i<(show?94:36);i++){
    const period=14+i%17,v=(i*.618+t/period)%1
    const x=(.5+.48*sin(i*372.26)+.017*sin(5*v+i))*w,y=(1-v)*h
    if(show&&(W<H?(y<h*.24||y>h*.63):x<w*.406&&y>h*.18&&y<h*.83))continue
    if(!show&&(y<h*.13||y>h*.91))continue
    const a=sin(v*Math.PI)**2*(show?.68:.28)
    if(i%6===0)splat(g,i%12?'pink':'ice',x,y,2,2.8,.4,a*.5)
    starPixel(g,x,y,'lilac',i%7===0?1:0,a)
  }
  g.resetTransform();g.globalAlpha=1
}
