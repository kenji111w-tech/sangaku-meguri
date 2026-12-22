# 入口（kenji111w-tech.github.io）に 足す もの

このゲームの リポジトリからは 入口を 書きかえません。公開する ときに、入口の リポジトリで 次の 2つを 足してください。

## 1. catalog.json の `games` に 足す 項目

```json
{
  "id": "sangaku-meguri",
  "name": "キュッポの算額めぐり",
  "genres": ["頭の体操", "パズル"],
  "label": "頭の体操・さわれる 図形パズル",
  "desc": "キュッポと 町の 神社を めぐって、絵馬に かかれた 図形の なぞを とく 頭の体操。図の 点を 指で うごかして たしかめ、補助線 1本の ひらめきで 答えを 出そう。全15問（三角形・円・相似）と、みんな 同じ「今日の算額」。5問 とくと 御朱印。",
  "howto": "黄色い 点を うごかして たしかめる → 補助線を ひく（3本まで）→ 数字キーで 答える",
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

使っている キー：`sangaku-meguri.save`（★・ヒントの 回数・御朱印・今日の算額）、`sangaku-meguri.settings`（遊び方を 見たか）。
