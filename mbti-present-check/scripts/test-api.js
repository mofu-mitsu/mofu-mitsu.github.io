#!/usr/bin/env node
/* api/rakuten.js の簡易テスト(ネットワーク不要)。 node scripts/test-api.js */
'use strict';
const assert = require('assert');
const handler = require('../api/rakuten.js');
function call(url, env) {
  Object.keys(process.env).filter((k) => k.startsWith('RAKUTEN_')).forEach((k) => delete process.env[k]);
  Object.assign(process.env, env || {});
  return new Promise((resolve) => {
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { resolve({ status: this.statusCode, body: JSON.parse(b), headers: this.headers }); } };
    handler({ method: 'GET', url, headers: { host: 'example.test' } }, res);
  });
}
(async () => {
  let r = await call('/api/rakuten?keyword=test');
  assert.strictEqual(r.status, 200); assert.strictEqual(r.body.ok, false); assert.strictEqual(r.body.reason, 'not_configured'); assert.deepStrictEqual(r.body.items, []);
  const env = { RAKUTEN_APPLICATION_ID: 'x', RAKUTEN_ACCESS_KEY: 'y' };
  r = await call('/api/rakuten', env); assert.strictEqual(r.status, 400);
  const seen = [];
  global.fetch = async (u, o) => { seen.push({ u, o }); return { ok: true, json: async () => ({ Items: [{ itemName: 'A', itemPrice: 1200, shopName: 'S', itemUrl: 'https://item.rakuten.co.jp/a/', mediumImageUrls: ['http://img/x.jpg?_ex=128x128'], reviewCount: 3, reviewAverage: 4.5 }, { itemName: 'bad', itemUrl: 'javascript:alert(1)' }] }) }; };
  r = await call('/api/rakuten?keyword=' + encodeURIComponent('香水') + '&minPrice=1000&maxPrice=3000&hits=99', Object.assign({ RAKUTEN_AFFILIATE_ID: 'aff' }, env));
  assert.strictEqual(r.body.ok, true); assert.strictEqual(r.body.items.length, 1); assert.strictEqual(r.body.items[0].image, 'https://img/x.jpg?_ex=300x300');
  assert.ok(/minPrice=1000/.test(seen[0].u) && /maxPrice=3000/.test(seen[0].u) && /affiliateId=aff/.test(seen[0].u) && /hits=6/.test(seen[0].u));
  assert.ok(!JSON.stringify(r.body).includes('"y"'));
  global.fetch = async () => ({ ok: false, status: 429, json: async () => ({}) });
  r = await call('/api/rakuten?keyword=a', env); assert.strictEqual(r.status, 200); assert.strictEqual(r.body.ok, false); assert.strictEqual(r.body.reason, 'upstream_429');
  global.fetch = async () => { throw new Error('net'); };
  r = await call('/api/rakuten?keyword=a', env); assert.strictEqual(r.body.reason, 'fetch_failed');
  global.fetch = async () => ({ ok: true, json: async () => ({ Items: [] }) });
  r = await call('/api/rakuten?keyword=a', env); assert.strictEqual(r.body.ok, false); assert.strictEqual(r.body.reason, 'no_items');
  console.log('api tests passed');
})().catch((e) => { console.error(e); process.exit(1); });
