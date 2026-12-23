# 入口（kenji111w-tech.github.io）に 足す もの

このゲームの リポジトリからは 入口を 書きかえません。公開する ときに、入口の リポジトリで 次の 2つを 足してください。

## 1. catalog.json の `games` に 足す 項目

```json
{
  "id": "sangaku-meguri",
  "name": "キュッポの算額めぐり 〜三角形の 崩し方〜",
  "genres": ["頭の体操", "パズル"],
  "label": "頭の体操・三角形の 崩し方を 順に 覚える 図形パズル",
  "desc": "三角形の“崩し方”を、神社を めぐって 1つずつ 覚える 頭の体操。神社ごとに お手本アニメ → ためし → 本番（初級〜上級）。図の 点を うごかすと「かわる もの・かわらない もの」が 見える。技カードを 18まい 集めよう。第1部（三角形）・第2部（円と 四角形）・第3部（三角比〜余弦定理、√ の 入力つき）全78問と、みんな 同じ「今日の算額」。和風の 音楽と 効果音つき。数学が にがてな 大人にも。",
  "howto": "お手本を 見る → 黄色い 点を うごかして「かわらない もの」を さがす → 補助線を ひく → 数字キーで 答える",
  "url": "https://kenji111w-tech.github.io/sangaku-meguri/",
  "image": "img/games/sangaku-meguri.webp"
}
```

- 足したあと `python3 tools/build_catalog.py` を 実行（catalog.js が できる）。
- `image`（縦長 2:3・webp・100KB以下）は まだ ありません。入口の `tools/make_thumbs.py` などで 作って `img/games/sangaku-meguri.webp` に 置いてください（もとの 絵の 候補：docs/shots/problem.png・title.png）。
- `badge`（「新作」など）は 好みで。

## 2. kit/kyuppo-brand.js の `KYUPPO_KEYS` に 足す 1行（記録の ひきつぎ）

```js
    { id: 'sangaku-meguri', name: 'キュッポの算額めぐり', prefix: ['sangaku-meguri.'] },
```

使っている キー：`sangaku-meguri.save`（★・ヒントの 回数・ためし・お手本を 見たか・崩し方カード・今日の算額。問題 id・章 id ごとなので 第2部・第3部を 足しても この 1行の ままで よい）、`sangaku-meguri.settings`（遊び方を 見たか・音楽と 効果音の オンオフ）。
