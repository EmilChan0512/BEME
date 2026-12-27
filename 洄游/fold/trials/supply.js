'use strict'
// Keep the enemy order, each hand and its redraw on independent streams. UI
// animation, battle duration and previews can never consume a future card.
const TrialSupply = (() => {
  const K = TrialKit
  const base = ['anchor','frost','spring','flare','plate','shock']
  const all = [...base,'star','tether']
  const profiles = {starter:'初始六件',expanded:'直接扩池',packed:'选带六件'}
  const supplies = {free:'自由三选一',guided:'保留关联项',reroll:'一次换牌'}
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
  function valid(o) {
    return !!o && typeof o==='object' && !Array.isArray(o) && Object.keys(o).length===5 &&
      Number.isInteger(o.seed) && o.seed>=0 && o.seed<=0xffffffff &&
      key(profiles,o.profile) && key(supplies,o.supply) && key(courses,o.course) &&
      Array.isArray(o.pack) && o.pack.length===6 && new Set(o.pack).size===6 &&
      [...o.pack].every(id=>all.includes(id))
  }
  function pool(o) {
    if (!valid(o)) throw Error('供给设置无效')
    if (o.profile==='starter') return [...base]
    if (o.profile==='expanded') return [...all]
    return all.filter(id=>o.pack.includes(id))
  }
  function eligible(o,owned) {
    const deck = pool(o)
    if (!Array.isArray(owned) || owned.length>1 || (owned.length && !deck.includes(owned[0]))) throw Error('选择进度无效')
    return deck.filter(id=>K.legal([...owned,id]))
  }
  function companion(o,id) {
    const choices = eligible(o,[id])
    return links[id].find(x=>choices.includes(x)) || null
  }
  function course(o) {
    if (!valid(o)) throw Error('试炼路线无效')
    return o.course==='auto' ? (seeded(o.seed^0x98cb7103)()<.5?'air':'charge') : o.course
  }
  function draw(o,owned,redraw=false) {
    const deck = eligible(o,owned)
    if (typeof redraw!=='boolean' || (redraw && o.supply!=='reroll')) throw Error('本轮不能换牌')
    const seed = o.seed ^ (owned.length ? 0x69d1a737 : 0x248d7b1f)
    const hand = shuffle(seeded(seed),deck).slice(0,3)
    if (redraw) {
      const random = seeded(seed^0x910cd6eb)
      const fresh = shuffle(random,deck.filter(id=>!hand.includes(id))).slice(0,3)
      return shuffle(random,fresh.concat(shuffle(random,hand).slice(0,3-fresh.length)))
    }
    if (owned.length && o.supply==='guided') {
      const link = companion(o,owned[0])
      if (link && !hand.includes(link)) hand[Math.floor(seeded(seed^0x130ca67e)()*3)] = link
    }
    return hand
  }
  return {base,all,profiles,supplies,courses,defaults,valid,pool,eligible,course,companion,draw}
})()
