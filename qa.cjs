const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const files=fs.readdirSync('api')
const mock={name:'Breaking Bad',id:169,premiered:'2008-01-20',summary:'<p>Series</p>',_embedded:{seasons:[{number:1}],cast:[{person:{name:'Actor'}}]}}
async function run(offline){
 const context={FLIX_TMDB_ENDPOINT:'https://offline.invalid',document:{addEventListener(){}},location:new URL('https://flix4day.com/'),URL,URLSearchParams,Response,AbortSignal,console,fetch:async url=>{
  if(url.startsWith('/api/'))url=url.split('?')[0]
  if(url.startsWith('/api/')&&files.includes(url.slice(5)))return Response.json(JSON.parse(fs.readFileSync('.'+url)))
  if(offline)throw Error('offline')
  if(url.includes('/search/shows'))return Response.json([{show:mock}])
  if(url.includes('/shows/169/episodes'))return Response.json([{number:1,season:1,name:'Pilot'}])
  if(url.includes('/shows/169?'))return Response.json(mock)
  if(url.includes('en.wikipedia.org'))return Response.json({query:{pages:[{pageid:123,title:'Moon Test (film)',description:'2011 science fiction film'}]}})
  if(url.includes('itunes.apple.com'))return Response.json({results:[{trackId:991,trackName:'Example Film',releaseDate:'2024-01-02'}]})
  throw Error('unknown '+url)
 }}
 context.window=context
 vm.createContext(context)
 for(const f of ['filters','live','catalog'])vm.runInContext(fs.readFileSync(f+'.js','utf8'),context)
 const q=async path=>(await context.fetch('/api/'+path)).json()
 const result=await q('catalog?query=Breaking%20Bad')
 assert.equal(result.results.length,1)
 assert.equal(result.results[0].id,1396)
 assert(!context.FlixLive.handles(new URL('/api/browse?platform=netflix',context.location)))
 assert(!context.FlixLive.handles(new URL('/api/services',context.location)))
 const item=await q('title?type=series&id=1396')
 assert.equal(item.name,'Breaking Bad')
 assert.equal((await q('browse?type=movie&query=zzqxnonexistent')).results.length,0)
 if(!offline){
  assert.equal((await q('browse?type=movie&query=Moon%20Test')).results[0].id,30000000123)
  assert.equal((await q('title?type=movie&id=30000000123')).name,'Moon Test')
  assert.equal(item.seasonList[0].number,1)
  assert.equal(item.cast[0].name,'Actor')
  assert.equal((await q('season?id=1396&season=1')).episodes[0].name,'Pilot')
  const match=(await q('catalog?query=Example')).results[0]
  assert.equal((await q('title?type=movie&id='+match.id)).name,'Example Film')
 }
 console.log(offline?'Offline fallback passed':'Simulated provider responses passed')
}
;(async()=>{await run(false);await run(true)
const worker=(await import('./worker.mjs')).default
assert.equal((await worker.fetch(new Request('https://x/api/title?id=42'),{})).status,503)
assert.equal((await worker.fetch(new Request('https://x/api/title?id=42',{headers:{Origin:'https://other.test'}}),{})).status,403)
console.log('Worker configuration checks passed')
})()
