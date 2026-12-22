'use strict'

// Fixed time step. All world distances are expressed in ground units.
const TAU = Math.PI * 2
const { sin, cos } = Math
const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n))
const mix = (a, b, f) => a + (b-a)*f
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const core = Object.freeze({x:0,y:0})
const dt = 1/60
const version = 1
function seeded(seed) {
  let x = seed >>> 0
  return () => {
    x = (x + 0x6D2B79F5) >>> 0
    let y = Math.imul(x ^ x >>> 15, 1 | x)
    y ^= y + Math.imul(y ^ y >>> 7, 61 | y)
    return ((y ^ y >>> 14) >>> 0) / 4294967296
  }
}
function sample(r, list) { return list[Math.floor(r()*list.length)] }
function shuffle(r, source) {
  const a = source.slice()
  for(let i = a.length-1; i > 0; --i) {
    const j = Math.floor(r()*(i+1))
    ;[a[i],a[j]] = [a[j],a[i]]
  }
  return a
}
const types = {
  saw: {
    name:'飞锯塔', cost:[6,6,9], range:5.8, tag:'往返切割',
    desc:'锯片往返各能命中一次。站在侧翼的接锯手可以把回程拉向自己。',
    level:['三枚锯片','四枚锯片，回转加快'],
    branches:[
      ['回锋','五枚锯片，回程伤害翻倍。'],
      ['绞盘','飞锯在最远处盘旋，持续切割附近敌人。']
    ]
  },
  wall: {
    name:'折墙', cost:[3,4,6], range:0, tag:'拦截与齐射',
    desc:'拦住地面部队。点墙向前齐射，从墙上拖动可以瞄准集火。受损会失去弹药，下一波复原。',
    level:['九根杆，耐久 112','十一根杆，耐久 188'],
    branches:[
      ['棘面','十三根杆，持续刺伤抵墙的敌人。'],
      ['弹簧','耐久耗尽时自动齐射。主动发射后可重组一次。']
    ]
  },
  pod: {
    name:'花舱', cost:[5,5,8], range:5, tag:'追击补漏',
    desc:'花瓣兵在敌人接近时展开，能越过折墙射击，优先追赶漏过防线的目标。',
    level:['三名花瓣兵','四名花瓣兵，射速提升'],
    branches:[
      ['繁花','六名花瓣兵，多路追击。'],
      ['连心','花瓣兵的飞针会跳向附近另一个目标。']
    ]
  },
  rail: {
    name:'双弩塔', cost:[4,5,8], range:7.4, tag:'贯穿重甲',
    desc:'两条弩臂交替开火，优先瞄准重甲。弩箭能穿透同一条直线上的多个目标。',
    level:['交替发射','射速和穿甲伤害提升'],
    branches:[
      ['钉枪','命中重甲时造成额外伤害，并使它短暂停步。'],
      ['分弦','每次射出两枚向两侧分开的穿透箭。']
    ]
  },
  bell: {
    name:'震钟', cost:[5,6,8], range:3.25, tag:'震击减速',
    desc:'震伤并减速范围内的敌人。把它安在墙后，给飞锯留出下一轮的时间。',
    level:['减速 48%','减速 60%，缩短间隔'],
    branches:[
      ['重锤','扩大震荡范围，并把地面来敌向后推。'],
      ['余响','主震后再敲一次，能连续拦住两拨敌人。']
    ]
  },
  mortar: {
    name:'抛石台', cost:[6,6,9], range:12, minRange:4.5, tag:'远程轰击',
    desc:'越过前排，向聚在一起的地面敌人抛出石弹。近处 4.5 格是盲区，适合隔着折墙轰击。',
    level:['射程 12 格，落点范围伤害','弹丸变重，装填加快，射程增至 13 格'],
    branches:[
      ['重砸','扩大爆炸范围，震晕地面敌人。'],
      ['碎星','石弹落地后裂成三枚，短暂腾空后再次爆炸。']
    ]
  },
  well: {
    name:'回收井', cost:[5,5,7], range:3.65, tag:'收集零件',
    desc:'收集附近敌人的碎片，满后在波末产出零件。每份碎片只归最近的一口井。战时点井可消耗存量震伤周围敌人。',
    level:['收集 8 份换 1 零件','收集 12 份换 2 零件'],
    branches:[
      ['铸模','收集 15 份换 3 零件，扩大收集范围。'],
      ['复原','集满时修复浮核 1 点，每波一次。仍可换 2 零件。']
    ]
  }
}
const keys = Object.keys(types)
const formations = {
  arc:{
    name:'回旋', title:'弥', color:'blue', skill:'回环',
    text:'带一座飞锯塔、一面折墙和一座花舱出发。弥接过的锯片会多切一段。',
    effect:'引导飞锯时额外造成 35% 伤害。',
    start:[['saw',-2.55,4.25],['wall',.1,6.35],['pod',2.7,2.1]], parts:8
  },
  forge:{
    name:'铸线', title:'岑', color:'violet', skill:'锐角',
    text:'两座双弩与两面折墙守住窄口。岑靠近双弩时，弩臂会亮起，射速提高 28%。',
    effect:'距岑 3.6 格内的双弩攻速提高 28%。',
    start:[['rail',.27,3.2],['wall',0,6.4],['wall',-4.28,6.4],['rail',3.29,2.15]], parts:7
  },
  swarm:{
    name:'花群', title:'初', color:'lime', skill:'双生',
    text:'两座花舱跟随震钟展开。初的同伴会从每座花舱额外孵出一名花瓣兵。',
    effect:'每座花舱额外放出一名花瓣兵。',
    start:[['pod',-2.65,2.3],['pod',2.65,2.3],['bell',0,4.2]], parts:6
  }
}
const enemies = {
  bud:   {name:'芽群', hp:25, speed:1.42, hit:1, r:.32, bite:4, tip:'成群推进。让飞锯穿过整队。'},
  husk:  {name:'眠茧',special:true,tip:'在阵地侧翼醒来。点茧让角色靠近，可收养一名跟随到本波结束的花瓣兵。放任孵化会冒出一群幼芽。'},
  seed:  {name:'幼芽', hp:13, speed:1.83, hit:1, r:.23, bite:3, tip:'从紫壳裂口钻出，跑得很快。'},
  drum:  {name:'滚筒', hp:257, speed:1.02, hit:3, r:.65, bite:18, heavy:true, tip:'沿直线碾压折墙。双弩优先瞄准它。'},
  split: {name:'裂壳', hp:65, speed:1.19, hit:2, r:.49, bite:8, tip:'破裂后生出两只幼芽，留意后排。'},
  dart:  {name:'疾刺', hp:37, speed:1.56, hit:2, r:.33, bite:7, tip:'穿过前线时加速冲刺，震钟可以打断冲刺。'},
  wing:  {name:'浮翼', hp:48, speed:1.6, hit:2, r:.37, bite:0, air:true, tip:'越过墙体飞行，花瓣兵擅长追击它。'},
  ward:  {name:'护灯', hp:92, speed:1.01, hit:2, r:.43, bite:7, tip:'为附近同伴分担伤害。范围打击可以一起击碎。'},
  ram:   {name:'撞角', hp:184, speed:1.26, hit:3, r:.57, bite:32, heavy:true, tip:'第一次撞墙造成重击，若被减速就会失去冲力。'},
  siege: {name:'投矛架', hp:139, speed:1.1, hit:2, r:.57, bite:12, heavy:true, tip:'停在外圈蓄力 4 秒，投矛使浮核损失 2 点耐久。用折墙挡住投矛，或在蓄力结束前击破它。发射后会继续推进。'},
  prism: {name:'棱盾', hp:94, speed:1.06, hit:3, r:.57, bite:18, heavy:true, shield:74, tip:'外层晶盾先吸收伤害。震钟和回收井对盾造成双倍伤害，破盾后用双弩收尾。'},
  mender:{name:'缀星', hp:60, speed:1.17, hit:2, r:.42, bite:5, tip:'每 2 秒修复 3.6 格内受伤最重的同伴或未破的晶盾，对审判者无效。集中火力破盾，或用震晕打断修复。'},
  blink: {name:'折跃', hp:39, speed:1.59, hit:2, r:.34, bite:6, tip:'第一次触墙时闪到墙后。减速或震晕可封住这次闪跃，也可以用两排墙拦住它。'},
  crown: {name:'冠轮', hp:495, speed:.84, hit:5, r:.83, bite:24, heavy:true, tip:'精英滚筒。护甲开裂时会呼唤援军。'},
  king:  {name:'铁冕', hp:1745, speed:.69, hit:80, r:1.02, bite:36, heavy:true, boss:true, tip:'撕裂整面折墙，半血后加速。让双弩对准它的正面。'},
  nest:  {name:'空巢', hp:1670, speed:.68, hit:80, r:.93, bite:24, heavy:true, boss:true, tip:'每次裂开都会释放幼芽。别把所有火力留在前线。'},
  gale:  {name:'逆风', hp:1670, speed:.68, hit:80, r:.93, bite:27, heavy:true, boss:true, tip:'召来浮翼并释放脉冲，短暂打断最近的塔。分散火力。'}
}
const foe = enemies
const days = ['初醒','裂隙','逆风','共生','重围','回声','审判']
const chapters = [
  ['初次碰撞',27,'train'], ['左右试探',40,'wings'], ['滚筒阵',48,'iron'], ['裂壳出巢',55,'eggs'],
  ['潮头',55,'flood'], ['两路急行',56,'haste'], ['空心甲',60,'eggs'], ['冠轮',65,'elite'],
  ['越墙',58,'air'], ['交错',61,'wings'], ['冲阵',62,'haste'], ['长翼',70,'air'],
  ['灯下',62,'ward'], ['两面夹击',64,'wings'], ['撞角',67,'ram'], ['双生',72,'elite'],
  ['群飞',65,'air'], ['暗涌',68,'eggs'], ['拱卫',70,'ward'], ['满潮',76,'flood'],
  ['叩门',68,'ram'], ['强袭',71,'haste'], ['旧影',73,'omen'], ['最后的冠轮',79,'elite'],
  ['余震',70,'omen'], ['列阵',74,'iron'], ['暴风眼',80,'omen'], ['归来者',90,'trial']
]
const judgeTypes = [
  {boss:'king',sign:'地面传来两次沉闷的滚动声。',echo:'白墙上出现了与滚筒同宽的压痕。',kin:'ram',story:'那道最深的压痕，停在最后一块白砖前。'},
  {boss:'nest',sign:'空壳里还留着细碎的呼吸声。',echo:'每一块剥落的紫壳下，都藏着一对幼芽。',kin:'split',story:'壳里孵出的最后一群幼芽，第一次转身背向了浮核。'},
  {boss:'gale',sign:'从来没有过风的地方，落下一枚翅片。',echo:'钟声突然中断，头顶有一群东西掠过。',kin:'wing',story:'空中最后一道振翅声散去，花舱重新展开。'}
]
function trialInfo(seed) { return sample(seeded(seed ^ 0x1247AC), judgeTypes) }
function runInfo(mode, index) {
  const perDay = mode === 'journey' ? 4 : 1
  const day = 1 + Math.floor(index/perDay)
  const beat = index%perDay + 1
  const short = perDay === 1
  const chapter = short ? [0,5,8,14,18,22,27][index] : index
  const [name,seconds,style] = chapters[chapter]
  return {name,day,beat,perDay,chapter,style,short,seconds:short?[18,23,26,31,35,39,49][index]:seconds,
    night:beat===perDay,final:index+1===perDay*7,total:perDay*7}
}

