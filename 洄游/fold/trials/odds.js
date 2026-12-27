'use strict'
// Count choices, not seed values or combat wins. Equal-weight shuffles and
// independent deals are explicit assumptions. The seed sweep is kept separate.
const TrialOdds = (() => {
  const D=TrialSupply, K=TrialKit
  function hands(deck,count) {
    if (!Number.isInteger(count) || count<0) throw Error('候选数量无效')
    if (count===0) return [[]]
    const list=[]
    for (let i=0;i<=deck.length-count;i++) {
      for (const rest of hands(deck.slice(i+1),count-1)) list.push([deck[i],...rest])
    }
    return list
  }
  function distribution(o,owned=[],old=null) {
    const deck=D.eligible(o,owned)
    if (old!==null) {
      if (o.supply!=='reroll' || !Array.isArray(old) || old.length!==3 || new Set(old).size!==3 ||
        ![...old].every(id=>deck.includes(id))) throw Error('换牌配置无效')
      const fresh=deck.filter(id=>!old.includes(id)), keep=Math.min(3,fresh.length)
      const fromFresh=hands(fresh,keep), rest=hands(old,3-keep)
      const weight=1/(fromFresh.length*rest.length)
      return fromFresh.flatMap(a=>rest.map(b=>({hand:a.concat(b),weight})))
    }
    const all=hands(deck,3), weight=1/all.length
    const link=D.reserved(o,owned)
    // Every existing hand keeps its mass. If the companion is absent, the
    // replaced slot has three possibilities. Identical outcomes can recur.
    return all.flatMap(hand=>!link || hand.includes(link) ? [{hand,weight}] :
      hand.map((_,index)=>({hand:hand.map((id,i)=>i===index?link:id),weight:weight/3})))
  }
  function measure(o,pair,ordered=false) {
    const deck=D.pool(o)
    if (!Array.isArray(pair) || pair.length!==2 || new Set(pair).size!==2 ||
      ![...pair].every(id=>D.all.includes(id)) || typeof ordered!=='boolean') throw Error('请选择两件不同的目标')
    const reason=pair.some(id=>!deck.includes(id))?'missing':!K.legal(pair)?'conflict':''
    if (reason) return {reason,complete:0}
    const start=ordered?[pair[0]]:pair
    let first=0, complete=0, rerollFirst=0, rerollSecond=0
    // The second deck depends on the chosen part and whether a swap was spent.
    const next=new Map()
    function secondCard(id,canSwap) {
      const cache=id+canSwap
      if (next.has(cache)) return next.get(cache)
      const other=pair.find(k=>k!==id)
      let found=0, swap=0
      for (const {hand,weight} of distribution(o,[id])) {
        if (hand.includes(other)) found+=weight
        else if (canSwap) {
          swap+=weight
          for (const again of distribution(o,[id],hand)) {
            if (again.hand.includes(other)) found+=weight*again.weight
          }
        }
      }
      const branch={found,swap}
      next.set(cache,branch)
      return branch
    }
    function visit(hand,weight,canSwap) {
      const id=start.find(k=>hand.includes(k))
      if (id) {
        first+=weight
        // A target may only be held when it is already visible alongside
        // the first pick. Otherwise the next deal stays completely free.
        if (o.supply==='keep' && pair.every(k=>hand.includes(k))) {
          complete+=weight
          return
        }
        const {found,swap}=secondCard(id,canSwap)
        complete+=weight*found
        rerollSecond+=weight*swap
      } else if (canSwap) {
        rerollFirst+=weight
        for (const again of distribution(o,[],hand)) visit(again.hand,weight*again.weight,false)
      }
    }
    for (const {hand,weight} of distribution(o)) visit(hand,weight,o.supply==='reroll')
    first=Math.min(first,1)
    complete=Math.min(first,complete)
    return {reason,first,second:complete/first,complete,rerollFirst,rerollSecond,
      noStart:1-first,lateMiss:first-complete}
  }
  // Collapse round-off from summed branch weights before one-decimal display.
  const percent=v=>(Math.round(v*1000+1e-9)/10).toFixed(1)+'%'
  return {hands,distribution,measure,percent}
})()
