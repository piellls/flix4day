// Optional Cloudflare Worker. Store TMDB_TOKEN only as a Worker secret.
const genres={28:'Action',12:'Adventure',16:'Animation',35:'Comedy',80:'Crime',99:'Documentary',18:'Drama',10751:'Family',14:'Fantasy',36:'History',27:'Horror',10402:'Music',9648:'Mystery',10749:'Romance',878:'Sci-Fi',10770:'TV Movie',53:'Thriller',10752:'War',37:'Western',10759:'Action & Adventure',10765:'Sci-Fi & Fantasy',10768:'War & Politics',10763:'News',10764:'Reality',10767:'Talk',10766:'Soap',10762:'Kids'}
const providers={netflix:8,'prime-video':9,'disney-plus':337,'apple-tv':350,hulu:15,'hbo-max':1899,peacock:386,'paramount-plus':531,crunchyroll:283,mubi:11,tubi:73,'pluto-tv':300}
const img=(path,w=342)=>path?'https://image.tmdb.org/t/p/w'+w+path:''
function item(x,kind){
 const date=x.release_date||x.first_air_date||''
 const gs=(x.genre_ids||x.genres?.map(g=>g.id)||[]).map(id=>genres[id]).filter(Boolean)
 return {id:x.id,type:(x.media_type||kind)==='tv'?'series':'movie',name:x.title||x.name,genres:gs,genre:gs[0],date,year:date.slice(0,4),poster:img(x.poster_path),backdrop:img(x.backdrop_path,1280),rating:x.vote_average,popularity:x.popularity,voteCount:x.vote_count,overview:x.overview,language:x.original_language}
}
export default {async fetch(req,env){
 const u=new URL(req.url),p=u.searchParams,g=k=>p.get(k),route=u.pathname.slice(5)
 const origin=req.headers.get('Origin')
 const respond=(d,status=200)=>Response.json(d,{status,headers:{'Access-Control-Allow-Origin':origin||'https://flix4day.com','Vary':'Origin','Cache-Control':status===200?'public,max-age=600':'no-store'}})
 if(origin&&!['https://flix4day.com','https://www.flix4day.com'].includes(origin))return new Response('Forbidden',{status:403})
 if(req.method!=='GET'||!/^\/api\/(health|catalog|browse|popular|title|title-logo|runtime|season)$/.test(u.pathname))return respond({},404)
 if(!env.TMDB_TOKEN)return respond({error:'Missing catalog connection'},503)
 const id=Number(g('id')),kind=(g('type')||g('tab'))==='series'||route==='season'?'tv':'movie'
 async function call(path,args){
  const r=await fetch('https://api.themoviedb.org/3/'+path+'?'+new URLSearchParams(args),{headers:{Authorization:'Bearer '+env.TMDB_TOKEN},cf:{cacheEverything:true,cacheTtl:600}})
  if(!r.ok)throw Error()
  return r.json()
 }
 try{
  if(route==='health'){
   await call('configuration',{})
   return respond({ready:true})
  }
  const providers = new Map(Object.entries({
   netflix:'8|1796','prime-video':'9|119|2100','apple-tv':'350','disney-plus':'337',
   hulu:'15',hbo:'1899|384','hbo-max':'1899|384',tubi:'73','paramount-plus':'531',
   peacock:'386|387',crunchyroll:'283',mubi:'11','pluto-tv':'300'
  }))
  const provider = providers.get(g('platform'))
  if (['catalog','browse'].includes(route) && provider && !g('query')?.trim()) {
   const page = Math.min(500, Math.max(1, parseInt(g('page')) || 1))
   const region = g('region') || 'US'
   const date = kind==='tv' ? 'first_air_date' : 'primary_release_date'
   const options = {page,watch_region:/^[A-Z]{2}$/.test(region)?region:'US',with_watch_providers:provider,include_adult:false,sort_by:'popularity.desc'}
   const sort = g('sort')
   if(sort==='newest'){
    options.sort_by=date+'.desc'
    options[date+'.lte']=new Date().toISOString().slice(0,10)
   }
   if(sort==='rating'||sort==='hidden'){
    options.sort_by='vote_average.desc'
    options['vote_count.gte']=sort==='hidden'?15:150
   }
   if(sort==='hidden')options['vote_count.lte']=300
   if(/^[0-9]{4}$/.test(g('year')))options[kind==='tv'?'first_air_date_year':'primary_release_year']=g('year')
   const data=await call('discover/'+kind,options)
   const results=data.results.filter(x=>!x.adult&&x.poster_path).map(x=>item(x,kind))
   const totalPages=Math.min(500,data.total_pages)
   return respond({page,totalPages,totalResults:data.total_results,results,hasMore:page<totalPages,source:'tmdb'})
  }
  if(g('query')?.trim()){
   const page=Math.min(500,Math.max(1,Math.floor(+g('page')||1)))
   const mode=(g('type')||g('tab')||'all')==='all'?'multi':kind
   const query=g('query').trim().slice(0,140)
   const d=await call('search/'+mode,{query,page,include_adult:false})
   const totalPages=Math.min(500,d.total_pages)
   const results=d.results.filter(x=>!x.adult&&(!x.media_type||['movie','tv'].includes(x.media_type))).map(x=>item(x,kind))
   return respond({results,page,totalPages,totalResults:d.total_results,hasMore:page<totalPages,source:'tmdb'})
  }
  if(['title','title-logo','runtime','season'].includes(route)){
   if(!Number.isSafeInteger(id)||id<=0)return respond({},400)
   if(route==='season'){
    const season=Number(g('season'));if(!Number.isInteger(season)||season<0)return respond({},400)
    const data=await call('tv/'+id+'/season/'+season,{})
    return respond({id,season,episodes:data.episodes.map(e=>({season,number:e.episode_number,name:e.name,runtime:e.runtime,airDate:e.air_date,overview:e.overview,still:img(e.still_path,500)}))})
   }
   const x=await call(kind+'/'+id,{append_to_response:'credits,videos,images,similar',include_image_language:'en,null'})
   const seasonList=(x.seasons||[]).filter(s=>s.season_number>0).map(s=>({number:s.season_number,name:s.name,poster:img(s.poster_path)}))
   const studios = new Map([
    ['Marvel Studios','marvel-studios'], ['Netflix','netflix'], ['Pixar','pixar'],
    ['Warner Bros. Pictures','warner-bros-pictures'], ['Columbia Pictures','columbia-pictures'],
    ['Walt Disney Pictures','walt-disney'], ['20th Century Studios','20th-century-studios'],
    ['20th Century Fox','20th-century-studios'], ['Universal Pictures','universal-pictures'],
    ['A24','a24'], ['Paramount Pictures','paramount-pictures'], ['Lionsgate','lionsgate'],
    ['DreamWorks Animation','dreamworks'], ['Toei Animation','toei-animation'],
    ['Prime Video','amazon-prime'], ['Amazon MGM Studios','amazon-prime'],
    ['Apple TV+','apple-tv'], ['HBO Max','hbo-max'], ['Hulu','hulu'], ['Crunchyroll','crunchyroll']
   ])
   const studio = [...(x.networks || []), ...(x.production_companies || [])].find(company=>studios.has(company.name))
   const clipId = studio && studios.get(studio.name)
   const introBrand = studio && {id:clipId,name:studio.name,clip:'/intros/'+clipId+'.mp4'}
   return respond({...item(x,kind),introBrand,source:'tmdb',runtime:x.runtime||x.episode_run_time?.[0],logo:img(x.images?.logos?.[0]?.file_path,500),seasonList,seasons:seasonList.length,defaultSeason:seasonList[0]?.number,trailer:x.videos?.results?.find(v=>v.official&&v.site==='YouTube'&&v.type==='Trailer')?.key,cast:(x.credits?.cast||[]).slice(0,20).map(c=>({name:c.name,character:c.character,profile:img(c.profile_path,185)})),similar:(x.similar?.results||[]).map(y=>item(y,kind))})
  }
  const sort=g('sort'),page=Math.min(500,Math.max(1,+g('page')||1)),args={page,include_adult:false}
  const date=kind==='tv'?'first_air_date':'primary_release_date'
  let path='discover/'+kind
  args.sort_by=({rating:'vote_average.desc',newest:date+'.desc',votes:'vote_count.desc',oldest:date+'.asc',az:kind==='movie'?'title.asc':'name.asc',upcoming:date+'.asc'})[sort]||'popularity.desc'
  const today=new Date().toISOString().slice(0,10)
  if(sort==='rating')args['vote_count.gte']=200
  if(sort==='newest'||sort==='playing')args[date+'.lte']=today
  if(sort==='playing')args[date+'.gte']=new Date(Date.now()-45*86400000).toISOString().slice(0,10)
  if(sort==='upcoming')args[date+'.gte']=new Date(Date.now()+86400000).toISOString().slice(0,10)
  if(g('year'))args[date+'_year']=g('year')
  if(g('country'))args.with_origin_country=g('country')
  if(g('language'))args.with_original_language=g('language')
  if(g('rating'))args['vote_average.gte']=g('rating')
  if(g('genre'))args.with_genres=Object.keys(genres).find(k=>genres[k]===g('genre'))||''
  if(g('platform')){
   const provider=providers[g('platform')]||g('platform').match(/^tmdb-(\d+)$/)?.[1]
   if(!provider)return respond({},400)
   args.with_watch_providers=provider;args.watch_region=/^[A-Z]{2}$/.test(g('region'))?g('region'):'US'
  }
  if(sort==='trending'&&!g('platform')&&!g('genre'))path='trending/'+kind+'/'+(g('section')==='top-trending'?'day':'week')
  if(route==='popular')path='trending/all/day'
  const d=await call(path,args),top=g('section')==='top-trending'
  const results=d.results.filter(x=>!x.adult&&x.media_type!=='person').map(x=>item(x,kind)).slice(0,top?10:20)
  return respond({results,page,source:'tmdb',totalPages:top?1:d.total_pages,totalResults:top?results.length:d.total_results,hasMore:!top&&page<d.total_pages})
 }catch{return respond({error:'Catalog unavailable'},502)}
}}
