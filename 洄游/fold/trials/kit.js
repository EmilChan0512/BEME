'use strict'
// A plan only describes player choices. Rebuild effect values from the untouched
// range every time so removing a card cannot leave a modifier behind.
const TrialKit = (() => {
  const routes = {
    ice: ['anchor','frost'],
    impact: ['sticky','spring'],
  }
  const parts = {
    anchor: {slot:'rail', name:'锚箭', detail:'单发钉住地面前锋。命中冰棺会护冰，放弃这次直击和贯穿。'},
    frost: {slot:'rune', name:'霜棺连爆', detail:'冻住阵内来敌。重击破冰，碎片可以引爆相邻冰棺。'},
    sticky: {slot:'mortar', name:'寄雷', detail:'石弹改为附着。碰墙或落地时引爆，目标先死或超时会损失本次炮击。'},
    spring: {slot:'wall', name:'弹墙', detail:'折墙扛住冲锋，借力把来敌弹向后队。墙若破裂就不会反弹。'},
    flare: {slot:'aimed', name:'追星矢', stat:'aimed', gain:12, detail:'双弩仰射伤害 +12。对浮翼、腾空及高处目标生效，地面平射不变。'},
    plate: {slot:'wallHP', name:'加固板', stat:'wallHP', gain:55, detail:'每潮折墙耐久 +55。不修复已受损的星核。'},
    shock: {slot:'blast', name:'扩散弹', stat:'blast', gain:.45, detail:'抛石爆炸半径 +0.45 格。单次伤害不变。'},
    star: {slot:'rune', name:'重力星井', detail:'牵起阵内地面敌人，定时坠落。可以提前落星，冷却不变。'},
    tether: {slot:'rail', name:'牵索', detail:'双弩放弃贯穿。两次命中不同地面目标后，收索拉近前后队。'},
    magnet: {slot:'well', name:'磁井', detail:'消耗残片，把井边的地面重甲拉向井心。'},
    forge: {slot:'well', name:'铸补', detail:'消耗残片，修补尚未倒塌的折墙。'},
  }
  const dense = {enemy:'dart', count:24, spacing:.25, hp:93, speed:4.4}
  const waves = {
    dense: {...dense, name:'疾刺密集', note:'三列逼近，注意叠起的后队与翻墙位置。'},
    sparse: {...dense, spacing:.45, name:'疾刺散阵', note:'只拉开出兵间隔，检验碎冰是否还能波及后队。'},
    charge: {enemy:'ram', count:12, spacing:.48, hp:175, speed:4.7, name:'撞角冲锋', note:'折墙先受冲击，注意雷在接触前能否挂上。'},
    air: {enemy:'dart', count:32, spacing:.24, hp:120, speed:3.7, guest:'wing', every:5,
      name:'浮翼混编', note:'浮翼能越墙。抛石台只打地面，给双弩留出对空时间。'},
    salvage: {enemy:'bud', count:34, spacing:.26, hp:36, speed:2.6, guest:'drum', every:5,
      name:'残片争用', note:'回收井占据 11 号位。选择花残片牵引滚筒，或修补还没倒的墙。'},
  }

  // Keys are an allow-list for the controls, file imports and input recordings.
  // Values are scoped to the active level, never every level of a tower.
  const controls = {
    count: ['来敌数量','count',1,120,1],
    spacing: ['出兵间隔 · 秒','spacing',.05,4,.01],
    hp: ['主力生命','foes.main.hp',1,1600,1],
    speed: ['主力移速','foes.main.speed',.1,12,.05],
    bite: ['攻墙 · 每秒','foes.main.bite',0,160,1],
    ram: ['主力撞墙倍率','foes.main.motion.ram',0,8,.05],
    runup: ['主力助跑距离','foes.main.motion.runup',1,18,.1],
    recoil: ['普通反冲倍率','foes.main.motion.recoil',0,3,.1],
    every: ['混编周期','every',2,20,1],
    railRate: ['双弩攻速','towers.rail.0.rate',.1,6,.01],
    aimed: ['仰射伤害','towers.rail.0.aimed',1,300,1],
    railRange: ['双弩射程','towers.rail.0.range',1,20,.1],
    railDelay: ['双弩首发 · 秒','delays.rail',0,15,.05],
    mortarRate: ['抛石攻速','towers.mortar.0.rate',.1,3,.01],
    mortarRange: ['抛石射程','towers.mortar.0.range',1,24,.1],
    mortarBlind: ['抛石盲区','towers.mortar.0.blind',0,12,.1],
    mortarDelay: ['抛石首发 · 秒','delays.mortar',0,15,.05],
    mortarVelocity: ['抛石弹速','towers.mortar.0.velocity',1,50,.5],
    fuse: ['抛石前摇 · 秒','towers.mortar.0.fuse',0,5,.01],
    blast: ['抛石爆炸半径','towers.mortar.0.blast',.2,6,.05],
    wallHP: ['折墙耐久','towers.wall.1.hp',1,1200,1],
    stackLimit: ['堆叠上限','physics.stackLimit',1,6,1],
    drag: ['滑动阻力','physics.drag',.1,20,.1],
    transfer: ['传力系数','physics.transfer',0,1,.01],
    per: ['单次消耗残片','towers.well.0.per',1,100,1],
    wellRange: ['回收范围','towers.well.0.range',1,15,.1],
    ...Object.fromEntries(['anchor','sticky','spring','magnet','forge','tether'].map(id=>
      [id,[parts[id].name+' · '+Lab.fields[id][0], 'tuning.'+id, ...Lab.fields[id].slice(1)]])),
    ...Object.fromEntries(['site','area','holdTime','threshold','breakPower','shardRadius','period','altitude','plunge'].map(id=>
      [id,[Lab.fields[id][0],'magic.'+id,...Lab.fields[id].slice(1)]])),
  }
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x)
  const known = (table,id) => typeof id === 'string' && Object.hasOwn(table,id)
  const pad = index => Number.isInteger(index) && index >= 0 && index < Pile.pads.length
  const available = (wave,index) => pad(index) && !(wave==='salvage' && index===10)
  function legal(items) {
    return Array.isArray(items) && items.length <= 2 && items.every(id=>known(parts,id)) &&
      new Set(items.map(id=>parts[id].slot)).size === items.length
  }
  function inRange(key,n) {
    if (!known(controls,key)) return false
    const [,,min,max,step] = controls[key]
    return Number.isFinite(n) && n >= min && n <= max && (step !== 1 || Number.isInteger(n))
  }
  function valid(p) {
    return object(p) && Object.keys(p).length === 6 && p.v === 1 && known(waves,p.wave) &&
      available(p.wave,p.rail) && available(p.wave,p.mortar) && p.rail !== p.mortar && legal(p.parts) &&
      p.parts.every(id=>(parts[id].slot==='well')===(p.wave==='salvage')) &&
      object(p.tune) && Object.entries(p.tune).every(([key,n])=>inRange(key,n))
  }
  function fresh(wave='dense', items=[]) {
    return {v:1, wave, rail:4, mortar:9, parts:[...items], tune:{}}
  }
  function same(a,b) {
    return valid(a) && valid(b) && a.wave===b.wave && a.rail===b.rail && a.mortar===b.mortar &&
      a.parts.length===b.parts.length && a.parts.every((id,i)=>id===b.parts[i]) &&
      Object.keys(a.tune).length===Object.keys(b.tune).length &&
      Object.keys(a.tune).every(k=>a.tune[k]===b.tune[k])
  }
  function swap(p) {
    return {...structuredClone(p),rail:p.mortar,mortar:p.rail}
  }
  function move(p,tower,index) {
    if (!['mortar','rail'].includes(tower) || !available(p.wave,index)) throw Error('塔位无效')
    const other = tower === 'rail' ? 'mortar' : 'rail'
    return p[other] === index ? swap(p) : {...structuredClone(p),[tower]:index}
  }
  function split(p,route) {
    if (!known(routes,route) || p.wave==='salvage') throw Error('当前场景不支持该组合')
    const [a,b] = routes[route]
    return [[],[a],[b],[a,b]].map(items=>({...structuredClone(p),parts:items}))
  }
  function equip(p,id) {
    if (!known(parts,id)) throw Error('未知部件')
    const next = structuredClone(p)
    const at = p.parts.findIndex(k=>parts[k].slot===parts[id].slot)
    if (at<0) next.parts.push(id)
    else if (p.parts[at]===id) next.parts.splice(at,1)
    else next.parts[at]=id
    if (!valid(next)) throw Error('请先卸下一件，或切换对应遭遇')
    return next
  }
  const threatKeys=['count','spacing','hp','speed','bite','ram','runup','recoil','every']
  function wave(p,id) {
    if (!known(waves,id)) throw Error('未知遭遇')
    if (p.wave===id) return structuredClone(p)
    // The well reserves a pad. Never silently move a tower into its place.
    if ([id,p.wave].includes('salvage')) return fresh(id)
    const next={...structuredClone(p),wave:id}
    for (const k of threatKeys) delete next.tune[k]
    return next
  }
  function tuned(p,key,n) {
    if (!known(controls,key) || (n!==null && !inRange(key,n))) throw Error('参数超出范围')
    const next=structuredClone(p)
    delete next.tune[key]
    if (n!==null && value(config(next),key)!==n+gain(p.parts,key)) next.tune[key]=n
    return next
  }
  function field(c,key) {
    const path = controls[key][1].split('.')
    const id = path.pop()
    return [path.reduce((obj,k)=>obj[k==='main'?c.enemy:k],c),id]
  }
  function value(c,key) {
    const [target,id] = field(c,key)
    return target[id]
  }
  function gain(items,key) {
    return items.map(id=>parts[id]).find(part=>part.stat===key)?.gain || 0
  }
  function configure(c,key,n,items=[]) {
    if (!inRange(key,n)) throw Error('参数超出范围')
    const [target,id] = field(c,key)
    target[id] = n+gain(items,key)
  }
  function config(plan) {
    if (!valid(plan)) throw Error('试炼配置无效')
    const c = Lab.pileDefaults('pile')
    const {enemy,count,spacing,hp,speed,guest='',every=4} = waves[plan.wave]
    Object.assign(c,{enemy,count,spacing,guest,every,tower:'rail',slot:'rail'})
    Object.assign(c.foes[enemy],{hp,speed})
    for (const k of Pile.kinds) c.muted[k] = !['rail','wall','mortar'].includes(k)
    c.physics.drag = 4
    c.magic = Magic.defaults(plan.parts.includes('star')?'star':'frost')
    // Assign the occupied pair in canonical order before swapping it. This
    // prevents an apparently unrelated change to the unused pads in A/B data.
    Pile.place(c,'mortar',Math.min(plan.rail,plan.mortar))
    Pile.place(c,'rail',Math.max(plan.rail,plan.mortar))
    if (plan.rail < plan.mortar) Pile.place(c,'rail',plan.rail)
    if (plan.wave==='salvage') {
      Pile.place(c,'well',10)
      c.muted.well = false
      c.foes.bud.bite = 10
      Object.assign(c.foes.drum,{hp:280,speed:2.3})
      c.foes.drum.motion.shove = 0
      Object.assign(c.towers.well[0],{range:7,per:2})
    }
    for (const [key,n] of Object.entries(plan.tune)) configure(c,key,n)
    for (const id of plan.parts) {
      const {slot,stat,gain} = parts[id]
      if (stat) {
        const [target,key] = field(c,stat)
        target[key] += gain
      } else if (slot === 'rune') c.rune = id
      else c.branches[slot] = id
    }
    return c
  }
  return {routes,parts,waves,controls,threatKeys,fresh,valid,same,available,legal,config,
    move,swap,split,equip,wave,tuned,value,gain,configure,inRange}
})()
