/**
 * 【現在は未使用】将来、独自のVercelへ移す場合のためのプロキシです。
 * 現在のGitHub Pages構成では、assets/app.js が既存のおやつマッチング側の
 * 検索窓口(https://oyatsu-matching.vercel.app/api/rakuten/search)を使います。
 *
 * Vercel Serverless Function: GET /api/rakuten
 * 楽天市場 商品検索API(Ichiba Item Search)への薄いプロキシです。
 * キー類はブラウザに出さず、環境変数だけから読みます。値をコードに書かないでください。
 *
 * 環境変数:
 *   RAKUTEN_APPLICATION_ID  (必須) アプリケーションID
 *   RAKUTEN_ACCESS_KEY      (必須) アクセスキー
 *   RAKUTEN_AFFILIATE_ID    (任意) アフィリエイトID。設定すると affiliateUrl が返ります
 *   RAKUTEN_API_ENDPOINT    (任意) エンドポイントを差し替える場合
 *   RAKUTEN_ALLOWED_ORIGIN  (任意) 楽天側に登録したサイトURL(Referer/Origin用)。未設定ならリクエストのホストを使います
 *
 * クエリ: keyword(必須, 60文字まで), minPrice, maxPrice, hits(1〜12, 既定6)
 * 返り値: { ok, source, reason?, fetchedAt, items:[{name,price,shop,image,url,reviewCount,reviewAverage,affiliate}] }
 * 未設定・失敗・0件でも 200 で ok:false / items:[] を返し、画面側がモックへフォールバックします。
 */
'use strict';

const DEFAULT_ENDPOINT = 'https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20220601';

function sendJson(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.end(JSON.stringify(body));
}

function toInt(v, min, max) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  const i = Math.floor(n);
  if (i < min || i > max) return null;
  return i;
}

function normalize(raw) {
  // formatVersion=2 は平坦な配列、旧形式は { Item: {...} } 配列。どちらも受け付けます。
  const list = Array.isArray(raw && raw.Items) ? raw.Items : [];
  return list.map((entry) => {
    const it = entry && entry.Item ? entry.Item : entry || {};
    const imgs = it.mediumImageUrls || [];
    let image = imgs[0] && (typeof imgs[0] === 'string' ? imgs[0] : imgs[0].imageUrl);
    if (image) image = String(image).replace(/^http:\/\//, 'https://').replace(/\?_ex=\d+x\d+$/, '?_ex=300x300');
    const aff = it.affiliateUrl ? String(it.affiliateUrl) : '';
    return {
      name: String(it.itemName || '').slice(0, 120),
      price: Number(it.itemPrice) || null,
      shop: String(it.shopName || ''),
      image: image || '',
      url: aff || String(it.itemUrl || ''),
      reviewCount: Number.isFinite(Number(it.reviewCount)) ? Number(it.reviewCount) : null,
      reviewAverage: Number.isFinite(Number(it.reviewAverage)) ? Number(it.reviewAverage) : null,
      affiliate: Boolean(aff)
    };
  }).filter((x) => x.name && x.url && /^https:\/\//.test(x.url));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { ok: false, reason: 'method_not_allowed', items: [] });

  const appId = process.env.RAKUTEN_APPLICATION_ID;
  const accessKey = process.env.RAKUTEN_ACCESS_KEY;
  const affiliateId = process.env.RAKUTEN_AFFILIATE_ID;
  if (!appId || !accessKey) {
    return sendJson(res, 200, { ok: false, source: 'none', reason: 'not_configured', items: [] });
  }

  const url = new URL(req.url, 'http://localhost');
  const keyword = (url.searchParams.get('keyword') || '').trim().slice(0, 60);
  if (!keyword) return sendJson(res, 400, { ok: false, reason: 'keyword_required', items: [] });
  const minPrice = toInt(url.searchParams.get('minPrice'), 1, 10000000);
  const maxPrice = toInt(url.searchParams.get('maxPrice'), 1, 10000000);
  const hits = toInt(url.searchParams.get('hits'), 1, 12) || 6;

  const q = new URLSearchParams({
    applicationId: appId,
    accessKey: accessKey,
    keyword: keyword,
    hits: String(hits),
    imageFlag: '1',
    availability: '1',
    sort: 'standard',
    formatVersion: '2'
  });
  if (minPrice) q.set('minPrice', String(minPrice));
  if (maxPrice) q.set('maxPrice', String(maxPrice));
  if (affiliateId) q.set('affiliateId', affiliateId);

  const host = req.headers && (req.headers['x-forwarded-host'] || req.headers.host);
  const origin = process.env.RAKUTEN_ALLOWED_ORIGIN || (host ? 'https://' + host : '');
  const headers = { Accept: 'application/json' };
  if (origin) { headers.Referer = origin + '/'; headers.Origin = origin; }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const r = await fetch((process.env.RAKUTEN_API_ENDPOINT || DEFAULT_ENDPOINT) + '?' + q.toString(), { headers, signal: ctrl.signal });
    if (!r.ok) {
      // 本文やキーはログ・応答に含めない
      return sendJson(res, 200, { ok: false, source: 'rakuten', reason: 'upstream_' + r.status, items: [] });
    }
    const data = await r.json();
    const items = normalize(data);
    return sendJson(
      res, 200,
      { ok: items.length > 0, source: 'rakuten', reason: items.length ? undefined : 'no_items', fetchedAt: new Date().toISOString(), items },
      items.length ? 'public, s-maxage=1800, stale-while-revalidate=3600' : 'no-store'
    );
  } catch (e) {
    return sendJson(res, 200, { ok: false, source: 'rakuten', reason: e && e.name === 'AbortError' ? 'timeout' : 'fetch_failed', items: [] });
  } finally {
    clearTimeout(timer);
  }
};

module.exports._normalize = normalize;
