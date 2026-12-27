// Optional production tool, not required to build or play. Run with sharp and the nine PNG plates in argument 1.
const path=require('node:path')
const sharp=require('sharp')
const sheets={
 arsenal:[[0,0,355,353],[383,0,720,353],[724,0,1079,353],[1090,0,1448,354],[28,355,355,702],[408,355,692,697],[735,355,1060,700],[1100,355,1432,700],[29,702,340,1086],[379,697,710,1086],[737,703,1080,1086],[1117,700,1448,1086]],
 vanguard:[[0,0,363,365],[366,0,718,365],[728,0,1085,365],[1100,0,1448,365],[20,369,349,722],[368,370,715,723],[698,366,1083,721],[1083,393,1448,700],[0,724,346,1086],[354,761,721,1070],[723,725,1078,1062],[1080,714,1448,1086]],
 host:[[0,0,351,355],[373,45,710,349],[725,0,1063,352],[1065,32,1448,347],[0,357,335,710],[335,355,725,704],[725,352,1085,710],[1085,358,1448,711],[0,734,338,1086],[322,712,726,1086],[709,716,1078,1086],[1046,716,1448,1086]]
}
async function pack(key){
 const file=path.resolve(process.argv[2],key+'.png'),out=path.join(__dirname,key+'.webp')
 if(!sheets[key])return sharp(file).webp({quality:key==='stone'?86:94}).toFile(out)
 const cells=await Promise.all(sheets[key].map(async([left,top,r,b],i)=>{
  const width=r-left,height=b-top
  const pix=await sharp(file).extract({left,top,width,height}).ensureAlpha().raw().toBuffer()
  // Alpha test at the sprite boundary to discard translucent matte pixels. Trim outside the silhouettes.
  for(let n=0;n<width*height;n++){
   const x=n%width+left,y=Math.floor(n/width)+top
   if(key==='vanguard'){
    pix[4*n+3]=Math.min(255,Math.max(0,Math.round((pix[4*n+3]-167)*3.9)))
    if(i===5&&x>695&&y>620||i===6&&x<715&&y<600)pix[4*n+3]=0
   }
   if(key==='host'&&(i===8&&x>321&&(y<876||y>922)||i===9&&(x<342&&y>=876&&y<=922||x>707&&y>900)||i===10&&(x>1045&&y<870||x<726&&y<900)||i===11&&x<1080&&y>=870))pix[4*n+3]=0
  }
  const input=await sharp(pix,{raw:{width,height,channels:4}}).trim({threshold:8}).resize(350,350,{fit:'contain',background:'#0000'}).png().toBuffer()
  return {input,left:i%4*360+5,top:Math.floor(i/4)*360+5}
 }))
 return sharp({create:{width:1440,height:1080,channels:4,background:'#0000'}}).composite(cells).webp({quality:93,alphaQuality:96}).toFile(out)
}
;(async()=>{for(const key of ['oath','hellespont','stone','relics','piers','gallery',...Object.keys(sheets)])await pack(key)})()
