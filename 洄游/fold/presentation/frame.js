// Translate game space to a detached, read-only display list. Only this
// adapter knows about the simulation. Never expose targets, owners, config
// tables, mutation methods or the save object to a model or effect.
const landscapes=new WeakMap()
const position=p=>p&&({x:p.x,y:p.y,z:p.z||0,heading:p.heading})
const slot=p=>({...position(p),wall:!!p.wall,face:p.face,id:p.id})
function immutable(object){
 if(object&&typeof object==='object'&&!Object.isFrozen(object)){
  Object.freeze(object)
  for(const key in object)immutable(object[key])
 }
 return object
}
function scenery(s){
 const saved=landscapes.get(s)
 if(saved&&saved.field===s.field&&saved.sites===s.sites&&saved.slots===s.slots)return saved.scene
 const f=s.field
 const road={gap:Bridge.gap,y:Bridge.Y,z:Bridge.Z,exit:Bridge.exit,gateGap:Terrains.gap}
 const slots=s.slots?.map(slot)||[],sites=s.sites?.map(slot)
 // Geometry is static within one board. Copy nested coordinates once and
 // cut actual buildable spans at the same gates used for navigation.
 const field=f&&{
  half:f.half,sections:structuredClone(f.sections),lamps:structuredClone(f.lamps),
  dials:structuredClone(f.dials),pads:f.pads?.map(slot),
  lanes:f.lanes.map(l=>{
   const spans=[]
   if(!s.pile)for(const seg of l.segments){
    let at=seg.start
    const segment=end=>{
     if(end>at+.01)spans.push([position(Bridge.point(l,at)),position(Bridge.point(l,end))])
    }
    const gates=s.gates.filter(g=>g.from===l.id&&g.at>=seg.start&&g.at<seg.end)
    for(const g of gates.sort((a,b)=>a.at-b.at)){
     segment(g.at-road.gateGap)
     at=g.at+road.gateGap
    }
    segment(seg.end)
   }
   return {id:l.id,nodes:structuredClone(l.nodes),spans}
  })
 }
 const lanes=f?.lanes
 const mines=s.map==='delta'?lanes.slice(0,2).map(l=>position(Bridge.point(l,l.length-.98))):
  s.map==='mine'?[{x:road.exit,y:road.y,z:road.z}]:[]
 const portals=s.map==='rift'?[position(Bridge.point(lanes[0],lanes[0].length-1)),position(Bridge.point(lanes[1],0)),position(Bridge.point(lanes[4],0))]:[]
 const cable=s.map==='cargo'?Array.from({length:15},(_,i)=>position(Bridge.cable(i/14))):[]
 const layout=JSON.stringify([s.map,!!s.lab,field,sites,slots])
 const scene=immutable({layout,field,slots,sites,road,mines,portals,cable})
 landscapes.set(s,{field:f,sites:s.sites,slots:s.slots,scene})
 return scene
}
function heroPose(s){
 const h=s.hero,w=h.wind
 const track=w?Heroes.aimPoint(s):h.state==='recover'&&h.wave>0?h.history?.[0]?.place:null
 const zones=[],drones=[]
 for(const z of h.zones||[]){
  if(z.k==='swarm')for(let i=0;i<z.p.count;i++)drones.push(position(Heroes.drone(z,i,s.t)))
  zones.push({...position(z),k:z.k,radius:z.p.radius,at:z.at})
 }
 return {...position(h),role:h.role,hp:h.hp,max:h.max,walk:h.walk,move:h.move,wave:h.wave,
  aim:h.aim,acted:!!(h.strikes||h.history?.length),track:position(track),zones,drones,
  wind:w?{k:w.k,progress:clamp((s.t-w.from)/Math.max(dt,w.end-w.from)),
   radius:w.k==='nova'?Heroes.profile(s).skills.nova.radius:undefined}:null}
}
function towerPose(s,u,time){
 const mode=s.lab?.branches?.[u.k]||''
 const evolved=!!s.run&&Fortune.evolved(s,u.k)
 return {...position(u),k:u.k,l:u.l,hp:u.hp,max:u.max,wall:!!u.wall,face:u.face,
  aim:u.aim,kick:u.kick,strikes:u.strikes,rattle:u.rattle,charge:u.charge,barrel:u.barrel,
  height:u.spec?.height,silent:!!u.silent,mode,branchIndex:mode?Branches.choices(u.k).indexOf(mode):-1,
  chosen:!!s.run&&Fortune.chosen(s,u),evolved,
  orbits:evolved&&u.k==='saw'?[0,1,2].map(i=>position(Bridge.orbit(u,i,time))):[],
  petals:u.k==='pod'?[0,1,2].map(i=>position(Bridge.petal(u,i,time))):[]}
}
function foePose(s,e,preview=false){
 const hit=s.pile&&!preview
 return {...position(e),k:e.k,id:e.id,preview,r:e.r||foe[e.k]?.r||.4,air:e.air??foe[e.k]?.air,
  flight:!!e.flight,entry:e.entry,spin:e.spin,roll:e.roll,bob:e.bob,land:e.land,stun:e.stun,
  flash:e.flash,charge:e.charge,shockUntil:e.shockUntil,iced:!!e.iced,frostUntil:e.frostUntil,
  odd:e.odd,frozen:e.frozen,burnUntil:e.burnUntil,kick:hit?Impacts.response(s,e):null,
  lit:!!(hit&&Impacts.lit(s,e))}
}
function opponents(s){
 const visible=[],queued=new Set()
 for(const e of s.enemies){
  if(s.pile&&!e.run&&!e.flight&&!e.support&&!e.air&&e.entry<=0){
   const key=e.k+':'+e.lane+':'+e.file
   if(queued.has(key))continue
   queued.add(key)
  }
  visible.push(foePose(s,e))
 }
 if(s.phase==='plan'){
  const preview=s.field?fieldSamples(s):[
   {x:-11.22,y:Bridge.Y,z:Bridge.Z,heading:-Math.PI/2,k:Bridge.scheduleFor(s)[0][1]},
   ...[-1,0,1].map(i=>({x:i*.94,y:18.74-Math.abs(i)*.64,z:0,k:s.wave===2?'ram':'bud'}))]
  preview.forEach((e,i)=>visible.push(foePose(s,{...e,id:i+2},true)))
 }
 return visible
}
function shotPose(s,q){
 const shot={...position(q),kind:q.kind,mode:q.mode,age:q.age}
 if(q.kind==='direct'&&!s.pile){
  const f=clamp(q.age/q.travel),a=q.base,b=q.target
  shot.x=mix(a.x,b.x,f);shot.y=mix(a.y,b.y,f);shot.z=mix(a.z+1.6,b.z+.6,f)
 }
 if(q.kind==='blade')shot.size=q.mode==='rotor'?q.base.spec.width*2:q.mode?1.12:Bridge.bladeRadius(s,q.base)*2
 return shot
}
function viewport(){
 return {width:W,height:H,low:view.low,center:unproject(W/2,H/2),scale:S,yaw:Math.atan2(B,A),slope:C}
}
function captureFrame(s,time,opt,glass){
 const board=scenery(s)
 return immutable({
  ...board,map:s.map,realm:Realms.id(),phase:s.phase,time,t:s.t,origin:s.origin,goal:position(s.goal),
  pile:!!s.pile,lab:!!s.lab,run:!!s.run,pain:s.pain,open:s.open,bridgeAge:s.bridgeAge,glass:!!glass,
  gates:(s.gates||[]).map(g=>({...position(g),age:g.age,open:g.open,glass:fieldGlass(s,g,opt)})),
  deposits:board.mines.map((p,i)=>({...p,hp:s.map==='mine'?s.mine:s.mines[i]})),shifted:s.shifted,
  scrapped:s.scrapped,crate:s.map==='cargo'&&s.cargo!=='stolen'&&s.crate?.hp!==0?
   position(Bridge.cable(clamp(s.boxAge/Bridge.boxTime))):null,
  luck:s.luck?{carts:s.luck.carts.map(p=>({...position(p),begin:p.begin})),
   stones:s.luck.stones.map(p=>({...position(p),land:p.land}))}:null,
  close:Studio.showing(s),heroTime:Studio.clock(s,time),hero:heroPose(s),view:viewport(),
  towers:s.towers.map(u=>towerPose(s,u,time)),enemies:opponents(s),
  shots:s.shots.filter(q=>q.age>=0&&!q.echo&&q.kind!=='wave').map(q=>shotPose(s,q)),
  fx:s.fx.map(q=>({...position(q),kind:q.kind,type:q.type,age:q.age,life:q.life,r:q.r}))
 })
}
