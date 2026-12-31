/* MBTIプレゼント診断 - フロントエンド(ビルド不要) */
(function () {
  'use strict';
  var D = window.MBTI_DATA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- helpers ---------- */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function icon(name) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = D.ICONS[name] || ''; return s; }
  var toastT;
  function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2200); }
  function copyText(text, ok) {
    function fb() { var ta = h('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); var s = false; try { s = document.execCommand('copy'); } catch (e) {} ta.remove(); toast(s ? ok : 'コピーできませんでした。手動でコピーしてください'); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { toast(ok); }, fb); else fb();
  }
  function yen(n) { return '¥' + Number(n).toLocaleString('ja-JP'); }
  function typeOf(code) { code = String(code || '').toUpperCase(); return D.TYPES.filter(function (t) { return t.c === code; })[0] || null; }
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0] || null; }

  /* ---------- state ---------- */
  var S = { m: 'self', t: '', b: 'any', o: 'reward', x: [] };
  var occTouched = false;

  function readURL() {
    var p = new URLSearchParams(location.search), s = { m: 'self', t: '', b: 'any', o: null, x: [] };
    if (p.get('m') === 'gift') s.m = 'gift';
    if (typeOf(p.get('t'))) s.t = typeOf(p.get('t')).c;
    if (byId(D.BUDGETS, p.get('b'))) s.b = p.get('b');
    if (byId(D.OCCASIONS, p.get('o'))) s.o = p.get('o');
    s.x = (p.get('x') || '').split(',').filter(function (g) { return byId(D.GENRES, g); });
    if (!s.o) s.o = s.m === 'gift' ? 'birthday' : 'reward';
    return s;
  }
  function toQuery(s) {
    var p = new URLSearchParams();
    p.set('t', s.t.toLowerCase()); p.set('m', s.m); p.set('b', s.b); p.set('o', s.o);
    if (s.x.length) p.set('x', s.x.join(','));
    return '?' + p.toString();
  }

  /* ---------- controls ---------- */
  function radio(name, value, label, checked, cls, ic) {
    var i = h('input', { type: 'radio', name: name, value: value, checked: checked });
    var sp = h('span', null, []);
    if (ic) sp.appendChild(icon(ic));
    sp.appendChild(document.createTextNode(label));
    return h('label', { 'class': 'opt ' + (cls || '') }, [i, sp]);
  }
  function buildControls() {
    var ms = $('#modeSeg');
    ms.appendChild(radio('mode', 'self', '自分用', S.m === 'self', 'big', 'self'));
    ms.appendChild(radio('mode', 'gift', '相手へのプレゼント', S.m === 'gift', 'big', 'gift'));
    ms.addEventListener('change', function (e) {
      S.m = e.target.value;
      if (!occTouched) { S.o = S.m === 'gift' ? 'birthday' : 'reward'; $('#occ').value = S.o; }
    });

    var tg = $('#typeGrid');
    D.TYPES.forEach(function (t) {
      var i = h('input', { type: 'radio', name: 'type', value: t.c, checked: S.t === t.c });
      tg.appendChild(h('label', { 'class': 'opt' }, [i, h('span', null, [h('b', { text: t.c }), h('small', { text: t.n })])]));
    });
    tg.addEventListener('change', function (e) { S.t = e.target.value; updatePicked(); });

    var bs = $('#budgetSeg');
    D.BUDGETS.forEach(function (b) { bs.appendChild(radio('budget', b.id, b.label, S.b === b.id)); });
    bs.addEventListener('change', function (e) { S.b = e.target.value; });

    var occ = $('#occ');
    D.OCCASIONS.forEach(function (o) { occ.appendChild(h('option', { value: o.id, text: o.label })); });
    occ.value = S.o;
    occ.addEventListener('change', function () { S.o = occ.value; occTouched = true; });

    var av = $('#avoidSeg');
    D.GENRES.forEach(function (g) {
      var i = h('input', { type: 'checkbox', value: g.id, checked: S.x.indexOf(g.id) >= 0 });
      var sp = h('span', null, [icon(g.id), document.createTextNode(g.name)]);
      av.appendChild(h('label', { 'class': 'opt' }, [i, sp]));
    });
    av.addEventListener('change', function () { S.x = $$('input:checked', av).map(function (i) { return i.value; }); });
    updatePicked();
  }
  function syncControls() {
    $$('input[name=mode]').forEach(function (i) { i.checked = i.value === S.m; });
    $$('input[name=type]').forEach(function (i) { i.checked = i.value === S.t; });
    $$('input[name=budget]').forEach(function (i) { i.checked = i.value === S.b; });
    $('#occ').value = S.o;
    $$('#avoidSeg input').forEach(function (i) { i.checked = S.x.indexOf(i.value) >= 0; });
    updatePicked();
  }
  function updatePicked() { var t = typeOf(S.t); $('#picked').textContent = t ? t.c + '(' + t.n + ')' : 'まだ選んでいません'; }

  /* ---------- tabs: pick / quiz ---------- */
  function showPane(which) {
    var q = which === 'quiz';
    $('#tab-pick').setAttribute('aria-selected', String(!q)); $('#tab-quiz').setAttribute('aria-selected', String(q));
    $('#pane-pick').hidden = q; $('#pane-quiz').hidden = !q;
    if (q) startQuiz();
  }
  $('#tab-pick').addEventListener('click', function () { showPane('pick'); });
  $('#tab-quiz').addEventListener('click', function () { showPane('quiz'); });

  /* ---------- quiz ---------- */
  var qi = 0, answers = [];
  function startQuiz() { if (answers.length >= D.QUIZ.length) answers = []; qi = answers.length; renderQuiz(); }
  function renderQuiz() {
    var box = $('#quiz'); box.innerHTML = '';
    if (qi >= D.QUIZ.length) return renderQuizResult(box);
    var q = D.QUIZ[qi];
    box.appendChild(h('div', { 'class': 'note', text: '質問 ' + (qi + 1) + ' / ' + D.QUIZ.length }));
    var pr = h('div', { 'class': 'prog', 'aria-hidden': 'true' }, [h('i')]); pr.firstChild.style.width = (qi / D.QUIZ.length * 100) + '%'; box.appendChild(pr);
    box.appendChild(h('div', { 'class': 'q', text: q.q }));
    var ans = h('div', { 'class': 'ans' });
    [[q.a[0], q.a[1]], [q.b[0], q.b[1]], ['どちらとも言えない', '-']].forEach(function (o) {
      var b = h('button', { type: 'button', text: o[0] });
      b.addEventListener('click', function () { answers[qi] = o[1]; qi++; renderQuiz(); var nb = $('#quiz button'); if (nb) nb.focus(); });
      ans.appendChild(b);
    });
    box.appendChild(ans);
    if (qi > 0) { var back = h('button', { type: 'button', 'class': 'btn', text: 'ひとつ前へ' }); back.style.marginTop = '12px'; back.addEventListener('click', function () { qi--; answers.length = qi; renderQuiz(); }); box.appendChild(back); }
  }
  function renderQuizResult(box) {
    var pairs = [['E', 'I', '外向(E)', '内向(I)'], ['S', 'N', '現実(S)', '直感(N)'], ['T', 'F', '思考(T)', '感情(F)'], ['J', 'P', '計画(J)', '柔軟(P)']];
    var fallback = { E: 'I', S: 'N', T: 'F', J: 'P' };
    var code = '', tie = false, axes = h('div', { 'class': 'axes' });
    pairs.forEach(function (p) {
      var a = 0, b = 0;
      answers.forEach(function (v) { if (v === p[0]) a++; else if (v === p[1]) b++; });
      var pick;
      if (a > b) pick = p[0]; else if (b > a) pick = p[1]; else { pick = fallback[p[0]]; tie = true; }
      code += pick;
      var left = h('span', { text: p[0] }), right = h('span', { text: p[1] });
      var bar = h('div', { 'class': 'bar', role: 'img', 'aria-label': p[2] + ' ' + a + '票 / ' + p[3] + ' ' + b + '票' }, [h('i')]);
      var tot = Math.max(1, a + b), i = bar.firstChild;
      i.style.left = '0'; i.style.width = (a / 3 * 50) + '%';
      var i2 = h('i'); i2.style.right = '0'; i2.style.width = (b / 3 * 50) + '%'; bar.appendChild(i2);
      axes.appendChild(h('div', { 'class': 'axis' }, [left, bar, right]));
    });
    S.t = code; syncControls();
    var t = typeOf(code);
    box.appendChild(h('div', { 'class': 'note', text: '診断の目安' }));
    box.appendChild(h('div', { 'class': 'q', text: code + '(' + t.n + ') あたりかもしれません' }));
    box.appendChild(axes);
    box.appendChild(h('p', { 'class': 'note', text: '公式のMBTI®診断ではなく、12問の簡単な目安です。' + (tie ? '「どちらとも言えない」や同点の軸は、内向・直感・感情・柔軟側に仮置きしています。' : '') + 'しっくりこなければ「タイプを選ぶ」から変えられます。' }));
    var row = h('div', { 'class': 'row' });
    var ok = h('button', { type: 'button', 'class': 'btn primary', text: 'このタイプで進める' });
    ok.addEventListener('click', function () { showPane('pick'); $('#h-cond').scrollIntoView(); toast(code + ' を選びました'); });
    var re = h('button', { type: 'button', 'class': 'btn', text: 'もう一度診断する' });
    re.addEventListener('click', function () { answers = []; qi = 0; renderQuiz(); });
    row.appendChild(ok); row.appendChild(re); box.appendChild(row);
  }

  /* ---------- products ---------- */
  var MOCK_NAMES = {
    perfume: ['香りを選べるミニボトル', 'ルームにも使えるフレグランスミスト', '香水サンプルセット'],
    sweets: ['ひと口サイズの焼き菓子アソート', '季節の詰め合わせギフト', 'お茶に合うスイーツセット'],
    stationery: ['書き心地のよいペンセット', '持ち歩きやすいノート', 'スケッチと水彩のミニセット'],
    plush: ['ふわふわのぬいぐるみ', 'もこもこクッション', 'ミニサイズのぬいぐるみ'],
    room: ['香りのキャンドル', 'やわらかいブランケット', '間接照明のライト'],
    bag: ['毎日使いやすいポーチ', 'コンパクトなミニバッグ', 'カードケース・キーケース'],
    book: ['読みやすい一冊', '趣味を広げるキット', '大人も楽しめるゲーム'],
    beauty: ['しっとりハンドクリーム', '入浴剤の詰め合わせ', 'シンプルなスキンケアセット']
  };
  function mockImage(gid) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#fdf0f4"/><g transform="translate(36 36) scale(2)" fill="none" stroke="#e58aa6" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">' + D.ICONS[gid] + '</g></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function searchURL(kw, bud) {
    var u = 'https://search.rakuten.co.jp/search/mall/' + encodeURIComponent(kw) + '/';
    var q = [];
    if (bud && bud.min) q.push('min=' + bud.min);
    if (bud && bud.max) q.push('max=' + bud.max);
    return u + (q.length ? '?' + q.join('&') : '');
  }
  var cache = {};
  /* 商品検索は既存のおやつマッチング(Vercel)側の窓口を使う。
     楽天APIキーはその環境変数内にあり、この静的サイトにはキーを置かない。 */
  var RAKUTEN_SEARCH_URL = 'https://oyatsu-matching.vercel.app/api/rakuten/search';
  function normalizeItems(list) {
    return (Array.isArray(list) ? list : []).map(function (it) {
      it = it || {};
      var url = String(it.affiliateUrl || it.itemUrl || '');
      return {
        name: String(it.itemName || '').slice(0, 120),
        price: Number(it.itemPrice) || null,
        shop: String(it.shopName || ''),
        image: String(it.imageUrl || '').replace(/^http:\/\//, 'https://'),
        url: url,
        reviewCount: Number.isFinite(Number(it.reviewCount)) ? Number(it.reviewCount) : null,
        reviewAverage: Number.isFinite(Number(it.reviewAverage)) ? Number(it.reviewAverage) : null,
        affiliate: Boolean(it.affiliateUrl)
      };
    }).filter(function (x) { return x.name && /^https:\/\//.test(x.url); });
  }
  function fetchProducts(kw, bud) {
    var key = [kw, bud.min, bud.max].join('|');
    if (cache[key]) return cache[key];
    var p;
    if (location.protocol === 'file:') p = Promise.resolve({ ok: false, reason: 'file' });
    else {
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 6500);
      var qs = 'keyword=' + encodeURIComponent(kw) + (bud.min ? '&minPrice=' + bud.min : '') + (bud.max ? '&maxPrice=' + bud.max : '');
      p = fetch(RAKUTEN_SEARCH_URL + '?' + qs, ctrl ? { signal: ctrl.signal } : undefined)
        .then(function (r) { return r.ok ? r.json() : { ok: false, reason: 'http_' + r.status, items: [] }; })
        .then(function (j) {
          if (j && j.ok === false) return j;
          var items = normalizeItems(j && j.items);
          if (!items.length) return { ok: false, reason: 'no_items', items: [] };
          return { ok: true, source: 'rakuten', fetchedAt: new Date().toISOString(), items: items };
        })
        .catch(function () { return { ok: false, reason: 'fetch_failed', items: [] }; })
        .then(function (j) { clearTimeout(to); return j; });
    }
    cache[key] = p;
    return p;
  }

  function prodCard(it, live, gid, kw, bud, mockIdx) {
    var im = h('div', { 'class': 'im' });
    var img = h('img', { src: live ? it.image : mockImage(gid), alt: live ? '' : 'サンプル画像', loading: 'lazy', width: 300, height: 300 });
    if (live && !it.image) img.src = mockImage(gid);
    img.addEventListener('error', function () { img.src = mockImage(gid); });
    im.appendChild(img);
    var bd = h('div', { 'class': 'bd' });
    if (live) bd.appendChild(h('span', { 'class': 'pr', text: 'PR' }));
    else bd.appendChild(h('span', { 'class': 'pr', text: 'サンプル' }));
    bd.appendChild(h('div', { 'class': 'nm', text: live ? it.name : '【サンプル】' + MOCK_NAMES[gid][mockIdx] }));
    bd.appendChild(h('div', { 'class': 'price', text: live ? (it.price ? yen(it.price) : '価格は販売ページで確認') : '約' + yen(it.price) + '(目安)' }));
    var meta = [];
    if (live) {
      if (it.shop) meta.push(it.shop);
      if (it.reviewCount != null && it.reviewCount > 0) meta.push('★' + (it.reviewAverage != null ? Number(it.reviewAverage).toFixed(2) : '-') + '(' + it.reviewCount + '件)');
    } else meta.push('サンプル表示(実在の商品ではありません)');
    if (meta.length) bd.appendChild(h('div', { 'class': 'meta', text: meta.join(' / ') }));
    var a = h('a', { href: live ? it.url : searchURL(kw, bud), target: '_blank', rel: 'noopener noreferrer sponsored nofollow' }, [document.createTextNode(live ? '楽天で見る' : '楽天で探す'), icon('ext')]);
    bd.appendChild(h('div', { 'class': 'go' }, [a]));
    return h('article', { 'class': 'prod' }, [im, bd]);
  }

  function renderProducts(box, gi) {
    var g = D.GENRES[gi], t = typeOf(S.t), bud = byId(D.BUDGETS, S.b), occ = byId(D.OCCASIONS, S.o);
    var base = t.g[gi][1], kw = (base + ' ' + occ.kw).trim();
    box.innerHTML = '';
    var load = h('div', { 'class': 'loading', text: '商品を探しています…' });
    box.appendChild(load);
    var token = box._tok = (box._tok || 0) + 1;
    fetchProducts(kw, bud).then(function (j) {
      if (!(j && j.ok && j.items && j.items.length) && j.reason !== 'file' && j.reason !== 'not_configured') return fetchProducts(base, bud);
      return j;
    }).then(function (j) {
      if (box._tok !== token) return;
      box.innerHTML = '';
      var live = j && j.ok && j.items && j.items.length;
      var wrap = h('div', { 'class': 'products' });
      if (live) {
        box.appendChild(h('span', { 'class': 'livebadge', text: '楽天市場の商品(取得時点の情報)' }));
        j.items.slice(0, 6).forEach(function (it) { wrap.appendChild(prodCard(it, true, g.id, base, bud)); });
        box.appendChild(wrap);
        var when = j.fetchedAt ? new Date(j.fetchedAt).toLocaleString('ja-JP') : '';
        box.appendChild(h('p', { 'class': 'note', text: 'PR: 商品リンクには広告(アフィリエイト)を含む場合があります。価格・在庫・レビューは取得時点' + (when ? '(' + when + ')' : '') + 'の情報で、変更されている場合があります。' }));
      } else {
        var why = { not_configured: '楽天APIが未設定のため', file: 'ローカルファイルで開いているため', no_items: '該当する商品が見つからなかったため' }[j && j.reason] || '商品を取得できなかったため';
        box.appendChild(h('span', { 'class': 'mockbadge', text: 'モック表示:' + why + 'サンプルを表示しています' }));
        var prices = bud.mock;
        for (var i = 0; i < 3; i++) wrap.appendChild(prodCard({ price: prices[i] }, false, g.id, base, bud, i));
        box.appendChild(wrap);
        box.appendChild(h('p', { 'class': 'note', text: 'サンプルの商品名・価格は実在の商品ではなく、イメージです。「楽天で探す」から、このジャンルのキーワードで実際の商品を検索できます。' }));
      }
      var more = h('a', { 'class': 'btn', href: searchURL(base, bud), target: '_blank', rel: 'noopener noreferrer nofollow' }, [document.createTextNode('「' + base + '」を楽天で探す'), icon('ext')]);
      box.appendChild(h('div', { 'class': 'row' }, [more]));
    });
  }

  /* ---------- result ---------- */
  var curGenre = 0;
  function visibleGenres() { return D.GENRES.map(function (g, i) { return i; }).filter(function (i) { return S.x.indexOf(D.GENRES[i].id) < 0; }); }
  function shareData() {
    var t = typeOf(S.t), url = location.origin && location.origin !== 'null' ? location.origin + location.pathname + toQuery(S) : location.href;
    if (location.protocol === 'file:') url = location.href.split('?')[0].split('#')[0] + toQuery(S);
    var who = S.m === 'gift' ? t.c + 'のあの人' : t.c + 'の自分';
    var g = D.GENRES[curGenre];
    var text = 'MBTIプレゼント診断で' + who + 'に合う' + (S.m === 'gift' ? 'プレゼント' : 'アイテム') + 'を探したよ!\n' + t.c + '(' + t.n + ')には「' + t.g[curGenre][0] + '」(' + g.name + ')がおすすめ\n#MBTI #プレゼント診断';
    return { url: url, text: text };
  }
  function renderResult(push) {
    var t = typeOf(S.t); if (!t) return;
    var vis = visibleGenres();
    if (vis.indexOf(curGenre) < 0) curGenre = vis[0];
    var box = $('#result'); box.innerHTML = ''; box.classList.add('on');
    box.appendChild(h('h2', { 'class': 'rtitle' }, [h('small', { text: 'MBTIプレゼント診断の結果' }), document.createTextNode(S.m === 'gift' ? t.c + 'のあの人には' : t.c + 'のあなたには')]));
    box.appendChild(h('p', { 'class': 'lead', text: t.c + '(' + t.n + ')' + (S.m === 'gift' ? ' はこんな人、と言われます。' : ' はこんな傾向、と言われます。') + t.t }));
    box.appendChild(h('p', { 'class': 'note', text: '※ 公式のMBTI®診断ではありません。あくまで傾向の目安で、人によって違います。' }));
    var two = h('div', { 'class': 'two' });
    var l1 = h('ul'); t.like.forEach(function (x) { l1.appendChild(h('li', { text: x })); });
    var l2 = h('ul'); t.avoid.forEach(function (x) { l2.appendChild(h('li', { text: x })); });
    two.appendChild(h('div', null, [h('h3', { 'class': 'tag-good', text: '喜ばれやすいポイント' }), l1]));
    two.appendChild(h('div', null, [h('h3', { 'class': 'tag-bad', text: '避けたいポイント' }), l2]));
    box.appendChild(two);

    var budget = byId(D.BUDGETS, S.b), occ = byId(D.OCCASIONS, S.o);
    box.appendChild(h('p', { 'class': 'note', text: '条件: ' + (S.m === 'gift' ? '相手へのプレゼント' : '自分用') + ' / ' + occ.label + ' / 予算 ' + budget.label + (S.x.length ? ' / 避けるジャンル: ' + S.x.map(function (g) { return byId(D.GENRES, g).name; }).join('、') : '') }));

    var tabs = h('div', { 'class': 'gtabs', role: 'tablist', 'aria-label': 'ジャンル' });
    var panel = h('div', { role: 'tabpanel', id: 'gpanel' });
    function select(i) {
      curGenre = i;
      $$('button', tabs).forEach(function (b) { b.setAttribute('aria-selected', String(Number(b.dataset.i) === i)); });
      panel.innerHTML = '';
      panel.setAttribute('aria-labelledby', 'gt-' + i);
      panel.appendChild(h('p', { 'class': 'dir', text: t.c + 'には、' + t.g[i][0] + 'がおすすめです。' }));
      var pbox = h('div'); panel.appendChild(pbox);
      renderProducts(pbox, i);
      refreshShare();
    }
    vis.forEach(function (i) {
      var g = D.GENRES[i];
      var b = h('button', { type: 'button', role: 'tab', id: 'gt-' + i, 'aria-selected': 'false', 'data-i': i }, [icon(g.id), document.createTextNode(g.name)]);
      b.addEventListener('click', function () { select(i); });
      tabs.appendChild(b);
    });
    box.appendChild(tabs); box.appendChild(panel);

    var sh = h('div', { 'class': 'share', id: 'share' });
    box.appendChild(sh);
    function refreshShare() {
      var d = shareData(); sh.innerHTML = '';
      sh.appendChild(h('h3', { text: 'この結果をシェアする', style: 'margin-top:0' }));
      sh.appendChild(h('label', { 'class': 'note', 'for': 'shareUrl', text: '結果のURL(タイプと自分用/相手用が復元されます)' }));
      sh.appendChild(h('input', { type: 'text', id: 'shareUrl', readonly: true, value: d.url }));
      sh.appendChild(h('div', { 'class': 'sharetext', text: d.text }));
      var row = h('div', { 'class': 'row' });
      var x = h('a', { 'class': 'btn primary', href: 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(d.text) + '&url=' + encodeURIComponent(d.url), target: '_blank', rel: 'noopener noreferrer' }, [icon('x'), document.createTextNode('Xでシェア')]);
      var c1 = h('button', { type: 'button', 'class': 'btn' }, [icon('copy'), document.createTextNode('URLをコピー')]);
      c1.addEventListener('click', function () { copyText(d.url, 'URLをコピーしました'); });
      var c2 = h('button', { type: 'button', 'class': 'btn' }, [icon('copy'), document.createTextNode('共有文をコピー')]);
      c2.addEventListener('click', function () { copyText(d.text + '\n' + d.url, '共有文をコピーしました'); });
      row.appendChild(x); row.appendChild(c1); row.appendChild(c2); sh.appendChild(row);
      sh.appendChild(h('p', { 'class': 'note', style: 'margin-top:10px' }, [document.createTextNode('このタイプの詳しいガイド: '), h('a', { href: 'types/' + t.c.toLowerCase() + '.html', text: t.c + 'へのプレゼントガイド' })]));
    }
    box.appendChild(h('div', { 'class': 'row' }, [h('a', { 'class': 'btn', href: '#h-mode', text: '条件を変える' })]));
    select(curGenre);
    if (push) history.pushState(null, '', toQuery(S) + '#result');
  }

  /* ---------- submit / init ---------- */
  $('#form').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('#formErr'); err.textContent = '';
    if (!typeOf(S.t)) { err.textContent = 'MBTIタイプを選ぶか、簡易診断でタイプの目安を出してください。'; return; }
    if (S.x.length >= D.GENRES.length) { err.textContent = 'すべてのジャンルが「避けたい」になっています。いくつか外してください。'; return; }
    curGenre = visibleGenres()[0];
    renderResult(true);
    var r = $('#result'); r.scrollIntoView(); r.focus({ preventScroll: true });
  });
  window.addEventListener('popstate', function () { init(false); });

  function init(first) {
    var s = readURL(); var hasT = !!s.t;
    S = s; if (!first) syncControls();
    if (hasT) { occTouched = true; curGenre = visibleGenres()[0]; renderResult(false); }
    else { $('#result').classList.remove('on'); $('#result').innerHTML = ''; }
  }
  S = readURL();
  buildControls();
  init(true);
  if (S.t && location.hash === '#result') setTimeout(function () { $('#result').scrollIntoView(); }, 50);
})();
