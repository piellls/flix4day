const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const data=Object.fromEntries(fs.readdirSync('api').map(f=>[f.split('.')[0],JSON.parse(fs.readFileSync('api/'+f))]))
const lookup=require('./catalog')(data)
const items=[1,2,3,4].flatMap(page=>lookup(new URL('https://flix4day.com/api/catalog?page='+page)).results)
const code=new vm.Script(fs.readFileSync('intro.js','utf8'))
const html=fs.readFileSync('intro.html','utf8')
let clips=0
async function check(item,media=false){
 const {type,id,name:title}=item,params=new URLSearchParams({type,id,title})
 if(type==='series'){params.set('season',2);params.set('episode',3)}
 const elements={},dest=[]
 function querySelector(key){
  if(key.startsWith('#'))assert(html.includes('id="'+key.slice(1)+'"'),key)
  return elements[key]??={style:{},events:{},setAttribute(){},removeAttribute(){},load(){},pause(){},async play(){},addEventListener(e,f){this.events[e]=f}}
 }
 const location={search:'?'+params,origin:'https://flix4day.com',replace:x=>dest.push(new URL(x,location.origin))}
 const context={window:{location,addEventListener(){},flixHasMedia:async()=>media},document:{querySelector,addEventListener(){}},URL,URLSearchParams,performance,setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){}}
 code.runInNewContext(context)
 await Promise.resolve()
 const video=querySelector('#intro-video')
 if(video.src){
  const path='.'+video.src.split('?')[0]
  assert.equal(fs.readFileSync(path).toString('ascii',4,8),'ftyp')
  clips++
  video.events.ended()
 }else assert.equal(querySelector('#intro-fallback').hidden,false)
 querySelector('#skip-opening').events.click()
 assert.equal(dest.length,1)
 assert.equal(dest[0].pathname,media?'/player.html':'/watch.html')
 for(const k of ['type','id','season','episode'])assert.equal(dest[0].searchParams.get(k),params.get(k))
}
;(async()=>{
 for(const item of items)await check(item)
 console.log(items.length,'intro routes checked,',clips,'local videos,',items.length-clips,'branded openings')
 await check(items[0],true)
})()