// A chapter defines the rhythm. A seeded stream changes routes and escorts,
// independent of combat, frame rate, or the number of pieces drawn on screen.
function schedule(seed, mode, index) {
  const {day,style,chapter,short,seconds,night,final} = runInfo(mode,index)
  const rand = seeded(seed ^ Math.imul(287017,chapter+1) ^ (short ? 99 : 0))
  const trial = trialInfo(seed)
  const wave = []
  const lane = () => sample(rand,[-3.55,0,3.55])
  const side = () => rand()>.5 ? 3.55 : -3.55
  const add = (at,k,x,n=1) => {
    wave.push({at:Math.max(0,Math.round(at*10)/10), k,x,n})
  }
  const styleList = {
    train:['bud'], wings:['bud','bud','drum'], iron:['drum','drum','bud'],
    eggs:['split','split','bud'], flood:['bud','bud','bud','split'],
    haste:['dart','dart','bud'], elite:['drum','bud','split','dart'],
    air:['wing','wing','dart','bud'], ward:['ward','drum','split','bud'],
    ram:['ram','ram','drum','dart'], omen:[trial.kin,trial.kin,'bud','drum'],
    trial:[trial.kin,trial.kin,'ward','drum','bud']
  }
  const interval = day===1 ? 4.7 : day<4 ? 4.2 : day<6 ? 3.8 : 3.5
  const beats = Math.max(4,Math.round(seconds/interval))
  const mirror = side()
  const regular = (at,k,x,extra=0) => {
    const count = {bud:5+Math.floor(day*.72),split:2+Math.floor(day/3),
      dart:3+Math.floor(day/2.3),wing:3+Math.floor(day/2),drum:1,ward:1,ram:day>=7?2:day===6&&Math.floor(at)%3!==0?2:1}
    add(at,k,x,count[k]+(k==='bud'?extra:0))
    if(k==='ward') add(at,'bud',x,4+Math.floor(day*.65))
  }
  for(let i=0;i<=beats;i++){
    const at = i===0?0:i===beats?seconds:seconds*i/beats+(rand()-.5)*.72
    if(chapter===0 && i===0){
      add(0,'drum',0);add(0,'bud',0,6)
      add(2.9,'bud',-3.45,4)
      continue
    }
    if(final && i===beats){
      add(at,trial.boss,0)
      add(at,trial.kin,mirror,trial.kin==='ram'?1:3)
      add(at,'bud',-mirror,6)
      continue
    }
    if((style==='elite' || short && (day===3 || day===6)) && (i===beats || !short && day>=4 && i===Math.floor(beats*.45))){
      add(at,'crown',i===beats ? 0 : mirror)
      if(day>=4)add(at,'bud',i===beats?mirror:-mirror,6)
      continue
    }
    if(style==='train'){
      if(i===beats){ add(at,'drum',mirror); add(at,'bud',0,6) }
      else if(i===2){ add(at,'drum',0);add(at,'bud',0,4) }
      else add(at,'bud',i===1?mirror:lane(),5+i%3)
      continue
    }
    const forced = i===0 || i===beats || i%4===2
    let key = forced ? styleList[style][0] : sample(rand,styleList[style])
    let x = i%2===0 ? mirror : -mirror
    if(style!=='wings' && style!=='haste')x = i%3===0?0:lane()
    if(style==='iron')x = [0,mirror,-mirror][i%3]
    regular(at,key,x,i===beats?2:0)
    const flank = x===0 ? side() : -x
    const double = (i===0 && day>1) || i===beats || (day===1 ? i%4===3 : i%3===1)
      || (day>=4 && i%2===0) || (day>=6 && rand()<.63)
    if(double){
      const troop = day===1?'bud':day<3?sample(rand,['bud','split','dart']):
        sample(rand,['bud','bud','split','drum',day>=4?'ram':'wing','dart'])
      regular(at, troop, flank)
    }
    if(day>=5 && i>0 && (i%5===3 || (night && i===beats-1))) {
      const third = x===0?-flank:0
      regular(at,style==='omen'?trial.kin:sample(rand,['bud','wing','drum']), third)
    }
  }
  // A visible pincer between the regular packs. Its early warning uses the same coordinates.
  if(chapter>0&&day<=5){
    const r=seeded(seed^Math.imul(1977,chapter+39))
    const times=day===1?1:(short||night)?2:1
    for(let i=0;i<times;i++){
      const at=Math.round(seconds*(i+1)/(times+1))+1
      const x=r()>.5?3.82:-3.82
      const insert=(delay,k,n,side,y)=>wave.push({at:at+delay,k,n,x:side,y,flank:true})
      const k=day===1?'bud':day===2?'dart':day===3?'wing':day===4?'ram':i===1?'ward':'split'
      const crown=day===5||day>=3&&i>0
      insert(0,crown?'crown':'drum',1,-x,9.72)
      insert(.88,k,(short?[0,8,7,7,2,4]:[0,6,3,4,1,2])[day],x,short?7.75:8.65)
      if(day>=4)insert(1.38,'bud',6,x,10.5)
    }
  }
  // Separate stream for side events. The player's actions never reroll the next wave.
  if(day>1 && (short?[2,4,5,6,7].includes(day):[5,7,9,12,15,16,18,21,23,25,27].includes(chapter))){
    const events=seeded(seed^Math.imul(59171,chapter+127))
    const sign=events()<.5?-1:1
    const n=day>=4&&!short?2:1
    for(let i=0;i<n;i++){
      const at=Math.round(seconds*((i+1)/(n+1)+.11*(events()-.5)))
      wave.push({k:'husk',at,n:1,x:(i? -sign:sign)*(3.84+.35*events()),y:4.58+1.28*events()})
    }
  }
  return wave.sort((a,b)=>a.at-b.at)
}
function moneyFor(mode, index, arena=false) {
  const r=runInfo(mode,index)
  if(arena)return r.short ? 21 : r.night ? 7 : 4
  return r.short ? 14 : r.night ? 6 : 3
}
function enemyScale(s,level,beat) {
  const r=level?{day:level,beat}:runInfo(s.mode,s.index)
  const growth=s.arena?.24:.31
  return (1 + (r.day-1)*growth+(r.day-1)**2*(s.arena?.019:.023) + (r.beat-1)*.045) * (s.danger ? 1.22 : 1)
}

