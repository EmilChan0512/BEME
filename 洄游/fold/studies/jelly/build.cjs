'use strict'
// node studies/jelly/build.cjs [--check]
const {build}=require('../../presentation/build.cjs')
if(require.main===module)build(require('./theme.cjs'))
