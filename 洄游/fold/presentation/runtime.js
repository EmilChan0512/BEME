// The adapter owns all calls into the running game. A replacement view
// receives copied drawing data and can opt into the stock overlays.
function install(skin){
 const {createScene,mount,...ui}=skin
 mount?.()
 if(!createScene)return ui
 return {...ui,attach(canvas){
  const renderer=createScene(canvas)
  if(!renderer){
   document.documentElement.dataset.renderer='fallback'
   return null
  }
  if(!renderer.context||typeof renderer.frame!=='function')throw Error('Invalid scene renderer')
  document.documentElement.dataset.renderer='custom'
  const {context,scale,camera,idleMs,effects,nova}=renderer
  return {
   context,scale,camera,idleMs,effects,nova,
   home:renderer.home&&(time=>renderer.home(immutable({time,view:viewport(),realm:Realms.id()}))),
   hand(){
    const tip=renderer.hand?.()
    return tip?screenPt(tip):null
   },
   pad(p,hot){
    if(!renderer.pad)return false
    const style=renderer.pad(immutable(slot(p)),!!hot)
    if(!style)return false
    if(style.radius)ellipse2d(screenPt(p,style.z||0),S*style.radius,S*C*style.radius,style.stroke,style.fill,style.width)
    return true
   },
   frame(s,time,opt,glass){
    const frame=captureFrame(s,time,opt,glass)
    renderer.frame(frame)
    if(frame.close)return true
    if(s.pile&&renderer.floor!==false){
     ctx.save()
     ctx.setTransform(D*S*A,D*S*C*B,D*S*B,-D*S*C*A,D*cx,D*cy)
     ctx.globalAlpha=renderer.floorAlpha??1
     BranchArt.floor(s,ctx)
     MagicArt.floor(s,ctx)
     if(s.hero.role)HeroArt.floor(s,ctx)
     ctx.restore()
    }
    return false
   }
  }
 }}
}
