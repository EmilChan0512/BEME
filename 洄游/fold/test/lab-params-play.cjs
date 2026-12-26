'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const out=makeOutput('lab-params')
console.log(out)
async function check(suffix){
 const name=suffix?'art':'bridge'
 const url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥'+suffix+'.html')).href
 await launch(async({p,tap,size,shot})=>{
  const field=id=>p.locator('input[type=number][data-param="'+id+'"]')
  const help=id=>p.locator('[aria-controls="help-'+id+'"]')
  const edit=async(id,n)=>{await field(id).fill(String(n));await field(id).press('Tab')}
  const fit=async()=>assert(await p.locator('.labScroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await p.goto(url+'#physics/convoy')
  await p.waitForFunction(()=>stage.lab?.scene==='convoy')
  assert.equal(await field('tremor').inputValue(),'3.6')
  await help('tremor').tap()
  assert.match(await p.locator('#help-tremor').innerText(),/落脚.*折墙.*轻怪/)
  await fit()
  await shot(out,name+'-enemy')
  await help('tremor').press('Escape')
  assert(await p.locator('#help-tremor').isHidden())
  await edit('tremor',1.5)
  await tap('labSide','enemy')
  await p.locator('input[data-param=heavy]').check()
  assert(await field('tremor').isVisible())
  assert.equal(await field('tremor').inputValue(),'3.6')
  await edit('tremor',5)
  await p.locator('input[data-param=air]').check()
  assert(await field('sway').isVisible()&&await field('tremor').isHidden())
  await edit('sway',2.2)
  await p.locator('input[data-param=air]').uncheck()
  assert.equal(await field('tremor').inputValue(),'5')
  await tap('labSide','guest')
  assert.equal(await field('sway').inputValue(),'0.93')
  assert.equal(await field('tremor').inputValue(),'1.5')
  await tap('labStep')
  const t=await p.evaluate(()=>stage.t)
  await edit('shove',0)
  assert.deepEqual(await p.evaluate(()=>[stage.t,stage.lab.foes.king.motion.shove,stage.lab.foes.bud.motion.shove]),[t,0,9.6])
  await tap('labSide','physics')
  assert.equal(await field('tremor').count()+await field('pulse').count(),0)
  await edit('gravity',12)
  await tap('labReset')
  assert.deepEqual(await p.evaluate(()=>[stage.lab.physics.gravity,stage.lab.foes.king.motion.tremor]),[18,1.5])
  await tap('labTower','bell')
  await edit('pulse',23)
  await tap('labLevel',2)
  assert.equal(await field('pulse').inputValue(),'15')
  await edit('pulse',6)
  await size(320,568)
  await help('pulse').tap()
  assert.match(await p.locator('#help-pulse').innerText(),/震钟.*每秒.*射程/)
  await fit()
  await shot(out,name+'-phone')
  await help('pulse').tap()
  await size(568,320)
  await tap('labTower','saw')
  await edit('duration',4)
  await tap('labTower','mortar')
  assert.equal(await field('duration').inputValue(),'2.1')
  await help('gust').tap()
  await fit()
  await shot(out,name+'-landscape')
  await size(1280,820)
  const file=await Promise.all([p.waitForEvent('download'),tap('labExport')]).then(([d])=>d.path())
  const values=()=>p.evaluate(()=>{
   const c=stage.lab
   return [c.foes.king.motion.tremor,c.foes.bud.motion.tremor,c.towers.bell[0].pulse,c.towers.bell[1].pulse,c.towers.saw[0].duration,Lab.valid(c)]
  })
  const expected=[1.5,5,23,6,4,true]
  await p.reload()
  await p.waitForFunction(()=>stage.lab?.scene==='convoy')
  assert.deepEqual(await values(),expected)
  await tap('labReset')
  assert.deepEqual(await values(),[3.6,5,23,6,4,true])
  await p.locator('#labFile').setInputFiles(file)
  await p.waitForFunction(()=>stage.lab.foes.king.motion.tremor===1.5)
  assert.deepEqual(await values(),expected)
  const legacy=await p.evaluate(()=>{
   const c=Lab.pileDefaults('stomp')
   Object.assign(c.physics,c.foes.king.motion)
   for(const q of Object.values(c.foes))delete q.motion
   for(const [k,ids] of Object.entries(Lab.effects))for(const v of c.towers[k])for(const id of ids){
    c.physics[id]=v[id];delete v[id]
   }
   Object.assign(c.physics,{tremor:4.7,pulse:35})
   return JSON.stringify(c)
  })
  await p.locator('#labFile').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(legacy)})
  await p.waitForFunction(()=>stage.lab.scene==='stomp')
  assert.equal(await field('tremor').inputValue(),'4.7')
  await tap('labTower','bell')
  assert.equal(await field('pulse').inputValue(),'35')
  await tap('labLevel',3)
  assert.equal(await field('pulse').inputValue(),'35')
  const problems=await p.evaluate(()=>{
   const errors=[]
   function check(label){
    const root=document.querySelector('#labDesk')
    const notes=Array.from(root.querySelectorAll('.labNote'))
    for(const n of notes)if(!n.textContent||n.textContent.includes('undefined'))errors.push([label,n.id])
    for(const el of root.querySelectorAll('input[type=number]')){
     const note=document.getElementById(el.getAttribute('aria-describedby'))
     if(!note||!el.closest('.labValue').contains(note))errors.push([label,el.outerHTML])
    }
    if(new Set(notes.map(n=>n.id)).size!==notes.length)errors.push(label+' duplicate')
   }
   for(const id of Object.keys(Pile.scenes)){
    const sel=document.querySelector('[data-choice=scene]')
    sel.value=id;sel.dispatchEvent(new Event('change',{bubbles:true}))
    check(id)
   }
   for(const k of Pile.kinds){LabUI.action('labTower',k);check(k)}
   for(const k of Heroes.ids){LabUI.action('labHero',k);check(k)}
   return errors
  })
  assert.deepEqual(problems,[])
  console.log(name,'混编、战中调参、分级、还原、存档、问号及移动布局通过')
 })
}
check('').then(()=>check('-美术试作')).catch(e=>{console.error(e);process.exitCode=1})
