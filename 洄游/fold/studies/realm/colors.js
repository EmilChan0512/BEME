'use strict'
// A dark value of the main hue anchors the scene. The remaining two hues have
// different gameplay roles. Equal lighting and material ramps bind the pieces.
const realms=[
 {title:'遗骨礼拜堂',kind:'末世圣像',place:'无声祭坛',feel:'钟楼早已倒塌。每座塔顶的小钟，仍在同一刻响起。',
  names:['烟墨','烛金','灰翡','胭脂红'],inks:['1A1716','FFD18B','83CEB8','F94350'],
  structure:'骨瓷、旧金包边。尖拱与细冠重复出现在祭坛、塔顶和门柱上。',
  land:'失去几块拼片的玫瑰窗，内圈用金线勾出花瓣。',
  motion:'光从缝隙透出。弩矢像细金线，命中时散成短促的十字光。',
  sigil:'M16 1 22 9 30 16 22 23 16 31 10 23 2 16 10 9Z M16 6v20M9 14h14 M16 8a8 8 0 1 0 .1 0'},
 {title:'饥瞳孵场',kind:'生体恐怖',place:'母巢内壁',feel:'地面和塔身一起呼吸。每一枚飞锯，都是刚从巢里脱落的牙。',
  names:['瘀黑','血绯','冷紫','毒黄'],inks:['190E16','FE6570','B59AFF','D6F849'],
  structure:'暗红肌腱、骨刺与半透明眼膜。每座塔的开口都有一圈齿。',
  land:'巢壁向浮核收拢，细血管沿裂口分叉，中央留出干净的作战面。',
  motion:'光脉向心跳动。攻击像收紧的筋，敌人留下荧黄飞沫。',
  sigil:'M1 16Q16-2 31 16Q16 34 1 16Z M16 8Q25 16 16 24Q7 16 16 8Z M16 12v8M7 11 4 6M25 11 28 6M16 7V2M16 26v4'},
 {title:'灰炉要塞',kind:'衰败工业',place:'第七铸井',feel:'城里的最后一炉火，铸出来的是锯片。熄火之前，没人能离开。',
  names:['煤黑','炉橙','氧化青','电紫'],inks:['171819','FF9B38','56CAB9','E879FF'],
  structure:'烧黑的厚铁板、铆钉和防护栅。辅助塔用铜绿釉面，塔脚沿用黑铁。',
  land:'拼接钢板下露出熔沟。磨损刻度与齿槽围住中央转盘。',
  motion:'炉火从下往上照。弹道短而亮，击中后喷出一束有重量的火星。',
  sigil:'M10 3h12v4l5 3 3-1v13l-4-1-4 3v5H10v-5l-4-3-4 1V9l4 1 4-3Z M16 9a7 7 0 1 0 .1 0M14 13v6M18 13v6'},
 {title:'溺月圣所',kind:'冷色神秘主义',place:'沉月浅滩',feel:'月亮沉在水底。守军把碎月装进塔里，靠它辨认彼此。',
  names:['渊黑','幽蓝','月紫','珊瑚朱'],inks:['08151E','57DEFA','B79AFF','FF694E'],
  structure:'湿黑岩、磨砂晶体与悬浮碎片。不同颜色的光芯，共用一圈残月。',
  land:'浅水漫过祭台，边缘只留下断石、倒影和几道同心涟漪。',
  motion:'月光从左上方掠过。锯片拖出细蓝弧，命中时碎光向上漂。',
  sigil:'M25 6A13 13 0 1 0 28 22A12 12 0 0 1 25 6Z M20 3l2 7 6 2-6 2-2 7-2-7-6-2 6-2Z'}
]
// The original night sky is the reference for a fifth, gentle treatment.
studies.push({...studies[3],name:'绒梦',tones:{...studies[3].tones,bone:skins.violet.tones.white,edge:skins.violet.tones.metal,pitch:skins.violet.tones.dark}})
realms.push({title:'毛茸茸的梦',kind:'紫夜 · 雨季',place:'初雨巢',
  feel:'雨一落下，它就在身边多撑出半把伞。好多代以前，那里曾经住着另一种生物。',
  names:['夜紫','绒紫','雨青','莓红'],inks:['150E2F','BB99FF','69F2FF','FF579D'],
  structure:'短绒、半透明泡膜与圆润的芽。花舱像一把向外多伸了一截的小伞。',
  land:'浅滩映着紫色的云。雨落在泡膜上，水珠沿边缘滑下。',
  motion:'柔光勾勒短绒。防线内的泡泡缓慢上浮，来敌保留尖角与莓红色。',
  sigil:'M2 20a14 14 0 0 1 28 0Q23 16 16 20Q9 16 2 20ZM16 20v6a3 3 0 0 1-6 0M16 3v3M8 19Q8 9 16 6Q24 9 24 19'})
