'use strict'
const {build}=require('../../presentation/build.cjs')
const theme={
 id:'k27',dir:__dirname,tag:'DEMO K-27',color:'#151e21',
 files:{crossing:'DEMO-K27.html',bridge:'DEMO-K27-LAB.html'},
 titles:{crossing:'DEMO K-27',bridge:'DEMO K-27 LAB'},
 illustrations:false,baseCSS:false,
 // Only the unmodified upstream library and its MIT notice are dependencies.
 vendor:['../jelly/vendor/three.min.js'],license:'../jelly/vendor/LICENSE',
 scripts:['graphics.js','console.js'],
 scene:['press.js','orbit.js','terrain.js','units.js','scope.js','scene.js'],
 css:{common:['common.css'],crossing:['player.css'],bridge:['lab.css']}
}
if(require.main===module)build(theme)
module.exports=theme
