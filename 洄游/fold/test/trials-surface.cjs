'use strict'
const {launch,makeOutput} = require('./browser.cjs')
const {pathToFileURL} = require('node:url')
const assert = require('node:assert/strict')
const {output} = require('../trials/build.cjs')
const dir = makeOutput('fold-trials-surface')
console.log(dir)
launch(async({p,errors,size,shot})=>{
  await p.goto(pathToFileURL(output).href)
  await p.waitForFunction(()=>document.body.dataset.ready==='yes',null,{timeout:5000})
  assert.deepEqual(errors,[])
  assert.deepEqual(await p.evaluate(()=>[stage.phase,stage.lab.count,Bridge.on(stage,'wall').hp]),['plan',18,188])
  for (const [w,h] of [[1440,900],[1280,720],[390,844],[844,390]]) {
    await size(w,h)
    const check = await p.evaluate(()=>{
      const points = Pile.pads.map(q=>screenPt(q))
      const bounds = document.getElementById('fieldArea').getBoundingClientRect()
      return {zoom:S,inside:points.every(([x,y])=>x>=bounds.left && x<=bounds.right && y>=bounds.top && y<=bounds.bottom),
        overflow:document.documentElement.scrollWidth>innerWidth,visible:!$('depths').hidden,
        portraits:[...document.querySelectorAll('img')].every(img=>img.complete && img.naturalWidth>0)}
    })
    await shot(dir,w+'x'+h)
    assert.ok(check.zoom>10 && check.inside && !check.overflow && check.visible && check.portraits,JSON.stringify(check))
    assert.deepEqual(errors,[])
  }
  console.log('试炼场 · 离线首屏、工事头像、横竖屏战场可见性通过')
}).catch(e=>{console.error(e);process.exitCode=1})
