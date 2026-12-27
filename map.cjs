const fs=require('fs'),data=Object.fromEntries(fs.readdirSync('api').map(f=>[f.split('.')[0],JSON.parse(fs.readFileSync('api/'+f))]))
const lookup=require('./catalog')(data)
const paths=['','browse.html','services.html','credits.html','about.html','privacy.html','contact.html']
for(let i=1;;i++){
 const result=lookup(new URL('https://www.flix4day.com/api/catalog?page='+i))
 for(const x of result.results)paths.push('watch.html?type='+x.type+'&amp;id='+x.id)
 if(!result.hasMore)break
}
fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+paths.map(p=>'<url><loc>https://www.flix4day.com/'+p+'</loc></url>').join('\n')+'\n</urlset>\n')
