'use strict'
const TrialKeepPanel=(()=>{
  const K=TrialKit, A=TrialArt, D=TrialSupply, G=TrialGrowth, C=TrialChoice, P=TrialPanels
  const title=id=>K.parts[id].name
  function unavailable(taken,id) {
    const a=K.parts[taken], b=K.parts[id]
    if (a.slot===b.slot) return ['同槽','与'+title(taken)+'同槽，不能同时装备。']
    if (a.support && b.support) return ['援塔已满','只可携带一座援塔，已由'+title(taken)+'占用。']
    if (id==='magnet') return ['无目标','下一手只剩浮翼混编，磁井没有可牵引的地面重甲。']
    return ['不能留','这张牌不在下手的可用范围。']
  }
  function note(j) {
    if (j.options.supply!=='keep' || j.picks.length>1) return ''
    if (!j.picks.length) return '先拿一件，余下可留一件到下一手'
    return j.kept?'上次留牌 · '+title(j.kept)+'　仍可选其他强化':'上次未留牌 · 自由三选一'
  }
  // Use only the visible first hand. The future deal does not exist yet.
  function offer(j,taken,accept,back=P.close,retry=false) {
    if (j.options.supply!=='keep' || j.picks.length) {accept(null);return}
    const legal=D.keepable(j.options,taken)
    const buttons=G.hand(j).filter(id=>id!==taken).map(id=>{
      const ok=legal.includes(id), [label,detail]=ok?['留牌',K.parts[id].detail]:unavailable(taken,id)
      return '<button data-keep="'+id+'" '+(ok?'':'disabled')+'>'+A.gem(id)+
        '<span><b>'+title(id)+'</b><small>'+detail+'</small></span><em>'+label+'</em></button>'
    }).join('')
    P.open(retry?'另试一次留牌':'下一手留哪件？',
      '<div class="keepTaken">'+A.gem(taken)+'<span>'+(retry?'首件不变':'本潮领取')+'　<b>'+title(taken)+'</b></span></div>'+
      '<p>留下一件，占下一手的一个候选位。到时仍可不领。</p>'+
      (retry?'<p class="keepWarning">选定后先保存原局。保留前两潮的战斗、塔位和剩余星核，从第二手重选。</p>':'')+
      '<div class="keepChoices">'+buttons+'</div>'+
      '<div class="buttons"><button class="minor" id="backKeep">'+(retry?'返回回顾':'重选首件')+'</button>'+
      '<button class="minor" id="skipKeep">不留，正常发牌</button></div>','keep')
    let chosen=false
    function take(id) {
      if (chosen || !$('sheet').open || $('sheet').dataset.view!=='keep') return
      chosen=true
      P.close()
      accept(id)
    }
    $('backKeep').onclick=back
    $('skipKeep').onclick=()=>take(null)
    for (const button of document.querySelectorAll('[data-keep]')) {
      if (!button.disabled) button.onclick=()=>take(button.dataset.keep)
    }
  }
  function history(j) {
    const info=C.keptHand(j)
    if (!info) return ''
    const cards=ids=>ids.map(title).join('、')
    const chosen=j.kept?'留了'+title(j.kept):'没有留牌'
    const cost=info.removed?'替换了'+title(info.removed):j.kept?'该件自然出现，顺序未变':'按原手发牌'
    return '<details id="keepPast"><summary>留牌记录 · '+chosen+'</summary>'+
      '<p>原本发牌　'+cards(info.natural)+'<br>实际发牌　'+cards(info.actual)+'</p>'+
      '<p>'+cost+'。本手领取'+title(j.picks[1])+'。</p>'+
      '<button id="rekeep" class="minor">另试一次留牌</button></details>'
  }
  return {note,offer,history}
})()
