'use strict'
const TrialLabs=(()=>{
  const P=TrialPanels
  const rooms=[
    ['heroes','英雄实验室','七位英雄 · 21 项技能','断桥.html#heroes'],
    ['physics','物理实验室','31 个预设 · 工事与法阵','断桥.html#physics'],
    ['lab','普通靶场','地图 · 单塔 · 来敌','断桥.html#lab'],
    ['orrery','群青星仪','美术版 · 英雄与物理','断桥-美术试作.html#heroes'],
    ['rewards','奖励演武','首关六种强化 · 反复抽取','奖励演武.html'],
    ['crossing','星环渡','首关 Demo · 原三波','星环渡.html'],
  ]
  const door=([id,title,note,file])=>{
    const text='<strong>'+title+'</strong><small>'+note+'</small>'
    return file?'<a data-lab="'+id+'" href="折阵·'+file+'" target="_blank" rel="noopener">'+text+'</a>':
      '<button data-room="'+id+'">'+text+'</button>'
  }
  function open(app) {
    if (app.live()) app.pause(true)
    const local=[['roster','选英雄','七位英雄 · 扩展牌库'],['growth','成长实验室','选牌 · 换位 · 复试'],['build','构筑实验室','拆件 · 基线 · 调参'],['encounter','遭遇实验室','混编 · 队列 · 压力']]
    P.open('全部实验室','<h3>断桥与首关</h3><div class="rooms">'+rooms.map(door).join('')+
      '</div><h3>试炼场</h3><div class="rooms">'+local.map(door).join('')+
      '</div><p>↗ 在新标签中打开，当前试炼保留。离线使用请解压整个试玩包，六份 HTML 放在同一目录。</p>','labs')
    for (const b of document.querySelectorAll('[data-room]')) b.onclick=()=>{
      if (b.dataset.room==='roster') return TrialRoster.selector(app,undefined,true)
      P.close()
      app.mode(b.dataset.room)
    }
  }
  function visit(app,hash) {
    if (hash==='labs') open(app)
    else if (hash==='roster' || (hash.startsWith('roster/') && Heroes.ids.includes(hash.slice(7)))) {
      TrialRoster.selector(app,hash.slice(7)||undefined,true)
    } else return false
    return true
  }
  return {open,visit}
})()
