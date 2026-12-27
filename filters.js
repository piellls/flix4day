(function(){
const providers={netflix:8,'prime-video':9,'disney-plus':337,'apple-tv':350,hulu:15,'hbo-max':1899,peacock:386,'paramount-plus':531,crunchyroll:283,mubi:11,tubi:73,'pluto-tv':300}
function filter(rows,p,upcoming=new Set(),today=new Date().toISOString().slice(0,10)){
 const norm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
 const get=k=>p.get(k),type=get('type')||get('tab'),sort=get('sort'),genre=norm(get('genre')),q=norm(get('query'))
 const platform=get('platform'),slug=Object.keys(providers).find(k=>platform==='tmdb-'+providers[k])||platform
 const recent=new Date(Date.parse(today)-45*864e5).toISOString().slice(0,10)
 const match=rows.filter(x=>
  (!type||type==='all'||x.type===type)&&(!q||norm([x.name,x.originalName,...(x.cast||[]).map(a=>a.name)].join(' ')).includes(q))&&
  (!genre||genre==='all'||x.genres?.some(g=>norm(g)===genre))&&
  (!get('year')||x.year==get('year'))&&(+x.rating||0)>=Number(get('rating')||0)&&
  (!get('language')||x.language===get('language'))&&(!get('country')||x.country===get('country'))&&
  (!slug||x.collections?.includes(slug))&&
  (sort!=='upcoming'||(x.date?x.date>today:upcoming.has(x.type+':'+x.id)))&&
  (sort!=='playing'||(x.date>=recent&&x.date<=today))&&
  (sort!=='newest'||(x.date&&x.date<=today)))
 const score=x=>Math.log1p(x.popularity||0)+Math.log1p(x.voteCount||0)*.25+4/(1+Math.abs(Date.parse(today)-Date.parse(x.date||'1900-01-01'))/2592000000)
 const ordered=match.sort((a,b)=>{
  if(q){const d=Number(norm(b.name)===q)-Number(norm(a.name)===q);if(d)return d}
  switch(sort){
   case 'rating':return b.rating-a.rating
   case 'trending':return score(b)-score(a)
   case 'newest':case 'playing':return String(b.date).localeCompare(a.date)
   case 'upcoming':case 'oldest':return String(a.date).localeCompare(b.date)
   case 'az':return a.name.localeCompare(b.name)
   case 'votes':return b.voteCount-a.voteCount
   case 'hidden':return (b.rating||0)/(1+Math.log1p(b.popularity||0))-(a.rating||0)/(1+Math.log1p(a.popularity||0))
   default:return (b.popularity||0)-(a.popularity||0)
  }
 })
 return get('section')==='top-trending'?ordered.slice(0,10):ordered
}
if(typeof module!=='undefined')module.exports={filter,providers}
else window.FlixFilters={filter,providers}
})()
