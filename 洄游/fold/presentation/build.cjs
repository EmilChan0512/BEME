'use strict'
// Offline page assembly. A theme can supply CSS only, GUI slots only or a
// full scene factory. A theme never receives or edits the game source.
const fs=require('node:fs'),path=require('node:path')
const entries={
 crossing:{name:'折阵·星环渡',page:require('../story/build.cjs').page},
 bridge:{name:'折阵·断桥',page:require('../studies/art/build.cjs').page}
}
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n').trimEnd()
const json=data=>JSON.stringify(data).replace(/</g,'\\u003c')
function build(theme,{out=path.resolve(__dirname,'../..'),check=process.argv.includes('--check')}={}){
 const {id,dir,tag,name=tag,color,illustrations=true,assets={},scripts=[],scene=[],vendor=[],css={}}=theme
 if(!/^[a-z][a-z0-9-]*$/.test(id)||!tag||/[\\/:*?"<>|]/.test(tag+name))throw Error('Invalid theme identifier or title')
 const load=file=>read(path.resolve(dir,file))
 const join=files=>files.map(load).join('\n\n')
 const links=Object.fromEntries(Object.entries(entries).map(([entry,e])=>{
  const file=theme.files?.[entry]??e.name+'-'+tag+'.html'
  if(!/^[^\\/:*?"<>|]+\.html$/i.test(file))throw Error('Invalid entry filename')
  return [entry,file]
 }))
 if(links.crossing.toLowerCase()===links.bridge.toLowerCase())throw Error('Duplicate entry filename')
 const library=(theme.license?'/*\n'+load(theme.license)+'\n*/\n':'')+join(vendor)
 const code=join(scripts)
 const adapter=read(path.join(__dirname,'runtime.js'))
 const render=scene.length?[
  read(path.join(__dirname,'frame.js')),
  'function createScene(canvas){',join(scene),'return openScene(canvas)','}'
 ].join('\n'):''
 const results={}
 for(const [entry,host] of Object.entries(entries)){
  const {html,js,css:base}=host.page({illustrations})
  const options={entry,links,assets}
  const title=theme.titles?.[entry]
  const slots=[]
  if(scene.length)slots.push('createScene')
  if(scripts.length)slots.push('...createUI()')
  if(title)slots.push('title:'+json(title))
  if(entry==='bridge'&&theme.files?.bridge)slots.push('exportStem:'+json(path.parse(links.bridge).name))
  const view=[
   "'use strict'",
   'const FoldProfile='+json('fold.'+id+'.'+entry+'.v1.'),
   'const FoldAppearance=(()=>{',adapter,
   'const {entry,links,assets}='+json(options),code,render,
   'return install({'+slots.join(',')+'})',
   '})()'
  ].join('\n')
  const parts=[library,view,js].filter(Boolean)
  for(const block of parts){
   if(/<\/script|LAB_AUDIO_BANK/i.test(block))throw Error('Unresolved inline script or sound bank')
   Function(block)
  }
  const sheet=[theme.styles?.common,theme.styles?.[entry],theme.baseCSS!==false&&base,join(css.common||[]),join(css[entry]||[])].filter(Boolean).join('\n')
  if(/<\/style|@asset\(|ANGEL_PLATES/i.test(sheet))throw Error('Unresolved theme styles')
  // Only substitute designated HTML template slots. Scripts are opaque.
  const template=title==null?html.replace('</title>','　'+name+'</title>'):
   html.replace(/<title>[^<]*<\/title>/,()=>'<title>'+title.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</title>')
  const body=template
   .replace(/(<meta name="theme-color" content=")#[\da-f]+/i,(m,p)=>color?p+color:m)
   .replace('/* styles */',()=>sheet)
   .replace('/* scripts */',()=>parts.join('\n</script>\n<script>\n'))+'\n'
  const file=path.join(out,links[entry])
  if(check){
   if(read(file)!==body.trimEnd())throw Error('Rebuild '+file)
  }else fs.writeFileSync(file,body)
  console.log(links[entry],Buffer.byteLength(body)+' bytes')
  results[entry]=file
 }
 return results
}
module.exports={build}
