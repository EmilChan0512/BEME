// These six illustrated miniatures only run when baking the atlas.
function reward(b,id){
 const rosy=0xf94e37, coral=0xff8423, aquaLight=0x93fff7, plum=0x7128ad
 function wing(x,y,z,d,c=cream){
   for(let i=0;i<4;i++)b.place(x+d*(.89-.138*i),y+.23-.31*i,z-.067*i,turn(0,-.06*d,d*(.96-.1*i)),()=>{
     b.blob(0,0,0,.827-.08*i,.197,.128,c)
     b.oval(-.046,-.1,.062,.618-.067*i,.09,.095,i===0?lemon:0x89ceeb)
   })
 }
 function gem(x,y,z,col){
   b.oval(x,y,z,.366,.366,.159,gold)
   b.ring(x,y,z+.048,.304,.042,rim,turn(HPI))
   b.jewel(x,y,z+.167,.227,.629,col)
   b.oval(x-.068,y+.119,z+.34,.039,.048,.021,white)
 }
 function flame(x,y,z,k){
   b.place(x,y,z,turn(0,-.22,-.098),()=>{
     b.layers(rosy,[[0,.371],[.238,.431],[.485,.306],[.924,.021]],11)
     b.layers(coral,[[.217,.298],[.56,.284],[.77,.146],[1.2,.026]],10)
     b.oval(0,.281,.287,.212,.366,.161,lemon,10,turn(0,0,.24))
     for(const d of sides)b.pole([d*.189,.334,0],[d*.524,.887,.084],.212,rosy,.024,6)
   },v(k,k,k))
 }
 if(id==='bolts'){
   for(const d of sides)b.place(.422*d,.11,.135*d,turn(-.16,.21,-d*.41),()=>{
     b.cyl(0,0,0,.104,2.163,oak)
     for(const c of sides){
       b.blob(c*.171,-.82,0,.131,.445,.092,rosy,turn(0,0,c*.486))
       b.blob(c*.141,-.621,0,.122,.315,.092,coral,turn(0,0,c*.673))
     }
     b.cyl(0,-.438,0,.145,.153,navy)
     b.band(0,-.365,0,.161,.061,lemon)
     b.cyl(0,.735,0,.186,.541,navy)
     b.band(0,.519,0,.209,.105,lemon)
     b.cyl(0,1.043,0,.43,.962,gold,.022,4)
     b.cyl(0,1.068,.111,.306,.733,melon,.011,4)
     b.star(0,.82,.369,.168,cream,4)
     b.band(0,.589,0,.276,.091,rosy)
   })
   gem(.01,-.387,.198,red)
 }else if(id==='core'){
   for(const d of sides)wing(.575*d,.286,-.367,d)
   b.band(0,-.925,0,.748,.228,navy)
   b.band(0,-.798,0,.782,.131,gold)
   b.cyl(0,-.638,0,.684,.24,sea,.54)
   b.ring(0,-.446,0,.512,.108,gold)
   b.blob(0,.291,0,.747,.769,.742,0x25e7f9)
   b.ring(0,.304,0,.952,.061,lemon,turn(.007,0,.318))
   b.ring(0,.283,0,.864,.076,gold,turn(HPI))
   b.star(0,.303,.743,.429,cream,4)
   b.star(0,1.231,0,.376,lemon)
   b.bead(-.352,.637,.537,.081,white)
   gem(0,-.653,.594,aquaLight)
 }else if(id==='tome'){
   const q=turn(-.273,-.162,-.331)
   b.place(0,.144,.013,q,()=>{
     b.box(0,0,0,1.827,2.365,.622,0x42226a,.133)
     b.box(.076,.012,0,1.731,2.237,.432,lemon,.04)
     b.box(.076,.012,0,1.75,2.208,.288,cream,.016)
     for(const d of sides){
       b.box(.039,0,d*.313,1.946,2.414,.164,plum,.064)
       for(const u of sides){
         b.box(.833*d,1.052*u,.403,.316,.316,.122,gold,.035)
         b.bead(.847*d,1.066*u,.469,.057,lemon)
       }
       b.box(.723*d,0,.393,.028,2.263,.032,lemon)
       b.box(0,.989*d,.393,1.787,.029,.043,rim)
     }
     b.cyl(-.875,0,0,.394,2.387,0x4b27a3)
     for(const y of [-1,-.673,.673,1])b.band(-.875,y,0,.409,.141,gold)
     b.ring(.054,0,.427,.555,.046,lemon,turn(HPI))
     b.star(.054,0,.435,.754,lemon,4)
     gem(.054,0,.523,aqua)
     b.box(.489,-1.24,0,.253,.603,.05,red,.02)
   })
   b.star(1.035,1.252,.429,.295,lemon,4)
   b.star(1.358,.912,.43,.176,cream,4)
 }else if(id==='shield'){
   for(const d of sides)wing(.52*d,.503,0,d)
   for(const [z,k,c] of [[0,1,gold],[.087,.875,lemon],[.19,.803,blue],[.244,.642,navy]]){
     b.place(0,0,z,zero,()=>{
       const p=[[0,1.1,0],[.985,.765,0],[.915,-.235,0],[.678,-.624,0],[0,-1.237,0],[-.678,-.624,0],[-.915,-.235,0],[-.985,.765,0]]
       for(let i=0;i<8;i++){
        b.face(c,[0,0,.392],p[(i+1)%8],p[i])
        b.pole(p[i],p[(i+1)%8],.084,c)
        b.bead(...p[i],.085,c)
       }
     },v(k,k,k))
   }
   b.crest(0,0,.63,.703,cream)
   b.star(0,.937,.371,.248,lemon)
   for(const d of sides)b.bead(.755*d,.543,.297,.075,white)
 }else if(id==='shell'){
   b.blob(0,-.304,0,.954,.962,.957,ironDark)
   b.ring(0,-.329,0,.943,.12,gold,turn(.013,.076,.345))
   b.oval(0,-.326,.87,.64,.638,.143,rose)
   b.ring(0,-.326,.95,.623,.074,lemon,turn(HPI))
   b.star(0,-.326,1.072,.495,coral,5)
   b.star(0,-.326,1.164,.296,lemon,5)
   b.place(.294,.51,0,turn(0,0,-.418),()=>{
     b.cyl(0,0,0,.332,.395,oak)
     b.band(0,.164,0,.391,.19,gold)
     flame(0,.261,0,.865)
   })
   flame(-.81,-.487,-.089,1.279)
   flame(.769,-.689,-.127,.983)
 }else if(id==='sand'){
   b.place(0,.031,0,turn(0,.235,-.329),()=>{
     for(const d of sides){
       b.place(0,0,0,turn(0,0,d===1?0:PI),()=>{
         b.layers(0x76ebe2,[[0,.157],[.321,.562],[.623,.742],[.93,.739]],16)
         b.layers(0x008d97,[[.643,.748],[.937,.751]],16)
         b.cyl(0,.969,0,.921,.155,navy)
         b.band(0,1.125,0,.976,.194,gold)
         b.band(0,1.242,0,.747,.076,lemon)
         b.star(.211,.656,.712,.162,white,4)
         for(const i of sides)b.bead(.883*i,1.004,0,.153,lemon)
       })
       b.cyl(.848*d,0,0,.083,2.102,gold)
       b.cyl(.848*d,0,0,.111,.682,sea)
       b.bead(.848*d,0,0,.136,lemon)
     }
     gem(0,0,.24,0x2adf94)
     b.star(1.173,.519,0,.254,lemon,4)
     b.star(-1.155,-.533,0,.201,cream,4)
   })
 }
}
