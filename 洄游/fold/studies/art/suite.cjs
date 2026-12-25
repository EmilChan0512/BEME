'use strict'
// Reuse the unmodified Playwright assertions, substituting only the file URL and lab key.
// Tests run in the original browser harness's new offline, non-persistent contexts.
const fs = require('node:fs'), path = require('node:path'), {createRequire}=require('node:module')
const cases=['heroes-play','hero-cues','physics-play','lab-pause-play','lab-control-play','inspect-play','branches-play']
const name=process.argv[2]||cases[0]
if(!cases.includes(name))throw Error('Select one of '+cases.join(', '))
const file = path.resolve(__dirname,'../../test/'+name+'.cjs')
const source=fs.readFileSync(file,'utf8')
const game=source.replace('../../折阵·断桥.html','../../折阵·断桥-美术试作.html')
if(game===source)throw Error('Test entry has changed')
process.argv.splice(2,1)
Function('require','__dirname',game.replaceAll('fold.bridge.lab.v1','fold.art.orrery.v1.lab'))(createRequire(file),path.dirname(file))
