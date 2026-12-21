'use strict'

// Original synthesized percussion and plucked tones. No third-party audio files.
const hz=n=>440*Math.pow(2,(n-69)/12)
function synth(context) {
  const fx=context.createGain(),music=context.createGain(),master=context.createGain()
  const limiter=context.createDynamicsCompressor()
  limiter.threshold.value=-14
  limiter.knee.value=14
  limiter.ratio.value=6
  fx.connect(master);music.connect(master);master.connect(limiter);limiter.connect(context.destination)
  fx.gain.value=music.gain.value=0
  const noise=context.createBuffer(1,Math.floor(context.sampleRate*.5),context.sampleRate)
  const samples=noise.getChannelData(0)
  const r=seeded(35069)
  for(let i=0;i<samples.length;i++)samples[i]=r()*2-1
  function tone(at,from,to,life,vol,kind='sine',bus=fx,attack=.006){
    const source=context.createOscillator(),env=context.createGain()
    source.type=kind
    source.frequency.setValueAtTime(from,at)
    source.frequency.exponentialRampToValueAtTime(to,at+life)
    env.gain.setValueAtTime(.00001,at)
    env.gain.exponentialRampToValueAtTime(vol,at+attack)
    env.gain.exponentialRampToValueAtTime(.00001,at+life)
    source.connect(env);env.connect(bus);source.start(at);source.stop(at+life+.015)
  }
  function hiss(at,cutoff,life,vol,bus=fx){
    const player=context.createBufferSource(),filter=context.createBiquadFilter(),env=context.createGain()
    player.buffer=noise;filter.type='bandpass';filter.frequency.value=cutoff;filter.Q.value=1.1
    env.gain.setValueAtTime(vol,at);env.gain.exponentialRampToValueAtTime(.00002,at+life)
    player.connect(filter);filter.connect(env);env.connect(bus)
    player.start(at);player.stop(at+life)
  }
  function glass(at,midi,volume,length,bus=fx){
    const f=hz(midi)
    tone(at,f,f*.999,length,volume,'sine',bus,.014)
    tone(at,f*2.01,f*2,length*.54,volume*.22,'sine',bus)
    tone(at,f*3.98,f*3.95,length*.24,volume*.056,'sine',bus)
  }
  const last={}
  const tunes={
    buy:[67,74],go:[50,57,62],win:[69,74,78],night:[62,69,73,78],
    won:[50,57,62,66,69,74,81],lost:[61,57,52,49],charge:[76,81],gift:[69,73,78,85],
    husk:[62,70,81],open:[74,81],catch:[86],guide:[71]
  }
  function play(key,at=context.currentTime){
    const gap=({hit:.083,break:.178,tap:.079,catch:.18,guide:.11,alarm:.74,saw:.18,bell:.3})[key]||.042
    if(at-(last[key]??-1)<gap)return
    last[key]=at
    if(tunes[key]){
      const ending=key==='won'||key==='lost'
      const soft=['catch','guide','open'].includes(key)
      tunes[key].forEach((n,i)=>glass(at+i*(ending?.16:.073),n,soft?.049:.145,ending?1.95:soft?.29:.825))
      return
    }
    switch(key){
      case 'ui':tone(at,798,623,.065,.061);break
      case 'saw':hiss(at,3200,.26,.092);tone(at,172,397,.238,.068,'triangle');break
      case 'tap':hiss(at,3700,.061,.061);tone(at,974,340,.081,.035,'triangle');break
      case 'hit':tone(at,383,124,.104,.071);hiss(at,1250,.111,.056);break
      case 'break':hiss(at,712,.26,.25);tone(at,136,43,.268,.226);glass(at+.035,74,.043,.37);break
      case 'bell':tone(at,333,291,.73,.126);tone(at,97,64,.55,.186);break
      case 'alarm':tone(at,164,87,.69,.148,'triangle');glass(at+.16,51,.154,.79);break
      case 'thump':tone(at,147,51,.35,.262);hiss(at,465,.22,.21);break
      case 'hurt':tone(at,186,46,.41,.205,'triangle');tone(at,83,44,.55,.222);break
      case 'launch':hiss(at,1442,.4,.393);tone(at,197,568,.21,.19,'triangle');break
      case 'collapse':hiss(at,437,.47,.51);tone(at,114,35,1,.291);break
    }
  }
  let next=0,beat=0
  const chords=[
    [38,50,57,62,66,69,76],[33,45,52,61,64,69,73],[35,47,54,62,66,71,78],[31,43,50,59,62,69,74],
    [35,47,54,61,66,69,74],[30,42,49,57,61,66,73],[31,43,50,59,64,69,74],[33,45,52,59,64,69,76]
  ]
  function score(fight,pressure,day,now=context.currentTime){
    const step=60/(pressure?112:fight?93:77)/2
    if(next<now-.65||!next)next=now+.04
    while(next<now+.125){
      const bar=Math.floor(beat/8),j=beat%8,chord=chords[(bar+Math.max(0,day-1))%8]
      if(j===0){
        tone(next,hz(chord[0]),hz(chord[0]),step*9,.245,'sine',music,.048)
        tone(next,hz(chord[2]),hz(chord[2]),step*10,.086,'triangle',music,.17)
      }
      if(j===0||j===3||j===5||j===6&&bar%2===0||fight&&j===2){
        const note=j===0?3:j===3?5:j===5?4:j===2?2:6
        glass(next,chord[note]+(bar%8>5&&j===3?12:0),j===0?.169:.104,step*4.1,music)
      }
      if(fight){
        if(j===0||j===4||pressure&&j%2===0)tone(next,123,46,.27,.248,'sine',music)
        if(j%2===1)hiss(next,6400,.092,.062,music)
        if(j===4||pressure&&j===7)hiss(next,1088,.163,.122,music)
      }
      beat++;next+=step
    }
  }
  function levels(settings,hidden=false){
    const m=hidden||settings.muted
    const at=context.currentTime
    fx.gain.setTargetAtTime(m?0:settings.volume/100,at,.025)
    music.gain.setTargetAtTime(m?0:settings.music/100,at,.076)
  }
  return {play,score,levels}
}
let audioEngine=null,audioContext=null
function wakeAudio(){
  if(!window.AudioContext||slot.settings.muted)return
  try{
    if(!audioEngine){
      audioContext=new AudioContext()
      audioEngine=synth(audioContext)
      audioEngine.levels(slot.settings)
    }
    if(audioContext.state==='suspended')audioContext.resume().catch(()=>{})
  }catch{audioEngine=null}
}
function playSound(name){
  if(audioEngine&&!slot.settings.muted&&slot.settings.volume)audioEngine.play(name)
}
function soundtrack(s){
  if(!audioEngine||slot.settings.muted||document.hidden)return
  const fight=ui.screen==='field'&&s.phase==='fight'&&!frozen()
  if(slot.settings.music)audioEngine.score(fight,fight&&s.info.final,s.info.day)
  for(const key of s.sounds)playSound(key)
  s.sounds.length=0
}
