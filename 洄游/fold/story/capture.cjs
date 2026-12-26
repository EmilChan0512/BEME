'use strict'
// Local Chrome and Playwright. Uses AVFoundation on macOS, FFmpeg elsewhere.
// FOLD_CAPTURE selects the built HTML. FOLD_FFMPEG accepts an executable path.
//   node story/capture.cjs             1280 × 720, 30 fps, H.264 + game effects
//   node story/capture.cjs --stills    inspect the cuts without encoding
// QA_OUTPUT selects an existing parent directory for the new, unique take.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn,execFileSync}=require('node:child_process')
const {once}=require('node:events')
const {pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('../test/browser.cjs')
const source=path.resolve(process.env.FOLD_CAPTURE||path.join(__dirname,'../../折阵·星环渡.html'))
const url=pathToFileURL(source).href+'#intro'
const ffmpeg=process.env.FOLD_FFMPEG||(process.platform==='darwin'?null:'ffmpeg')
const width=1280,height=720,fps=30,stills=process.argv.includes('--stills')
const out=makeOutput('crossing-reel'),file=path.join(out,'frames.mp4')
const mix=path.join(out,'effects.wav'),final=path.join(out,'星环渡.mp4')
const compiler=['-module-cache-path',path.join(os.tmpdir(),'fold-crossing-swift-cache')]
console.log(out)

// Advance the game's RAF, UI timers and native animations on the same
// timeline, independently of how long rendering each frame actually takes.
function installClock(){
 let seed=17,ms=100,next
 // Render only the game's own sound bus. Keep the clock running during
 // cuts, then join the same sample ranges as the retained video frames.
 const hz=24000,fx=new OfflineAudioContext(2,hz*100,hz)
 const cues=[],samples=hz/30
 let rendering
 window.AudioContext=function(){
  return new Proxy(fx,{get(o,key){
   if(key==='state')return 'running'
   const v=o[key]
   return typeof v==='function'?v.bind(o):v
  }})
 }
 window.finishMix=async()=>{
  fx.resume()
  const b=await rendering
  const bytes=new Int16Array(cues.length*samples*2)
  const channels=[b.getChannelData(0),b.getChannelData(1)]
  for(let i=0;i<cues.length;i++){
   const start=cues[i]
   const cutIn=!i||cues[i-1]+samples!==start
   const cutOut=i===cues.length-1||start+samples!==cues[i+1]
   for(let j=0;j<samples;j++){
    const fade=Math.min(1,cutIn?j/420:1,cutOut?(samples-1-j)/420:1)
    for(let c=0;c<2;c++){
     const x=channels[c][start+j]*fade
     bytes[2*(i*samples+j)+c]=Math.round(Math.min(1,Math.max(-1,x))*32767)
    }
   }
  }
  const u8=new Uint8Array(bytes.buffer)
  let text=''
  for(let n=0;n<u8.length;n+=16384)text+=String.fromCharCode(...u8.subarray(n,n+16384))
  return btoa(text)
 }
 const born=new WeakMap(),timers=[]
 Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 window.requestAnimationFrame=f=>{next=f;return 1}
 window.setTimeout=(f,delay)=>timers.push({f,at:ms+delay})
 window.reelStep=async(delta,keep)=>{
  if(!rendering)document.getElementById('sound').click()
  if(keep)cues.push(Math.round(ms*hz/1000))
  ms+=delta
  for(const timer of timers.slice())if(timer.at<=ms){
   timers.splice(timers.indexOf(timer),1)
   timer.f()
  }
  next(ms)
  const suspend=fx.suspend(ms/1000)
  if(!rendering)rendering=fx.startRendering()
  else fx.resume()
  await suspend
  for(const a of document.getAnimations()){
   if(!born.has(a))born.set(a,ms)
   a.currentTime=ms-born.get(a)
  }
  return {t:stage.t,phase:stage.phase,ready:Crossing.ready(stage),left:stage.queue.length+stage.enemies.length}
 }
}

launch(async({p,c,pos})=>{
 const dev=await c.newCDPSession(p)
 await dev.send('Animation.enable')
 await dev.send('Animation.setPlaybackRate',{playbackRate:0})
 await p.addInitScript(installClock)
 await p.goto(url)
 await p.evaluate(()=>document.fonts.ready)
 let encoder,closed,failed
 if(!stills){
  const args=ffmpeg?['-v','error','-f','image2pipe','-framerate',fps,'-vcodec','mjpeg','-i','pipe:0',
    '-c:v','libx264','-crf','20','-preset','medium','-maxrate','5500k','-bufsize','8500k','-pix_fmt','yuv420p',file]:
   [...compiler,path.join(__dirname,'capture.swift'),file,width,height,fps]
  encoder=spawn(ffmpeg||'/usr/bin/swift',args,{stdio:['pipe','inherit','inherit']})
  await once(encoder,'spawn')
  encoder.stdin.on('error',e=>{failed=e})
  closed=once(encoder,'close')
 }
 let number=0,shot='',state=await p.evaluate(()=>reelStep(0))
 const tick=async(ms=1000/fps,keep=false)=>{state=await p.evaluate(([ms,keep])=>reelStep(ms,keep),[ms,keep])}
 const label=name=>{shot=name;console.log((number/fps).toFixed(2),name)}
 const frame=async()=>{
  await tick(1000/fps,true)
  const i=number++
  if(stills&&i%10)return
  const {data}=await dev.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true})
  const image=Buffer.from(data,'base64')
  if(stills)return fs.writeFileSync(path.join(out,String(i).padStart(4,'0')+'-'+shot+'.jpg'),image)
  if(failed)throw failed
  if(!ffmpeg){
   const header=Buffer.alloc(4)
   header.writeUInt32BE(image.length)
   encoder.stdin.write(header)
  }
  if(!encoder.stdin.write(image))await once(encoder.stdin,'drain')
 }
 const hold=async seconds=>{for(let i=0;i<Math.round(seconds*fps);i++)await frame()}
 const center=selector=>p.evaluate(selector=>{
  const b=document.querySelector(selector).getBoundingClientRect()
  if(!b.width||!b.height)throw Error('Cannot see '+selector)
  return [b.x+b.width/2,b.y+b.height/2]
 },selector)
 const click=async selector=>p.mouse.click(...await center(selector))
 const drag=async(selector,to)=>{
  const from=await center(selector)
  await p.mouse.move(...from)
  await p.mouse.down()
  for(let j=1;j<=21;j++){
   const t=j/21,f=t*t*(3-2*t)
   await p.mouse.move(from[0]+(to[0]-from[0])*f,from[1]+(to[1]-from[1])*f-40*Math.sin(t*Math.PI))
   await frame()
  }
  await hold(.23)
  await p.mouse.up()
 }
 // Out-of-shot time uses the real battle loop and the same quick-cast
 // button as the recorded sections. No state or unearned items are injected.
 const skipTo=async(t,cast=false)=>{
  for(let i=0;state.phase==='fight'&&state.t<t;i++){
   assert(i<600,'battle did not advance')
   if(cast&&state.ready)await click('#launch')
   await tick(100)
  }
 }
 const launchWave=async()=>{
  await click('#launch')
  await tick()
  assert.equal(state.phase,'fight')
 }
 const claim=async(id,record)=>{
  for(let n=0;!(await p.locator('#rewards').isVisible());n++){
   assert(n<30,'missing reward after wave')
   if(record)await frame()
   else await tick(100)
  }
  const preferred='#hand [data-id="'+id+'"]'
  const selector=await p.$(preferred)?preferred:'#hand .deal:nth-child(2) button'
  if(record){
   await hold(1.2)
   await p.mouse.move(...await center(selector))
   await hold(.36)
  }else for(let i=0;i<10;i++)await tick(100)
  await click(selector)
  if(record)await hold(1.82)
  else for(let i=0;i<13;i++)await tick(100)
  assert.equal(state.phase,'plan')
 }
 try{
  await skipTo(4.7)
  label('opening')
  await hold(6.2)
  label('title')
  await hold(1.9)
  await click('#enter')
  label('arrival')
  await hold(2.1)
  label('deploy')
  await drag('#rail',await p.evaluate(()=>screenPt(stage.field.pads[3])))
  assert.equal(await p.evaluate(()=>stage.lab.tiles.rail),3)
  await hold(.52)
  await launchWave()
  await hold(.9)
  await skipTo(4.22)
  label('starfall')
  assert(state.ready)
  await drag('#launch',await pos(-4,5))
  await hold(2.3)
  assert.equal(await p.evaluate(()=>stage.stats.heroCasts.nova),1)
  await skipTo(14,true)
  while(state.phase==='fight'&&state.t<21)await frame()
  assert.equal(state.phase,'won')
  label('relic')
  await claim('sand',true)
  await launchWave()
  await skipTo(4.1)
  label('wings')
  await click('#launch')
  await hold(2.7)
  await skipTo(60,true)
  assert.equal(state.phase,'won')
  await claim('tome',false)
  await launchWave()
  await skipTo(10.5,true)
  label('crown')
  let tracked=false
  while(state.phase==='fight'&&state.t<36){
   if(state.ready)await click('#launch')
   if(state.t>14&&state.t<19.5)await skipTo(19.5,true)
   // Zoom and pan the in-game lens around the actual boss. Its arrival
   // and defeat depend on the live simulation, not a preloaded replay.
   const seen=await p.evaluate(()=>{
    const e=stage.enemies.find(o=>o.k==='crown')
    if(!e)return false
    const [x,y]=screenPt(e,1)
    const k=clamp((stage.t-10.6)/1.4),ease=k*k*(3-2*k)
    Lens.change((1+ease*.82)/Lens.zoom(),x,y,(W*.45-x)*ease,(H*.46-y)*ease)
    return true
   })
   tracked||=seen
   await frame()
  }
  assert(tracked&&state.phase==='won','expected a successful last stand')
  label('victory')
  await hold(2.58)
  const seconds=number/fps
  console.log(seconds.toFixed(2)+' s')
  assert(seconds>=25&&seconds<=40)
  const pcm=Buffer.from(await p.evaluate(()=>finishMix()),'base64')
  assert.equal(pcm.length,number*800*4)
  const header=Buffer.alloc(44)
  header.write('RIFF');header.writeUInt32LE(pcm.length+36,4);header.write('WAVEfmt ',8)
  header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22)
  header.writeUInt32LE(24000,24);header.writeUInt32LE(96000,28);header.writeUInt16LE(4,32)
  header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(pcm.length,40)
  let peak=0,energy=0
  for(let i=0;i<pcm.length;i+=2){
   const sample=pcm.readInt16LE(i)/32768
   peak=Math.max(peak,Math.abs(sample));energy+=sample*sample
  }
  console.log('peak',peak,'RMS',Math.sqrt(energy*2/pcm.length))
  assert(peak>.05)
  fs.writeFileSync(mix,Buffer.concat([header,pcm]))
  if(encoder){
   encoder.stdin.end(ffmpeg?undefined:Buffer.alloc(4))
   const [code]=await closed
   assert.equal(code,0,'Video encoding failed')
   if(ffmpeg)execFileSync(ffmpeg,['-v','error','-i',file,'-i',mix,'-c:v','copy','-c:a','aac',
    '-b:a','160k','-movflags','+faststart','-shortest',final],{stdio:'inherit'})
   else execFileSync('/usr/bin/swift',[...compiler,path.join(__dirname,'mix.swift'),file,mix,final],{stdio:'inherit'})
   console.log(final)
  }
 }finally{
  if(encoder&&!encoder.stdin.writableEnded)encoder.kill()
 }
},{viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'}).catch(e=>{console.error(e);process.exitCode=1})
