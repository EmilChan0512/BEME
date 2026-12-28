'use strict'
// All frame numbers are simulation ticks, not animation frames. Commands at
// frame n apply after that tick and before n+1, in recorded order.
const TrialRun = (() => {
  const K = TrialKit
  const limit = Math.round(180/dt), maxInputs = 2048
  const watch = new WeakMap()
  const liveKeys = Object.keys(K.controls).filter(id=>![
    'count','spacing','every','hp','speed','wallHP','railDelay','mortarDelay',
  ].includes(id))
  const shape = (o,keys) => !!o && typeof o==='object' && !Array.isArray(o) &&
    Object.keys(o).length===keys.length && keys.every(k=>Object.hasOwn(o,k))
  function record(r,type,data={}) {
    const item = {frame:r.frame,type,...data}
    r.events.push(item)
    return item
  }

  // Observe only states created by this assembly. Original functions still
  // perform every hit, release, collision and status change. No instrumentation
  // from this file is loaded by the campaign, demo or original range.
  function observe(owner,key,handler) {
    const previous = owner[key]
    owner[key] = function(s,...args) {
      const r = watch.get(s)
      if (!r) return previous(s,...args)
      return handler(r,()=>previous(s,...args),...args)
    }
  }
  function context(r,fn,source) {
    const old = r.source
    r.source = source
    try { return fn() } finally { r.source = old }
  }
  function cast(r,manual) {
    record(r,'cast',{manual,rune:r.s.lab.rune,targets:r.s.seal.group.map(e=>e.id)})
  }
  function drop(r,before,manual) {
    const count = r.s.stats.drops-before
    if (count) record(r,'drop',{count,manual})
  }
  observe(Magic,'tick',(r,fn)=>{
    const {seal,stats,t} = r.s
    if (seal.until && t>=seal.until) {
      const ids = seal.group.filter(e=>e.hp && e.iced).map(e=>e.id)
      if (ids.length) record(r,'thaw',{targets:ids})
    }
    const n = stats.casts, drops = stats.drops
    const result = fn()
    drop(r,drops,false)
    if (stats.casts>n) cast(r,false)
    return result
  })
  observe(Magic,'hit',(r,fn,e,damage,source)=>{
    const frozen = e.iced
    const result = fn()
    if (frozen && !e.iced) {
      const from = source || r.source || (r.blast===e ? 'mortar' : 'other')
      record(r,'crack',{id:e.id,source:from,damage})
    }
    return result
  })
  // The current kit uses instant rail fire. Record the aiming choice at
  // launch, before armor, ice and deflection. Its power is not damage dealt.
  observe(Dynamics,'directedHit',(r,fn,t,e,power)=>{
    if (r.plan.parts.includes('flare') && t.k==='rail' && e.hp && !t.spec.velocity &&
      (e.air || e.flight || Math.abs(t.z-e.z)>=.3) && power===t.spec.aimed) {
      record(r,'aimed',{id:e.id,power})
    }
    return fn()
  })
  observe(Dynamics,'blast',(r,fn,q,e)=>{
    r.blast = e
    // A shell already in flight keeps its launch radius through live edits.
    if (r.plan.parts.includes('shock')) {
      const distance=dist(q,e), radius=q.radius, base=radius-K.parts.shock.gain
      if (distance>base && distance<=radius) record(r,'fringe',{id:e.id,distance,radius,base})
    }
    return fn()
  })
  observe(Bridge,'hurt',(r,fn,e,power,t,source)=>{
    const kind = r.source==='sticky' ? 'sticky' : t?.k
    return context(r,fn,source || kind || 'collision')
  })
  observe(Branches,'arrow',(r,fn,t,e)=>{
    const pinned = r.s.stats.anchor
    const protectedIce = fn()
    if (r.s.stats.anchor>pinned) record(r,protectedIce?'protect':'pin',{id:e.id})
    return protectedIce
  })
  observe(Branches,'plant',(r,fn,q)=>{
    const n = r.s.stats.planted
    const result = fn()
    if (r.s.stats.planted>n) {
      r.bombs.add(q.host)
      record(r,'plant',{id:q.host.id})
    }
    return result
  })
  observe(Dynamics,'ram',(r,fn,e)=>{
    const n = r.s.stats.rams
    const result = context(r,fn,'wall')
    if (r.s.stats.rams>n) record(r,'ram',{id:e.id,wall:Bridge.on(r.s,'wall').hp})
    return result
  })
  observe(Branches,'trigger',(r,fn,e)=>{
    const n = r.s.trial.charges.length
    const result = fn()
    if (r.s.trial.charges.length>n) {
      r.bombs.delete(e)
      const event = record(r,'trigger',{id:e.id,source:r.source==='wall'?'wall':'land'})
      if (event.source!=='wall') r.flight = {event,catches:r.s.stats.catches}
    }
    return result
  })
  // Each enemy completes its motion before the next one moves. Attribute a
  // leak here to preserve both identities when two foes cross on one tick.
  observe(Dynamics,'after',(r,fn,e)=>{
    const {stats} = r.s
    if (r.plan.wave==='salvage' && e.heavy && e.x>=0 && !r.crossed.has(e.id)) {
      r.crossed.add(e.id)
      record(r,'heavy',{id:e.id,x:e.x})
    }
    if (r.flight?.event.id===e.id) {
      if (r.flight.catches<stats.catches) r.flight.event.source = 'wallAir'
      r.flight = null
    }
    if (stats.leaks>r.damage) {
      record(r,'leak',{id:e.id,kind:e.k,air:e.air,amount:stats.leaks-r.damage})
      r.damage = stats.leaks
      if (e.air) r.airEscaped++
      if (r.bombs.delete(e)) record(r,'lostBomb',{id:e.id,reason:'escaped'})
    }
    return fn()
  })
  observe(Branches,'root',(r,fn,e)=>{
    if (r.bombs.delete(e)) record(r,'lostBomb',{id:e.id,reason:e.bomb?'killed':'expired'})
    return fn()
  })
  observe(Branches,'ram',(r,fn,e)=>{
    const n = r.s.stats.spring
    const result = fn()
    if (r.s.stats.spring>n) record(r,'spring',{id:e.id,velocity:e.skid,wall:Bridge.on(r.s,'wall').hp})
    return result
  })
  observe(Branches,'finish',(r,fn)=>{
    const {stats} = r.s
    const n = stats.trapHits, spent = stats.spent, hp = stats.patchHP, tether = stats.tether
    const pullbacks=stats.pullbacks
    const busy = r.s.lab.branches.well==='magnet' && stats.scrap>=Bridge.on(r.s,'well').spec.per
      ? r.s.enemies.filter(e=>e.magnetUntil>r.s.t) : []
    const result = context(r,fn,'sticky')
    if (stats.trapHits>n) record(r,'blast',{hits:stats.trapHits-n})
    if (stats.tether>tether) {
      const {u,v} = r.s.trial.snap
      record(r,'tether',{targets:[u.id,v.id]})
    }
    if (stats.pullbacks>pullbacks) {
      const {u,v,x}=r.s.trial.snap
      record(r,'pullback',{id:u.id,other:v.id,from:x,to:u.x})
    }
    if (stats.spent>spent) {
      const change = {spent:stats.spent-spent,left:stats.scrap}
      if (stats.patchHP>hp) record(r,'forge',{...change,amount:stats.patchHP-hp,wall:Bridge.on(r.s,'wall').hp})
      else {
        const e = r.s.enemies.find(e=>e.magnetUntil>r.s.t && !busy.includes(e))
        record(r,'magnet',{...change,id:e?.id,x:e?.x})
      }
    }
    return result
  })

  const coreValid = n=>Number.isInteger(n) && n>0 && n<=999
  function create(plan,core=null) {
    const c = K.config(plan)
    if (core!==null && !coreValid(core)) throw Error('星核耐久无效')
    if (!Lab.valid(c)) throw Error('战斗配置无效')
    const s = Lab.create(c)
    if (core!==null) s.hp = core
    Bridge.start(s)
    const r = {plan:structuredClone(plan),s,core,frame:0,inputs:[],events:[],crossed:new Set(),
      held:{rail:false,mortar:false},bombs:new Set(),source:null,blast:null,flight:null,damage:0,airEscaped:0}
    r.counters=plan.parts.flatMap(id=>K.parts[id].counter?[{key:K.parts[id].counter,value:0}]:[])
    watch.set(s,r)
    return r
  }
  const active = r => r.s.phase==='fight' && r.frame<limit
  function collect(r) {
    const {s} = r
    for (const e of r.bombs) {
      if (e.hp && e.bomb) continue
      r.bombs.delete(e)
      record(r,'lostBomb',{id:e.id,reason:e.bomb?'gone':'expired'})
    }
    if (s.labFocus && !s.enemies.some(e=>e.id===s.labFocus)) s.labFocus = 0
  }
  function tick(r) {
    const {s,held} = r
    const hero=s.hero.role, wasAlive=hero && s.hero.hp>0
    const wall = Bridge.on(s,'wall'), before = wall.hp
    r.frame++
    r.blast = null
    // Silence pauses firing, not reload. Never remove a held tower from the
    // cost calculation or give it a second shot before its own cooldown ends.
    const paused = []
    for (const id of ['rail','mortar']) if (held[id]) {
      const t = Bridge.on(s,id)
      t.silent = true
      t.cd = Math.max(0,t.cd-dt*Bridge.attackRate(s,t))
      t.kick = Math.max(0,(t.kick||0)-dt)
      paused.push(t)
    }
    try { Bridge.tick(s) } finally { for (const t of paused) t.silent=false }
    for (const counter of r.counters) {
      const n=s.stats[counter.key]
      if (n>counter.value) record(r,counter.key,{delta:n-counter.value})
      counter.value=n
    }
    if (hero) {
      const {wind,history,hp}=s.hero
      if (wind && wind.from===s.t) record(r,'heroStart',{hero,skill:wind.k,reason:wind.reason})
      if (history[0]?.t===s.t) record(r,'heroCast',{hero,skill:history[0].k,reason:history[0].reason})
      if (wasAlive!==(hp>0)) record(r,hp?'heroRevive':'heroDown',{hero})
    }
    if (before && !wall.hp) record(r,'breach')
    if (!r.lowWall && r.plan.parts.includes('plate') && wall.hp>0 && wall.hp<=K.parts.plate.gain) {
      r.lowWall=true
      record(r,'lowWall',{hp:wall.hp})
    }
    collect(r)
  }
  function step(r,frames=1) {
    if (!Number.isInteger(frames) || frames<0) throw Error('帧数无效')
    while (frames-->0 && active(r)) tick(r)
    return r
  }
  const finish = r => step(r,limit)
  function outcome(r) {
    const {s,frame} = r, b = Lab.results(s)
    const status = active(r)?'running':s.phase==='fight'?'timeout':s.phase==='lost'?'lost':'finished'
    const wall = Bridge.on(s,'wall')
    return {status,frame,seconds:frame*dt,leaks:b.leaks,escaped:b.escaped,kills:b.kills,
      coreStart:r.core,coreLeft:r.core===null?null:s.hp,
      wall:wall.hp,wallMax:wall.max,alive:s.enemies.length,queued:s.queue.length,
      budget:b.cost,damage:b.damage,shots:b.shots,shells:Bridge.on(s,'mortar').strikes,
      casts:b.casts,frozen:b.frozen,protect:b.anchorIce,shatters:b.shatters,chain:b.chainPeak,
      planted:b.planted,triggered:b.sticky,hits:b.trapHits,bombs:r.bombs.size,
      spring:b.spring,rams:b.rams,collisions:b.collisions,airHits:b.airHits,airEscaped:r.airEscaped,
      blastHits:b.blastHits,frostDamage:b.frostDamage,found:b.spent+b.scrap,spent:b.spent,
      repair:b.patchHP,magnet:b.magnet,heavyPassed:r.crossed.size,
      ...(s.hero.role?{hero:TrialHeroes.summary(s)}:{}),
      tether:b.tether,pullbacks:b.pullbacks,grabs:b.grabs,drops:b.drops}
  }
  const target = (s,id) => s.enemies.find(e=>e.hp && e.id===id)
  function ready(r,tower) {
    if (!active(r) || !Object.hasOwn(r.held,tower) || !r.held[tower]) return false
    const t = Bridge.on(r.s,tower)
    return t.cd<=0 && r.s.enemies.some(e=>Bridge.canHit(r.s,t,e))
  }
  function apply(r,c) {
    const {s,held} = r
    switch (c?.type) {
      case 'rally': case 'skill': case 'priority': return TrialHeroes.command(s,c,shape)
      case 'hold':
        if (!shape(c,['type','tower','on']) || !['rail','mortar'].includes(c.tower) ||
          typeof c.on!=='boolean' || held[c.tower]===c.on) return false
        held[c.tower] = c.on
        return true
      case 'single':
        return shape(c,['type','tower']) && ['rail','mortar'].includes(c.tower) &&
          ready(r,c.tower) && Bridge.single(s,Bridge.on(s,c.tower))
      case 'focus':
        if (!shape(c,['type','id']) || (s.labFocus||0)===c.id || (c.id!==0 && !target(s,c.id))) return false
        s.labFocus = c.id
        return true
      case 'tune':
        if (r.core!==null || !shape(c,['type','key','value']) || !liveKeys.includes(c.key) ||
          !K.inRange(c.key,c.value) || K.value(s.lab,c.key)===c.value+K.gain(r.plan.parts,c.key)) return false
        if (s.lab.rune==='gate' && ['site','exitX'].includes(c.key) && !K.validGate({...s.lab.magic,[c.key]:c.value})) return false
        K.configure(s.lab,c.key,c.value,r.plan.parts)
        return true
      case 'auto':
        if (!shape(c,['type','on']) || s.lab.rune==='none' || typeof c.on!=='boolean' ||
          s.lab.magic.auto===c.on) return false
        s.lab.magic.auto = c.on
        return true
      case 'cast':
        if (!shape(c,['type']) || !Magic.cast(s)) return false
        cast(r,true)
        return true
      case 'drop': {
        if (!shape(c,['type']) || s.lab.rune!=='star' || !s.seal.group.some(e=>e.hp && e.orbit)) return false
        const before = s.stats.drops
        Magic.release(s)
        drop(r,before,true)
        return true
      }
      case 'shatter': {
        if (!shape(c,['type','id'])) return false
        const e = target(s,c.id)
        if (!e?.iced) return false
        record(r,'crack',{id:e.id,source:'manual',damage:0})
        return Bridge.shatter(s,e)
      }
      default: return false
    }
  }
  function play(r,command) {
    if (!active(r) || r.inputs.length>=maxInputs || !apply(r,command)) return false
    r.inputs.push({at:r.frame,command:structuredClone(command)})
    collect(r)
    return true
  }
  function tape(r) {
    const header = r.core===null ? {v:1} : {v:2,core:r.core}
    return structuredClone({...header,plan:r.plan,frames:r.frame,inputs:r.inputs})
  }
  // Carry only final values into a fresh start. A replay always retains the
  // original plan and the exact timing of every subsequent adjustment.
  function finalPlan(r) {
    const last=new Map()
    for (const {command:c} of r.inputs) if (c.type==='tune') last.set(c.key,c.value)
    let p=structuredClone(r.plan)
    if (p.parts.includes('gate') && (last.has('site') || last.has('exitX'))) {
      // Both coordinates are one valid pair. Replaying only the last edit of
      // each in insertion order can otherwise pass through an invalid pair.
      for (const key of ['site','exitX']) {
        const n=r.s.lab.magic[key]
        if (n===Magic.defaults('gate')[key]) delete p.tune[key]
        else p.tune[key]=n
        last.delete(key)
      }
    }
    for (const [key,n] of last) p=K.tuned(p,key,n)
    return p
  }
  function replay(t,until=t?.frames) {
    const fields = ['v','plan','frames','inputs']
    const validHeader = t?.v===1 ? shape(t,fields) :
      t?.v===2 && shape(t,[...fields,'core']) && coreValid(t.core)
    if (!validHeader || !K.valid(t.plan) ||
      !Number.isInteger(t.frames) || t.frames<0 || t.frames>limit ||
      !Number.isInteger(until) || until<0 || until>t.frames ||
      !Array.isArray(t.inputs) || t.inputs.length>maxInputs) throw Error('回放格式无效')
    const r = create(t.plan,t.v===2?t.core:null)
    let prior = 0
    for (const input of t.inputs) {
      if (!shape(input,['at','command']) || !Number.isInteger(input.at) ||
        input.at<prior || input.at>t.frames) throw Error('操作顺序无效')
      prior = input.at
      if (input.at>until) continue
      step(r,input.at-r.frame)
      if (!play(r,input.command)) throw Error('无法重现第 '+input.at+' 帧的操作')
    }
    step(r,until-r.frame)
    if (r.frame!==until) throw Error('战斗已提前结束')
    return r
  }
  // Validate the entire recording once. Forward playback only advances
  // additional ticks. Seeking backwards reconstructs the state from inputs.
  function reader(input) {
    const file=structuredClone(input)
    const last=replay(file)
    let r=replay(file,0)
    function seek(at) {
      if (!Number.isInteger(at) || at<0 || at>file.frames) throw Error('回放时间超出范围')
      if (at<r.frame) r=replay(file,at)
      while (r.inputs.length<file.inputs.length) {
        const next=file.inputs[r.inputs.length]
        if (next.at>at) break
        step(r,next.at-r.frame)
        if (!play(r,next.command)) throw Error('回放指令与当前战斗不一致')
      }
      return step(r,at-r.frame)
    }
    return {seek,frames:file.frames,events:last.events,inputs:structuredClone(file.inputs),result:outcome(last)}
  }
  return {limit,maxInputs,liveKeys,create,active,step,finish,ready,play,outcome,tape,finalPlan,replay,reader}
})()
