'use strict'
// Tracks use distances in world units. Rendering, shooting, wall placement,
// gate impacts and the range preview read the same piecewise-linear paths.
const Terrains=(()=>{
 const gap=1.95,half=1.28
 function track(nodes,id){
  const segments=[]
  let length=0
  for(let i=1;i<nodes.length;i++){
   const [x,y,z=0]=nodes[i-1],[u,v,w=0]=nodes[i]
   const size=Math.hypot(u-x,v-y,w-z),a=(u-x)/size,b=(v-y)/size,c=(w-z)/size
   segments.push({x,y,z,a,b,c,heading:Math.atan2(-a,-b),size,start:length,end:length+size})
   length+=size
  }
  return {id,nodes,segments,length,high:nodes[0][2]>0}
 }
 function point(lane,run){
  const q=lane.segments.find(m=>m.end>=run)||lane.segments.at(-1)
  const d=clamp(run-q.start,0,q.size)
  return {x:q.x+d*q.a,y:q.y+d*q.b,z:q.z+d*q.c,heading:q.heading}
 }
 function nearest(lane,x,y){
  let best=Infinity,run=0
  for(const q of lane.segments){
   const d=clamp(((x-q.x)*q.a+(y-q.y)*q.b)/(q.a*q.a+q.b*q.b),0,q.size)
   const r=Math.hypot(q.x+d*q.a-x,q.y+d*q.b-y)
   if(r<best){best=r;run=d+q.start}
  }
  return run
 }
 function layout(spec){
  const lanes=spec.tracks.map(track)
  const gates=spec.links.map(([from,to,x,y],id)=>{
   const at=nearest(lanes[from],x,y),landing=nearest(lanes[to],x,y)
   return {id,from,to,at,landing,...point(lanes[from],at),floor:point(lanes[to],landing).z}
  })
  const slots=spec.plots.map(([id,x,y,z=0])=>({id,x,y,z,wall:false,face:z?'left':'front'}))
  for(const [id,lane,x,y] of spec.blocks){
   const run=nearest(lanes[lane],x,y),p=point(lanes[lane],run)
   const face=Math.abs(sin(p.heading))>.5?'left':'front'
   slots.push({...p,id,wall:true,face,lane,run})
  }
  // Each row groups the arrivals by entrance, in the same order as tracks.
  const waves=spec.arrivals.map(row=>row.flatMap((groups,i)=>groups.map(g=>[...g,i])).sort((a,b)=>a[0]-b[0]))
  const spans=lanes.flatMap(l=>l.segments.filter(q=>q.z||q.c).map(q=>({...q,lane:l.id})))
  return {...spec,lanes,gates,slots,waves,spans}
 }
 const delta=layout({
  name:'双闸峡',budget:15,cuts:1,theta:.24,
  note:'双矿 · 每波收 1 桥',
  income:'每矿 +2',tip:'矿站失守后，来敌会抄近路冲家。点编号预约一座桥。',
  tracks:[
   [[-22,15,3],[-3,15,3]],[[22,12,3],[3,12,3]],
   [[-9,29],[-9,6],[0,0]],[[9,26],[9,6],[0,0]],
   [[-4,15],[-4,6],[0,0]],[[4,12],[4,6],[0,0]]
  ],
  links:[[0,2,-9,15],[1,3,9,12]],
  plots:[
   ['nest',-2.85,1.2],['left',-5,6.2],['right',5,6.2],['foot',.15,3.9],
   ['lbank',-11.95,8.1],['rbank',11.95,6.1],['bendL',-5.9,10.6],['bendR',6.18,8.2],
   ['lhead',-12,23],['rhead',5.7,21.1],['passL',-5.8,24.3],['passR',13,21],
   ['west',-14.15,17.42,3],['west2',-6.38,17.42,3],['west3',-18.1,12.58,3],
   ['east',14.15,14.42,3],['east2',5.6,14.42,3],['east3',18.1,9.58,3],
   ['rearL',-15.6,5.75],['rearR',15.5,4.2]
  ],
  blocks:[['stopL',0,-12.55,15],['stopR',1,12.55,12],['gateL',0,-5.55,15],['gateR',1,5.55,12],
   ['blockL',2,-9,10.7],['blockR',3,9,8.65],['outerL',2,-9,23],['outerR',3,9,20]],
  titles:['两岸来兵','东矿告急','越岭浮翼','重锤西进','双冠夹击'],
  arrivals:[
   [[[1,'drum',1],[17,'drum',1]],[[9,'drum',1]],[[0,'bud',10],[16,'bud',9]],[[6,'bud',8],[20,'bud',9]]],
   [[[6,'drum',1],[18,'wing',2]],[[0,'drum',2],[13,'drum',2]],[[3,'bud',9],[15,'dart',6],[23,'ram',1]],[[0,'bud',12],[12,'bud',10],[21,'ram',1]]],
   [[[1,'wing',3],[13,'drum',2],[26,'wing',2]],[[3,'wing',2],[11,'drum',2],[22,'wing',3]],[[0,'ram',1],[2,'bud',13],[16,'dart',9]],[[4,'bud',12],[14,'ram',2],[24,'bud',12]]],
   [[[0,'crown',1],[9,'drum',3],[23,'wing',4]],[[3,'wing',2],[13,'drum',2]],[[0,'bud',14],[11,'ram',3],[22,'dart',10]],[[1,'ram',2],[9,'bud',14],[21,'ram',2],[23,'bud',12]]],
   [[[0,'crown',1],[9,'wing',4],[19,'drum',3]],[[1,'drum',2],[10,'wing',4],[20,'crown',1]],[[0,'ram',3],[4,'bud',15],[13,'dart',9],[22,'ram',3],[25,'bud',11]],[[0,'bud',14],[10,'ram',3],[14,'dart',9],[23,'bud',15],[26,'ram',2]]]
  ]
 })
 const coil=layout({
  name:'回环堰',budget:14,cuts:1,theta:.31,
  note:'折返长桥 · 井边回收',
  income:'井边回收',tip:'点编号预约。① 提前截断长路，② 把重甲送到井边，留桥则绕左坡。',
  tracks:[
   [[-21,20,3],[15,20,3],[15,9,3],[-15,9,3],[-15,0,0],[0,0]],
   [[-7,32],[-7,14],[0,14],[0,0]],[[22,15],[7,15],[7,4],[0,0]]
  ],
  links:[[0,1,-7,20],[0,2,7,9]],
  plots:[
   ['nest',-2.85,1.15],['well',10.25,6.6],['left',-6.7,3.25],['right',3.65,5.7],['foot',.1,3.1],
   ['inner',-3.05,6.25],['bank',2.2,17.3],['pass',-4.25,16.95],['turn',-12.5,16.2],
   ['north',-10,27.15],['east',18,12],['ridge',10.45,16.85],['end',-11.1,2.75],
   ['a1',-16.1,22.42,3],['a2',-10.6,22.42,3],['a3',-3.3,22.42,3],['a4',5,22.42,3],['a5',12,22.42,3],
   ['b1',17.42,16.5,3],['b2',11.5,11.42,3],['b3',2.9,11.42,3],['b4',-4.8,11.42,3],['b5',-11.5,11.42,3]
  ],
  blocks:[['bridgeA',0,-12,20],['bridgeB',0,1,20],['bridgeC',0,10.65,9],['bridgeD',0,-9,9],
   ['tail',0,-9.1,0],['blockL',1,-7,24.5],['blockR',2,7,5.8],['center',1,0,6.1],['outer',2,18.4,15]],
  titles:['环道试探','内圈快袭','长队过弯','双线抢渡','折返冲锋','铁冕绕城'],
  arrivals:[
   [[[0,'drum',2],[14,'drum',1]],[[0,'bud',10],[14,'bud',11]],[[4,'bud',9],[18,'bud',10]]],
   [[[0,'wing',3],[6,'drum',2],[15,'wing',3]],[[0,'ram',1],[3,'bud',11],[18,'dart',8]],[[0,'bud',12],[12,'ram',1],[16,'bud',12]]],
   [[[0,'drum',4],[10,'crown',1]],[[0,'bud',15],[15,'ram',2],[19,'dart',9]],[[3,'ram',2],[13,'bud',16],[24,'dart',8]]],
   [[[0,'crown',1],[6,'wing',4],[16,'drum',3]],[[0,'ram',3],[6,'bud',14],[20,'dart',9]],[[0,'dart',9],[11,'ram',3],[20,'bud',16]]],
   [[[0,'drum',3],[5,'wing',5],[13,'crown',2]],[[0,'bud',14],[10,'ram',3],[14,'dart',9],[25,'bud',16]],[[0,'ram',2],[4,'bud',15],[16,'ram',3],[21,'dart',10]]],
   [[[0,'king',1],[5,'drum',4],[10,'wing',6],[18,'crown',2]],[[0,'ram',3],[3,'bud',16],[16,'dart',12],[24,'ram',3],[33,'bud',15]],[[0,'bud',16],[9,'ram',4],[16,'dart',12],[22,'bud',15],[33,'ram',3]]]
  ]
 })
 const spire=layout({
  name:'天梯井',budget:18,cuts:2,theta:.18,heights:[24,12,0],
  note:'三重天梯 · 24 格落差',
  income:'坠落回收',tip:'① → ② 连坠，③ 直落 24 格。',
  tracks:[
   [[-22,19,24],[14,19,24],[14,9,12],[21,9,12],[21,0,0],[0,0]],
   [[-5,33,12],[-5,7,12],[-5,0,0],[0,0]],
   [[-22,11],[0,11],[0,0]],[[22,27],[6,27],[6,5],[0,0]]
  ],
  links:[[0,1,-5,19],[1,2,-5,11],[0,3,6,19]],
  plots:[
   ['nest',-2.85,1.15],['left',-9.25,3.85],['right',5.45,1.05],['foot',.25,3.5],
   ['mid',-2.45,6.8],['near',3.05,7.65],['bend',9.1,5.9],['end',14.2,2.85],
   ['lhead',-17,14.15],['ledge',-12.55,8],['rhead',9.4,29.4],['rbank',9,12.8],
   ['wellside',3.4,28.6],['pass',3,14.4],['turn',17.6,24.25],
   ['sky1',-17.5,21.42,24],['sky2',-9.2,21.42,24],['sky3',.6,21.42,24],['sky4',10.5,21.42,24],
   ['deck1',-7.42,29.3,12],['deck2',-7.42,25.5,12],['deck3',-7.42,14.8,12],
   ['deck4',17.45,11.42,12],['deck5',17.7,6.58,12]
  ],
  blocks:[['topA',0,-12.4,19],['topB',0,2.05,19],['topC',0,18.7,9],
   ['upper',1,-5,26.7],['lower',1,-5,14.75],['west',2,-13.7,11],['center',2,0,6.9],
   ['east',3,6,14.4],['edge',3,13.5,27],['tail',0,10.45,0]],
  titles:['自天而降','桥下伏兵','东线折翼','三层同袭','两次重坠','群冠争渡','铁冕降临'],
  arrivals:[
   [[[0,'drum',2],[15,'drum',1]],[[2,'drum',1],[16,'drum',1]],[[0,'bud',10],[15,'bud',11]],[[3,'bud',10],[14,'bud',9]]],
   [[[0,'wing',3],[7,'drum',3]],[[0,'drum',2],[12,'wing',3]],[[0,'ram',1],[3,'bud',12],[15,'dart',9]],[[0,'bud',12],[9,'ram',2],[18,'bud',10]]],
   [[[0,'drum',3],[12,'wing',4]],[[4,'wing',4],[13,'drum',2]],[[1,'bud',14],[10,'ram',2],[21,'dart',9]],[[0,'ram',2],[4,'bud',12],[18,'dart',12]]],
   [[[0,'crown',1],[7,'drum',3],[12,'wing',4]],[[0,'drum',2],[9,'wing',4],[19,'drum',2]],[[1,'ram',3],[8,'bud',13],[19,'dart',11]],[[0,'dart',11],[11,'ram',3],[17,'bud',15]]],
   [[[0,'crown',2],[8,'drum',4],[19,'wing',4]],[[2,'crown',1],[13,'drum',3]],[[0,'bud',13],[8,'ram',4],[18,'dart',11],[26,'bud',13]],[[0,'ram',3],[5,'bud',16],[18,'dart',11],[25,'ram',2]]],
   [[[0,'drum',3],[8,'crown',2],[13,'wing',5]],[[0,'wing',5],[6,'crown',1],[13,'drum',3]],[[0,'ram',3],[6,'bud',15],[15,'dart',12],[24,'ram',4]],[[0,'bud',15],[10,'ram',4],[16,'dart',12],[22,'bud',16]]],
   [[[0,'king',1],[4,'drum',4],[12,'wing',5],[19,'crown',2]],[[0,'crown',1],[7,'wing',6],[13,'crown',2],[21,'drum',2]],[[0,'ram',4],[3,'bud',16],[14,'dart',15],[23,'ram',4],[30,'bud',12]],[[0,'bud',16],[8,'ram',4],[16,'dart',14],[24,'ram',3],[29,'bud',16]]]
  ]
 })
 // The loop deliberately passes the north lock twice. Reversal mirrors the
 // distance inside the loop only. The inlet and home stretch remain one-way.
 const rim=[[0,12],[5,11],[9,8],[12,4],[12,-4],[9,-8],[5,-11],[0,-12],
  [-5,-11],[-9,-8],[-12,-4],[-12,4],[-9,8],[-5,11],[0,12]]
 const tide=layout({
  name:'倒潮钟',budget:14,cuts:1,theta:.22,
  note:'环形钟盘 · 每波倒潮 1 次',
  income:'每 3 敌折返 +1',tip:'地面绕钟盘一周再入心。等敌人绕过半圈，按 T 倒潮。',
  tracks:[
   [[-22,2,3],[18,2,3],[18,-9,0],[8,-9,0],[0,0]],
   [[0,21],...rim,[0,0]],[[0,21],...rim.slice().reverse(),[0,0]]
  ],
  links:[[0,1,-12,2],[0,1,12,2]],
  plots:[
   ['nest',-3.1,-1.7],['foot',2.8,-1],['near',-3.35,5.15],['east',7.2,-5.4],
   ['west',-7.7,-4.8],['north',3.2,8.1],['rimL',-9,6.6],['rimR',9.3,6.4],
   ['left',-15,4.65,3],['right',14.9,4.65,3],['mid',1,4.65,3],
   ['high',-6.6,4.65,3],['sky',7.6,4.65,3],['low',1,-8.85],
   ['foam',15,-3],['port',-14.95,-2.8],['horn',-3.3,15.5]
  ],
  blocks:[['center',1,0,5.9],['outer',1,0,16],['lock',0,-17.5,2],['cross',0,-4,2],
   ['back',0,9.7,-9],['top',0,8.9,2]],
  titles:['第一声钟','退潮线','浮翼追月','逆流重锤','午夜十二响'],
  arrivals:[
   [[[1,'drum',2],[12,'drum',2]],[[0,'bud',14],[9,'bud',12],[17,'dart',7]],[]],
   [[[0,'drum',2],[6,'wing',4],[16,'drum',3]],[],[[0,'ram',2],[3,'bud',15],[12,'dart',10],[16,'bud',12]]],
   [[[2,'wing',5],[11,'drum',3],[18,'wing',6]],[[0,'ram',2],[2,'bud',16],[8,'dart',12],[14,'ram',3],[18,'bud',18]],[]],
   [[[0,'crown',1],[5,'drum',4],[17,'wing',6],[22,'drum',3]],[],[[0,'bud',18],[5,'ram',4],[10,'dart',14],[15,'bud',18],[23,'ram',3]]],
   [[[0,'crown',2],[8,'drum',4],[12,'wing',8],[19,'crown',2],[26,'drum',2]],[[0,'ram',4],[4,'bud',12],[10,'dart',12],[15,'ram',5],[20,'bud',20],[24,'dart',16]],[]]
  ]
 })
 tide.loopStart=9;tide.loopEnd=tide.lanes[1].length-12
 tide.landings=[1,2].map(i=>tide.gates.map(g=>nearest(tide.lanes[i],g.x,g.y)))
 const rift=layout({
  name:'坠星渡',budget:16,cuts:1,theta:.28,
  note:'双星门 · 近路回收星屑',
  income:'近门重甲 +1',tip:'紫门接长桥，金门直落内圈。按 T 切换出口，冷却 4 秒。',
  tracks:[
   [[-22,24,6],[-4,24,6]],[[20,9,3],[-16,9,3],[-16,0,0],[0,0]],
   [[-12,32],[-12,15],[-6,15],[-6,6],[0,0]],[[11,30],[11,0],[0,0]],[[1,15],[1,5],[0,0]]
  ],
  links:[[0,2,-12,24],[1,3,11,9]],
  plots:[
   ['nest',-2.9,-1.94],['foot',.85,2.9],['near',-3.2,5.6],['right',4.85,2.7],
   ['bend',8.14,5.12],['left',-8.5,2.4],['inner',4.05,12.5],['coreward',-2.4,13.5],
   ['sky1',-18.5,26.55,6],['sky2',-8.15,26.55,6],['sky3',-15.3,21.35,6],
   ['a1',16,11.6,3],['a2',7.05,11.6,3],['a3',-4.75,11.6,3],['a4',-11.4,11.6,3],
   ['north',8,22],['west',-15.5,17.6],['east',14.4,17.4],['end',-12,3]
  ],
  blocks:[['front',0,-17,24],['lip',0,-8,24],['westWall',2,-12,19],['eastWall',3,11,17],
   ['back',3,7,0],['center',4,1,6.8],['deck',1,5,9],['tail',1,-7,0]],
  titles:['长夜来客','星屑过境','双翼蚀月','跃迁前夜','彗尾追击','铁冕凌空'],
  arrivals:[
   [[[0,'drum',2],[15,'drum',2]],[],[[1,'bud',12],[15,'bud',10]],[[4,'bud',11],[17,'bud',9]],[]],
   [[[0,'drum',2],[8,'wing',3],[15,'drum',2]],[],[[0,'ram',1],[5,'bud',12],[16,'dart',7]],[[1,'bud',12],[12,'ram',1],[18,'bud',9]],[]],
   [[[2,'wing',6],[9,'drum',3],[19,'wing',4]],[],[[0,'bud',15],[10,'ram',2],[17,'bud',11]],[[2,'ram',2],[7,'bud',12],[20,'dart',8]],[]],
   [[[0,'crown',1],[5,'drum',3],[12,'wing',4],[19,'drum',4]],[],[[1,'ram',3],[6,'bud',13],[18,'dart',10]],[[1,'bud',12],[10,'ram',3],[18,'bud',14]],[]],
   [[[0,'drum',4],[6,'crown',2],[14,'wing',8],[22,'crown',1]],[],[[0,'ram',3],[4,'bud',13],[15,'dart',12],[23,'bud',14]],[[0,'bud',15],[9,'ram',3],[18,'dart',8],[22,'ram',3]],[]],
   [[[0,'king',1],[5,'wing',6],[11,'drum',4],[18,'crown',2],[27,'wing',6]],[],[[0,'ram',3],[5,'bud',15],[16,'dart',14],[24,'ram',3],[28,'bud',15]],[[1,'bud',16],[8,'ram',4],[16,'dart',13],[21,'bud',15],[27,'ram',3]],[]]
  ]
 })
 // The two eclipsed skyways cross at different heights. Each opens onto
 // the opposite ground lane, making a cut a trade between the two fronts.
 const vault=layout({
  name:'日蚀回廊',budget:32,cuts:2,theta:.26,
  note:'铁冕的另一半。两条天桥交叉，向相反方向倾泻。',income:'碎冕回收',
  tip:'两座桥通往相反的内环。让重甲砸进敌群，每次坠落得 1 零件，最多 4 个。',
  tracks:[
   [[-19,21,6],[13,21,6],[13,4],[0,0]],
   [[0,31,3],[0,9,3],[-12,9,3],[-12,0],[0,0]],
   [[-8,30],[-8,15],[-14,15],[-14,5],[0,5],[0,0]],
   [[17,14],[-3,14],[-3,10],[6,10],[6,0],[0,0]]
  ],
  links:[[0,2,-8,21],[1,3,0,14]],
  plots:[
   ['nest',-2.8,1.25],['foot',.25,2.55],['right',3.35,2.45],['left',-6.85,2.51],['mid',-3.15,7.22],
   ['inner',8.85,2.45],['bend',8.8,8.55],['lower',3.35,7.25],['west',-11.35,11.73],
   ['arm',-4.85,17.75],['east',9.44,16.84],['far',-11.5,23.6],
   ['sky1',-15.55,23.4,6],['sky2',-4.36,23.4,6],['sky3',7.86,23.4,6],
   ['deck1',2.46,27.5,3],['deck2',2.46,17.1,3],['deck3',-5.22,11.45,3]
  ],
  blocks:[['top',0,5,21],['lock',1,0,25],['back',1,-5,0],['center',2,-4.25,5],['side',3,6,5.2],['edge',2,-8,18]],
  titles:['日轮缺口','影潮合围','双冕共生'],
  arrivals:[
   [[[0,'drum',4],[14,'wing',8]],[[4,'drum',3],[18,'crown',1]],[[1,'bud',16],[13,'dart',12]],[[3,'bud',14],[14,'ram',4]]],
   [[[0,'crown',2],[10,'wing',7],[23,'drum',4]],[[3,'drum',5],[18,'wing',7]],[[0,'dart',11],[14,'ram',5],[23,'bud',16]],[[2,'ram',4],[12,'bud',17],[26,'dart',10]]],
   [[[0,'crown',3],[12,'wing',8],[24,'king',1]],[[1,'wing',8],[13,'crown',2],[26,'king',1]],[[1,'ram',6],[12,'dart',18],[26,'bud',24]],[[0,'dart',18],[9,'ram',6],[24,'bud',22]]]
  ]
 })
 return {layout,maps:{delta,coil,spire,tide,rift,vault},gap,half,point,nearest}
})()
