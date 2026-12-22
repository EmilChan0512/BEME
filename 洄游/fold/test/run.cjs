'use strict'
const path=require('node:path')
const {spawnSync}=require('node:child_process')
const rules=['rules','monsters','fronts','mortar','siege','campaign','combat','records','storage','aim','husk','replay','station','gifts','legacy','ledger']
const browser=['controls','interface','drag','pilotdrag','volume','post','placement','ending','rewatch','rescue','fit','visual','files','fallback',
  'depth','intel','inherit','journal','practice','lessons','gallery','arsenal','lineup','skins','ecology']
const args=process.argv.slice(2)
const selected=args.includes('--all')?[...rules,...browser]:args.includes('--ui')?browser:rules
const file=args.find(a=>!a.startsWith('--'))
const start=Date.now()
function run(script,...argv){
  const r=spawnSync(process.execPath,[path.resolve(__dirname,script),...argv],{stdio:'inherit',windowsHide:true})
  if(r.status!==0){
    console.error('FAILED',script,r.error||'')
    process.exit(r.status||1)
  }
}
run('../build.cjs','--check')
for(const name of selected)run(name+'.cjs',...(file&&browser.includes(name)?[file]:[]))
console.log('OK',selected.length,'组',Math.round((Date.now()-start)/1000)+'s',selected.some(n=>browser.includes(n))?(process.env.FOLD_BROWSER||'chrome'):'Node')
