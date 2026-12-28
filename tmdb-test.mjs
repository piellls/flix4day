import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import worker from './worker.mjs'
const origin='https://flix4day.com',env={TMDB_TOKEN:'test-only'}
const proxy=url=>worker.fetch(new Request(url,{headers:{Origin:origin}}),env)
const window={FLIX_TMDB_ENDPOINT:'https://worker.example'}
vm.runInNewContext(readFileSync('live.js','utf8'),{window,fetch:proxy,URL,URLSearchParams,AbortSignal})
const request=path=>window.FlixLive.request(new URL('/api/'+path,origin),()=>({results:[]}))
const film={id:987654321,title:'فيلم تجريبي',media_type:'movie'}
let last,auth
globalThis.fetch=async(url,options)=>{
 last=new URL(url)
 auth=options.headers.Authorization
 return Response.json(last.pathname.includes('/search/')?{results:[film,{media_type:'person'},{adult:true}],total_pages:700,total_results:15000}:film)
}
const res=await request('catalog?tab=all&query=فيلم&page=2')
assert.equal(auth,'Bearer test-only')
assert.equal(last.pathname,'/3/search/multi')
assert.equal(last.searchParams.get('query'),'فيلم')
assert.equal(last.searchParams.get('page'),'2')
assert.equal(res.totalPages,500)
assert.equal(res.results.length,1)
assert.equal(res.results[0].name,film.title)
assert.equal((await request('title?type=movie&id='+film.id)).id,film.id)
for(const tab of ['series','movie']){
 await request('catalog?tab='+tab+'&query=test')
 assert.equal(last.pathname,'/3/search/'+(tab==='series'?'tv':'movie'))
}
globalThis.fetch=async()=>new Response(null,{status:401})
assert.equal((await proxy(origin+'/api/health')).status,502)
assert.equal((await request('catalog?query=ab')).results.length,0)
console.log('TMDB simulated search, details and fallback passed')
