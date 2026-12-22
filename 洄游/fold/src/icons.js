'use strict'
const icons={
 reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',close:'M5 5l14 14M5 19 19 5',
 fit:'M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6M8 12h8m-4-4v8',
 sound:'M3 9h4l5-4v14l-5-4H3zm13-1q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zm13 0 6 6m0-6-6 6',
 go:'M7 4v16l13-8Z',pause:'M8 5v14m8-14v14',
 saw:'M9 25l4-16h7l4 16-8 4zM13 9l3-3 4 3m-4 0v19M3 14l1-3 4 1v5l-4 1zm21 3 3-2 3 3-2 4h-4z',
 wall:'M3 19V7l4-2 22 11v12l-4 2zM3 7l22 11v12m0-12 4-2m-20-6v12m5-10v13m6-10v12',
 pod:'M4 22V9l5-3 12 5v6l7 5-7 5-7-4-3 2zm0-13 6 3v12m0-12 4-2m0 13v-8l7 5 4-1m-4 1v7',
 rail:'M6 24l4-12 12 3 3 9-10 5zM10 12l5 5v12m0-12 7-2m-9-1L22 3l3 2-8 11m2 0 8-9 3 2-7 8M6 6l7 6',
 bell:'M4 13v12l11 5 12-6V11M10 13l2-8 5-3 5 3 2 8-7 4zM4 13l11 5v12m0-12 12-7M9 16v10m11-11v11',
 mortar:'M4 20l12-6 12 6v5l-12 5-12-5zm0 0 12 5 12-5m-12 5v5M9 17V9l6-4 7 3v10M9 9l6 4v8m0-8 7-5m-6-3L22 2l6 3v6l-6 3',
 well:'M4 15l5 4v-7l7 4 7-4v7l5-4v8l-12 6-12-6zM16 16v13M4 15l3-2m21 2-3-2M12 8l4-6 4 6-4 5z',
 core:'M12 2 21 10 12 22 3 10ZM3 10l9-2 9 2M12 8v14',
 part:'M12 2 21 7v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10M7 5l9 5v5',
 pilot:'M18 4A10 10 0 1 0 22 11M9 11l3-4 3 4-3 5z',
 arrow:'M3 12h17m-6-6 6 6-6 6',back:'M21 12H4m6-6-6 6 6 6',
 down:'M5 8l7 7 7-7',up:'M5 16l7-7 7 7',
 arrowUp:'M4 18 18 4m-9 0h9v9',
 book:'M3 4h5q4 0 4 3 0-3 4-3h5v15h-6l-3 2-3-2H3zM12 7v14',
 menu:'M4 6h16M4 12h16M4 18h11',
 tip:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m6-3a3 3 0 1 1 4.7 2.5Q12 12 12 14m0 3v.1',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12Zm7 0a3 3 0 1 1 6 0 3 3 0 0 1-6 0',
 clock:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0m10-6v6l5 3',
 tool:'M5 4h7l1 3 3-2 3 3-2 3 4 1v4l-4 1-2 3-4-1-3 1-2-3-3-1v-5l4-1zm4 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M8 4v4m8 2v4m-8 2v4',
 badge:'M5 4h14v6q0 6-7 6t-7-6zM5 7H2q0 6 4 6M19 7h3q0 6-4 6m-6 3v4m-5 1h10',
 gift:'M4 11h16v10H4zm-1-4h18v4H3zM12 7v14M12 7C7 7 4 2 8 2q4 0 4 5m0 0q0-5 4-5c4 0 1 5-4 5',
 swap:'M3 8h16l-4-4m6 12H5l4 4',
 pin:'M12 22Q-3 8 7 4q5-4 10 0 10 4-5 18zm-3-12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 lock:'M5 10h14v11H5zm3 0V7a4 4 0 0 1 8 0v3m-4 4v3',
 check:'M4 12l5 5 11-12',
 alert:'M12 3 2 21h20zM12 9v5m0 3v.5',
 arc:'M15 3a9 9 0 1 0 6 8m-13 1 4-5 4 5-4 5z',
 forge:'M4 6l8-3 8 3v9l-8 6-8-6zM8 8l4 2 4-2m-4 2v6',
 swarm:'M12 4q-3 4-3 8t3 8q3-4 3-8t-3-8zM9 14Q3 14 3 7q6 0 6 7m6 0q6 0 6-7-6 0-6 7M6 17l6 3 6-3',
 download:'M12 2v13M7 10l5 5 5-5M4 16v5h16v-5',
 upload:'M12 16V3M7 8l5-5 5 5M4 16v5h16v-5',
 heroBack:'M2 10l10-8 10 8M5 9v12h5v-6h4v6h5V9',
 more:'M4 12h1m6.5 0h1m6.5 0h1'
}
function icon(key){
  const big=keys.includes(key)
  const size=big?32:24
  return '<svg class="icon'+(big?' shape':'')+'" viewBox="0 0 '+size+' '+size+'" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'
}
const esc = raw=>String(raw).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const pad=n=>String(n).padStart(2,'0')
const asClock=seconds=>{
  const wholeSeconds=Math.floor(seconds+1e-7)
  return pad(Math.floor(wholeSeconds/60))+'∶'+pad(wholeSeconds%60)
}
const cnDay=n=>'第'+'一二三四五六七'[n-1]+'日'
const modeName=m=>m==='journey'?'七日长局':'七日速战'
function btn(act,html,css='',arg='',disabled=false,title=''){
  return '<button data-act="'+act+'" data-arg="'+esc(arg)+'" class="'+css+'"'+
    (disabled?' disabled':'')+(title?' title="'+esc(title)+'" aria-label="'+esc(title)+'"':'')+'>'+html+'</button>'
}
function selectBtn(act,arg,html,on,disabled=false){
  return '<button data-act="'+act+'" data-arg="'+arg+'" aria-pressed="'+on+'"'+(disabled?' disabled':'')+'>'+html+'</button>'
}
function checkBtn(act,arg,html,on){
  return '<button class="check" data-act="'+act+'" data-arg="'+arg+'" aria-pressed="'+on+'">'+html+'</button>'
}
const price=n=>'<span class="price">'+icon('part')+' '+n+'</span>'
const sub=t=>'<p class="sub">'+t+'</p>'
const heading=t=>'<h3 class="section">'+t+'</h3>'
const closeBtn=(act='back')=>btn(act,icon('close'),'close','',false,'关闭')
const item=(title,desc='',control='')=>'<div class="item bar"><div><h3>'+title+'</h3>'+(desc?'<p class="dim">'+desc+'</p>':'')+'</div>'+control+'</div>'
