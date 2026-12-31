#!/usr/bin/env node
/**
 * 静的ページ生成: types/*.html(16タイプ)、sitemap.xml、robots.txt を作り、
 * index.html の SEO ブロックとタイプ一覧リンクを書き換えます。
 *
 * 使い方:   node scripts/build.js
 * ドメイン: site.config.json の siteUrl を書き換えて再実行(または SITE_URL=https://example.jp node scripts/build.js)
 * 依存パッケージなし。Vercelに置くだけなら実行は不要です(生成済みファイルを同梱しています)。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const D = require('../assets/data.js');

const root = path.join(__dirname, '..');
const cfgPath = path.join(root, 'site.config.json');
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const SITE = String(process.env.SITE_URL || cfg.siteUrl).replace(/\/+$/, '');
if (process.env.SITE_URL && process.env.SITE_URL !== cfg.siteUrl) {
  cfg.siteUrl = SITE; fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');
}
const SITE_NAME = 'MBTIプレゼント診断';
const OG = SITE + '/assets/og.svg';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = (n) => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + D.ICONS[n] + '</svg>';
const rk = (kw) => 'https://search.rakuten.co.jp/search/mall/' + encodeURIComponent(kw) + '/';

function seoBlock(o) {
  return [
    '<title>' + esc(o.title) + '</title>',
    '<meta name="description" content="' + esc(o.desc) + '">',
    '<link rel="canonical" href="' + esc(o.url) + '">',
    '<meta property="og:type" content="' + (o.type || 'website') + '">',
    '<meta property="og:site_name" content="' + SITE_NAME + '">',
    '<meta property="og:title" content="' + esc(o.title) + '">',
    '<meta property="og:description" content="' + esc(o.desc) + '">',
    '<meta property="og:url" content="' + esc(o.url) + '">',
    '<meta property="og:image" content="' + esc(OG) + '">',
    '<meta name="twitter:card" content="summary_large_image">'
  ].join('\n');
}

const brand = (base) => '<a class="brand" href="' + base + 'index.html"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + D.ICONS.gift + '</svg>' + SITE_NAME + '</a>';
const disclaimer =
  '<p>本サイトは公式のMBTI®診断ではなく、The Myers-Briggs Company とは関係ありません。MBTIは同社の登録商標です。性格の傾向は決めつけではなく、選ぶときのヒントです。</p>' +
  '<p>本サイトには、楽天アフィリエイト等の広告(PR)を含む場合があります。商品の価格・在庫は取得時点の情報で、変更されている場合があります。</p>';

function typePage(t) {
  const low = t.c.toLowerCase();
  const url = SITE + '/types/' + low + '.html';
  const title = t.c + '(' + t.n + ')へのプレゼントの選び方|' + SITE_NAME;
  const desc = t.c + '(' + t.n + ')の傾向と、喜ばれやすい・避けたいプレゼントのポイントを解説。香水、スイーツ、文房具、もふもふなど8ジャンルのおすすめの方向と探し方をまとめました。';
  const genres = D.GENRES.map((g, i) =>
    '<li>' + icon(g.id) + '<div><strong>' + esc(g.name) + '</strong><br>' + esc(t.g[i][0]) +
    '<br><a class="s" href="' + rk(t.g[i][1]) + '" target="_blank" rel="noopener noreferrer nofollow">「' + esc(t.g[i][1]) + '」を楽天で探す</a></div></li>').join('\n');
  const others = D.TYPES.filter((x) => x.c !== t.c).map((x) => '<li><a href="' + x.c.toLowerCase() + '.html">' + x.c + '</a></li>').join('');
  const q = (m) => '../index.html?t=' + low + '&amp;m=' + m;
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${seoBlock({ title, desc, url, type: 'article' })}
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../assets/style.css">
</head>
<body>
<header class="site"><div class="wrap">${brand('../')}<nav><a href="../index.html#types-list">16タイプ一覧</a></nav></div></header>
<main class="wrap page">
  <p class="crumbs"><a href="../index.html">トップ</a> &gt; ${t.c}</p>
  <h1>${t.c}(${esc(t.n)})へのプレゼントの選び方</h1>
  <p class="lead">${esc(t.t)}</p>
  <p class="note">※ 公式のMBTI®診断ではありません。性格の傾向は決めつけではなく、目安として読んでください。</p>

  <div class="two">
    <div><h3 class="tag-good">喜ばれやすいポイント</h3><ul>${t.like.map((x) => '<li>' + esc(x) + '</li>').join('')}</ul></div>
    <div><h3 class="tag-bad">避けたいポイント</h3><ul>${t.avoid.map((x) => '<li>' + esc(x) + '</li>').join('')}</ul></div>
  </div>

  <div class="cta">
    <p style="margin:0 0 10px"><strong>予算や用途に合わせて、商品アイデアを見てみませんか?</strong></p>
    <div class="row" style="margin-top:0">
      <a class="btn primary" href="${q('gift')}#result">${t.c}のあの人へのプレゼントを見る</a>
      <a class="btn" href="${q('self')}#result">${t.c}の自分用を見る</a>
      <a class="btn" href="../index.html#h-mode">条件を選んで診断する</a>
    </div>
  </div>

  <h2>ジャンル別のおすすめの方向</h2>
  <ul class="glist">
${genres}
  </ul>
  <p class="note">リンク先は楽天市場の検索結果です(広告を含む場合があります)。価格・在庫は検索時点の情報です。</p>

  <h2 style="margin-top:28px">ほかのタイプのガイド</h2>
  <ul class="typelinks">${others}</ul>
</main>
<footer class="site"><div class="wrap">${disclaimer}</div></footer>
</body>
</html>
`;
}

fs.mkdirSync(path.join(root, 'types'), { recursive: true });
D.TYPES.forEach((t) => fs.writeFileSync(path.join(root, 'types', t.c.toLowerCase() + '.html'), typePage(t)));

// index.html の SEO ブロックとタイプ一覧リンク
let idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const topSeo = seoBlock({ title: SITE_NAME + '|タイプ別に選ぶ、自分用・贈り物のアイデア', desc: 'MBTIの16タイプから、自分へのご褒美や大切な人へのプレゼントを探せる診断サイト。予算・用途・避けたいジャンルを選ぶだけ。香水、スイーツ、文房具、もふもふなど8ジャンルで紹介します。', url: SITE + '/' });
idx = idx.replace(/(<!-- SEO:START[^>]*-->)[\s\S]*?(<!-- SEO:END -->)/, (m, a, b) => a + '\n' + topSeo + '\n' + b);
const links = '<ul>\n' + D.TYPES.map((t) => '    <li><a href="types/' + t.c.toLowerCase() + '.html">' + t.c + '(' + esc(t.n) + ')</a></li>').join('\n') + '\n  </ul>';
idx = idx.replace(/(<!-- TYPELINKS:START -->)[\s\S]*?(<!-- TYPELINKS:END -->)/, (m, a, b) => a + '\n  ' + links + '\n  ' + b);
fs.writeFileSync(path.join(root, 'index.html'), idx);

// sitemap / robots
const today = new Date().toISOString().slice(0, 10);
const urls = [SITE + '/'].concat(D.TYPES.map((t) => SITE + '/types/' + t.c.toLowerCase() + '.html'));
fs.writeFileSync(path.join(root, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u, i) => '  <url><loc>' + u + '</loc><lastmod>' + today + '</lastmod><priority>' + (i ? '0.6' : '1.0') + '</priority></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(root, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + SITE + '/sitemap.xml\n');

console.log('built: ' + D.TYPES.length + ' type pages, sitemap.xml, robots.txt, index.html (siteUrl=' + SITE + ')');