const roles=['地面与暗部','浮核、飞锯与双弩','花舱、援兵与弥','来敌与预警']
const blend=(x,y,t)=>x.match(/../g).map((a,i)=>Math.round(mix(parseInt(a,16),parseInt(y.slice(i*2,i*2+2),16),t)).toString(16).padStart(2,'0')).join('')
const ramp=(base,range)=>range.map(v=>blend(base,v>0?'FFF9F3':'020306',Math.abs(v)))
function swatchFor(index,family){
  const s=studies[index],tones={...s.tones}
  const [floor,main,aux,enemy]=realms[index].inks
  const foeSide=family==='enemy',second=family==='ally'||family==='hero'
  const c=foeSide?enemy:second&&!mono?aux:main
  const bright=ramp(c,[.78,.34,.02,-.15,-.38])
  const armor=blend(floor,c,foeSide?.34:second?.28:.14)
  const shell=ramp(armor,[.42,.21,0,-.36,-.7])
  const neutral=ramp(blend(floor,'dfe9ee',.23),[.48,.19,0,-.38,-.72])
  const shade=ramp(blend(floor,c,.069),[.27,.12,0,-.31,-.62])
  const ivory=family==='hero'?ramp('e8dece',[.68,.41,.03,-.2,-.49]):s.tones.bone
  const primary=family==='main'||family==='saw'
  const chassis=primary?ivory:shell
  const metal=foeSide?shade:family==='hero'?neutral:second?shell:tones.edge
  const rim=foeSide?bright:second?ramp(blend(c,'ffffff',.16),[.48,.25,-.26,-.54,-.72]):tones.edge
  Object.assign(tones,{
    bone:chassis,ember:bright,edge:rim,shine:ramp(c,[.92,.72,.56,.33,.1]),
    pitch:primary?tones.pitch:shade,white:chassis,metal,dark:shade,light:ramp(c,[.94,.85,.79,.7,.58]),
    blue:bright,lime:bright,glow:bright,violet:foeSide?ramp(c,[.57,.13,-.14,-.4,-.72]):bright,
    grape:foeSide?ramp(armor,[.18,.04,-.31,-.51,-.73]):shell,lilac:bright,glass:bright,hair:ramp(blend(c,'ffffff',.61),[.77,.45,0,-.25,-.58]),
    porcelain:ramp('f4d6cb',[.84,.46,0,-.19,-.45]),onyx:ramp('241d29',[.26,.15,0,-.47,-.7])
  })
  if(index===4&&!foeSide){
    const silk=skins.violet.tones
    Object.assign(tones,{bone:silk.white,white:silk.white,metal:silk.metal,dark:silk.dark,pitch:silk.dark,
      edge:second?bright:silk.metal,hair:silk.hair,porcelain:silk.porcelain,onyx:silk.onyx})
  }
  return Object.fromEntries(Object.entries(tones).map(([k,v])=>[k,v.map(rgb)]))
}
