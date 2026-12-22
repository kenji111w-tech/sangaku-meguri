# キュッポの算額めぐり

キュッポ工房の ブラウザゲーム（ビルド不要の 静的サイト・外部ライブラリなし）。
神社の 絵馬に かかれた 図形の 問題を、図の 点を 動かして たしかめ、補助線を ひいて とく 頭の体操。全15問・今日の算額つき。

- 仕様書：docs/spec.md　／　入口に 足す もの：docs/portal-entry.md　／　画面の 写真：docs/shots/
- 問題（図の 作り方・条件・答えの 検算）：js/problems.js　／　図形の 計算：js/geo.js　／　図を かく：js/figure.js　／　画面と 操作：js/sangaku.js
- 確かめ：
  - `python3 tests/test_sangaku.py`（仕様書の チェックリスト。写真を docs/shots/ に 保存）
  - `python3 tests/test_kyuppo_kit.py`（工房キットの 組み込み。となりに kenji111w-tech.github.io が ある とき 手元の kit を 使う）
  - `node tools/check_math.js`（15問の 検算だけを すばやく）
- アイコンの 作り直し：`python3 tools/make_icons.py`
