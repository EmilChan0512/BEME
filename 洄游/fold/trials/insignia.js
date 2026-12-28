'use strict'
// A single symbol follows each choice from its card to the field and journal.
const TrialArt = (() => {
  const K = TrialKit
  const info = {
    anchor:['#84ebff','rail','0.72 秒','M31 70 78 23M47 67l-13 1-4-5-9 16 16-9-4-4 1-13M56 34l10-11 1 10 10 1-11 10-11-1ZM24 45a28 28 0 1 0 31-21M21 45l4-8 4 8M44 76l6 7 6-7'],
    frost:['#93eaff','magic','2.6 秒','M50 10v80M16 30l68 40M16 70l68-40M40 18l10 10 10-10M40 82l10-10 10 10M17 44l13-5-2-13M83 56l-13 5 2 13M17 56l13 5-2 13M83 44l-13-5 2-13M50 32l15 9v18l-15 9-15-9V41Z'],
    spring:['#ffae76','wall','× 2.2','M70 20h10v60H70ZM18 50h43M46 35l15 15-15 15M19 27l19 23-19 23M61 19 49 7m12 74L49 93M14 50h-4'],
    flare:['#ffd477','rail','+12','M28 81 70 23M51 34l19-11-2 23M41 78l21-30M21 69l19-31M12 45l4-11 11-4-11-4-4-11-4 11-7 4 7 4ZM77 64l3-9 9-3-9-3-3-9-3 9-9 3 9 3ZM59 14l-4 6'],
    plate:['#96beff','wall','+55','M50 11c8 7 19 11 30 12v22c0 20-12 32-30 44-18-12-30-24-30-44V23c11-1 22-5 30-12ZM50 22c6 6 13 8 21 9v14c0 14-8 24-21 33-13-9-21-19-21-33V31c8-1 15-3 21-9ZM50 35v29M36 49h28'],
    shock:['#ffae72','mortar','+0.45 格','M50 20v60M21 50h58M39 34 50 20l11 14M39 66l11 14 11-14M33 39 21 50l12 11M67 39l12 11-12 11M20 32a35 35 0 0 1 17-14M80 32a35 35 0 0 0-17-14M20 68a35 35 0 0 0 17 14M80 68a35 35 0 0 1-17 14'],
    star:['#c9a3ff','magic','4.4 格','M50 10l7 29 25 10-25 8-7 31-7-31-25-8 25-10ZM13 58Q7 76 47 67Q93 57 86 36Q83 26 65 32M30 71l4 7M75 17v12M69 23h12'],
    tether:['#95f9cd','rail','14 冲量','M26 35a13 13 0 1 0 .2 0M74 35a13 13 0 1 0 .2 0M26 48h48M34 29l13-11-13-8M66 29 53 18l13-8M25 61q0 32 25 15t25-15'],
    sticky:['#ffb875','mortar','5 秒','M39 32v-8h22v8a26 26 0 1 1-22 0ZM50 24q-1-18 19-7M75 6v16M68 14h14M50 42v23M39 54h22'],
    magnet:['#92e3eb','well','11 格/秒','M18 20h18v35a14 14 0 0 0 28 0V20h18v35a32 32 0 0 1-64 0ZM18 36h18M64 36h18M54 11 44 28h12L46 45'],
    forge:['#ffb762','well','+28','M20 70l33-34 11 10-34 34ZM33 20l14-9 36 35-13 13ZM9 84h82M60 71h22M71 60v22'],
    gate:['#97edff','magic','回送 1 次','M12 78V34a16 16 0 0 1 32 0v11M56 55V34a16 16 0 0 1 32 0v44M19 72h18M63 72h18M74 46Q57 73 25 48M40 46l-15 2 3 15'],
    bond:['#ff839d','magic','传伤 45%','M50 12l13 18-13 18-13-18ZM24 56l13 16-13 16-13-16ZM76 56l13 16-13 16-13-16ZM40 35 24 54m36-19 16 19M37 72h26M50 47v21'],
    pit:['#ffc28b','mortar','留坑 1.8 秒','M10 54q5-12 25-13m30 0q20 1 25 13L72 79H28ZM11 55l16-4 12 8 15-4 9 4 10-8 15 4M50 11v31M37 30l13 13 13-13M45 70l7-6'],
    echo:['#ffd578','bell','反射 1 次','M74 20h10v60H74ZM18 34l31 16-31 16M24 18l39 32-39 32M46 10l21 22m0 36L46 90'],
    gather:['#8be6fe','bell','牵引 9','M10 50h23l-9-9m9 9-9 9m66-9H67l9-9m-9 9 9 9M50 10v23l-9-9m9 9 9-9M50 90V67l9 9m-9-9-9 9M49 40l10 10-10 10-10-10Z'],
    hammer:['#f0c389','bell','下压 12','M29 14h42v19H29ZM50 33v34M33 51l17 17 17-17M21 57 7 43M79 57l14-14M16 81h68M34 75l-10-9m42 9 10-9'],
    rotor:['#ffc081','saw','驻留 1.6 秒','M50 10l12 16 17-5-5 17 16 12-16 11 5 18-17-5-12 16-12-16-17 5 5-18-16-11 16-12-5-17 17 5ZM50 29a21 21 0 1 0 .1 0M50 43v14M43 50h14'],
    bounce:['#ffd09d','saw','弹跳 5 次','M14 52l26-24 21 43 23-21M18 41l-4 11 11-1M38 11a9 9 0 1 0 .1 0M63 71a9 9 0 1 0 .1 0M76 43l10 6-2 12'],
    seed:['#a8efbd','pod','藤蔓 3 秒','M50 84V50Q15 58 14 21q33-2 36 29 5-34 36-34-1 34-36 34M19 84q12-22 31-11 20-16 29 8M22 31l28 19 24-20M36 84l14-11 12 13'],
    arcnet:['#92d5ff','pod','电网 2.4 秒','M26 13l12 14-12 15-12-15ZM74 58l12 14-12 15-12-15ZM39 16l47 43M14 41l47 43M62 20 37 51h16l-14 24 25-33H48Z'],
  }
  for (const [id,spec] of Object.entries(TrialHeroes.cards)) {
    info[id]=[Heroes.book[spec.hero].light,spec.hero,spec.amount]
  }
  const utility = {
    setup:'M5 8h22M5 16h22M5 24h22M10 4v8m12 0v8m-9 0v8',
    journal:'M7 5h19v22H7ZM4 9h6m-6 7h6m-6 7h6M15 11h6m-6 5h6',
    target:'M16 5a11 11 0 1 1-.01 0M16 2v8m0 12v8M2 16h8m12 0h8M16 14a2 2 0 1 1-.01 0',
    frame:'M7 7l13 9-13 9ZM25 6v20',
    previous:'M25 7l-13 9 13 9ZM7 6v20',
    seed:'M6 6h20v20H6zM11 11v.1M21 21v.1M16 16v.1M11 21v.1M21 11v.1',
    stop:'M8 8h16v16H8Z',
    note:'M6 23 22 7l4 4-16 16H6ZM19 10l4 4M6 5h8M5 12h4M16 27h11',
  }
  function icon(id) {
    if (!Object.hasOwn(utility,id)) return Seals.icon(id)
    return '<svg class="glyph" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="'+utility[id]+'"/></svg>'
  }
  function seal(id) {
    if (K.parts[id].skill) return Sigils.skill(K.parts[id].skill)
    const [hue,,,path] = info[id]
    return '<svg class="relic" viewBox="0 0 100 100" aria-hidden="true" style="--hue:'+hue+'">'+
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+
      '<path d="'+path+'" stroke-width="8" opacity=".15"/><path d="'+path+'" stroke-width="3.6"/>'+
      '<path d="'+path+'" stroke-width="1" stroke="#fffbe6" opacity=".8"/></g></svg>'
  }
  function gem(id,cls='') {
    const [hue] = info[id]
    return '<span class="gem '+cls+'" style="--hue:'+hue+'">'+seal(id)+'</span>'
  }
  function card(id,i) {
    const [hue,slot,amount] = info[id], {name,detail} = K.parts[id]
    const face = slot==='magic' ? icon(slot) : Seals.face(slot)
    return '<button class="rewardCard" data-card="'+id+'" style="--hue:'+hue+';--index:'+i+'" aria-label="'+
      (i+1)+' · '+name+'。'+detail+'"><span class="inlay"></span><span class="cardOrbit">'+seal(id)+
      '</span><strong>'+name+'</strong><span class="increase">'+face+'<b>'+amount+'</b></span></button>'
  }
  function forecast(c) {
    const guest = c.guest ? Math.floor(c.count/c.every) : 0
    const unit = (id,count)=>'<span class="pack" aria-label="'+foe[id].name+' '+count+' 只">'+Seals.face(id)+'<b>× '+count+'</b></span>'
    return unit(c.enemy,c.count-guest)+(guest?unit(c.guest,guest):'')
  }
  const waves = ['第一潮','第二潮','第三潮','第四潮','第五潮']
  return {info,icon,seal,gem,card,forecast,waves}
})()
