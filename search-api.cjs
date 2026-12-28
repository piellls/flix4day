const fs=require('node:fs')
const path=require('node:path')
const live=require('./live.js')
const build=require('./catalog.js')
const files=['popular.html','browse.html','catalog.html','title.html','panel.json','extra.json','editorial.json']
const local=build(Object.fromEntries(files.map(file=>[file.split('.')[0],JSON.parse(fs.readFileSync(path.join(__dirname,'api',file),'utf8'))])))
module.exports={handles:live.handles,async respond(url){
 if(!live.handles(url))return {status:404,body:{}}
 if(process.env.TMDB_TOKEN&&Number(url.searchParams.get('id'))<1e10){
  const worker=(await import('./worker.mjs')).default
  const response=await worker.fetch(new Request(url),{TMDB_TOKEN:process.env.TMDB_TOKEN})
  if(response.ok){
   const body=await response.json()
   if(!body.results||body.results.length)return {status:200,body}
  }
 }
 const body=await live.request(url,local)
 return {status:body.error?404:200,body}
}}
