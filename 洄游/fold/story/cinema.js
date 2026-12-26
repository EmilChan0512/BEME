'use strict'
// The cameras look at the same simulation as the player. The preview owns a
// temporary army, its own playback clock and no part of the player's save.
const Premiere=(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const duration=10.8
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
 let landing=null
 function point(x,y,z,yaw,tilt,scale,u=.5,v=.5){
  A=cos(yaw);B=sin(yaw);C=tilt;V=Math.sqrt(1-C*C)
  S=scale;cx=W*u-S*(A*x+B*y);cy=H*v-S*(C*(B*x-A*y)-V*z)
 }
 function movie(t){
  const upright=H>W*1.1,m=Math.min(W,H),base=m/(upright?6.6:8.35)
  let fade=clamp(1-t*2.6)
  if(t<2.45){
   // The turning orbits frame the star before the far gate comes into view.
   const f=t/2.45
   point(10.46-.52*f,5,1.65,.82-f*.52,.38+.21*f,base*(1.35-.48*f),.5+.08*f)
   fade=Math.max(fade,smooth((t-2.14)/.31))
  }else if(t<4.76){
   const f=(t-2.45)/2.31
   point(-8.35+f*3.12,7.1+.53*f,.58,.23+f*.16,.54+.16*f,base*(1.12-.27*f),.46)
   fade=Math.max(smooth(1-(t-2.45)/.24),smooth((t-4.47)/.29))
  }else{
   // Track the staff, the ring on the ground, then the whole span.
   const f=smooth((t-4.76)/1.26),pull=smooth((t-6.44)/4.37)
   const cast=smooth((t-4.79)/.65)
   const sky=Math.min(W/11.9,H/13.7)
   const span=mix(mix(base*1.15,sky,cast),Math.min(W/(upright?16.6:26),H/(upright?26:17)),pull)
   point(mix(2.1-2.75*f,0,pull),mix(4.22+.37*f,7.82,pull),
    mix(mix(1.45,3.53,cast),.73,pull),mix(.44-.25*f,upright?1.25:.33,pull),.4+.09*f+.15*pull,span,.51,.5)
   fade=Math.max(smooth(1-(t-4.76)/.28),smooth((t-(duration-.61))/.61))
  }
  scale0=S
  $('letterbox').style.opacity=fade
  $('progress').style.transform='scaleX('+clamp(t/duration)+')'
 }
 function step(s){
  // Casting on a simulation tick keeps the impact in frame on slow devices.
  if(s.t>=5.21&&!s.stats.heroStarts.nova&&Crossing.ready(s))Crossing.cast(s,{x:-.65,y:4.59})
  Crossing.tick(s)
 }
 function freeze(on){
  const label=on?'继续播放':'暂停演示'
  $('freeze').setAttribute('aria-label',label)
  $('freeze').innerHTML=Seals.icon(on?'play':'pause')
  $('cinema').classList.toggle('frozen',on)
  if(on)Chimes.hush()
 }
 function arrive(){
  if(reduce.matches)return
  // Save the fitted camera once. Landing is purely visual. Any direct
  // command will restore the exact lens before hit testing.
  landing={t:0,yaw:Math.atan2(B,A),tilt:C,scale:S,x:cx,y:cy}
  $('battle').classList.add('arriving')
  fly(0)
 }
 function fly(sec){
  if(!landing)return
  const b=landing
  b.t+=sec
  if(b.t>=1.72||reduce.matches){finish();return}
  const k=b.t/1.72,ease=1-(1-k)**2.7
  const start=Math.min(W,H)/(W<H?8.75:9)
  const yaw=mix(b.yaw-.35,b.yaw,ease)
  point(10.5,5,1.6,yaw,mix(.38,b.tilt,ease),mix(start,b.scale,ease))
  cx=mix(cx,b.x,ease);cy=mix(cy,b.y,ease)
  lastDraw=-1e3
  $('battle').style.opacity=smooth((k-.42)*2.2)
 }
 function finish(){
  if(!landing)return false
  const b=landing
  landing=null
  A=cos(b.yaw);B=sin(b.yaw);C=b.tilt;V=Math.sqrt(1-C*C)
  cx=b.x;cy=b.y;S=scale0=b.scale
  $('battle').classList.remove('arriving')
  $('battle').style.removeProperty('opacity')
  Roster.projectUI()
  lastDraw=-1e3
  return true
 }
 return {movie,freeze,step,arrive,fly,finish,duration,arriving:()=>!!landing}
})()
