'use strict'
// Opt-in review only. Looking at the odds never reveals the seeded hands.
const TrialOddsView = (() => {
  const K=TrialKit, D=TrialSupply, O=TrialOdds, P=TrialPanels
  const names=Object.fromEntries(D.all.map(id=>[id,K.parts[id].name]))
  const short={free:'自由',guided:'关联',reroll:'换牌',keep:'留牌'}
  const percent=O.percent
  function open(draft,back) {
    const pool=draft.pack.length===6?draft.pack:[...D.base]
    const current={...draft,pack:pool}
    const pair=['anchor','frost']
    let ordered=false, values=new Map()
    P.open('供给推演',
      '<p>假设守到两次选牌。看同一对部件在不同牌池里有多少机会拿齐。</p>'+
      '<div class="pairChoice">'+P.select('oddsA','目标一',names,pair[0])+
      P.select('oddsB','目标二',names,pair[1])+'</div>'+
      P.select('oddsOrder','顺序',{either:'先见先拿，同时出现优先目标一',strict:'必须先拿目标一'},'either')+
      '<table id="oddsBoard"><caption>两次拿齐的机会 · 点选格子看依据</caption></table>'+
      '<section id="oddsDetail" role="status"></section>'+
      '<details id="oddsRule"><summary>查看计算规则与选带清单</summary><p>枚举每轮的三张不同候选，假设各次洗牌均匀且独立。已选和同槽项不再发。有换牌机会时，仅在当前手没有需要的目标时用掉，优先换出未见项。</p>'+
      '<p>关联模式在第二次保留首个合法关联项。留牌模式只在两个目标同手时保留未选的目标。两种方式都可能挤掉其他牌。计算不依赖局号，不计战斗结果。</p>'+
      '<p>选带六件 · '+pool.map(id=>names[id]).join('、')+'</p></details>'+
      '<div class="buttons"><button class="minor" id="backSetup">返回组局</button>'+
      '<button class="primary" id="useOdds">选用此方案</button></div>','odds')
    function focus() {
      const {profile,supply}=current
      const key=profile+'-'+supply, x=values.get(key)
      for (const el of $('oddsBoard').querySelectorAll('button')) {
        el.setAttribute('aria-pressed',String(el.dataset.odds===key))
      }
      let text
      if (x.reason) {
        const missing=pair.filter(id=>!D.pool(current).includes(id))
        text='<p>'+(x.reason==='missing'?'缺牌 · '+missing.map(id=>names[id]).join('、')+'不在该池中。':
          '两件占用同槽。拿到一件后，另一件会从候选里移除。')+'</p>'
      } else {
        const roots=ordered?[pair[0]]:pair
        const explain=roots.map(id=>{
          const available=D.eligible(current,[id])
          const partner=D.companion(current,id)
          const link=supply!=='guided'?'':partner?'，保留'+names[partner]:'，无关联项'
          return '先拿'+names[id]+'后有 '+available.length+' 件可发'+link
        }).join('。')
        text='<dl>'+[['取得首件',x.first],['已有首件后补齐',x.second],['两次拿齐',x.complete]].map(([label,n])=>
          '<div><dt>'+label+'</dt><dd>'+percent(n)+'</dd></div>').join('')+'</dl><p>'+explain+'。</p>'
      }
      if (supply==='keep' && !x.reason) text+='<p>首手两个目标同手时，留另一个到第二手。只见一个就不留。</p>'
      $('oddsDetail').innerHTML='<strong>'+D.profiles[profile]+' · '+D.supplies[supply]+'</strong>'+text
    }
    function render() {
      values=new Map()
      const supplies=Object.keys(short)
      const body=Object.entries(D.profiles).map(([profile,label])=>'<tr><th scope="row">'+label+'</th>'+
        supplies.map(supply=>{
          const key=profile+'-'+supply
          const result=O.measure({...current,profile,supply},pair,ordered)
          values.set(key,result)
          const error={missing:'缺牌',conflict:'同槽'}[result.reason]
          const labelText=error||percent(result.complete)
          return '<td><button data-odds="'+key+'" aria-label="'+label+' '+D.supplies[supply]+' '+labelText+
            '" style="--amount:'+percent(result.complete)+'">'+labelText+'</button></td>'
        }).join('')+'</tr>').join('')
      $('oddsBoard').innerHTML='<caption>两次拿齐的机会 · 点选格子看依据</caption>'+
        '<thead><tr><th scope="col">牌池</th>'+supplies.map(id=>'<th scope="col">'+short[id]+'</th>').join('')+
        '</tr></thead><tbody>'+body+'</tbody>'
      focus()
    }
    $('oddsBoard').onclick=e=>{
      const key=e.target.closest('button')?.dataset.odds
      if (!key) return
      ;[current.profile,current.supply]=key.split('-')
      focus()
    }
    const selectors=[$('oddsA'),$('oddsB')]
    selectors.forEach((input,i)=>{
      input.onchange=()=>{
        if (input.value===pair[1-i]) {
          pair[1-i]=pair[i]
          selectors[1-i].value=pair[i]
        }
        pair[i]=input.value
        render()
      }
    })
    $('oddsOrder').onchange=()=>{ ordered=$('oddsOrder').value==='strict';render() }
    $('backSetup').onclick=()=>back(draft)
    $('useOdds').onclick=()=>back(current)
    render()
  }
  return {open}
})()
