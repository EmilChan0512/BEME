'use strict'
// Short original instrument, material and air impulses. Each mono sample is
// synthesized once. Source position, intensity and voice stealing are live.
const Chimes=(()=>{
 const key='fold.art.orrery.v1.mix',settings={master:65,steel:72,magic:79,ground:68,air:32,mute:false}
 const labels={master:'总音量',steel:'工事',magic:'魔法',ground:'碰撞',air:'风声'}
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  for(const k of Object.keys(labels))if(Number.isFinite(saved?.[k]))settings[k]=clamp(saved[k],0,100)
  settings.mute=saved?.mute===true
 }catch{}
 const groups={
  steel:['bow','saw','mortar','bell','pod','gear'],
  ground:['quake','wall','crack','hit','scatter','bash','cut','step'],
  magic:['ice','thaw','meteor','charge','vortex','flare','arc','oath','mark'],
  air:['wind']
 }
 const category=id=>Object.keys(groups).find(k=>groups[k].includes(id))
 const samples=new Map(),rate=24000
 function render(id){
  if(samples.has(id))return samples.get(id)
  const span=id==='wind'?4:id==='bell'?2.5:id==='oath'?2.2:1.6
  const b=audioContext.createBuffer(1,span*rate,rate),dst=b.getChannelData(0)
  let seed=731
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
  function layer(at,len,peak,attack,fn){
   const start=Math.round(at*rate),n=Math.min(Math.ceil(len*rate),dst.length-start)
   for(let i=0;i<n;i++){
    const t=i/rate
    const env=Math.min(1,t/attack)*Math.exp(-5*Math.max(0,t-attack)/Math.max(.01,len-attack))
    dst[start+i]+=fn(t)*env*peak*Math.min(1,(n-i)/180)
   }
  }
  function tone(a,f,to,len,g,attack=.003){
   let phase=0
   layer(a,len,g,attack,t=>Math.sin(phase+=2*Math.PI*(to+(f-to)*Math.exp(-t*8/len))/rate))
  }
  function rasp(a,f,len,g,attack=.002){
   let low=0,slow=0
   const k=1-Math.exp(-2*Math.PI*f/rate)
   layer(a,len,g,attack,()=>{
    low+=k*(noise()-low);slow+=.19*k*(low-slow)
    return (low-slow)/Math.sqrt(k)
   })
  }
  const metal=(a,f,len,g)=>[1,2.017,2.71,4.16,5.33].forEach((m,i)=>tone(a,f*m,f*m*.998,len/(1+.33*i),g/(1+.8*i)))
  const stone=(g)=>{tone(0,172,42,.48,g);rasp(0,880,.3,g*.91);rasp(.046,280,.71,g*.76)}
  const debris=(g,n=7)=>{for(let j=0;j<n;j++)rasp(.018+j*j*.008,1300+(j%3)*1700,.065+.015*j,g/(1+j*.24))}
  switch(id){
   case 'bow':rasp(0,6800,.063,.42);tone(0,718,181,.17,.32);tone(.014,1455,435,.13,.14);rasp(.025,1950,.2,.22,.037);break
   case 'saw':for(let i=0;i<9;i++)rasp(i*.028,4100-180*i,.09,.23-i*.017);tone(0,452,116,.43,.15);break
   case 'mortar':stone(.64);rasp(.078,1350,.51,.21,.16);break
   case 'bell':metal(0,276,2.33,.48);metal(.022,277.4,1.96,.19);tone(0,160,138,.74,.3);break
   case 'gear':metal(.007,610,.31,.25);rasp(0,2100,.07,.3);rasp(.09,2600,.13,.27);break
   case 'pod':tone(0,410,110,.15,.29);rasp(.003,890,.19,.44);break
   case 'quake':stone(.76);tone(.082,100,38,.69,.42);debris(.17,4);break
   case 'step':rasp(0,850,.13,.25);tone(0,146,90,.13,.19);break
   case 'wall':stone(.77);rasp(.01,3600,.17,.55);metal(.036,186,.56,.24);debris(.56);break
   case 'crack':stone(1);debris(.74,9);tone(.11,94,30,1.44,.52);rasp(.09,390,.98,.58,.15);break
   case 'hit':rasp(0,3200,.086,.38);tone(.005,268,113,.16,.47);break
   case 'scatter':debris(.45,5);tone(.005,321,57,.25,.33);break
   case 'bash':metal(0,211,.42,.4);stone(.38);break
   case 'cut':rasp(0,1250,.21,.49,.045);tone(0,2200,510,.12,.14);metal(.03,716,.22,.19);break
   case 'ice':case 'thaw':
    for(let i=0;i<9;i++)tone((i*.043)%(.21+(id==='ice'?.31:0)),1100+(i*613)%3197,1102+(i*613)%3197,.4+.02*i,.135)
    if(id==='thaw'){debris(.48);rasp(0,2700,.39,.48);tone(0,385,84,.24,.43)}
    else rasp(0,2860,.66,.22,.22)
    break
   case 'meteor':stone(.83);tone(.035,126,34,1.04,.5);rasp(.023,2600,.32,.48);debris(.44);metal(.06,491,.98,.12);break
   case 'charge':rasp(0,640,.97,.31,.56);tone(0,186,409,1.1,.18,.48);tone(.06,470,829,.83,.087,.51);break
   case 'vortex':rasp(0,490,.92,.49,.26);tone(0,360,86,.8,.39,.1);tone(.03,584,236,.66,.13,.1);break
   case 'flare':tone(0,1201,503,.31,.2);metal(0,623,.64,.22);rasp(0,580,.35,.26);break
   case 'arc':for(let i=0;i<4;i++)rasp(i*.036,4100,.081,.44);tone(0,870,203,.27,.23);break
   case 'oath':stone(.84);metal(.024,196,2.04,.49);metal(.04,391,1.92,.21);rasp(.074,1680,1.26,.34,.17);break
   case 'mark':metal(0,506,.67,.21);tone(0,690,345,.45,.19);break
   case 'wind':{
    let low=0,mid=0
    for(let i=0;i<dst.length;i++){
     low+=.038*(noise()-low);mid+=.004*(low-mid)
     dst[i]=(low-mid)*(.35+.1*Math.sin(2*Math.PI*i/dst.length))*Math.min(1,i/360,(dst.length-i)/360)
    }
   }
  }
  samples.set(id,b)
  return b
 }
 let ctx,bus,limiter,state,wind,preview,playing=false,duck=0
 const recent=new Map(),voices=new Set()
 const volume=()=>document.hidden||slot.settings.muted||settings.mute?0:settings.master*.009
 function levels(){
  if(!ctx)return
  const t=ctx.currentTime
  bus.master.gain.setTargetAtTime(volume(),t,.012)
  for(const k of Object.keys(groups))bus[k].gain.setTargetAtTime(settings[k]/100*(t<duck&&k!=='magic'?.24:1),t,.024)
 }
 function init(){
  if(!audioContext||ctx)return
  ctx=audioContext;bus={}
  for(const k of Object.keys(labels))bus[k]=ctx.createGain()
  limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-15;limiter.ratio.value=8;limiter.knee.value=9;limiter.attack.value=.004;limiter.release.value=.2
  for(const k of Object.keys(groups))bus[k].connect(bus.master)
  bus.master.connect(limiter);limiter.connect(ctx.destination);levels()
 }
 function stop(v){
  if(!v||!voices.delete(v))return
  v.gain.gain.setTargetAtTime(0,ctx.currentTime,.004)
  v.src.stop(ctx.currentTime+.025)
 }
 function hush(){
  for(const v of voices)stop(v)
  playing=false;wind=preview=null;duck=0;recent.clear();levels()
 }
 function emit(id,x=0,amp=1,demo=false){
  if(!ctx||!volume()||!id||ctx.state==='closed')return
  const kind=category(id),now=ctx.currentTime
  if(!kind||!settings[kind])return
  const delay={quake:.22,step:.17,hit:.085,scatter:.115,meteor:.063,wall:.15,ice:.15,crack:.5,bell:.42}[id]||.09
  if(!demo&&(recent.get(id)??-1)+delay>now)return
  if(!demo)recent.set(id,now)
  const important=['crack','meteor','oath','charge','thaw','bell'].includes(id)
  if(voices.size>=18){
   const oldest=Array.from(voices).find(v=>v!==wind&&!v.important&&v!==preview)
   if(!oldest)return
   stop(oldest)
  }
  const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
  src.buffer=render(id);src.loop=id==='wind'
  if(!demo&&!src.loop)src.playbackRate.value=1+.028*Math.sin(13*x+now*5)
  pan.pan.value=clamp(x*.08,-.68,.68)
  gain.gain.value=amp
  src.connect(gain);gain.connect(pan);pan.connect(bus[kind])
  const v={src,gain,important}
  voices.add(v);src.onended=()=>{voices.delete(v);src.disconnect();gain.disconnect();pan.disconnect()}
  src.start();return v
 }
 const fxSound={breach:'wall',clash:'hit',shatter:'thaw',arc:'arc',ricochet:'cut',smash:'quake',quake:'quake',vault:'gear'}
 const magic={strike:'meteor',vortex:'vortex',prism:'flare',winter:'ice',shatter:'thaw',lance:'ice',verdict:'oath',vow:'mark',seal:'mark',
  dance:'cut',wound:'cut',cull:'cut',quake:'quake',brace:'bash',bash:'bash',repair:'gear',overdrive:'gear',swarm:'gear',pierce:'bow',net:'bow',finish:'bow'}
 function tick(s){
  if(!s.pile||!ctx||!volume())return
  if(state?.s!==s)return
  const h=s.hero,w=Bridge.on(s,'wall')
  if(h.wind?.from===s.t&&['nova','verdict','winter'].includes(h.wind.k)){
   duck=ctx.currentTime+Math.min(.65,h.wind.end-s.t);levels();emit('charge',h.x,.9)
  }
  for(const t of s.towers)if(t.strikes&&state.shots.get(t)!==t.strikes){
   state.shots.set(t,t.strikes);emit(t.k==='rail'?'bow':t.k,t.x,.68)
  }
  if(state.wall>w.hp&&(w.hp<=0||s.t>=(state.bite||0))){
   emit(w.hp>0?'hit':'crack',w.x,w.hp>0?.43:1);state.bite=s.t+.41
  }
  state.wall=w.hp
  if(s.stats.killed>state.kills){emit('scatter',0,.48);state.kills=s.stats.killed}
  if(s.t>state.step){
   const walker=s.enemies.find(e=>e.hp&&!e.air&&!e.flight&&!e.stun&&!e.held&&!e.support&&e.momentum>.18)
   if(walker){emit('step',walker.x,.45);state.step=s.t+.31}
  }
  for(const f of s.fx)if(f.age===0){
   if(f.kind==='heroFX'){
    const name=magic[f.type]
    if(name)emit(name,f.x,name==='meteor'?.93:.83)
    if(f.type==='basic')emit(({guard:'bash',ranger:'bow',smith:'gear',shade:'cut'})[h.role]||'mark',f.x,.26)
   }else if(fxSound[f.kind])emit(fxSound[f.kind],f.x)
  }
 }
 function frame(s,live){
  if(!s.pile)return
  if(state?.s&&state.s!==s){hush();state=null}
  if(!live||!volume()){
   if(playing)hush()
   return
  }
  init()
  if(!ctx)return
  if(!playing||!state){
   state={s,kills:s.stats.killed,shots:new WeakMap(s.towers.map(t=>[t,t.strikes])),wall:Bridge.on(s,'wall').hp,step:s.t}
  }
  playing=true
  if(duck&&ctx.currentTime>=duck){duck=0;levels()}
  if(!wind&&settings.air)wind=emit('wind',0,.7)
 }
 function audition(id){
  wakeAudio();init()
  if(!ctx)return
  stop(preview);preview=emit(id,0,.9,true)
 }
 function change(k,v){
  if(!Object.hasOwn(settings,k))return
  settings[k]=k==='mute'?!!v:clamp(Number(v),0,100)
  try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
  if(!volume())hush()
  levels()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();levels()})
 return {init,settings,labels,change,frame,tick,hush,audition,output:()=>limiter,active:()=>voices.size}
})()
