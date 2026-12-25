'use strict'
// In combat a blessing is a sketch. Names and colour plates belong to the return archive only.
const ResearchUI=(()=>{
 const E=Voyage,F=Fortune,G=Growth
 const chapters={
  bell:{
   name:'加百列',gift:'回声之术',sign:'发辫上的小铃，迟了一拍。',
   clue:'第一口钟的内壁刻着一行小字。\u201c山那边，有人吗？\u201d',
   account:'她教铸钟人把回声留在铜里。后来有人问，那晚多出来的一声也是回声吗？',
   feat:'第七声',goal:'受赐福的震钟一次震荡命中至少 7 名敌人，守住该波。',
   story:'审判官问，谁回应了山下的祷告？她解下发铃，轻轻放在证人席上。'
  },
  rail:{
   name:'米迦勒',gift:'合弦之术',sign:'两支箭羽，一蓝一白。',
   clue:'弩臂上留着两道刻痕。一高一低，间距刚好够站两个人。',
   account:'她教人听弦。两个弩手放箭时，山谷里只能听见一声。小徒弟始终慢半拍。',
   feat:'一线穿云',goal:'受赐福的双弩一箭贯穿至少 3 名敌人，守住该波。',
   story:'那年天军大阅，最末一排的小弩手终于跟上了。她悄悄让全军等了他半拍。'
  }
 }
 const kinds=['rail','bell','saw','mortar','wall','pod','well']
 const levels=['—','Ⅰ','Ⅱ','Ⅲ']
 function veil(k){
  const bell=k==='bell'
  const hair=bell?'M93 43Q73 44 79 65T71 96L66 108M72 88Q61 85 68 79M70 97Q59 95 65 88M66 105q-8 0-8 11l-4 5 18 3-2-7q3-9-4-12M62 124l1 3':
   'M92 51Q74 65 64 59L43 32Q62 41 82 54L66 26 91 45M71 57L38 54 71 68M89 78Q61 83 63 64M85 84L73 126'
  return '<div class="benediction '+k+'"><svg viewBox="0 0 180 148" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">'+
   '<path d="M107 87Q140 73 171 31Q170 68 148 85L166 75Q153 96 119 102M127 89Q147 77 159 60M126 99Q147 95 151 87M57 85Q24 65 12 40Q10 72 38 91L20 81Q33 101 61 104"/>'+
   '<path d="M60 129Q66 106 88 99L93 86Q82 80 81 64Q69 29 99 26Q131 24 131 52L129 63L134 71L127 73Q125 89 111 89L112 99Q144 113 145 144M117 39Q115 56 89 67M133 51Q123 49 121 37M92 61Q91 80 77 85M110 96L98 111L87 97M87 35Q62 49 58 75"/>'+
   '<path d="'+hair+'"/><path stroke-width="3" d="M57 29L98 9L143 14L105 20Z M99 10L104 3L109 14L104 20Z"/></svg>'+
   '<span>赐福 · '+chapters[k].sign+'</span></div>'
 }
 function archive(records,open=false){
  const keys=Object.keys(chapters),total=keys.filter(k=>records[k]?.portrait).length
  return '<details class="angelBook"'+(open?' open':'')+'><summary>'+icon('book')+'授艺图鉴 <span>'+total+' / '+keys.length+' 画像</span></summary>'+
   keys.map(k=>{
    const c=chapters[k],r=records[k]||{},name=G.groups[k][0],mod=E.mods[E.blessings[k]][0]
    const art=r.portrait?'<div class="angelPaint '+k+'" role="img" aria-label="'+c.name+'的肖像"></div>':
     '<div class="sealed">'+icon(k)+'</div>'
    const body=r.clue?'<p class="hand">'+c.clue+'</p>':'<p>让持有「'+mod+'」的Ⅲ级'+name+'守过一波，带回第一条线索。</p>'
    const source=r.portrait?'<p>'+c.account+'</p>':'<p class="sealedHint">'+icon('lock')+'守住天梯井末波时，场上要有受赐福的'+name+'。</p>'
    const extra=r.clue?'<div class="angelFeat"><b>'+icon(r.story?'badge':'lock')+c.feat+'</b>'+
      (r.story?'<span class="angelStory">'+c.story+'</span>':c.goal)+'</div>':''
    return '<article class="angelPage">'+art+'<div><small>'+name+'　/　'+(r.portrait?c.gift:r.clue?'残页':'未发现')+'</small>'+
     '<h3>'+(r.portrait?c.name:'佚名')+'</h3>'+body+source+extra+'</div></article>'
   }).join('')+'</details>'
 }
 const nameOf=id=>E.mods[id][0]
 const parts={
  rail:['bows','barb','shower','rain'],bell:['echo','skyBell','snare'],saw:['coldBlade','twinBlade'],
  mortar:['quake','aftershock'],wall:['brace','cushion','burst','echoWall'],pod:['bloom','pollen'],well:[]
 }
 function tree(s,k){
  const [title]=G.groups[k],recipe=F.evolutions[k],bless=E.blessings[k]
  const live=s.towers.filter(t=>t.k===k),top=s.research[k]||0
  const tabs=kinds.map(id=>selectBtn('branch',id,icon(id)+G.groups[id][0],id===k)).join('')
  const costs=k==='well'?[0]:types[k].cost
  const path=costs.map((price,i)=>{
   const done=top>i,n=live.filter(t=>t.l===i+1).length
   return '<div class="'+(done?'studied':'')+'"><b>'+levels[i+1]+' '+(done?'已研究':'未研究')+'</b><span>'+
    (i===0&&['pod','well'].includes(k)?'地图自带':(i?'升级 ':'建造 ')+price+' 件')+'</span><em>'+(n?'在场 '+n+' 座':'')+'</em></div>'
  }).join('')
  const mods=parts[k].map(id=>'<span class="'+(F.has(s,id)?'obtained':'')+'" title="'+E.mods[id][1]+'">'+(F.has(s,id)?'✓ ':'')+nameOf(id)+'</span>').join('')
  const skills=Object.entries(G.list).filter(([,v])=>v.group===k).map(([id,v])=>{
   const rank=G.rank(s,id)
   return '<div><span>'+v.label+'</span><i>'+Array.from({length:G.max},(_,i)=>'<u'+(i<rank?' class="lit"':'')+'></u>').join('')+'</i><b>'+
    (rank?'+'+G.format(id,rank):'0/'+G.max)+'</b></div>'
  }).join('')
  let branches=''
  if(recipe){
   const [name,id,mod,detail]=recipe,rank=G.rank(s,id),got=F.has(s,mod),done=F.evolved(s,k)
   const need=[!got&&'取得「'+nameOf(mod)+'」',rank<G.max&&G.list[id].label+'再升 '+(G.max-rank)+' 层'].filter(Boolean)
   branches+='<section class="'+(done?'reached':'')+'"><b>'+icon(done?'check':'tool')+'进化 · '+name+'</b><span>'+nameOf(mod)+' ＋ '+G.list[id].label+' '+rank+'/'+G.max+'</span>'+
    '<strong>'+(done?'本轮已进化':need.join('，'))+'</strong><p>'+detail+'</p></section>'
  }
  if(bless){
   const active=live.some(t=>E.blessed(s,t))
   const need=[!F.has(s,bless)&&'取得「'+nameOf(bless)+'」',!live.some(t=>t.l===3)&&'在本图建成Ⅲ级'+title].filter(Boolean)
   branches+='<section class="blessPath '+(active?'reached':'')+'"><b>'+icon(active?'check':'eye')+'赐福 · 未署名</b><span>'+nameOf(bless)+' ＋ 单座Ⅲ级</span>'+
    '<strong>'+(active?'已显影 · 点开塔查看':need.join('，'))+'</strong><p>守过一波留下线索。天梯井末波仍有受赐福的'+title+'，即可解锁画像。</p></section>'
  }
  return '<div class="branchTree"><nav aria-label="选择塔种">'+tabs+'</nav>'+
   '<div class="blueprint"><div class="treeTitle">'+icon(k)+title+'<span>本图 '+live.length+' 座　·　本轮最高 '+levels[top]+'</span></div>'+
   '<div class="studyPath">'+path+'</div></div>'+
   '<div class="treeSkills">'+skills+'</div>'+(mods?'<div class="treeMods"><b>改装</b>'+mods+'</div>':'')+
   (branches?'<div class="treeEnds">'+branches+'</div>':sub('回收谷、回环堰自带回收井，波间可强化井区。'))+
   sub('首次升到对应等级即完成研究。拆塔、换图保留记录，重建从Ⅰ级开始。')+'</div>'
 }
 return {archive,tree,veil}
})()
