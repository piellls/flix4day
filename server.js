const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ROOT = __dirname;
const PORT = 8765;

// Live botoflix.com API (for proxying dynamic requests)
const LIVE_HOST = 'botoflix.com';
const LIVE_IP = '198.54.120.160';

// User's custom offer feed (CPAGrip / affise-style)
const OFFER_FEED_URL = 'https://dtvpp42hfuyb2.cloudfront.net/public/offers/feed.php?user_id=199180&api_key=784b49bd7b4108039d10fac0f90cc372&s1=&s2=';

// Generic proxy to live botoflix.com (used for /api/* and any dynamic endpoint)
function proxyToLive(req, res, pathname, search) {
  const options = {
    hostname: LIVE_IP,
    port: 443,
    path: `${pathname}${search}`,
    method: req.method,
    headers: {
      ...req.headers,
      host: LIVE_HOST,
      referer: `https://${LIVE_HOST}/`,
      origin: `https://${LIVE_HOST}`,
    },
    rejectUnauthorized: false,
    servername: LIVE_HOST,
  };
  delete options.headers['content-length'];

  const proxyReq = https.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, {
      'Content-Type': proxyRes.headers['content-type'] || 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    });
    proxyRes.pipe(res);
  });

  proxyReq.on('error', (err) => {
    console.error('Proxy error:', err.message);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Upstream unavailable' }));
  });

  if (req.method === 'POST') {
    req.pipe(proxyReq);
  } else {
    proxyReq.end();
  }
}

// Fetch offers from the user's feed and transform to access.js format
function fetchUserOffers(req, res) {
  const feedUrl = new URL(OFFER_FEED_URL);
  // Pass through optional sub-params if present in the request
  const s1 = (req.url.match(/[?&]s1=([^&]*)/) || [])[1];
  const s2 = (req.url.match(/[?&]s2=([^&]*)/) || [])[1];
  if (s1) feedUrl.searchParams.set('s1', s1);
  if (s2) feedUrl.searchParams.set('s2', s2);

  const options = {
    hostname: feedUrl.hostname,
    port: 443,
    path: feedUrl.pathname + feedUrl.search,
    method: 'GET',
    headers: {
      'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0',
      'Accept': 'application/json',
    },
  };

  const proxyReq = https.request(options, (proxyRes) => {
    let body = '';
    proxyRes.on('data', (chunk) => { body += chunk; });
    proxyRes.on('end', () => {
      try {
        const raw = JSON.parse(body);
        // The feed returns an array of offers
        // Transform each offer to the shape access.js expects:
        // { name, url, detail }
        const offers = (Array.isArray(raw) ? raw : []).map((o) => ({
          name: o.name || o.anchor || 'Offer',
          url: o.url || '#',
          detail: o.anchor || o.conversion || o.name || '',
        }));
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(JSON.stringify({ mode: 'server', offers }));
      } catch (err) {
        console.error('Offers feed parse error:', err.message);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ mode: 'server', offers: [] }));
      }
    });
  });

  proxyReq.on('error', (err) => {
    console.error('Offers feed error:', err.message);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ mode: 'server', offers: [] }));
  });

  proxyReq.end();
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
  
  // Handle API requests - PROXY to live botoflix.com for dynamic data
  if (pathname.startsWith('/api/')) {
    proxyToLive(req, res, pathname, parsedUrl.search);
    return;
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
