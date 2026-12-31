#!/usr/bin/env node
/* ローカル確認用: 静的ファイルと /api/rakuten を配信します。 node scripts/dev-server.js [port] */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const handler = require('../api/rakuten.js');
const root = path.join(__dirname, '..');
const port = Number(process.argv[2] || process.env.PORT || 3000);
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/api/rakuten') return handler(req, res);
  let p = path.normalize(path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end('not found'); }
  res.setHeader('Content-Type', mime[path.extname(p)] || 'application/octet-stream');
  fs.createReadStream(p).pipe(res);
}).listen(port, () => console.log('http://localhost:' + port));
