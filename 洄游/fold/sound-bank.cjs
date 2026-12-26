'use strict'
// Embed canonical WAV masters as PCM. Decode each sound only on first use,
// without a server, a media element, or async decoding on the attack frame.
const fs=require('node:fs'),path=require('node:path')
module.exports=function pack(js){
 const dir=path.join(__dirname,'src/bridge/sfx')
 const bank={}
 for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.wav')).sort()){
  const wav=fs.readFileSync(path.join(dir,file))
  if(wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,16)!=='WAVEfmt '||
   wav.readUInt16LE(20)!==1||wav.readUInt16LE(22)!==1||wav.readUInt32LE(24)!==24000||
   wav.readUInt16LE(34)!==16||wav.toString('ascii',36,40)!=='data'||wav.readUInt32LE(40)!==wav.length-44)
   throw Error('Expected canonical mono PCM16 24 kHz WAV: '+file)
  bank[path.basename(file,'.wav')]=wav.toString('base64',44)
 }
 if(!js.includes('LAB_AUDIO_BANK'))throw Error('Missing sound bank entry')
 return js.replace('LAB_AUDIO_BANK',()=>JSON.stringify(bank,null,1))
}
