'use strict'
// Hand-cut marks for the automatic skills. The surrounding summary still opens
// the original tuning controls. No extra focus targets or pointer handlers.
const Sigils=(()=>{
 const seals={
  nova:'M9 2 11 9 17 11 11 13 9 21 7 13 1 11 7 9Z M16 3v5m-2.5-2.5h5 M16 16l6-4m-8 9 7-5',
  vortex:'M20 10c-4-7-16-2-10 4 4 3 7-4 2-3 M4 14c3 8 17 4 14-4 M13 2C5 2 1 7 3 12m8 10c8 0 12-6 10-11',
  prism:'M4 19 12 4l8 15ZM1 11l10 1 10-7m-9 7 11-1m-10 2 9 4',
  brace:'M12 2 4 5v6q0 6 8 11 8-5 8-11V5ZM12 5v13M7 10l5-2 5 2',
  bash:'M2 18 9 5l1 5 8-5-5 11M6 15h10m-7 3h9M18 10l4-2-2 4',
  quake:'M2 16 8 7l3 4m3 2 2-4 6 8-6-1-4 5-3-5-7 1M14 2l-4 5 4-1-3 8',
  net:'M12 4 4 12l8 8 8-8ZM12 4v16M4 12h16M6 6 1 4l2 5m15-3 5-2-2 5',
  finish:'M18 8a7 7 0 1 1-4-3M3 12h5m8 0h5M12 16v6m0-10 9-9v4m0-4h-4',
  pierce:'M5 14a7 7 0 0 1 9-9m5 4a7 7 0 0 1-9 10M2 22 20 4l-7 1m7-1-1 7M6 18l-3-1m3 1 1 4',
  shatter:'M3 7 9 10 8 2l4 6 6-6-2 7 6-1-5 5 4 5-7-2-4 6-1-6-7 2 5-6ZM11 12l2-1-1 3Z',
  winter:'M12 2v20m-3-18 3 3 3-3m-6 16 3-3 3 3M3 7l18 10M3 17 21 7M3 11l4-2-1-5m15 9-4 2 1 5M3 13l4 2-1 5M21 11l-4-2 1-5',
  lance:'M5 18 10 7l12-5-6 12ZM5 18 22 2M2 14 3 8l4-4m3 17 6-1 3-4',
  repair:'M2 8 8 2l5 4-7 7ZM10 10l9 11 3-3-11-10M2 18h7m-3.5-3.5v7M16 5h6m-3-3v6',
  overdrive:'M4 18a9 9 0 1 1 16 0M7 16a6 6 0 0 1 1-8m5-2-5 8h4l-1 8 6-10h-4Z',
  swarm:'M8 11 12 8l4 3v6l-4 4-4-4ZM8 13h8m-8 3h8M8 12 2 9V4l6 2 2 3m6 3 6-3V4l-6 2-2 3m-2-2V2',
  cull:'M4 3q3 11 14 14L13 12ZM14 17l4-5m-1 4 4 5M21 4Q4 6 3 19l-1-6m1 6 5-2',
  dance:'M12 4Q1 4 3 16l4-6 10-5-5-1ZM12 20q11 0 9-12l-4 6-10 5 5 1ZM12 9l2 3-2 3-2-3Z',
  wound:'M16 2 5 14m16-10L10 16M4 7l4-5M16 12q-7 9 0 10 7-1 0-10Z',
  verdict:'M10 8v8l2 6 2-6V8M6 6l6 2 6-2m-6 1V2m-2 0h4M8 11 2 8l2 5 4 2m8-4 6-3-2 5-4 2',
  seal:'M12 2 4 12l8 10 8-10ZM12 8l3 4-3 4-3-4ZM3 4l3 3m15-3-3 3M3 20l3-3m15 3-3-3',
  vow:'M3 4v16m18-16v16M3 7l9 3 9-3M3 16l9-3 9 3M12 5 8 11l4 8 4-8Z'
 }
 function skill(k){
  if(!stage.pile||!seals[k])return ''
  return '<svg class="sigil" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.65"><path d="'+seals[k]+'"/></svg>'
 }
 return {skill}
})()
