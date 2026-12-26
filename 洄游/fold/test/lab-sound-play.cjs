'use strict'
// Match the buffers sent to Web Audio during combat to those on the audition desk.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {launch,makeOutput}=require('./browser.cjs')
const out=makeOutput('lab-sound')
console.log(out)
async function check(suffix){
 const name=suffix?'art':'bridge'
 const url=pathToFileURL(path.resolve(__dirname,'../../折阵·断桥'+suffix+'.html')).href
 await launch(async({p,size,shot,tap})=>{
  await p.goto(url+'#heroes/mage')
  await p.waitForFunction(()=>stage.hero.role==='mage')
  assert.equal(await p.evaluate(()=>Chimes.active()),0)
  await p.locator(suffix?'[data-studio=sound]':'.labAudio summary').click()
  await p.waitForFunction(()=>Chimes.output())
  const data=await p.evaluate(()=>{
   const names=new Map(),clips=[],counts=[],played=[]
   let preview
   const proto=AudioBufferSourceNode.prototype,start=proto.start
   proto.start=function(...args){
    if(preview){
     const a=this.buffer.getChannelData(0)
     names.set(this.buffer,preview)
     clips.push({id:preview,n:a.length,peak:a.reduce((m,x)=>Math.max(m,Math.abs(x)),0)})
    }
    played.push(names.get(this.buffer))
    return start.apply(this,args)
   }
   for(const group of ['heroes','field','controls']){
    document.querySelector('[data-sound-tab="'+group+'"]').click()
    const buttons=document.querySelectorAll('[data-listen]')
    counts.push(buttons.length)
    for(const b of buttons){preview=b.dataset.listen;b.click()}
   }
   preview=null
   Chimes.hush()
   const heard=new Set(),skills=new Set()
   let max=0
   function battle(c){
    const s=Lab.create(c)
    Bridge.start(s)
    played.length=0
    Chimes.frame(s,true,8)
    for(const id of played)heard.add(id)
    while(s.phase==='fight'&&s.t<180){
     Bridge.tick(s)
     played.length=0
     Chimes.tick(s)
     max=Math.max(max,Chimes.active())
     for(const id of played)heard.add(id)
     for(const f of s.fx){
      if(f.age!==0||f.kind!=='heroFX'||!Object.hasOwn(s.stats.heroCasts,f.type))continue
      const id=f.type==='quake'?'mountain':f.type
      if(played.includes(id))skills.add(id)
     }
    }
    Chimes.hush()
   }
   for(const id of Heroes.ids){
    const c=Lab.pileDefaults('heroes')
    c.heroes.id=id
    battle(c)
   }
   for(const id of Object.keys(Pile.scenes))if(id!=='heroes')battle(Lab.pileDefaults(id))
   battle(Lab.defaults())
   proto.start=start
   return {counts,clips,unique:names.size,heard:[...heard],skills:[...skills],max}
  })
  assert.deepEqual(data.counts,[21,32,10])
  assert.equal(data.unique,63)
  assert.equal(new Set(data.clips.map(c=>c.id)).size,63)
  assert.equal(new Set(data.clips.map(c=>[c.n,c.peak].join('/'))).size,63)
  for(const c of data.clips)assert(c.n>1000&&c.peak>.03&&c.peak<1,c.id+' '+c.peak)
  assert.deepEqual(data.skills.sort(),data.clips.slice(0,21).map(c=>c.id).sort())
  assert(data.max<=16)
  for(const id of ['wind','charge','meteor','spark','bow','bell','saw','mortar','pod','blast','arc','wall','quake','ice','star','bond','gate','win'])assert(data.heard.includes(id),id)
  console.log(name,data.counts,'all 21 releases matched, battle cues',data.heard.length,'max voices',data.max)
  await p.locator('[data-sound-tab=heroes]').tap()
  await shot(out,name+'-skills')
  await size(320,650)
  for(const group of ['heroes','field','controls','picks']){
   await p.locator('[data-sound-tab='+group+']').tap()
   assert.deepEqual(await p.locator('.mixDesk, .mixDesk button, .labScroll').evaluateAll(els=>els.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.innerText)),[])
   if(group==='heroes')await shot(out,name+'-small')
  }
  await p.locator('[data-listen=nova]').tap()
  assert.equal(await p.locator('[data-listen=nova]').getAttribute('aria-pressed'),'true')
  await tap('labStep')
  assert.equal(await p.evaluate(()=>Chimes.active()),0)
  await tap('labPile')
  await tap('labRun')
  await p.waitForFunction(()=>!stage.pile&&stage.t>1&&Chimes.active()>1)
  await tap('labPause')
  assert.equal(await p.evaluate(()=>Chimes.active()),0)
 })
}
check('').then(()=>check('-美术试作')).catch(e=>{console.error(e);process.exitCode=1})
