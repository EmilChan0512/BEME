'use strict'
// Run only named suites, in fresh processes. Build checks never regenerate
// the offline pages. An unsuccessful script always leaves a nonzero exit.
const {spawnSync}=require('node:child_process')
const path=require('node:path')
const root=path.join(__dirname,'..')
const tests=(names,prefix='')=>names.trim().split(/\s+/).map(name=>['test/'+prefix+name+'.cjs'])
const builds=names=>names.map(file=>[file,'--check'])
const entry=builds(['trials/build.cjs','trials/handout.cjs'])
const rules=tests(`kit roster arsenal five heroes-study run parts study bench supply growth session edit archive
  page odds odds-report choice paths timing timing-report
  pair next next-report trace history code redraw redraw-report collection keep keep-report handout packet suite`,'trials-')
const browser=tests(`labs-play roster-play five-play surface play setup range journal odds-play choice-play command watch params
  checkpoints storage presets practice timing-play pair-play next-play trace-play history-play first-play touch code-play
  redraw-play collection-play keep-play compact handout-play handoff`,'trials-')
const baseline=[
  ...builds(['bridge.cjs','story/build.cjs','studies/art/build.cjs']),
  ...tests(`lab branches heroes heroes-play overdrive-play arena physics-replay crossing crossing-mage crossing-sound
    lab-play lab-control-play lab-params-play lab-pause-play lab-sound-play branches-play physics-play
    crossing-cinema crossing-facing crossing-controls crossing-play crossing-retry crossing-runtime crossing-live crossing-reel`),
  ['presentation/test.cjs'],
]
function plan(args) {
  const modes=args.filter(s=>s!=='--list')
  if (modes.length>1 || modes.some(s=>!['--ui','--baseline','--all'].includes(s))) {
    throw Error('用法  node trials/check.cjs [--ui | --baseline | --all] [--list]')
  }
  const group=modes[0]==='--all'?[...rules,...browser,...baseline]:
    modes[0]==='--ui'?browser:modes[0]==='--baseline'?baseline:rules
  return [...entry,...group]
}
function main(args) {
  const tasks=plan(args), start=Date.now(), failures=[]
  if (args.includes('--list')) {
    for (const task of tasks) console.log('node',...task)
    return
  }
  if (tasks.includes(browser[0]) || tasks.includes(baseline[0])) {
    try { require.resolve('playwright') } catch {
      throw Error('浏览器回归需要本机 Chrome 和可由 Node 加载的 Playwright。可将 NODE_PATH 指向已有的 node_modules。')
    }
  }
  for (const [i,task] of tasks.entries()) {
    console.log('['+(i+1)+'/'+tasks.length+'] node '+task.join(' '))
    const result=spawnSync(process.execPath,task,{cwd:root,windowsHide:true,stdio:'inherit'})
    if (result.status===0) continue
    failures.push(task.join(' '))
    if (result.error) console.error(result.error.message)
    // Never test an out-of-date page against newer sources.
    if (task[1]==='--check' || result.signal) break
  }
  if (failures.length) {
    console.error('复验未完成或失败，检查以下命令\n'+failures.map(j=>'node '+j).join('\n'))
    process.exitCode=1
  } else console.log('通过 '+tasks.length+' 项检查，耗时 '+Math.round((Date.now()-start)/1000)+' 秒。真人体验另行验收。')
}
if (require.main===module) main(process.argv.slice(2))
module.exports={plan}
