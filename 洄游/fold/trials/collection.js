'use strict'
// Keep the single-record format. Step between replays so that closing the
// panel cancels work before anything is imported, including a valid prefix.
const TrialCollection=(()=>{
  const L=TrialArchive, product='fold.trials.collection', max=24, bytes=3*1024*1024
  function check(rows,feedback) {
    if (!Array.isArray(rows) || !rows.length || rows.length>max || typeof feedback!=='boolean') {
      throw Error('每包请选择 1 至 '+max+' 份记录')
    }
  }
  function verify(row,index) {
    if (!L.valid(row)) throw Error('第 '+(index+1)+' 份记录格式或战斗回放不一致')
  }
  function* pack(rows,feedback=false) {
    check(rows,feedback)
    const records=[]
    for (const [i,row] of rows.entries()) {
      verify(row,i)
      const copy=structuredClone(row)
      if (!feedback) copy.notes=L.notes()
      records.push(copy)
      yield i+1
    }
    return {product,v:1,revision:L.revision,feedback,records}
  }
  function* read(data) {
    if (!data || data.product!==product || data.v!==1 || data.revision!==L.revision ||
      Object.keys(data).length!==5 || !Object.hasOwn(data,'feedback') || !Object.hasOwn(data,'records')) {
      throw Error('未知记录包或版本不一致')
    }
    const {records,feedback}=data
    check(records,feedback)
    const blank=L.notes()
    for (const [i,row] of records.entries()) {
      verify(row,i)
      if (!feedback && Object.keys(blank).some(k=>row.notes[k]!==blank[k])) {
        throw Error('第 '+(i+1)+' 份记录含未声明的文字或人工意见')
      }
      yield i+1
    }
    return records
  }
  function encode(data) {
    const text=JSON.stringify(data)+'\n'
    if (new TextEncoder().encode(text).length>bytes) throw Error('记录包过大，请分批导出')
    return text
  }
  // An edit to the testimony is a distinct record, even with the same
  // timestamp and actions. Never conflate two plays by seed or outcome.
  function additions(current,rows) {
    const times=new Set(rows.map(row=>row.created))
    const seen=new Set()
    for (const old of current) {
      if (times.has(old?.created)) seen.add(JSON.stringify(old))
    }
    return rows.filter(row=>{
      const key=JSON.stringify(row)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }
  return {product,max,bytes,pack,read,encode,additions}
})()
