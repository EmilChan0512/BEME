'use strict'
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const input=path.resolve(__dirname,'../trials/packet.cjs')
assert.ok(fs.existsSync(input),'需要按文件白名单导出不含本机记录的离线试玩包')
const {prepare}=require(input)
const {html,page}=require('../trials/build.cjs')
const {render,playerText}=require('../trials/handout.cjs')
const stamp=page().stamp
const head='a'.repeat(40), game='折阵·试炼场.html', guide='折阵·试玩单.html'
const tracked={[game]:html(),[guide]:render()}
const legacy=['折阵·断桥.html','折阵·断桥-美术试作.html','折阵·奖励演武.html','折阵·星环渡.html']
for (const name of legacy) tracked[name]=fs.readFileSync(path.join(__dirname,'../..',name),'utf8').replaceAll('\r\n','\n')
const make=(tx=tracked,hash=head)=>prepare(hash,name=>tx[name])
const data=make({...tracked,'试玩反馈.json':'本机原话','实测.md':'机器战果'})
assert.equal(data.stamp,stamp)
assert.deepEqual(Object.keys(data.files).sort(),[game,guide,...legacy,'给试玩者.txt','版本清单.txt'].sort())
assert.equal(data.files[game]===tracked[game],true)
assert.equal(data.files[guide]===tracked[guide],true)
assert.equal(data.files['给试玩者.txt'],playerText())
assert.doesNotMatch(data.files['给试玩者.txt'],/机器战果|本机原话|F1-/)
assert.ok(data.files['版本清单.txt'].includes(stamp))
assert.ok(data.files['版本清单.txt'].includes(head))
for (const key of [game,guide,...legacy,'给试玩者.txt']) {
  const hash=require('node:crypto').createHash('sha256').update(data.files[key]).digest('hex')
  assert.ok(data.files['版本清单.txt'].includes(hash))
}
assert.throws(()=>make({...tracked,[game]:tracked[game]+'x'}),/试炼场/)
assert.throws(()=>make({...tracked,[guide]:'旧版'}),/试玩单/)
for (const name of legacy) assert.throws(()=>make({...tracked,[name]:'旧版'}),/断桥|奖励演武|星环渡/)
assert.throws(()=>make(tracked,'other'))
assert.throws(()=>make({}))
console.log('便携试玩包 · 六份已核验 HTML、玩家说明与版本清单，输入不匹配时停止，不收集其他文件')
