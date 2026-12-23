/* キュッポの算額めぐり v2：部 → 神社（章＝崩し方 1つ）→ 問題（ためし 1 ＋ 本番 3〜4）。ぜんぶ 工房の オリジナル。
   章・問題・お手本アニメ・崩し方カードは、この ファイルに 定義を 足すだけで ふやせる（docs/spec.md「足すときの 手順」）。
   1問ごとに「図の作り方（build：座標）」「問題文の 条件（givens：座標から はかる）」
   「答えを 座標から 計算する 関数（answer）」を 持つ。テストで ans と つきあわせる。
   handles が ある 問題だけ 点を 動かせる（動かしても 答えは かわらない）。watch ＝ 動かす間に 見せる「かわる／かわらない」もの。 */
(function (root) {
  'use strict';
  var G = root.SangakuGeo || (typeof require !== 'undefined' ? require('./geo.js') : null);
  var pt = G.pt, dist = G.dist;
  function P(x, y, o) { var p = { x: x, y: y }; if (o) for (var k in o) p[k] = o[k]; return p; }
  function at(p, o) { return P(p.x, p.y, o); }
  function clampA(v) { return Math.round(v); }

  /* ================= 部（道のり）。soon:1 ＝ じゅんび中（章が まだ ない） ================= */
  var PARTS = [
    { id: 'p1', name: '第1部', title: '三角形の 崩し方', sub: '中学の 図形・三角形' },
    { id: 'p2', name: '第2部', title: '円と 四角形の 崩し方', sub: '中学の 図形の つづき（円・四角形・立体の 切り口）', soon: 1 },
    { id: 'p3', name: '第3部', title: '角度と 長さの 崩し方', sub: '高校の 図形（三角比・正弦定理・余弦定理）', soon: 1 }
  ];

  /* ================= 神社（章）＝ 崩し方。ならべた 順に ひらく ================= */
  var CH = [
    { id: 'c1', part: 'p1', name: 'こねこ稲荷', tech: 'はんぶん技', color: '#D6452B',
      rule: '三角形の 面積 ＝ 底辺 × 高さ ÷ 2（長方形の はんぶん）',
      lead: '三角形は、長方形を はんぶんに した 形。まずは ここから。' },
    { id: 'c2', part: 'p1', name: 'すずめ神社', tech: 'すべらせ技', color: '#C98A2B',
      rule: 'てっぺんを 底辺と 平行に すべらせても、面積は かわらない',
      lead: '形を かえても 面積は 同じ。考えやすい 形に すべらせよう。' },
    { id: 'c3', part: 'p1', name: 'たぬき八幡', tech: 'わけわけ技', color: '#8A5A3C',
      rule: '線を 1本 ひいて 分ける。分けた 面積を 足せば 全体（まん中で 分ければ まっぷたつ）',
      lead: 'むずかしい 形は、線で 分けて 1つずつ。' },
    { id: 'c4', part: 'p1', name: 'かめ神社', tech: 'ぐるり180技', color: '#3E7F4F',
      rule: '三角形の 3つの 角を 足すと、いつも 180°',
      lead: '形が どう かわっても、角の 合計は かわらない。' },
    { id: 'c5', part: 'p1', name: 'うさぎ明神', tech: 'ましかく技', color: '#B0508A',
      rule: '直角三角形：短い 2辺の ましかく（正方形）を 足すと、ななめの 辺の ましかく（三平方の定理）',
      lead: '直角三角形の 3つの 辺には、きまった 関係が ある。' },
    { id: 'c6', part: 'p1', name: 'ふくろう天神', tech: 'そっくり技', color: '#2F6FB0',
      rule: '同じ形で 大きさちがい（相似）なら、辺の 長さの 比は どこも 同じ',
      lead: 'そっくりな 三角形を 見つければ、長さが わかる。' }
  ];
  var LEVELS = { p: 'ためし', a: '初級', b: '中級', c: '上級', d: 'ちょうせん' };
  var L = [];
  function add(p) { L.push(p); }

  /* ---------- よく使う 図 ---------- */
  /* 底辺 BC（長さ base）と、平行な 線の上を すべる A（高さ h） */
  function slideTri(s, base, h, x0, x1) {
    var g = { P: {} };
    g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(base, 0, { f: 1, ld: 315 });
    g.P.A = P(s.t, h, { d: 1, ld: 90 }); g.P.H = P(s.t, 0, { ld: 270 });
    g.P.L1 = P(x0, h, { hide: 1 }); g.P.L2 = P(x1, h, { hide: 1 });
    g.P.M1 = P(x0, 0, { hide: 1 }); g.P.M2 = P(x1, 0, { hide: 1 });
    g.P.N1 = P(x1 + 1, 0, { hide: 1 }); g.P.N2 = P(x1 + 1, h, { hide: 1 });
    g.polys = [{ pts: ['A', 'B', 'C'] }];
    g.segs = [{ a: 'L1', b: 'L2', k: 'dash' }, { a: 'M1', b: 'M2', k: 'dash' }, { a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'N1', b: 'N2', k: 'dim' }];
    g.dims = [{ a: 'B', b: 'C', text: String(base), side: -1, off: 34 }, { a: 'N1', b: 'N2', text: String(h), side: -1 }];
    return g;
  }
  var gv = {
    len: function (a, b, v) { return { t: a + b + ' = ' + v, v: v, f: function (g) { return dist(g.P[a], g.P[b]); } }; },
    height: function (a, b, c, v) { return { t: a + ' から ' + b + c + ' までの 高さ = ' + v, v: v, f: function (g) { return G.distLine(g.P[a], g.P[b], g.P[c]); } }; },
    perp: function (a, b, c, d) { return { t: a + b + ' は ' + c + d + ' に 垂直', v: 0, f: function (g) { return G.dot(G.sub(g.P[b], g.P[a]), G.sub(g.P[d], g.P[c])); } }; },
    par: function (a, b, c, d) { return { t: a + b + ' と ' + c + d + ' は 平行', v: 0, f: function (g) { return G.cross(G.sub(g.P[b], g.P[a]), G.sub(g.P[d], g.P[c])); } }; },
    on: function (p, a, b) { return { t: p + ' は 直線' + a + b + ' の上', v: 0, f: function (g) { return G.distLine(g.P[p], g.P[a], g.P[b]); } }; },
    area: function (a, b, c, v) { return { t: '三角形' + a + b + c + ' の 面積 = ' + v, v: v, f: function (g) { return G.area(g.P[a], g.P[b], g.P[c]); } }; },
    ang: function (a, c, b, v) { return { t: '角' + a + c + b + ' = ' + v + '°', v: v, f: function (g) { return G.angle(g.P[a], g.P[c], g.P[b]); } }; }
  };
  var w = {
    len: function (a, b, o) { return ext({ t: '辺' + a + b, f: function (g) { return dist(g.P[a], g.P[b]); } }, o); },
    area: function (a, b, c, o) { return ext({ t: '三角形' + a + b + c + ' の 面積', same: 1, f: function (g) { return G.area(g.P[a], g.P[b], g.P[c]); } }, o); },
    ang: function (a, c, b, o) { return ext({ t: '角' + c, u: '°', f: function (g) { return G.angle(g.P[a], g.P[c], g.P[b]); } }, o); }
  };
  function ext(a, o) { if (o) for (var k in o) a[k] = o[k]; return a; }

  /* ================= 1. こねこ稲荷：はんぶん技 ================= */
  add({
    id: 'c1p', ch: 'c1', lv: 'p', title: '長方形の はんぶん', ans: [12, 1], unit: '', tech: ['c1'],
    q: 'よこ 6・たて 4 の 長方形を ななめに 切った 直角三角形ABC。面積は いくつ？',
    view: [-1.6, -1.6, 7.6, 5.6], init: {},
    build: function () {
      var g = { P: {} };
      g.P.A = P(0, 0, { f: 1, ld: 225 }); g.P.B = P(6, 0, { f: 1, ld: 315 }); g.P.C = P(6, 4, { f: 1, ld: 45 }); g.P.D = P(0, 4, { f: 1, ld: 135 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'C', b: 'D', k: 'dash' }, { a: 'D', b: 'A', k: 'dash' }, { a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
      g.dims = [{ a: 'A', b: 'B', text: '6', side: -1 }, { a: 'B', b: 'C', text: '4', side: -1 }];
      g.rights = [{ at: 'B', a: 'C', b: 'A' }];
      return g;
    },
    givens: [gv.len('A', 'B', 6), gv.len('B', 'C', 4), gv.perp('A', 'B', 'B', 'C'), gv.par('A', 'B', 'D', 'C'), gv.par('A', 'D', 'B', 'C')],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['A', 'C']],
    hints: ['ななめの 線AC が、点線の 長方形を 同じ 三角形 2つに 分けている。', '', '長方形 6 × 4 ＝ 24 の はんぶん → 6 × 4 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']], text: '点線まで 入れた 長方形の 面積は 6 × 4 ＝ 24。' },
      { lines: [['A', 'C']], text: 'ななめの 線AC で、同じ 三角形が 2つ。三角形は 長方形の はんぶん。' },
      { lines: [['A', 'B'], ['B', 'C']], text: '面積 ＝ 6 × 4 ÷ 2 ＝ 12' }
    ]
  });
  add({
    id: 'c1a', ch: 'c1', lv: 'a', title: '四角の 中の 三角', ans: [20, 1], unit: '', tech: ['c1'],
    q: '長方形ABCD は、よこAB が 8、たてBC が 5。辺CD の上に 点P を とる。三角形ABP の 面積は いくつ？',
    move: 'P は 辺CD の上を うごかせる。面積が どう なるか 見てみよう。',
    view: [-1.8, -1.8, 9.8, 6.8], init: { t: 5.6 },
    build: function (s) {
      var g = { P: {} };
      g.P.A = P(0, 0, { f: 1, ld: 225 }); g.P.B = P(8, 0, { f: 1, ld: 315 }); g.P.C = P(8, 5, { f: 1, ld: 45 }); g.P.D = P(0, 5, { f: 1, ld: 135 });
      g.P.P = P(s.t, 5, { d: 1, ld: 90 }); g.P.H = P(s.t, 0, { ld: 270 });
      g.polys = [{ pts: ['A', 'B', 'P'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }, { a: 'A', b: 'P' }, { a: 'B', b: 'P' }];
      g.dims = [{ a: 'A', b: 'B', text: '8', side: -1, off: 34 }, { a: 'B', b: 'C', text: '5', side: -1 }];
      g.rights = [{ at: 'A', a: 'B', b: 'D' }, { at: 'B', a: 'C', b: 'A' }, { at: 'C', a: 'D', b: 'B' }, { at: 'D', a: 'A', b: 'C' }];
      return g;
    },
    handles: { P: function (s, p) { s.t = G.clamp(p.x, 0.6, 7.4); } },
    watch: [w.len('A', 'P'), w.len('B', 'P'), w.area('A', 'B', 'P', { ask: 1 })],
    givens: [gv.len('A', 'B', 8), gv.len('B', 'C', 5), gv.perp('A', 'B', 'B', 'C'), gv.on('P', 'C', 'D'), gv.par('A', 'B', 'D', 'C'), gv.perp('P', 'H', 'A', 'B'), gv.on('H', 'A', 'B')],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.P); },
    hintLines: [['P', 'H']],
    hints: ['P から まっすぐ 下へ 線PH を ひくと、長方形が 2つに 分かれる。三角形は それぞれの はんぶん。', '', '底辺 8 × 高さ 5 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['P', 'H']], text: 'P から AB へ まっすぐ 線PH を おろす。長方形が 左と 右に 分かれる。' },
      { lines: [['P', 'H'], ['A', 'P'], ['B', 'P']], text: '左も 右も、三角形は 小さい 長方形の はんぶん。合わせて 全体の はんぶん。' },
      { lines: [['A', 'B'], ['P', 'H']], text: '面積 ＝ 8 × 5 ÷ 2 ＝ 20（P が どこでも 同じ）' }
    ]
  });
  add({
    id: 'c1b', ch: 'c1', lv: 'b', title: '長方形が なくても', ans: [35, 1], unit: '', tech: ['c1'],
    q: '三角形ABC の 底辺BC は 10。A から BC に まっすぐ おろした 線AH（高さ）は 7。面積は いくつ？',
    view: [-1.8, -1.8, 11.8, 8.4], init: {},
    build: function () {
      var g = { P: {} };
      g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(10, 0, { f: 1, ld: 315 }); g.P.A = P(4, 7, { f: 1, ld: 90 }); g.P.H = P(4, 0, { f: 1, ld: 270 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'A', b: 'H', k: 'dash' }];
      g.dims = [{ a: 'B', b: 'C', text: '10', side: -1, t: 0.75 }, { a: 'A', b: 'H', text: '7', side: -1 }];
      g.rights = [{ at: 'H', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.len('B', 'C', 10), gv.len('A', 'H', 7), gv.perp('A', 'H', 'B', 'C'), gv.on('H', 'B', 'C')],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['A', 'H']],
    hints: ['高さAH で 左と 右に 分けて 考える。どちらも「長方形の はんぶん」。', '', '底辺 10 × 高さ 7 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'H']], text: '高さAH で 三角形を 左と 右に 分ける。' },
      { lines: [['A', 'H'], ['B', 'C']], text: 'まわりに 長方形（よこ 10・たて 7）を 思いうかべると、三角形は その はんぶん。' },
      { lines: [['B', 'C']], text: '面積 ＝ 10 × 7 ÷ 2 ＝ 35' }
    ]
  });
  add({
    id: 'c1c', ch: 'c1', lv: 'c', title: '高さが 外に ある', ans: [15, 1], unit: '', tech: ['c1'],
    q: '三角形ABC の 底辺BC は 6。高さは、BC を のばした 線まで はかって AH ＝ 5（CH は 3）。面積は いくつ？',
    view: [-1.8, -1.8, 10.8, 6.6], init: {},
    build: function () {
      var g = { P: {} };
      g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(6, 0, { f: 1, ld: 270 }); g.P.A = P(9, 5, { f: 1, ld: 90 }); g.P.H = P(9, 0, { f: 1, ld: 315 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'C', b: 'H', k: 'dash' }, { a: 'A', b: 'H', k: 'dash' }];
      g.dims = [{ a: 'B', b: 'C', text: '6', side: -1, off: 30 }, { a: 'C', b: 'H', text: '3', side: -1, off: 30 }, { a: 'A', b: 'H', text: '5', side: -1 }];
      g.rights = [{ at: 'H', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.len('B', 'C', 6), gv.len('A', 'H', 5), gv.len('C', 'H', 3), gv.perp('A', 'H', 'B', 'C'), gv.on('H', 'B', 'C')],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['B', 'C'], ['A', 'H']],
    hints: ['高さが 外に あっても 同じ。大きい 直角三角形ABH から、小さい 直角三角形ACH を ひく。', '', '9 × 5 ÷ 2 − 3 × 5 ÷ 2 ＝ 6 × 5 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'B'], ['B', 'H'], ['A', 'H']], text: '大きい 直角三角形ABH：底辺 9・高さ 5 → 9 × 5 ÷ 2 ＝ 22.5' },
      { lines: [['A', 'C'], ['C', 'H'], ['A', 'H']], text: '小さい 直角三角形ACH：底辺 3・高さ 5 → 3 × 5 ÷ 2 ＝ 7.5' },
      { lines: [['B', 'C'], ['A', 'H']], text: 'ひくと 22.5 − 7.5 ＝ 15。これは 底辺 6 × 高さ 5 ÷ 2 と 同じ。' }
    ]
  });

  /* ================= 2. すずめ神社：すべらせ技 ================= */
  add({
    id: 'c2p', ch: 'c2', lv: 'p', title: 'すべらせてみる', ans: [24, 1], unit: '', tech: ['c2', 'c1'],
    q: '三角形ABC は、底辺BC が 8、高さが 6。面積は いくつ？ A を すべらせて、数字を 見てみよう。',
    move: 'A は BC と 平行な 線の上を うごかせる。',
    view: [-3.6, -1.8, 13.4, 7.8], init: { t: 3 },
    build: function (s) { return slideTri(s, 8, 6, -3, 11); },
    handles: { A: function (s, p) { s.t = G.clamp(p.x, -2, 10); } },
    watch: [w.len('A', 'B'), w.len('A', 'C'), w.area('A', 'B', 'C')],
    givens: [gv.len('B', 'C', 8), gv.height('A', 'B', 'C', 6), gv.perp('A', 'H', 'B', 'C')],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['A', 'H']],
    hints: ['A を 左右に うごかしてみよう。上の「かわらない」の 数字が 答え。', '', '底辺 8 × 高さ 6 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'H']], text: 'A から BC へ まっすぐ おろした 線AH が 高さ。' },
      { lines: [['A', 'H'], ['B', 'C']], text: 'A を すべらせても、底辺 8 と 高さ 6 は かわらない。だから 面積も かわらない。' },
      { lines: [['B', 'C']], text: '面積 ＝ 8 × 6 ÷ 2 ＝ 24' }
    ]
  });
  add({
    id: 'c2a', ch: 'c2', lv: 'a', title: 'ひろさは かわる？', ans: [30, 1], unit: '', tech: ['c2', 'c1'],
    q: '三角形ABC は、底辺BC が 12、高さが 5。面積は いくつ？',
    move: 'A は BC と 平行な 線の上を うごかせる。考えやすい 形に してみよう。',
    view: [-4.6, -1.9, 18.4, 6.9], init: { t: 8.5 },
    build: function (s) { return slideTri(s, 12, 5, -4, 16); },
    handles: { A: function (s, p) { s.t = G.clamp(p.x, -3, 15); } },
    watch: [w.len('A', 'B'), w.len('A', 'C'), w.area('A', 'B', 'C', { ask: 1 })],
    givens: [gv.len('B', 'C', 12), gv.height('A', 'B', 'C', 5), gv.perp('A', 'H', 'B', 'C')],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['A', 'H']],
    hints: ['A を B の 真上まで すべらせると 直角三角形（長方形の はんぶん）に なる。', '', '底辺 12 × 高さ 5 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'H']], text: 'A を すべらせても、高さAH は いつも 5。' },
      { lines: [['A', 'H'], ['B', 'C']], text: '底辺も 高さも 同じなら 面積も 同じ（すべらせ技）。' },
      { lines: [['B', 'C']], text: '面積 ＝ 12 × 5 ÷ 2 ＝ 30' }
    ]
  });
  add({
    id: 'c2b', ch: 'c2', lv: 'b', title: '同じ 底辺の 2つの 三角形', ans: [20, 1], unit: '', tech: ['c2'],
    q: 'AD と BC は 平行。三角形ABC の 面積が 20 のとき、三角形DBC（色の ついた ほう）の 面積は いくつ？',
    move: 'D は A を 通る 平行な 線の上を うごかせる。',
    view: [-1.8, -1.8, 12.8, 6.8], init: { t: 7 },
    build: function (s) {
      var g = { P: {} };
      g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(8, 0, { f: 1, ld: 315 }); g.P.A = P(1.5, 5, { f: 1, ld: 90 }); g.P.D = P(s.t, 5, { d: 1, ld: 90 });
      g.P.L1 = P(-1.2, 5, { hide: 1 }); g.P.L2 = P(12.2, 5, { hide: 1 });
      g.polys = [{ pts: ['D', 'B', 'C'] }];
      g.segs = [{ a: 'L1', b: 'L2', k: 'dash' }, { a: 'A', b: 'B', k: 'thin' }, { a: 'A', b: 'C', k: 'thin' }, { a: 'B', b: 'C' }, { a: 'D', b: 'B' }, { a: 'D', b: 'C' }];
      g.pars = [{ a: 'L1', b: 'L2', t: 0.93 }, { a: 'B', b: 'C', t: 0.5 }];
      return g;
    },
    handles: { D: function (s, p) { s.t = G.clamp(p.x, 3.6, 11.4); } },
    watch: [w.len('D', 'B'), w.len('D', 'C'), w.area('D', 'B', 'C', { ask: 1 })],
    givens: [gv.area('A', 'B', 'C', 20), gv.par('A', 'D', 'B', 'C')],
    answer: function (g) { return G.area(g.P.D, g.P.B, g.P.C); },
    hintLines: [['B', 'C']],
    hints: ['2つの 三角形は 底辺BC が 同じ。てっぺん A・D は 同じ 平行な 線の上（高さが 同じ）。', '', '三角形DBC ＝ 三角形ABC ＝ ？'],
    steps: [
      { lines: [['B', 'C']], text: '三角形ABC と 三角形DBC は、底辺BC が 同じ。' },
      { lines: [['B', 'C'], ['L1', 'L2']], text: 'A も D も、BC と 平行な 線の上 → 高さも 同じ。A を D まで すべらせた だけ。' },
      { lines: [['D', 'B'], ['D', 'C'], ['B', 'C']], text: 'だから 面積は 同じ。三角形DBC ＝ 20' }
    ]
  });
  add({
    id: 'c2c', ch: 'c2', lv: 'c', title: 'かくれた 同じ 面積', ans: [12, 1], unit: '', tech: ['c2', 'c3'],
    q: 'AD と BC は 平行。AC と BD は 点O で 交わる。三角形ABC の 面積は 30、三角形OBC の 面積は 18。三角形DOC（赤い ところ）の 面積は いくつ？',
    view: [-1.8, -1.8, 13.8, 6.8], init: {},
    build: function () {
      var g = { P: {} }, A = pt(1, 5), B = pt(0, 0), C = pt(12, 0), D = pt(9, 5);
      g.P.A = at(A, { f: 1, ld: 135 }); g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 }); g.P.D = at(D, { f: 1, ld: 45 });
      g.P.O = at(G.meet(A, G.sub(C, A), B, G.sub(D, B)), { f: 1, ld: 270 });
      g.polys = [{ pts: ['D', 'O', 'C'], k: 'ask' }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }, { a: 'A', b: 'C' }, { a: 'B', b: 'D' }];
      g.pars = [{ a: 'A', b: 'D', t: 0.5 }, { a: 'B', b: 'C', t: 0.5 }];
      return g;
    },
    givens: [gv.area('A', 'B', 'C', 30), gv.area('O', 'B', 'C', 18), gv.par('A', 'D', 'B', 'C'), gv.on('O', 'A', 'C'), gv.on('O', 'B', 'D')],
    answer: function (g) { return G.area(g.P.D, g.P.O, g.P.C); },
    hintLines: [['B', 'C']],
    hints: ['三角形ABC と 三角形DBC は、底辺BC が 同じで 高さも 同じ（A を D へ すべらせた 形）。', '', '三角形DBC ＝ 30。そこから 三角形OBC を ひく → 30 − 18 ＝ ？'],
    steps: [
      { lines: [['D', 'B'], ['D', 'C'], ['B', 'C']], text: 'すべらせ技：三角形DBC は 三角形ABC と 同じ 面積 → 30' },
      { lines: [['O', 'B'], ['O', 'C'], ['B', 'C']], text: '三角形DBC は、三角形OBC（18）と 三角形DOC に 分けられる（わけわけ技）。' },
      { lines: [['D', 'O'], ['O', 'C'], ['C', 'D']], text: '三角形DOC ＝ 30 − 18 ＝ 12' }
    ]
  });

  /* ================= 3. たぬき八幡：わけわけ技 ================= */
  add({
    id: 'c3p', ch: 'c3', lv: 'p', title: 'まっぷたつ', ans: [15, 1], unit: '', tech: ['c3', 'c1'],
    q: '三角形ABC の 面積は 30。M は BC の まん中の 点。A と M を むすんで 分けると、三角形ABM の 面積は いくつ？',
    move: 'A は BC と 平行な 線の上を うごかせる。左と 右の 面積を くらべよう。',
    view: [-3.4, -1.8, 13.4, 7.8], init: { t: 3.4 },
    build: function (s) {
      var g = { P: {} };
      g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(10, 0, { f: 1, ld: 315 }); g.P.M = P(5, 0, { f: 1, ld: 270 }); g.P.A = P(s.t, 6, { d: 1, ld: 90 });
      g.P.L1 = P(-3, 6, { hide: 1 }); g.P.L2 = P(13, 6, { hide: 1 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'L1', b: 'L2', k: 'dash' }, { a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
      g.ticks = [{ a: 'B', b: 'M', n: 1 }, { a: 'M', b: 'C', n: 1 }];
      return g;
    },
    handles: { A: function (s, p) { s.t = G.clamp(p.x, -2, 12); } },
    watch: [w.len('A', 'M'), w.area('A', 'B', 'M', { t: '左の 面積' }), w.area('A', 'M', 'C', { t: '右の 面積' })],
    givens: [gv.area('A', 'B', 'C', 30), { t: 'M は BC の まん中', v: 0, f: function (g) { return dist(G.mid(g.P.B, g.P.C), g.P.M); } }],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.M); },
    hintLines: [['A', 'M']],
    hints: ['「補助線」を おして、A と M を タップ。線AM で 左と 右に 分かれる。', '', '左と 右は 底辺が 同じ 長さ・高さも 同じ → 30 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'M']], text: 'A と、BC の まん中 M を むすぶ。' },
      { lines: [['A', 'M'], ['B', 'M'], ['M', 'C']], text: '左と 右は、底辺が 同じ 長さ（BM ＝ MC）で、高さも 同じ。だから 面積も 同じ。' },
      { lines: [['A', 'B'], ['B', 'M'], ['A', 'M']], text: '三角形ABM ＝ 30 ÷ 2 ＝ 15（A が どこでも まっぷたつ）' }
    ]
  });
  add({
    id: 'c3a', ch: 'c3', lv: 'a', title: '4 と 6 に 分ける', ans: [10, 1], unit: '', tech: ['c3', 'c1'],
    q: '三角形ABC の 辺BC の上に 点D が あり、BD ＝ 4、DC ＝ 6。高さは 5。A と D を むすんで できる 三角形ABD の 面積は いくつ？',
    move: 'A は BC と 平行な 線の上を うごかせる。',
    view: [-3.4, -1.8, 14.4, 6.8], init: { t: 6.5 },
    build: function (s) {
      var g = { P: {} };
      g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(10, 0, { f: 1, ld: 315 }); g.P.D = P(4, 0, { f: 1, ld: 270 }); g.P.A = P(s.t, 5, { d: 1, ld: 90 });
      g.P.L1 = P(-3, 5, { hide: 1 }); g.P.L2 = P(13, 5, { hide: 1 }); g.P.N1 = P(13.6, 0, { hide: 1 }); g.P.N2 = P(13.6, 5, { hide: 1 }); g.P.M1 = P(10, 0, { hide: 1 }); g.P.M2 = P(13.6, 0, { hide: 1 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'L1', b: 'L2', k: 'dash' }, { a: 'M1', b: 'M2', k: 'dash' }, { a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'N1', b: 'N2', k: 'dim' }];
      g.dims = [{ a: 'B', b: 'D', text: '4', side: -1, off: 32 }, { a: 'D', b: 'C', text: '6', side: -1, off: 32 }, { a: 'N1', b: 'N2', text: '5', side: 1 }];
      return g;
    },
    handles: { A: function (s, p) { s.t = G.clamp(p.x, -2, 12); } },
    watch: [w.len('A', 'D'), w.area('A', 'B', 'D', { ask: 1 })],
    givens: [gv.len('B', 'D', 4), gv.len('D', 'C', 6), gv.height('A', 'B', 'C', 5), gv.on('D', 'B', 'C')],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.D); },
    hintLines: [['A', 'D']],
    hints: ['A と D を むすぶ。三角形ABD は、底辺が BD（＝4）、高さは 全体と 同じ 5。', '', '4 × 5 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'D']], text: 'A と D を むすんで、三角形を 2つに 分ける。' },
      { lines: [['A', 'D'], ['B', 'D']], text: '三角形ABD の 底辺は BD ＝ 4。高さは 全体と 同じ 5。' },
      { lines: [['A', 'B'], ['B', 'D'], ['A', 'D']], text: '面積 ＝ 4 × 5 ÷ 2 ＝ 10（のこりの 三角形ADC は 6 × 5 ÷ 2 ＝ 15）' }
    ]
  });
  add({
    id: 'c3b', ch: 'c3', lv: 'b', title: '四角形を 分ける', ans: [40, 1], unit: '', tech: ['c3', 'c1', 'c2'],
    q: '四角形ABCD。A と C を むすぶ 対角線の 長さは 10。B から その 線までの 高さは 3、D からの 高さは 5。四角形の 面積は いくつ？',
    move: 'B は 対角線と 平行に うごかせる。',
    view: [-1.8, -6.6, 11.8, 4.6], init: { t: 3.2 },
    build: function (s) {
      var g = { P: {} };
      g.P.A = P(0, 0, { f: 1, ld: 180 }); g.P.C = P(10, 0, { f: 1, ld: 0 }); g.P.D = P(6, -5, { f: 1, ld: 270 }); g.P.B = P(s.t, 3, { d: 1, ld: 90 });
      g.P.E = P(s.t, 0, { ld: 250 }); g.P.F = P(6, 0, { f: 1, ld: 70 });
      g.polys = [{ pts: ['A', 'B', 'C', 'D'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }, { a: 'B', b: 'E', k: 'dash' }, { a: 'D', b: 'F', k: 'dash' }];
      g.dims = [{ a: 'B', b: 'E', text: '3', side: 1 }, { a: 'D', b: 'F', text: '5', side: 1 }];
      return g;
    },
    handles: { B: function (s, p) { s.t = G.clamp(p.x, 1.4, 4.6); } },
    watch: [w.len('A', 'B'), w.len('B', 'C'), { t: '四角形の 面積', same: 1, ask: 1, f: function (g) { return G.area(g.P.A, g.P.B, g.P.C) + G.area(g.P.A, g.P.C, g.P.D); } }],
    givens: [gv.len('A', 'C', 10), gv.height('B', 'A', 'C', 3), gv.height('D', 'A', 'C', 5), gv.perp('B', 'E', 'A', 'C'), gv.perp('D', 'F', 'A', 'C'), gv.on('E', 'A', 'C'), gv.on('F', 'A', 'C'),
      { t: 'B と D は 対角線の 反対がわ', v: 1, f: function (g) { return g.P.B.y > 0 && g.P.D.y < 0 ? 1 : 0; } }],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C) + G.area(g.P.A, g.P.C, g.P.D); },
    hintLines: [['A', 'C']],
    hints: ['A と C を むすぶ（対角線）。四角形が 上と 下の 三角形に 分かれる。', '', '10 × 3 ÷ 2 ＋ 10 × 5 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'C']], text: 'A と C を むすぶ。四角形が 三角形ABC と 三角形ACD に 分かれる。' },
      { lines: [['A', 'C'], ['B', 'E']], text: '上：底辺 10・高さ 3 → 10 × 3 ÷ 2 ＝ 15' },
      { lines: [['A', 'C'], ['D', 'F']], text: '下：底辺 10・高さ 5 → 25。足して 15 ＋ 25 ＝ 40' }
    ]
  });
  add({
    id: 'c3c', ch: 'c3', lv: 'c', title: '2本の 垂線', ans: [48, 5], unit: '', tech: ['c3', 'c1'],
    q: 'AB ＝ AC ＝ 10 の 二等辺三角形ABC。面積は 48。辺BC の上の 点P から AB・AC に まっすぐ おろした 線PQ・PR の 長さの 合計（PQ ＋ PR）は いくつ？',
    move: 'P は 辺BC の上を うごかせる。',
    view: [-2.6, -2, 14.6, 9.6], init: { t: 4.2 },
    build: function (s) {
      var g = { P: {} }, B = pt(0, 0), C = pt(12, 0), A = G.circCirc(B, 10, C, 10)[0], Pp = pt(s.t, 0);
      g.P.A = at(A, { f: 1, ld: 90 }); g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 });
      g.P.P = at(Pp, { d: 1, ld: 270 });
      g.P.Q = at(G.foot(Pp, A, B), { ld: 140 }); g.P.R = at(G.foot(Pp, A, C), { ld: 40 });
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'P', b: 'Q', k: 'ask' }, { a: 'P', b: 'R', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '10', side: 1, t: 0.3 }, { a: 'A', b: 'C', text: '10', side: -1, t: 0.3 }];
      g.rights = [{ at: 'Q', a: 'P', b: 'A' }, { at: 'R', a: 'P', b: 'A' }];
      return g;
    },
    handles: { P: function (s, p) { s.t = G.clamp(p.x, 1.2, 10.8); } },
    watch: [w.len('P', 'Q', { t: 'PQ' }), w.len('P', 'R', { t: 'PR' }), { t: 'PQ ＋ PR', same: 1, ask: 1, f: function (g) { return dist(g.P.P, g.P.Q) + dist(g.P.P, g.P.R); } }],
    givens: [gv.len('A', 'B', 10), gv.len('A', 'C', 10), gv.area('A', 'B', 'C', 48), gv.on('P', 'B', 'C'), gv.perp('P', 'Q', 'A', 'B'), gv.perp('P', 'R', 'A', 'C'), gv.on('Q', 'A', 'B'), gv.on('R', 'A', 'C')],
    answer: function (g) { return dist(g.P.P, g.P.Q) + dist(g.P.P, g.P.R); },
    hintLines: [['A', 'P']],
    hints: ['A と P を むすぶと、三角形が 2つに 分かれる。PQ・PR は それぞれの 高さ（底辺は AB・AC）。', '', '10 × PQ ÷ 2 ＋ 10 × PR ÷ 2 ＝ 48 → 5 × (PQ ＋ PR) ＝ 48'],
    steps: [
      { lines: [['A', 'P']], text: 'A と P を むすぶ。三角形ABP（底辺 10・高さ PQ）と 三角形ACP（底辺 10・高さ PR）に 分かれる。' },
      { lines: [['A', 'P'], ['P', 'Q'], ['P', 'R']], text: '2つの 面積を 足すと 全体：10 × PQ ÷ 2 ＋ 10 × PR ÷ 2 ＝ 48' },
      { lines: [['P', 'Q'], ['P', 'R']], text: '5 × (PQ ＋ PR) ＝ 48 → PQ ＋ PR ＝ 48/5' }
    ]
  });

  /* ================= 4. かめ神社：ぐるり180技 ================= */
  function angTxt(g, a, c, b) { return clampA(G.angle(g.P[a], g.P[c], g.P[b])); }
  add({
    id: 'c4p', ch: 'c4', lv: 'p', title: '3つの 角を 足すと', ans: [180, 1], unit: '°', tech: ['c4'],
    q: '三角形ABC の 形を かえて、3つの 角を 見くらべよう。角A ＋ 角B ＋ 角C は 何度？',
    move: 'A は 自由に うごかせる。角の 数字を 見てね。',
    view: [-2.4, -2, 12.4, 9.4], init: { x: 3.4, y: 6 },
    build: function (s) {
      var g = { P: {} };
      g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(10, 0, { f: 1, ld: 315 }); g.P.A = P(s.x, s.y, { d: 1, ld: 90 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
      var b = angTxt(g, 'A', 'B', 'C'), c = angTxt(g, 'A', 'C', 'B');
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: (180 - b - c) + '°' }, { at: 'B', a: 'C', b: 'A', text: b + '°' }, { at: 'C', a: 'A', b: 'B', text: c + '°' }];
      return g;
    },
    handles: { A: function (s, p) { s.x = G.clamp(p.x, 0.6, 9.4); s.y = G.clamp(p.y, 3, 8); } },
    watch: [w.ang('B', 'A', 'C'), w.ang('A', 'B', 'C'), w.ang('A', 'C', 'B'),
      { t: '3つの 合計', u: '°', same: 1, f: function (g) { return G.angle(g.P.B, g.P.A, g.P.C) + G.angle(g.P.A, g.P.B, g.P.C) + G.angle(g.P.A, g.P.C, g.P.B); } }],
    givens: [{ t: 'ABC は 三角形（つぶれていない）', v: 1, f: function (g) { return G.area(g.P.A, g.P.B, g.P.C) > 1 ? 1 : 0; } }, gv.len('B', 'C', 10)],
    answer: function (g) { return G.angle(g.P.B, g.P.A, g.P.C) + G.angle(g.P.A, g.P.B, g.P.C) + G.angle(g.P.A, g.P.C, g.P.B); },
    hintLines: [['B', 'C']],
    hints: ['A を うごかすと 3つの 角は かわる。でも 上の「3つの 合計」は？', '', '角A ＋ 角B ＋ 角C ＝ ？（かわらない 数字）'],
    steps: [
      { lines: [['A', 'B'], ['A', 'C']], text: 'A を うごかすと、角A・角B・角C は それぞれ かわる。' },
      { lines: [['B', 'C']], text: 'でも、1つが 大きく なると ほかが 小さく なって、合計は かわらない。' },
      { lines: [], text: '三角形の 3つの 角の 合計は、いつも 180°' }
    ]
  });
  add({
    id: 'c4a', ch: 'c4', lv: 'a', title: 'のこりの 角', ans: [50, 1], unit: '°', tech: ['c4'],
    q: '三角形ABC で、角B ＝ 60°、角C ＝ 70°。角A は 何度？',
    view: [-1.8, -1.8, 11.8, 12], init: {},
    build: function () {
      var g = { P: {} }, B = pt(0, 0), C = pt(10, 0);
      var A = G.meet(B, G.dir(60), C, G.dir(180 - 70));
      g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 }); g.P.A = at(A, { f: 1, ld: 90 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
      g.angs = [{ at: 'B', a: 'C', b: 'A', text: '60°' }, { at: 'C', a: 'A', b: 'B', text: '70°' }, { at: 'A', a: 'B', b: 'C', text: '？', k: 'ask' }];
      return g;
    },
    givens: [gv.ang('A', 'B', 'C', 60), gv.ang('A', 'C', 'B', 70)],
    answer: function (g) { return G.angle(g.P.B, g.P.A, g.P.C); },
    hintLines: [['B', 'C']],
    hints: ['わかっている 2つの 角を 足して、180° から ひく。', '', '180 − 60 − 70 ＝ ？'],
    steps: [
      { lines: [['B', 'C']], text: 'わかっている 角は 60° と 70°。足すと 130°。' },
      { lines: [['A', 'B'], ['A', 'C']], text: '3つの 合計は 180°（ぐるり180技）。' },
      { lines: [], text: '角A ＝ 180 − 130 ＝ 50°' }
    ]
  });
  add({
    id: 'c4b', ch: 'c4', lv: 'b', title: '外がわの 角', ans: [110, 1], unit: '°', tech: ['c4'],
    q: '三角形ABC で、角A ＝ 50°、角B ＝ 60°。辺BC を C の 先へ のばした 線を CD と する。外がわの 角ACD は 何度？',
    view: [-1.8, -1.8, 13.8, 9.6], init: {},
    build: function () {
      var g = { P: {} }, B = pt(0, 0), C = pt(9, 0), u = G.dir(60);
      /* A：B から 60° の 向きに のびる 線の上で、角BAC が ちょうど 50° に なる 所（二分法） */
      var sLen = G.bisect(function (x) { return 50 - G.angle(B, G.mul(u, x), C); }, 0.5, 40);
      g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 270 }); g.P.A = at(G.mul(u, sLen), { f: 1, ld: 90 }); g.P.D = P(13, 0, { f: 1, ld: 315 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'C', b: 'D', k: 'dash' }];
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '50°' }, { at: 'B', a: 'C', b: 'A', text: '60°' }, { at: 'C', a: 'A', b: 'D', text: '？', k: 'ask' }];
      return g;
    },
    givens: [gv.ang('B', 'A', 'C', 50), gv.ang('A', 'B', 'C', 60), gv.on('D', 'B', 'C'), { t: 'D は C の 先（B の 反対がわ）', v: 1, f: function (g) { return G.dot(G.sub(g.P.D, g.P.C), G.sub(g.P.B, g.P.C)) < 0 ? 1 : 0; } }],
    answer: function (g) { return G.angle(g.P.A, g.P.C, g.P.D); },
    hintLines: [['B', 'D']],
    hints: ['まず 三角形の 中の 角C を 出す。まっすぐな 線BD の 上では、角C と 外がわの 角を 足すと 180°。', '', '中の 角C ＝ 180 − 50 − 60 ＝ 70。外がわ ＝ 180 − 70 ＝ ？'],
    steps: [
      { lines: [['B', 'C'], ['C', 'A']], text: '中の 角C ＝ 180 − 50 − 60 ＝ 70°' },
      { lines: [['B', 'D']], text: 'B・C・D は まっすぐ（180°）。外がわの 角 ＝ 180 − 70' },
      { lines: [['C', 'A'], ['C', 'D']], text: '角ACD ＝ 110°（＝ 50 ＋ 60。はなれた 2つの 角の 合計と 同じ）' }
    ]
  });
  add({
    id: 'c4c', ch: 'c4', lv: 'c', title: '円の 直径の 上の 角', ans: [90, 1], unit: '°', tech: ['c4'],
    q: 'AB は 円の 直径（O は 中心）。C は 円の上の 点。角ACB は 何度？',
    move: 'C は 円の上を うごかせる。',
    view: [-6.6, -6.6, 6.6, 6.6], init: { th: 62 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0), C = G.polar(O, 5, s.th);
      g.P.O = at(O, { f: 1, ld: s.th > 0 ? 270 : 90 }); g.P.A = P(-5, 0, { f: 1, ld: 180 }); g.P.B = P(5, 0, { f: 1, ld: 0 }); g.P.C = at(C, { d: 1 });
      g.circs = [{ c: 'O', r: 5 }];
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'A', b: 'C' }, { a: 'B', b: 'C' }];
      g.angs = [{ at: 'C', a: 'A', b: 'B', text: '？', k: 'ask' }];
      return g;
    },
    handles: { C: function (s, p) { var a = G.angDeg(p, pt(0, 0)); s.th = a >= 0 ? G.clamp(a, 16, 164) : G.clamp(a, -164, -16); } },
    watch: [w.ang('C', 'A', 'B'), w.ang('C', 'B', 'A'), w.ang('A', 'C', 'B', { t: '角ACB', same: 1, ask: 1 })],
    givens: [{ t: 'A・B・C は 円O の上（半径 5）', v: 15, f: function (g) { return dist(g.P.O, g.P.A) + dist(g.P.O, g.P.B) + dist(g.P.O, g.P.C); } },
      { t: 'AB は 直径（O は AB の まん中）', v: 0, f: function (g) { return dist(G.mid(g.P.A, g.P.B), g.P.O); } }],
    answer: function (g) { return G.angle(g.P.A, g.P.C, g.P.B); },
    hintLines: [['O', 'C']],
    hints: ['中心O と C を むすぶ。OA・OB・OC は ぜんぶ 半径で 同じ 長さ → 二等辺三角形が 2つ。', '', '● ＋ ● ＋ × ＋ × ＝ 180 だから ● ＋ × ＝ ？'],
    steps: [
      { lines: [['O', 'C']], text: '中心O と C を むすぶ。OA ＝ OB ＝ OC（半径）。' },
      { lines: [['O', 'C'], ['O', 'A'], ['A', 'C']], marks: [{ at: 'A', a: 'O', b: 'C', text: '●' }, { at: 'C', a: 'A', b: 'O', text: '●' }, { at: 'B', a: 'O', b: 'C', text: '×' }, { at: 'C', a: 'O', b: 'B', text: '×' }], text: '二等辺三角形は 下の 2つの 角が 等しい（●・×）。' },
      { lines: [['A', 'C'], ['B', 'C']], marks: [{ at: 'C', a: 'A', b: 'O', text: '●' }, { at: 'C', a: 'O', b: 'B', text: '×' }], text: '三角形ABC の 角の 合計：●＋●＋×＋× ＝ 180° → 角ACB ＝ ●＋× ＝ 90°' }
    ]
  });

  /* ================= 5. うさぎ明神：ましかく技（三平方） ================= */
  add({
    id: 'c5p', ch: 'c5', lv: 'p', title: 'ななめの 辺', ans: [5, 1], unit: '', tech: ['c5'],
    q: '直角三角形ABC。直角を はさむ 辺は AB ＝ 3、BC ＝ 4。ななめの 辺AC の 長さは いくつ？',
    view: [-1.6, -1.6, 5.6, 4.6], init: {},
    build: function () {
      var g = { P: {} };
      g.P.A = P(0, 3, { f: 1, ld: 135 }); g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(4, 0, { f: 1, ld: 315 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '3', side: 1 }, { a: 'B', b: 'C', text: '4', side: -1 }, { a: 'A', b: 'C', text: '？', k: 'ask', side: 1 }];
      g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.len('A', 'B', 3), gv.len('B', 'C', 4), gv.perp('A', 'B', 'B', 'C')],
    answer: function (g) { return dist(g.P.A, g.P.C); },
    hintLines: [['A', 'C']],
    hints: ['辺に ましかく（正方形）を くっつけた つもりで。小さい 2つの 面積を 足すと、ななめの 辺の ましかく。', '', '3 × 3 ＋ 4 × 4 ＝ 25。同じ 数を かけて 25 に なるのは？'],
    steps: [
      { lines: [['A', 'B'], ['B', 'C']], text: '短い 2辺の ましかくの 面積：3 × 3 ＝ 9 と 4 × 4 ＝ 16' },
      { lines: [['A', 'C']], text: '足すと 9 ＋ 16 ＝ 25。これが ななめの 辺の ましかくの 面積。' },
      { lines: [['A', 'C']], text: '5 × 5 ＝ 25 だから、AC ＝ 5' }
    ]
  });
  add({
    id: 'c5a', ch: 'c5', lv: 'a', title: '短い 辺を さがす', ans: [12, 1], unit: '', tech: ['c5'],
    q: '直角三角形ABC。ななめの 辺AC ＝ 13、AB ＝ 5。のこりの 辺BC の 長さは いくつ？',
    view: [-1.8, -1.8, 13.8, 6.6], init: {},
    build: function () {
      var g = { P: {} }, A = pt(0, 5), B = pt(0, 0);
      var C = G.lineCirc(B, pt(1, 0), A, 13)[1];     // B から 右へ のびる 線の上で、A から 13 の 所
      g.P.A = at(A, { f: 1, ld: 135 }); g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C', k: 'ask' }, { a: 'C', b: 'A' }];
      g.dims = [{ a: 'A', b: 'B', text: '5', side: 1 }, { a: 'B', b: 'C', text: '？', k: 'ask', side: -1 }, { a: 'A', b: 'C', text: '13', side: 1 }];
      g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.len('A', 'B', 5), gv.len('A', 'C', 13), gv.perp('A', 'B', 'B', 'C')],
    answer: function (g) { return dist(g.P.B, g.P.C); },
    hintLines: [['B', 'C']],
    hints: ['ななめの 辺の ましかく から、わかっている 短い 辺の ましかくを ひく。', '', '13 × 13 − 5 × 5 ＝ 144。同じ 数を かけて 144 に なるのは？'],
    steps: [
      { lines: [['A', 'C']], text: 'ななめの 辺の ましかく：13 × 13 ＝ 169' },
      { lines: [['A', 'B']], text: '短い 辺AB の ましかく：5 × 5 ＝ 25。ひくと 169 − 25 ＝ 144' },
      { lines: [['B', 'C']], text: '12 × 12 ＝ 144 だから、BC ＝ 12' }
    ]
  });
  /* 二等辺三角形（うごかない）：B を 左下、C を 右下 */
  function isoFixed(leg, base) {
    var g = { P: {} }, B = pt(0, 0), C = pt(base, 0), A = G.circCirc(B, leg, C, leg)[0];
    g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 }); g.P.A = at(A, { f: 1, ld: 90 }); g.P.M = at(G.mid(B, C), { f: 1, ld: 270 });
    g.polys = [{ pts: ['A', 'B', 'C'] }];
    g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
    g.ticks = [{ a: 'A', b: 'B', n: 1 }, { a: 'A', b: 'C', n: 1 }];
    return g;
  }
  var midGiven = { t: 'M は BC の まん中', v: 0, f: function (g) { return dist(G.mid(g.P.B, g.P.C), g.P.M); } };
  add({
    id: 'c5b', ch: 'c5', lv: 'b', title: '二等辺三角形の 面積', ans: [12, 1], unit: '', tech: ['c3', 'c5', 'c1'],
    q: 'AB ＝ AC ＝ 5、BC ＝ 6 の 二等辺三角形ABC。面積は いくつ？（M は BC の まん中の 点）',
    view: [-1.6, -1.6, 7.6, 5.4], init: {},
    build: function () {
      var g = isoFixed(5, 6);
      g.dims = [{ a: 'A', b: 'B', text: '5', side: 1 }, { a: 'A', b: 'C', text: '5', side: -1 }, { a: 'B', b: 'C', text: '6', side: -1, t: 0.25 }];
      return g;
    },
    givens: [gv.len('A', 'B', 5), gv.len('A', 'C', 5), gv.len('B', 'C', 6), midGiven],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['A', 'M']],
    hints: ['A と まん中 M を むすぶ。二等辺三角形では これが 高さに なり、直角三角形が 2つ できる。', '', '高さ × 高さ ＝ 5 × 5 − 3 × 3 ＝ 16 → 高さ 4。面積 ＝ 6 × 4 ÷ 2'],
    steps: [
      { lines: [['A', 'M']], rights: [{ at: 'M', a: 'A', b: 'C' }], text: 'わけわけ技：A と まん中 M を むすぶ。AM は BC に まっすぐ（高さ）。' },
      { lines: [['A', 'M'], ['B', 'M'], ['A', 'B']], rights: [{ at: 'M', a: 'A', b: 'B' }], text: 'ましかく技：AM × AM ＝ 5 × 5 − 3 × 3 ＝ 16 → AM ＝ 4' },
      { lines: [['A', 'M'], ['B', 'C']], text: 'はんぶん技：面積 ＝ 6 × 4 ÷ 2 ＝ 12' }
    ]
  });
  add({
    id: 'c5c', ch: 'c5', lv: 'c', title: '円の 中の 直角三角形', ans: [100, 1], unit: '', tech: ['c4', 'c5'],
    q: 'AB は 円の 直径で、長さは 10。C は 円の上の 点。AC × AC ＋ BC × BC は いくつ？',
    move: 'C は 円の上を うごかせる。',
    view: [-6.6, -6.6, 6.6, 6.6], init: { th: 118 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0), C = G.polar(O, 5, s.th);
      g.P.A = P(-5, 0, { f: 1, ld: 180 }); g.P.B = P(5, 0, { f: 1, ld: 0 }); g.P.C = at(C, { d: 1 }); g.P.O = at(O, { hide: 1 });
      g.circs = [{ c: 'O', r: 5 }];
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'A', b: 'C' }, { a: 'B', b: 'C' }];
      g.dims = [{ a: 'A', b: 'B', text: '10', side: s.th > 0 ? -1 : 1 }];
      return g;
    },
    handles: { C: function (s, p) { var a = G.angDeg(p, pt(0, 0)); s.th = a >= 0 ? G.clamp(a, 16, 164) : G.clamp(a, -164, -16); } },
    watch: [w.len('A', 'C'), w.len('B', 'C'), { t: 'AC×AC ＋ BC×BC', same: 1, ask: 1, f: function (g) { var a = dist(g.P.A, g.P.C), b = dist(g.P.B, g.P.C); return a * a + b * b; } }],
    givens: [gv.len('A', 'B', 10), { t: 'C は AB を 直径と する 円の上', v: 5, f: function (g) { return dist(G.mid(g.P.A, g.P.B), g.P.C); } }],
    answer: function (g) { var a = dist(g.P.A, g.P.C), b = dist(g.P.B, g.P.C); return a * a + b * b; },
    hintLines: [['A', 'B']],
    hints: ['かめ神社の 上級を 思い出そう：直径の 上の 角C は いつも 90°。つまり 直角三角形。', '', 'AC × AC ＋ BC × BC ＝ AB × AB ＝ 10 × 10'],
    steps: [
      { lines: [['A', 'C'], ['B', 'C']], rights: [{ at: 'C', a: 'A', b: 'B' }], text: 'ぐるり180技：直径AB の 上の 角C は 90°。三角形ABC は 直角三角形。' },
      { lines: [['A', 'B']], rights: [{ at: 'C', a: 'A', b: 'B' }], text: 'ましかく技：短い 2辺の ましかくの 合計 ＝ ななめの 辺AB の ましかく。' },
      { lines: [['A', 'B']], text: 'AC × AC ＋ BC × BC ＝ 10 × 10 ＝ 100（C が どこでも 同じ）' }
    ]
  });
  add({
    id: 'c5d', ch: 'c5', lv: 'd', title: 'ななめの 高さ', ans: [48, 5], unit: '', tech: ['c3', 'c5', 'c1'],
    q: 'AB ＝ AC ＝ 10、BC ＝ 12 の 二等辺三角形ABC。B から 辺AC に まっすぐ おろした 線BH の 長さは いくつ？（M は BC の まん中の 点）',
    view: [-2, -2, 14, 9.8], init: {},
    build: function () {
      var g = isoFixed(10, 12);
      g.P.H = at(G.foot(g.P.B, g.P.A, g.P.C), { f: 1, ld: 40 });
      g.segs.push({ a: 'B', b: 'H', k: 'ask' });
      g.dims = [{ a: 'A', b: 'B', text: '10', side: 1 }, { a: 'A', b: 'C', text: '10', side: -1, t: 0.7 }, { a: 'B', b: 'C', text: '12', side: -1, t: 0.25 }, { a: 'B', b: 'H', text: '？', k: 'ask', side: 1, t: 0.62 }];
      g.rights = [{ at: 'H', a: 'B', b: 'A' }];
      return g;
    },
    givens: [gv.len('A', 'B', 10), gv.len('A', 'C', 10), gv.len('B', 'C', 12), gv.perp('B', 'H', 'A', 'C'), gv.on('H', 'A', 'C'), midGiven],
    answer: function (g) { return dist(g.P.B, g.P.H); },
    hintLines: [['A', 'M']],
    hints: ['A と まん中 M を むすぶと、もう 1つの 高さ AM が できる。面積を 2とおりで 表そう。', '', 'AM ＝ 8 だから、面積 ＝ 12 × 8 ÷ 2 ＝ 48。これは 10 × BH ÷ 2 とも 同じ'],
    steps: [
      { lines: [['A', 'M']], rights: [{ at: 'M', a: 'A', b: 'C' }], text: 'わけわけ技＋ましかく技：AM × AM ＝ 10 × 10 − 6 × 6 ＝ 64 → AM ＝ 8' },
      { lines: [['A', 'M'], ['B', 'C']], text: 'はんぶん技：BC を 底辺に すると、面積 ＝ 12 × 8 ÷ 2 ＝ 48' },
      { lines: [['B', 'H'], ['A', 'C']], text: 'AC を 底辺に しても 同じ 面積：10 × BH ÷ 2 ＝ 48 → BH ＝ 48/5' }
    ]
  });

  /* ================= 6. ふくろう天神：そっくり技（相似） ================= */
  add({
    id: 'c6p', ch: 'c6', lv: 'p', title: '2倍の 三角形', ans: [6, 1], unit: '', tech: ['c6'],
    q: '三角形DEF は、三角形ABC を そのまま 2倍に 大きく した 形。AB ＝ 4、AC ＝ 3、DE ＝ 8 のとき、DF の 長さは いくつ？',
    view: [-1.4, -1.6, 15.6, 7.6], init: {},
    build: function () {
      var g = { P: {} }, A = pt(0, 0), B = pt(4, 0), C = pt(0, 3), D = pt(6, 0), E = pt(14, 0);
      var k = dist(D, E) / dist(A, B), F = G.add(D, G.mul(G.sub(C, A), k));
      g.P.A = at(A, { f: 1, ld: 225 }); g.P.B = at(B, { f: 1, ld: 315 }); g.P.C = at(C, { f: 1, ld: 90 });
      g.P.D = at(D, { f: 1, ld: 225 }); g.P.E = at(E, { f: 1, ld: 315 }); g.P.F = at(F, { f: 1, ld: 90 });
      g.polys = [{ pts: ['A', 'B', 'C'] }, { pts: ['D', 'E', 'F'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'D', b: 'E' }, { a: 'E', b: 'F' }, { a: 'F', b: 'D', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '4', side: -1 }, { a: 'A', b: 'C', text: '3', side: 1 }, { a: 'D', b: 'E', text: '8', side: -1 }, { a: 'D', b: 'F', text: '？', k: 'ask', side: 1 }];
      return g;
    },
    givens: [gv.len('A', 'B', 4), gv.len('A', 'C', 3), gv.len('D', 'E', 8),
      { t: '角A ＝ 角D・角B ＝ 角E（同じ形）', v: 0, f: function (g) { return Math.abs(G.angle(g.P.B, g.P.A, g.P.C) - G.angle(g.P.E, g.P.D, g.P.F)) + Math.abs(G.angle(g.P.A, g.P.B, g.P.C) - G.angle(g.P.D, g.P.E, g.P.F)); } }],
    answer: function (g) { return dist(g.P.D, g.P.F); },
    hintLines: [['A', 'C'], ['D', 'F']],
    hints: ['AB（4）が DE（8）に なった。2倍。ほかの 辺も 同じだけ 大きく なる。', '', 'AC の 2倍 → 3 × 2 ＝ ？'],
    steps: [
      { lines: [['A', 'B'], ['D', 'E']], text: 'AB ＝ 4 が DE ＝ 8 に。8 ÷ 4 ＝ 2倍。' },
      { lines: [['A', 'C'], ['D', 'F']], text: '同じ形なら、どの 辺も 同じ 2倍（そっくり技）。' },
      { lines: [['D', 'F']], text: 'DF ＝ 3 × 2 ＝ 6' }
    ]
  });
  add({
    id: 'c6a', ch: 'c6', lv: 'a', title: '平行な 線', ans: [6, 1], unit: '', tech: ['c6'],
    q: '三角形ABC の 中に、BC と 平行な 線DE を ひいた。AD：DB ＝ 2：1、BC ＝ 9 のとき、DE の 長さは いくつ？',
    move: 'A は 自由に うごかせる。',
    view: [-2.4, -2, 11.4, 9.6], init: { x: 3.6, y: 7 },
    build: function (s) {
      var g = { P: {} }, B = pt(0, 0), C = pt(9, 0), A = pt(s.x, s.y);
      var D = G.add(A, G.mul(G.sub(B, A), 2 / 3)), E = G.meet(D, G.sub(C, B), A, G.sub(C, A));
      g.P.A = at(A, { d: 1, ld: 90 }); g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 }); g.P.D = at(D, { ld: 180 }); g.P.E = at(E, { ld: 0 });
      g.polys = [{ pts: ['A', 'D', 'E'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'D', b: 'E', k: 'ask' }];
      g.dims = [{ a: 'B', b: 'C', text: '9', side: -1 }, { a: 'D', b: 'E', text: '？', k: 'ask', side: 1, t: 0.62 }, { a: 'A', b: 'D', text: '②', side: 1, k: 'ratio' }, { a: 'D', b: 'B', text: '①', side: 1, k: 'ratio' }];
      g.pars = [{ a: 'D', b: 'E' }, { a: 'B', b: 'C' }];
      return g;
    },
    handles: { A: function (s, p) { s.x = G.clamp(p.x, -1, 10); s.y = G.clamp(p.y, 4.5, 8.4); } },
    watch: [w.len('A', 'B'), w.len('A', 'D'), w.len('D', 'E', { same: 1, ask: 1 })],
    givens: [gv.len('B', 'C', 9), gv.par('D', 'E', 'B', 'C'), { t: 'AD：DB = 2：1', v: 2, f: function (g) { return dist(g.P.A, g.P.D) / dist(g.P.D, g.P.B); } }, gv.on('D', 'A', 'B'), gv.on('E', 'A', 'C')],
    answer: function (g) { return dist(g.P.D, g.P.E); },
    hintLines: [['A', 'D'], ['D', 'E'], ['E', 'A']],
    hints: ['上の 小さい 三角形ADE は、全体の 三角形ABC と そっくり（同じ形）。AD は AB の 3ぶんの 2。', '', 'DE ＝ BC の 2/3 ＝ 9 × 2 ÷ 3 ＝ ？'],
    steps: [
      { lines: [['A', 'D'], ['D', 'E'], ['E', 'A']], text: 'DE と BC が 平行 → 三角形ADE は 三角形ABC と 同じ形（相似）。' },
      { lines: [['A', 'D'], ['A', 'B']], text: 'AD：AB ＝ 2：3。小さい ほうは 全体の 2/3 の 大きさ。' },
      { lines: [['D', 'E'], ['B', 'C']], text: 'DE ＝ 9 × 2/3 ＝ 6（A が どこでも 同じ）' }
    ]
  });
  add({
    id: 'c6b', ch: 'c6', lv: 'b', title: 'ちょうちょの 形', ans: [4, 1], unit: '', tech: ['c6'],
    q: 'AB と CD は 平行で、あいだの きょりは 10。AB ＝ 6、CD ＝ 9。AD と BC の 交点P から AB までの きょり（PK）は いくつ？',
    move: 'A を うごかすと 上の 辺AB が 左右に すべる。',
    view: [-3.6, -2, 16.4, 11.8], init: { t: 1.6 },
    build: function (s) {
      var g = { P: {} }, C = pt(0, 0), D = pt(9, 0), A = pt(s.t, 10), B = pt(s.t + 6, 10);
      var Pp = G.meet(A, G.sub(D, A), B, G.sub(C, B)), K = G.foot(Pp, A, B);
      g.P.A = at(A, { d: 1, ld: 135 }); g.P.B = at(B, { ld: 45 }); g.P.C = at(C, { f: 1, ld: 225 }); g.P.D = at(D, { f: 1, ld: 315 }); g.P.P = at(Pp, { ld: 0 }); g.P.K = at(K, { ld: 90 });
      g.P.N1 = P(15, 0, { hide: 1 }); g.P.N2 = P(15, 10, { hide: 1 }); g.P.M1 = P(9, 0, { hide: 1 }); g.P.M2 = P(15, 0, { hide: 1 }); g.P.M3 = P(12, 10, { hide: 1 }); g.P.M4 = P(15, 10, { hide: 1 });
      g.polys = [{ pts: ['A', 'B', 'P'] }, { pts: ['C', 'D', 'P'] }];
      g.segs = [{ a: 'M1', b: 'M2', k: 'dash' }, { a: 'M3', b: 'M4', k: 'dash' }, { a: 'A', b: 'B' }, { a: 'C', b: 'D' }, { a: 'A', b: 'D' }, { a: 'B', b: 'C' }, { a: 'P', b: 'K', k: 'ask' }, { a: 'N1', b: 'N2', k: 'dim' }];
      g.dims = [{ a: 'A', b: 'B', text: '6', side: 1, t: 0.8 }, { a: 'C', b: 'D', text: '9', side: -1 }, { a: 'N1', b: 'N2', text: '10', side: -1 }, { a: 'P', b: 'K', text: '？', k: 'ask', side: 1 }];
      g.pars = [{ a: 'A', b: 'B', t: 0.25 }, { a: 'C', b: 'D', t: 0.25 }];
      g.rights = [{ at: 'K', a: 'P', b: 'B' }];
      return g;
    },
    handles: { A: function (s, p) { s.t = G.clamp(p.x, -2.6, 5.6); } },
    watch: [w.len('P', 'A'), w.len('P', 'D'), { t: 'P から AB までの きょり', same: 1, ask: 1, f: function (g) { return G.distLine(g.P.P, g.P.A, g.P.B); } }],
    givens: [gv.len('A', 'B', 6), gv.len('C', 'D', 9), gv.par('A', 'B', 'C', 'D'), gv.height('A', 'C', 'D', 10), gv.on('P', 'A', 'D'), gv.on('P', 'B', 'C'), gv.perp('P', 'K', 'A', 'B'), gv.on('K', 'A', 'B')],
    answer: function (g) { return G.distLine(g.P.P, g.P.A, g.P.B); },
    hintLines: [['A', 'B'], ['C', 'D']],
    hints: ['上の 三角形PAB と 下の 三角形PDC は そっくり（同じ形）。大きさの 比は AB：CD ＝ 6：9 ＝ 2：3。', '', '高さも 2：3 に 分かれる。10 を 2：3 に 分けると、上は 10 × 2 ÷ 5 ＝ ？'],
    steps: [
      { lines: [['A', 'B'], ['B', 'P'], ['P', 'A']], text: 'AB と CD が 平行 → 上の 三角形PAB と 下の 三角形PDC は 同じ形（相似）。' },
      { lines: [['A', 'B'], ['C', 'D']], text: '大きさの 比は AB：CD ＝ 6：9 ＝ 2：3。高さも 2：3。' },
      { lines: [['P', 'K']], text: 'あいだの 10 を 2：3 に 分ける → 上は 10 × 2/5 ＝ 4' }
    ]
  });
  add({
    id: 'c6c', ch: 'c6', lv: 'c', title: '台形の よこ線', ans: [5, 1], unit: '', tech: ['c3', 'c6'],
    q: '台形ABCD は AD と BC が 平行で、AD ＝ 3、BC ＝ 9。AE：EB ＝ 1：2 の 点E から BC に 平行な 線を ひき、CD と 交わる 点を F とする。EF の 長さは いくつ？',
    move: 'A を うごかすと 台形の 形が かわる（AD ＝ 3 の まま）。',
    view: [-3.4, -1.8, 11.4, 9.6], init: { x: 2, y: 6.6 },
    build: function (s) {
      var g = { P: {} }, B = pt(0, 0), C = pt(9, 0), A = pt(s.x, s.y), D = pt(s.x + 3, s.y);
      var E = G.add(A, G.mul(G.sub(B, A), 1 / 3)), F = G.meet(E, G.sub(C, B), D, G.sub(C, D));
      g.P.A = at(A, { d: 1, ld: 135 }); g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 }); g.P.D = at(D, { ld: 45 });
      g.P.E = at(E, { ld: 180 }); g.P.F = at(F, { ld: 0 });
      g.polys = [{ pts: ['A', 'B', 'C', 'D'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }, { a: 'E', b: 'F', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'D', text: '3', side: 1 }, { a: 'B', b: 'C', text: '9', side: -1 }, { a: 'E', b: 'F', text: '？', k: 'ask', side: 1, t: 0.62 },
        { a: 'A', b: 'E', text: '①', side: 1, k: 'ratio' }, { a: 'E', b: 'B', text: '②', side: 1, k: 'ratio' }];
      g.pars = [{ a: 'A', b: 'D' }, { a: 'E', b: 'F' }, { a: 'B', b: 'C' }];
      return g;
    },
    handles: { A: function (s, p) { s.x = G.clamp(p.x, -1.5, 6.5); s.y = G.clamp(p.y, 4, 8); } },
    watch: [w.len('A', 'B'), w.len('C', 'D'), w.len('E', 'F', { same: 1, ask: 1 })],
    givens: [gv.len('A', 'D', 3), gv.len('B', 'C', 9), gv.par('A', 'D', 'B', 'C'), { t: 'AE：EB = 1：2', v: 0.5, f: function (g) { return dist(g.P.A, g.P.E) / dist(g.P.E, g.P.B); } }, gv.on('E', 'A', 'B'), gv.on('F', 'C', 'D'), gv.par('E', 'F', 'B', 'C')],
    answer: function (g) { return dist(g.P.E, g.P.F); },
    hintLines: [['A', 'C']],
    hints: ['対角線AC を ひくと、EF が 左と 右の 2つの 部分に 分かれる。それぞれ そっくりな 三角形の 辺。', '', 'EF ＝ 9 × 1/3 ＋ 3 × 2/3'],
    steps: [
      { lines: [['A', 'C']], text: 'わけわけ技：対角線AC を ひく。EF を 左と 右に 分けて 考える。' },
      { lines: [['A', 'C'], ['A', 'B'], ['B', 'C']], text: 'そっくり技：三角形ABC の 中で、AE は AB の 1/3 → 左の 部分 ＝ 9 × 1/3 ＝ 3' },
      { lines: [['A', 'C'], ['A', 'D'], ['C', 'D'], ['E', 'F']], text: '三角形ACD の 中で、右の 部分 ＝ 3 × 2/3 ＝ 2。EF ＝ 3 ＋ 2 ＝ 5' }
    ]
  });
  add({
    id: 'c6d', ch: 'c6', lv: 'd', title: '三角形の 中の ましかく', ans: [2, 1], unit: '', tech: ['c6'],
    q: '直角三角形ABC（AB ＝ 3、BC ＝ 6、角B が 直角）の 中に、B を 1つの 角に した ましかく（正方形）BQSR が ぴったり 入っている（S は ななめの 辺の上）。ましかくの 1辺は いくつ？',
    view: [-1.6, -1.6, 7.6, 4.6], init: {},
    build: function () {
      var g = { P: {} }, A = pt(0, 3), B = pt(0, 0), C = pt(6, 0);
      /* S：ななめの 辺AC と、B から 45° に のびる 線（たてと よこが 同じ 長さに なる 所）の 交点 */
      var S = G.meet(A, G.sub(C, A), B, G.dir(45));
      g.P.A = at(A, { f: 1, ld: 135 }); g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 });
      g.P.S = at(S, { f: 1, ld: 45 }); g.P.Q = at(G.foot(S, B, C), { f: 1, ld: 270 }); g.P.R = at(G.foot(S, A, B), { f: 1, ld: 180 });
      g.polys = [{ pts: ['A', 'B', 'C'] }, { pts: ['B', 'Q', 'S', 'R'], k: 'ask' }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'Q', b: 'S', k: 'ask' }, { a: 'S', b: 'R', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '3', side: 1, t: 0.8, off: 22 }, { a: 'B', b: 'C', text: '6', side: -1, t: 0.7, off: 30 }, { a: 'Q', b: 'S', text: '？', k: 'ask', side: -1 }];
      g.rights = [{ at: 'Q', a: 'S', b: 'C' }, { at: 'R', a: 'S', b: 'A' }];
      return g;
    },
    givens: [gv.len('A', 'B', 3), gv.len('B', 'C', 6), gv.perp('A', 'B', 'B', 'C'), gv.on('S', 'A', 'C'), gv.on('Q', 'B', 'C'), gv.on('R', 'A', 'B'),
      { t: 'BQSR は ましかく（4辺が 同じ・角が 直角）', v: 0, f: function (g) { var q = dist(g.P.B, g.P.Q); return Math.abs(dist(g.P.Q, g.P.S) - q) + Math.abs(dist(g.P.S, g.P.R) - q) + Math.abs(dist(g.P.R, g.P.B) - q) + Math.abs(G.dot(G.sub(g.P.S, g.P.Q), G.sub(g.P.B, g.P.Q))); } }],
    answer: function (g) { return dist(g.P.Q, g.P.S); },
    hintLines: [['S', 'Q'], ['Q', 'C'], ['C', 'S']],
    hints: ['右下の 小さい 三角形SQC は、全体の 三角形ABC と そっくり。たて：よこ ＝ 3：6 ＝ 1：2。', '', '1辺を □ と すると、QC ＝ □ の 2倍。BC ＝ □ ＋ □×2 ＝ 6'],
    steps: [
      { lines: [['S', 'Q'], ['Q', 'C'], ['C', 'S']], text: 'SQ は AB と 平行 → 三角形SQC は 三角形ABC と 同じ形（相似）。' },
      { lines: [['A', 'B'], ['B', 'C']], text: '全体は たて 3：よこ 6 ＝ 1：2。だから QC は SQ（＝1辺）の 2倍。' },
      { lines: [['B', 'Q'], ['Q', 'C']], text: 'BC ＝ 1辺 ＋ 1辺×2 ＝ 6 → 1辺×3 ＝ 6 → 1辺 ＝ 2' }
    ]
  });

  function byCh(id) { for (var i = 0; i < CH.length; i++) if (CH[i].id === id) return CH[i]; return null; }
  CH.forEach(function (c, i) { c.index = i; });
  L.forEach(function (p, i) {
    p.index = i; p.kind = p.lv === 'p' ? 'practice' : 'main'; p.level = LEVELS[p.lv]; p.chapter = byCh(p.ch);
    p.movable = !!p.handles; p.handles = p.handles || {}; p.watch = p.watch || [];
    if (!p.move) p.move = 'この 図は 形が 1つに 決まるので うごかせない。じっくり 見て 考えよう。';
    /* ヒント②：使う 技（カード）を さす */
    p.hints[1] = p.tech.map(function (id) { var c = byCh(id); return '「' + c.tech + '」（' + c.name + '）'; }).join(' ＋ ') + ' を 使おう。' + byCh(p.tech[0]).rule + '。';
  });

  /* ================= お手本アニメ（章の はじめ）：build ＝ 図、scenes ＝ コマ（d 秒・a→b に 動く・cap 字幕） ================= */
  function lerpTri(s) {
    var g = { P: {} };
    g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(10, 0, { f: 1, ld: 315 }); g.P.A = P(s.x, s.y, { d: 1, ld: 90 });
    g.polys = [{ pts: ['A', 'B', 'C'] }];
    g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
    return g;
  }
  var INTRO = {
    c1: {
      view: [-1.6, -1.8, 7.6, 5.6],
      build: function (s) {
        var g = { P: {} };
        g.P.A = P(0, 0, { f: 1, ld: 225 }); g.P.B = P(6, 0, { f: 1, ld: 315 }); g.P.C = P(6, 4, { f: 1, ld: 45 }); g.P.D = P(0, 4, { f: 1, ld: 135 });
        g.P.P = P(s.t, 4, { d: 1, ld: 90, hide: s.tri < 0.5 ? 1 : 0 }); g.P.H = P(s.t, 0, { ld: 270, hide: s.tri < 0.5 || s.t > 5.9 ? 1 : 0 });
        g.polys = s.tri < 0.5 ? [{ pts: ['A', 'B', 'C', 'D'], fill: 'rgba(31,111,184,.14)' }] : [{ pts: ['A', 'B', 'P'] }];
        g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }];
        if (s.tri >= 0.5) g.segs.push({ a: 'A', b: 'P' }, { a: 'B', b: 'P' });
        g.dims = [{ a: 'A', b: 'B', text: '6', side: -1, off: 30 }, { a: 'B', b: 'C', text: '4', side: -1 }];
        return g;
      },
      watch: [{ t: '長方形の 面積', same: 1, f: function () { return 24; } }, { t: '三角形の 面積', same: 1, f: function (g) { return g.P.P.hide ? NaN : G.area(g.P.A, g.P.B, g.P.P); } }],
      scenes: [
        { d: 4, a: { t: 6, tri: 0 }, cap: '長方形の 面積は「よこ × たて」。6 × 4 ＝ 24。' },
        { d: 4.5, a: { t: 6, tri: 1 }, hl: [['A', 'P']], cap: 'ななめに 切ると、同じ 三角形が 2つ。三角形は 長方形の はんぶん ＝ 12。', big: '24 ÷ 2 ＝ 12' },
        { d: 5, a: { t: 6, tri: 1 }, b: { t: 2, tri: 1 }, finger: 'P', cap: 'てっぺんを 上の 辺で うごかしても…面積は 12 の まま！' },
        { d: 5, a: { t: 2, tri: 1 }, aux: [['P', 'H']], cap: 'まっすぐ 線を おろすと 長方形が 2つ。左も 右も、三角形は その はんぶん。' },
        { d: 5, a: { t: 2, tri: 1 }, b: { t: 4.4, tri: 1 }, aux: [['P', 'H']], finger: 'P', cap: 'だから 三角形の 面積 ＝ 底辺 × 高さ ÷ 2。これが「はんぶん技」。', big: '6 × 4 ÷ 2 ＝ 12' }
      ]
    },
    c2: {
      view: [-3.6, -2, 13.4, 7.8],
      build: function (s) { return slideTri(s, 8, 6, -3, 11); },
      watch: [w.len('A', 'B'), w.len('A', 'C'), w.area('A', 'B', 'C')],
      scenes: [
        { d: 4, a: { t: 3 }, aux: [['A', 'H']], cap: '底辺 8・高さ 6 の 三角形。はんぶん技で 8 × 6 ÷ 2 ＝ 24。', big: '8 × 6 ÷ 2 ＝ 24' },
        { d: 5, a: { t: 3 }, b: { t: 9.6 }, finger: 'A', cap: 'てっぺん A を、底辺と 平行な 線の上で すべらせる。' },
        { d: 5, a: { t: 9.6 }, b: { t: -1.6 }, finger: 'A', cap: '辺の 長さ（青）は かわる。でも 面積（赤）は 24 の まま！' },
        { d: 4.5, a: { t: -1.6 }, b: { t: 0 }, finger: 'A', aux: [['A', 'H']], cap: '底辺も 高さも 同じだから。考えやすい 形（直角三角形）に して よい。' },
        { d: 4, a: { t: 0 }, cap: 'すべらせても 面積は 同じ。これが「すべらせ技」。', big: '面積は かわらない' }
      ]
    },
    c3: {
      view: [-3.4, -2, 13.4, 7.8],
      build: function (s) {
        var g = { P: {} };
        g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(10, 0, { f: 1, ld: 315 }); g.P.M = P(5, 0, { f: 1, ld: 270 }); g.P.A = P(s.t, 6, { d: 1, ld: 90 });
        g.polys = s.split > 0.5 ? [{ pts: ['A', 'B', 'M'], fill: 'rgba(245,194,27,.30)' }, { pts: ['A', 'M', 'C'], fill: 'rgba(31,111,184,.18)' }] : [{ pts: ['A', 'B', 'C'] }];
        g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
        g.ticks = [{ a: 'B', b: 'M', n: 1 }, { a: 'M', b: 'C', n: 1 }];
        g.dims = [{ a: 'B', b: 'M', text: '5', side: -1, off: 30, t: 0.3 }, { a: 'M', b: 'C', text: '5', side: -1, off: 30, t: 0.7 }];
        return g;
      },
      watch: [w.len('A', 'M'), w.area('A', 'B', 'M', { t: '左の 面積' }), w.area('A', 'M', 'C', { t: '右の 面積' })],
      scenes: [
        { d: 4, a: { t: 3.4, split: 0 }, cap: '面積 30 の 三角形。線を 1本 ひいて、2つに 分けてみよう。' },
        { d: 4.5, a: { t: 3.4, split: 1 }, aux: [['A', 'M']], finger: 'M', cap: 'A と、底辺の まん中 M を むすぶ。' },
        { d: 5, a: { t: 3.4, split: 1 }, aux: [['A', 'M']], cap: '左と 右は、底辺が 5 ずつ・高さも 同じ。だから 面積も 同じ 15 ずつ。', big: '15 ＋ 15 ＝ 30' },
        { d: 5, a: { t: 3.4, split: 1 }, b: { t: 10.5, split: 1 }, aux: [['A', 'M']], finger: 'A', cap: 'A を うごかしても、いつも まっぷたつ！' },
        { d: 4.5, a: { t: 10.5, split: 1 }, b: { t: 6, split: 1 }, aux: [['A', 'M']], cap: '分けて、1つずつ 求めて、足す。これが「わけわけ技」。' }
      ]
    },
    c4: {
      view: [-2.4, -2.2, 12.4, 9.6],
      build: function (s) {
        var g = lerpTri(s), b = clampA(G.angle(g.P.A, g.P.B, g.P.C)), c = clampA(G.angle(g.P.A, g.P.C, g.P.B));
        g.angs = [{ at: 'A', a: 'B', b: 'C', text: s.par > 0.5 ? '' : (180 - b - c) + '°' }, { at: 'B', a: 'C', b: 'A', text: s.par > 0.5 ? '' : b + '°' }, { at: 'C', a: 'A', b: 'B', text: s.par > 0.5 ? '' : c + '°' }];
        g.P.L = P(s.x - 4.2, s.y, { hide: s.par > 0.5 ? 0 : 1, lb: '', tap: 0 }); g.P.R = P(s.x + 4.2, s.y, { hide: s.par > 0.5 ? 0 : 1, lb: '', tap: 0 });
        return g;
      },
      watch: [w.ang('B', 'A', 'C'), w.ang('A', 'B', 'C'), w.ang('A', 'C', 'B'), { t: '3つの 合計', u: '°', same: 1, f: function () { return 180; } }],
      scenes: [
        { d: 4, a: { x: 3.4, y: 6, par: 0 }, cap: '三角形の 3つの 角を はかってみよう。' },
        { d: 5, a: { x: 3.4, y: 6, par: 0 }, b: { x: 8, y: 4, par: 0 }, finger: 'A', cap: '形を かえると、角は 1つ 1つ かわる（青）。' },
        { d: 5, a: { x: 8, y: 4, par: 0 }, b: { x: 2, y: 7.6, par: 0 }, finger: 'A', cap: 'でも 3つの 合計（赤）は、いつも 180°！' },
        { d: 5.5, a: { x: 5, y: 6.4, par: 1 }, hl: [['L', 'R']], marks: [{ at: 'A', a: 'L', b: 'B', text: '●', tr: 34 }, { at: 'B', a: 'C', b: 'A', text: '●', tr: 34 }, { at: 'A', a: 'R', b: 'C', text: '×', tr: 34 }, { at: 'C', a: 'A', b: 'B', text: '×', tr: 34 }], cap: 'A を 通る 平行な 線を ひくと、同じ 角（●と×）が 上に うつる。3つの 角が まっすぐに ならぶから 180°。' },
        { d: 4.5, a: { x: 5, y: 6.4, par: 0 }, cap: '2つ わかれば、のこりは 180 から ひくだけ。これが「ぐるり180技」。', big: '角A ＋ 角B ＋ 角C ＝ 180°' }
      ]
    },
    c5: {
      view: [-3.6, -4.6, 7.6, 7.6],
      build: function (s) {
        var g = { P: {} }, a = 3, b = s.b, A = pt(0, a), B = pt(0, 0), C = pt(b, 0);
        g.P.A = at(A, { f: 1, lb: '', tap: 0 }); g.P.B = at(B, { f: 1, lb: '', tap: 0 }); g.P.C = at(C, { d: 1, lb: '', tap: 0 });
        var n = G.perp(G.sub(A, C));   /* ななめの 辺の 外がわ */
        g.P.S1 = P(-a, 0, { hide: 1 }); g.P.S2 = P(-a, a, { hide: 1 });
        g.P.T1 = P(0, -b, { hide: 1 }); g.P.T2 = P(b, -b, { hide: 1 });
        g.P.U1 = at(G.sub(C, n), { hide: 1 }); g.P.U2 = at(G.sub(A, n), { hide: 1 });
        g.polys = [{ pts: ['A', 'B', 'C'] }];
        if (s.sq > 0.5) g.polys.push({ pts: ['A', 'B', 'S1', 'S2'], fill: 'rgba(31,111,184,.20)' }, { pts: ['B', 'C', 'T2', 'T1'], fill: 'rgba(62,127,79,.22)' });
        if (s.sq > 1.5) g.polys.push({ pts: ['C', 'A', 'U2', 'U1'], fill: 'rgba(214,69,43,.20)' });
        g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
        if (s.sq > 0.5) g.segs.push({ a: 'B', b: 'S1', k: 'thin' }, { a: 'S1', b: 'S2', k: 'thin' }, { a: 'S2', b: 'A', k: 'thin' }, { a: 'B', b: 'T1', k: 'thin' }, { a: 'T1', b: 'T2', k: 'thin' }, { a: 'T2', b: 'C', k: 'thin' });
        if (s.sq > 1.5) g.segs.push({ a: 'C', b: 'U1', k: 'thin' }, { a: 'U1', b: 'U2', k: 'thin' }, { a: 'U2', b: 'A', k: 'thin' });
        g.rights = [{ at: 'B', a: 'A', b: 'C' }];
        var r1 = function (v) { return Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(1); };
        g.dims = [{ a: 'A', b: 'B', text: '3', side: -1 }, { a: 'B', b: 'C', text: r1(b), side: -1 }, { a: 'A', b: 'C', text: s.sq > 1.5 ? r1(dist(A, C)) : '？', side: 1, k: 'ask', off: 16 }];
        return g;
      },
      watch: [{ t: '小さい ましかく 2つの 合計', f: function (g) { var a = dist(g.P.A, g.P.B), b = dist(g.P.B, g.P.C); return a * a + b * b; } },
        { t: '大きい ましかく', f: function (g) { var c = dist(g.P.A, g.P.C); return c * c; } },
        { t: '2つの 差', same: 1, f: function () { return 0; } }],
      scenes: [
        { d: 4, a: { b: 4, sq: 0 }, cap: '直角三角形。直角を はさむ 辺が 3 と 4 のとき、ななめの 辺は？' },
        { d: 5, a: { b: 4, sq: 1 }, cap: '短い 2辺に ましかく（正方形）を くっつける。面積は 3×3＝9 と 4×4＝16。', big: '9 ＋ 16 ＝ 25' },
        { d: 5, a: { b: 4, sq: 2 }, cap: 'ななめの 辺の ましかくは、ちょうど その 合計 25！ 5×5＝25 だから ななめは 5。', big: '5 × 5 ＝ 25' },
        { d: 5.5, a: { b: 4, sq: 2 }, b: { b: 3, sq: 2 }, finger: 'C', cap: '形を かえても、「小さい 2つの 合計 ＝ 大きい 1つ」は かわらない。' },
        { d: 4.5, a: { b: 3, sq: 2 }, b: { b: 4, sq: 2 }, cap: '直角三角形なら いつでも 使える。これが「ましかく技」（三平方の定理）。' }
      ]
    },
    c6: {
      view: [-2.4, -2.2, 12.4, 9.6],
      build: function (s) {
        var g = lerpTri(s), A = g.P.A, B = g.P.B, C = g.P.C;
        g.P.D = at(G.add(A, G.mul(G.sub(B, A), s.k)), { ld: 180 }); g.P.E = at(G.add(A, G.mul(G.sub(C, A), s.k)), { ld: 0 });
        g.polys = [{ pts: ['A', 'B', 'C'], fill: 'rgba(31,111,184,.10)' }, { pts: ['A', 'D', 'E'] }];
        g.segs.push({ a: 'D', b: 'E', k: 'ask' });
        g.pars = [{ a: 'D', b: 'E' }, { a: 'B', b: 'C' }];
        return g;
      },
      watch: [w.len('A', 'B'), w.len('D', 'E', { t: 'よこ線DE' }),
        { t: 'AD ÷ AB', same: 1, f: function (g) { return dist(g.P.A, g.P.D) / dist(g.P.A, g.P.B); }, dp: 2 },
        { t: 'DE ÷ BC', same: 1, f: function (g) { return dist(g.P.D, g.P.E) / dist(g.P.B, g.P.C); }, dp: 2 }],
      scenes: [
        { d: 4, a: { x: 4, y: 7, k: 0.5 }, cap: '三角形の 中に、底辺（10）と 平行な 線DE を ひく。' },
        { d: 5, a: { x: 4, y: 7, k: 0.5 }, hl: [['A', 'D'], ['D', 'E'], ['E', 'A']], cap: '上の 小さい 三角形は、全体と そっくり 同じ形（相似）。大きさだけ ちがう。' },
        { d: 5, a: { x: 4, y: 7, k: 0.5 }, cap: 'AD が AB の 半分（0.5）なら、DE も BC の 半分。10 ÷ 2 ＝ 5。', big: 'DE ＝ 10 × 1/2 ＝ 5' },
        { d: 5.5, a: { x: 4, y: 7, k: 0.5 }, b: { x: 8, y: 5, k: 0.5 }, finger: 'A', cap: '形を かえても、2つの 比（赤）は いつも そろう。' },
        { d: 5, a: { x: 8, y: 5, k: 0.5 }, b: { x: 5, y: 7, k: 0.5 }, cap: 'わかっている 辺の 比を、知りたい 辺に 使う。これが「そっくり技」。' }
      ]
    }
  };

  /* 今日の算額：日付（YYYY-MM-DD）から 本番の 問題 1つ。同じ 日付なら みんな 同じ */
  var MAIN = L.filter(function (p) { return p.kind === 'main'; });
  function dailyIndex(dateStr) {
    var h = 2166136261 >>> 0, s = 'sangaku:' + dateStr;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
    return (h >>> 0) % MAIN.length;
  }
  function dateStr(d) {
    d = d || new Date();
    function z(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }
  function fmt(v, wt) {
    if (!isFinite(v)) return '—';
    var dp = wt && wt.dp ? wt.dp : 1, r = Math.round(v);
    return (Math.abs(v - r) < 0.005 ? String(r) : v.toFixed(dp)) + ((wt && wt.u) || '');
  }

  var D = {
    parts: PARTS, chapters: CH, problems: L, mains: MAIN, intro: INTRO, levels: LEVELS, MAX_LINES: 3,
    byId: function (id) { for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; },
    chapter: byCh,
    chaptersOf: function (partId) { return CH.filter(function (c) { return c.part === partId; }); },
    ofChapter: function (id) { return L.filter(function (p) { return p.ch === id; }); },
    mainsOf: function (id) { return MAIN.filter(function (p) { return p.ch === id; }); },
    practiceOf: function (id) { return L.filter(function (p) { return p.ch === id && p.kind === 'practice'; })[0] || null; },
    newState: function (p) { return JSON.parse(JSON.stringify(p.init)); },
    starsFor: function (hints) { return hints <= 0 ? 3 : hints === 1 ? 2 : 1; },
    dailyIndex: dailyIndex, dateStr: dateStr, fmt: fmt
  };
  root.SangakuData = D;
  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
