const assert=require('node:assert/strict'),fs=require('fs')
const lookup=require('./catalog')(Object.fromEntries(['popular','catalog','browse','title','panel'].map(k=>[k,JSON.parse(fs.readFileSync('api/'+k+(k==='panel'?'.json':'.html')))])))
const get=path=>lookup(new URL('http://localhost/api/'+path))
const all=[1,2,3,4].flatMap(page=>get('catalog?page='+page).results)
assert.equal(new Set(all.map(x=>x.type+x.id)).size,85)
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
