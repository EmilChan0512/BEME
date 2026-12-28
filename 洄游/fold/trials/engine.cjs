'use strict'
// Browser and Node assemble the very same engine files. No combat source rewrites.
const fs = require('node:fs')
const path = require('node:path')

const engine = ['content', ...[
  'terrain','growth','fortune','rules','voyage','branches','heroes','pile','physics','magic','lab',
].map(id=>'bridge/'+id)]
const experiments = ['heroes','kit','run','trace','study','supply','setup-code','odds','journey','choice','timing','session','archive','collection','next','pair']
function read(name) {
  return fs.readFileSync(path.resolve(__dirname,name),'utf8').replace(/\r\n/g,'\n').trimEnd()
}
function scripts() {
  const files = [...engine.map(id=>'../src/'+id), ...experiments]
  return files.map(name=>'// '+name+'.js\n'+read(name+'.js')).join('\n\n')
}
function simulation() {
  return Function(scripts()+'\nreturn {Bridge, Lab, Pile, Magic, Branches, Dynamics, Heroes, foe, dt, TrialHeroes, TrialKit, TrialRun, TrialTrace, TrialStudy, TrialSupply, TrialSetupCode, TrialOdds, TrialGrowth, TrialChoice, TrialTiming, TrialSession, TrialArchive, TrialCollection, TrialNext, TrialPair}')()
}
module.exports = {read, engine, experiments, scripts, simulation}
