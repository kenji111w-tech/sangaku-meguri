# キュッポの算額めぐり

キュッポ工房の ブラウザゲーム（ビルド不要の 静的サイト・外部ライブラリなし）。
三角形の“崩し方”を、神社を めぐって 1つずつ 覚える 頭の体操。神社ごとに お手本アニメ → ためし → 本番（初級〜上級）→ 崩し方カード。第1部（三角形）・第2部（円と 四角形）・第3部（三角比〜余弦定理。答えに √）：神社 18・78問・今日の算額つき。

- 仕様書：docs/spec.md　／　入口に 足す もの：docs/portal-entry.md　／　画面の 写真：docs/shots/
- 部・章・問題・お手本アニメ・カード（ぜんぶ データ。足し方は docs/spec.md の 6）：js/problems.js　／　図形の 計算：js/geo.js　／　図を かく：js/figure.js　／　音（曲・効果音。ぜんぶ 合成）：js/sound.js　／　画面と 操作：js/sangaku.js
- 確かめ：
  - `python3 tests/test_sangaku.py`（仕様書の チェックリスト。写真を docs/shots/ に 保存）
  - `python3 tests/test_kyuppo_kit.py`（工房キットの 組み込み。となりに kenji111w-tech.github.io が ある とき 手元の kit を 使う）
  - `node tools/check_math.js`（ぜんぶの 問題の 検算と お手本の 図だけを すばやく）
- アイコンの 作り直し：`python3 tools/make_icons.py`
