const path=require('node:path')
require('esbuild').build({entryPoints:['app.mjs'],bundle:true,minify:true,loader:{'.css':'text'},outfile:'app.js',plugins:[{name:'archive',setup(build){
 build.onResolve({filter:/^\/site\//},args=>({path:path.resolve('..',args.path.slice(6).split('?')[0])}))
}}]}).catch(()=>process.exitCode=1)
