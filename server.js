const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ROOT = __dirname;
const PORT = Number(process.env.PORT)||8765;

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
  '.json': 'application/json; charset=utf-8', // panel-data.json etc served as JSON
};

const lookup=require('./catalog')(Object.fromEntries(['popular','catalog','browse','title','panel','extra','editorial','services','platforms'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(ROOT,'api',k+(['panel','extra','editorial'].includes(k)?'.json':'.html'))))])));
const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  let pathname;
  try { pathname=decodeURIComponent(parsedUrl.pathname); if(pathname.includes('\0'))throw Error() } catch {res.writeHead(400);return res.end()}
  console.log(`${req.method} ${pathname} ${req.headers.range || ''}`);
  
  if(/^\/api\/[a-z-]+$/.test(pathname)){
    const result=lookup(parsedUrl);
    res.writeHead(result?200:404,{'Content-Type':'application/json'});
    return res.end(JSON.stringify(result||{error:'Unknown endpoint'}));
  }
  // Handle panel-data.json
  if (pathname === '/panel-data.json') {
    const file = path.join(ROOT, 'panel-data.json');
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(content);
      return;
    }
  }
  
  // Default to index.html for root
  if (pathname === '/') {
    pathname = '/index.html';
  }
  
  // Serve static files
  const filePath = path.join(ROOT, pathname);
  
  // Prevent directory traversal
  if (!filePath.startsWith(ROOT+path.sep)) {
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
  console.log(`Flix4Day server running at http://localhost:${PORT}`);
  console.log(`Serving from: ${ROOT}`);
});
