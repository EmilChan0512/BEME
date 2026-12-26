'use strict'
// Explanations stay in the scrollable editor so they work with touch and zoom.
const LabHelp=(()=>{
 const notes={
  stackLimit:'全场共用，含最底层。设为 1 就不能叠人，层数越多，轻怪越容易够到墙顶。',
  gravity:'敌人腾空后每秒增加的下落速度。相同起跳速度下，重力越大，飞得越低、落得越快。',
  mass:'所有敌人的质量乘以此值，重甲再乘 1.65。越重越难掀飞，同速撞墙时冲击越强。',
  inertia:'地面敌人被震钟击飞时保留的前进速度比例。0 表示不带入，1 表示全部保留。',
  impact:'放大落地自伤、砸伤、滑行碰撞和空中撞墙的伤害。1 为原值，0 只保留动作。',
  radius:'敌人摔落时，以落点为中心能砸到周围地面敌人的距离，单位为格。重甲落地半径再乘 1.4。',
  transfer:'滑行中的敌人撞上同伴时，数值越大，传给对方的冲量越大。0 关闭滑行碰撞。',
  drag:'敌人被撞开后滑行速度衰减的快慢。数值越大，滑得越短。',
  stride:'这种地面重甲每前进多少格重踏一次。步幅越小，落脚越频繁。每只独立累计路程。',
  tremor:'从重甲落脚点向外量的格数。范围内的折墙会受震，轻怪可能被掀飞。越远越弱，设为 0 关闭两种效果。',
  quake:'这种重甲落脚时对范围内折墙的基础伤害。质量越大、离墙越近，伤害越高。设为 0 仍可掀飞轻怪。',
  shove:'这种重甲落脚时掀飞附近地面轻怪的力度。离落脚点越近，飞得越高。设为 0 仍能震伤折墙。',
  ram:'这种地面敌人撞墙时，实际速度至少 3 格/秒且蓄力超过 25% 才能冲撞。倍率越高越伤墙，0 关闭冲撞。',
  runup:'这种敌人从零蓄力到满力要前进的格数。距离越短，越快积满冲撞威力。',
  recoil:'这种敌人冲撞后若墙还在，按撞击速度的多少倍弹回。弹墙分支另有反弹倍率。',
  sway:'这种飞行敌人左右偏离航线的幅度，单位为格。越大越容易躲开直射弩箭。',
  bob:'这种飞行敌人上下起伏的幅度，单位为格。0 表示保持飞行高度。',
  flutter:'这种飞行敌人每秒摆动的基础频率。越大变向越快，0 让摆动停在固定位置。',
  air:'该敌种沿空中路线飞行，地面的重踏和助跑冲撞暂停生效。',
  pulse:'震钟敲响后，声波每秒向外扩散多少格。越快越早命中，不改变攻速和射程。下一道声波生效。',
  lift:'原型震钟命中地面敌人时向上抛起的力度，也用于详情里的手动击飞。越大飞得越高，重甲更难抛起。',
  lead:'双弩发射有飞行时间的弩箭时，按飞行敌人预计前进距离的百分比提前瞄准。0 瞄准原位，弹速为 0 时无效。',
  push:'双弩命中被抛到空中的敌人时向后推的力度。每次腾空只推一次，0 关闭击退。',
  arc:'抛石台炮弹在弹道中点额外抬高的格数。只改变弧线，不改变爆炸范围或飞行时间。',
  gust:'抛石台爆炸时将地面敌人向外推、把悬空敌人往下砸的力度。越靠近爆心，地面推力越大。',
  burn:'抛石台爆炸命中后，每秒对该敌人造成的灼烧伤害。设为 0 不再点燃。',
  bleed:'飞锯命中后，敌人每移动一格受到的裂伤伤害。停在原地不扣血，0 关闭裂伤。',
  chain:'花舱原型命中后，每次电弧能传到多少格内的另一名敌人，最多再传两次。0 关闭传导。',
  jolt:'花舱原型命中、传导或雷引电网触发后，敌人麻痹的秒数。麻痹期间无法前进，飞行摆幅也会减小。',
  count:'本次出场的敌人总数，包含混编敌人。',
  spacing:'相邻两名敌人出场相隔的秒数。越小，队伍越密集。',
  every:'每隔这么多只就把其中最后一只换成混编敌人。例如设为 5，第 5、10、15 只都会替换。',
  support:'启用后，在主塔旁放置一座辅助双弩。总伤害包含它的输出。',
  opening:'本场开战后，这座塔最早可以第一次开火的秒数。开火后再改，下次试打生效。',
  height:'折墙顶端离地的格数。轻怪叠得够高就能攀越，腾空敌人低于墙顶时会撞墙。',
  damage:'当前等级的单次基础伤害，实际伤害还受命中方式、目标和分支效果影响。',
  rate:'每秒的基础开火次数。实际开火还需要有可攻击的目标。',
  range:'从塔到目标的最大作用距离，单位为格。回收井在这个范围内收集残片。',
  aimed:'双弩俯射或对空射击时每次命中的基础伤害。',
  width:'攻击轨迹的判定半径，单位为格。数值越大，偏离轨迹的敌人也越容易被命中。',
  blades:'飞锯原型每轮发射的锯片数量，单片往返各可命中一次。',
  delay:'同一轮相邻两片飞锯发射的时间差，单位为秒。',
  spread:'一轮飞锯的散射角度，单位为弧度。数值越大，覆盖越宽。',
  blast:'抛石台炮弹落点周围的爆炸半径，单位为格。',
  blind:'离抛石台不足这个格数的敌人不能被选为炮击目标。',
  fuse:'抛石台锁定落点后，炮弹飞出前等待的秒数。',
  slow:'震钟命中后，敌人减速持续的秒数。',slowPct:'震钟命中后，敌人移速降低的百分比。',
  stun:'命中后让敌人眩晕的秒数。0 表示不附加眩晕。',
  guard:'折墙受到攻击、重踏或地面冲撞时减免的伤害百分比。',
  crash:'腾空敌人撞上折墙时，墙减免的伤害百分比。',
  scrap:'回收范围内每击败一名普通敌人获得的残片数。',heavyScrap:'回收范围内每击败一名重甲敌人获得的残片数。',
  per:'回收井每兑换一个零件或触发一次分支能力需要的残片数。',cap:'原型回收井在这次试打中最多兑换的零件数。',
  cost:'建造或升至当前等级需要的零件数，用于统计累计造价。',
  speed:'该敌种每秒前进的基础格数，减速和阻挡会影响实际速度。',
  hit:'这种敌人到达终点时对核心造成的伤害。',bite:'这种敌人贴住折墙时每秒造成的持续伤害，与冲撞分开计算。',
  r:'该敌种的碰撞半径，单位为格。影响占位、堆叠和命中判定。',
  cutInterval:'驻锯停下后，相邻两次切割之间的秒数。',jumpRange:'弹锯每次寻找下一个地面目标的最大距离，单位为格。',
  jumpPower:'弹锯每次命中的伤害相对于基础伤害的倍数。',pitStop:'进入弹坑时停止移动的秒数，重甲停顿更短。',
  pitGrace:'敌人脱坑后，免疫其他弹坑的秒数。',
  anchor:'锚箭命中地面敌人后，将其钉在原地的秒数。命中冰棺时不会破冰。',
  tether:'牵索收紧时把前后两个目标拉向彼此的力度，重甲受到的拉力效果更小。',
  gather:'引潮把地面轻怪拉向震钟的最高速度，单位为格/秒。',
  hammer:'落槌将飞行或腾空的敌人压向地面时的最低下落速度，单位为格/秒。',
  rotor:'驻锯抵达目标后留在原地切割的秒数。',bounce:'一片弹锯最多命中的不同地面敌人数，含首次命中。',
  sticky:'寄雷附着在敌人身上等待撞墙或落地引爆的最长秒数。',pit:'炮击后弹坑留在地面上的秒数。',
  seed:'寄生目标死亡后，藤蔓留在原地拦截后续敌人的秒数。',arcnet:'两名目标间的电网维持多少秒，穿线的敌人受到电击。',
  spring:'弹墙挡住冲撞时，按敌人当时移速的多少倍将其弹回。',echo:'声波撞上鸣墙后，从墙面向周围再扩散多少格。',
  magnet:'磁井消耗残片后，附近地面重甲被拉向井的初始速度，单位为格/秒。',forge:'每次消耗残片修复的折墙耐久值。墙已倒塌时无法修复。',
  auto:'法阵冷却结束且满足触发条件时自动施放。关闭后可手动施放。',
  site:'法阵中心沿道路的坐标，单位为格。数值越大，越靠近终点。',area:'法阵中心向外生效的距离，单位为格。',
  period:'两次施法之间至少间隔的秒数，上一个法阵结束后才能再次施放。',holdTime:'每次施法后法阵维持的秒数。',
  exitX:'敌人穿过入口后返回的道路坐标，必须在入口后方。',threshold:'达到此单次伤害即可破冰，落地和碎冰波及也能破冰。',
  breakPower:'每次碎冰对周围敌人造成的伤害。',shardRadius:'碎冰时可波及周围敌人的距离，单位为格。',
  altitude:'星井将敌人抬起的目标高度，单位为格。质量越大，抬得越低。',plunge:'星井释放时，敌人开始下落的速度，单位为格/秒。',
  share:'每名被连接的同伴额外承受实际损血的百分比。',links:'一次施法最多连接的敌人数。'
 }
 function describe(id,tower){
  if(id==='heavy')return tower?'双弩平射命中重甲时的基础伤害倍数。':'该敌种按重甲处理。物理实验中质量乘 1.65，走在地面时可以重踏。'
  if(id==='hp')return tower?'折墙可承受的最大伤害，耐久为 0 时倒塌。':'该敌种每只的最大生命。试打中修改会保留当前生命比例。'
  if(id==='duration')return (tower==='saw'?'飞锯的裂伤':'抛石台的灼烧')+'每次命中后持续的秒数，再次命中刷新时长。'
  if(id==='velocity')return '弹体每秒飞行的格数。'+(['rail','pod'].includes(tower)?'设为 0 时立即命中。':'越高越快到达目标。')
  return notes[id]
 }
 const heroNotes={
  hp:'英雄的最大生命，耗尽后暂时倒下。',speed:'英雄前往驻点时每秒移动的格数。',revive:'英雄倒下后等待复起的秒数。',
  reach:'英雄寻找敌人的距离，单位为格。近战普攻还需要贴近目标。',rate:'英雄每秒可进行的基础普攻次数，施法时会暂停普攻。',
  block:'英雄同时拦下的地面敌人数。设为 0 就不再阻拦。',power:'每次命中的基础伤害，连击或范围攻击分别结算。',
  cooldown:'技能出手后到下次可用的间隔秒数。',cast:'从开始施法到技能出手的秒数。移动会打断施法。',
  time:'技能效果持续的秒数。',min:'发动技能所需的最少目标数，还要满足技能的位置条件。',
  radius:'技能搜索或影响周围目标的半径，单位为格。',blast:'每颗落星命中时造成伤害的半径，单位为格。',
  gap:'同一轮中两次落星或机蜂齐射之间的秒数。',count:'一次施法产生的落星或机蜂数量。',width:'贯穿路线两侧各覆盖多少格。',
  pull:'引星涡向中心拉动地面敌人的最高速度，重甲更难拉动。',push:'反撞时推开目标的力度。',lift:'崩山击中地面敌人时的上抛力度。',
  shield:'列盾生效后可抵消的伤害量。',heal:'一次铸补最多恢复的折墙耐久，无法修复已倒塌的墙。',
  limit:'生命降到该百分比或更低时，满足技能的血量条件。',boost:'超频为出手时圈内开火的攻击塔增加的攻速百分比。',
  bleed:'割脉持续期间，目标每秒损失的生命。',line:'敌人前进到此横坐标时触发禁行。',vulnerable:'被烙印的目标受到工事攻击时额外承受的伤害百分比。',
  freeze:'命中后将敌人冻结的秒数。',lead:'施法时，按目标在前摇期间预计移动距离的百分比提前选择落点。'
 }
 function hero(id,slot,k){
  if(k==='trait')return Heroes.book[id].rule+'，数值表示'+Heroes.book[id].bonus+'。'
  if(slot==='net'&&k==='speed')return '地面目标的基础移速达到此值时也可触发缚翼，飞行目标不限移速。'
  if(['repair','verdict'].includes(slot)&&k==='limit')return '折墙耐久降到该百分比或更低时，满足技能的耐久条件。'
  if(slot==='overdrive'&&k==='radius')return '以珀铃为中心的覆盖距离，单位为格。出手时锁定圈内开火的攻击塔，移出后仍持续到期。'
  return heroNotes[k]
 }
 function button(id,label){
  return '<button type="button" class="labHelp" aria-label="'+label+'说明" aria-expanded="false" aria-controls="help-'+id+'">?</button>'
 }
 const note=(id,text)=>'<div class="labNote" hidden id="help-'+id+'">'+text+'</div>'
 function row(id,name,text,inputs,label=name){
  return '<div class="labValue"><span>'+name+button(id,label)+'</span>'+inputs+note(id,text)+'</div>'
 }
 function check(id,name,text,input){
  return '<div class="labFlag"><label class="labCheck">'+input+name+'</label>'+button(id,name)+note(id,text)+'</div>'
 }
 function toggle(b){
  const prev=root.querySelector('.labHelp[aria-expanded=true]')
  if(prev&&prev!==b){
   $(prev.getAttribute('aria-controls')).hidden=true
   prev.setAttribute('aria-expanded','false')
  }
  const panel=$(b.getAttribute('aria-controls'))
  panel.hidden=!panel.hidden
  b.setAttribute('aria-expanded',String(!panel.hidden))
  if(!panel.hidden)panel.parentElement.scrollIntoView({block:'nearest'})
 }
 const root=$('lab')
 root.addEventListener('click',e=>{
  const b=e.target.closest('.labHelp')
  if(b)toggle(b)
 })
 root.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return
  const b=root.querySelector('.labHelp[aria-expanded=true]')
  if(b){e.stopPropagation();toggle(b);b.focus()}
 })
 return {describe,hero,row,check}
})()
