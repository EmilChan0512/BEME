// Follow the actual lane edges. Each flagstone follows the slope under it.
function buildPaths(s){
  const b=new Model(),rand=scatter(534),pads=[],lamps=[],footprints=[]
  const paving=[0xe7bf86,0xeec993,0xefca91,0xeac389,0xf1cb94,0xf0c78c]
  const rock=0xb9a183,limestone=0xe9d7ac,granite=0x908777
  function plinth(x,y,z,side=0,high=.23){
    b.at(x,y,z,PI/4,()=>{
      const height=z+.343
      b.cyl(0,(high-height)*.5,0,.291,height+high,granite,.23,6)
      b.band(0,high-.134,0,.249,.136,limestone,6)
      b.band(0,high-.022,0,.26,.107,side===1?blue:side===2?red:rock,6)
      b.band(0,high+.063,0,.249,.063,lemon,6)
      if(z>1.4){
        b.band(0,-.521,0,.34,.234,limestone,6)
        b.band(0,-z+.134,0,.371,.372,limestone,6)
        if(z>5)for(let i=4;i<z;i+=4)b.band(0,-i,0,.318,.17,limestone,6)
      }
    })
  }
  function rostrum(x,y,z,k=1,mount=true){
    b.at(x,y,z,PI/8,()=>{
      b.cyl(0,-.221,0,1.198,.317,granite,1.271,8)
      b.band(0,-.145,0,1.27,.139,0xac9676,8)
      b.band(0,-.037,0,1.241,.166,limestone,8)
      b.cyl(0,.043,0,1.096,.053,0xffefc9,1.095,8)
      b.cyl(0,.074,0,.999,.017,mount?0x518584:0xc6863b,.998,8)
      b.cyl(0,.088,0,.915,.014,mount?0x8cc4ad:0xf0c064,.91,8)
      b.ring(0,.111,0,.764,.024,cream,zero,16)
      for(let j=0;j<8;j++){
        const a=j*PI/4
        b.bolt(1.134*cos(a),.037,1.134*sin(a),.068,0xd89942)
      }
      if(mount)for(const angle of [0,HPI])b.box(0,.109,0,.653,.036,.151,cream,.017,turn(0,angle+.3927))
      if(z>0){
        b.cyl(0,-z*.5-.189,0,.492,z+.154,rock,.543,8)
        b.band(0,-.343,0,.966,.247,limestone,8)
        b.band(0,-z+.032,0,.934,.312,granite,8)
      }
    },k)
    if(mount)pads.push({x,y,z})
  }
  function span(a,b0,c,d,height=0,endHeight=height,rail=true,salt=0){
    const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
    const mid=lerp(a,b0,.5),far=lerp(c,d,.5)
    const len=Math.hypot(mid[0]-far[0],mid[1]-far[1],height-endHeight)
    if(len<.05)return
    const point=(u,f,h=0)=>{
      const [x,y]=lerp(lerp(a,c,u),lerp(b0,d,u),f)
      return [x,h+mix(height,endHeight,u),-y]
    }
    const slab=(u,w,left,right,h,depth,col)=>{
      let base=[point(u,left,h),point(w,left,h),point(w,right,h),point(u,right,h)]
      const [p,q,r]=base
      if((q[0]-p[0])*(r[2]-p[2])-(q[2]-p[2])*(r[0]-p[0])<0)base=base.reverse()
      b.loft(col,[base.map(([x,y,z])=>[x,y-depth,z,.67]),base])
    }
    footprints.push([a,b0,c,d])
    slab(0,1,0,1,-.037,.342,rock)
    const count=Math.max(1,Math.round(len/1.13))
    const width=Math.hypot(a[0]-b0[0],a[1]-b0[1])
    const cols=Math.max(2,Math.round(width/1.42))
    const trim=Math.min(.102,.222/width)
    for(let j=0;j<count;j++){
      const u=(j+.006)/count,w=(j+.994)/count
      let start=trim
      const splits=cols+j%2
      for(let i=0;i<splits;i++){
        const end=i===splits-1?1-trim:trim+(1-trim*2)*(i+1-j%2*.5+rand()*.18-.09)/cols
        const h=.003+salt+(rand()-.53)*.009
        slab(u,w,start+.001,end-.001,h,.093,paving[Math.floor(rand()*paving.length)])
        if(rand()<.58){
          const [x,y,z]=point(u+(w-u)*rand(),mix(start,end,.13+.736*rand()),h+.004)
          b.cyl(x,y,z,.047+rand()*.031,.006,rand()>.42?0xe3b981:0xfad8ad,.047,6)
        }
        start=end
      }
      for(const f of [0,1-trim]){
        slab((j+.02)/count,(j+.98)/count,f+.002,f+trim-.002,.064+salt,.211,j%3?limestone:0xe0c99b)
        slab((j+.034)/count,(j+.966)/count,f+.006,f+trim-.006,.076+salt,.016,j%3?0xf1dcb2:limestone)
      }
    }
    if(rail&&Math.max(height,endHeight)>1.35){
      const n=Math.max(1,Math.ceil(len/(s.map==='spire'?10.2:6.41)))
      for(const f of [0,1])for(let i=0;i<=n;i++){
        const [x,h,z]=point(i/n,f)
        if(h>.3&&(s.map!=='spire'||f===0))plinth(x,-z,h,0,.183)
      }
    }
  }
  function connect(x,y,z,u,w,h,half=1.3,rail=true,salt=0){
    const len=Math.hypot(u-x,w-y)||1,n=(w-y)*half/len,m=(x-u)*half/len
    span([x+n,y+m],[x-n,y-m],[u+n,w+m],[u-n,w-m],z,h,rail,salt)
  }
  function socket(p){
    rostrum(p.x,p.y,p.z||0)

  }
  function dial(x,y,z,r){
    b.at(x,y,z,.11,()=>{
      b.cyl(0,.029,0,1,.031,0xb38d66,1,32)
      b.cyl(0,.038,0,.949,.027,cream,.939,32)
      b.cyl(0,.048,0,.868,.028,0x78a898,.868,32)
      b.star(0,.073,0,.76,0xffeda4,4,turn(-HPI),.26)
      b.bolt(0,.202,0,.139,lemon)
      for(let i=0;i<16;i++)b.bolt(.816*cos(i*PI/8),.064,.816*sin(i*PI/8),.033,cream)
    },r)
  }
  if(s.pile){
    const f=s.field,lo=f.lanes[0].nodes[0][0]-.43,hi=f.lanes[0].nodes[1][0]+.773
    span([lo,5+f.half],[lo,5-f.half],[hi,5+f.half],[hi,5-f.half],0,0,false)
    if(f.sections)for(let i=1;i<f.sections.length;i++){
      const [a,c]=f.sections[i-1],[z,d]=f.sections[i]
      span(a,c,z,d,0,0,true,.012)
    }
    for(const p of s.sites||f.pads)socket(p)
    for(const [x,y,r] of f.dials||[])dial(x,y,0,r*.731)
    for(const [x,y,z] of f.lamps||[[lo,5+f.half,1.16],[lo,5-f.half,.78],[hi,5+f.half,1.31],[hi,5-f.half,.71]]){
      lamps.push({x,y,z})
      plinth(x,y,0,x<0?2:1,.41)
      b.cyl(x,z/2,-y,.115,z,granite,.093)
      b.band(x,.584,-y,.162,.177,limestone)
      b.band(x,z,-y,.211,.111,gold)
    }
  }else if(s.field){
    const f=s.field
    const tracks=s.map==='tide'?f.lanes.slice(0,2):f.lanes
    for(const l of tracks){
      for(const [a,c] of l.spans)connect(a.x,a.y,a.z,c.x,c.y,c.z,1.276,true,l.id*.008)
      for(const [x,y,z=0] of l.nodes.slice(1,-1)){
        b.cyl(x,z-.087,-y,1.526,.273,rock,1.52,10)
        b.cyl(x,z+.06,-y,1.251,.054,limestone,1.25,10)
        if(s.map!=='tide'||Math.abs(x)>11.81)dial(x,y,z+.075,.61)
      }
    }
    for(const slot of s.slots)if(!slot.wall)socket(slot)
    if(s.map==='tide')for(let i=0;i<12;i++){
      const a=TAU*i/12
      const x=sin(a)*9.77,y=cos(a)*9.77
      b.at(x,y,-.116,a,()=>{
        b.box(0,0,0,.21,.273,i%3?.86:1.32,gold,.047)
        b.box(0,.137,0,.089,.047,.52,cream)
      })
    }
  }else{
    const {gap:g,y,z:h}=s.road,ex=s.map==='mine'?10.63:10.22
    connect(-12.4,y,h,-g,y,h)
    connect(g,y,h,ex,y,h)
    connect(0,19.57,0,0,-.61,0,1.632)
    if(s.map==='valley'){
      connect(8.9,9,3,8.9,2.85,0)
      connect(8.9,2.85,0,0,2.85,0)
    }
    for(const p of s.slots)if(!p.wall)socket(p)
  }
  if(!s.lab)rostrum(0,0,.072,1.18,false)
  return {mesh:b.bake(),lamps,pads,footprints}
}
function lockGate(p,gap,age,open,see){
  const t=clamp(age/.4)
  for(const d of sides){
    const hinge=child(p,0,-.08,d*gap,0,-d*t*1.455,0,v(1,1,gap))
    const ghost=!open&&see
    part('lock'+d+(ghost?'Glass':''),hinge,b=>{
      b.box(0,0,-d*.485,2.611,.182,.97,navy,.022)
      for(let i=-2;i<=2;i++)b.box(.515*i,.09,-d*.485,.489,.074,.963,i%2?honey:plank,.016)
      b.box(0,.116,-d*.893,2.613,.075,.121,gold,.013)
    },ghost?glassTile:clay)
    for(const x of sides)part('hinge',child(hinge,1.321*x,.039,0,0,0,0,v(1,1,1/gap)),b=>{
      b.pole([-.151,0,0],[.151,0,0],.247,navy,.247,12)
      b.pole([-.169,0,0],[.169,0,0],.176,gold,.176,12)
    })
  }
}
function fixtures(s,time,layout){
  for(const p of layout.lamps){
    part('lamp'+(p.x<0),atUnit(p,0,0,0,.046*sin(time*2+p.x)),b=>{
      b.jewel(0,.264,0,.218,.584,p.x<0?melon:aqua)
      b.band(0,.083,0,.222,.122,cove,8)
      b.bead(0,.601,0,.047,lemon)
    },jelly)
  }
  if(!s.field)lockGate(place(0,s.road.y,s.road.z,HPI),s.road.gap,s.bridgeAge,s.open,s.glass)
  else for(const g of s.gates)lockGate(atUnit(g,0,-g.heading),s.road.gateGap,g.age,g.open,g.glass)
  function mine(p,hp){
    part('mining',atUnit(p),b=>{
      b.band(0,.192,0,1.102,.33,wood)
      b.band(0,.394,0,.966,.238,navy)
      for(let i=0;i<6;i++)b.at(.896*sin(i*PI/3),.896*cos(i*PI/3),.42,0,()=>b.band(0,.137,0,.192,.391,gold))
    })
    if(hp)part('ore',atUnit(p,1.045+.079*sin(2*time),time*.352),b=>{
      for(let i=-1;i<=1;i++)b.jewel(i*.371,0,0,.298,i?1.41:2.19,i?aqua:0x48e596,turn(0,0,-.39*i))
    })
  }
  for(const p of s.deposits)mine(p,p.hp)
  if(s.map==='cargo'&&!s.scrapped){
    const from=s.cable[0],to=s.cable.at(-1)
    part('gantry',matrix(),b=>{
      for(const q of [from,to]){
        const h=q===from?2.324:1.57
        for(const d of sides)b.cyl(q.x+d*1.221,q.z+h*.5,-q.y,.117,h,wood)
        b.box(q.x,q.z+h,-q.y,2.76,.227,.264,navy,.038)
      }
      b.pole([from.x,from.z+2.324,-from.y],[from.x,from.z+1.57,-from.y],.07,iron)
      for(let i=0;i<s.cable.length-1;i++){
        const a=s.cable[i],c=s.cable[i+1]
        b.pole([a.x,a.z+1.57,-a.y],[c.x,c.z+1.57,-c.y],.039,ironDark)
      }
    })
    if(s.crate){
      const q=s.crate
      part('supply',atUnit(q,0,0,0,.041*sin(time*3)),b=>{
        crate(b,0,.102,0,1.226,0)
        b.cyl(0,1.471,0,.077,.331,iron)
        b.box(0,.716,.673,.651,.185,.035,cream)
        b.box(0,.716,.674,.185,.651,.035,cream)
      })
    }
  }
  if(s.map==='rift'){
    for(const [i,q] of s.portals.entries()){
      const lit=!i||i===(s.shifted?2:1)
      const c=!lit?iron:i===2||!i&&s.shifted?lemon:0xaf63ff
      part('gate'+c,atUnit(q,1.386,0,0,0),b=>{
        b.ring(0,0,0,1.374,.168,navy,turn(0,0,HPI))
        b.ring(0,0,0,1.294,.131,c,turn(0,0,HPI))
        for(let j=0;j<8;j++)b.jewel(0,1.339*sin(j*PI/4),1.339*cos(j*PI/4),.149,.413,gold)
      })
    }
  }
}
