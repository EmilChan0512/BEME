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
  note:'两条高架各通一座矿站。每波只能收一座桥。',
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
  note:'长桥折返。选落点，让重甲在井边集结。',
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
  name:'天梯井',budget:18,cuts:2,theta:.34,
  note:'三层交叉，每波选两座桥。重甲能连续坠落两次。',
  income:'坠落回收',tip:'点 ① 和 ② 预约两次连坠，或选 ③ 从顶层直落地面。',
  tracks:[
   [[-22,19,6],[14,19,6],[14,9,3],[21,9,3],[21,0,0],[0,0]],
   [[-5,33,3],[-5,7,3],[-5,0,0],[0,0]],
   [[-22,11],[0,11],[0,0]],[[22,27],[6,27],[6,5],[0,0]]
  ],
  links:[[0,1,-5,19],[1,2,-5,11],[0,3,6,19]],
  plots:[
   ['nest',-2.85,1.15],['left',-9.25,3.85],['right',5.45,1.05],['foot',.25,3.5],
   ['mid',-2.45,6.8],['near',3.05,7.65],['bend',9.1,5.9],['end',14.2,2.85],
   ['lhead',-17,14.15],['ledge',-12.55,8],['rhead',9.4,29.4],['rbank',9,12.8],
   ['wellside',3.4,28.6],['pass',3,14.4],['turn',17.6,24.25],
   ['sky1',-17.5,21.42,6],['sky2',-9.2,21.42,6],['sky3',.6,21.42,6],['sky4',10.5,21.42,6],
   ['deck1',-7.42,29.3,3],['deck2',-7.42,25.5,3],['deck3',-7.42,14.8,3],
   ['deck4',17.45,11.42,3],['deck5',17.7,6.58,3]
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
 return {maps:{delta,coil,spire},gap,half,point,nearest}
})()
