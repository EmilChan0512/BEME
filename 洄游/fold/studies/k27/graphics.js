const stamp=(paths,view='0 0 100 100')=>'<svg aria-hidden="true" viewBox="'+view+'" fill="currentColor" xmlns="http://www.w3.org/2000/svg">'+paths+'</svg>'
const logo=stamp('<path d="M1 88 47 7h12L31 65h13L80 8h17L65 67h15l-9 21H39l9-15H27l-8 15Z"/><circle cx="23" cy="27" r="13"/>')
const lettering=stamp('<path d="M0 0h32v50L60 0h37L59 61l40 74H60L32 78v57H0zm99 53h48v28H99zm57-36 17-17h56l16 16v44l-57 43v6h57v26h-89V91l57-44V27h-25v17h-32zM255 0h93v28l-45 107h-36l48-107h-60Z"/>','0 0 348 135')
const artPaths={
 mage:'<path fill="#192528" d="M13 90V65l14-7-5-26 9-16 20-6 19 9 10 18-7 21 15 8v24Z"/><path fill="#ece3c8" d="M23 90V70l11-6 16 6 16-6 11 7v19H66V78H33v12Z"/><circle cx="50" cy="39" r="22" fill="#fff5da"/><rect x="30" y="32" width="40" height="22" rx="10" fill="#182427"/><path fill="#7cd4c9" d="M34 41q5-10 27-4l-20 8Z"/><path fill="#df3318" d="M45 17h9v10h-9z"/>',
 rail:'<path fill="#172527" d="M10 80v-9l10-4V44h17L58 5l12 6-16 37h6l22-35 12 7-20 42v8l11 6v12H10Z"/><path fill="#f3e7c7" d="M20 75h55v6H20zm8-23h24v13H28zm15-7 15-27 4 2-12 25zm23 7 15-26 4 3-14 28Z"/><path fill="#ec411c" d="M33 53h11v10H33z"/>',
 mortar:'<path fill="#132326" d="M9 89V76l12-10-2-29 17-2L55 7l37 22-24 34v9l12 6v11Z"/><path fill="#ede6cc" d="m51 21 26 15-10 12-24-14ZM18 78h54v5H18Z"/><circle fill="#ea401f" cx="39" cy="54" r="15"/><circle fill="#142324" cx="39" cy="54" r="6"/>',
 wall:'<path fill="#172527" d="M9 22h23v10h8V22h20v10h8V22h23v61H9Z"/><path fill="#f0ddba" d="M15 45h70v7H15Zm0 17h24v12H15zm31 0h39v12H46Z"/>',
 core:'<circle cx="50" cy="50" r="36" fill="#172527"/><circle cx="50" cy="50" r="23" fill="#f8ebd0"/><circle cx="50" cy="50" r="14" fill="#e83617"/><path d="M0 42h20v14H0zm80 0h20v14H80z"/>'
}
function portrait(k){
 let p=artPaths[k]
 if(!p){
  let blade=k==='wing'||k==='dart'
  p='<g fill="#172326"><path d="'+(blade?'M2 25l32 11L50 9l16 27 32-11-24 54H26Z':'M6 80V52l18-16h52l18 16v28H71l-4-10H33l-4 10Z')+'"/><circle cx="50" cy="42" r="29"/></g><circle cx="50" cy="43" r="21" fill="#d93a20"/><path d="M29 36h42v16H29Z" fill="#172326"/><path d="M39 40h22v8H39Z" fill="#ffdb72"/>'
  if(k==='crown'||k==='ram')p+='<path d="M15 10l21 8L50 1l14 17 21-8-7 24H22Z" fill="#daa23e"/>'
 }
 return '<span class="kFace" data-unit="'+k+'">'+stamp(p)+'</span>'
}
const upgrade={
 bolts:['双弩火力','双弩 · 平射与对空伤害','01','<path d="M24 144V36l14-21 14 21v108l-14-12zm44 0V36l14-21 14 21v108l-14-12z"/><path fill="#f4e7c6" d="M28 52h20v10H28zm44 0h20v10H72zM36 72h5v47h-5zm44 0h5v47h-5z"/>'],
 core:['星核耐久','星核 · 当前耐久和上限','02','<circle r="50" cx="60" cy="78"/><circle r="36" cx="60" cy="78" fill="#f0e2c2"/><circle r="28" cx="60" cy="78"/><circle r="15" cx="60" cy="78" fill="#ff592e"/><circle r="6" cx="60" cy="78" fill="#fff8d8"/><path d="M55 8h10v30H55zm0 112h10v30H55z"/>'],
 tome:['法师增幅','法师 · 技能伤害','03','<path d="M51 4h16v47h17V26h11v34h16v80H7V60h16V26h11v25h17Z"/><path fill="#f9edcf" d="M66 54 28 99h25l-8 37 39-50H60Z"/>'],
 shield:['折墙加固','折墙 · 耐久','04','<path d="M60 15 112 32l-9 72-43 41-43-41-9-72Z"/><path stroke="#f4e6c6" stroke-width="8" fill="none" d="m60 31 37 12-7 54-30 28-30-28-7-54Z"/><path fill="#f4e6c6" d="M52 48h16v56H52zM35 69h50v16H35z"/>'],
 shell:['爆破扩散','抛石台 · 爆炸半径（格）','05','<path d="M35 118V51L60 8l25 43v67l16 21H19Z"/><path fill="#efe2c0" d="M40 52h40v17H40zm0 51h40v9H40zm14-26h12v19H54Z"/>'],
 sand:['装填加速','双弩和抛石台 · 攻速','06','<path d="M12 14h96v16H12zm0 112h96v16H12zM24 36h72L73 77l23 43H24l23-43Z"/><path fill="#f8eaca" d="M43 49h34L60 77zm0 61 17-20 17 20Z"/>']
}
function reward(id){
 const [, ,n,path]=upgrade[id]
 return '<span class="kPlate art">'+stamp(
  '<path fill="#e5d7b6" d="M0 0h230v240H0Z"/><circle cx="127" cy="114" r="88" fill="'+(['01','03','05'].includes(n)?'#e14823':'#43898a')+'"/>'+
  '<path d="M0 194 230 22v35L0 229Zm0-36L230 10v5L0 167Z" fill="#172629"/>'+
  '<g fill="none" stroke="#fff4d8"><ellipse cx="115" cy="118" rx="114" ry="77" transform="rotate(-42 115 118)"/><circle cx="121" cy="113" r="77"/></g>'+
  '<g transform="translate(57 27) rotate(19 60 80) scale(1.05)" fill="#122124" stroke="#efe2c2" stroke-width="2">'+path+'</g>'+
  '<text x="12" y="34" font-size="32" font-family="Impact,sans-serif">'+n+'</text><text x="134" y="227" font-size="11" font-weight="bold" font-family="Consolas,monospace">DEMO K-27 / '+n+'</text>','0 0 230 240')+'</span>'
}
function pilotPrint(bell){
 const c=bell?'#167e81':'#d6341d'
 return stamp('<path fill="#142429" d="M0 0h150v200H0z"/><circle fill="'+c+'" cx="74" cy="76" r="70"/>'+
  '<path fill="#efdfbc" d="M12 186 81 80l71 102Z"/><g transform="'+(bell?'translate(150 0) scale(-1 1)':'')+'">'+
  '<path fill="#142429" d="M27 92q-9-67 54-66 37 2 38 47l-18 17-17 42-11 38-42-9z"/>'+
  '<path fill="#efdfbc" d="M43 69q8-30 47-31l17 16 1 11 13 19-9 5-6 21-26 4-6 34-31-15 17-38Z"/>'+
  '<path fill="#152429" d="M25 62 100 32 68 70 44 91ZM84 68l24-6-4 9-16 3zM82 114l-9-9 6 22z"/>'+
  '<circle cx="45" cy="75" r="23" fill="'+c+'"/><circle cx="45" cy="75" r="16" fill="#162428"/>'+
  '<path fill="#ede6cb" d="M36 72h18v6H36Z"/><path fill="'+c+'" d="M98 94h13l-6 5Z"/>'+
  '<path fill="#152429" d="M12 198 30 134l34 4 17 42 17-48 38 39 14 29Z"/></g>'+
  '<path fill="#eee2be" d="M0 122 42 152v8L0 132ZM150 6 92 44l58-25Z"/>'+
  '<text font-size="16" x="9" y="192" font-family="Impact,sans-serif" fill="#f3e5c4">DEMO K-27 / '+(bell?'02':'01')+'</text>','0 0 150 200')
}
