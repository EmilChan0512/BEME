'use strict'
const fs=require('node:fs'),path=require('node:path')
const {build}=require('../../presentation/build.cjs')
const assets=Object.fromEntries(['oath','hellespont','stone','gallery','piers','arsenal','vanguard','host','relics'].map(k=>[
 k,'data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'art',k+'.webp')).toString('base64')
]))
build({
 id:'n08',tag:'DEMO N-08',color:'#101c20',dir:__dirname,assets,
 files:{crossing:'DEMO-N08.html',bridge:'DEMO-N08-LAB.html'},
 titles:{crossing:'DEMO N-08',bridge:'DEMO N-08 LAB'},
 illustrations:false,baseCSS:false,scripts:['ui.js'],scene:['masonry.js','painting.js'],
 css:{common:['common.css'],crossing:['game.css'],bridge:['lab.css']}
})
