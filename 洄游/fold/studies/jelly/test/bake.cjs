'use strict'
// Bake transparent portrait tiles from the live meshes. This only requires
// Playwright when a sculpt changes. Ordinary HTML builds read the atlas.
const path=require('node:path'),fs=require('node:fs')
const {launch}=require('../../../test/browser.cjs')
const atlas=require('../atlas.cjs')
const src=name=>fs.readFileSync(path.join(__dirname,'../'+name+'.js'),'utf8')
async function bake(){
 await launch(async({p})=>{
  await p.addScriptTag({content:src('vendor/three.min')})
  const prelude='const book='+JSON.stringify(atlas)
  for(const archive of process.argv.includes('--archive')?[true]:[false,true]){
   const data=await p.evaluate([prelude,...['clay','kit','heroes','enemies','fort','lighting','test/relics','test/archive'].map(src),
     '('+render.toString()+')('+archive+')'].join('\n;\n'))
   const tile=Buffer.from(data.split(',')[1],'base64')
   if(tile.length<8000||tile.toString('ascii',8,12)!=='WEBP')throw Error('Portrait atlas did not render')
   const name=archive?'archive':'models'
   fs.writeFileSync(path.join(__dirname,'../'+name+'.webp'),tile)
   console.log(name,archive?2:atlas.keys.length,'portraits, '+tile.length+' bytes')
  }
 })
}
function render(archive){
 const side=archive?384:256,zoom=2,h=archive?512:side
 const stage=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 stage.setSize(side*zoom,h*zoom)
 stage.shadowMap.enabled=true
 stage.shadowMap.type=T.PCFSoftShadowMap
 lighting(world3)
 world3.add(actors)
 const light=sunlamp
 light.position.set(-6,10,6)
 Object.assign(light.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:1,far:30})
 light.shadow.camera.updateProjectionMatrix()
 const result=document.createElement('canvas')
 result.width=side*(archive?2:8);result.height=h*(archive?1:5)
 const canvas=result.getContext('2d')
 canvas.imageSmoothingQuality='high'
 const keys=archive?['rail','bell']:book.keys
 keys.forEach((key,index)=>{
   const face=book.heroes.includes(key),t=1.67
   const rewardId=key.startsWith('gift-')?key.slice(5):''
   if(archive)archivist(key)
   else if(face)champion(key,matrix(),t,{lift:.57,look:-.084})
   else if(rewardId)part(key,matrix(),b=>reward(b,rewardId),jelly)
   else if(key==='core')beacon(matrix(),1.797,false)
   else if(book.defenses.includes(key))tower({k:key,x:0,y:0,z:0,hp:1,max:1,l:1},{t:0},t,true)
   else visitor({k:key,id:2,air:false,r:1,roll:.19},1.641,null,matrix())
   commitParts()
   const yaw=archive?(key==='bell'?-.215:.219):face?.209:rewardId?.208:book.enemies.includes(key)?.367:-.394
   const slope=archive?.183:face?.374:rewardId?.212:book.enemies.includes(key)?.286:.488
   const look=v(sin(yaw),slope,cos(yaw)).normalize()
   camera3.position.copy(look).multiplyScalar(20)
   camera3.lookAt(0,0,0);camera3.updateMatrixWorld()
   const box=new T.Box3(),pt=v(),pose=new T.Matrix4()
   for(const mesh of actors.children){
     if(!mesh.visible)continue
     const data=mesh.geometry.attributes.position
     for(let i=0;i<mesh.count;i++){
       mesh.getMatrixAt(i,pose)
       pose.premultiply(camera3.matrixWorldInverse)
       for(let j=0;j<data.count;j++)box.expandByPoint(pt.fromBufferAttribute(data,j).applyMatrix4(pose))
     }
   }
   const extent=box.getSize(v()),center=box.getCenter(v())
   const r=archive?Math.max(extent.x,extent.y*side/h)*.554:face?1.081:Math.max(extent.x,extent.y)*.535
   const x=face?-.026:center.x
   const y=face?box.max.y-r+.088:center.y
   Object.assign(camera3,{top:y+r*h/side,bottom:y-r*h/side,left:x-r,right:x+r})
   camera3.updateProjectionMatrix()
   stage.render(world3,camera3)
   canvas.drawImage(stage.domElement,index%8*side,Math.floor(index/8)*h,side,h)
 })
 return result.toDataURL('image/webp',.965)
}
bake().catch(e=>{console.error(e);process.exitCode=1})
