'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const file=path.resolve(__dirname,'../trials/check.cjs')
assert.ok(fs.existsSync(file),'需要一个可从任何工作目录启动的试炼场回归入口')
const {plan}=require(file)
const keys=a=>a.map(parts=>parts.join(' '))
const quick=keys(plan([])), ui=keys(plan(['--ui'])), base=keys(plan(['--baseline']))
const all=keys(plan(['--all']))
assert.deepEqual(quick,keys(plan(['--list'])))
assert.deepEqual(all,keys(plan(['--list','--all'])))
assert.deepEqual([...new Set([...quick,...ui,...base])],all)
assert.equal(all.length,new Set(all).size)
assert.equal(quick[0],'trials/build.cjs --check')
for (const build of ['trials/build.cjs','trials/handout.cjs','bridge.cjs','story/build.cjs','studies/art/build.cjs']) {
  assert.ok(all.includes(build+' --check'))
  assert.ok(!all.includes(build))
}
for (const name of fs.readdirSync(__dirname).filter(n=>/^trials-.*\.cjs$/.test(n))) {
  const key='test/'+name, src=fs.readFileSync(path.join(__dirname,name),'utf8')
  const browser=/require\(['"]\.\/browser\.cjs['"]\)/.test(src)
  assert.equal(ui.includes(key),browser,key+' 浏览器分组')
  assert.equal(quick.includes(key),!browser,key+' 规则分组')
  assert.equal(all.filter(v=>v===key).length,1,key+' 应纳入完整回归')
}
assert.ok(base.includes('presentation/test.cjs'))
assert.ok(base.includes('test/lab-play.cjs'))
assert.ok(base.includes('test/crossing-live.cjs'))
assert.ok(!all.includes('test/lab-soak.cjs'))
for (const [name,flag] of plan(['--all'])) {
  assert.ok(!name.includes('..') && fs.existsSync(path.join(__dirname,'..',name)),name)
  assert.ok(!flag || flag==='--check')
}
assert.throws(()=>plan(['--unknown']))
assert.throws(()=>plan(['--ui','--baseline']))
console.log('试炼场 · 规则与浏览器套件全覆盖，原首关、实验室和换皮回归使用独立分组')
