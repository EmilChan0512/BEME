'use strict'
const path = require('node:path')
const fs = require('node:fs')
const sources = ['content','campaign','combat','records']
const source = sources.map(f=>fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8')).join('\n')
module.exports = Function(source+'\nreturn { '+[
 'TAU','dt','clamp','enemyScale','types','foe','formations','gifts','offer','runInfo','trialInfo','schedule','sizeOf',
 'newRun','serialize','deserialize','layout','room','build','move','sell','upgrade','repair','expand','scout','risk',
 'waveData','choose','retry','begin','tick','addEnemy','guide','release','hit','fire','statsFor','rangeOf',
 'emptyBook','parseBook','saveResult','discover','unlock','checkBadges'
].join(',')+' }')()
