'use strict'
// Only the two reviewed Git blobs and two generated text files can enter
// the ZIP. Never bundle a directory, browser profile or player submission.
const fs=require('node:fs'), path=require('node:path')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const game=require('./build.cjs'), guide=require('./handout.cjs')
const root=path.resolve(__dirname,'../../..')
const gameName=path.basename(game.output), guideName=path.basename(guide.output)
const digest=content=>createHash('sha256').update(content).digest('hex')
function prepare(commit,readBlob) {
  if (!/^[a-f0-9]{40}$/.test(commit)) throw Error('需要完整的 Git 提交编号')
  const stamp=game.page().stamp
  const files={[gameName]:readBlob(gameName),[guideName]:readBlob(guideName)}
  for (const [name,expected] of [[gameName,game.html()],[guideName,guide.render()]]) {
    if (files[name]!==expected) throw Error(name+' 与当前源码不符。请先构建、检查并提交。')
  }
  files['给试玩者.txt']=guide.playerText()
  files['版本清单.txt']=['折阵 · 离线试玩包','',
    '请先完整解压。用 Chrome 或 Edge 打开「'+guideName+'」，两个 HTML 放在同一目录。',
    '试炼场版本 '+stamp+'　可在试玩单页脚与试炼设置中核对。',
    '源码提交 '+commit,
    '不同目录或浏览器可能不共享进度。换设备前从「记录」勾选导出。分享完整原话前请取得许可。',
    '本包无玩家档案、人工结论或自动化战果报告。','',
    'SHA-256',...Object.entries(files).map(([name,value])=>digest(value)+'  '+name),''].join('\n')
  return {stamp,files}
}
function packet() {
  const git=(...args)=>execFileSync('git',['-c','core.autocrlf=false',...args],{cwd:root,windowsHide:true,maxBuffer:16*1024*1024})
  const commit=git('rev-parse','HEAD').toString().trim()
  const tree=commit+':洄游'
  const {files,stamp}=prepare(commit,name=>git('cat-file','blob',tree+'/'+name).toString('utf8'))
  const mtime=git('show','-s','--format=%cI',commit).toString().trim()
  const text=Object.entries(files).filter(([name])=>name.endsWith('.txt'))
  const bytes=git('archive','--format=zip','--mtime='+mtime,
    ...text.map(([name,value])=>'--add-virtual-file='+name+':'+value),tree,'--',gameName,guideName)
  const target=path.join(root,'洄游','折阵·离线试玩-'+commit.slice(0,8)+'.zip')
  return {commit,stamp,files,bytes,target}
}
if (require.main===module) {
  const args=process.argv.slice(2)
  if (args.length>1 || (args.length && !['--check','--preview'].includes(args[0]))) {
    throw Error('用法  node trials/packet.cjs [--preview | --check]')
  }
  const {stamp,bytes,target,files}=packet()
  if (args[0]!=='--preview') {
    if (!args.length && !fs.existsSync(target)) fs.writeFileSync(target,bytes,{flag:'wx'})
    if (!fs.readFileSync(target).equals(bytes)) throw Error('已有试玩包内容不同，已保留原文件')
    console.log(target)
  }
  console.log(stamp,Object.keys(files),bytes.length+' bytes',digest(bytes))
}
module.exports={prepare,packet}
