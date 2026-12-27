'use strict'
// One isolated namespace. If storage is denied, the active game still runs
// and its export remains available in memory. Never erase a broken save.
const TrialStorage = (() => {
  const held = new Map(), seen = new Map(), reserved = new Set()
  const rawFiles = new Map(), issues = new Map()
  const messages = ()=>[...new Set(issues.values())]
  function report(id,text) {
    if (text) issues.set(id,text)
    else if (!issues.delete(id)) return
    const banner = $('storageNote')
    banner.textContent=messages().at(-1)||''
    banner.hidden=!issues.size
  }
  function read(id,decode,create) {
    const key=FoldProfile+id
    let raw
    if (held.has(id)) raw=held.get(id)
    else {
      try {
        raw=localStorage.getItem(key)
        seen.set(id,raw)
      } catch {
        report(id,'此浏览器未允许本地存储，进度仅保留在当前页面。请在记录中导出。')
      }
    }
    if (raw==null) return create()
    try { return decode(JSON.parse(raw)) } catch {
      reserved.add(id)
      rawFiles.set(id,raw)
      report(id,'本地记录无法验证。已保留原文，本页改动请导出保存。')
      return create()
    }
  }
  function write(id,data) {
    const key=FoldProfile+id, raw=JSON.stringify(data)
    held.set(id,raw)
    if (reserved.has(id)) return false
    try {
      const previous=localStorage.getItem(key)
      if (previous!==(seen.get(id)??null)) {
        reserved.add(id)
        report(id,'另一页已更改记录。为保留两个版本，本页请导出后再刷新。')
        return false
      }
      if (raw!==previous) localStorage.setItem(key,raw)
      seen.set(id,raw)
      report(id,'')
      return true
    } catch (error) {
      report(id,(error.name==='QuotaExceededError'?'本地存储已满':'本地存储不可用')+'，进度仅保留在当前页面。请导出记录。')
      return false
    }
  }
  return {read,write,messages,originals:()=>new Map(rawFiles)}
})()
