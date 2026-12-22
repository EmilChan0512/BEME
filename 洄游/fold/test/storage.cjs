'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const game=require('./load.cjs')
const code=['skins','storage'].map(k=>fs.readFileSync(path.join(__dirname,'../src/'+k+'.js'),'utf8')).join('\n')
const store=new Map()
const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
const {recover,persist,decodeSlot,fileData}=Function('localStorage','matchMedia','window',
  '{ const { deserialize,serialize,emptyBook,parseBook,clamp }=arguments[3];'+code+
  ';return {recover,persist,decodeSlot,fileData} }')(localStorage,()=>({matches:false}),{},game)
const a=recover()
assert.equal(a.game,null)
a.game=game.newRun({seed:999,mode:'rush'})
assert(persist(a))
assert.equal(recover().game.seed,999)
game.scout(a.game)
assert(persist(a))
const current=fileData(a)
assert.equal(decodeSlot(current).game.money,a.game.money)
assert(!decodeSlot(current.replace('"seed":999','"seed":-1')))
assert(!decodeSlot('{}'))
store.set('huiyou.fold.seven.1','{')
assert.equal(recover().game.seed,999)
assert(recover().recovered)
localStorage.getItem=()=>{throw Error('Storage disabled')}
localStorage.setItem=localStorage.getItem
assert(!persist(a))
assert.equal(recover().game,null)
console.log('本地读写、备份、导入与存储禁用检查通过')
