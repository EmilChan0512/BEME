'use strict'
const TrialCollectionPanel=(()=>{
  const C=TrialCollection, P=TrialPanels
  const backButton='<button id="cancelCollection" class="minor">返回记录</button>'
  const live=node=>node.isConnected && $('sheet').open
  function disclosure(full) {
    return full?'含全部预测、试玩人、原话和人工意见。分享前须获许可。':
      '只含战局和保存时刻，已去掉所有文字记录，人工意见为待定。'
  }
  // Yield between replays. Never publish results into a panel that has
  // since been closed or replaced, even if the same file is chosen twice.
  async function check(iterator,total,progress) {
    let count=0
    while (live(progress)) {
      progress.textContent='正在复演 '+count+' / '+total
      await new Promise(resolve=>setTimeout(resolve,0))
      if (!live(progress)) return null
      const {value,done}=iterator.next()
      if (done) return value
      count=value
    }
    return null
  }
  function selection(entries,back,file) {
    P.open('勾选要带走的记录',
      '<div class="collectionTools">'+backButton+'<button class="minor" id="selectAllRecords">全选</button>'+
        '<output id="collectionCount" aria-live="polite"></output></div>'+
      '<p>仅列出搜索结果中可读的记录。每包最多 '+C.max+' 份。</p>'+
      '<div class="logList">'+entries.map(entry=>entry.markup).join('')+'</div>'+
      '<label class="includeFeedback"><input id="includeFeedback" type="checkbox">保留预测、玩家原话和人工意见</label>'+
      '<p id="collectionInfo"></p><p id="packError" role="alert"></p>'+
      '<footer><button id="prepareCollection" class="primary" disabled>核对所选战局</button></footer>','collection')
    $('cancelCollection').onclick=back
    const all=$('selectAllRecords'), confirm=$('prepareCollection'), include=$('includeFeedback')
    const error=$('packError'), info=$('collectionInfo'), count=$('collectionCount')
    const buttons=[...document.querySelectorAll('[data-select-log]')]
    const selected=new Set()
    function render() {
      count.textContent='已选 '+selected.size+' / '+entries.length
      all.disabled=entries.length>C.max
      all.textContent=selected.size===entries.length?'取消全选':'全选'
      confirm.disabled=!selected.size
      info.textContent=include.checked?disclosure(true):'默认只带战局和保存时刻，移除全部文字及人工决定。'
      info.classList.toggle('storeAlert',include.checked)
      buttons.forEach((button,i)=>{
        button.setAttribute('aria-pressed',String(selected.has(i)))
        button.disabled=selected.size>=C.max && !selected.has(i)
      })
    }
    buttons.forEach((button,i)=>button.onclick=()=>{
      if (!selected.delete(i)) selected.add(i)
      error.textContent=''
      render()
    })
    all.onclick=()=>{
      if (selected.size===entries.length) selected.clear()
      else entries.forEach((entry,i)=>selected.add(i))
      error.textContent=''
      render()
    }
    include.onchange=render
    render()
    confirm.onclick=async()=>{
      const rows=entries.filter((entry,i)=>selected.has(i)).map(entry=>entry.row)
      const full=include.checked
      for (const button of [...buttons,all,confirm,include]) button.disabled=true
      try {
        const bundle=await check(C.pack(rows,full),rows.length,info)
        if (!bundle) return
        const contents=C.encode(bundle)
        P.open('导出 '+rows.length+' 份记录','<p>'+disclosure(full)+'</p>'+
          '<p>只下载所选记录，不附带其他进度或预测草稿。</p>'+
          '<div class="logActions">'+backButton+'<button class="primary" id="saveCollection">下载记录包</button></div>','collection')
        $('cancelCollection').onclick=back
        $('saveCollection').onclick=()=>file('fold-'+(full?'feedback':'replays')+'-'+Date.now()+'.json',contents)
      } catch (err) {
        if (!live(error)) return
        include.disabled=false
        error.textContent=err.message
        render()
      }
    }
  }
  async function preview(data,current,progress,back,append) {
    const rows=await check(C.read(data),Number(data.records?.length)||0,progress)
    if (!rows) return
    const add=C.additions(current,rows)
    const growth=add.filter(row=>row.mode==='growth').length
    P.open('核对记录包',
      '<h3>新增 '+add.length+' 份　·　重复 '+(rows.length-add.length)+' 份</h3>'+
      (add.length?'<p>三潮成长 '+growth+' 份　构筑与遭遇 '+(add.length-growth)+' 份</p>':'')+
      '<p>'+disclosure(data.feedback)+'</p>'+
      '<p>逐份复演通过。只追加不同的记录，保留当前进度和预测。复演无法证明文字来源或体验结论。</p>'+
      '<div class="logActions">'+backButton+'<button class="primary" id="appendRecords">追加记录</button></div>','collection')
    $('cancelCollection').onclick=back
    const button=$('appendRecords')
    button.disabled=!add.length
    button.onclick=()=>{
      if (!live(button) || button.disabled) return
      button.disabled=true
      append(add)
    }
  }
  return {selection,preview}
})()
