(()=>{
'use strict'
const $=s=>document.querySelector(s),form=$('#filters'),grid=$('#results'),p=new URLSearchParams(location.search)
const key='42night-my-list-v2',id=x=>x.type+':'+x.id,more=$('#more'),feature=$('#featured')
const input=n=>form.elements.namedItem(n)
const add=(name,opts)=>opts.forEach(([v,label])=>input(name).add(new Option(label,v)))
add('year',Array.from({length:new Date().getFullYear()-1886},(_,i)=>[new Date().getFullYear()+2-i,new Date().getFullYear()+2-i]))
for(const [name,values] of Object.entries({country:'US MA GB FR JP KR IN TR DE NL HU ES IT CA AU EG BR CN MX',language:'en ar fr ja ko hi tr de nl hu es it pt zh'})){
 const names=new Intl.DisplayNames(['en'],{type:name==='country'?'region':'language'})
 add(name,values.split(' ').map(v=>[v,names.of(v)]))
}
async function updateServices(){
 if(window.FLIX_TMDB_ENDPOINT)return
 const counts=await (await fetch('/api/collections')).json()
 const type=input('type').value
 const select=input('platform'),current=select.value
 const slug=Object.keys(FlixFilters.providers).find(k=>'tmdb-'+FlixFilters.providers[k]===current)||current
 const labels={'disney-plus':'Disney+','hbo-max':'HBO Max','prime-video':'Prime Video','paramount-plus':'Paramount+'}
 select.replaceChildren(new Option('All services',''))
 for(const [key,n] of Object.entries(counts)){
  if((!type||type==='all'||n[type])||key===slug)select.add(new Option(labels[key]||key[0].toUpperCase()+key.slice(1),key))
 }
 if([...select.options].some(o=>o.value===slug))select.value=slug
}
const initialPlatform=p.get('platform')
if(initialPlatform&&/^tmdb-\d+$/.test(initialPlatform))add('platform',[[initialPlatform,'Selected service']])
for(const el of form.elements)if(el.name&&p.has(el.name))el.value=p.get(el.name)
let section=p.get('section'),request=0,controller,timer
const saved=()=>{try{const a=JSON.parse(localStorage.getItem(key));return Array.isArray(a)?a:[]}catch{return []}}
const count=()=>{if($('#saved-nav-count'))$('#saved-nav-count').textContent=saved().length}
const url=x=>'/watch.html?'+new URLSearchParams({type:x.type,id:x.id,from:location.pathname+location.search})
function highlight(x){
 feature.hidden=!x
 if(!x)return
 feature.href=url(x)
 feature.querySelector('img').src=x.backdrop||x.poster||'brand-mark.svg'
 window.flixWordmark(feature.querySelector('h2'),x)
 feature.querySelector('p').textContent=x.overview||[x.genre,x.year].filter(Boolean).join(' · ')
}
function card(x){
 const node=$('#card').content.cloneNode(true)
 const a=node.querySelector('a'),img=node.querySelector('img'),btn=node.querySelector('button')
 const play=document.createElement('a')
 play.href=url(x)+'&trailer=1'
 play.className='card-opening';play.textContent=x.trailer?'▶ Play trailer':'Details →';if(!x.trailer)play.href=url(x);play.setAttribute('aria-label',(x.trailer?'Play trailer for ':'Details for ')+x.name)
 a.after(play)
 a.href=url(x);img.src=x.poster||x.backdrop||'brand-mark.svg'
 img.onerror=()=>{if(!img.dataset.retried){img.onerror=null;img.src='brand-mark.svg'}}
 node.querySelector('strong').textContent=x.name
 node.querySelector('small').textContent=[x.year,x.genre,x.rating?'★ '+Number(x.rating).toFixed(1):''].filter(Boolean).join('  ·  ')
 const sync=()=>{const on=saved().some(y=>id(y)===id(x));btn.textContent=on?'✓':'+';btn.setAttribute('aria-label',(on?'Remove ':'Save ')+x.name);btn.setAttribute('aria-pressed',on)}
 sync()
 btn.onclick=()=>{
  const old=saved(),next=old.some(y=>id(y)===id(x))?old.filter(y=>id(y)!==id(x)):[x,...old]
  try{localStorage.setItem(key,JSON.stringify(next));sync();count();if(section==='saved')refresh()}catch{$('#total').textContent='Storage is full. Remove a saved title first.'}
 }
 grid.append(node)
}
async function refresh(page=1){
 const version=++request,params=new URLSearchParams(new FormData(form))
 for(const [k,v] of [...params])if(!v)params.delete(k)
 if(section)params.set('section',section)
 if(p.has('region'))params.set('region',p.get('region'))
 if(location.protocol!=='file:')history.replaceState(null,'','?'+params)
 params.set('page',page)
 controller?.abort();controller=new AbortController()
 if(page===1){
  grid.replaceChildren();highlight(null)
  for(let i=0;i<6;i++){const stub=document.createElement('div');stub.className='loading-poster';stub.setAttribute('aria-hidden','true');grid.append(stub)}
 }
 grid.setAttribute('aria-busy','true')
 more.hidden=true;$('#total').textContent='Finding titles…'
 const list=section==='saved'
 $('#heading').textContent=list?'My List':section==='top-trending'?'Top 10 Today':input('type').selectedOptions[0]?.textContent||'Discover'
 try{
 const data=list?null:await (await fetch('/api/browse?'+params,{signal:controller.signal})).json()
 if(version!==request)return
 const rows=list?FlixFilters.filter(saved(),params):data.results
 const n=list?rows.length:data.totalResults
 $('#total').textContent=n?n+' title'+(n===1?'':'s')+(data?.source==='local'?' · Local selection':''):'No matches. Try another filter or reset.'
 $('#context').textContent=params.get('platform')&&data?.source!=='tmdb'?'Editorial picks only. Availability varies by country.':data?.source==='TVmaze'?'Today on TV · TVmaze':''
 if(page===1){grid.replaceChildren();highlight(rows[0])}
 grid.removeAttribute('aria-busy')
 rows.forEach(card)
 more.hidden=list||!data.hasMore;more.textContent='Load more';more.onclick=()=>refresh(page+1)
 }catch(e){if(version===request){if(page===1)grid.replaceChildren();grid.removeAttribute('aria-busy');$('#total').textContent='Could not load titles.';more.hidden=false;more.textContent='Retry';more.onclick=()=>refresh(page)}}
}
form.oninput=e=>{clearTimeout(timer);if(section==='top-trending')section='';controller?.abort();timer=setTimeout(()=>refresh(),e.target.name==='query'?350:0)}
form.onsubmit=e=>{e.preventDefault();clearTimeout(timer);refresh()}
form.onreset=()=>{clearTimeout(timer);section='';p.delete('region');setTimeout(()=>refresh(),0)}
$('#header-search-link').onclick=e=>{e.preventDefault();input('query').focus()}
window.addEventListener('storage',e=>{if(e.key===key){count();refresh()}})
if('IntersectionObserver'in window)new IntersectionObserver(es=>{if(es[0].isIntersecting&&!more.hidden&&more.textContent==='Load more')more.click()},{rootMargin:'200px'}).observe(more)
updateServices().catch(()=>{})
input('type').addEventListener('change',()=>{input('platform').value='';updateServices().catch(()=>{})})
form.addEventListener('reset',()=>setTimeout(()=>updateServices().catch(()=>{}),0))
count();refresh()
})()
