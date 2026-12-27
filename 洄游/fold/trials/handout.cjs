'use strict'
// The facilitator view, paper form and separate player text all come from
// the same Markdown sheet. Never read a gameplay save or a study report.
const fs=require('node:fs'), path=require('node:path')
const {read,simulation}=require('./engine.cjs')
const {TrialSetupCode:C}=simulation()
const output=path.resolve(__dirname,'../../折阵·试玩单.html')
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function parse() {
  const blocks=read('playtest.md').split(/^## /m).slice(1)
  const section=heading=>{
    const b=blocks.find(s=>s.startsWith(heading+'\n'))
    if (!b) throw Error('缺少试玩单章节 '+heading)
    return b.split('\n').slice(1).map(s=>s.trim()).filter(s=>s && s!=='---')
  }
  const rows=(lines,count)=>lines.filter(s=>s.startsWith('|')).slice(2).map(s=>{
    const row=s.slice(1,-1).split('|').map(v=>v.trim())
    if (row.length!==count) throw Error('请核对试玩单表格 '+s)
    return row
  })
  const player=section('给试玩者'), host=section('给主持人')
  const routes=section('后续复试选一项'), sheet=section('一局一份记录')
  const prompt='打开[离线试炼场](../../折阵·试炼场.html#growth)。'
  if (player.length!==2 || !player[0].startsWith(prompt)) throw Error('请核对玩家引导')
  player[0]=player[0].slice(prompt.length)
  return {player,host,guide:routes[0],routes:rows(routes,4),sheet:rows(sheet,2),foot:sheet.at(-1)}
}
function playerText() {
  return ['折阵 · 第一次守桥','请解压后用 Chrome 或 Edge 打开同一目录的「折阵·试炼场.html」。',
    ...parse().player,'离开前如需保留这一局，可从「记录」里选择战局导出。'].join('\n\n')+'\n'
}
function render() {
  const data=parse()
  const mark=read('index.html').match(/<div class="identity">(<svg.*?<\/svg>)/)?.[1]
  if (!mark) throw Error('找不到试炼场标记')
  const codeLink=(text,label)=>{
    const code=text.replaceAll('`','')
    if (C.encode(C.decode(code))!==code) throw Error('试玩单组局码无效')
    return '<a data-code="'+code+'" href="折阵·试炼场.html#play='+code+'"><b>'+label+'</b>'+code+'</a>'
  }
  const routes=data.routes.map(([goal,a,b,when],index)=>
    '<li><div class="question"><span>'+String(index+1).padStart(2,'0')+'</span><div><h3>'+escape(goal)+'</h3><p>'+escape(when)+'</p></div></div>'+
    '<div class="variants">'+codeLink(a,'A')+codeLink(b,'B')+'</div></li>').join('\n')
  const [lead,...steps]=data.host
  const instructions=steps.map((s,i)=>{
    if (!s.startsWith((i+1)+'. ')) throw Error('请核对主持人说明次序')
    const text=escape(s.slice(s.indexOf(' ')+1)).replaceAll('`','').replace('洄游/折阵·试炼场.html','折阵·试炼场.html')
    return '<li>'+text+'</li>'
  }).join('\n')
  const blanks=data.sheet.map(([title])=>'<tr><th scope="row">'+escape(title)+'</th><td></td></tr>').join('\n')
  const template=read('handout.html')
  const tokens={
    style:read('handout.css'),stamp:require('./build.cjs').page().stamp,
    mark,lead:escape(lead),steps:instructions,guide:escape(data.guide),routes,blanks,foot:escape(data.foot),
    player:data.player.map(s=>'<p>'+escape(s)+'</p>').join('\n'),
  }
  return template.replace(/\{\{(\w+)\}\}/g,(s,key)=>{
    if (!Object.hasOwn(tokens,key)) throw Error('未知模板字段 '+key)
    return tokens[key]
  })+'\n'
}
if (require.main===module) {
  const html=render()
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(output,'utf8').replaceAll('\r\n','\n')!==html) throw Error('请重新构建折阵试玩单')
  } else fs.writeFileSync(output,html)
  console.log(path.basename(output),Buffer.byteLength(html)+' bytes')
}
module.exports={output,render,playerText}
