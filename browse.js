(()=>{
const $=s=>document.querySelector(s),form=$('#filters'),grid=$('#results'),p=new URLSearchParams(location.search)
const key='42night-my-list-v2',id=x=>x.type+':'+x.id
let saved=[]
try{saved=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
const count=()=>$('#saved-nav-count').textContent=saved.length
if($('#saved-nav-count'))count()
for(const input of form.elements)if(input.name&&p.has(input.name))input.value=p.get(input.name)
let request=0
async function refresh(page=1){
 const version=++request, params=new URLSearchParams(new FormData(form))
 if(p.get('section')==='saved')params.set('section','saved')
 history.replaceState(null,'','?'+params)
 params.set('page',page)
 if(page===1)grid.replaceChildren()
 $('#more').hidden=true
 const list=params.get('section')==='saved'
 $('#heading').textContent=list?'My List':form.elements.type.selectedOptions[0].textContent
 try{
 const data=await (await fetch('/api/browse?'+params)).json()
 if(version!==request)return
 const rows=list?saved.filter(x=>(!params.get('type')||x.type===params.get('type'))&&(!params.get('genre')||x.genres?.includes(params.get('genre')))&&x.name.toLowerCase().includes(params.get('query').toLowerCase())):data.results
 $('#total').textContent=(list?rows.length:data.totalResults)+' titles'
 for(const x of rows){
 const node=$('#card').content.cloneNode(true)
 const a=node.querySelector('a'),img=node.querySelector('img'),btn=node.querySelector('button')
 a.href='/watch.html?'+new URLSearchParams({type:x.type,id:x.id,from:location.pathname+location.search})
 img.src=x.poster||x.backdrop
 node.querySelector('strong').textContent=x.name
 node.querySelector('small').textContent=[x.year,x.genre,x.rating?'★ '+Number(x.rating).toFixed(1):''].filter(Boolean).join('  ·  ')
 const sync=()=>{const on=saved.some(y=>id(y)===id(x));btn.textContent=on?'✓':'+';btn.setAttribute('aria-label',(on?'Remove ':'Save ')+x.name);btn.setAttribute('aria-pressed',on)}
 sync()
 btn.onclick=()=>{saved=saved.some(y=>id(y)===id(x))?saved.filter(y=>id(y)!==id(x)):[x,...saved];localStorage.setItem(key,JSON.stringify(saved));sync();count();if(list)refresh()}
 grid.append(node)
 }
 $('#more').hidden=list||!data.hasMore
 $('#more').onclick=()=>refresh(page+1)
 }catch{$('#total').textContent='Catalog unavailable. Reload to retry.'}
}
form.oninput=()=>refresh()
form.onsubmit=e=>{e.preventDefault();refresh()}
form.onreset=()=>setTimeout(()=>refresh(),0)
$('#header-search-link').onclick=e=>{e.preventDefault();form.elements.query.focus()}
refresh()
})()
