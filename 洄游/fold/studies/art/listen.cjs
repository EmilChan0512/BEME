'use strict'
// Record the lab effects bus in Chromium without recording a microphone or desktop.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('../../test/browser.cjs')
const url=pathToFileURL(path.resolve(__dirname,'../../../折阵·断桥-美术试作.html')).href
const out=makeOutput('listen');console.log(out)
launch(async({p,tap})=>{
 await p.goto(url)
 await p.waitForFunction(()=>stage.hero.role==='mage')
 await p.locator('[data-studio=sound]').click()
 await tap('labRate');await tap('labRate');await tap('labRate')
 const sr=await p.evaluate(()=>{
  const node=audioContext.createScriptProcessor(2048,2,1)
  window.pcm=[]
  node.onaudioprocess=e=>{
   const a=e.inputBuffer.getChannelData(0),b=e.inputBuffer.getChannelData(1)
   for(let i=0;i<a.length;i++)pcm.push(Math.round(16383*(a[i]+b[i])))
  }
  Chimes.output().connect(node);node.connect(audioContext.destination)
  return audioContext.sampleRate
 })
 await tap('labRun')
 await p.waitForFunction(()=>stage.t>=6,null,{timeout:14000})
 await tap('labPause')
 const a=await p.evaluate(()=>pcm.slice())
 const samples=Buffer.from(Int16Array.from(a).buffer)
 const wav=Buffer.alloc(44)
 wav.write('RIFF');wav.writeUInt32LE(samples.length+36,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
 wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples.length,40)
 fs.writeFileSync(path.join(out,'demo.wav'),Buffer.concat([wav,samples]))
 console.log('RMS per second',Array.from({length:6},(_,i)=>Math.round(Math.sqrt(a.slice(i*sr,(i+1)*sr).reduce((s,x)=>s+x*x,0)/sr))))
}).catch(e=>{console.error(e);process.exitCode=1})
