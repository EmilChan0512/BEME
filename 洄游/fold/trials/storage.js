'use strict'
// One isolated namespace. If storage is denied, the active game still runs
// and its export remains available in memory. Never erase a broken save.
const TrialStorage = (() => {
  const held = new Map(), seen = new Map(), reserved = new Set()
  function alert(text) {
    const banner = $('storageNote')
    banner.textContent=text
    banner.hidden=false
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
        alert('此浏览器未允许本地存储，进度仅保留在当前页面。')
      }
    }
    if (raw==null) return create()
    try { return decode(JSON.parse(raw)) } catch {
      reserved.add(id)
      alert('本地记录无法验证。已保留原文，本页改动请导出保存。')
      return create()
    }
  }
  function write(id,data) {
    const key=FoldProfile+id, raw=JSON.stringify(data)
    held.set(id,raw)
    if (reserved.has(id)) return false
    try {
      const previous=localStorage.getItem(key)
      if (seen.has(id) && previous!==seen.get(id)) {
        reserved.add(id)
        alert('另一页已更改记录。为保留两个版本，本页请导出后再刷新。')
        return false
      }
      if (raw!==previous) localStorage.setItem(key,raw)
      seen.set(id,raw)
      return true
    } catch {
      alert('本地存储不可用，进度仅保留在当前页面。请导出记录。')
      return false
    }
  }
  return {read,write}
})()
