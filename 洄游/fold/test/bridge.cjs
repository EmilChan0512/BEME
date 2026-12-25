'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const source=['content','bridge/terrain','bridge/growth','bridge/fortune','bridge/rules'].map(name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8')).join('\n')
const game=Function(source+';return Bridge')()
module.exports=game
if(require.main===module){
 const {create,build,start,cut,tick,spawn,canHit,undo,next,retry,moveHero}=game
 const s=create('mine')
 assert.equal(s.money,7)
 assert(build(s,'east','rail'))
 assert(!build(s,'east','rail'))
 assert(!build(s,'south','rail'))
 assert(build(s,'lip','wall'))
 assert.equal(s.money,0)
 undo(s)
 assert.equal(s.money,3)
 assert(!cut(s))
 const high=s.towers.find(t=>t.id==='east'), low={...high,z:0,y:4}
 const deck=spawn(s,'drum',true),ground=spawn(s,'bud',false)
 Object.assign(deck,{x:0})
 Object.assign(ground,{x:0,y:9})
 assert(canHit(s,high,deck)&&!canHit(s,high,ground))
 assert(!canHit(s,low,deck)&&canHit(s,low,ground))
 assert(canHit(s,high,{...ground,y:13}))
 assert(build(s,'lip','wall'))
 start(s)
 assert(!build(s,'back','wall'))
 assert(!s.enemies.length)
 s.queue=[]
 const heavy=spawn(s,'drum',true),fly=spawn(s,'wing',true)
 heavy.x=fly.x=0
 for(let i=0;i<4;i++)Object.assign(spawn(s,'bud',false),{x:.12*i,y:9.6})
 const wall=s.towers.find(t=>t.id==='lip')
 assert(cut(s)&&!cut(s))
 for(let i=0;i<14;i++)tick(s)
 assert(heavy.z>0&&heavy.z<deck.z)
 for(let i=0;i<33;i++)tick(s)
 assert.equal(heavy.z,0)
 assert(!heavy.upper&&fly.upper&&fly.z===deck.z)
 assert.equal(s.stats.crushed,4)
 assert(wall.hp<wall.max)
 const late=spawn(s,'drum',true)
 late.x=-2
 for(let i=0;i<80;i++)tick(s)
 assert(!late.upper)
 retry(s)
 assert.equal(s.phase,'plan')
 assert.equal(s.money,0)
 assert.equal(s.towers.find(t=>t.id==='lip').hp,wall.max)
 assert(!s.open)
 assert(moveHero(s,{x:3,y:9,z:3}))
 assert(s.hero.z>0)
 for(const map of ['mine','valley']){
  const a=create(map)
  start(a)
  a.queue=[]
  const roller=spawn(a,'drum',true)
  roller.x=8.4
  for(let i=0;i<1700&&a.phase==='fight';i++)tick(a)
  assert.equal(a.phase,'clear')
  if(map==='mine'){
    assert.equal(a.hp,12)
    assert.equal(a.mine,3)
    assert.equal(a.stats.bonus,3)
  }else{
    assert.equal(roller.z,0)
    assert(a.hp<12)
    assert.equal(a.stats.bonus,0)
  }
  const budget=a.money
  assert(next(a))
  assert(!next(a))
  assert.equal(a.money,budget)
  assert.equal(a.wave,1)
 }
 // The same layout can be played with the bridge down or lifted.
 // A wave reward must never be duplicated on retry.
 for(const map of ['mine','valley'])for(const mode of [0,2]){
  const run=create(map)
  run.policy=mode
  build(run,'south','rail');build(run,'back','wall')
  for(let i=0;i<3;i++){
   if(i===1)assert(build(run,'east','rail'))
   if(i===2)assert(run.money>=5?game.change(run,'south','up'):build(run,'near','rail'))
   start(run)
   const finish=()=>{
    for(let j=0;j<90*60&&run.phase==='fight';j++)tick(run)
    assert.equal(run.phase,i===2?'won':'clear',map+'/'+mode+'/'+i)
   }
   finish()
   if(!i){
    if(mode===2)assert(run.stats.crushed>0)
    else assert(!run.open)
    if(map==='mine')assert.equal(run.stats.bonus,mode?3:0)
    const score=[run.hp,run.mine,run.money,run.stats.killed]
    assert(retry(run))
    start(run);finish()
    assert.deepEqual([run.hp,run.mine,run.money,run.stats.killed],score)
   }
   if(i<2)next(run)
  }
 }
 const bare=create('valley')
 start(bare)
 for(let j=0;j<75*60&&bare.phase==='fight';j++)tick(bare)
 assert.equal(bare.phase,'lost')
 assert(retry(bare)&&bare.money===7&&bare.hp===12)
 console.log('上下层射界、坠落、浮翼、绕坡、留桥和自动收桥双图通关、失守与重试通过')
}
