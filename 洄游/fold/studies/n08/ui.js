// Plates are shared between the canvas, small portraits, the codex and card sleeves.
const plates={},glyphs={},relics=['bolts','core','tome','shield','shell','sand']
for(const [key,url] of Object.entries(assets)){
 const im=plates[key]=new Image()
 im.src=url
 document.documentElement.style.setProperty('--'+key,'url("'+url+'")')
}
for(const [plate,names] of Object.entries({
 arsenal:'rail mortar core wall bell saw pod well fire victory eagle pillar',
 vanguard:'mage guard ranger frost smith shade oathHero ram bud dart wing crown',
 host:'husk seed drum split ward siege prism mender blink king nest gale'
})){
 names.split(' ').forEach((name,i)=>glyphs[name==='oathHero'?'oath':name]={plate,x:i%4,y:Math.floor(i/4)})
}
function stamp(c,key,x,y,size,reverse=false){
 const g=glyphs[key]||glyphs.core,im=plates[g.plate]
 if(!im.naturalWidth)return
 c.save();c.translate(x,y)
 if(reverse)c.scale(-1,1)
 c.drawImage(im,g.x*360,g.y*360,360,360,-size/2,-size,size,size)
 c.restore()
}
const leaders={arc:'guard',forge:'smith',swarm:'ranger'}
const pointer={x:-1e4,y:-1e4,bursts:[],star:null,hold:false}
function aimStar(e){
 const p=pointer.star
 return p&&document.body.dataset.screen==='home'&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<p.r
}
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)')
const sunSeal=()=>{
 let rays='',leaves=''
 for(let i=0;i<32;i++)rays+='<path transform="rotate('+i*11.25+')" d="M-1.6 -16 L0 '+(i%2?-26:-36)+' L1.6 -16Z"/>'
 for(let i=-1;i<=1;i+=2){
  leaves+='<g transform="scale('+i+' 1)"><path fill="none" stroke="currentColor" d="M-10 42Q45 38 47 -10"/>'
  for(let n=0;n<9;n++)leaves+='<path transform="rotate('+(n*10-8)+' 0 -7) translate(0 47)" d="M0 0 Q7 -11 15 -10 Q10 -2 0 0 M2 0 Q11 0 17 5 Q8 6 2 0"/>'
  leaves+='</g>'
 }
 return '<svg viewBox="-70 -50 140 100" fill="currentColor" aria-hidden="true">'+rays+leaves+
 '<circle fill="none" stroke="currentColor" r="13"/><circle r="10"/><circle r="38" stroke="currentColor" stroke-width=".6" stroke-dasharray="1 3" fill="none"/></svg>'
}
function createUI(){
 const byId=id=>document.getElementById(id)
 function face(key){
  const g=glyphs[key]||glyphs.core
  return '<span class="seal" data-unit="'+key+'" aria-hidden="true"><i style="background-image:var(--'+g.plate+');background-position:'+g.x*100/3+'% '+g.y*50+'%"></i></span>'
 }
 function reward(id){
  const i=relics.indexOf(id)
  return '<span class="art" aria-hidden="true" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*100+'%"></span>'
 }
 function figure(canvas,id){
  const key=leaders[id]||glyphs[id]&&id||'victory'
  const draw=()=>{
   const c=canvas.getContext('2d')
   c.clearRect(0,0,canvas.width,canvas.height)
   stamp(c,key,canvas.width*.5,canvas.height,Math.min(canvas.width,canvas.height))
  }
  if(plates[glyphs[key].plate].naturalWidth)draw()
  else plates[glyphs[key].plate].addEventListener('load',draw,{once:true})
  return true
 }
 function mount(){
  const lab=entry==='bridge',root=document.body
  root.classList.add(lab?'laboratory':'campaign')
  byId('world').setAttribute('aria-label',(lab?'DEMO N-08 LAB':'DEMO N-08')+'。'+(lab?'点击加号建塔，点击横栏建墙。拖动角色换层，拖空地平移。':'点选工事后点塔位换防，点击桥面移动法师。'))
  const corners=document.createElement('div')
  corners.className='frieze';corners.setAttribute('aria-hidden','true')
  corners.innerHTML='<i></i>'.repeat(4)
  root.appendChild(corners)
  window.addEventListener('pointermove',e=>{
   pointer.x=e.clientX;pointer.y=e.clientY
   if(!lab)byId('home').classList.toggle('contact',!!aimStar(e))
  },{passive:true})
  const release=()=>{pointer.hold=false}
  for(const name of ['pointerup','pointercancel','blur'])window.addEventListener(name,release)
  window.addEventListener('pointerdown',e=>{
   if(reduceMotion.matches||e.target.closest('button,a,input,select'))return
   if(aimStar(e)){
    pointer.x=e.clientX;pointer.y=e.clientY;pointer.hold=true
   }
   pointer.bursts.push({x:e.clientX,y:e.clientY,start:performance.now()})
   if(pointer.bursts.length>5)pointer.bursts.shift()
  },{passive:true})
  if(lab){
   byId('labEntry').textContent='N-08 LAB'
   byId('lab').setAttribute('aria-label','DEMO N-08 LAB')
   return
  }
  const title=byId('home').querySelector('.title')
  title.querySelector('h1').innerHTML='<small>DEMO</small>N<span>-</span>08'
  title.querySelector('.insignia').innerHTML=sunSeal()
  title.querySelector('.rule').innerHTML='<span>◆</span>'
  byId('cinema').insertAdjacentHTML('beforeend','<div class="film">DEMO &nbsp; N-08</div>')
  byId('crystal').innerHTML=face('core')
  byId('choiceHeading').className=''
  byId('choiceHeading').innerHTML='<small>DEMO &nbsp; N-08</small>选择一项强化'
  byId('choiceTip').className=''
  byId('hand').addEventListener('pointermove',e=>{
   const el=e.target.closest('.card')
   if(!el||reduceMotion.matches||e.pointerType!=='mouse')return
   const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
   el.style.setProperty('--rx',(0.5-y)*10+'deg')
   el.style.setProperty('--ry',(x-0.5)*12+'deg')
   el.style.setProperty('--px',x*100+'%')
   el.style.setProperty('--py',y*100+'%')
  })
  const hand=byId('hand')
  new MutationObserver(()=>{
   hand.querySelectorAll('.card').forEach((card,i)=>{
    const [name,desc]=card.getAttribute('aria-label').split('，')
    const words=document.createElement('span')
    words.className='caption';words.innerHTML='<b>'+name+'</b><span>'+desc.split(' +')[0]+'</span>'
    card.querySelector('.divider').after(words)
    card.dataset.key=i+1
   })
  }).observe(hand,{childList:true})
  for(const [id,title] of Object.entries({mage:'法师',rail:'双弩',mortar:'抛石台',launch:'迎战',bag:'强化'})){
   byId(id).dataset.title=title
   byId(id).addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse')return
    const label=byId(id).getAttribute('aria-label')
    const hint=root.querySelector('.hint')
    if(label&&hint){hint.textContent=label;hint.classList.add('describe')}
   })
   byId(id).addEventListener('pointerleave',()=>{
    const hint=root.querySelector('.hint')
    if(hint){hint.textContent='';hint.classList.remove('describe')}
   })
  }
  byId('front').insertAdjacentHTML('afterbegin','<strong id="waveLabel"></strong>')
  const front=byId('front')
  new MutationObserver(()=>byId('waveLabel').textContent=front.getAttribute('aria-label').replace('，','　')).observe(front,{attributes:true,attributeFilter:['aria-label']})
  byId('skip').title='跳过演示'
  byId('belt').insertAdjacentHTML('beforebegin','<div class="hint" aria-hidden="true"></div>')
 }
 return {mount,face,reward,figure,
  palette:{cobalt:'#956328',violet:'#704435',dark:'#281c18',milk:'#fff2d6'},
  realms:{orrery:'爱琴海',nave:'碧海',titan:'朱砂',library:'琥珀',sea:'风暴',babel:'晚霞',moon:'月夜'}}
}
