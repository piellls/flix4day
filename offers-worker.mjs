// Set OFFER_API_KEY as an encrypted Worker secret.
export default {async fetch(req,env){
 const origin=req.headers.get('Origin')
 if(!['https://flix4day.com','https://www.flix4day.com'].includes(origin)||req.method!=='GET'||new URL(req.url).pathname!=='/offers')return new Response(null,{status:403})
 const send=(offers,status=200)=>Response.json({offers},{status,headers:{'Access-Control-Allow-Origin':origin,'Cache-Control':'private,no-store','Vary':'Origin'}})
 if(!env.OFFER_API_KEY)return send([],503)
 try{
  const url=new URL('https://dtvpp42hfuyb2.cloudfront.net/public/offers/feed.php')
  url.search=new URLSearchParams({user_id:'199180',api_key:env.OFFER_API_KEY,s1:'',s2:''})
  const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(7500),headers:{Accept:'application/json','User-Agent':req.headers.get('User-Agent')||'Mozilla/5.0'}})
  if(!res.ok)return send([],502)
  const data=await res.json(),offers=[]
  for(const row of Array.isArray(data)?data:data.offers||[]){
   let link
   try{link=new URL(row.url)}catch{continue}
   const name=String(row.name||row.anchor||row.title||'').trim().slice(0,140)
   const detail=String(row.detail||row.conversion||row.description||row.anchor||'').slice(0,220)
   if(!name||link.protocol!=='https:'||link.username||link.password||offers.some(o=>o.url===link.href)||(name+detail+link.href).includes(env.OFFER_API_KEY))continue
   offers.push({name,detail,url:link.href})
   if(offers.length===2)break
  }
  return send(offers)
 }catch{return send([],502)}
}}
