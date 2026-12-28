const assert=require('node:assert/strict'),fs=require('fs')
const lookup=require('./catalog')(Object.fromEntries(['popular','catalog','browse','title','panel','editorial','extra'].map(k=>[k,JSON.parse(fs.readFileSync('api/'+k+(['panel','extra','editorial'].includes(k)?'.json':'.html')))])))
const get=path=>lookup(new URL('http://localhost/api/'+path))
const all=Array.from({length:get('catalog').totalPages},(_,i)=>i+1).flatMap(page=>get('catalog?page='+page).results)
assert.equal(new Set(all.map(x=>x.type+x.id)).size,110)
for(const x of all)assert.equal(get('title?type='+x.type+'&id='+x.id).name,x.name)
for(const t of ['series','movie']){
 const list=get('browse?type='+t).results
 assert(list.length&&list.every(x=>x.type===t))
}
assert(get('catalog?query=avengers').results[0].name.includes('Avengers'))
assert.equal(get('catalog?query=xyz123456').totalResults,0)
assert(get('catalog?genre=Action').results.every(x=>x.genres.includes('Action')))
const rated=get('catalog?sort=rating').results
assert(rated.every((x,i)=>!i||x.rating<=rated[i-1].rating))
console.log('Catalog tests passed')
for(const query of ['Batman','Breaking Bad','Titanic','One Piece','The Walking Dead'])assert(get('catalog?query='+query).totalResults,query)
for(const q of ['language=ja','country=FR','year=1997','rating=8','platform=netflix','platform=tmdb-8','platform=disney-plus','platform=prime-video'])assert(get('browse?'+q).totalResults,q)
assert.equal(get('browse?sort=trending&type=movie&section=top-trending').results.length,10)
assert.notDeepEqual(get('browse?sort=trending').results,get('browse?sort=popular').results)
assert(get('browse?sort=rating&rating=8').results.every(x=>x.rating>=8))
assert(get('browse?language=ja').results.every(x=>x.language==='ja'))
assert.equal(get('browse?type=movie&query=Breaking%20Bad').totalResults,0)
console.log('Filters, provider collections and top ten passed')
for(const query of ['Inception','Harry Potter']){
 const hits=get('browse?type=movie&query='+encodeURIComponent(query)).results
 assert(hits.some(x=>x.name.startsWith(query)))
}
const logoPaths=new Set()
for(const item of all){
 const {logo}=get('title-logo?type='+item.type+'&id='+item.id)
 if(!logo)continue
 assert(!logoPaths.has(logo),item.name)
 logoPaths.add(logo)
 if(logo.startsWith('/assets/'))assert(fs.existsSync('.'+logo))
 else assert.equal(logo,'https://images.metahub.space/logo/medium/'+item.imdbId+'/img')
}
for(const x of require('./api/panel.json').popularNow){
 assert(get('title-logo?type='+x.type+'&id='+x.id).logo,x.name)
}
console.log(logoPaths.size,'unique logo paths, entire homepage carousel mapped')
const coverage=get('collections')
for(const [platform,counts] of Object.entries(coverage)){
 for(const type of ['series','movie']){
  const n=get('browse?type='+type+'&platform='+platform).totalResults
  assert.equal(counts[type],n)
  assert.equal(n,get('browse?type='+type+'&platform=tmdb-'+require('./filters').providers[platform]).totalResults)
 }
}
const features=get('features')
assert(Object.keys(features).length>=28)
for(const id of Object.values(features))assert.match(id,/^[a-zA-Z0-9_-]{11}$/)
assert.deepEqual(get('browse?query=Leonardo%20DiCaprio').results.map(x=>x.id).sort(),[27205,597])
console.log(Object.keys(features).length,'trailer IDs and',Object.keys(coverage).length,'nonempty collections checked')
