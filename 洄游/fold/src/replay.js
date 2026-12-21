'use strict'

// One in-memory wave. A checkpoint, changes to the pilot's destination and the exact
// tick of each release are sufficient. No pixels, wall clock times or DOM are recorded.
function openTape(s){
  const {x,y}=s.hero
  return {start:s.checkpoint,frames:0,commands:[],manual:false,x,y}
}
function commandRelease(s,tape,i,aim=null){
  if(!release(s,i,aim))return false
  if(tape)tape.commands.push({at:tape.frames,i,aim:aim?{x:aim.x,y:aim.y}:null})
  return true
}
function captureStep(s,tape){
  if(!tape||s.phase!=='fight')return tick(s)
  const h=s.hero
  if(h.manual!==tape.manual||h.tx!==tape.x||h.ty!==tape.y){
    tape.commands.push({at:tape.frames,manual:h.manual,x:h.tx,y:h.ty})
    tape.manual=h.manual
    tape.x=h.tx;tape.y=h.ty
  }
  tick(s)
  tape.frames++
}
function openReplay(tape){
  const s=deserialize(tape.start)
  if(!s||!begin(s))throw Error('回放缺少开战记录')
  s.sounds=[]
  return {s,frame:0,next:0,tape}
}
function seekReplay(v,frame){
  const target=clamp(Math.round(frame)||0,0,v.tape.frames)
  if(target<v.frame)Object.assign(v,openReplay(v.tape))
  const {s,tape}=v
  while(v.frame<target){
    // Long seeks only need the last second of particles.
    s.silent=target-v.frame>65
    while(tape.commands[v.next]?.at===v.frame){
      const c=tape.commands[v.next++]
      if(c.i!=null)release(s,c.i,c.aim)
      else guide(s,c.manual?c.x:null,c.manual?c.y:null)
    }
    tick(s)
    v.frame++
  }
  s.silent=false
  s.sounds=[]
  return s
}
