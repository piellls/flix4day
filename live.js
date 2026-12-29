(()=>{
'use strict'
const browser=typeof window!=='undefined'
const scope=browser?window:{FlixFilters:require('./filters')}
function handles(url){
 const p=url.searchParams
 return (/^\/api\/(catalog|browse)$/.test(url.pathname)&&(!!p.get('query')?.trim()||!!p.get('platform')))||
  (/^\/api\/(title|runtime|title-logo|season)$/.test(url.pathname)&&Number(p.get('id'))>0)
}
const TV=1e10,APPLE=2e10, cache=new Map(), mapped=new Map()
const maze='https://api.tvmaze.com', apple='https://itunes.apple.com'
const known={66732:2993,1399:82,1402:73,4614:72,456:83,2734:756}
const langs={English:'en',French:'fr',Spanish:'es',Japanese:'ja',Korean:'ko',German:'de',Turkish:'tr',Arabic:'ar',Hindi:'hi',Italian:'it'}
const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
const norm=s=>clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]/gu,'')
let sequence=0
// Apple's public Search and Lookup endpoints accept cross-origin callback requests.
function appleSearch(address){
 const url=new URL(address)
 if(url.origin!==apple||!['/search','/lookup'].includes(url.pathname))throw Error('Unknown catalog')
 return new Promise((resolve,reject)=>{
  const key='flixApple'+(++sequence),script=document.createElement('script')
  const clear=()=>{clearTimeout(timer);script.remove();delete window[key]}
  const fail=()=>{clear();reject(Error('Apple search unavailable'))}
  const timer=setTimeout(fail,4200)
  window[key]=result=>{clear();resolve(result)}
  url.searchParams.set('callback',key)
  url.searchParams.set('explicit','No')
  script.referrerPolicy='no-referrer';script.onerror=fail;script.src=url.href
  document.head.append(script)
 })
}
async function json(url){
 const previous=cache.get(url)
 if(previous?.expires>Date.now())return previous.result
 if(cache.size>120)cache.delete(cache.keys().next().value)
 const result=(url.startsWith(apple+'/')&&browser&&typeof document.createElement==='function'?appleSearch(url):fetch(url,{credentials:'omit',signal:AbortSignal.timeout(4800),referrerPolicy:'no-referrer'}).then(r=>{
  if(!r.ok)throw Error('Provider unavailable')
  return r.json()
 })).catch(e=>{cache.delete(url);throw e})
 cache.set(url,{result,expires:Date.now()+900000})
 return result
}
const picture=x=>x?.medium||x?.original||''
function tv(x){
 const service=x.webChannel||x.network
 const imdbId=/^tt[0-9]{7,10}$/.test(x.externals?.imdb)?x.externals.imdb:null
 const art=imdbId?{imdbId,logo:'https://images.metahub.space/logo/medium/'+imdbId+'/img'}:{}
 return {...art,id:TV+x.id,type:'series',name:x.name,year:x.premiered?.slice(0,4)||'',date:x.premiered||'',genres:x.genres||[],genre:x.genres?.[0]||'',language:langs[x.language],country:service?.country?.code,overview:clean(x.summary),poster:picture(x.image),backdrop:x.image?.original||'',rating:x.rating?.average||0,runtime:x.averageRuntime||x.runtime||0,source:'TVmaze',sourceUrl:x.url,network:service?.name,collections:service?.name?[norm(service.name)]:[]}
}
function movie(x){
 const poster=x.artworkUrl100?.replace('100x100bb','600x600bb')||''
 return {id:APPLE+x.trackId,type:'movie',name:x.trackName,artist:x.artistName,year:x.releaseDate?.slice(0,4),date:x.releaseDate?.slice(0,10),poster,backdrop:poster,overview:x.longDescription||x.shortDescription||'',genre:x.primaryGenreName,genres:[x.primaryGenreName],runtime:Math.round(x.trackTimeMillis/60000)||0,source:'Apple',sourceUrl:x.trackViewUrl}
}
async function mazeId(item){
 if(item.id>=TV)return item.id-TV
 if(mapped.has(item.id))return mapped.get(item.id)
 const found=await json(maze+'/search/shows?q='+encodeURIComponent(item.name))
 const matches=found.map(v=>v.show).filter(v=>norm(v.name)===norm(item.name))
 const exact=matches.find(v=>v.premiered?.startsWith(item.year))||matches.find(v=>v.id===known[item.id])||(matches.length===1?matches[0]:null)
 if(!exact)throw Error('No exact TV match')
 mapped.set(item.id,exact.id)
 return exact.id
}
async function seriesDetail(item){
 const mid=await mazeId(item)
 const x=await json(maze+'/shows/'+mid+'?embed[]=seasons&embed[]=cast')
 const seasonList=(x._embedded?.seasons||[]).filter(s=>s.number>0).map(s=>({number:s.number,name:'Season '+s.number,poster:picture(s.image),episodeCount:s.episodeOrder}))
 const cast=(x._embedded?.cast||[]).slice(0,20).map(c=>({name:c.person.name,character:c.character?.name,profile:picture(c.person.image)}))
 const info=tv(x)
 return {...item,...info,logo:item.logo||info.logo,id:item.id,poster:item.poster||info.poster,backdrop:item.backdrop||info.backdrop,overview:info.overview||item.overview,cast:cast.length?cast:item.cast||[],seasonList,seasons:seasonList.length,defaultSeason:seasonList[0]?.number}
}
async function episodes(item,season){
 const mid=await mazeId(item)
 const list=await json(maze+'/shows/'+mid+'/episodes')
 return {id:item.id,season,episodes:list.filter(e=>e.season===season&&e.number).map(e=>({number:e.number,season,name:e.name,overview:clean(e.summary),still:picture(e.image),runtime:e.runtime,airDate:e.airdate,url:e.url}))}
}
const unique=rows=>{const keys=new Set();return rows.filter(x=>{const k=x.type+':'+norm(x.name)+':'+x.year;if(keys.has(k))return false;keys.add(k);return true})}
const paginate=(rows,p)=>{const page=Math.max(1,+p.get('page')||1),n=rows.length;return {page,results:rows.slice((page-1)*24,page*24),totalResults:n,accessibleResults:n,totalPages:Math.ceil(n/24),hasMore:page*24<n}}
const WIKI=3e10
async function films(params){
 const data=await json('https://en.wikipedia.org/w/api.php?'+new URLSearchParams({
  action:'query',format:'json',formatversion:2,origin:'*',prop:'description|pageimages',
  piprop:'thumbnail',pithumbsize:480,pilicense:'free',...params
 }))
 return (data.query?.pages||[]).flatMap(page=>{
  const year=page.description?.match(/^(\d{4})\b.*?\bfilm\b/i)?.[1]
  if(!year||!Number.isSafeInteger(page.pageid)||page.pageid<1)return []
  return [{id:WIKI+page.pageid,type:'movie',year,name:page.title.replace(/ \([^)]*film\)$/i,''),
   poster:page.thumbnail?.source||'./brand-mark.svg',source:'Wikipedia',genres:[],
   sourceUrl:'https://en.wikipedia.org/?curid='+page.pageid}]
 })
}
async function search(p,local){
 const q=p.get('query').trim().slice(0,140),type=p.get('type')||p.get('tab'),jobs=[]
 if(type!=='movie')jobs.push(json(maze+'/search/shows?q='+encodeURIComponent(q)).then(d=>d.map(x=>tv(x.show))))
 if(type!=='series'&&q.length>=1)jobs.push(json(apple+'/search?'+new URLSearchParams({media:'movie',entity:'movie',limit:40,term:q,country:/^[A-Z]{2}$/.test(p.get('region'))?p.get('region'):'US'})).then(d=>d.results.filter(x=>x.trackId&&x.trackName).map(movie)))
 if(type!=='series'&&q.length>=1)jobs.push(films({generator:'search',gsrsearch:q.slice(0,90)+' film',gsrlimit:12}))
 const remote=await Promise.allSettled(jobs)
 const rows=unique([...local,...remote.flatMap(r=>r.status==='fulfilled'?r.value:[])])
 const filtered=scope.FlixFilters.filter(rows,p)
 // Keep provider-ranked matches for translated titles and actor searches.
 if(!p.get('genre')&&!p.get('platform')&&!p.get('year')&&!p.get('language')&&!p.get('country')&&!p.get('rating')){
  for(const row of rows)if(!filtered.includes(row)&&(!type||type==='all'||row.type===type)&&
    (row.source==='Apple'&&row.artist&&norm(row.artist).includes(norm(q))||norm(row.name).includes(norm(q))))filtered.push(row)
 }
 return {...paginate(filtered,p),source:remote.some(r=>r.status==='fulfilled')?'mixed':'local'}
}
async function request(u,local,signal){
 const route=u.pathname.slice(5),p=u.searchParams,id=Number(p.get('id')),type=p.get('type')
 if(route==='runtime'&&type==='series'&&p.has('season')&&p.has('episode')){
  const season=Number(p.get('season')),episode=Number(p.get('episode'))
  const episodesURL=new URL(u);episodesURL.pathname='/api/season';episodesURL.searchParams.delete('episode')
  const data=await request(episodesURL,local,signal)
  return {id,type,season,episode,runtime:data.episodes?.find(e=>e.number===episode)?.runtime||0}
 }
 const base=local(u)
 if(signal?.aborted)signal.throwIfAborted()
 const worker=scope.FLIX_TMDB_ENDPOINT||(browser&&'https://flix4day-tmdb.elhamlaouix1.workers.dev')
 if(worker&&id<TV&&['title','season','catalog','browse','popular','title-logo','runtime'].includes(route)){
  try{
   const data=await json(worker+u.pathname+u.search)
   if(p.get('platform')||!data.results||data.results.length||data.page>1)return data
  }catch{}
 }
 try{
  if((route==='title-logo'||route==='runtime')&&id>=TV){
   const detail=new URL(u);detail.pathname='/api/title'
   const x=await request(detail,local,signal)
   return x.error?x:{id,type,logo:x.logo||'',runtime:x.runtime||0,overview:x.overview||''}
  }
  if(route==='title'||route==='season'){
   if(id>=WIKI&&type==='movie')return (await films({pageids:id-WIKI}))[0]||base
   if(id>=APPLE&&type==='movie')return movie((await json(apple+'/lookup?id='+(id-APPLE))).results[0])
   if(type==='series'||route==='season'){
    const item=id>=TV?{id}:local(new URL('/api/title?type=series&id='+id,u.origin==='null'?'https://flix4day.com':u.origin))
    if(!item.error)return route==='season'?await episodes(item,+p.get('season')):await seriesDetail(item)
   }
  }
  if(['catalog','browse'].includes(route)){
   if(p.get('query')?.trim().length>=1&&!p.get('platform')){
    const all=new URL(u);all.searchParams.set('page','1')
    const first=local(all),rows=[...first.results]
    for(let i=2;i<=first.totalPages;i++){all.searchParams.set('page',i);rows.push(...local(all).results)}
    return await search(p,rows)
   }
   const region=p.get('region')
   if((type||p.get('tab'))==='series'&&p.get('sort')==='newest'&&/^[A-Z]{2}$/.test(region)&&!p.get('platform')&&!p.get('query')){
    const schedule=await json(maze+'/schedule?country='+region)
    const shows=unique(schedule.filter(e=>e.show?.name).map(e=>tv(e.show)))
    const params=new URLSearchParams(p);params.delete('sort')
    if(shows.length)return {...paginate(scope.FlixFilters.filter(shows,params),p),source:'TVmaze'}
   }
  }
 }catch(e){if(signal?.aborted)signal.throwIfAborted()}
 return base
}
const api={request,tv,movie,handles}
if(browser)window.FlixLive=api
else module.exports=api
})()
