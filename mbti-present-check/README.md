# MBTIプレゼント診断

MBTIの16タイプから、**自分用**または**相手へのプレゼント**の商品アイデアを探せる日本語の診断サイトです。ビルド不要の静的サイトで、GitHub Pagesにそのまま置けます。

公開先想定: https://mofu-mitsu.github.io/mbti-present-check/

> 公式のMBTI®診断ではありません。性格の傾向は決めつけではなく、選ぶときのヒントとして表示しています。

## 目的

- 「あの人に何を贈ろう」「自分に合うものは?」を、タイプ・予算・用途から絞り込む
- 16タイプ別の静的ページ(`types/*.html`)で、検索からの入口をつくる
- 楽天市場の実商品をジャンル別に表示する。取得できないときはモック表示に切り替える

## 商品データの取得方法(重要)

このサイト自体は静的サイトで、楽天APIキーは一切持ちません。

商品検索は、既存のおやつマッチング(Vercel)側にある検索窓口を使います。

```
GET https://oyatsu-matching.vercel.app/api/rakuten/search?keyword=...&minPrice=...&maxPrice=...
```

- 楽天APIキー類は、そのVercelプロジェクトの環境変数内にだけあります。このリポジトリにもブラウザにも出しません。
- 楽天ウェブサービスの管理ポータルがメンテナンス中で新規アプリ設定ができない間も、既存のこの窓口は稼働していることを2026-12-31に実商品の返却で確認済みです。
- ブラウザから直接呼ぶため、窓口側(`oyatsu-matching` の `api/rakuten/search.ts`)で Origin `https://mofu-mitsu.github.io` からのGETを許可するCORS設定が必要です。窓口側の変更をデプロイするまでは、公開ページでは商品取得に失敗してモック表示になります。
- 返却形式は `{items:[{itemName,itemPrice,itemUrl,affiliateUrl,imageUrl,reviewAverage,reviewCount,shopName}], keywordUsed, totalCount}` で、`assets/app.js` が画面用の形式へ変換します。商品リンクはアフィリエイトURLを優先し、PR表記と「価格・在庫は取得時点の情報」の注記を表示します。
- 取得失敗・商品0件のときは、ジャンル別のモック商品カード(「モック表示」バッジと「サンプル」表示付き)と「楽天で探す」リンクを表示します。画面は壊れません。

### 将来、独自のVercelへ移す場合

`api/rakuten.js` は将来用に残してありますが、**現在のGitHub Pages構成では未使用**です。独自Vercelへ移す場合は、そちらに環境変数(`RAKUTEN_APPLICATION_ID` / `RAKUTEN_ACCESS_KEY` / `RAKUTEN_AFFILIATE_ID` など)を設定し、`assets/app.js` の `RAKUTEN_SEARCH_URL` を同一オリジンの `api/rakuten` へ戻し、返却形式の変換も合わせてください。キー類の実値はコードやREADMEに書かないでください。`.env.example` は名前だけの見本です。

## 開き方(ローカル)

1. **画面確認**: 静的サーバーで開きます。例: `python3 -m http.server 8000` を実行して `http://localhost:8000/` を開く。
   - ローカルOriginは窓口のCORS許可対象ではないため、商品はモック表示になります(画面・診断・ジャンル切替の確認はできます)。
2. `index.html` を直接開く(`file://`)場合も動きますが、常にモック表示です。
3. `scripts/dev-server.js` は旧構成(同一オリジンAPI)確認用の補助スクリプトです。現在の構成では必須ではありません。

## 公開手順(GitHub Pages)

1. このフォルダをGitHubリポジトリ `mbti-present-check` としてpushします。
2. リポジトリの Settings → Pages で、ブランチのルートを公開対象にします。
3. `oyatsu-matching` 側のCORS変更(`api/rakuten/search.ts`)をpushしてVercelへデプロイします。これが済むまで実商品は表示されません。
4. 公開URLで、トップ・結果・ジャンル切替・実商品表示を確認します。
5. 工房サイトへの掲載、Search Consoleへのサイトマップ送信は別途行います。

## 共有URL

結果のURLは `?t=intj&m=gift&b=b35&o=birthday&x=perfume,sweets` の形式です。

| パラメータ | 意味 |
|---|---|
| `t` | タイプ(例: `intj`) |
| `m` | `self`(自分用) / `gift`(相手へのプレゼント) |
| `b` | 予算 `u3` / `b35` / `b510` / `o10` / `any` |
| `o` | 用途・関係性 `reward` `birthday` `friend` `partner` `family` `work` `thanks` |
| `x` | 避けたいジャンル(カンマ区切り) |

## ファイル一覧

| パス | 内容 |
|---|---|
| `index.html` | 診断のトップページ(タイプ選択・簡易診断・条件・結果) |
| `assets/app.js` | 画面の処理と商品取得(依存なし) |
| `assets/data.js` | 16タイプの文面、8ジャンルのおすすめと楽天検索キーワード、簡易診断12問、予算・用途 |
| `assets/style.css` | スタイル |
| `assets/favicon.svg`, `assets/og.svg` | ファビコンとOGP画像(1200×630) |
| `types/*.html` | 16タイプ分の静的ページ(`scripts/build.js` で生成) |
| `sitemap.xml`, `robots.txt` | SEO用(`scripts/build.js` で生成) |
| `site.config.json` | サイトURLの設定 |
| `api/rakuten.js` | 将来の独自Vercel移行用プロキシ(**現在は未使用**) |
| `vercel.json`, `.vercelignore`, `.env.example`, `.gitignore` | 将来のVercel移行用設定 |
| `scripts/build.js` | 静的ページ・sitemap・robots・SEOタグの生成 |
| `scripts/dev-server.js`, `scripts/test-api.js`, `scripts/fake-rakuten.js` | 旧構成確認用の補助スクリプト |
| `docs/` | スクリーンショット(PC 1280×800、スマホ 375×812) |

## URLの差し替え方

`site.config.json` の `siteUrl` は公開先URL(`https://mofu-mitsu.github.io/mbti-present-check`、末尾の `/` なし)に設定済みです。変える場合は書き換えて `node scripts/build.js` を実行してください。`index.html` と `types/*.html` のcanonical・OGP、`sitemap.xml`、`robots.txt` がまとめて更新されます。

文面(タイプの説明やおすすめ)を変えるときは `assets/data.js` を編集して、再度 `node scripts/build.js` を実行します。

## 動作環境

- 最近のブラウザ。JavaScript有効。
- `scripts/build.js` の実行にはNode.jsが必要です。ビルド用の依存パッケージはありません。

## 注意点

- 商品の価格・在庫・レビューは取得時点のもので、変わっている場合があります。
- 商品リンクには広告(アフィリエイト)を含む場合があります。サイト内にPR表記があります。
- APIキー、アフィリエイトIDの実値は、このリポジトリに含めません。

## 既知の制限

- 実商品表示は、既存窓口側のCORS変更デプロイが前提です。それまではモック表示になります。
- 「楽天で探す」の検索リンクはアフィリエイトURLではありません。
- 簡易診断は12問の目安で、精度は保証できません。同点・「どちらとも言えない」の軸は内向・直感・感情・柔軟側に仮置きします。
- 16タイプの説明やおすすめは読み物としての目安で、個人差があります。
- モック商品の名前と価格は実在の商品ではありません。
- 結果を共有する際のX投稿文は、そのとき表示しているジャンルが反映されます。
- OGP画像は全ページ共通です。
