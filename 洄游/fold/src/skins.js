'use strict'

// Skins own the model ramps, world marks and optional paint pass. None of
// these properties enter the simulation, snapshots or replay tape.
const skins={
  minimal:{
    name:'极简',floor:'afadae',shadow:'0824b6',ink:'242633',soft:'636577',seam:'414455',
    marks:{alert:'#6a2c90',text:'#36384c',outline:'#afadaed9',shield:'#9caeff',aim:'#102db4',
      positive:'#c4ef4f',tether:'#243cff9e',zone:'#f6f8ff62',danger:'#692792',blind:'#554d6bc4',
      caption:'#202539',stroke:'#fff',valid:'#102db4',invalid:'#793395',line:'#162dcf'},
    tones:{
      white:['fdfbfb','ebe9ec','b9bbc4','828799','585f75'],
      metal:['f6f6fc','cbced9','939aad','606778','343848'],
      dark:['888ca2','59627b','3c455e','272c3e','15182a'],
      light:['ffffff','ffffff','ffffff','ffffff','f8f9ff'],
      blue:['aabeea','5273fa','2746dd','1129ad','112267'],
      lilac:['f7eaff','e7bdff','d7a1ff','bf8dee','9959d7'],
      violet:['ebc6ff','cd8aff','ad59ee','8742c2','622a9a'],
      grape:['cb89ff','a05ae7','8334c3','541f9e','37146d'],
      lime:['edffa9','c4ef4f','a3d436','79aa24','487720'],
      hair:['ffffff','f8f7ff','d8dce7','a4acc4','7b839c'],
      porcelain:['fffcfa','f7f3f3','e7e3e8','c9c9d2','abaebc'],
      onyx:['4c5061','323848','252939','181d2d','111528'],
      glass:['dce6ff','b3caff','6d91f6','4565db','243f9d'],
      glow:['efffc5','deff67','c1ff2f','94f637','85de19']
    }
  },
  violet:{
    name:'紫夜',floor:'100b24',shadow:'0a061e',ink:'191033',soft:'533e88',seam:'39255d',
    marks:{alert:'#ff94db',text:'#dfd4ff',outline:'#100b24ee',shield:'#fda1e6',aim:'#5433ad',
      positive:'#8efbff',tether:'#9ef7ffad',zone:'#9882ef40',danger:'#ff79c7',blind:'#ef9dda',
      caption:'#fff6ff',stroke:'#21103f',valid:'#8efbff',invalid:'#ff79c7',line:'#83fafa'},
    tones:{
      white:['fff8ff','e6d8ff','b6a2ef','8272cd','4c3885'],
      metal:['f5edff','c7c1fa','998aca','6157a7','463277'],
      dark:['9384ca','6952ab','493878','2d2254','1b1034'],
      light:['ffffff','fafeff','f6faff','ede8ff','d1c2ff'],
      blue:['ceffff','77faff','45d6f4','2b8be3','4941a7'],
      lilac:['fff2ff','ffd9fb','f9aaf4','d96be9','9751b6'],
      violet:['ffd3fa','ff92d7','f856ae','cf358d','892c79'],
      grape:['ff92df','ec59cc','b735b9','79249c','511a6d'],
      lime:['ffebfb','ffb0e7','ff75bc','f43c9c','982375'],
      hair:['ffffff','f4eeff','dfd5ff','ac98f1','7363b5'],
      porcelain:['fff6ff','fff0ff','f9ddfc','d2b5f5','ab8cd4'],
      onyx:['6b579f','493879','32255a','251745','130d2a'],
      glass:['edfcff','a1ecff','65c7ff','359fef','4262d9'],
      glow:['fffcff','fff1fa','ffd8fe','ffa4ed','fe88db']
    },
    cloud:true,paint:(s,time,opt)=>paintViolet(s,time,opt)
  }
}
const defaultSkin='violet'
function savedSkin(key){return Object.hasOwn(skins,key)?key:'minimal'}
function skinChoice(key){
  return '<span class="skinSample" data-look="'+key+'" aria-hidden="true"></span>'+skins[key].name
}
function skinShortcut(){
  const ids=Object.keys(skins),id=ids[(ids.indexOf(settings().skin)+1)%ids.length]
  return btn('skin',skinChoice(id),'skinShortcut',id,false,'切换到'+skins[id].name+'皮肤')
}
function applySkin(key){
  const skin=skins[key]
  if(!skin||document.documentElement.dataset.skin===key)return
  useMaterials(skin)
  document.documentElement.dataset.skin=key
  document.querySelector('meta[name="theme-color"]').content='#'+skin.floor
  for(const id of ['sky','splats'])$(id).hidden=!skin.paint
  portraits.clear()
  exhibitSurface=null
  resize()
}