// Choices are rules that can interact with other towers. Cards are never sold for money.
const gifts = {
  grind: {name:'碎刃',k:'saw',desc:'锯片切破敌人时，飞出三片能击穿附近目标的碎刃。'},
  reel: {name:'牵引',k:'saw',desc:'回程的锯片会拖慢敌人。被接锯手引导的锯片还能击退它们。'},
  echo: {name:'钟摆',k:'bell',desc:'震钟命中三个敌人时，让最近的飞锯或双弩提前出手。'},
  frost: {name:'脆壳',k:'bell',desc:'被减速的敌人承受的伤害提高 32%。'},
  hedge: {name:'倒刺',k:'wall',desc:'墙前的敌人被钉住，受到双弩和锯片的伤害提高 40%。'},
  seedbed: {name:'生根',k:'pod',desc:'敌人靠近浮核时，每座花舱在其脚下长出一道临时矮墙。每波两次。'},
  bloom: {name:'伴生',k:'pod',desc:'每座花舱多放出一个花瓣兵。击碎裂壳时，花瓣兵立即补射。'},
  quiver: {name:'回音箭',k:'rail',desc:'穿过重甲的弩箭会从命中点再飞向另一名敌人。'},
  magnet: {name:'磁轨',k:'rail',desc:'弩箭穿过己方折墙后变粗，额外造成 55% 伤害。'},
  thorns: {name:'残响',k:'wall',desc:'折墙被撞碎或射出后，留下短暂的减速阵。'},
  bank: {name:'复利',k:'well',desc:'每波结束，手中每存 8 个零件就多得 1 个，最多 2 个。'},
  forge: {name:'再铸',k:'well',desc:'回收井集满时，修复附近的折墙。射出井内碎片后可再次触发。'},
  jump: {name:'跃迁',k:'pilot',desc:'接锯手移动更快，抵达指定位置时震伤并减速周围敌人。冷却 5 秒。'},
  tide: {name:'潮汐',k:'core',desc:'每波首次有敌人接近浮核时触发冲击波，震退并伤害敌人。'},
  repair: {name:'再生',k:'core',desc:'每波结束恢复 1 点耐久。现在立刻恢复 3 点。'},
  overdrive: {name:'热机',k:'core',desc:'每支新队伍入场后，所有攻击塔在 1.5 秒内加速 30%。'},
  shell: {name:'钝甲',k:'core',desc:'每波抵挡前两次漏敌造成的各 2 点伤害。无法抵挡审判者。'},
  relay: {name:'交接',k:'pilot',desc:'接锯手接到锯片后向最近的三个目标发射飞针。'}
}
function offer(seed,day,owned) {
  const pool=Object.keys(gifts).filter(k=>!owned.includes(k))
  const random=seeded(seed ^ Math.imul(day+2,71245671))
  const list=shuffle(random,pool)
  const one=list.find(k=>['core','pilot'].includes(gifts[k].k)) || list[0]
  const two=list.find(k=>gifts[k].k!==gifts[one].k)
  const three=list.find(k=>k!==one&&k!==two&&gifts[k].k!==gifts[two].k)
  return shuffle(random,[one,two,three])
}
const giftUnits={
  grind:'碎刃击破',reel:'回程减速',echo:'提前出手',frost:'增伤命中',hedge:'增伤命中',seedbed:'临时生根',
  bloom:'增援花瓣兵',quiver:'追加弩箭',magnet:'穿墙弩箭',thorns:'留下减速阵',bank:'额外零件',
  forge:'修复墙体耐久',jump:'落地震击',tide:'浮核震退',repair:'恢复浮核耐久',overdrive:'热机启动',
  shell:'抵挡伤害',relay:'接锯联动'
}

