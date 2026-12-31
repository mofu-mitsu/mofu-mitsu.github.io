#!/usr/bin/env node
/* テスト用: 楽天APIに似た形式のダミー応答を返します(実在の商品ではありません)。
 * RAKUTEN_API_ENDPOINT=http://localhost:8788/ichiba で api/rakuten.js から呼べます。 */
'use strict';
const http = require('http');
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost'); const kw = u.searchParams.get('keyword') || '';
  const zero = /ゼロ件/.test(kw);
  const items = zero ? [] : [1, 2, 3, 4].map((i) => ({
    itemName: 'ダミー商品' + i + ' ' + kw, itemPrice: 1000 * i + 480, shopName: 'ダミーショップ' + i,
    itemUrl: 'https://item.rakuten.co.jp/dummy/' + i + '/', affiliateUrl: u.searchParams.get('affiliateId') ? 'https://hb.afl.rakuten.co.jp/dummy/' + i : '',
    mediumImageUrls: [{ imageUrl: 'http://thumbnail.image.rakuten.co.jp/dummy/' + i + '.jpg?_ex=128x128' }],
    reviewCount: i * 10, reviewAverage: 4.2
  }));
  res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ count: items.length, Items: items }));
}).listen(Number(process.argv[2] || 8788), () => console.log('fake rakuten on ' + (process.argv[2] || 8788)));
