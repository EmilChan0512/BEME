'use strict'
// node test/crossing-sound.cjs · no speakers, browser, timers or generated HTML.
const assert=require('node:assert/strict')
const {Crossing,dt}=require('../story/build.cjs').simulation()
const code=require('../story/sound.js')
const bank=JSON.parse(require('../sound-bank.cjs')('LAB_AUDIO_BANK'))
const names=new Map(Object.entries(bank).map(([id,pcm])=>[pcm,id]))
const make=Function('document','localStorage','slot','audioContext','wakeAudio','Crossing','project','W','clamp','atob',
 code+'\nreturn Chimes')
const storage=new Map()
function mixer(noAudio=false){
 const played=[],pending=new Set(),decoded=new Set()
 const node=()=>({connect(to){this.to=to},disconnect(){}})
 const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(){}})
 let next
 const ctx={
  currentTime:0,state:'running',destination:node(),
  createDynamicsCompressor:()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}}),
  createGain:()=>({...node(),gain:param()}),
  createStereoPanner:()=>({...node(),pan:param()}),
  createBuffer(channels,length,rate){
   assert.equal(channels,1);assert.equal(rate,24000);assert(length>1000)
   assert(next&&!decoded.has(next),next+' must only be decoded once')
   decoded.add(next)
   const data=new Float32Array(length)
   return {id:next,duration:length/rate,getChannelData:()=>data}
  },
  createBufferSource:()=>({...node(),playbackRate:param(),
   start(at){
    this.at=at;this.end=this.loop?Infinity:at+this.buffer.duration/this.playbackRate.value
    assert(at>=ctx.currentTime&&Number.isFinite(this.playbackRate.value)&&this.playbackRate.value>0)
    assert(Math.abs(this.to.to.pan.value)<=.67)
    assert(this.to.gain.value>0||this.loop)
    this.id=this.buffer.id
    pending.add(this);played.push(this)
   },
   stop(at){this.end=at;this.stopped=true}
  })
 }
 function advance(t){
  ctx.currentTime+=t
  for(const src of pending)if(src.end<=ctx.currentTime){src.onended();pending.delete(src)}
 }
 const doc={hidden:false,addEventListener(k,f){this[k]=f}}
 const audio=make(doc,{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  {settings:{muted:false}},noAudio?null:ctx,()=>{},Crossing,x=>[500-x*80,0],1000,
  (v,lo,hi)=>Math.max(lo,Math.min(v,hi)),pcm=>{next=names.get(pcm);return atob(pcm)})
 return {audio,advance,doc,played,all:id=>played.filter(p=>p.id===id)}
}

const {audio,advance,doc,played,all}=mixer()
audio.audition('flip')
assert.deepEqual(all('flip').map(f=>Math.round(f.at*1000)),[80,200,320])
assert.deepEqual(all('flip').map(f=>f.to.to.pan.value),[-.34,0,.34])
advance(.1)
audio.audition('pick',2)
assert(all('flip').every(f=>f.stopped),'a fast pick cancels pending card sounds')
assert.equal(all('pick')[0].to.to.pan.value,.34)
audio.change('mute',true)
assert.equal(audio.active(),0)
assert(played.every(f=>f.stopped))
assert.deepEqual([...storage.keys()],['fold.crossing.v1.mix'])
assert(mixer().audio.settings.mute)
audio.change('mute',false)
for(const id of ['equip','ready','pause','start','win','loss','boss','mark','tap']){
 const n=played.length
 audio.audition(id,{x:10,y:1})
 assert(played.length>n,id)
}
assert.equal(all('place')[0].to.to.pan.value,-.67)
doc.hidden=true;doc.visibilitychange()
audio.audition('flip')
assert.equal(audio.active(),0)
doc.hidden=false;doc.visibilitychange()
for(let i=0;i<60;i++)audio.audition('tap')
assert.equal(audio.active(),16)
advance(4)
assert.equal(audio.active(),0)
assert(!mixer().audio.settings.mute)
const silent=mixer(true).audio
silent.audition('win');silent.frame(Crossing.prepare(Crossing.fresh()),true);silent.hush()
assert.equal(silent.active(),0)

function battle(wave,speed){
 const {audio,advance,all,played}=mixer()
 const r={...Crossing.fresh(),wave},s=Crossing.prepare(r)
 assert(Crossing.begin(s,r))
 let peak=0
 while(s.phase==='fight'&&s.t<90){
  audio.frame(s,true,speed)
  if(Crossing.ready(s))Crossing.cast(s)
  Crossing.tick(s);audio.tick(s);advance(dt/speed)
  peak=Math.max(peak,audio.active())
 }
 assert.notEqual(s.phase,'fight')
 assert(peak>1&&peak<=16)
 assert.equal(all('wind').length,1)
 assert.equal(all('bell').length,wave===2?1:0,'boss signal')
 const casts=s.stats.heroCasts.nova
 assert(casts>=1)
 for(const id of ['focus','charge','nova'])assert.equal(all(id).length,casts,id)
 for(const id of ['bow','mortar','blast','spark','prism','meteor','vortex'])assert(all(id).length,id)
 for(const src of played){
  const peak=src.buffer.getChannelData(0).reduce((m,v)=>Math.max(m,Math.abs(v)),0)
  assert(peak>.03&&peak<1,src.id)
 }
 audio.frame(s,false);assert.equal(audio.active(),0)
 return {peak,rate:all('charge')[0].playbackRate.value}
}
const first=battle(0,1),last=battle(2,2)
assert(last.rate>first.rate)
console.log('Star Crossing effects: wave 1 and 3, peak voices',first.peak,last.peak,'· cues, pan, mute, visibility, no audio ✓')

// Optional --render uses Chromium's actual Web Audio graph without touching
// the system sound output. Check that even the tail of a delayed cue is muted.
if(process.argv.includes('--render')){
 const {launch}=require('./browser.cjs')
 launch(async({p})=>{
  const levels=await p.evaluate(async source=>{
   const ctx=new OfflineAudioContext(2,48000,48000)
   const create=Function('audioContext','wakeAudio','slot','clamp',source+'\nreturn Chimes')
   const mix=create(ctx,()=>{},{settings:{muted:false}},(v,a,b)=>Math.max(a,Math.min(v,b)))
   mix.audition('flip')
   const choose=ctx.suspend(.39),mute=ctx.suspend(.58),done=ctx.startRendering()
   await choose;mix.audition('pick',2);await ctx.resume()
   await mute;mix.change('mute',true);await ctx.resume()
   const rendered=await done
   return [0,1].map(i=>{
    const data=rendered.getChannelData(i)
    const peak=arr=>arr.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
    return [peak(data),peak(data.subarray(34000))]
   })
  },code)
  for(const [peak,tail] of levels){assert(peak>.01&&peak<1);assert.equal(tail,0)}
  console.log('Offline Web Audio: [peak, after mute]',levels)
 }).catch(e=>{console.error(e);process.exitCode=1})
}
