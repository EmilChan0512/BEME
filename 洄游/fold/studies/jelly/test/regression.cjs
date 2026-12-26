'use strict'
// Redirect the shipping browser tests to these two offline documents, with
// the same original baseline and assertions. No source files are rewritten.
const path=require('node:path'),fs=require('node:fs')
const {createRequire}=require('node:module'),{spawnSync}=require('node:child_process')
const root=path.resolve(__dirname,'../../..')
const story=path.resolve(__dirname,'../../../../折阵·星环渡-果冻3D.html')
const lab=path.resolve(__dirname,'../../../../折阵·断桥-果冻3D.html')
const cases=['crossing-controls','crossing-play','crossing-cinema','crossing-retry','crossing-live','audit']
const labCases=['bridge-play','fields-play','physics-play','lab-params-play','overdrive-play','oddities-play',
 'voyage-play','research-play','fortune-play','fieldbook-play','branches-play']
function run(test){
 if(!/^[a-z-]+$/.test(test))throw Error('Invalid test name')
 const file=path.join(root,test==='audit'?'studies/art/audit.cjs':'test/'+test+'.cjs')
 const js=fs.readFileSync(file,'utf8')
  .replaceAll("'../../折阵·断桥.html'", JSON.stringify(lab))
  .replaceAll("'../../折阵·断桥'+suffix+'.html'",JSON.stringify(lab))
  .replaceAll("p.goto(url)",test==='bridge-play'?"p.goto(url+'#mine')":"p.goto(url)")
  .replaceAll("'../../折阵·星环渡.html'",JSON.stringify(story))
  .replaceAll("'../../折阵·断桥-美术试作.html'",JSON.stringify(lab))
  .replaceAll("type==='webgl'?null:", "type==='webgl'||type==='webgl2'?null:")
  .replaceAll("game('-美术试作')",'pathToFileURL('+JSON.stringify(lab)+').href')
  .replaceAll('fold.crossing.v1.','fold.jelly.crossing.v1.')
  .replaceAll('fold.art.orrery.v1.','fold.jelly.bridge.v1.')
  .replaceAll('fold.bridge.checkpoint.v1','fold.jelly.bridge.v1.checkpoint')
  .replaceAll('fold.bridge.voyage.v1','fold.jelly.bridge.v1.voyage')
  .replaceAll('fold.bridge.lab.v1','fold.jelly.bridge.v1.lab')
  .replaceAll('fold.bridge.lab.mix','fold.jelly.bridge.v1.mix')

 process.argv=[process.execPath,file,lab]
 Function('require','__dirname','__filename',js)(createRequire(file),path.dirname(file),file)
}
if(process.argv[2]==='--case')run(process.argv[3])
else{
 const chosen=process.argv.includes('--full')?[...cases,...labCases]:process.argv.length>2?process.argv.slice(2):cases
 const failed=[]
 for(const test of chosen){
   console.log('\n'+test+' …')
   const result=spawnSync(process.execPath,[__filename,'--case',test],{stdio:'inherit',timeout:240000})
   if(result.status!==0)failed.push(test)
 }
 if(failed.length)throw Error('Failed tests: '+failed.join(', '))
 console.log('Passed '+chosen.length+' browser suites')
}
