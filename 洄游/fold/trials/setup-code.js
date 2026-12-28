'use strict'
// F1 describes only the effective starting rules. The order of the six
// numbers is canonical and independent of how players toggled their pack.
const TrialSetupCode=(()=>{
  const D=TrialSupply
  const items=['anchor','frost','spring','flare','plate','shock','star','tether']
  const course={auto:'A',charge:'C',air:'W'}
  const supply={free:'F',guided:'G',reroll:'R',keep:'K'}
  const heroSupply={free:'F',signature:'S',reroll:'R',keep:'K'}
  const profile={starter:'S',expanded:'E',packed:'P'}
  const offer={random:'N',reserve:'R'}
  const key=(table,letter)=>Object.keys(table).find(k=>table[k]===letter)
  function encode(o) {
    if (!D.valid(o)) throw Error('无法生成组局码')
    if (D.extended(o)) return ['F2',o.seed,course[o.course]+heroSupply[o.supply]+o.tides,(o.hero||'none').toUpperCase()].join('-')
    const parts=['F1',o.seed,course[o.course]+supply[o.supply]+profile[o.profile]]
    if (o.profile==='packed') parts.push(items.map((id,i)=>o.pack.includes(id)?i+1:'').join(''))
    if (o.trial) parts.push(offer[o.trial.offer])
    return parts.join('-')
  }
  function decode(text) {
    const invalid=()=>{throw Error('请核对组局码是否完整，并使用相同版本的试炼场。')}
    if (typeof text!=='string' || text.length>96) invalid()
    const code=text.trim().toUpperCase()
    const hero=/^F2-(0|[1-9]\d{0,9})-([ACW])([FSRK])([35])-([A-Z]+)$/.exec(code)
    if (hero) {
      const [,seed,c,s,n,id]=hero
      const o={...D.arsenal(id==='NONE'?'':id.toLowerCase(),Number(seed)),course:key(course,c),supply:key(heroSupply,s),tides:Number(n)}
      if (!D.valid(o) || encode(o)!==code) invalid()
      return o
    }
    const fields=/^F1-(0|[1-9]\d{0,9})-([ACW])([FGRK])([SEP])(?:-([1-8]{6})(?:-([NR]))?)?$/.exec(code)
    if (!fields) invalid()
    const [,seed,c,s,p,digits,t]=fields
    const o={...D.defaults(Number(seed)),course:key(course,c),supply:key(supply,s),profile:key(profile,p)}
    if (digits) o.pack=[...digits].map(n=>items[Number(n)-1])
    if (t) o.trial={id:o.pack.find(id=>D.extras.includes(id)),offer:key(offer,t)}
    if (!D.valid(o) || encode(o)!==code) invalid()
    return o
  }
  return {encode,decode}
})()
