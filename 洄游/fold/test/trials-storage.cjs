'use strict'
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {launch}=require('./browser.cjs')
const {output}=require('../trials/build.cjs')
const {TrialArchive:L,TrialSession:S}=require('../trials/engine.cjs').simulation()
const prefix='fold.trials.v1.'
const url=pathToFileURL(output).href+'#growth'
launch(async({b,p,errors})=>{
  const open=async page=>{
    await page.goto(url)
    await page.locator('body[data-ready=yes]').waitFor()
  }
  const click=(page,id)=>page.locator('#'+id).click()
  const read=(page,key)=>page.evaluate(k=>localStorage.getItem(k),prefix+key)
  const file=async(page,selector)=>{
    const waiting=page.waitForEvent('download')
    await page.locator(selector).click()
    const f=await waiting
    return fs.readFileSync(await f.path(),'utf8')
  }
  const isolated=async(init,arg,task)=>{
    const c=await b.newContext({offline:true,acceptDownloads:true,viewport:{width:390,height:844}})
    try {
      const q=await c.newPage()
      q.setDefaultTimeout(5000)
      q.on('pageerror',e=>errors.push(e.message))
      q.on('request',r=>{if (/^https?:/.test(r.url())) errors.push('联网 '+r.url())})
      await q.addInitScript(init,arg)
      await open(q)
      await task(q)
    } finally { await c.close() }
  }
  const good=L.capture(S.fresh(),{...L.notes(),prediction:'看看第一潮'},1740000000000)
  const old={...good,revision:'older'}
  const hostile=structuredClone(good)
  hostile.scene.journey.options.seed='<img src=x onerror=alert(1)>'
  const original=[null,old,good,hostile]
  await isolated(rows=>localStorage.setItem('fold.trials.v1.records',JSON.stringify(rows)),original,async q=>{
    await click(q,'records')
    assert.equal(await q.locator('[data-record]').count(),1,'旧版或损坏单条记录不能使其他记录一起消失')
    assert.equal(await q.locator('[data-broken]').count(),3)
    assert.equal(await q.locator('#sheet img').count(),0)
    assert.deepEqual(JSON.parse(await file(q,'[data-broken="1"]')),old)
    await q.locator('[data-record]').click()
    assert.match(await q.locator('#sheetBody').innerText(),/看看第一潮/)
    await click(q,'allRecords')
    const upload={name:'same.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(good))}
    await q.locator('#importFile').setInputFiles(upload)
    await q.locator('#loadRecord').waitFor()
    assert.deepEqual(JSON.parse(await read(q,'records')),original,'重复导入应复用完全相同的记录')
    await click(q,'allRecords')
    await click(q,'pinRecord')
    const saved=JSON.parse(await read(q,'records'))
    assert.deepEqual(saved.slice(1),original)
    assert.ok(L.valid(saved[0]))
    await click(q,'loadRecord')
    await click(q,'confirmLoad')
    assert.equal((await q.locator('body').getAttribute('data-phase')),'deploy')
  })
  const raw='{ "v":1, "damaged"'
  await isolated(str=>{
    localStorage.setItem('fold.trials.v1.records',str)
    localStorage.setItem('fold.trials.v1.session',str+'  ')
    localStorage.setItem('fold.trials.v1.drafts','{"growth":{}}')
  },raw,async q=>{
    assert.match(await q.locator('#storageNote').innerText(),/已保留原文/)
    await click(q,'exchange')
    await click(q,'records')
    assert.equal(await file(q,'[data-raw-file="records"]'),raw)
    assert.equal(await file(q,'[data-raw-file="session"]'),raw+'  ')
    assert.equal(await file(q,'[data-raw-file="drafts"]'),'{"growth":{}}')
    await click(q,'pinRecord')
    const exported=JSON.parse(await file(q,'#exportRecord'))
    assert.ok(L.valid(exported))
    assert.equal(exported.scene.journey.rail,9)
    assert.equal(await read(q,'records'),raw)
    assert.equal(await read(q,'session'),raw+'  ')
  })
  for (const block of ['denied','quota']) await isolated(reason=>{
    const proto=Storage.prototype, get=proto.getItem, set=proto.setItem
    proto.getItem=function(key){
      if (reason==='denied') throw new DOMException('blocked','SecurityError')
      return get.call(this,key)
    }
    proto.setItem=function(key,value){
      if (typeof key==='string' && key.startsWith('fold.trials.v1.')) {
        throw new DOMException('blocked',reason==='quota'?'QuotaExceededError':'SecurityError')
      }
      return set.call(this,key,value)
    }
  },block,async q=>{
    await click(q,'exchange')
    assert.ok(await q.locator('#storageNote').isVisible())
    await click(q,'records')
    assert.match(await q.locator('#sheetBody').innerText(),/本页|当前页面/)
    await click(q,'pinRecord')
    assert.ok(L.valid(JSON.parse(await file(q,'#exportRecord'))))
    await click(q,'allRecords')
    assert.equal(await q.locator('[data-record]').count(),1)
    await click(q,'closeSheet')
    await click(q,'launch')
    await click(q,'pause')
    assert.equal(await q.locator('body').getAttribute('data-phase'),'paused')
  })
  await open(p)
  const second=await p.context().newPage()
  second.on('pageerror',e=>errors.push(e.message))
  second.setDefaultTimeout(5000)
  await open(second)
  await click(p,'exchange')
  await click(p,'records')
  await click(p,'pinRecord')
  const session=await read(p,'session'), saved=await read(p,'records')
  await click(second,'rail')
  await second.locator('#padList').selectOption('1')
  await click(second,'records')
  await click(second,'pinRecord')
  assert.match(await second.locator('#storageNote').textContent(),/另一页/)
  assert.equal(await read(second,'session'),session)
  assert.equal(await read(second,'records'),saved)
  const separate=JSON.parse(await file(second,'#exportRecord'))
  assert.ok(L.valid(separate))
  assert.equal(separate.scene.journey.rail,1)
  await second.close()
  assert.equal(await read(p,'session'),session)
  assert.equal(await read(p,'records'),saved)
  assert.deepEqual(errors,[])
  console.log('试炼场 · 旧版与损坏条目隔离、原文下载、重复导入、禁用存储、配额不足和双页冲突通过')
}).catch(e=>{console.error(e);process.exitCode=1})
