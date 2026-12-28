'use strict'
// Keep the enemy order, each hand and its redraw on independent streams. UI
// animation, battle duration and previews can never consume a future card.
const TrialSupply = (() => {
  const K = TrialKit
  const base = ['anchor','frost','spring','flare','plate','shock']
  const extras = ['star','tether']
  const all = [...base,...extras]
  const offers = {random:'自然出现',reserve:'首手保留'}
  const profiles = {starter:'初始六件',expanded:'直接扩池',packed:'选带六件'}
  const original = {free:'自由三选一',guided:'保留关联项',reroll:'一次换牌'}
  const supplies = {...original,keep:'留一件'}
  const heroSupplies = {signature:'专精保留',free:supplies.free,reroll:supplies.reroll,keep:supplies.keep}
  const extended=o=>o?.profile==='arsenal'
  const arsenal=(hero='smith',seed=4)=>({seed,profile:'arsenal',hero,tides:5,supply:hero?'signature':'free',course:'auto'})
  const rounds=o=>extended(o)?o.tides:3
  const lengthName=o=>rounds(o)===5?'五潮':'三潮'
  const profileName=o=>extended(o)?'扩展牌库 · '+TrialHeroes.name(o.hero)+' · '+lengthName(o):profiles[o.profile]
  const supplyName=o=>(extended(o)?heroSupplies:supplies)[o.supply]
  const courses = {auto:'随种子',charge:'先冲后翼',air:'先翼后冲'}
  // An association is a hypothesis for the second choice, never an extra buff.
  const links = {
    anchor:['frost','plate'], frost:['anchor','shock'],
    spring:['plate','shock'], plate:['spring','anchor'],
    flare:['star','shock'], shock:['flare','frost'],
    star:['flare','plate'], tether:['shock','spring'],
  }
  const defaults = (seed=1)=>({seed,profile:'starter',supply:'free',course:'auto',pack:[...base]})
  const key = (book,id)=>typeof id==='string' && Object.hasOwn(book,id)
  function validTrial(o) {
    const t=o.trial
    return o.profile==='packed' && o.supply==='free' && !!t && typeof t==='object' && !Array.isArray(t) &&
      Object.keys(t).length===2 && Object.hasOwn(t,'id') && Object.hasOwn(t,'offer') &&
      extras.includes(t.id) && key(offers,t.offer) && o.pack.includes(t.id) &&
      o.pack.filter(id=>base.includes(id)).length===5
  }
  function valid(o) {
    if (!o || typeof o!=='object' || Array.isArray(o) || !Number.isInteger(o.seed) ||
      o.seed<0 || o.seed>0xffffffff || !key(courses,o.course)) return false
    if (extended(o)) return Object.keys(o).length===6 &&
      ['seed','profile','hero','tides','supply','course'].every(k=>Object.hasOwn(o,k)) &&
      TrialHeroes.validId(o.hero) && [3,5].includes(o.tides) && key(heroSupplies,o.supply) &&
      (o.supply!=='signature' || !!o.hero)
    return (
      Object.keys(o).length===(Object.hasOwn(o,'trial')?6:5) &&
      ['seed','profile','supply','course','pack'].every(k=>Object.hasOwn(o,k)) &&
      key(profiles,o.profile) && key(supplies,o.supply) &&
      Array.isArray(o.pack) && o.pack.length===6 && new Set(o.pack).size===6 &&
      [...o.pack].every(id=>all.includes(id)) && (!Object.hasOwn(o,'trial') || validTrial(o)))
  }
  function pool(o) {
    if (!valid(o)) throw Error('供给设置无效')
    if (extended(o)) return K.deck(o.hero)
    if (o.profile==='starter') return [...base]
    if (o.profile==='expanded') return [...all]
    return all.filter(id=>o.pack.includes(id))
  }
  function eligible(o,owned) {
    const deck = pool(o)
    const limit=rounds(o)-1
    if (!K.legal(owned,limit-1) || !owned.every(id=>deck.includes(id))) throw Error('选择进度无效')
    // A magnet cannot affect the light troops of the air finale.
    const light=extended(o) && o.tides===3 && owned.length===1 && course(o)==='charge'
    return deck.filter(id=>!(light && id==='magnet') && K.legal([...owned,id],limit))
  }
  function companion(o,id) {
    const choices = eligible(o,[id])
    return links[id]?.find(x=>choices.includes(x)) || null
  }
  function course(o) {
    if (!valid(o)) throw Error('试炼路线无效')
    return o.course==='auto' ? (seeded(o.seed^0x98cb7103)()<.5?'air':'charge') : o.course
  }
  // A trial reserves an option, never a reward. The ordinary hand and the
  // following hand use the original streams even when we replace a slot.
  function reserved(o,owned) {
    if (!owned.length && o.trial?.offer==='reserve') return o.trial.id
    return owned.length && o.supply==='guided' ? companion(o,owned[0]) : null
  }
  function keepable(o,taken) {
    if (o.supply!=='keep') throw Error('本局不能留牌')
    const first=draw(o,[])
    if (!first.includes(taken)) throw Error('首件不在第一手中')
    const valid=eligible(o,[taken])
    return first.filter(id=>valid.includes(id))
  }
  function draw(o,owned,redraw=false,kept=null) {
    const deck = eligible(o,owned)
    if (typeof redraw!=='boolean' || (redraw && o.supply!=='reroll')) throw Error('本轮不能换牌')
    if (kept!==null && (owned.length!==1 || !keepable(o,owned[0]).includes(kept))) throw Error('不能保留这件强化')
    const seed = o.seed ^ [0x248d7b1f,0x69d1a737,0x3269c4ae,0xaf418723][owned.length]
    if (o.supply==='signature') {
      const skills=deck.filter(id=>K.parts[id].hero)
      if (skills.length) {
        const random=seeded(seed)
        const skill=shuffle(random,skills)[0]
        const other=shuffle(random,deck.filter(id=>!K.parts[id].hero)).slice(0,2)
        return shuffle(random,[skill,...other])
      }
    }
    const hand = shuffle(seeded(seed),deck).slice(0,3)
    if (redraw) {
      const random = seeded(seed^0x910cd6eb)
      const fresh = shuffle(random,deck.filter(id=>!hand.includes(id))).slice(0,3)
      return shuffle(random,fresh.concat(shuffle(random,hand).slice(0,3-fresh.length)))
    }
    const link = kept || reserved(o,owned)
    if (link && !hand.includes(link)) {
      const slot = seeded(seed^(kept?0x73c76e1b:owned.length?0x130ca67e:0x5f03da91))
      hand[Math.floor(slot()*hand.length)] = link
    }
    return hand
  }
  return {base,extras,all,offers,profiles,supplies,originalSupplies:Object.keys(original),courses,defaults,valid,
    arsenal,extended,rounds,lengthName,heroSupplies,profileName,supplyName,
    pool,eligible,course,companion,reserved,keepable,draw}
})()
