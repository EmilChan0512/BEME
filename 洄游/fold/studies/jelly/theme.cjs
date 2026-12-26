'use strict'
const fs=require('node:fs'),path=require('node:path')
const atlas=require('./atlas.cjs')
const local=(name,encoding)=>fs.readFileSync(path.join(__dirname,name),encoding)
module.exports={
 id:'jelly',name:'果冻 3D',tag:'果冻3D',color:'#3b8457',dir:__dirname,illustrations:false,
 css:{common:['ui.css'],crossing:['play.css','panels.css'],bridge:['desk.css']},
 assets:{keys:atlas.keys,mark:local('mark.svg','utf8').replace(/\r\n/g,'\n').trim()},
 styles:{
  common:atlas.style(local('models.webp','base64')),
  bridge:':root{--archive:url("data:image/webp;base64,'+local('archive.webp','base64')+'")}'
 },
 license:'vendor/LICENSE',vendor:['vendor/three.min.js'],
 scripts:['gardens.js','figures.js'],
 scene:['clay','kit','heroes','enemies','fort','paths','meadow','lighting','finish','scene'].map(id=>id+'.js')
}
