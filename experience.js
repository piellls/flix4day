(()=>{
const $=s=>document.querySelector(s)
const params=new URLSearchParams(location.search)
window.flixLettering=(el,item)=>{
 const name=item.name||''
 const styles=[
  [/dune|inception|star wars|interstellar/i,'orbit'],
  [/potter|thrones|lord of the rings|odyssey|narnia|titanic/i,'epic'],
  [/spider-man|sonic|iron man|superman|avengers|marvel|batman|x-men/i,'action'],
  [/walking dead|exorcist|dexter|breaking bad/i,'noir'],
  [/simpsons|home alone|shrek|one piece|doraemon/i,'comic']
 ]
 el.dataset.lettering=styles.find(([pattern])=>pattern.test(name))?.[1]||({Fantasy:'epic',Animation:'comic',Action:'action',Crime:'noir','Sci-Fi':'orbit'}[item.genre]||'classic')
 el.classList.toggle('long-wordmark',name.length>24)
}
window.flixWordmark=(el,item)=>{
 el.textContent=item.name
 window.flixLettering(el,item)
 const token=el.dataset.mark=String(item.type)+':'+item.id
 if(!item.logo)return
 const img=new Image()
 img.className='title-wordmark'
 img.alt=item.name
 img.referrerPolicy='no-referrer'
 img.onload=()=>{if(img.naturalWidth&&el.dataset.mark===token&&el.textContent===item.name)el.replaceChildren(img)}
 img.src=item.logo
}
function historyUI(){
 const field=$('#title-search-input')||$('#search-box')
 if(!field)return
 const list=document.createElement('datalist');list.id='recent-searches';field.setAttribute('list',list.id);field.after(list)
 try{
  const key='flix4day.search.history',words=JSON.parse(localStorage.getItem(key)||'[]')
  const store=term=>{if(term?.trim())localStorage.setItem(key,JSON.stringify([...new Set([term.trim(),...words])].slice(0,8)))}
  if(params.get('q'))store(params.get('q'))
  field.form?.addEventListener('submit',()=>store(field.value))
  words.forEach(x=>list.append(new Option(x,x)))
  if(field.id==='title-search-input'&&words.length){
   const clear=document.createElement('button');clear.className='f4-clear';clear.textContent='Clear recent searches';clear.onclick=()=>{localStorage.removeItem(key);list.replaceChildren();clear.remove()};field.form.after(clear)
  }
 }catch{}
}
document.addEventListener('DOMContentLoaded',()=>{
 historyUI()
 document.querySelectorAll('a[href="./browse.html"]').forEach(a=>{
  const label=(a.getAttribute('aria-label')||a.textContent).trim()
  if(/^(movies|tv shows)$/i.test(label))a.href='./browse.html?type='+(/movies/i.test(label)?'movie':'series')
 })
 const region=$('#f4-region')
 if(region){
  region.value=localStorage.getItem('flix4day.region')||'GLOBAL'
  region.onchange=()=>{localStorage.setItem('flix4day.region',region.value);location.reload()}
 }
 const status=$('#provider-result-kicker')
 if(status&&!window.FLIX_TMDB_ENDPOINT)status.textContent='EDITORIAL COLLECTION'
 const path=location.pathname.split('/').pop()
 if(path==='watch.html'&&params.has('id')){
  const tag=document.createElement('link');tag.rel='canonical';tag.href='https://flix4day.com/watch.html?'+new URLSearchParams({type:params.get('type'),id:params.get('id')});document.head.append(tag)
 }
})
document.addEventListener('cinema:detail-ready',({detail:item})=>{
 if(location.pathname.endsWith('/watch.html')&&!item.pending){
  window.olloflixContinueWatching?.record({...item,season:Number(params.get('season')||item.defaultSeason||1),episode:Number(params.get('episode')||1)})
 }
 const play=$('#detail-play')
 if(!play)return
 play.replaceChildren(document.createTextNode(item.trailer?'▶ Play trailer':'Find trailer ↗'))
 const status=$('#watch-action-status')
 if(status){
  status.textContent='Flix4Day does not host films. '
  if(item.sourceUrl&&/^https:\/\/(en\.wikipedia\.org|www\.tvmaze\.com|(?:tv|itunes)\.apple\.com)\//.test(item.sourceUrl)){
   const link=document.createElement('a');link.href=item.sourceUrl;link.textContent='View on '+item.source+' ↗';link.target='_blank';link.rel='noopener noreferrer';status.append(link)
  }
 }
 if(location.pathname.endsWith('/watch.html')){
  document.title=[item.name,item.year&&'('+item.year+')','— Flix4Day'].filter(Boolean).join(' ')
  const schema=document.getElementById('f4-schema')||document.createElement('script')
  schema.id='f4-schema';schema.type='application/ld+json'
  schema.textContent=JSON.stringify({'@context':'https://schema.org','@type':item.type==='movie'?'Movie':'TVSeries',name:item.name,description:item.overview||undefined,image:item.poster||undefined,genre:item.genres,datePublished:item.date||undefined,actor:(item.cast||[]).slice(0,12).map(x=>({'@type':'Person',name:x.name}))})
  document.head.append(schema)
  for(const [property,value] of Object.entries({'og:title':document.title,'og:description':item.overview,'og:image':item.backdrop||item.poster,'og:url':$('link[rel="canonical"]')?.href})){
   if(!value)continue
   const tag=$(`meta[property="${property}"]`)||document.createElement('meta')
   tag.setAttribute('property',property);tag.content=value;document.head.append(tag)
  }
 }
 const meta=$('meta[name="description"]');if(meta&&item.overview)meta.content=item.overview.slice(0,155)
})
})()
