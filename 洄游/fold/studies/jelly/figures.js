// Gallery and in-game buttons are cut from the same model sheet.
function createUI(){
 const realms=Object.fromEntries(Object.entries(gardens).map(([id,[name]])=>[id,name]))
 const palette={cobalt:'#006754',violet:'#ad3e2a',dark:'#213e36',milk:'#fffce6'}
 const miniatures=new Image()
 function mount(){
  if(entry==='bridge'){
   miniatures.src=getComputedStyle(document.documentElement).getPropertyValue('--models').trim().slice(5,-2)
   return
  }
  document.querySelector('#crystal').dataset.toy='core'
  document.querySelector('#home .insignia').outerHTML=assets.mark
  const spare=document.querySelector('#portrait')
  spare.dataset.toy='mage'
  const nav=document.querySelector('#replay').parentElement
  const link=document.createElement('a')
  link.textContent='实验室';link.href=links.bridge
  nav.append(document.createElement('i'),link)
 }
 function face(id){
  return '<span class="seal" data-unit="'+id+'" aria-hidden="true"><span data-toy="'+id+'"></span></span>'
 }
 function reward(id){
  return '<span class="art" aria-hidden="true" data-toy="gift-'+id+'"></span>'
 }
 function figure(c,id){
  const i=assets.keys.indexOf(id)
  if(i<0)return false
  const render=()=>{
   const g=c.getContext('2d'),side=miniatures.naturalWidth/8
   g.fillStyle='#e2f4dc'
   g.fillRect(0,0,c.width,c.height)
   g.drawImage(miniatures,(i%8)*side,Math.floor(i/8)*side,side,side,0,0,c.width,c.height)
  }
  c.removeAttribute('data-figure')
  if(miniatures.naturalWidth)render()
  else miniatures.addEventListener('load',render,{once:true})
  return true
 }
 return {mount,realms,palette,face,reward,figure}
}
