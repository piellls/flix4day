(function(){
const key=x=>x.type+':'+x.id
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
function build(data){
 const {popular,browse,catalog,title,panel}=data
 const rows=new Map()
 for(const x of [...browse.results,...catalog.results,...popular.results,...popular.featuredMovies,...panel.popularNow,...title.similar,...(data.extra||[]),title]){
  if(x.id && x.name) rows.set(key(x),{...rows.get(key(x)),...x})
 }
 for(const [key,item] of rows)Object.assign(item,data.editorial?.[key])
 const all=[...rows.values()], upcoming=new Set(browse.results.map(key))
 return function lookup(url){
  const p=url.searchParams,get=k=>p.get(k), type=get('type')||get('tab'),route=url.pathname.slice(5)
  if(['runtime','title','title-logo','season'].includes(route)){
   const x=rows.get((type||'movie')+':'+get('id'))
   if(route==='season')return {id:+get('id'),season:+get('season'),episodes:[]}
   if(!x)return {error:'This title is unavailable in the local catalog.'}
   if(route==='title-logo')return {logo:x.logo||'',overview:x.overview||''}
   if(route==='runtime')return {runtime:x.runtime||0,id:x.id,type:x.type}
   return {cast:[],crew:[],similar:all.filter(y=>y.type===x.type&&y.id!==x.id&&y.genres?.some(g=>x.genres?.includes(g))).slice(0,12),...x}
  }
  if(route==='features')return Object.fromEntries(all.filter(x=>x.trailer).map(x=>[key(x),x.trailer]))
  if(route==='collections'){
   const list={}
   for(const item of all)for(const slug of item.collections||[]){
    const counts=list[slug]??={movie:0,series:0}
    counts[item.type]++
   }
   return list
  }
  if(!['catalog','browse'].includes(route))return data[route]
  const {filter}=typeof module!=='undefined'?require('./filters'):window.FlixFilters
  const results=filter(all,p,upcoming)
  const page=Math.max(1,Number(get('page'))||1),size=24,n=results.length
  return {source:'local',page,totalPages:Math.ceil(n/size),totalResults:n,accessibleResults:n,hasMore:page*size<n,results:results.slice((page-1)*size,page*size)}
 }
}
if(typeof module!=='undefined'){module.exports=build;return}
const art=new Set(["dGMb0iSnNp7UMAHkKX63Kh6AJvy.png","ggTGX5lMwzoSbm2WmlAFBK0EQdO.png","heDwFJx51IiBSJtjA1JYcWOXy7M.png","e9qFk5zrKZaB2IbbOI9N0W77vlh.svg","po0uFYwWNByHQzHLCVJ6FetkN4M.jpg","nTzvTiyS1rPOMLSwwMUTMefzp0u.jpg","3XlBUAntxrZNEnM0FzuwoAVrmnv.jpg","cYQvXNPZLow73lhspVQ7CYlT3Mi.jpg","un5fEbM3dDqe4V5i0z7VjKX6kmA.jpg","7wxoJmFd8NCkE3cgpuXpO9XQtT0.jpg","Ab0xvjvnZIbqKUItfX08jf1qH17.jpg","w2xDGa1252imRPgCbiY48AbkRBn.jpg","mvq0BxiAkkoYo1lLJ5rS6rssqll.jpg","t5x49EhdIzWTn6VKZt94IFxYZd1.jpg","rI9VPEw13XlVZzhOcLXt3Tiweyx.jpg","3yBbNsYEvhpC5IFTOie4muljvsI.jpg","wOXCi4Kp3c2YkvPPIonTlsjkMfP.jpg","8zJ7pMb4puV9ocJlrG0Y1yBD4y4.jpg","z5zZDTUQxcB1f0aJDlfFbLPTiFI.jpg","xUWf5xX0AnZgAnYXAMk03zTbsef.jpg","hflmFzOxsxxBrHifrGfMiohqJEw.jpg","kxQiIJ4gVcD3K6o14MJ72p5yRcE.jpg","j1dTMP1Q9Uwb0OJq7WG0lui9IGS.jpg","c4U96GrPRfnNrS01mBtqnocvlLJ.jpg","s4v0UX1anfXm0UvloLsTTJ4v222.jpg","AaV1YIdWKnjAIAOe8UUKBFm327v.jpg","5lTZyuBTNOfawsfPT8Q0cIg6qAF.jpg","gRpWVmb5biD2nkBLy9rxnhSvupk.jpg","wG2VyZvBjXwuZUvqK00UcUNIpCG.jpg","bVH15dCOu7C0Z6nOWWyUVBIkB6e.jpg","wM4LLukeBIfhjn7LcVP6VIced4p.jpg","fRGxZuo7jJUWQsVg9PREb98Aclp.jpg","9LOiFmgn4UHuqNaPfXjXy58YSni.jpg","3kps0wiGFMRVkSXxbebbAUeWrN3.jpg","vEfc6KRianTgAw66NXxNtHX0zap.jpg","er1S5nJyDSkmy7i2KkPMBjbwK8x.jpg","jJ3SrQoGsCa6xMfbfgB19OazGwX.jpg","5tjugOHNlHX3JHew207GG044nsJ.jpg","bVGHSe47W6oCQL1Q88pvRAet51A.jpg","cU6bUvTPChu5zI1xSII8eo4tnFE.jpg","hzEDpvrYkhSzNhT6Y51JoHMUUjV.jpg","wskGUSDuoqMthGykScl1ivROk8M.jpg","aKmWWZYCmMR5vyW2rAxeECgxsBU.jpg","rfe521QoAHqZteElMuI0PSOQEIb.jpg","1ntePsIqeklfmrQJqZPncCydsqY.jpg","b8m1SMVRT6GgKwXfmPQ8i2Cm9xN.jpg","7MPeSTZk4xF7271i9coWyVbqfYZ.jpg","hhQT0TySg3LXCE8BEPpfPJ5zJA2.jpg","9yYJleNiTZYsdFkHh9pV1EK3DhO.jpg","6tTC2ooNo2KMgjosWCPfTOSOevE.jpg","g1bEboMx1a8JCg1jXeDCh24RtgW.jpg","iL5eGI9ctHdUOV4yG6dyGKctSEX.jpg","9P4IIMYY3HifqeruZq0ZZ9g7YUi.jpg","5lWIYxYEqWi8j3ZloxXntw3ImBo.jpg","subj7knTn4DeS6KS7qI66EQKe9i.jpg","6aDkKXC4dfyLzrtjGFhZcr174yF.jpg","y9Xa7GOcQZ00sOozjRgD6pMN2pq.jpg","7s1ysyCATVEiDGLCRLWuC74U7K9.jpg","k0BY5D4Ya6NHhsvNYMmaabpvUtS.jpg","j5jCctDZAN1uV0NJGnikQ9O38kr.jpg","eEHzyly6Vzl82KOWr0IMK96QvvQ.jpg","vrx9KIwXm7nxz49Fs9iTjPgxq7A.jpg","o8lwVSOsDpSrnxPi3C10lx1bPj3.jpg","sb6YO8QwlJYJZCYroVWV0psNmXL.jpg","uCWVDfnITA1vemQ3WlPAafg4F5n.jpg","ncQ8D4j8GSuL9CzncLEXnhHDxHy.jpg","xA6AM5MvEkieZKlv1Tn3sN23I7i.jpg","hHL4pwGzYS4njLpXhIjfc9skAQJ.jpg","rjZyftXMGmrMMxvbULQpacqhkSi.jpg","rxQjuLpnvve3nuDOeWSqhKTdSTj.jpg","5XVXXqwh4hTQuumWzALn3R3Yf89.jpg","qqDsryavx9rwSMhDAxW6OC7oNQg.jpg","zshhuioZaH8S5ZKdMcojzWi1ntl.jpg","ewtzT2ZMIX2DNyGUUkHLn36fjgF.jpg","cCx2OghLj9KN73oyRZe92i2p3Ih.jpg","oKcMbVn0NJTNzQt0ClKKvVXkm60.jpg","7ZvcfWA5O5ULiupbHZtGGEPwnpI.jpg","vyp240KypKNXPbimx3vgUsJvYTj.jpg","adZKicRealrYLH3iuXclnqUqX1O.jpg","a0oY5BiS6ubJv3Mxh83XH8S4fH7.jpg","5qHNjhtjMD4YWH3UP0rm4tKwxCL.jpg","mgfu3w09c3NlG3KQtluw6kwC6ri.jpg","tzQeiYsq9CJIzGSN2nsmez68TM6.jpg","v20RLWst39klatsqUgSrwHxhwee.jpg","gmM9kCBzMeSGmkVXJGAkm25i9pe.jpg","fDewj8W4KUYiattX7DZQWXfdNjB.jpg","qMFtMWlYVtFVyBoBhX5IoA5sN5a.jpg","tOodupCDElZitKwOy7NkmQaltDc.jpg","4TpgnS6l8YUXSne9Av9nda6mjxY.jpg","f7PevpEeBqwzACPhoZ8K3ktrKvE.jpg","a8a9U00KL2JJkkekzhNnueIGKKF.jpg","vecvTm7SimizluJkyIwBxeLbvRm.jpg","6jtwNOLKy0LdsRAKwZqgYMAfd5n.jpg","3bOGNsHlrswhyW79uvIHH1V43JI.jpg","piQGdoIQOF3C1EI5cbYZLAW1gfj.jpg","cQJJ24S5gAIC21ewye4Zu1oJsIi.jpg","bpynXAyo75U5c3nkPHAEGv37OXK.jpg","3sgnSfNT27Bx5O5ukr7B26mhEQq.jpg","8Y4oJ5iUs3hgPcDB3SIEmsNYjZk.jpg","3bhkrj58Vtu7enYsRolD1fZdja1.jpg","d43fvHQsIMa4kpyhKXw0haEJIvI.jpg","7QPeVsr9rcFU9Gl90yg0gTOTpVv.jpg","7WsyChQLEftFiDOVTGkv3hFpyyt.jpg","1XS1oqL89opfnbLl8WnZY1O1uJx.jpg","f0YBuh4hyiAheXhh4JnJWoKi9g5.jpg","crBfxNvvsQV3rATX12EuX4W9ECo.jpg","onSD9UXfJwrMXWhq7UY7hGF2S1h.jpg","w82vKEoYNZ9SxYxvccxO85CnZKE.jpg","xCw13j9i3AERa7J8ARQfrKiqxoe.jpg","jtDv3lCnST0fZRvdYFwR5CVwK2x.jpg","9ZN1P32SHviL3SV51qLivxycvcx.jpg","kWZ7RkvFqxjgmSzveIF4NwOG9qW.jpg","5rhTDKUhPYvpdQIijFIs5VoWsON.jpg","r7vmZjiyZw9rpJMQJdXpjgiCOk9.jpg","3DSrNTHvf7Kiaz6yCqx1665pm9T.jpg","Al7DMUp8bqUN4JwXVNxfJYyv5cH.jpg","wPfMtuCyACsDMMSw4YACpmVWhC0.jpg","a8tI2Pgff5ipaFZpUHXyqH1wE88.jpg","ppd84D2i9W8jXmsyInGyihiSyqz.jpg","6WBeq4fCfn7AN0o21W9qNcRF2l9.jpg","o4GbbZfhi6ZIjUkhmQLMUpOCAND.jpg","pHNhUwSXuDQ9jPZOCb8SgJaQZsc.jpg","g7HLi8pEZR43E7wEXrJiAk8QzHx.jpg","alpf5v4UqSFawPmG9RX03Or4BDk.jpg","73tLeWhmuXxpLvAIkhvy94h5HQ.jpg","dV5pY8VvYSdSh34rzo2C0wPe6RW.jpg","VYnnyA2hyxi3VUPgCA71mMtt69.jpg","6izwz7rsy95ARzTR3poZ8H6c5pp.jpg","uOOtwVbSr4QDjAGIifLDwpb2Pdl.jpg","mWN6knIVJ2o7eGwSm7mOgSCwNUc.jpg","nyvXVcPnHEwVmqCdzjjCsu1jqhm.jpg","4ssDuvEDkSArWEdyBl2X5EHvYKU.jpg","tYfijzolzgoMOtegh1Y7j2Enorg.jpg","sv1xJUazXeYqALzczSZ3O6nkH75.jpg","zqhAvZvEQ51ocWegraztkwAEucN.jpg","o1qMU0ZB5XDX8IXJFFu3AkhOqjh.jpg","gZr9x7N980CwcOrTYyY90Y8vokf.jpg","8q6BvFQuKM1Rud4E9NQDaMGy9EL.jpg","8XwmMjwiQ91Rm0eU4AcxyFA3XUZ.jpg","qGFuvcXqQdXS5ZNblDlVTOmK6mq.jpg","9icDiP3TCTade5zGO6BizxaIp1o.jpg","nf5qaSEvyYSNeFH0YhSs5EsBLX9.jpg","hPcDQQWsJpHGSFFlyVQ5G4Of355.jpg","tbIUBGZcOz7MSeIr9KDeCbZBgJ7.jpg","RYMX2wcKCBAr24UyPD7xwmjaTn.jpg","hmd2tEtjolLWpNLCTvXS2PO5VCi.jpg","vBQ7wks68OhJKlb3RnXSl2yXBXK.jpg","ng3cMtxYKt1OSQYqFlnKWnVsqNO.jpg","uSvET5YUvHNDIeoCpErrbSmasFb.jpg","uZUtoVChBGhNj9OfrM2LYpwBm8E.jpg","mT6VFzwGPddwGjWGxzNOy4JVL8.jpg","9qA9JEwEKbnkLuy03uPiRUpdHZ.jpg","xlutnD8qZkrZmaDVyzIRCJlrUPp.jpg","v1tRXZ4JtD2Iv6fjkPvT4GiwslV.jpg","jzPwsojjFStf5lR5Nm07w2hH56G.jpg","360qdtu2hLnqMu8SVHMywn420w1.jpg","uuitWHpJwxD1wruFl2nZHIb4UGN.jpg","n6LIjlzlTFbowOik0EghVJUTysA.jpg","eifGNCSDuxJeS1loAXil5bIGgvC.jpg","lv3OlrXyTNg4Dz0JrtopOmMziNs.jpg","ceBi43r8lBssQ59hFqWxzN1tJ0s.jpg","tHhxWxge06goXU6ZQH1hj7vK8Hd.jpg","tf0CUEynk6GfmrlHIQKQ5mfFP5P.jpg","mT6d5XJRvJ4ap16ONsFqXYXeE5V.jpg","bfn54AAMuh47IFqeoco0jgeVH1a.jpg","3WZXLIvgxsz2S9DcGEgsg4mYa5l.jpg","y13WOeZ2rz2Ezpws0RJ0I8sQpG4.jpg","jsMslDmt9Epo7Psq1JQph6Wukm3.jpg","mt0xss9osb4EfjZEGoSMJ8KqY3W.jpg","y4fGncqELtnvRQuwSpuH8LncZqU.jpg","6UFLqNmlHZMYeYWq3dyGEBbJIUf.jpg","ixcfyK7it6FjRM36Te4OdblAq4X.jpg","vMKcxhnR9ZLpJZLADFsFA7D6TP8.jpg","bRDAc4GogyS9ci3ow7UnInOcriN.jpg","onTSipZ8R3bliBdKfPtsDuHTdlL.jpg","dS7WNjAy8kD3Ad096IlpmKFxzN5.jpg","DuNa7LRXtUKaokpMUYTQX77lE7.jpg","hqcexYHbiTBfDIdDWxrxPtVndBX.jpg","ill90rr3SaA27xZBwHvFLeLMzSa.jpg","bRwnj8WEKBCvmfeUNOukJPwB43K.jpg","r2J02Z2OpNTctfOSN1Ydgii51I3.jpg","9wNdTWthGpTZZaOBKlO07pK77pU.jpg","7dFZJ2ZJJdcmkp05B9NWlqTJ5tq.jpg","jEE1mxDSEhTOK3E7U5jKldXAzY5.jpg","2Wmmu1MkqxJ48J7aySET9EKEjXz.jpg","fszzCq8FHAw0Z5aTu9EuRtcpDuP.jpg","97i9sKA8VQT5o0HWd7K69lgxx4L.jpg","rAGiXaUfPzY7CDEyNKUofk3Kw2e.jpg","o2Oyi3boT100bY5kCP4MBiTeetO.jpg","y4MBh0EjBlMuOzv9axM4qJlmhzz.jpg","1g0dhYtq4irTY1GPXvft6k4YLjm.jpg","5ffVOGY3x3Sn3jovzvycJeizpks.jpg","bjiS5ipwxb9JFy3XRRN4OAilSeX.jpg","h90ZGL00jrbCIwRoQJ86xN8Wdov.jpg","fWVSwgjpT2D78VUh6X8UBd2rorW.jpg","rpP29aOKpHy1FhX8OZQdUICEs2j.jpg","9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg","thX8Rs7nfgmPHfCgjoFuRovy49l.jpg","14SLpyaZRyld83ERrxbjvD73D6Q.jpg","qujVFLAlBnPU9mZElV4NZgL8iXT.jpg","ao3ZbLVoLQ5phPeQpgJNrVYBMQv.jpg","p1oXgtJ0q0wAcEp3tHA5DpiynxL.jpg","1N4o5PmmqhlVDrcdJ2RlCFWbLGX.jpg","mCeqj456ZX9ylpdgOfUAdffF8xM.jpg","yvirUYrva23IudARHn3mMGVxWqM.jpg"])
document.addEventListener('error',e=>{
 const img=e.target
 if(!(img instanceof HTMLImageElement)||img.dataset.retried)return
 const url=new URL(img.src,location.href)
 const local=(url.pathname.startsWith('/t/p/w154/')||art.has(url.pathname.split('/').pop()))?'/assets/tmdb'+url.pathname:null
 if(url.hostname==='image.tmdb.org'&&local){
  e.stopImmediatePropagation();img.dataset.retried='1';img.removeAttribute('srcset');img.src=local
 }
},true)
const native=window.fetch.bind(window)
let ready
window.fetch=async function(input,opts={}){
 const u=new URL(input.url||input,location.href)
 if(u.origin!==location.origin||!window.FlixLive.handles(u))return native(input,opts)
 if(u.pathname==='/panel-data.json')return native('/api/panel.json',opts)
 if(!/^\/api\/[a-z-]+$/.test(u.pathname))return native(input,opts)
 const route=u.pathname.slice(5)
 if(['services','platforms'].includes(route))return native(u.pathname+'.html',opts)
 if(!ready)ready=Promise.all(['popular','catalog','browse','title','panel','editorial','extra'].map(async k=>[k,await (await native('/api/'+k+(['editorial','panel','extra'].includes(k)?'.json':'.html')+'?v=f4-27b')).json()])).then(entries=>build(Object.fromEntries(entries))).catch(e=>{ready=null;throw e})
 const local=await ready.catch(()=>build({popular:{results:[],featuredMovies:[]},browse:{results:[]},catalog:{results:[]},panel:{popularNow:[]},title:{similar:[]}}))
 opts.signal?.throwIfAborted()
 const result=await window.FlixLive.request(u,local,opts.signal)
 opts.signal?.throwIfAborted()
 return Response.json(result||{error:'Unavailable'},{status:result?.error?404:200})
}
})()
