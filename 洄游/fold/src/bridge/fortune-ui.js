'use strict'
const FortuneUI=(()=>{
 const F=Fortune,boxEl=$('omen')
 const tint='#ffdb73',inkGold='#553108'
 const held=s=>[...s.run.perks,...(s.relics||[])]
 const trait=a=>F.traits[a.trait]+(a.trait===2?'（当前 +'+a.stacks*6+'%）':'')
 const title=a=>'「'+F.titles[a.k]+'」'+types[a.k].name
 function discoveries(s){
  const star=s.star
  const lines=F.unlocked(s).map(k=>{
   const [name,skill,mod,desc]=F.evolutions[k]
   return '<b>'+name+' · '+Growth.groups[k][0]+'</b><span>'+Voyage.mods[mod][0]+' ＋ '+Growth.list[skill].label+'满层。'+desc+'</span>'
  })
  if(star)lines.unshift('<b>天选之塔 · '+title(star)+'　'+star.kills+' 击破</b><span>'+trait(star)+'。'+
   (star.id?'换图后建造的首座同类塔会继承天选特性。':'建造一座'+types[star.k].name+'即可重新部署。')+'</span>')
  return lines.length?'<div class="discoveries">'+lines.join('')+'</div>':''
 }
 function note(a){
  if(!a)return ''
  const parts=[]
  if(a.event==='pact')parts.push(a.deal?F.contracts[a.deal-1][0]:'未签约')
  else if(a.event)parts.push(F.names[a.event])
  if(a.split)parts.push(a.split===1?'藏金甲壳':'影刺破壳')
  if(a.parts)parts.push('零件 +'+a.parts)
  if(a.relic)parts.push('获得「'+Voyage.mods[a.relic][0]+'」')
  if(a.star)parts.push('「'+F.titles[a.star]+'」觉醒')
  if(a.portal)parts.push('日蚀之门')
  return parts.join(' · ')
 }
 function summary(a){
  const text=note(a)
  return text?'<div class="findLine">'+icon('gift')+text+'</div>':''
 }
 function log(s){
  const items=[]
  for(const a of s.run.trail)for(const ev of a.finds||[])
   items.push([Bridge.maps[a.map],ev.wave,ev])
  if(s.run.step==='battle')for(const [i,w] of [...s.log,s.stats].entries())
   if(w.luck)items.push([Bridge.maps[s.map],i,w.luck])
  return items.length?'<details class="modBook moments"><summary>'+icon('gift')+'奇遇记录 · '+items.length+'</summary>'+
   items.reverse().map(([map,w,a])=>'<div><b>'+map+' · 第 '+(w+1)+' 波</b>'+note(a)+'</div>').join('')+'</details>':''
 }
 const recipeHint=(s,id)=>Object.values(F.evolutions).some(([,skill,mod])=>skill===id&&F.has(s,mod)&&Growth.rank(s,id)>=2)
 function evolution(s,before){
  const k=F.unlocked(s).find(id=>!before.includes(id))
  if(k){
   const [name,,,desc]=F.evolutions[k]
   s.discovery={title:'隐藏进化 · '+name,line:desc,icon:'badge',until:performance.now()+6200}
   playSound('gift')
  }
 }
 function rate(s,normal){
  const a=s.luck
  if(!a)return normal
  if(a.pending||a.stones.length)return Math.min(normal,2)
  if(a.notices.length||s.enemies.some(e=>e.odd==='gold'))return Math.min(normal,2.5)
  return normal
 }
 function hud(s){
  const a=s.phase==='fight'?s.luck:null
  const pending=a?.pending
  const news=a?.notices[0]||(s.phase==='plan'&&s.discovery?.until>performance.now()?s.discovery:null)
  const rush=a?.kind==='rush'&&s.t<a.until&&a.kills<10
  const signature=pending?'pact'+a.offer:news?news.title+news.line:rush?'rush':''
  if(signature!==boxEl.dataset.key){
   boxEl.dataset.key=signature
   boxEl.hidden=!signature
   boxEl.className=pending?'contract':''
   if(pending){
    const [name,line]=F.contracts[a.offer]
    const info=s.relics.length>=3?line.replace('稀有改装','6 个零件'):line
    boxEl.innerHTML='<div><b>'+icon('alert')+name+'</b><span>'+info+'</span></div><section>'+
     btn('declineDeal','放弃','small')+btn('acceptDeal','接受','small')+'</section><i></i>'
   }else if(news)boxEl.innerHTML='<div><b>'+icon(news.icon)+news.title+'</b><span>'+news.line+'</span></div>'
   else if(rush)boxEl.innerHTML='<div><b>'+icon('clock')+'双倍时间</b><span></span></div><i></i>'
   else boxEl.innerHTML=''
  }
  if(pending){
   const accept=boxEl.querySelector('[data-act=acceptDeal]')
   accept.disabled=a.offer===1&&s.hp<=3
   accept.textContent=accept.disabled?'耐久不足':'接受'
   boxEl.querySelector('i').style.width=100*clamp((a.until-s.t)/12)+'%'
  }else if(rush&&!news){
   boxEl.querySelector('span').textContent='击破 '+a.kills+' / 10　每 5 只得 2 零件'
   boxEl.querySelector('i').style.width=100*clamp((a.until-s.t)/15)+'%'
  }
 }
 function tap(s,x,y){
  if(s.phase!=='fight'||!s.luck)return false
  const near=(p,h,r)=>{
   const [u,v]=screenPt(p,h)
   return Math.hypot(x-u,y-v)<Math.max(20,r*S)
  }
  for(const q of s.luck.stones)if(near(q,.8,1.46)&&F.crack(s,q.id))return true
  for(const e of s.enemies)if(e.odd&&(near(e,.6,1.3)||near(e,1.7,1)))return F.focus(s,e.id)
  return false
 }
 function chest(p,z,a,cart){
  const m=at(p.x,p.y,z,a)
  box(m,1.24,.82,.77,'gold',.93)
  box(joint(m,0,0,.47),1.28,.88,.29,'gold',.78)
  for(const d of [-1,1]){
   box(joint(m,d*.41,0,.09),.123,.93,1.02,'dark')
   if(cart)for(const j of [-1,1])shape(joint(m,d*.68,j*.32,-.46,0,0,Math.PI/2),mesh(8),.57,.57,.21,'metal')
  }
  box(joint(m,0,-.47,.14),.32,.13,.37,'white')
 }
 function model(s,time){
  if(!s.run)return
  palette.gold??=['fffae4','ffdf7a','ffb525','c87208','843506'].map(rgb)
  for(const t of s.towers){
   if(F.chosen(s,t)){
    const m=at(t.x,t.y,t.z+3.12+.12*sin(time*3),time*1.4)
    for(let i=0;i<5;i++){
     const q=joint(m,0,0,0,TAU*i/5)
     box(joint(q,0,.53,0),.81,.16,.22,'gold')
     diamond(joint(q,0,.53,.31),.4,.72,'gold')
    }
   }
   if(!F.evolved(s,t.k))continue
   if(t.k==='saw')for(let i=0;i<3;i++){
    const p=Bridge.orbit(t,i,time)
    shape(at(p.x,p.y,p.z+.57,time*9),teeth,1.25,1.25,.18,'gold')
   }
   if(t.k==='wall'&&t.hp)diamond(at(t.x,t.y,t.z+2.1,time*3),.72,1,'gold')
  }
  if(!s.luck)return
  for(const e of s.enemies){
   if(e.odd==='gold')chest(e,e.z+1.19+.13*sin(time*11),e.heading,false)
   if(e.frozen>s.t)diamond(at(e.x,e.y,e.z+.96,time),1.85,2.68,'glass')
  }
  for(const p of s.luck.carts)if(p.begin<=s.t)chest(p,.76,p.heading||0,true)
  for(const q of s.luck.stones){
   const f=clamp((q.land-s.t)/.65)
   if(f>=1)continue
   const m=at(q.x-f*6,q.y+f*4,.91+13*f*(2-f),time*2,.3)
   diamond(m,1.63,2.45,'gold');diamond(joint(m,-.46,0,-.06),.92,1.45,'white')
  }
 }
 function marks(s,time){
  if(!s.run)return
  for(const t of s.towers){
   if(F.evolved(s,t.k))ellipse2d(screenPt(t,.1),S*1.38,S*1.38*C,tint,'#ffb43e33',2)
   if(F.chosen(s,t))label2d(offset(screenPt(t,3.5),0,-9),F.titles[t.k],tint,'center',12,inkGold)
  }
  const a=s.luck
  if(!a)return
  for(const e of s.enemies){
   if(!e.odd)continue
   const p=screenPt(e,.12),r=Math.max(10,S*(1+.11*sin(time*7)))
   const color=e.odd==='gold'?tint:e.odd==='pact'?'#ff5c34':'#f393ff'
   ellipse2d(p,r,r*C,color,null,2.8)
   if(a.focus===e.id)ellipse2d(p,r*1.4,r*1.4*C,milk,null,2,true)
   if(e.odd==='gold'||e.odd==='breach')label2d(offset(screenPt(e,2.8),0,-4),e.odd==='gold'?'逃兵 +4':'裂隙精英',tint,'center',12,inkGold)
  }
  for(const p of a.carts)if(p.begin<=s.t)conditionBar(screenPt(p,2.1),p.hp/32,'#ad630c')
  for(const q of a.stones)if(q.land<=s.t){
   const [x,y]=screenPt(q,.8),r=Math.max(16,S*1.26)
   ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,TAU*(q.until-s.t)/9.4-Math.PI/2)
   ctx.strokeStyle=tint;ctx.lineWidth=3;ctx.stroke()
   label2d([x,y-r-8],'击碎',tint,'center',12,inkGold)
  }
  if(a.rift?.until>s.t){
   const p=screenPt(a.rift,1.4),r=S*1.9*clamp(a.rift.until-s.t)
   ellipse2d(p,r*.61,r,'#efbcff','#4e1273a3',4)
  }
 }
 return {hud,rate,model,marks,tap,held,trait,title,discoveries,summary,log,recipeHint,evolution}
})()
