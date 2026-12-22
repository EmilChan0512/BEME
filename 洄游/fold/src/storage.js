'use strict'
const saveId='huiyou.fold.seven.1'
function preferences(raw){
  const defaults={
    skin:defaultSkin,music:24,volume:55,muted:false,low:false,tips:true,warnings:true,decor:0,
    calm:matchMedia('(prefers-reduced-motion: reduce)').matches
  }
  if(raw&&typeof raw==='object'){
    for(const k of Object.keys(defaults))if(typeof raw[k]===typeof defaults[k])defaults[k]=raw[k]
    for(const k of ['music','volume'])defaults[k]=Number.isFinite(defaults[k])?Math.round(clamp(defaults[k],0,100)):0
    defaults.skin=savedSkin(typeof raw.skin==='string'?raw.skin:'minimal')
    if(![0,1,2].includes(defaults.decor))defaults.decor=0
  }
  return defaults
}
function fileData(slot){
  return JSON.stringify({
    format:saveId,
    game:slot.game?JSON.parse(serialize(slot.game)):null,
    settings:slot.settings,
    book:slot.book,
    reported:slot.reported
  })
}
function decodeSlot(text){
  try{
    if(typeof text!=='string'||text.length>180000)return null
    const data=JSON.parse(text)
    if(data.format!==saveId||typeof data.reported!=='boolean')return null
    const game=data.game===null?null:deserialize(JSON.stringify(data.game))
    if(data.game!==null&&!game)return null
    if(game?.phase==='lost'&&deserialize(game.checkpoint)?.phase!=='plan')return null
    const book=parseBook(JSON.stringify(data.book))
    if(!data.book||book.v!==data.book.v||JSON.stringify(book)!==JSON.stringify(data.book))return null
    return {game,settings:preferences(data.settings),book,reported:data.reported}
  }catch{return null}
}
function recover(){
  const empty={game:null,settings:preferences(),book:emptyBook(),reported:false}
  try{
    const main=decodeSlot(localStorage.getItem(saveId))
    if(main)return main
    const previous=decodeSlot(localStorage.getItem(saveId+'.bak'))
    return previous?{...previous,recovered:true}:empty
  }catch{return {...empty,volatile:true}}
}
function persist(slot){
  try{
    const previous=localStorage.getItem(saveId)
    const data=fileData(slot)
    if(previous===data)return true
    if(previous&&decodeSlot(previous))localStorage.setItem(saveId+'.bak',previous)
    localStorage.setItem(saveId,data)
    return true
  }catch{return false}
}
