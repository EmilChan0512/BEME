// These two unlocked portraits live only in the old voyage archive.
function archivist(kind){
 const bell=kind==='bell'
 const u=bell?[0x169799,0x423957,0xeb5554,0xd25c2c,0xffbc8a,0xffdf78]:
  [0x2155b5,0x1e2b58,0x91e3f6,0xffde8f,0xffbb89,0x3cb6ee]
 const [coat,dark,scarf,hair,skin,spark]=u
 const base=matrix(0,0,0,bell?.14:-.14,-.046,bell?-.049:.036)
 const head=child(base,0,1.479,.062,bell?-.144:.16,-.072,bell?.097:-.089)
 part(kind+'/archivist',base,b=>{
  heroBody(b,kind,u)
  b.layers(cream,[[.137,.435,.356],[.317,.411,.317],[.592,.321,.289]])
  b.ring(0,.163,0,.412,.044,gold)
  b.oval(0,.153,-.066,.429,.086,.384,coat)
  for(const d of sides){
   b.oval(d*.35,.652,.113,.174,.29,.169,cream,12,turn(-.37,.06,d*.23))
   b.band(.371*d,.518,.215,.162,.102,gold)
   b.oval(.356*d,.429,.247,.132,.153,.134,skin)
   for(let i=0;i<5;i++){
    const x=d*(.595-.032*i),y=1.114-.158*i
    const q=turn(-.26,.086*d,-d*(.52+i*.185))
    b.oval(x,y,-.275,.163,.562-.058*i,.147,i%2?0xcfeaf8:cream,14,q)
    b.oval(x,y,-.164,.059,.438-.043*i,.064,i%2?white:lemon,12,q)
   }
  }
  b.oval(0,.814,.288,.218,.146,.085,gold)
  b.star(0,.817,.409,.145,scarf,4)
 })
 function crown(b){
  b.ring(0,.727,0,.443,.052,gold,turn(.193,.2,.085),25)
  b.ring(0,.734,0,.367,.018,lemon,turn(.193,.2,.085),25)
  b.star(0,.685,.434,.119,lemon,4)
  b.oval(0,.225,-.076,.621,.381,.53,hair,12)
  b.band(0,.245,-.011,.583,.095,gold,20)
  b.crest(0,.27,.576,.174,lemon)
  b.bead(0,.267,.602,.047,spark)
  for(const d of sides){
   if(bell){
    for(let j=0;j<5;j++){
     const x=d*(.519+.077*sin(j*1.01)+.054*(j%2))
     b.blob(x,-.048-j*.129,.055+j*.057,.142-.008*j,.139,.146,j%2?hair:0xe87c3e)
    }
    b.band(d*.519,-.604,.325,.125,.109,scarf)
    b.pole([d*.523,-.803,.344],[d*.519,-.627,.324],.157,gold,.069,12)
    b.band(d*.523,-.808,.345,.161,.071,lemon)
    b.bead(d*.523,-.863,.345,.061,dark)
   }else{
    b.blob(.472*d,-.33,-.142,.17,.565,.168,hair,turn(-.19,0,.076*d))
    for(let j=0;j<2;j++){
     const q=turn(-.23,0,-d*(.56+.49*j))
     b.oval(d*(.505+.104*j),.432-.176*j,.044,.128,.373,.096,j?cream:0x1772cf,12,q)
     b.oval(d*(.505+.104*j),.432-.176*j,.121,.021,.337,.033,gold,10,q)
    }
    b.bead(.523*d,.164,.213,.135,gold)
    b.star(.524*d,.174,.354,.114,aqua,4)
   }
  }
 }
 part(kind+'/portrait',head,b=>{
  heroHead(b,kind,u,crown)
  for(const d of sides){
   b.oval(d*.18,-.042,.528,.06,.096,.038,ink,12,turn(0,.31*d))
   b.oval(d*.18-.014,-.012,.566,.021,.024,.008,white)
  }
 },jelly)
}
