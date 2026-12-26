'use strict'
// Stable order shared by the renderer for the cards and the two HTML builds.
const heroes='mage guard ranger frost smith shade oath arc forge swarm'.split(' ')
const defenses='rail mortar wall pod saw well bell core'.split(' ')
const enemies='bud seed split dart wing gale ram prism siege ward mender blink nest drum crown king'.split(' ')
const relics='bolts core tome shield shell sand'.split(' ').map(id=>'gift-'+id)
const keys=[...heroes,...defenses,...enemies,...relics]
const position=i=>(i%8)*100/7+'% '+Math.floor(i/8)*25+'%'
function style(sheet){
 const rules=keys.map((id,i)=>{
   const selectors=['[data-toy="'+id+'"]']
   if(heroes.includes(id))selectors.push('body.orrery #lab[data-portrait="'+id+'"]','body.orrery #lab .heroList [data-arg="'+id+'"]')
   return selectors.join(',')+'{--toy:'+position(i)+'}'
 })
 return ':root{--models:url("data:image/webp;base64,'+sheet+'")}\n'+rules.join('\n')
}
module.exports={heroes,defenses,enemies,relics,keys,style}