const journalPages=[
  ['缺口','弥把锯片递给刚出舱的小家伙。它伸出一根手指，勾住了中间的孔。弥低头看着手上的绷带。这个动作，她昨天练了五十六遍。'],
  ['背面','折墙背面刻着一排身高线。最矮的那条才到我膝盖。岑说，昨天这面墙刚从他手里铸出来。'],
  ['旧课本','“二十一世纪是生物的世纪。”扉页上有人补了一行小字。2025 年，我们还在教机器学习。五十四年后，第一只幼体生来就记得母亲的手艺。'],
  ['认亲','初跑出去，抱回一枚紫壳。她把耳朵贴上去，敲了两下，又敲一下。茧里也响了两下，又一下。这是我们换岗的暗号。'],
  ['门牌','挖开浮核底下的灰，找到一块旧门牌。上面有十三个名字。最后三个，弥、岑、初。前十个在我们的敌情簿上。'],
  ['第六封信','“给下一班值夜的人。我们守了六天。天快亮的时候，门外有人叫了我的小名。你要是听到我喊你，千万别开门。”'],
  ['安息日','第七日，造物者休息了。整座工房静下来。门外那东西走得很慢，每过一面墙，它都要停下来量一次身高。']
]
const afterwords={
  king:'岑卸下铁冕最厚的一块甲，翻过来，钉在墙背面。最矮的那条身高线，终于有了名字。',
  nest:'清早，孵化室里多了十三枚卵。初在每只壳上敲了三下。最远的那只没按暗号回敲，它自己编了一段。',
  gale:'弥从风里捡回一片旧翼。她伸出食指去勾中间的孔，停了一下。这是她第一回见到这种东西。'
}
