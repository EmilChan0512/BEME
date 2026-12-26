'use strict'
// Build-time adapter. Include just the effects used by Star Crossing and keep
// every mixer binding except Chimes private to the generated inline script.
const masters=JSON.parse(require('../sound-bank.cjs')('LAB_AUDIO_BANK'))
const ids=`tap paper equip pick place upgrade start focus flip win wind bell charge meteor nova prism vortex
 bow mortar blast crack scatter hit spark step clash wall leak fall revive land quake vault`.split(/\s+/)
const bank=Object.fromEntries(ids.map(id=>{
 if(!masters[id])throw Error('Missing crossing effect '+id)
 return [id,masters[id]]
}))
module.exports='const Chimes=('+crossingMix.toString().replace(/\r\n/g,'\n')+')('+JSON.stringify(bank)+')\n'

function crossingMix(pcm){
 const key=typeof FoldProfile==='undefined'?'fold.crossing.v1.mix':FoldProfile+'mix'
 const settings={master:65,steel:72,magic:79,ground:68,air:32,mute:false}
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  for(const k of ['master','steel','magic','ground','air'])if(Number.isFinite(saved?.[k]))settings[k]=clamp(saved[k],0,100)
  settings.mute=saved?.mute===true
 }catch{}
 const samples=new Map(),voices=new Set(),recent=new Map()
 let ctx,master,bed,limiter,state
 const enabled=()=>!document.hidden&&!slot.settings.muted&&!settings.mute&&settings.master>0
 function init(){
  if(!enabled())return false
  if(!ctx){
   if(!audioContext)return false
   ctx=audioContext
   master=ctx.createGain();bed=ctx.createGain()
   master.gain.value=settings.master*.01
   limiter=ctx.createDynamicsCompressor()
   limiter.threshold.value=-12;limiter.knee.value=8;limiter.ratio.value=10
   limiter.attack.value=.003;limiter.release.value=.17
   bed.connect(master);master.connect(limiter);limiter.connect(ctx.destination)
  }
  return ctx.state!=='closed'
 }
 function sample(id){
  if(samples.has(id))return samples.get(id)
  const raw=atob(pcm[id]),b=ctx.createBuffer(1,raw.length/2,24000),v=b.getChannelData(0)
  for(let i=0,j=0;i<v.length;i++,j+=2){
   const n=raw.charCodeAt(j)|raw.charCodeAt(j+1)<<8
   v[i]=(n>=32768?n-65536:n)/32768
  }
  samples.set(id,b)
  return b
 }
 // Keep a spell's attack clear above a busy bridge. Use the audio clock so
 // fast-forward and rendering delays cannot leave the quiet bus turned down.
 function duck(seconds){
  const t=ctx.currentTime
  bed.gain.cancelScheduledValues(t)
  bed.gain.setTargetAtTime(.38,t,.014)
  bed.gain.setTargetAtTime(1,t+seconds,.095)
 }
 function stop(v){
  if(!v||!voices.delete(v))return
  const now=ctx.currentTime
  v.gain.gain.cancelScheduledValues(now)
  v.gain.gain.setTargetAtTime(0,now,.004)
  v.src.stop(v.at>=now?now:now+.025)
 }
 function hush(){
  for(const v of voices)stop(v)
  state=null;recent.clear()
  if(!ctx)return
  bed.gain.cancelScheduledValues(ctx.currentTime)
  bed.gain.setTargetAtTime(1,ctx.currentTime,.016)
 }
 function change(k,value){
  if(k==='mute')settings.mute=!!value
  else if(k==='master'&&Number.isFinite(value)){
   settings.master=clamp(value,0,100)
   if(master)master.gain.setTargetAtTime(settings.master*.01,ctx.currentTime,.018)
  }else return
  try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
  if(!enabled())hush()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()})
 // Pan in screen space, including the rotated and zoomed camera.
 function pan(q){
  if(!q||typeof project!=='function'||typeof W!=='number'||!W)return 0
  const x=project(q.x,q.y,q.z||0)[0]
  return Number.isFinite(x)?clamp((2*x/W-1)*.8,-.67,.67):0
 }
 const gaps={bow:.11,mortar:.2,blast:.2,hit:.15,leak:.35,meteor:.081,spark:.16,clash:.18,
  crack:.55,quake:.27,step:.32,scatter:.18,wall:.2,land:.21}
 function play(id,amp,pos=0,rate=1,priority=false,delay=0){
  if(!amp||!Object.hasOwn(pcm,id))return
  const now=ctx.currentTime,loop=id==='wind'
  if(!priority&&!loop){
   if(now-(recent.get(id)??-1)<(gaps[id]??.1))return
   recent.set(id,now)
   rate*=1+.028*Math.sin(pos*13+now*5)
  }
  if(voices.size>=16){
   const victim=Array.from(voices).find(v=>!v.priority&&!v.src.loop)
   if(victim)stop(victim)
   else if(priority)stop(Array.from(voices).find(v=>!v.src.loop))
   else return
  }
  const src=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner?.()
  src.buffer=sample(id);src.loop=loop;src.playbackRate.value=rate
  gain.gain.value=loop?0:amp
  if(loop)gain.gain.setTargetAtTime(amp,now,.45)
  src.connect(gain)
  if(panner){panner.pan.value=pos;gain.connect(panner)}
  const end=panner||gain
  end.connect(priority?master:bed)
  const v={src,gain,priority,id,at:now+delay}
  voices.add(v)
  src.onended=()=>{voices.delete(v);src.disconnect();gain.disconnect();panner?.disconnect()}
  src.start(v.at)
  return v
 }
 function audition(id,q){
  if(!enabled())return
  if(!audioContext||audioContext.state==='suspended')wakeAudio()
  if(!init())return
  const cue=(name,amp,delay=0,rate=1,pos=0)=>play(name,amp,pos,rate,true,delay)
  if(id==='flip'||id==='pick'||id==='oath'){
   for(const v of voices)if(v.id==='flip'||v.id==='paper')stop(v)
  }
  switch(id){
   // Stagger with .deal's three turns. Scheduled sources can be silenced
   // together if the player chooses immediately or leaves the screen.
   case 'flip':
    cue('paper',.28)
    for(let i=-1;i<=1;i++)cue('flip',.32,.2+i*.12,1.12+i*.06,i*.34)
    break
   case 'oath':case 'pick':cue('pick',.53,0,1,Number.isInteger(q)?clamp(q-1,-1,1)*.34:0);cue('upgrade',.33,.092);break
   case 'gear':case 'equip':cue('equip',.42,0,1,pan(q));break
   case 'mark':cue('place',.45,0,1,pan(q));break
   case 'ready':cue('focus',.38);cue('upgrade',.18,.055,1.28);break
   case 'pause':cue('paper',.32,0,.84);break
   case 'start':cue('start',.54);break
   case 'win':cue('win',.58);break
   case 'loss':cue('crack',.41,0,.86);cue('fall',.53,.11,.89);break
   case 'boss':duck(.69);cue('bell',.48,0,.74);cue('quake',.42,.12,.87,pan(q));break
   case 'tap':case 'focus':case 'paper':cue(id,.3);break
  }
 }
 const isBoss=e=>e.hp&&(e.k==='king'||e.k==='crown')
 function frame(s,live,speed=1){
  if(state&&(state.s!==s||!live||!enabled()))hush()
  if(!live||!init())return
  if(!state){
   const wall=s.towers.find(t=>t.wall),r=s.stats
   state={s,wall,hp:wall?.hp,bite:0,step:s.t,kills:r.killed,leaks:r.leaks,
    shots:new WeakMap(s.towers.map(t=>[t,t.strikes])),boss:s.enemies.some(isBoss),
    notified:Crossing.ready(s)?r.heroCasts.nova:-1}
   play('wind',settings.air*.0032)
  }
  state.speed=speed
 }
 const spells={nova:'nova',prism:'prism',vortex:'vortex',fall:'fall',revive:'revive'}
 const contacts={breach:'wall',clash:'clash',quake:'quake',vault:'vault'}
 function tick(s){
  if(state?.s!==s||!enabled())return
  const h=s.hero,r=s.stats,magic=settings.magic*.01,ground=settings.ground*.01,steel=settings.steel*.01
  if(!state.boss){
   const boss=s.enemies.find(isBoss)
   if(boss){state.boss=true;audition('boss',boss)}
  }
  if(state.notified!==r.heroCasts.nova&&Crossing.ready(s)){
   state.notified=r.heroCasts.nova;audition('ready')
  }
  if(state.charge&&h.wind?.k!=='nova'){stop(state.charge);state.charge=null}
  if(h.wind?.k==='nova'&&h.wind.from===s.t){
   const span=(h.wind.end-s.t)/state.speed
   state.charge=play('charge',magic*.51,pan(h),clamp(sample('charge').duration/span,.72,2.75),true)
  }
  for(const t of s.towers)if(t.strikes&&state.shots.get(t)!==t.strikes){
   state.shots.set(t,t.strikes)
   if(t.k==='rail'||t.k==='mortar')play(t.k==='rail'?'bow':'mortar',steel*.41,pan(t))
  }
  const w=state.wall
  if(w&&w.hp<state.hp){
   if(!w.hp||s.t>=state.bite){
    play(w.hp?'hit':'crack',ground*(w.hp?.3:.83),pan(w),1,!w.hp)
    state.bite=s.t+.41
   }
   state.hp=w.hp
  }
  if(r.killed>state.kills){play('scatter',ground*.24);state.kills=r.killed}
  if(r.leaks>state.leaks){play('leak',ground*.69,pan(s.goal));state.leaks=r.leaks}
  if(s.t>=state.step){
   const walker=s.enemies.find(e=>e.hp&&!e.air&&!e.flight&&!e.stun&&!e.held&&!e.support&&e.momentum>.18)
   if(walker)play('step',ground*.16,pan(walker))
   state.step=s.t+(walker?.41:.1)
  }
  for(const f of s.fx)if(f.age===0){
   if(f.kind==='heroFX'){
    if(spells[f.type]){
     if(f.type==='nova')duck(.6)
     play(spells[f.type],magic*.76,pan(f),1,true)
    }else if(f.type==='strike')play('meteor',magic*.54,pan(f))
    else if(f.type==='basic'||f.type==='spark')play('spark',magic*.22,pan(f))
   }else if(f.kind==='smash')play(f.mod?'land':'blast',steel*(f.mod?.4:.54),pan(f))
   else if(contacts[f.kind])play(contacts[f.kind],ground*(f.kind==='breach'?.68:.44),pan(f))
  }
 }
 return {frame,tick,change,settings,hush,audition,active:()=>voices.size,output:()=>limiter}
}
