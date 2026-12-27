let thumbnail
function createUI(){
 const find=id=>document.getElementById(id)
 function mount(){
  const lab=entry==='bridge'
  document.body.classList.add(lab?'laboratory':'player')
  document.body.insertAdjacentHTML('afterbegin','<canvas id="kSky" aria-hidden="true"></canvas><div id="grain"></div>')
  const film=document.createElement('canvas'),c=film.getContext('2d')
  film.width=film.height=240
  const pixels=c.createImageData(240,240)
  let seed=127
  for(let i=0;i<pixels.data.length;i+=4){
   seed=Math.imul(seed,48271)>>>0
   const v=seed>>>24
   pixels.data.set([v,v,v,255],i)
  }
  c.putImageData(pixels,0,0)
  find('grain').style.backgroundImage='url('+film.toDataURL()+')'
  const brand='<strong class="kBrand">'+logo+'DEMO K-27</strong>'
  const world=find('world')
  if(lab){
   world.setAttribute('aria-label','DEMO K-27 LAB。点击加号建塔，点击横栏建墙，拖动角色换层，拖空地平移。')
   const backlink='<a class="toHome" href="'+links.crossing+'#home" title="回到主界面">'+brand+' <b>LAB</b></a>'
   document.body.insertAdjacentHTML('beforeend',backlink)
   if(!location.hash)try{history.replaceState(null,'','#lab')}catch{location.hash='lab'}
   const header=new MutationObserver(()=>{
    for(let art of document.querySelectorAll('#pane .angelPaint:empty,#pane .benediction:not([data-printed])')){
     art.dataset.printed='1'
     art.querySelector('svg')?.remove()
     art.insertAdjacentHTML('afterbegin',pilotPrint(art.classList.contains('bell')))
    }
   })
   header.observe(find('pane'),{childList:true,subtree:true})
   return
  }
  world.setAttribute('aria-label','DEMO K-27。选择工事后点塔位换防，点击桥面移动法师。')
  const home=find('home'),title=home.querySelector('.title')
  home.querySelector('.insignia').innerHTML=logo+'<span>ОРБИТА &nbsp; / &nbsp; 1967</span>'
  home.querySelector('h1').innerHTML='<span>DEMO</span>'+lettering+'<i class="sr"> K-27</i>'
  home.querySelector('.rule').innerHTML='<b>ОРБИТАЛЬНАЯ ОБОРОНА</b><i>★</i>'
  title.insertAdjacentHTML('beforeend','<a id="kLab" href="'+links.bridge+'">'+logo+' 实验室 <span>LAB &nbsp; ↗</span></a>')
  home.insertAdjacentHTML('beforeend','<div id="sphere" aria-hidden="true"></div>'+
   '<button id="rig" aria-pressed="false" title="可拖动卫星旋转">'+stamp('<path d="M50 4 97 26 50 49 3 26ZM6 43l44 21 44-21v12L50 77 6 55zm0 22 44 21 44-21v11L50 98 6 76z"/>')+' <span>拆解核心</span></button>'+
   '<div class="serial">КОНСТРУКТОРСКОЕ БЮРО &nbsp; ● &nbsp; 27 <i></i></div>')
  find('practice').textContent='强化试选'
  find('replay').textContent='观看演示'
  find('cinema').insertAdjacentHTML('beforeend',brand+'<span class="reel">● &nbsp; 自动演示</span>')
  find('lifePanel').insertAdjacentHTML('afterbegin',brand)
  find('crystal').innerHTML=portrait('core')
  for(let [k,label] of Object.entries({mage:'法师',rail:'双弩',mortar:'抛石台'}))find(k).dataset.label=label
  find('battle').insertAdjacentHTML('beforeend','<div id="kHelp"></div>')
  const note=find('kHelp'),battle=find('battle')
  battle.insertAdjacentHTML('afterbegin','<canvas id="plot" aria-hidden="true" hidden></canvas>'+
   '<button id="aerial" tabindex="-1" aria-label="雷达站，切换战术视图" title="战术视图 · V" hidden></button>'+
   '<button id="scope" aria-pressed="false" title="标示路线、塔位和前锋距核心的直线距离 · V">'+
    stamp('<g fill="none" stroke="currentColor" stroke-width="7"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="24"/><path d="M50 50 86 13"/></g><circle cx="28" cy="46" r="8"/>')+'战术</button>')
  const update=()=>{
   if(battle.hidden)return
   const id=battle.querySelector('#units .active')?.id
   const live=battle.classList.contains('live')
   note.textContent=id==='mage'?'点桥面指定法师驻点':id&&!live?'点亮起的塔位换防':live?'点桥面移动法师　·　星落就绪后可拖动瞄准':'拖动双弩或抛石台换防　·　点桥面移动法师'
  }
  const obs=new MutationObserver(update)
  for(const node of [battle,...battle.querySelectorAll('#units button')])obs.observe(node,{attributes:true,attributeFilter:['class','hidden']})
  find('choiceHeading').className=''
  find('choiceHeading').textContent='选择强化'
  find('choiceTip').className=''
  new MutationObserver(()=>{
   for(let b of find('hand').querySelectorAll('button')){
    const [label,detail]=upgrade[b.dataset.id]
    b.dataset.label=label;b.dataset.detail=detail
   }
  }).observe(find('hand'),{childList:true})
 }
 function figure(canvas,k){
  if(thumbnail?.(canvas,k))return true
  const c=canvas.getContext('2d')
  if(!c)return false
  const img=new Image()
  img.onload=()=>{
   c.fillStyle='#efe2c3';c.fillRect(0,0,canvas.width,canvas.height)
   const d=Math.min(canvas.width,canvas.height)
   c.drawImage(img,(canvas.width-d)/2,(canvas.height-d)/2,d,d)
  }
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(portrait(k).match(/<svg.*<\/svg>/)[0])
  return true
 }
 return {mount,face:portrait,reward,figure,
  palette:{cobalt:'#127e82',violet:'#b44c1f',dark:'#152429',milk:'#f9edcc'},
  realms:{orrery:'曙光厂区',nave:'北海基地',titan:'火星工场',library:'偏振观测站',sea:'海上平台',babel:'黄昏井架',moon:'月背哨所'}}
}
