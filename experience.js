(()=>{
const $=s=>document.querySelector(s)
const params=new URLSearchParams(location.search)
const config=fetch('./player-sources.json').then(r=>r.json()).catch(()=>({}))
window.flixHasMedia=async(item,episode)=>{
 const data=await config
 const show=data.series?.[item.id]
 const season=show?.seasons?.[episode?.season??item.defaultSeason??1]
 const entry=item.type==='series'?season?.episodes?.[episode?.number||1]:data.movies?.[item.id]
 return !!(show?.enabled!==false&&season?.enabled!==false&&entry?.enabled!==false&&entry?.sources?.some(s=>s.enabled!==false&&/^(https:\/\/|\/(?!\/))/.test(s.url)))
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
document.addEventListener('cinema:detail-ready',async({detail:item})=>{
 const play=$('#detail-play')
 if(!play)return
 const hasSource=await window.flixHasMedia(item)
 play.replaceChildren(document.createTextNode('▶ Play'))
 const status=$('#watch-action-status')
 if(status){
  status.textContent=hasSource?'':params.get('preview')==='ended'?'Intro finished · Full video unavailable. ':'Intro only · Full video unavailable. '
  if(item.sourceUrl&&/^https:\/\/(en\.wikipedia\.org|www\.tvmaze\.com|(?:tv|itunes)\.apple\.com)\//.test(item.sourceUrl)){
   const link=document.createElement('a');link.href=item.sourceUrl;link.textContent='View on '+item.source+' ↗';link.target='_blank';link.rel='noopener noreferrer';status.append(link)
  }
 }
 const meta=$('meta[name="description"]');if(meta&&item.overview)meta.content=item.overview.slice(0,155)
})
})()
