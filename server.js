const http = require('http');

const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ROOT = __dirname;
const PORT = 8765;

// Offer credentials are held by the separate Worker, never by static files.
async function fetchUserOffers(req,res) {
  const worker=(await import('./offers-worker.mjs')).default
  const result=await worker.fetch(new Request('https://flix4day.com/offers',{headers:{Origin:'https://flix4day.com','User-Agent':req.headers['user-agent']||'Mozilla/5.0'}}),process.env)
  res.writeHead(result.status,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify({mode:'server',...(await result.json())}))
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.php': 'application/json; charset=utf-8', // panel-data.php etc served as JSON
};

// API mapping: pathname -> file in api/ directory
const API_MAP = {
  '/api/browse': 'browse.html',
  '/api/browse-options': 'browse-options.html',
  '/api/catalog': 'catalog.html',
  '/api/platforms': 'platforms.html',
  '/api/popular': 'popular.html',
  '/api/runtime': 'runtime.html',
  '/api/services': 'services.html',
  '/api/title': 'title.html',
  '/api/title-logo': 'title-logo.html',
  '/api/season': 'season-series.html',
};

function getApiResponse(pathname) {
  // Check exact match first
  if (API_MAP[pathname]) {
    return path.join(ROOT, 'api', API_MAP[pathname]);
  }
  // Try matching prefix
  for (const [prefix, file] of Object.entries(API_MAP)) {
    if (pathname.startsWith(prefix)) {
      return path.join(ROOT, 'api', file);
    }
  }
  return null;
}

const independent = require('./search-api.cjs')
const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  let pathname = decodeURIComponent(parsedUrl.pathname);
  console.log(`${req.method} ${pathname} ${req.headers.range || ''}`);
  
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
      'Access-Control-Max-Age': '86400',
    });
    res.end();
    return;
  }
  
  if (independent.handles(parsedUrl)) {
    independent.respond(parsedUrl).then(({status,body})=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'https://flix4day.com'})
      res.end(JSON.stringify(body))
    }).catch(()=>{res.writeHead(503);res.end('{}')})
    return
  }
  if(pathname.startsWith('/api/') && !path.extname(pathname)){
    const file=API_MAP[pathname]
    if(!file){res.writeHead(404);res.end('{}');return}
    res.writeHead(200,{'Content-Type':'application/json'})
    fs.createReadStream(path.join(ROOT,'api',file)).pipe(res)
    return
  }

  // Handle PHP files
  if (pathname.endsWith('.php')) {
    // offers.php: list -> user's offer feed, status -> completion check
    if (pathname === '/offers.php') {
      const action = parsedUrl.searchParams.get('action');
      if (action === 'list') {
        fetchUserOffers(req, res);
        return;
      }
      if (action === 'status') {
        // Offer completion status (placeholder — wire to your postback later)
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ completed: false }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ mode: 'server', offers: [] }));
      return;
    }
    // verify-locker.php: locker verification (placeholder)
    if (pathname === '/verify-locker.php') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ verified: false }));
      return;
    }
    // Serve local PHP files (panel-data.php, watch-order.php, etc.)
    const file = path.join(ROOT, pathname);
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(content);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Not found' }));
    return;
  }
  
  // Default to index.html for root
  if (pathname === '/') {
    pathname = '/index.html';
  }
  
  // Serve static files
  const filePath = path.join(ROOT, pathname);
  
  // Prevent directory traversal
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;
    
    if (range && ext.match(/\.(mp4|webm|m4v|ogg)$/)) {
      // Support HTTP Range requests for video streaming
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = end - start + 1;
      const stream = fs.createReadStream(filePath, { start, end });
      
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType,
      });
      stream.pipe(res);
    } else {
      const content = fs.readFileSync(filePath);
      res.writeHead(200, { 
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Content-Length': fileSize,
      });
      res.end(content);
    }
  } else {
    // Try adding .html extension
    const htmlPath = filePath + '.html';
    if (fs.existsSync(htmlPath)) {
      const content = fs.readFileSync(htmlPath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(content);
    } else {
      res.writeHead(404);
      res.end('Not Found');
    }
  }
});

server.listen(PORT, () => {
  console.log(`Flix4day server running at http://localhost:${PORT}`);
  console.log(`Serving from: ${ROOT}`);
});
