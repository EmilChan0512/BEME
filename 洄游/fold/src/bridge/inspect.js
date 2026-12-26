'use strict'
// Select on pointer-down so a fast unit cannot run out from under a tap.
const LabInspect=(()=>{
 const el=$('labInspect')
 let selected=null,autoPause=false
 const current=()=>selected?.unit
 const short=n=>Number(n.toFixed(2))
 const height=q=>(q.air?1.36:0)+(q.r??.42)+.1
 function hit(s,x,y){
  let best=null,score=Infinity
  function test(q,h,r,kind,side=0){
   const [u,v]=screenPt(q,h)
   const dx=x-u-S*B*side,dy=y-v+S*C*A*side
   const d=Math.hypot(dx,dy)
   if(d<=Math.max(15,r*S)&&d<score){best={unit:q,kind};score=d}
  }
  for(const t of s.towers){
   const h=s.pile&&t.silent?.15:t.wall?(t.spec.height??1.45):t.k==='rail'?2.2+(t.l-1)*.33:2.24
   for(let z=0;z<=h+.01;z+=.45){
    test(t,z,t.wall?1.22:1.06,'tower')
    if(t.wall&&s.pile&&s.field===Pile.arena){
     for(const sign of [-1,1])test(t,z,.68,'tower',sign*(s.field.half-.2))
    }
   }
  }
  for(const q of s.phase==='plan'?fieldSamples(s):s.enemies){
   test(q,height(q),Math.max(q.r||0,q.heavy?1.38:.88),q.preview?'preview':'enemy')
   if(!q.air)test(q,0,q.heavy?1.15:.68,q.preview?'preview':'enemy')
  }
  if(s.hero.role)for(const h of [0,.6,1.15,1.72,2.05])test(s.hero,h,.64,'hero')
  return best
 }
 function clear(resume=false){
  if(resume&&autoPause&&stage.phase==='fight')arenaUI.paused=false
  selected=null;autoPause=false;el.hidden=true;el.replaceChildren()
 }
 function open(item){
  if(!selected&&stage.phase==='fight'&&!arenaUI.paused){
   arenaUI.paused=true;autoPause=true
  }
  selected=item
  el.hidden=false
  render()
  LabUI.meter()
 }
 function manual(){autoPause=false}
 function live(){return selected?.kind==='enemy'&&stage.enemies.includes(current())}
 function stats(){
  const t=current(),s=stage,tower=selected.kind==='tower',hero=selected.kind==='hero',v=hero?Heroes.profile(s):tower?t.spec:s.lab.foes[t.k]
  let pairs,life='',status='',bonus=''
  if(hero){
   life=bar(t.hp,t.max);status=HeroDesk.mode(s)
   if(t.role==='smith')bonus='<div class="inspectBoost">'+HeroDesk.overdriveInfo(s)+'</div>'
   pairs=[['英雄伤害',short(t.damage)],['击破',t.kills],['普攻',t.strikes],['护盾',short(t.shield)],
    ...v.order.map(k=>[Heroes.book[t.role].skills[k].name,HeroDesk.reason(s,k)+' ×'+s.stats.heroCasts[k]]),
    ['倒下',s.stats.heroDown]]
  }else if(tower){
   if(t.wall){
    life=bar(t.hp,t.max)
    pairs=[['受击减免',v.guard+'%'],['坠落减免',v.crash+'%'],['耐久',t.max]]
    if(s.pile)pairs.unshift(['墙高',v.height+' 格'],['堆叠上限',s.lab.physics.stackLimit+' 层'],['翻墙',s.stats.scaled||0])
   }else if(t.k==='well'){
    pairs=[['回收半径',v.range],['残片',s.stats.scrap||0],['零件',s.stats.parts||0]]
   }else{
    const boost=Heroes.overdriveBonus(s,t)
    const rate=boost?'<span class="rateUp">'+speedNumber(v.rate*(1+boost/100))+'/s</span>':speedNumber(v.rate)+'/s'
    pairs=[['伤害',v.damage],['攻速',rate],['射程',v.range],['总伤害',short(t.damage)],['击破',t.kills],['开火',t.strikes||0]]
    if(s.hero.role==='smith'&&['plan','fight'].includes(s.phase)){
     const h=s.hero,skill=Heroes.profile(s).skills.overdrive
     if(boost){
      const left=Math.max(.1,h.boostEnd-s.t).toFixed(1)
      bonus='<div class="inspectBoost rateUp"><b>珀铃·超频 剩'+left+'s</b><span>基础攻速 '+speedNumber(v.rate)+'（+'+boost+'%）</span></div>'
     }else{
      const state=!skill.on?'已停用':!h.hp?'珀铃倒下':t.silent?'停火':Heroes.overdriveTargets(s).includes(t)?'范围内 · 待触发':'范围外'
      bonus='<div class="inspectBoost"><span>超频 · '+speedNumber(skill.radius)+' 格</span><span>'+state+'</span></div>'
     }
    }
   }
   status=t.silent?'停火':t.wall&&t.hp<=0?'已破':t.wall?'阻挡':t.k==='well'?'回收':t.cd>0?short(t.cd)+' s':'就绪'
   const path=s.lab.branches?.[t.k]
   if(path)pairs.push([Branches.book[path][1],s.stats[path]||0])
  }else{
   const preview=selected.kind==='preview'
   const hp=preview?v.hp:t.hp,max=preview?v.hp:t.max
   const slow=t.slow>0,stun=t.stun>0
   const state=preview?'待出场':!live()?t.left<=1?'已通过':'已击破':t.flight?t.vz>0?'腾空':'下落':t.support?'堆叠 ×'+(t.tier+1):t.falling?'坠落':t.shockUntil>s.t?'麻痹':stun?'眩晕':t.charge>.6&&t.speed>=3&&!t.rammed?'冲锋':slow?'减速':v.air?'飞行':'行进'
   const spell=t.iced?'冰封':t.orbit?'悬浮':t.linked?'共命':''
   status=(v.heavy?'重甲 · ':'')+(live()&&(spell||t.scaling&&'翻墙')||state)
   life=bar(hp,max)
   pairs=[['移速',short(stun?t.skid||0:(t.speed??v.speed)*(slow?t.slowFactor??.45:1))],['撞核',v.hit],['攻墙',v.bite+'/s'],
    ['半径',v.r],['减速',short(Math.max(0,t.slow||0))+' s'],['眩晕',short(Math.max(0,t.stun||0))+' s']]
   if(s.pile){
    const tags=[]
    if(t.held)tags.push(['拦截',Heroes.book[s.hero.role].name])
    for(const [name,key] of [['烙印','branded'],['失血','wounded'],['缚翼','netUntil'],['冰封','frostUntil']]){
     if(t[key]>s.t)tags.push([name,short(t[key]-s.t)+' s'])
    }
    if(t.bomb)tags.push(['寄雷',short(Math.max(0,t.bomb.until-s.t))+' s'])
    if(t.seeded)tags.push(['寄生','已附着'])
    const rope=s.trial?.rope||s.trial?.snap
    if(rope&&(rope.u===t||rope.v===t))tags.push(['牵索',s.trial.rope?'连结':'收紧'])
    if(t.pitReady>s.t&&!(t.trapEnd>s.t))tags.push(['脱坑免疫',short(t.pitReady-s.t)+' s'])
    if(t.trapEnd>s.t||t.pinned>s.t){
     tags.push([t.pinned>s.t?'锚箭':t.trap==='pit'?'陷落':'缠绕',short(Math.max(t.pinned||0,t.trapEnd||0)-s.t)+' s'])
     if(!t.flight)pairs[0][1]=0
    }
    if(spell&&live())tags.push([spell,short(Math.max(0,s.seal.until-s.t))+' s'])
    if(t.iced&&!t.flight)pairs[0][1]=0
    if(t.returned)tags.push(['回环','已回送'])
    if(t.burnUntil>s.t)tags.push(['灼烧',short(t.burnUntil-s.t)+' s'])
    if(t.bleedUntil>s.t)tags.push(['裂伤',short(t.bleedUntil-s.t)+' s'])
    if(t.shockUntil>s.t)tags.push(['麻痹',short(t.shockUntil-s.t)+' s'])
    if(t.hops&&stun)tags.push(['连撞',t.hops])
    if(t.flight)tags.push(['升降速度',short(t.vz)],['水平速度',short(t.knock)])
    else if(!t.air&&t.speed>=3)tags.push(['蓄力',Math.round((t.charge||0)*100)+'%'])
    pairs.push(['质量',short(Pile.mass(s,t))],...tags)
   }
  }
  el.querySelector('.inspectState').textContent=status
  el.querySelector('.inspectBody').innerHTML=life+'<div class="inspectStats">'+pairs.map(([k,n])=>'<div>'+k+'<b>'+n+'</b></div>').join('')+'</div>'+bonus
 }
 function bar(hp,max){
  return '<div class="unitLife"><i style="width:'+clamp(hp/max)*100+'%"></i><b>'+Math.ceil(hp)+' / '+max+'</b></div>'
 }
 function render(){
  const q=current(),tower=selected.kind==='tower',hero=selected.kind==='hero'
  el.className=tower||hero?'':'inspectFoe'
  let actions=''
  const label=hero?HeroDesk.heroTitle(q):tower?Growth.groups[q.k][0]+(q===stage.towers[0]||stage.pile?'':' · 辅助'):foe[q.k].name+(q.preview?'':' #'+q.id)
  if(hero){
   actions+=btn('heroGo',icon('pin')+'移动','','',!['plan','fight'].includes(stage.phase))
  }else if(tower){
   if(q.k!=='well')actions+=['Ⅰ','Ⅱ','Ⅲ'].map((l,i)=>selectBtn('inspectLevel',i+1,l,q.l===i+1)).join('')
   actions+=q.wall?btn('inspectHeal','修复','', '',q.hp===q.max):btn('inspectSilence',q.k==='well'?q.silent?'回收':'停收':q.silent?'开火':'停火')
   if(stage.pile&&!q.wall&&q.k!=='well'&&stage.phase==='fight')actions+=btn('inspectShot','单发','', '',!stage.enemies.some(e=>Bridge.canHit(stage,q,e)))
  }else if(live()){
   actions+=selectBtn('inspectFocus','',stage.labFocus===q.id?'取消集火':'集火',stage.labFocus===q.id)
   if(stage.pile&&!q.air)actions+=btn('inspectLift','击飞','', '',!!q.flight)
   if(q.iced)actions+=btn('inspectCrack','碎冰')
   actions+=btn('inspectHeal','满血','','',q.hp===q.max)
  }
  if(!tower||stage.pile||q===stage.towers[0])actions+=btn('inspectEdit',icon('settings')+'调参')
  el.innerHTML='<div class="inspectHead">'+icon(hero?'pilot':tower?q.k:'alert')+'<b>'+label+'</b><span class="inspectState"></span>'+btn('inspectClose',icon('close'),'','','','关闭详情')+'</div><div class="inspectBody"></div><div class="inspectActions">'+actions+'</div>'
  stats();place()
 }
 function place(){
  const q=current(),[x,y]=screenPt(q),b=LabUI.bounds(),w=el.offsetWidth,h=el.offsetHeight
  let left,top
  if(W<800&&H>480){
   left=(W-w)/2
   const desk=$('labDesk').getBoundingClientRect()
   top=desk.top+Math.max(4,(desk.height-52-h)*.5)
   if($('lab').classList.contains('folded'))top=H-h-10
  }else if(H<=480&&b.left>100){
   left=(b.left-w)*.5;top=(H-h)*.5
  }else{
   const edge=b.left+10,right=x<(W+b.left)/2,gap=Math.max(40,S*1.8)
   left=right?x+gap:x-w-gap
   if(stage.hero.role==='smith'&&selected.kind==='tower'){
    const [hx]=screenPt(stage.hero)
    const before=Math.min(x,hx)-w-gap,after=Math.max(x,hx)+gap
    if(before>=edge&&(!right||after+w>W-10))left=before
    else if(after+w<=W-10)left=after
   }
   left=clamp(left,edge,W-w-10)
   top=clamp(y-h*.65,b.top+2,H-b.bottom-h-8)
   if(x>=left-22&&x<=left+w+22)top=y>H*.48?y-h-2.8*S-10:y+S+16
  }
  el.style.left=clamp(left,5,W-w-5)+'px';el.style.top=clamp(top,5,H-h-5)+'px'
 }
 function refresh(){
  if(!selected)return
  stats()
  const shot=el.querySelector('[data-act=inspectShot]')
  if(shot)shot.disabled=stage.phase!=='fight'||!stage.enemies.some(e=>Bridge.canHit(stage,current(),e))
  if(selected.kind==='enemy'){
   if(live()&&!!current().iced!==!!el.querySelector('[data-act=inspectCrack]')){render();return}
   const crack=el.querySelector('[data-act=inspectCrack]')
   if(crack)crack.disabled=!live()
   for(const b of el.querySelectorAll('[data-act=inspectFocus],[data-act=inspectHeal],[data-act=inspectLift]')){
    b.disabled=!live()||(b.dataset.act==='inspectLift'&&!!current().flight)||(b.dataset.act==='inspectHeal'&&current().hp===current().max)
   }
  }
  const repair=el.querySelector('[data-act=inspectHeal]')
  if(repair&&current().wall)repair.disabled=current().hp===current().max
 }
 function mark(){
  if(!selected||selected.kind==='enemy'&&!live())return
  const q=current(),tower=selected.kind!=='enemy'&&selected.kind!=='preview',p=screenPt(q,tower?0:q.air?1.3:0)
  const r=Math.max(9,S*(tower?1.12:Math.max(.6,q.r+.2)))
  const color=tower?cobalt:violet
  ellipse2d(p,r,r*C,milk,null,4)
  ellipse2d(p,r,r*C,color,null,2.2)
  const [x,y]=screenPt(q,tower?q.wall&&stage.pile?q.spec.height+.5:2.9:height(q)+.95)
  stroke2d([[x-5,y-7],[x,y-2],[x+5,y-7]],milk,5)
  stroke2d([[x-5,y-7],[x,y-2],[x+5,y-7]],color,2.6)
 }
 function command(act,arg){
  if(!selected)return
  const q=current()
  if(act==='inspectClose'){clear(true);LabUI.meter();return}
  if(act==='inspectEdit'){LabUI.editUnit(q,selected.kind==='tower');return}
  if(act==='inspectLevel')LabUI.level(q,Number(arg))
  if(act==='inspectSilence')LabUI.silence(q)
  if(act==='inspectShot')Bridge.single(stage,q)
  if(act==='inspectCrack')Bridge.shatter(stage,q)
  if(act==='inspectHeal'&&(q.wall||live()))q.hp=q.max
  if(act==='inspectFocus'&&live())stage.labFocus=stage.labFocus===q.id?null:q.id
  if(act==='inspectLift'&&live()&&stage.pile)Pile.toss(stage,q)
  render();LabUI.meter()
 }
 return {hit,current,open,clear,manual,mark,refresh,place,command,render}
})()
