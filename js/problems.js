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
    { id: 'p2', name: '第2部', title: '円と 四角形の 崩し方', sub: '中学の 図形の つづき（円・四角形・立体の 切り口）' },
    { id: 'p3', name: '第3部', title: '角度と 長さの 崩し方', sub: '高校の 図形（三角比・正弦定理・余弦定理）。答えに √ が 出てくる' }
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
      lead: 'そっくりな 三角形を 見つければ、長さが わかる。' },
    /* ---- 第2部 ---- */
    { id: 'c7', part: 'p2', name: 'りす神社', tech: 'おなじ半径技', color: '#B5651D',
      rule: '円の 中心から 円の上の 点までは、どこも 同じ 長さ（半径）。中心と むすぶと 二等辺三角形が できる',
      lead: '円の 中には、二等辺三角形が かくれている。' },
    { id: 'c8', part: 'p2', name: 'つばめ八幡', tech: '円周角技', color: '#2E5E9E',
      rule: '同じ 弧を 見る 円周角は どこでも 等しく、中心角の 半分',
      lead: '円の上の 角には、かわらない きまりが ある。' },
    { id: 'c9', part: 'p2', name: 'かえる稲荷', tech: 'ぴったり接線技', color: '#4E9A4E',
      rule: '接線は、接点を 通る 半径と 直角に 交わる。円の 外の 1点から ひいた 2本の 接線は 同じ 長さ',
      lead: '円に ぴたっと ふれる 線には、直角が かくれている。' },
    { id: 'c10', part: 'p2', name: 'しか明神', tech: '対角線技', color: '#9B6B43',
      rule: '平行四辺形の 対角線は、たがいの まん中で 交わる（ひし形なら 直角に 交わる）',
      lead: '四角形は、対角線を ひくと 三角形に なる。' },
    { id: 'c11', part: 'p2', name: 'くま天神', tech: '外の円・中の円技', color: '#6B4E9B',
      rule: '中の 円：中心と 角を むすぶと、面積 ＝ 半径 × まわりの 長さ ÷ 2。接する 円どうしは、中心の きょり ＝ 半径の 合計（内がわなら 差）',
      lead: '円と 三角形、円と 円。中心を むすぶと 見えてくる。' },
    { id: 'c12', part: 'p2', name: 'つる神宮', tech: '切り口技', color: '#C2475B',
      rule: '立体は、切り口や ひらいた 面を 平らな 図に かき直すと、三角形の 技が 使える',
      lead: '箱や すいも、平らに すれば 三角形。' },
    /* ---- 第3部 ---- */
    { id: 'c13', part: 'p3', name: 'とんび神社', tech: 'さんかく定規技', color: '#C77B1E',
      rule: '45° の 直角三角形は 辺の 比が 1：1：√2。30°・60° の 直角三角形は 1：2：√3',
      lead: '2まいの さんかく定規の 形を おぼえれば、√ も こわくない。' },
    { id: 'c14', part: 'p3', name: 'いるか八幡', tech: '比の名前技', color: '#1E8FA8',
      rule: '直角三角形の 辺の 比の 名前：sin ＝ むかい ÷ ななめ、cos ＝ となり ÷ ななめ、tan ＝ むかい ÷ となり',
      lead: 'sin・cos・tan は、辺の 比に つけた 名前。' },
    { id: 'c15', part: 'p3', name: 'おおかみ稲荷', tech: '面積の サイン技', color: '#5E6B7A',
      rule: '三角形の 面積 ＝ 1/2 × 2つの 辺 × sin（はさむ 角）',
      lead: '高さが なくても、2辺と はさむ 角で 面積が 出せる。' },
    { id: 'c16', part: 'p3', name: 'たか明神', tech: '正弦定理技', color: '#8A4B2A',
      rule: '辺 ÷ sin（むかいの 角）は どの 辺でも 同じで、外の 円の 直径に なる',
      lead: '三角形と、それを つつむ 円の 関係。' },
    { id: 'c17', part: 'p3', name: 'りゅう天神', tech: '余弦定理技', color: '#2E7D5B',
      rule: 'a×a ＝ b×b ＋ c×c − 2×b×c×cos（はさむ 角）。直角で なくても 使える ましかく技',
      lead: 'ましかく技の ひろがり。どんな 三角形でも。' },
    { id: 'c18', part: 'p3', name: 'ほうおう神宮', tech: 'くみあわせ技', color: '#C0392B',
      rule: 'わからない 長さは、三角形を 見つけて、これまでの 技を つないで 出す',
      lead: 'さいごの 神社。ぜんぶの 技を つなごう。' }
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

  /* ====================================================================================
     第2部　円と 四角形の 崩し方（7〜12）
     ==================================================================================== */
  function ptsF(g, o) { for (var k in o) g.P[k] = at(o[k], { f: 1 }); return g; }          // ぜんぶ 固定の 点
  function onCircle(names, r) { return { t: names.join('・') + ' は 円O の上（半径 ' + r + '）', v: 0, f: function (g) { var e = 0; names.forEach(function (n) { e += Math.abs(dist(g.P.O, g.P[n]) - r); }); return e; } }; }
  /* 内心：2つの 角の 二等分線の 交点 */
  function incenter(A, B, C) {
    return G.meet(B, G.add(G.unit(G.sub(A, B)), G.unit(G.sub(C, B))), C, G.add(G.unit(G.sub(A, C)), G.unit(G.sub(B, C))));
  }
  var inGiven = { t: '円I は 3つの 辺に 接する（I から 3辺まで 同じ きょり ＝ 半径）', v: 0, f: function (g) { var r = g.vals.r, I = g.P.I; return Math.abs(G.distLine(I, g.P.A, g.P.B) - r) + Math.abs(G.distLine(I, g.P.B, g.P.C) - r) + Math.abs(G.distLine(I, g.P.C, g.P.A) - r); } };

  /* ================= 7. りす神社：おなじ半径技 ================= */
  add({
    id: 'c7p', ch: 'c7', lv: 'p', title: '半径は どこも 同じ', ans: [10, 1], unit: '', tech: ['c7'],
    q: 'A・B は 円O（半径 5）の上の 点。OA ＋ OB は いくつ？',
    move: 'A は 円の上を うごかせる。OA の 長さを 見てみよう。',
    view: [-6.8, -6.8, 6.8, 6.8], init: { th: 130 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0);
      g.P.O = at(O, { f: 1, ld: 270 }); g.P.B = at(G.polar(O, 5, -30), { f: 1 }); g.P.A = at(G.polar(O, 5, s.th), { d: 1 });
      g.circs = [{ c: 'O', r: 5 }];
      g.polys = [{ pts: ['O', 'A', 'B'] }];
      g.segs = [{ a: 'O', b: 'A' }, { a: 'O', b: 'B' }, { a: 'A', b: 'B', k: 'thin' }];
      return g;
    },
    handles: { A: function (s, p) { var a = G.angDeg(p, pt(0, 0)); if (a < -30) a += 360; s.th = G.clamp(a, 5, 295); } },
    watch: [w.len('A', 'B'), w.len('O', 'A', { t: 'OA', same: 1 }), w.len('O', 'B', { t: 'OB', same: 1 })],
    givens: [gv.len('O', 'A', 5), gv.len('O', 'B', 5)],
    answer: function (g) { return dist(g.P.O, g.P.A) + dist(g.P.O, g.P.B); },
    hintLines: [['O', 'A'], ['O', 'B']],
    hints: ['OA も OB も、中心から 円の上の 点までの 長さ ＝ 半径。', '', '5 ＋ 5 ＝ ？'],
    steps: [
      { lines: [['O', 'A']], text: 'OA は 半径だから 5。A を どこへ うごかしても 5。' },
      { lines: [['O', 'B']], text: 'OB も 半径だから 5。' },
      { lines: [['O', 'A'], ['O', 'B']], text: 'OA ＋ OB ＝ 5 ＋ 5 ＝ 10（三角形OAB は 二等辺三角形）' }
    ]
  });
  add({
    id: 'c7a', ch: 'c7', lv: 'a', title: 'かくれた 二等辺三角形', ans: [50, 1], unit: '°', tech: ['c7', 'c4'],
    q: 'A・B は 円O の上の 点。角AOB ＝ 80° のとき、角OAB は 何度？',
    view: [-6.6, -6.6, 6.6, 6.6], init: {},
    build: function () {
      var g = { P: {} }, O = pt(0, 0);
      g.P.O = at(O, { f: 1, ld: 90 }); g.P.A = at(G.polar(O, 5, 230), { f: 1 }); g.P.B = at(G.polar(O, 5, 310), { f: 1 });
      g.circs = [{ c: 'O', r: 5 }];
      g.polys = [{ pts: ['O', 'A', 'B'] }];
      g.segs = [{ a: 'O', b: 'A' }, { a: 'O', b: 'B' }, { a: 'A', b: 'B' }];
      g.angs = [{ at: 'O', a: 'A', b: 'B', text: '80°' }, { at: 'A', a: 'B', b: 'O', text: '？', k: 'ask' }];
      return g;
    },
    givens: [gv.ang('A', 'O', 'B', 80), onCircle(['A', 'B'], 5)],
    answer: function (g) { return G.angle(g.P.O, g.P.A, g.P.B); },
    hintLines: [['O', 'A'], ['O', 'B']],
    hints: ['OA ＝ OB（どちらも 半径）。三角形OAB は 二等辺三角形で、下の 2つの 角は 等しい。', '', '（180 − 80）÷ 2 ＝ ？'],
    steps: [
      { lines: [['O', 'A'], ['O', 'B']], text: 'おなじ半径技：OA ＝ OB。三角形OAB は 二等辺三角形。' },
      { lines: [['A', 'B']], marks: [{ at: 'A', a: 'B', b: 'O', text: '●' }, { at: 'B', a: 'O', b: 'A', text: '●' }], text: '下の 2つの 角（●）は 等しい。ぐるり180技：80 ＋ ● ＋ ● ＝ 180' },
      { lines: [['O', 'A'], ['A', 'B']], text: '● ＝（180 − 80）÷ 2 ＝ 50°' }
    ]
  });
  add({
    id: 'c7b', ch: 'c7', lv: 'b', title: '弦までの きょり', ans: [3, 1], unit: '', tech: ['c7', 'c5'],
    q: '半径 5 の 円O に、長さ 8 の 弦AB を ひいた。中心O から 弦AB に まっすぐ おろした 線OM の 長さは いくつ？',
    view: [-6.8, -6.8, 6.8, 6.8], init: {},
    build: function () {
      var g = { P: {} }, O = pt(0, 0), A = G.polar(O, 5, 217), B = G.circCirc(O, 5, A, 8)[0], M = G.foot(O, A, B);
      g.P.O = at(O, { f: 1, ld: 90 }); g.P.A = at(A, { f: 1 }); g.P.B = at(B, { f: 1 }); g.P.M = at(M, { f: 1 });
      g.circs = [{ c: 'O', r: 5 }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'O', b: 'M', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '8', t: 0.76 }, { a: 'O', b: 'M', text: '？', k: 'ask', side: 1 }];
      g.rights = [{ at: 'M', a: 'O', b: 'B' }];
      g.texts = [{ x: 0, y: 5.9, text: '半径 5' }];
      return g;
    },
    givens: [onCircle(['A', 'B'], 5), gv.len('A', 'B', 8), gv.perp('O', 'M', 'A', 'B'), gv.on('M', 'A', 'B')],
    answer: function (g) { return G.distLine(g.P.O, g.P.A, g.P.B); },
    hintLines: [['O', 'A']],
    hints: ['中心O と A を むすぶ（半径 5）。OA ＝ OB の 二等辺三角形だから、M は AB の まん中（AM ＝ 4）。', '', 'OM × OM ＝ 5 × 5 − 4 × 4 ＝ 9'],
    steps: [
      { lines: [['O', 'A']], text: 'おなじ半径技：O と A を むすぶ。OA ＝ 5。' },
      { lines: [['O', 'A'], ['A', 'M'], ['O', 'M']], text: '二等辺三角形OAB の まん中の 線だから、AM ＝ 8 ÷ 2 ＝ 4。三角形OAM は 直角三角形。' },
      { lines: [['O', 'M']], text: 'ましかく技：OM × OM ＝ 5 × 5 − 4 × 4 ＝ 9 → OM ＝ 3' }
    ]
  });
  add({
    id: 'c7c', ch: 'c7', lv: 'c', title: '2本の 平行な 弦', ans: [17, 1], unit: '', tech: ['c7', 'c5'],
    q: '半径 13 の 円O に、平行な 弦AB（長さ 24）と 弦CD（長さ 10）が、中心を はさんで ある。2本の 弦の あいだの きょり（MN）は いくつ？（M・N は 弦の まん中）',
    view: [-15.4, -15.4, 15.4, 15.4], init: {},
    build: function () {
      var g = { P: {} }, O = pt(0, 0), R = 13;
      /* 弦が 水平に なる 角度を 二分法で さがす（長さだけを 使う） */
      var a1 = G.bisect(function (x) { var A = G.polar(O, R, x); return G.circCirc(O, R, A, 24)[0].y - A.y; }, 181, 269);
      var A = G.polar(O, R, a1), B = G.circCirc(O, R, A, 24)[0];
      var a2 = G.bisect(function (x) { var C = G.polar(O, R, x); return C.y - G.circCirc(O, R, C, 10)[0].y; }, 1, 89);
      var D = G.polar(O, R, a2), C = G.circCirc(O, R, D, 10)[0];
      g.P.O = at(O, { f: 1, ld: 0 }); g.P.A = at(A, { f: 1 }); g.P.B = at(B, { f: 1 }); g.P.C = at(C, { f: 1 }); g.P.D = at(D, { f: 1 });
      g.P.M = at(G.mid(A, B), { f: 1, ld: 270 }); g.P.N = at(G.mid(C, D), { f: 1, ld: 90 });
      g.circs = [{ c: 'O', r: R }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'C', b: 'D' }, { a: 'M', b: 'N', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '24', side: 1, t: 0.25 }, { a: 'C', b: 'D', text: '10', side: -1, t: 0.2, off: 16 }, { a: 'M', b: 'N', text: '？', k: 'ask', side: 1, t: 0.3 }];
      g.rights = [{ at: 'M', a: 'O', b: 'B' }, { at: 'N', a: 'O', b: 'D' }];
      g.texts = [{ x: -9.4, y: 1.2, text: '半径 13' }];
      return g;
    },
    givens: [onCircle(['A', 'B', 'C', 'D'], 13), gv.len('A', 'B', 24), gv.len('C', 'D', 10), gv.par('A', 'B', 'C', 'D'), gv.perp('M', 'N', 'A', 'B'), gv.on('O', 'M', 'N'),
      { t: '2本の 弦は 中心を はさむ', v: 1, f: function (g) { return G.dot(G.sub(g.P.M, g.P.O), G.sub(g.P.N, g.P.O)) < 0 ? 1 : 0; } }],
    answer: function (g) { return G.distLine(g.P.C, g.P.A, g.P.B); },
    hintLines: [['O', 'A'], ['O', 'C']],
    hints: ['O と A、O と C を むすぶ（どちらも 半径 13）。直角三角形OAM と OCN が できる。', '', 'OM × OM ＝ 13×13 − 12×12 ＝ 25、ON × ON ＝ 13×13 − 5×5 ＝ 144。MN ＝ OM ＋ ON'],
    steps: [
      { lines: [['O', 'A'], ['O', 'M'], ['A', 'M']], text: 'おなじ半径技：OA ＝ 13、AM ＝ 12。ましかく技で OM × OM ＝ 169 − 144 ＝ 25 → OM ＝ 5' },
      { lines: [['O', 'C'], ['O', 'N'], ['C', 'N']], text: 'OC ＝ 13、CN ＝ 5。ON × ON ＝ 169 − 25 ＝ 144 → ON ＝ 12' },
      { lines: [['M', 'N']], text: 'MN ＝ 5 ＋ 12 ＝ 17' }
    ]
  });

  /* ================= 8. つばめ八幡：円周角技 ================= */
  function arcFig(s, aA, aB, cen) {
    var g = { P: {} }, O = pt(0, 0);
    g.P.O = at(O, { f: 1, ld: 90 }); g.P.A = at(G.polar(O, 5, aA), { f: 1 }); g.P.B = at(G.polar(O, 5, aB), { f: 1 }); g.P.C = at(G.polar(O, 5, s.th), { d: 1 });
    g.circs = [{ c: 'O', r: 5 }];
    g.segs = [{ a: 'O', b: 'A' }, { a: 'O', b: 'B' }, { a: 'C', b: 'A' }, { a: 'C', b: 'B' }];
    g.angs = [{ at: 'O', a: 'A', b: 'B', text: cen + '°', rpx: 16 }, { at: 'C', a: 'A', b: 'B', text: '？', k: 'ask' }];
    return g;
  }
  function arcHandle(lo, hi) { return function (s, p) { var a = G.angDeg(p, pt(0, 0)); if (a < -90) a += 360; s.th = G.clamp(a, lo, hi); }; }
  var sameSide = { t: 'C は 弧AB の 長い ほう（中心と 同じ がわ）', v: 1, f: function (g) { var u = G.sub(g.P.B, g.P.A); return G.cross(u, G.sub(g.P.C, g.P.A)) * G.cross(u, G.sub(g.P.O, g.P.A)) > 0 ? 1 : 0; } };
  add({
    id: 'c8p', ch: 'c8', lv: 'p', title: '中心の 角と 円の上の 角', ans: [50, 1], unit: '°', tech: ['c8'],
    q: '円O の 上に 点A・B・C が ある。中心の 角AOB ＝ 100° のとき、円の上の 角ACB は 何度？ C を うごかして 数字を 見てみよう。',
    move: 'C は 円の上（A・B の 上がわ）を うごかせる。',
    view: [-6.6, -6.6, 6.6, 6.6], init: { th: 74 },
    build: function (s) { return arcFig(s, -140, -40, 100); },
    handles: { C: arcHandle(-18, 198) },
    watch: [w.ang('C', 'A', 'B', { t: '角CAB' }), w.ang('C', 'B', 'A', { t: '角CBA' }), w.ang('A', 'C', 'B', { t: '角ACB', same: 1 })],
    givens: [onCircle(['A', 'B', 'C'], 5), gv.ang('A', 'O', 'B', 100), sameSide],
    answer: function (g) { return G.angle(g.P.A, g.P.C, g.P.B); },
    hintLines: [['C', 'O']],
    hints: ['C を うごかしても、上の「かわらない」角ACB は 同じ。その 数字が 答え。', '', '角ACB ＝ 100 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['C', 'O']], text: 'C と 中心O を むすぶ。OA ＝ OB ＝ OC だから 二等辺三角形が 2つ（おなじ半径技）。' },
      { lines: [['C', 'O'], ['O', 'A'], ['O', 'B']], text: '円周角技：円の上の 角ACB は、中心の 角AOB の 半分。C が どこでも 同じ。' },
      { lines: [['C', 'A'], ['C', 'B']], text: '角ACB ＝ 100 ÷ 2 ＝ 50°' }
    ]
  });
  add({
    id: 'c8a', ch: 'c8', lv: 'a', title: '半分の 角', ans: [70, 1], unit: '°', tech: ['c8'],
    q: '円O の 上に 点A・B・C が ある。中心の 角AOB ＝ 140° のとき、円周角ACB は 何度？',
    move: 'C は 円の上（A・B の 上がわ）を うごかせる。',
    view: [-6.6, -6.6, 6.6, 6.6], init: { th: 110 },
    build: function (s) { return arcFig(s, -160, -20, 140); },
    handles: { C: arcHandle(0, 180) },
    watch: [w.ang('C', 'A', 'B', { t: '角CAB' }), w.ang('C', 'B', 'A', { t: '角CBA' }), w.ang('A', 'C', 'B', { t: '角ACB', same: 1, ask: 1 })],
    givens: [onCircle(['A', 'B', 'C'], 5), gv.ang('A', 'O', 'B', 140), sameSide],
    answer: function (g) { return G.angle(g.P.A, g.P.C, g.P.B); },
    hintLines: [['O', 'A'], ['O', 'B']],
    hints: ['同じ 弧AB を、中心から 見た 角が 140°。円の上から 見ると その 半分。', '', '140 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['O', 'A'], ['O', 'B']], text: '弧AB を 中心から 見た 角（中心角）は 140°。' },
      { lines: [['C', 'A'], ['C', 'B']], text: '円周角技：同じ 弧を 円の上から 見た 角（円周角）は、中心角の 半分。' },
      { lines: [['C', 'A'], ['C', 'B']], text: '角ACB ＝ 140 ÷ 2 ＝ 70°' }
    ]
  });
  add({
    id: 'c8b', ch: 'c8', lv: 'b', title: '同じ 弧を 見る 角', ans: [35, 1], unit: '°', tech: ['c8'],
    q: '円の 上に 点A・B・C・D が ある。角ACB ＝ 35° のとき、同じ 弧AB を 見る 角ADB は 何度？',
    move: 'D は 円の上（C と 同じ がわ）を うごかせる。',
    view: [-6.6, -6.6, 6.6, 6.6], init: { th: 52 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0);
      g.P.O = at(O, { f: 1, ld: 270 }); g.P.A = at(G.polar(O, 5, -125), { f: 1 }); g.P.B = at(G.polar(O, 5, -55), { f: 1 });
      g.P.C = at(G.polar(O, 5, 118), { f: 1 }); g.P.D = at(G.polar(O, 5, s.th), { d: 1 });
      g.circs = [{ c: 'O', r: 5 }];
      g.segs = [{ a: 'C', b: 'A', k: 'thin' }, { a: 'C', b: 'B', k: 'thin' }, { a: 'D', b: 'A' }, { a: 'D', b: 'B' }, { a: 'A', b: 'B' }];
      g.angs = [{ at: 'C', a: 'A', b: 'B', text: '35°', rpx: 26 }, { at: 'D', a: 'A', b: 'B', text: '？', k: 'ask', rpx: 26 }];
      return g;
    },
    handles: { D: function (s, p) { s.th = G.clamp(G.angDeg(p, pt(0, 0)), 12, 84); } },
    watch: [w.ang('D', 'A', 'B', { t: '角DAB' }), w.ang('D', 'B', 'A', { t: '角DBA' }), w.ang('A', 'D', 'B', { t: '角ADB', same: 1, ask: 1 })],
    givens: [onCircle(['A', 'B', 'C', 'D'], 5), gv.ang('A', 'C', 'B', 35),
      { t: 'C と D は 弦AB の 同じ がわ', v: 1, f: function (g) { var u = G.sub(g.P.B, g.P.A); return G.cross(u, G.sub(g.P.C, g.P.A)) * G.cross(u, G.sub(g.P.D, g.P.A)) > 0 ? 1 : 0; } }],
    answer: function (g) { return G.angle(g.P.A, g.P.D, g.P.B); },
    hintLines: [['O', 'A'], ['O', 'B']],
    hints: ['角ACB も 角ADB も、同じ 弧AB を 見る 円周角。どちらも 中心角AOB の 半分。', '', '角ADB ＝ 角ACB ＝ ？'],
    steps: [
      { lines: [['O', 'A'], ['O', 'B']], text: '中心角AOB を 考える。角ACB ＝ 35° は その 半分 → 中心角は 70°。' },
      { lines: [['D', 'A'], ['D', 'B']], text: '角ADB も 同じ 弧AB の 円周角 → 中心角 70° の 半分。' },
      { lines: [['D', 'A'], ['D', 'B'], ['C', 'A'], ['C', 'B']], text: '同じ 弧の 円周角は 等しい。角ADB ＝ 35°' }
    ]
  });
  add({
    id: 'c8c', ch: 'c8', lv: 'c', title: '円に 入った 四角形', ans: [70, 1], unit: '°', tech: ['c8'],
    q: '4つの 角が ぜんぶ 円O の上に ある 四角形ABCD。角ABC ＝ 110° のとき、むかいの 角ADC は 何度？',
    move: 'D は 円の上（B の 反対がわ）を うごかせる。',
    view: [-6.6, -6.6, 6.6, 6.6], init: { th: 70 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0);
      g.P.O = at(O, { f: 1, ld: 90 }); g.P.A = at(G.polar(O, 5, 200), { f: 1 }); g.P.C = at(G.polar(O, 5, 340), { f: 1 });
      g.P.B = at(G.polar(O, 5, 262), { f: 1 }); g.P.D = at(G.polar(O, 5, s.th), { d: 1 });
      g.circs = [{ c: 'O', r: 5 }];
      g.polys = [{ pts: ['A', 'B', 'C', 'D'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }];
      g.angs = [{ at: 'B', a: 'A', b: 'C', text: '110°', rpx: 16 }, { at: 'D', a: 'A', b: 'C', text: '？', k: 'ask', rpx: 24 }];
      return g;
    },
    handles: { D: function (s, p) { var a = G.angDeg(p, pt(0, 0)); if (a < -90) a += 360; s.th = G.clamp(a, 35, 145); } },
    watch: [w.ang('D', 'A', 'B', { t: '角DAB' }), w.ang('D', 'C', 'B', { t: '角DCB' }), w.ang('A', 'D', 'C', { t: '角ADC', same: 1, ask: 1 })],
    givens: [onCircle(['A', 'B', 'C', 'D'], 5), gv.ang('A', 'B', 'C', 110),
      { t: 'B と D は 対角線AC の 反対がわ', v: 1, f: function (g) { var u = G.sub(g.P.C, g.P.A); return G.cross(u, G.sub(g.P.B, g.P.A)) * G.cross(u, G.sub(g.P.D, g.P.A)) < 0 ? 1 : 0; } }],
    answer: function (g) { return G.angle(g.P.A, g.P.D, g.P.C); },
    hintLines: [['O', 'A'], ['O', 'C']],
    hints: ['O と A・C を むすぶ。角B は「上がわの 大きい 弧」、角D は「下がわの 小さい 弧」を 見る 円周角。2つの 弧で 円 1しゅう（360°）。', '', '角B ＋ 角D ＝ 360 ÷ 2 ＝ 180 だから 角D ＝ 180 − 110'],
    steps: [
      { lines: [['O', 'A'], ['O', 'C']], text: 'O と A・C を むすぶ。角B ＝ 110° が 見ている 弧の 中心角は、その 2倍の 220°。' },
      { lines: [['O', 'A'], ['O', 'C'], ['D', 'A'], ['D', 'C']], text: '1しゅうは 360° だから、のこりの 弧の 中心角は 360 − 220 ＝ 140°。角D は その 半分。' },
      { lines: [['D', 'A'], ['D', 'C']], text: '角ADC ＝ 140 ÷ 2 ＝ 70°（むかいあう 角の 合計は 180°）' }
    ]
  });

  /* ================= 9. かえる稲荷：ぴったり接線技 ================= */
  function tangentFig(d, deg) {
    var g = { P: {} }, O = pt(0, 0), Pp = G.polar(O, d, deg);
    /* 接点：円O と「OP を 直径とする 円」の 交点（直径の 上の 角は 直角） */
    var T = G.circCirc(O, 5, G.mid(O, Pp), dist(O, Pp) / 2);
    g.P.O = at(O, { f: 1, ld: 0 }); g.P.P = at(Pp, { f: 1 }); g.P.A = at(T[1], { f: 1 }); g.P.B = at(T[0], { f: 1 });
    g.center = pt(Pp.x * 0.3, Pp.y * 0.3);
    g.circs = [{ c: 'O', r: 5 }];
    return g;
  }
  add({
    id: 'c9p', ch: 'c9', lv: 'p', title: '2本の 接線', ans: [12, 1], unit: '', tech: ['c9'],
    q: '円の 外の 点P から、円O に 2本の 接線を ひいた（接点は A・B）。PA ＝ 12 のとき、PB の 長さは いくつ？',
    view: [-14.4, -7.4, 6.4, 7.4], init: {},
    build: function () {
      var g = tangentFig(13, 180);
      g.segs = [{ a: 'P', b: 'A' }, { a: 'P', b: 'B', k: 'ask' }];
      g.dims = [{ a: 'P', b: 'A', text: '12' }, { a: 'P', b: 'B', text: '？', k: 'ask' }];
      return g;
    },
    givens: [gv.len('P', 'A', 12), gv.perp('O', 'A', 'P', 'A'), gv.perp('O', 'B', 'P', 'B'), onCircle(['A', 'B'], 5)],
    answer: function (g) { return dist(g.P.P, g.P.B); },
    hintLines: [['O', 'A'], ['O', 'B'], ['O', 'P']],
    hints: ['O と A・B・P を むすぶ。三角形OAP と 三角形OBP は、ぴったり 重なる 直角三角形。', '', 'PB ＝ PA ＝ ？'],
    steps: [
      { lines: [['O', 'A'], ['O', 'B']], rights: [{ at: 'A', a: 'O', b: 'P' }, { at: 'B', a: 'O', b: 'P' }], text: '接線は、接点を 通る 半径と 直角に 交わる。' },
      { lines: [['O', 'A'], ['O', 'B'], ['O', 'P']], text: '三角形OAP と OBP は、OP が 同じ・OA ＝ OB（半径）の 直角三角形 → ぴったり 重なる。' },
      { lines: [['P', 'A'], ['P', 'B']], text: 'だから PB ＝ PA ＝ 12（1点から ひいた 2本の 接線は 同じ 長さ）' }
    ]
  });
  add({
    id: 'c9a', ch: 'c9', lv: 'a', title: '接線の 長さ', ans: [12, 1], unit: '', tech: ['c9', 'c5'],
    q: '半径 5 の 円O。中心から 13 はなれた 点P から 接線を ひき、接点を A とする。PA の 長さは いくつ？',
    view: [-14.4, -7.4, 6.4, 7.4], init: {},
    build: function () {
      var g = tangentFig(13, 180);
      delete g.P.B;
      g.segs = [{ a: 'O', b: 'P', k: 'thin' }, { a: 'P', b: 'A', k: 'ask' }];
      g.dims = [{ a: 'O', b: 'P', text: '13', side: 1, t: 0.6 }, { a: 'P', b: 'A', text: '？', k: 'ask' }];
      g.texts = [{ x: 0, y: -5.9, text: '半径 5' }];
      return g;
    },
    givens: [gv.len('O', 'A', 5), gv.len('O', 'P', 13), gv.perp('O', 'A', 'P', 'A')],
    answer: function (g) { return dist(g.P.P, g.P.A); },
    hintLines: [['O', 'A']],
    hints: ['中心O と 接点A を むすぶ。半径OA は 接線と 直角 → 三角形OAP は 直角三角形。', '', 'PA × PA ＝ 13 × 13 − 5 × 5 ＝ 144'],
    steps: [
      { lines: [['O', 'A']], rights: [{ at: 'A', a: 'O', b: 'P' }], text: 'ぴったり接線技：O と A を むすぶ。OA（＝5）は 接線PA と 直角。' },
      { lines: [['O', 'A'], ['O', 'P'], ['P', 'A']], rights: [{ at: 'A', a: 'O', b: 'P' }], text: '三角形OAP は 直角三角形。ななめの 辺は OP ＝ 13。' },
      { lines: [['P', 'A']], text: 'ましかく技：PA × PA ＝ 13×13 − 5×5 ＝ 144 → PA ＝ 12' }
    ]
  });
  add({
    id: 'c9b', ch: 'c9', lv: 'b', title: '円を かこむ 四角形', ans: [6, 1], unit: '', tech: ['c9'],
    q: '四角形ABCD の 4つの 辺は どれも 円O に 接している（接点は E・F・G・K）。AB ＝ 7、BC ＝ 9、CD ＝ 8 のとき、DA の 長さは いくつ？',
    move: '接点E を うごかすと 四角形の 形が かわる（3つの 辺の 長さは そのまま）。',
    view: [-5.4, -2, 12.2, 11.4], init: { a: 3 },
    build: function (s) {
      var g = { P: {} }, a = s.a, b = 7 - a, c = 9 - b, d = 8 - c, T = [a, b, c, d];
      /* 接線の 長さ a,b,c,d を もつ 四角形が とじるような 円の 半径 r を 二分法で さがす */
      var r = G.bisect(function (x) { var t = 0; for (var i = 0; i < 4; i++) t += Math.atan(x / T[i]); return t - Math.PI; }, 0.05, 60);
      var O = pt(a, r), deg = 180 / Math.PI, ang = -90;
      var E = G.polar(O, r, ang);
      var hb = Math.atan(b / r) * deg, Bv = G.polar(O, Math.hypot(r, b), ang + hb); ang += 2 * hb; var F = G.polar(O, r, ang);
      var hc = Math.atan(c / r) * deg, Cv = G.polar(O, Math.hypot(r, c), ang + hc); ang += 2 * hc; var Gp = G.polar(O, r, ang);
      var hd = Math.atan(d / r) * deg, Dv = G.polar(O, Math.hypot(r, d), ang + hd); ang += 2 * hd; var Kp = G.polar(O, r, ang);
      var ha = Math.atan(a / r) * deg, Av = G.polar(O, Math.hypot(r, a), ang + ha);
      g.P.A = at(Av, { f: 1, ld: 225 }); g.P.B = at(Bv, { f: 1, ld: 315 }); g.P.C = at(Cv, { ld: 45 }); g.P.D = at(Dv, { ld: 135 });
      g.P.O = at(O, { ld: 90 }); g.P.E = at(E, { d: 1, ld: 270 }); g.P.F = at(F); g.P.G = at(Gp); g.P.K = at(Kp);
      g.center = O;
      g.circs = [{ c: 'O', r: r }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '7', t: 0.9, side: -1 }, { a: 'B', b: 'C', text: '9', t: 0.25 }, { a: 'C', b: 'D', text: '8', t: 0.25 }, { a: 'D', b: 'A', text: '？', k: 'ask', t: 0.3 }];
      g.vals = { r: r };
      return g;
    },
    handles: { E: function (s, p) { s.a = G.clamp(p.x, 1.4, 4.6); } },
    watch: [w.len('A', 'E', { t: 'AE' }), w.len('B', 'E', { t: 'BE' }), w.len('D', 'A', { t: '辺DA', same: 1, ask: 1 })],
    givens: [gv.len('A', 'B', 7), gv.len('B', 'C', 9), gv.len('C', 'D', 8),
      { t: '4つの 辺が 円O に 接する', v: 0, f: function (g) { var r = g.vals.r, O = g.P.O; return Math.abs(G.distLine(O, g.P.A, g.P.B) - r) + Math.abs(G.distLine(O, g.P.B, g.P.C) - r) + Math.abs(G.distLine(O, g.P.C, g.P.D) - r) + Math.abs(G.distLine(O, g.P.D, g.P.A) - r); } },
      { t: 'E・F・G・K は 接点', v: 0, f: function (g) { var r = g.vals.r, O = g.P.O; return G.distLine(g.P.E, g.P.A, g.P.B) + G.distLine(g.P.F, g.P.B, g.P.C) + G.distLine(g.P.G, g.P.C, g.P.D) + G.distLine(g.P.K, g.P.D, g.P.A) + Math.abs(dist(O, g.P.E) - r) + Math.abs(dist(O, g.P.F) - r) + Math.abs(dist(O, g.P.G) - r) + Math.abs(dist(O, g.P.K) - r); } }],
    answer: function (g) { return dist(g.P.D, g.P.A); },
    hintLines: [['O', 'A'], ['O', 'E'], ['O', 'K']],
    hints: ['どの 角からも 接線が 2本ずつ 出ている。同じ 角から 出た 2本は 同じ 長さ（AE ＝ AK など）。', '', 'AB ＋ CD ＝ BC ＋ DA だから 7 ＋ 8 ＝ 9 ＋ DA'],
    steps: [
      { lines: [['O', 'A'], ['O', 'E'], ['O', 'K']], rights: [{ at: 'E', a: 'O', b: 'A' }, { at: 'K', a: 'O', b: 'A' }], text: 'ぴったり接線技：A から 出た 2本の 接線は 同じ 長さ → AE ＝ AK。' },
      { lines: [['A', 'E'], ['A', 'K'], ['B', 'E'], ['B', 'F'], ['C', 'F'], ['C', 'G'], ['D', 'G'], ['D', 'K']], text: 'ほかの 角でも 同じ：BE ＝ BF、CF ＝ CG、DG ＝ DK。' },
      { lines: [['D', 'A']], text: 'むかいあう 辺を 足すと 同じ：AB ＋ CD ＝ BC ＋ DA → 7 ＋ 8 ＝ 9 ＋ DA → DA ＝ 6' }
    ]
  });
  add({
    id: 'c9c', ch: 'c9', lv: 'c', title: 'よりそう 2つの 円', ans: [12, 1], unit: '', tech: ['c9', 'c5'],
    q: '半径 9 の 円O と 半径 4 の 円Q が 外がわで 接している。2つの 円に 接する 直線の 接点を A・B とする。AB の 長さは いくつ？（H は Q から OA に おろした 線の 足）',
    view: [-10.4, -11.6, 18, 10.4], init: {},
    build: function () {
      var g = { P: {} }, O = pt(0, 0), r1 = 9, r2 = 4, Q = G.polar(O, r1 + r2, -22.62);
      /* 共通の 接線：法線 n は OQ の向きと cosφ ＝ (r1−r2)/OQ の 角を なす */
      var d = G.unit(G.sub(Q, O)), c = (r1 - r2) / dist(O, Q), sn = Math.sqrt(1 - c * c), dp = G.perp(d);
      var n = pt(c * d.x - sn * dp.x, c * d.y - sn * dp.y);
      var A = G.add(O, G.mul(n, r1)), B = G.add(Q, G.mul(n, r2)), u = G.unit(G.sub(B, A));
      g.P.O = at(O, { f: 1, ld: 135 }); g.P.Q = at(Q, { f: 1, ld: 90 }); g.P.A = at(A, { f: 1, ld: 270 }); g.P.B = at(B, { f: 1, ld: 270 });
      g.P.H = at(G.foot(Q, O, A), { f: 1, ld: 180 });
      g.P.E1 = at(G.sub(A, G.mul(u, 4)), { hide: 1 }); g.P.E2 = at(G.add(B, G.mul(u, 4)), { hide: 1 });
      g.circs = [{ c: 'O', r: r1 }, { c: 'Q', r: r2 }];
      g.segs = [{ a: 'E1', b: 'E2' }, { a: 'O', b: 'A', k: 'thin' }, { a: 'Q', b: 'B', k: 'thin' }];
      g.dims = [{ a: 'O', b: 'A', text: '9', side: 1, t: 0.25 }, { a: 'Q', b: 'B', text: '4', side: -1, t: 0.62 }, { a: 'A', b: 'B', text: '？', k: 'ask', side: -1, off: 18 }];
      g.rights = [{ at: 'A', a: 'O', b: 'B' }, { at: 'B', a: 'Q', b: 'A' }];
      return g;
    },
    givens: [{ t: '2つの 円は 外がわで 接する（OQ = 9 + 4）', v: 13, f: function (g) { return dist(g.P.O, g.P.Q); } }, gv.height('O', 'A', 'B', 9), gv.height('Q', 'A', 'B', 4), gv.len('O', 'A', 9), gv.len('Q', 'B', 4), gv.perp('Q', 'H', 'O', 'A'), gv.on('H', 'O', 'A')],
    answer: function (g) { return dist(g.P.A, g.P.B); },
    hintLines: [['O', 'Q'], ['Q', 'H']],
    hints: ['中心どうし O・Q を むすぶ（長さは 半径の 合計）。Q から OA へ 線QH を ひくと 直角三角形OQH が できる。', '', 'OQ ＝ 9 ＋ 4 ＝ 13、OH ＝ 9 − 4 ＝ 5。QH × QH ＝ 13×13 − 5×5（AB ＝ QH）'],
    steps: [
      { lines: [['O', 'Q'], ['Q', 'H']], rights: [{ at: 'H', a: 'Q', b: 'O' }], text: 'O と Q を むすぶ（13 ＝ 9 ＋ 4）。半径は 接線と 直角なので、Q から OA へ 線QH を ひく。' },
      { lines: [['O', 'Q'], ['Q', 'H'], ['O', 'H']], rights: [{ at: 'H', a: 'Q', b: 'O' }], text: '四角形HABQ は 長方形 → HA ＝ 4、OH ＝ 9 − 4 ＝ 5、AB ＝ QH。' },
      { lines: [['Q', 'H'], ['A', 'B']], text: 'ましかく技：QH × QH ＝ 13×13 − 5×5 ＝ 144 → AB ＝ QH ＝ 12' }
    ]
  });

  /* ================= 10. しか明神：対角線技 ================= */
  function paraFig(A, C, B) {
    var g = { P: {} }, D = G.sub(G.add(A, C), B), O = G.meet(A, G.sub(C, A), B, G.sub(D, B));
    g.P.A = at(A, { f: 1, ld: 180 }); g.P.C = at(C, { f: 1, ld: 0 }); g.P.B = at(B, { ld: 270 }); g.P.D = at(D, { ld: 90 }); g.P.O = at(O, { ld: 60 });
    g.polys = [{ pts: ['A', 'B', 'C', 'D'] }];
    g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }, { a: 'A', b: 'C', k: 'thin' }, { a: 'B', b: 'D', k: 'thin' }];
    return g;
  }
  var paraGivens = [gv.par('A', 'B', 'D', 'C'), gv.par('A', 'D', 'B', 'C'), gv.on('O', 'A', 'C'), gv.on('O', 'B', 'D')];
  add({
    id: 'c10p', ch: 'c10', lv: 'p', title: 'まん中で 交わる', ans: [5, 1], unit: '', tech: ['c10'],
    q: '平行四辺形ABCD の 対角線AC の 長さは 10。2本の 対角線が 交わる 点を O と すると、AO の 長さは いくつ？',
    move: 'B を うごかすと 平行四辺形の 形が かわる（A・C は そのまま）。',
    view: [-1.8, -7.6, 11.8, 7.6], init: { x: 3, y: -4 },
    build: function (s) { var g = paraFig(pt(0, 0), pt(10, 0), pt(s.x, s.y)); g.P.B.d = 1; return g; },
    handles: { B: function (s, p) { s.x = G.clamp(p.x, 1, 7.5); s.y = G.clamp(p.y, -6, -2.5); } },
    watch: [w.len('A', 'B'), w.len('B', 'O', { t: 'BO' }), w.len('A', 'O', { t: 'AO', same: 1 }), w.len('O', 'C', { t: 'OC', same: 1 })],
    givens: [gv.len('A', 'C', 10)].concat(paraGivens),
    answer: function (g) { return dist(g.P.A, g.P.O); },
    hintLines: [['A', 'C']],
    hints: ['B を うごかしてみよう。AO と OC は いつも 同じ 長さ。O は AC の まん中。', '', '10 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'C'], ['B', 'D']], text: '平行四辺形の 2本の 対角線は、たがいの まん中で 交わる。' },
      { lines: [['A', 'O'], ['O', 'C']], text: 'だから AO ＝ OC。形を かえても 同じ。' },
      { lines: [['A', 'O']], text: 'AO ＝ 10 ÷ 2 ＝ 5' }
    ]
  });
  function rhombus() {
    var g = paraFig(pt(-4, 0), pt(4, 0), pt(0, -3));
    g.P.B.f = 1; g.P.D.f = 1; g.P.O.f = 1; g.P.O.ld = 45;
    g.rights = [{ at: 'O', a: 'C', b: 'D' }];
    g.ticks = [{ a: 'A', b: 'B', n: 1 }, { a: 'B', b: 'C', n: 1 }, { a: 'C', b: 'D', n: 1 }, { a: 'D', b: 'A', n: 1 }];
    return g;
  }
  var rhGivens = [gv.len('A', 'C', 8), gv.len('B', 'D', 6), gv.perp('A', 'C', 'B', 'D'),
    { t: 'ひし形（4つの 辺が 同じ 長さ）', v: 0, f: function (g) { var a = dist(g.P.A, g.P.B); return Math.abs(dist(g.P.B, g.P.C) - a) + Math.abs(dist(g.P.C, g.P.D) - a) + Math.abs(dist(g.P.D, g.P.A) - a); } }].concat(paraGivens);
  add({
    id: 'c10a', ch: 'c10', lv: 'a', title: 'ひし形の 面積', ans: [24, 1], unit: '', tech: ['c10', 'c3', 'c1'],
    q: 'ひし形ABCD の 対角線は、AC ＝ 8、BD ＝ 6（直角に 交わる）。ひし形の 面積は いくつ？',
    view: [-5.6, -4.6, 5.6, 4.6], init: {},
    build: function () { var g = rhombus(); g.dims = [{ a: 'A', b: 'O', text: 'AC ＝ 8', side: 1, t: 0.5, off: 12 }, { a: 'O', b: 'B', text: 'BD ＝ 6', side: 1, t: 0.42, off: 34 }]; return g; },
    givens: rhGivens,
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C) + G.area(g.P.A, g.P.C, g.P.D); },
    hintLines: [['A', 'C']],
    hints: ['対角線AC で 上と 下の 三角形に 分ける。どちらも 底辺 8・高さ 3（BD の 半分）。', '', '8 × 3 ÷ 2 ＋ 8 × 3 ÷ 2 ＝ 8 × 6 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'C']], text: 'わけわけ技：対角線AC で 上と 下の 三角形に 分ける。' },
      { lines: [['A', 'C'], ['O', 'D']], text: '対角線技：BD は まん中 O で 直角に 交わる → 高さは 6 ÷ 2 ＝ 3 ずつ。' },
      { lines: [['A', 'C'], ['B', 'D']], text: 'はんぶん技：8 × 3 ÷ 2 が 2つ → 12 ＋ 12 ＝ 24（対角線 × 対角線 ÷ 2）' }
    ]
  });
  add({
    id: 'c10b', ch: 'c10', lv: 'b', title: 'ひし形の 1辺', ans: [5, 1], unit: '', tech: ['c10', 'c5'],
    q: 'ひし形ABCD の 対角線は、AC ＝ 8、BD ＝ 6（直角に 交わる）。ひし形の 1辺 AB の 長さは いくつ？',
    view: [-5.6, -4.6, 5.6, 4.6], init: {},
    build: function () {
      var g = rhombus();
      g.segs[0].k = 'ask';
      g.dims = [{ a: 'A', b: 'O', text: 'AC ＝ 8', side: 1, t: 0.5, off: 12 }, { a: 'O', b: 'B', text: 'BD ＝ 6', side: 1, t: 0.42, off: 34 }, { a: 'A', b: 'B', text: '？', k: 'ask', side: -1 }];
      return g;
    },
    givens: rhGivens,
    answer: function (g) { return dist(g.P.A, g.P.B); },
    hintLines: [['A', 'O'], ['O', 'B']],
    hints: ['対角線は まん中 O で 直角に 交わる。三角形AOB は、AO ＝ 4、BO ＝ 3 の 直角三角形。', '', 'AB × AB ＝ 4 × 4 ＋ 3 × 3 ＝ 25'],
    steps: [
      { lines: [['A', 'O'], ['O', 'B']], rights: [{ at: 'O', a: 'A', b: 'B' }], text: '対角線技：O は 2本の まん中 → AO ＝ 4、BO ＝ 3。交わる 角は 直角。' },
      { lines: [['A', 'O'], ['O', 'B'], ['A', 'B']], text: '三角形AOB は 直角三角形。' },
      { lines: [['A', 'B']], text: 'ましかく技：AB × AB ＝ 4×4 ＋ 3×3 ＝ 25 → AB ＝ 5' }
    ]
  });
  add({
    id: 'c10c', ch: 'c10', lv: 'c', title: '4つに 分かれた 面積', ans: [12, 1], unit: '', tech: ['c10', 'c3'],
    q: '平行四辺形ABCD の 面積は 48。2本の 対角線が 交わる 点を O と すると、三角形OAB（色の こい ところ）の 面積は いくつ？',
    move: 'B は 対角線AC と 平行に うごかせる（面積 48 の まま）。',
    view: [-1.8, -5.6, 13.8, 5.6], init: { t: 4 },
    build: function (s) {
      var g = paraFig(pt(0, 0), pt(12, 0), pt(s.t, -4)); g.P.B.d = 1;
      g.polys.push({ pts: ['O', 'A', 'B'], k: 'ask' });
      return g;
    },
    handles: { B: function (s, p) { s.t = G.clamp(p.x, 2, 10); } },
    watch: [w.len('A', 'B'), w.len('B', 'C'), w.area('O', 'A', 'B', { ask: 1 })],
    givens: [{ t: '平行四辺形の 面積 = 48', v: 48, f: function (g) { return G.area(g.P.A, g.P.B, g.P.C) + G.area(g.P.A, g.P.C, g.P.D); } }].concat(paraGivens),
    answer: function (g) { return G.area(g.P.O, g.P.A, g.P.B); },
    hintLines: [['A', 'C'], ['B', 'D']],
    hints: ['対角線AC で 半分（24 ずつ）。さらに O は AC の まん中だから、三角形ABC も まっぷたつ。', '', '48 ÷ 2 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'C']], text: '対角線AC で、同じ 三角形 2つに 分かれる → 三角形ABC ＝ 48 ÷ 2 ＝ 24' },
      { lines: [['A', 'O'], ['O', 'C'], ['B', 'O']], text: '対角線技：O は AC の まん中。わけわけ技：BO で 三角形ABC は まっぷたつ。' },
      { lines: [['O', 'A'], ['A', 'B'], ['B', 'O']], text: '三角形OAB ＝ 24 ÷ 2 ＝ 12（4つの 三角形は ぜんぶ 同じ 面積）' }
    ]
  });

  /* ================= 11. くま天神：外の円・中の円技 ================= */
  add({
    id: 'c11p', ch: 'c11', lv: 'p', title: 'ぴったり ふれる 2つの 円', ans: [8, 1], unit: '', tech: ['c11'],
    q: '半径 5 の 円O と 半径 3 の 円Q が、外がわで ぴったり 接している（T は ふれている 点）。中心の きょり OQ は いくつ？',
    view: [-6.4, -6.4, 12.4, 6.4], init: {},
    build: function () {
      var g = { P: {} }, O = pt(0, 0), T = pt(5, 0), Q = G.add(T, G.mul(G.unit(G.sub(T, O)), 3));   // O から T を 通って、さらに 3 先が Q
      g.P.O = at(O, { f: 1, ld: 270 }); g.P.Q = at(Q, { f: 1, ld: 270 }); g.P.T = at(T, { f: 1, ld: 60 });
      g.circs = [{ c: 'O', r: 5 }, { c: 'Q', r: 3 }];
      g.texts = [{ x: 0, y: 5.75, text: '半径 5' }, { x: 8, y: 3.75, text: '半径 3' }];
      return g;
    },
    givens: [gv.len('O', 'T', 5), gv.len('Q', 'T', 3), gv.on('T', 'O', 'Q'), { t: 'T は O と Q の あいだ', v: 1, f: function (g) { return G.dot(G.sub(g.P.O, g.P.T), G.sub(g.P.Q, g.P.T)) < 0 ? 1 : 0; } }],
    answer: function (g) { return dist(g.P.O, g.P.Q); },
    hintLines: [['O', 'T'], ['T', 'Q']],
    hints: ['O・T・Q は 一直線に ならぶ。OT は 円O の 半径、TQ は 円Q の 半径。', '', '5 ＋ 3 ＝ ？'],
    steps: [
      { lines: [['O', 'T']], text: 'O から ふれている 点T までは、円O の 半径 5。' },
      { lines: [['T', 'Q']], text: 'T から Q までは、円Q の 半径 3。O・T・Q は 一直線。' },
      { lines: [['O', 'T'], ['T', 'Q']], text: 'OQ ＝ 5 ＋ 3 ＝ 8（外がわで 接する 円は、中心の きょり ＝ 半径の 合計）' }
    ]
  });
  function inFig(A, B, C) {
    var g = { P: {} }, I = incenter(A, B, C), r = G.distLine(I, B, C);
    g.P.A = at(A, { f: 1 }); g.P.B = at(B, { f: 1 }); g.P.C = at(C, { f: 1 }); g.P.I = at(I, { f: 1, ld: 80 });
    g.P.D = at(G.foot(I, B, C), { f: 1, ld: 270 }); g.P.E = at(G.foot(I, C, A), { f: 1 }); g.P.F = at(G.foot(I, A, B), { f: 1 });
    g.center = I;
    g.polys = [{ pts: ['A', 'B', 'C'] }];
    g.circs = [{ c: 'I', r: r, k: 'ask' }];
    g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
    g.vals = { r: r };
    return g;
  }
  add({
    id: 'c11a', ch: 'c11', lv: 'a', title: '三角形の 中の 円', ans: [2, 1], unit: '', tech: ['c11', 'c3', 'c1'],
    q: '直角三角形ABC（AB ＝ 6、BC ＝ 8、CA ＝ 10）の 3つの 辺に ぴったり 接する 円（中心 I）の 半径は いくつ？',
    view: [-2, -2, 10, 7.6], init: {},
    build: function () {
      var g = inFig(pt(0, 6), pt(0, 0), pt(8, 0));
      g.dims = [{ a: 'A', b: 'B', text: '6', side: 1, t: 0.8 }, { a: 'B', b: 'C', text: '8', side: -1, t: 0.8, off: 20 }, { a: 'A', b: 'C', text: '10', side: 1, t: 0.6 }];
      g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.len('A', 'B', 6), gv.len('B', 'C', 8), gv.len('C', 'A', 10), inGiven],
    answer: function (g) { return G.distLine(g.P.I, g.P.A, g.P.C); },
    hintLines: [['I', 'A'], ['I', 'B'], ['I', 'C']],
    hints: ['中心I と 3つの 角 A・B・C を むすぶ。三角形が 3つに 分かれ、高さは ぜんぶ 円の 半径。', '', '全体の 面積 6 × 8 ÷ 2 ＝ 24 ＝ 半径 ×（6 ＋ 8 ＋ 10）÷ 2'],
    steps: [
      { lines: [['I', 'A'], ['I', 'B'], ['I', 'C']], text: 'I と A・B・C を むすぶ（わけわけ技）。3つの 三角形の 高さは どれも 半径（接線と 直角）。' },
      { lines: [['A', 'B'], ['B', 'C'], ['C', 'A']], text: '3つの 面積の 合計 ＝ 半径 ×（6 ＋ 8 ＋ 10）÷ 2 ＝ 半径 × 12。全体は 6 × 8 ÷ 2 ＝ 24。' },
      { lines: [['I', 'D']], text: '半径 × 12 ＝ 24 → 半径 ＝ 2' }
    ]
  });
  add({
    id: 'c11b', ch: 'c11', lv: 'b', title: '円の 中の 円', ans: [4, 1], unit: '', tech: ['c11', 'c5'],
    q: '半径 12 の 大きい円O の 中に、半径 6 の 円P・Q が ならんでいる。大きい円の 内がわに 接し、円P・Q の 両方に 接する 小さい円S の 半径は いくつ？',
    view: [-13.6, -13.6, 13.6, 13.6], init: {},
    build: function () {
      var g = { P: {} }, O = pt(0, 0), R = 12, m = 6, u = pt(0, 1), Pc = pt(-m, 0), Qc = pt(m, 0);
      /* 小さい円の 半径 r：中心 S ＝ O ＋ (R−r)u が、円P と ちょうど 接する r を 二分法で さがす */
      var r = G.bisect(function (x) { return (m + x) - dist(G.mul(u, R - x), Pc); }, 0.01, R - 0.01);
      g.P.O = at(O, { f: 1, ld: 270 }); g.P.P = at(Pc, { f: 1, ld: 270 }); g.P.Q = at(Qc, { f: 1, ld: 270 }); g.P.S = at(G.mul(u, R - r), { f: 1, ld: 45 });
      g.P.D1 = P(-R, 0, { hide: 1 }); g.P.D2 = P(R, 0, { hide: 1 });
      g.circs = [{ c: 'O', r: R }, { c: 'P', r: m }, { c: 'Q', r: m }, { c: 'S', r: r, k: 'ask' }];
      g.segs = [{ a: 'D1', b: 'D2', k: 'thin' }];
      g.dims = [{ a: 'O', b: 'D2', text: '12', side: -1, t: 0.78 }, { a: 'P', b: 'O', text: '6', side: -1 }];
      g.vals = { r: r };
      return g;
    },
    givens: [gv.len('O', 'P', 6), gv.len('O', 'Q', 6), gv.len('P', 'Q', 12),
      { t: '円S は 円P・円Q に 接する', v: 0, f: function (g) { return Math.abs(dist(g.P.S, g.P.P) - (6 + g.vals.r)) + Math.abs(dist(g.P.S, g.P.Q) - (6 + g.vals.r)); } },
      { t: '円S は 大きい円の 内がわに 接する', v: 12, f: function (g) { return dist(g.P.O, g.P.S) + g.vals.r; } }, gv.perp('O', 'S', 'P', 'Q')],
    answer: function (g) { return g.vals.r; },
    hintLines: [['O', 'S'], ['P', 'S']],
    hints: ['O と S、P と S を むすぶ。半径を □ と すると、PS ＝ 6 ＋ □（外で 接する）、OS ＝ 12 − □（内がわで 接する）。', '', '(6 ＋ □)×(6 ＋ □) ＝ 6×6 ＋ (12 − □)×(12 − □)'],
    steps: [
      { lines: [['O', 'S'], ['P', 'S']], rights: [{ at: 'O', a: 'P', b: 'S' }], text: '中心を むすぶ。半径を □ と すると OS ＝ 12 − □、PS ＝ 6 ＋ □、OP ＝ 6。' },
      { lines: [['O', 'S'], ['P', 'S'], ['O', 'P']], rights: [{ at: 'O', a: 'P', b: 'S' }], text: 'ましかく技：(6 ＋ □)×(6 ＋ □) ＝ 6×6 ＋ (12 − □)×(12 − □)' },
      { lines: [['O', 'S']], text: 'ひらくと 12×□ ＋ 36 ＝ 180 − 24×□ → 36×□ ＝ 144 → □ ＝ 4' }
    ]
  });
  add({
    id: 'c11c', ch: 'c11', lv: 'c', title: '13・14・15 の 中の 円', ans: [4, 1], unit: '', tech: ['c11', 'c3'],
    q: 'AB ＝ 13、BC ＝ 14、CA ＝ 15 の 三角形ABC。面積は 84。3つの 辺に ぴったり 接する 円（中心 I）の 半径は いくつ？',
    view: [-2.4, -2.4, 16.4, 13.8], init: {},
    build: function () {
      var B = pt(0, 0), C = pt(14, 0), A = G.circCirc(B, 13, C, 15)[0], g = inFig(A, B, C);
      g.dims = [{ a: 'A', b: 'B', text: '13', side: 1 }, { a: 'B', b: 'C', text: '14', side: -1, t: 0.8, off: 20 }, { a: 'A', b: 'C', text: '15', side: -1 }];
      return g;
    },
    givens: [gv.len('A', 'B', 13), gv.len('B', 'C', 14), gv.len('C', 'A', 15), gv.area('A', 'B', 'C', 84), inGiven],
    answer: function (g) { return G.distLine(g.P.I, g.P.A, g.P.B); },
    hintLines: [['I', 'A'], ['I', 'B'], ['I', 'C']],
    hints: ['中心I と A・B・C を むすぶと 三角形が 3つ。高さは ぜんぶ 半径。', '', '84 ＝ 半径 ×（13 ＋ 14 ＋ 15）÷ 2 ＝ 半径 × 21'],
    steps: [
      { lines: [['I', 'A'], ['I', 'B'], ['I', 'C']], text: 'I と A・B・C を むすぶ。3つの 三角形の 高さは どれも 半径。' },
      { lines: [['A', 'B'], ['B', 'C'], ['C', 'A']], text: '面積の 合計 ＝ 半径 ×（13 ＋ 14 ＋ 15）÷ 2 ＝ 半径 × 21' },
      { lines: [['I', 'D']], text: '半径 × 21 ＝ 84 → 半径 ＝ 4' }
    ]
  });
  add({
    id: 'c11d', ch: 'c11', lv: 'd', title: '三角形を つつむ 円', ans: [25, 8], unit: '', tech: ['c8', 'c6', 'c5'],
    q: 'AB ＝ AC ＝ 5、BC ＝ 6 の 二等辺三角形ABC が 円O に ぴったり 入っている。円O の 半径は いくつ？（M は BC の まん中、AD は 直径）',
    view: [-4.3, -4.3, 4.3, 4.3], init: {},
    build: function () {
      var g = { P: {} }, B0 = pt(-3, 0), C0 = pt(3, 0), A0 = G.circCirc(B0, 5, C0, 5)[0], O0 = G.circumcenter(A0, B0, C0);
      function tr(p) { return G.sub(p, O0); }
      var A = tr(A0), B = tr(B0), C = tr(C0), O = pt(0, 0);
      g.P.O = at(O, { f: 1, ld: 10 }); g.P.A = at(A, { f: 1 }); g.P.B = at(B, { f: 1 }); g.P.C = at(C, { f: 1 });
      g.P.M = at(G.mid(B, C), { f: 1, ld: -55 }); g.P.D = at(G.sub(G.mul(O, 2), A), { f: 1 });
      g.circs = [{ c: 'O', r: dist(O, A), k: 'ask' }];
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
      g.dims = [{ a: 'A', b: 'B', text: '5', side: 1, t: 0.45 }, { a: 'A', b: 'C', text: '5', side: -1, t: 0.45 }, { a: 'B', b: 'C', text: '6', side: 1, t: 0.2 }];
      g.vals = { R: dist(O, A) };
      return g;
    },
    givens: [gv.len('A', 'B', 5), gv.len('A', 'C', 5), gv.len('B', 'C', 6),
      { t: 'A・B・C・D は 円O の上', v: 0, f: function (g) { var R = g.vals.R, O = g.P.O; return Math.abs(dist(O, g.P.A) - R) + Math.abs(dist(O, g.P.B) - R) + Math.abs(dist(O, g.P.C) - R) + Math.abs(dist(O, g.P.D) - R); } },
      { t: 'AD は 直径・M は BC の まん中', v: 0, f: function (g) { return dist(G.mid(g.P.A, g.P.D), g.P.O) + dist(G.mid(g.P.B, g.P.C), g.P.M); } }],
    answer: function (g) { return dist(g.P.O, g.P.A); },
    hintLines: [['A', 'D'], ['B', 'D']],
    hints: ['直径AD を ひき、B と D を むすぶ。直径を 見る 円周角ABD は 90°。三角形ABM と 三角形ADB が そっくり。', '', 'AM ＝ 4。AB：AD ＝ AM：AB → 5 × 5 ＝ 4 × AD（半径は AD ÷ 2）'],
    steps: [
      { lines: [['A', 'D'], ['B', 'D']], rights: [{ at: 'B', a: 'A', b: 'D' }, { at: 'M', a: 'A', b: 'B' }], text: '円周角技：直径AD を 見る 角ABD は 180 ÷ 2 ＝ 90°。ましかく技で AM ＝ 4。' },
      { lines: [['A', 'D'], ['B', 'D'], ['A', 'B'], ['B', 'M']], rights: [{ at: 'B', a: 'A', b: 'D' }, { at: 'M', a: 'A', b: 'B' }], text: 'そっくり技：三角形ABM と 三角形ADB は、角A が 共通で 直角が 1つずつ → 同じ形。' },
      { lines: [['A', 'D']], text: 'AB：AD ＝ AM：AB → 5 × 5 ＝ 4 × AD → AD ＝ 25/4。半径 ＝ 25/8' }
    ]
  });

  /* ================= 12. つる神宮：切り口技（立体は 平らな 見取り図で あつかう） ================= */
  function pr3(v) { return { x: v[0] + 0.42 * v[1], y: v[2] + 0.3 * v[1] }; }      // 見取り図（ななめ から 見た 図）
  function d3(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  function dot3(a, b, c, d) { return (b[0] - a[0]) * (d[0] - c[0]) + (b[1] - a[1]) * (d[1] - c[1]) + (b[2] - a[2]) * (d[2] - c[2]); }
  function area3(a, b, c) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; }
  /* 直方体：よこ w・おく行き dd・高さ h。V ＝ 立体の 座標（検算は こちらで） */
  function box3(wd, dd, h, o) {
    var V = { A: [0, 0, 0], B: [wd, 0, 0], C: [wd, dd, 0], D: [0, dd, 0], E: [0, 0, h], F: [wd, 0, h], G: [wd, dd, h], H: [0, dd, h] };
    var LD = { A: 225, B: 300, C: 0, D: 160, E: 180, F: 300, G: 45, H: 135 }, g = { P: {}, V: V };
    for (var k in V) g.P[k] = at(pr3(V[k]), { f: 1, ld: LD[k] });
    if (o) for (var n in o) g.P[n][o[n]] = 1;
    g.center = pr3([wd / 2, dd / 2, h / 2]);
    g.segs = [{ a: 'A', b: 'D', k: 'dash' }, { a: 'D', b: 'C', k: 'dash' }, { a: 'D', b: 'H', k: 'dash' },
      { a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'A', b: 'E' }, { a: 'B', b: 'F' }, { a: 'C', b: 'G' }, { a: 'E', b: 'F' }, { a: 'F', b: 'G' }, { a: 'G', b: 'H' }, { a: 'H', b: 'E' }];
    return g;
  }
  function g3len(a, b, v) { return { t: a + b + ' = ' + v + '（立体の 長さ）', v: v, f: function (g) { return d3(g.V[a], g.V[b]); } }; }
  function g3perp(a, b, c, d) { return { t: a + b + ' と ' + c + d + ' は 直角（立体で）', v: 0, f: function (g) { return dot3(g.V[a], g.V[b], g.V[c], g.V[d]); } }; }
  var boxGivens = [g3perp('A', 'B', 'B', 'C'), g3perp('C', 'G', 'A', 'B'), g3perp('C', 'G', 'B', 'C'),
    { t: '見取り図は 立体の 点を そのまま うつした もの', v: 0, f: function (g) { var e = 0; for (var k in g.V) e += dist(g.P[k], pr3(g.V[k])); return e; } }];
  add({
    id: 'c12p', ch: 'c12', lv: 'p', title: '箱の 底の ななめ', ans: [5, 1], unit: '', tech: ['c12', 'c5'],
    q: '直方体（箱）の 底の 面ABCD は、AB ＝ 4、BC ＝ 3 の 長方形。底の 面の 対角線AC の 長さは いくつ？（箱は ななめから 見た 図）',
    view: [-1.6, -1.4, 6.9, 4.4], init: {},
    build: function () {
      var g = box3(4, 3, 2);
      g.polys = [{ pts: ['A', 'B', 'C', 'D'] }];
      g.segs.push({ a: 'A', b: 'C', k: 'ask' });
      g.dims = [{ a: 'A', b: 'B', text: '4', side: -1 }, { a: 'B', b: 'C', text: '3', side: -1 }, { a: 'A', b: 'C', text: '？', k: 'ask', side: 1, t: 0.45 }];
      return g;
    },
    givens: [g3len('A', 'B', 4), g3len('B', 'C', 3)].concat(boxGivens),
    answer: function (g) { return d3(g.V.A, g.V.C); },
    hintLines: [['A', 'B'], ['B', 'C']],
    hints: ['底の 面だけを 上から 見た つもりで。AB ＝ 4、BC ＝ 3 の 長方形で、角B は 直角。', '', 'AC × AC ＝ 4 × 4 ＋ 3 × 3 ＝ 25'],
    steps: [
      { lines: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']], text: '切り口技：底の 面だけを 平らに かき直す。4 × 3 の 長方形。' },
      { lines: [['A', 'B'], ['B', 'C'], ['A', 'C']], text: '図では ななめに 見えても、角B は 本当は 直角。三角形ABC は 直角三角形。' },
      { lines: [['A', 'C']], text: 'ましかく技：AC × AC ＝ 4×4 ＋ 3×3 ＝ 25 → AC ＝ 5' }
    ]
  });
  add({
    id: 'c12a', ch: 'c12', lv: 'a', title: 'ななめの 切り口', ans: [50, 1], unit: '', tech: ['c12', 'c5'],
    q: '直方体（AB ＝ 8、BC ＝ 6、高さ CG ＝ 5）を、A・C・G・E を 通る 面で まっすぐ 切った。切り口の 長方形ACGE の 面積は いくつ？',
    view: [-1.8, -1.6, 12.4, 8.4], init: {},
    build: function () {
      var g = box3(8, 6, 5);
      g.polys = [{ pts: ['A', 'C', 'G', 'E'], k: 'ask' }];
      g.segs.push({ a: 'A', b: 'C', k: 'ask' }, { a: 'E', b: 'G', k: 'ask' });
      g.dims = [{ a: 'A', b: 'B', text: '8', side: -1 }, { a: 'B', b: 'C', text: '6', side: -1 }, { a: 'C', b: 'G', text: '5', side: -1 }];
      return g;
    },
    givens: [g3len('A', 'B', 8), g3len('B', 'C', 6), g3len('C', 'G', 5), g3perp('A', 'C', 'C', 'G'), g3perp('A', 'E', 'A', 'C')].concat(boxGivens),
    answer: function (g) { return area3(g.V.A, g.V.C, g.V.G) + area3(g.V.A, g.V.G, g.V.E); },
    hintLines: [['A', 'C']],
    hints: ['切り口は、よこが AC・たてが 高さ 5 の 長方形。まず 底の 面で AC の 長さを 出す。', '', 'AC × AC ＝ 8×8 ＋ 6×6 ＝ 100 → AC ＝ 10。面積 ＝ 10 × 5'],
    steps: [
      { lines: [['A', 'B'], ['B', 'C'], ['A', 'C']], text: '底の 面を 平らに 見る：直角三角形ABC。ましかく技で AC × AC ＝ 64 ＋ 36 ＝ 100 → AC ＝ 10' },
      { lines: [['A', 'C'], ['C', 'G'], ['G', 'E'], ['E', 'A']], text: '切り口技：切り口ACGE を 平らに かき直すと、よこ 10・たて 5 の 長方形。' },
      { lines: [['A', 'C'], ['C', 'G']], text: '面積 ＝ 10 × 5 ＝ 50' }
    ]
  });
  add({
    id: 'c12b', ch: 'c12', lv: 'b', title: '箱の 中の いちばん 長い 線', ans: [13, 1], unit: '', tech: ['c12', 'c5'],
    q: '直方体（AB ＝ 4、BC ＝ 3、高さ CG ＝ 12）の、角A から むかいの 角G まで 箱の 中を まっすぐ むすんだ 線AG の 長さは いくつ？',
    view: [-2.4, -1.6, 7.6, 14.6], init: {},
    build: function () {
      var g = box3(4, 3, 12);
      g.segs.push({ a: 'A', b: 'G', k: 'ask' });
      g.dims = [{ a: 'A', b: 'B', text: '4', side: -1 }, { a: 'B', b: 'C', text: '3', side: -1 }, { a: 'C', b: 'G', text: '12', side: -1 }, { a: 'A', b: 'G', text: '？', k: 'ask', side: 1, t: 0.4 }];
      return g;
    },
    givens: [g3len('A', 'B', 4), g3len('B', 'C', 3), g3len('C', 'G', 12), g3perp('A', 'C', 'C', 'G')].concat(boxGivens),
    answer: function (g) { return d3(g.V.A, g.V.G); },
    hintLines: [['A', 'C'], ['C', 'G']],
    hints: ['A と C を むすぶ。三角形ACG は、角C が 直角の 直角三角形（切り口）。', '', 'AC ＝ 5（4 と 3 から）。AG × AG ＝ 5×5 ＋ 12×12 ＝ 169'],
    steps: [
      { lines: [['A', 'B'], ['B', 'C'], ['A', 'C']], text: '底の 面：ましかく技で AC × AC ＝ 16 ＋ 9 ＝ 25 → AC ＝ 5' },
      { lines: [['A', 'C'], ['C', 'G'], ['A', 'G']], text: '切り口技：三角形ACG を 平らに かき直す。CG は 底の 面に まっすぐ 立つので、角C は 直角。' },
      { lines: [['A', 'G']], text: 'AG × AG ＝ 5×5 ＋ 12×12 ＝ 169 → AG ＝ 13' }
    ]
  });
  add({
    id: 'c12c', ch: 'c12', lv: 'c', title: 'ひもを ぴんと はる', ans: [10, 1], unit: '', tech: ['c12', 'c5'],
    q: '直方体（よこ 8・高さ 4・おく行き 2）の 前の 面と 上の 面を ひらいて 平らに した 図。A から、ふち EF を こえて G まで、表面に ひもを ぴんと はる。ひもの 長さは いくつ？',
    view: [-1.8, -1.6, 9.8, 7.6], init: {},
    build: function () {
      var g = { P: {} }, A = pt(0, 0), B = pt(8, 0), F = pt(8, 4), E = pt(0, 4), Gp = pt(8, 6), H = pt(0, 6);
      ptsF(g, { A: A, B: B, F: F, E: E, G: Gp, H: H });
      g.P.A.ld = 225; g.P.B.ld = 315; g.P.F.ld = 0; g.P.E.ld = 180; g.P.G.ld = 45; g.P.H.ld = 135;
      g.P.P = at(G.meet(A, G.sub(Gp, A), E, G.sub(F, E)), { f: 1, ld: 100 });
      g.polys = [{ pts: ['A', 'B', 'F', 'E'] }, { pts: ['E', 'F', 'G', 'H'], fill: 'rgba(31,111,184,.14)' }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'F' }, { a: 'F', b: 'G' }, { a: 'G', b: 'H' }, { a: 'H', b: 'E' }, { a: 'E', b: 'A' }, { a: 'E', b: 'F', k: 'dash' }, { a: 'A', b: 'G', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '8', side: -1 }, { a: 'B', b: 'F', text: '4', side: -1 }, { a: 'F', b: 'G', text: '2', side: -1 }];
      g.texts = [{ x: 2, y: 1.2, text: '前の 面' }, { x: 2, y: 5.3, text: '上の 面' }];
      return g;
    },
    givens: [gv.len('A', 'B', 8), gv.len('B', 'F', 4), gv.len('F', 'G', 2), gv.perp('A', 'B', 'B', 'F'), gv.on('F', 'B', 'G'), gv.par('A', 'B', 'E', 'F'), gv.par('A', 'B', 'H', 'G'), gv.on('P', 'A', 'G'), gv.on('P', 'E', 'F')],
    answer: function (g) { return dist(g.P.A, g.P.G); },
    hintLines: [['A', 'B'], ['B', 'G']],
    hints: ['ひらいた 図では、ぴんと はった ひもは まっすぐな 線AG。よこ 8、たて 4 ＋ 2 ＝ 6 の 直角三角形ABG を 見る。', '', 'AG × AG ＝ 8×8 ＋ 6×6 ＝ 100'],
    steps: [
      { lines: [['A', 'G']], text: '切り口技（ひらく）：面を 平らに ひらくと、いちばん 短い 道は まっすぐな 線AG。' },
      { lines: [['A', 'B'], ['B', 'G'], ['A', 'G']], text: '三角形ABG は 直角三角形：よこ AB ＝ 8、たて BG ＝ 4 ＋ 2 ＝ 6。' },
      { lines: [['A', 'G']], text: 'ましかく技：AG × AG ＝ 64 ＋ 36 ＝ 100 → ひもの 長さ ＝ 10' }
    ]
  });
  add({
    id: 'c12d', ch: 'c12', lv: 'd', title: '四角すいの かべ', ans: [15, 1], unit: '', tech: ['c12', 'c5', 'c1'],
    q: '底面が 1辺 6 の 正方形ABCD、高さ（てっぺんT から 底面の まん中O まで）が 4 の 四角すい。かべの 三角形TAB の 面積は いくつ？（M は AB の まん中）',
    view: [-1.8, -1.6, 10.4, 7.6], init: {},
    build: function () {
      var V = { A: [0, 0, 0], B: [6, 0, 0], C: [6, 6, 0], D: [0, 6, 0], O: [3, 3, 0], M: [3, 0, 0], T: [3, 3, 4] }, g = { P: {}, V: V };
      var LD = { A: 225, B: 315, C: 0, D: 150, O: 0, M: 270, T: 90 };
      for (var k in V) g.P[k] = at(pr3(V[k]), { f: 1, ld: LD[k] });
      g.center = pr3([3, 3, 1.5]);
      g.polys = [{ pts: ['T', 'A', 'B'], k: 'ask' }];
      g.segs = [{ a: 'A', b: 'D', k: 'dash' }, { a: 'D', b: 'C', k: 'dash' }, { a: 'T', b: 'D', k: 'dash' }, { a: 'T', b: 'O', k: 'dash' },
        { a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'T', b: 'A' }, { a: 'T', b: 'B' }, { a: 'T', b: 'C' }];
      g.dims = [{ a: 'A', b: 'B', text: '6', side: -1, t: 0.78 }, { a: 'B', b: 'C', text: '6', side: -1 }, { a: 'T', b: 'O', text: '4', side: -1, t: 0.4 }];
      return g;
    },
    givens: [g3len('A', 'B', 6), g3len('B', 'C', 6), g3len('T', 'O', 4), g3perp('T', 'O', 'A', 'B'), g3perp('T', 'O', 'B', 'C'), g3perp('A', 'B', 'B', 'C'),
      { t: 'O は 底面の まん中・M は AB の まん中', v: 0, f: function (g) { var V = g.V; return d3(V.O, [(V.A[0] + V.C[0]) / 2, (V.A[1] + V.C[1]) / 2, 0]) + d3(V.M, [(V.A[0] + V.B[0]) / 2, (V.A[1] + V.B[1]) / 2, 0]); } },
      { t: '見取り図は 立体の 点を そのまま うつした もの', v: 0, f: function (g) { var e = 0; for (var k in g.V) e += dist(g.P[k], pr3(g.V[k])); return e; } }],
    answer: function (g) { return area3(g.V.T, g.V.A, g.V.B); },
    hintLines: [['T', 'M'], ['O', 'M']],
    hints: ['T と M、O と M を むすぶ。三角形TOM は 直角三角形（TO ＝ 4、OM ＝ 3）。TM が かべの 三角形の 高さ。', '', 'TM × TM ＝ 4×4 ＋ 3×3 ＝ 25 → TM ＝ 5。面積 ＝ 6 × 5 ÷ 2'],
    steps: [
      { lines: [['T', 'O'], ['O', 'M'], ['T', 'M']], text: '切り口技：T・O・M を 通る 切り口は 直角三角形。OM は 6 ÷ 2 ＝ 3、TO ＝ 4。' },
      { lines: [['T', 'M']], text: 'ましかく技：TM × TM ＝ 16 ＋ 9 ＝ 25 → TM ＝ 5。これが かべの 三角形の 高さ。' },
      { lines: [['A', 'B'], ['T', 'M']], text: 'はんぶん技：面積 ＝ 6 × 5 ÷ 2 ＝ 15' }
    ]
  });

  /* ====================================================================================
     第3部　角度と 長さの 崩し方（13〜18）。答えに √ が 入る（ans ＝ [p, q, r] ＝ (p/q)×√r）
     ==================================================================================== */
  function tri3(g, lds) { g.polys = [{ pts: ['A', 'B', 'C'] }]; g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }]; if (lds) { g.P.A.ld = lds[0]; g.P.B.ld = lds[1]; g.P.C.ld = lds[2]; } return g; }
  /* 2つの 辺 AB・AC と はさむ 角A から 三角形を 作る */
  function sas(c, b, ang) { var g = { P: {} }; ptsF(g, { A: pt(0, 0), B: pt(c, 0), C: G.polar(pt(0, 0), b, ang) }); return tri3(g, [225, 315, 90]); }
  function askSeg(g, a, b) { g.segs.forEach(function (s) { if ((s.a === a && s.b === b) || (s.a === b && s.b === a)) s.k = 'ask'; }); }

  /* ================= 13. とんび神社：さんかく定規技 ================= */
  add({
    id: 'c13p', ch: 'c13', lv: 'p', title: '30° の 直角三角形', ans: [2, 1], unit: '', tech: ['c13'],
    q: '角A ＝ 30°、角B ＝ 90° の 直角三角形ABC。大きさを かえて くらべよう。ななめの 辺AC ÷ みじかい 辺BC は いくつ？',
    move: 'C を うごかすと、形は そのままで 大きさが かわる。',
    view: [-1.6, -1.6, 10.6, 6.6], init: { x: 6 },
    build: function (s) {
      var g = { P: {} }, A = pt(0, 0), B = pt(s.x, 0), C = G.meet(A, G.dir(30), B, pt(0, 1));
      g.P.A = at(A, { f: 1 }); g.P.B = at(B); g.P.C = at(C, { d: 1 });
      tri3(g, [200, 315, 60]);
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '30°', rpx: 30 }];
      g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      return g;
    },
    handles: { C: function (s, p) { s.x = G.clamp(p.x, 3, 9); } },
    watch: [w.len('B', 'C'), w.len('A', 'C'), { t: 'AC ÷ BC', same: 1, f: function (g) { return dist(g.P.A, g.P.C) / dist(g.P.B, g.P.C); } }],
    givens: [gv.ang('B', 'A', 'C', 30), gv.perp('A', 'B', 'B', 'C')],
    answer: function (g) { return dist(g.P.A, g.P.C) / dist(g.P.B, g.P.C); },
    hintLines: [['A', 'C'], ['B', 'C']],
    hints: ['C を うごかして、上の「かわらない」数字を 見よう。大きさを かえても 比は 同じ。', '', 'AC ÷ BC ＝ ？（30° の 直角三角形では、ななめは みじかい 辺の ちょうど 何倍？）'],
    steps: [
      { lines: [['A', 'C'], ['B', 'C']], text: '30°・60°・90° の 三角形は、正三角形を まっぷたつに した 形。' },
      { lines: [['B', 'C']], text: 'だから みじかい 辺BC は、ななめの 辺AC の ちょうど 半分。' },
      { lines: [['A', 'C']], text: 'AC ÷ BC ＝ 2（大きさを かえても 同じ）' }
    ]
  });
  add({
    id: 'c13a', ch: 'c13', lv: 'a', title: 'ましかくの ななめ', ans: [4, 1, 2], unit: '', tech: ['c13', 'c5'],
    q: '1辺 4 の ましかく（正方形）ABCD。対角線AC の 長さは いくつ？（√ の キーを 使おう）',
    view: [-1.4, -1.4, 5.4, 5.4], init: {},
    build: function () {
      var g = { P: {} }; ptsF(g, { A: pt(0, 0), B: pt(4, 0), C: pt(4, 4), D: pt(0, 4) });
      g.P.A.ld = 225; g.P.B.ld = 315; g.P.C.ld = 45; g.P.D.ld = 135;
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }, { a: 'A', b: 'C', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '4', side: -1 }, { a: 'B', b: 'C', text: '4', side: -1 }, { a: 'A', b: 'C', text: '？', k: 'ask', side: 1 }];
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '45°', rpx: 28 }];
      g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.len('A', 'B', 4), gv.len('B', 'C', 4), gv.perp('A', 'B', 'B', 'C'), gv.len('C', 'D', 4), gv.len('D', 'A', 4)],
    answer: function (g) { return dist(g.P.A, g.P.C); },
    hintLines: [['A', 'B'], ['B', 'C']],
    hints: ['三角形ABC は、45° の 直角二等辺三角形。辺の 比は 1：1：√2。', '', 'ななめ ＝ 4 × √2（ましかく技なら 4×4 ＋ 4×4 ＝ 32）'],
    steps: [
      { lines: [['A', 'B'], ['B', 'C'], ['A', 'C']], text: 'ましかくを ななめに 切ると、45°・45°・90° の 三角形。' },
      { lines: [['A', 'C']], text: 'さんかく定規技：辺の 比は 1：1：√2。ななめは 1辺の √2 倍。' },
      { lines: [['A', 'C']], text: 'AC ＝ 4 × √2 ＝ 4√2（ましかく技でも √32 ＝ 4√2）' }
    ]
  });
  add({
    id: 'c13b', ch: 'c13', lv: 'b', title: '正三角形の 高さ', ans: [3, 1, 3], unit: '', tech: ['c13', 'c3'],
    q: '1辺 6 の 正三角形ABC。A から BC に おろした 高さAM の 長さは いくつ？（M は BC の まん中）',
    view: [-1.6, -1.6, 7.6, 6.8], init: {},
    build: function () {
      var g = { P: {} }, B = pt(0, 0), C = pt(6, 0), A = G.circCirc(B, 6, C, 6)[0];
      ptsF(g, { A: A, B: B, C: C, M: G.mid(B, C) }); tri3(g, [90, 225, 315]); g.P.M.ld = 270;
      g.segs.push({ a: 'A', b: 'M', k: 'ask' });
      g.dims = [{ a: 'A', b: 'B', text: '6', side: 1 }, { a: 'A', b: 'C', text: '6', side: -1 }, { a: 'B', b: 'C', text: '6', side: -1, t: 0.25 }, { a: 'A', b: 'M', text: '？', k: 'ask', side: -1, t: 0.6 }];
      g.angs = [{ at: 'B', a: 'C', b: 'A', text: '60°', rpx: 26 }];
      g.rights = [{ at: 'M', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.len('A', 'B', 6), gv.len('A', 'C', 6), gv.len('B', 'C', 6), gv.perp('A', 'M', 'B', 'C'), gv.on('M', 'B', 'C')],
    answer: function (g) { return dist(g.P.A, g.P.M); },
    hintLines: [['A', 'M'], ['B', 'M']],
    hints: ['三角形ABM は 30°・60°・90°。みじかい 辺 BM ＝ 3、ななめ AB ＝ 6。', '', '比は 1：2：√3 → 高さ ＝ 3 × √3'],
    steps: [
      { lines: [['A', 'M']], text: 'わけわけ技：高さAM で まっぷたつ。BM ＝ 3。' },
      { lines: [['A', 'B'], ['B', 'M'], ['A', 'M']], text: '三角形ABM は 30°・60°・90°。さんかく定規技：1：2：√3。' },
      { lines: [['A', 'M']], text: 'みじかい 辺 3 の √3 倍 → AM ＝ 3√3' }
    ]
  });
  add({
    id: 'c13c', ch: 'c13', lv: 'c', title: 'ななめを さかのぼる', ans: [4, 1, 3], unit: '', tech: ['c13'],
    q: '角A ＝ 60°、角B ＝ 90° の 直角三角形ABC。60° の むかいの 辺BC ＝ 6 のとき、ななめの 辺AC の 長さは いくつ？',
    view: [-1.6, -1.6, 7.8, 5.2], init: {},
    build: function () {
      var g = { P: {} }, B = pt(0, 0), C = pt(6, 0), A = G.meet(B, pt(0, 1), C, G.dir(150));
      ptsF(g, { A: A, B: B, C: C }); tri3(g, [135, 225, 315]); askSeg(g, 'A', 'C');
      g.dims = [{ a: 'B', b: 'C', text: '6', side: -1 }, { a: 'A', b: 'C', text: '？', k: 'ask', side: 1 }];
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '60°', rpx: 22 }, { at: 'C', a: 'A', b: 'B', text: '30°', rpx: 34 }];
      g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.len('B', 'C', 6), gv.ang('B', 'A', 'C', 60), gv.perp('A', 'B', 'B', 'C')],
    answer: function (g) { return dist(g.P.A, g.P.C); },
    hintLines: [['A', 'B'], ['A', 'C']],
    hints: ['30°・60°・90° の 比は「みじかい：ななめ：60° の むかい ＝ 1：2：√3」。BC が √3 に あたる。', '', 'みじかい 辺AB ＝ 6 ÷ √3。ななめ ＝ その 2倍 ＝ 12/√3 ＝ ？'],
    steps: [
      { lines: [['B', 'C']], text: 'さんかく定規技：BC（60° の むかい）が 比の √3 に あたる。' },
      { lines: [['A', 'B']], text: 'みじかい 辺AB ＝ 6 ÷ √3 ＝ 2√3（6 ＝ 2√3 × √3）' },
      { lines: [['A', 'C']], text: 'ななめ AC ＝ みじかい 辺の 2倍 ＝ 4√3（12/√3 と 同じ）' }
    ]
  });

  /* ================= 14. いるか八幡：比の名前技（sin・cos・tan） ================= */
  add({
    id: 'c14p', ch: 'c14', lv: 'p', title: 'サインは 辺の 比', ans: [3, 5], unit: '', tech: ['c14'],
    q: '角B が 直角の 三角形ABC（辺の 比は AB：BC：CA ＝ 4：3：5）。sin A（＝ むかいの 辺BC ÷ ななめの 辺AC）は いくつ？ 分数で 答えよう。',
    move: 'C を うごかすと、形は そのままで 大きさが かわる。',
    view: [-1.6, -1.6, 10.6, 8], init: { x: 6 },
    build: function (s) {
      var g = { P: {} }, A = pt(0, 0), B = pt(s.x, 0), C = G.meet(A, pt(4, 3), B, pt(0, 1));
      g.P.A = at(A, { f: 1 }); g.P.B = at(B); g.P.C = at(C, { d: 1 });
      tri3(g, [200, 315, 60]);
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: 'A', rpx: 28 }];
      g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      return g;
    },
    handles: { C: function (s, p) { s.x = G.clamp(p.x, 3, 9); } },
    watch: [w.len('B', 'C'), w.len('A', 'C'), { t: 'BC ÷ AC', same: 1, dp: 2, f: function (g) { return dist(g.P.B, g.P.C) / dist(g.P.A, g.P.C); } }],
    givens: [gv.perp('A', 'B', 'B', 'C'), { t: 'AB：BC = 4：3', v: 0.75, f: function (g) { return dist(g.P.B, g.P.C) / dist(g.P.A, g.P.B); } }, { t: 'BC：CA = 3：5', v: 0.6, f: function (g) { return dist(g.P.B, g.P.C) / dist(g.P.A, g.P.C); } }],
    answer: function (g) { return dist(g.P.B, g.P.C) / dist(g.P.A, g.P.C); },
    hintLines: [['B', 'C'], ['A', 'C']],
    hints: ['大きさを かえても「BC ÷ AC」は かわらない。比が 3：5 だから…', '', 'sin A ＝ BC ÷ AC ＝ 3 ÷ 5 ＝ ？（分数で）'],
    steps: [
      { lines: [['B', 'C']], text: '角A の むかいの 辺は BC（比で 3）。' },
      { lines: [['A', 'C']], text: 'ななめの 辺は AC（比で 5）。大きさを かえても 比は 同じ。' },
      { lines: [['B', 'C'], ['A', 'C']], text: 'sin A ＝ むかい ÷ ななめ ＝ 3/5' }
    ]
  });
  add({
    id: 'c14a', ch: 'c14', lv: 'a', title: 'sin30°', ans: [1, 2], unit: '', tech: ['c14', 'c13'],
    q: '角A ＝ 30°、角B ＝ 90° の 三角形ABC で、BC ＝ 3、AC ＝ 6。sin30°（＝ むかいの 辺BC ÷ ななめの 辺AC）は いくつ？',
    view: [-1.6, -1.6, 7, 4.6], init: {},
    build: function () {
      var g = { P: {} }, A = pt(0, 0), C = G.polar(A, 6, 30), B = G.foot(C, A, pt(1, 0));
      ptsF(g, { A: A, B: B, C: C }); tri3(g, [200, 315, 60]);
      g.dims = [{ a: 'B', b: 'C', text: '3', side: -1 }, { a: 'A', b: 'C', text: '6', side: 1 }];
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '30°', rpx: 34 }];
      g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.ang('B', 'A', 'C', 30), gv.perp('A', 'B', 'B', 'C'), gv.len('B', 'C', 3), gv.len('A', 'C', 6)],
    answer: function (g) { return dist(g.P.B, g.P.C) / dist(g.P.A, g.P.C); },
    hintLines: [['B', 'C'], ['A', 'C']],
    hints: ['sin は「むかいの 辺 ÷ ななめの 辺」。30° の むかいは BC、ななめは AC。', '', '3 ÷ 6 ＝ ？'],
    steps: [
      { lines: [['B', 'C']], text: '30° の むかいの 辺は BC ＝ 3。' },
      { lines: [['A', 'C']], text: 'ななめの 辺は AC ＝ 6（さんかく定規技：みじかい 辺の 2倍）。' },
      { lines: [['B', 'C'], ['A', 'C']], text: 'sin30° ＝ 3 ÷ 6 ＝ 1/2（どんな 大きさでも 同じ）' }
    ]
  });
  add({
    id: 'c14b', ch: 'c14', lv: 'b', title: 'cos45°', ans: [1, 2, 2], unit: '', tech: ['c14', 'c13'],
    q: '角B が 直角で AB ＝ BC ＝ 4 の 三角形ABC（だから 角A ＝ 45°）。cos45°（＝ となりの 辺AB ÷ ななめの 辺AC）は いくつ？',
    view: [-1.4, -1.4, 5.6, 5.2], init: {},
    build: function () {
      var g = { P: {} }; ptsF(g, { A: pt(0, 0), B: pt(4, 0), C: pt(4, 4) }); tri3(g, [200, 315, 60]);
      g.dims = [{ a: 'A', b: 'B', text: '4', side: -1 }, { a: 'B', b: 'C', text: '4', side: -1 }];
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '45°', rpx: 30 }];
      g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.len('A', 'B', 4), gv.len('B', 'C', 4), gv.perp('A', 'B', 'B', 'C'), gv.ang('B', 'A', 'C', 45)],
    answer: function (g) { return dist(g.P.A, g.P.B) / dist(g.P.A, g.P.C); },
    hintLines: [['A', 'B'], ['A', 'C']],
    hints: ['まず ななめの 辺AC を 出す。45° の 直角二等辺三角形は 1：1：√2 だから AC ＝ 4√2。', '', 'cos45° ＝ 4 ÷ 4√2 ＝ 1/√2（＝ √2/2）'],
    steps: [
      { lines: [['A', 'C']], text: 'さんかく定規技：ななめ AC ＝ 4√2。' },
      { lines: [['A', 'B'], ['A', 'C']], text: 'cos は「となりの 辺 ÷ ななめの 辺」→ 4 ÷ 4√2 ＝ 1/√2' },
      { lines: [['A', 'B']], text: '分母と 分子に √2 を かけて √2/2（1/√2 と 同じ 数）' }
    ]
  });
  add({
    id: 'c14c', ch: 'c14', lv: 'c', title: '木の 高さ', ans: [10, 1, 3], unit: '', tech: ['c14', 'c13'],
    q: '木の ねもと F から 10 はなれた 点P で、木の てっぺん T を 見上げると 60° だった。木の 高さ TF は いくつ？（tan60° ＝ 高さ ÷ はなれた きょり）',
    view: [-1.8, -1.8, 13, 19], init: {},
    build: function () {
      var g = { P: {} }, Pp = pt(0, 0), F = pt(10, 0), T = G.meet(Pp, G.dir(60), F, pt(0, 1));
      ptsF(g, { P: Pp, F: F, T: T }); g.P.P.ld = 200; g.P.F.ld = 315; g.P.T.ld = 60;
      g.polys = [{ pts: ['P', 'F', 'T'] }];
      g.segs = [{ a: 'P', b: 'F' }, { a: 'F', b: 'T', k: 'ask' }, { a: 'T', b: 'P', k: 'thin' }];
      g.dims = [{ a: 'P', b: 'F', text: '10', side: -1 }, { a: 'F', b: 'T', text: '？', k: 'ask', side: -1 }];
      g.angs = [{ at: 'P', a: 'F', b: 'T', text: '60°', rpx: 26 }];
      g.rights = [{ at: 'F', a: 'P', b: 'T' }];
      return g;
    },
    givens: [gv.len('P', 'F', 10), gv.ang('F', 'P', 'T', 60), gv.perp('P', 'F', 'F', 'T')],
    answer: function (g) { return dist(g.P.T, g.P.F); },
    hintLines: [['P', 'F'], ['F', 'T']],
    hints: ['tan は「むかいの 辺 ÷ となりの 辺」。60° の 直角三角形の 比は 1：2：√3 だから tan60° ＝ √3。', '', '高さ ＝ 10 × tan60° ＝ 10 × √3'],
    steps: [
      { lines: [['P', 'F'], ['F', 'T'], ['T', 'P']], text: '地面と 木は 直角。三角形PFT は 30°・60°・90°。' },
      { lines: [['P', 'F'], ['F', 'T']], text: '比の名前技：tan60° ＝ 高さ ÷ きょり ＝ √3 ÷ 1 ＝ √3（さんかく定規技）。' },
      { lines: [['F', 'T']], text: '高さ ＝ 10 × √3 ＝ 10√3（やく 17.3）' }
    ]
  });

  /* ================= 15. おおかみ稲荷：面積の サイン技 ================= */
  function sasB(a, c, ang) {       /* B を 左下に：BC ＝ a（底辺）、BA ＝ c、はさむ 角B */
    var g = { P: {} }; ptsF(g, { B: pt(0, 0), C: pt(a, 0), A: G.polar(pt(0, 0), c, ang) }); tri3(g, [90, 225, 315]);
    g.angs = [{ at: 'B', a: 'C', b: 'A', text: ang + '°', rpx: 30 }];
    return g;
  }
  add({
    id: 'c15p', ch: 'c15', lv: 'p', title: 'ななめの 辺から 高さ', ans: [3, 1], unit: '', tech: ['c15', 'c14'],
    q: '三角形ABC で、AB ＝ 6、角B ＝ 30°。A から BC に おろした 高さAH は いくつ？（高さ ＝ AB × sin30°）',
    view: [-1.6, -1.6, 10.6, 4.8], init: {},
    build: function () {
      var g = sasB(9, 6, 30); g.P.H = at(G.foot(g.P.A, g.P.B, g.P.C), { f: 1, ld: 270 });
      g.segs.push({ a: 'A', b: 'H', k: 'ask' });
      g.dims = [{ a: 'A', b: 'B', text: '6', side: 1 }, { a: 'A', b: 'H', text: '？', k: 'ask', side: -1 }];
      g.rights = [{ at: 'H', a: 'A', b: 'C' }];
      return g;
    },
    givens: [gv.len('A', 'B', 6), gv.ang('A', 'B', 'C', 30), gv.perp('A', 'H', 'B', 'C'), gv.on('H', 'B', 'C')],
    answer: function (g) { return dist(g.P.A, g.P.H); },
    hintLines: [['A', 'B'], ['A', 'H']],
    hints: ['三角形ABH は 30° の 直角三角形。AH は 30° の むかい、AB は ななめ。sin30° ＝ 1/2。', '', '高さ ＝ 6 × 1/2 ＝ ？'],
    steps: [
      { lines: [['A', 'B'], ['B', 'H'], ['A', 'H']], text: '高さAH を ひくと、30° の 直角三角形ABH。' },
      { lines: [['A', 'H'], ['A', 'B']], text: '比の名前技：sin30° ＝ AH ÷ AB ＝ 1/2。' },
      { lines: [['A', 'H']], text: '高さ ＝ AB × sin30° ＝ 6 × 1/2 ＝ 3' }
    ]
  });
  add({
    id: 'c15a', ch: 'c15', lv: 'a', title: '2辺と はさむ 角', ans: [6, 1], unit: '', tech: ['c15', 'c1'],
    q: '三角形ABC で、BC ＝ 6、AB ＝ 4、はさむ 角B ＝ 30°。面積は いくつ？',
    view: [-1.6, -1.6, 7.6, 3.6], init: {},
    build: function () { var g = sasB(6, 4, 30); g.dims = [{ a: 'A', b: 'B', text: '4', side: 1 }, { a: 'B', b: 'C', text: '6', side: -1 }]; return g; },
    givens: [gv.len('B', 'C', 6), gv.len('A', 'B', 4), gv.ang('A', 'B', 'C', 30)],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['B', 'C'], ['A', 'B']],
    hints: ['高さは AB × sin30° ＝ 4 × 1/2 ＝ 2。底辺は 6。', '', '面積 ＝ 1/2 × 6 × 4 × sin30° ＝ 1/2 × 6 × 4 × 1/2'],
    steps: [
      { lines: [['A', 'B']], text: '高さ ＝ AB × sin30° ＝ 4 × 1/2 ＝ 2（比の名前技）。' },
      { lines: [['B', 'C']], text: 'はんぶん技：面積 ＝ 底辺 6 × 高さ 2 ÷ 2。' },
      { lines: [['A', 'B'], ['B', 'C']], text: 'まとめると 面積 ＝ 1/2 × 6 × 4 × sin30° ＝ 6' }
    ]
  });
  add({
    id: 'c15b', ch: 'c15', lv: 'b', title: '60° を はさむ', ans: [6, 1, 3], unit: '', tech: ['c15', 'c13'],
    q: '三角形ABC で、BC ＝ 6、AB ＝ 4、はさむ 角B ＝ 60°。面積は いくつ？',
    view: [-1.6, -1.6, 7.6, 4.8], init: {},
    build: function () { var g = sasB(6, 4, 60); g.dims = [{ a: 'A', b: 'B', text: '4', side: 1 }, { a: 'B', b: 'C', text: '6', side: -1 }]; return g; },
    givens: [gv.len('B', 'C', 6), gv.len('A', 'B', 4), gv.ang('A', 'B', 'C', 60)],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['B', 'C'], ['A', 'B']],
    hints: ['sin60° ＝ √3/2（さんかく定規技：60° の むかい ÷ ななめ ＝ √3 ÷ 2）。', '', '面積 ＝ 1/2 × 6 × 4 × √3/2'],
    steps: [
      { lines: [['A', 'B']], text: 'sin60° ＝ √3/2 だから、高さ ＝ 4 × √3/2 ＝ 2√3。' },
      { lines: [['B', 'C']], text: '面積の サイン技：面積 ＝ 1/2 × 6 × 4 × sin60°' },
      { lines: [['A', 'B'], ['B', 'C']], text: '＝ 12 × √3/2 ＝ 6√3' }
    ]
  });
  add({
    id: 'c15c', ch: 'c15', lv: 'c', title: '平行四辺形の 面積', ans: [20, 1, 3], unit: '', tech: ['c15', 'c10'],
    q: '平行四辺形ABCD で、AB ＝ 8、AD ＝ 5、角A ＝ 60°。面積は いくつ？',
    view: [-1.6, -1.6, 12.2, 5.8], init: {},
    build: function () {
      var g = { P: {} }, A = pt(0, 0), B = pt(8, 0), D = G.polar(A, 5, 60), C = G.add(B, D);
      ptsF(g, { A: A, B: B, C: C, D: D }); g.P.A.ld = 225; g.P.B.ld = 315; g.P.C.ld = 45; g.P.D.ld = 135;
      g.polys = [{ pts: ['A', 'B', 'C', 'D'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }];
      g.dims = [{ a: 'A', b: 'B', text: '8', side: -1 }, { a: 'A', b: 'D', text: '5', side: 1 }];
      g.angs = [{ at: 'A', a: 'B', b: 'D', text: '60°', rpx: 26 }];
      return g;
    },
    givens: [gv.len('A', 'B', 8), gv.len('A', 'D', 5), gv.ang('B', 'A', 'D', 60), gv.par('A', 'B', 'D', 'C'), gv.par('A', 'D', 'B', 'C')],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.D) + G.area(g.P.B, g.P.C, g.P.D); },
    hintLines: [['B', 'D']],
    hints: ['対角線BD で 同じ 三角形 2つに 分ける。三角形ABD は 2辺 8・5 と はさむ 角 60°。', '', '三角形ABD ＝ 1/2 × 8 × 5 × √3/2 ＝ 10√3。その 2倍'],
    steps: [
      { lines: [['B', 'D']], text: '対角線技：BD で 同じ 三角形 2つに 分かれる。' },
      { lines: [['A', 'B'], ['A', 'D'], ['B', 'D']], text: '面積の サイン技：三角形ABD ＝ 1/2 × 8 × 5 × sin60° ＝ 10√3' },
      { lines: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']], text: '平行四辺形 ＝ 10√3 × 2 ＝ 20√3' }
    ]
  });

  /* ================= 16. たか明神：正弦定理技 ================= */
  /* 弦BC と、それを 見る 円周角 A（度）から 円を 作る：中心O は BC の まん中の 真上で、角BOC ＝ 2A に なる 高さ（二分法） */
  function chordCircle(a, angA, th, o) {
    var g = { P: {} }, B = pt(-a / 2, 0), C = pt(a / 2, 0);
    var y = G.bisect(function (x) { return 2 * angA - G.angle(B, pt(0, x), C); }, 0.05, 60), O = pt(0, y), R = dist(O, B);
    g.P.O = at(O, { f: 1, ld: 270 }); g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 }); g.P.A = at(G.polar(O, R, th), o || { d: 1 });
    g.circs = [{ c: 'O', r: R }];
    tri3(g); g.vals = { R: R };
    g.angs = [{ at: 'A', a: 'B', b: 'C', text: angA + '°', rpx: 26 }];
    return g;
  }
  function arcA(lo, hi, cy) { return function (s, p) { var a = G.angDeg(p, pt(0, cy)); if (a < -90) a += 360; s.th = G.clamp(a, lo, hi); }; }
  var circumR = function (g) { return dist(G.circumcenter(g.P.A, g.P.B, g.P.C), g.P.A); };
  add({
    id: 'c16p', ch: 'c16', lv: 'p', title: '円に 入った 三角形', ans: [4, 1], unit: '', tech: ['c16', 'c8'],
    q: '半径 4 の 円に ぴったり 入った 三角形ABC。角A ＝ 30° のとき、むかいの 辺BC の 長さは いくつ？ A を うごかして たしかめよう。',
    move: 'A は 円の上（BC の 上がわ）を うごかせる。',
    view: [-5.6, -5.6, 5.6, 5.6], init: { th: 70 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0);
      g.P.O = at(O, { f: 1, ld: 270 }); g.P.B = at(G.polar(O, 4, -120), { f: 1 }); g.P.C = at(G.polar(O, 4, -60), { f: 1 }); g.P.A = at(G.polar(O, 4, s.th), { d: 1 });
      g.circs = [{ c: 'O', r: 4 }]; tri3(g);
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '30°', rpx: 30 }];
      g.texts = [{ x: 0, y: -4.7, text: '半径 4' }];
      return g;
    },
    handles: { A: arcA(-20, 200, 0) },
    watch: [w.len('A', 'B'), w.ang('B', 'A', 'C', { t: '角A', same: 1 }), w.len('B', 'C', { same: 1 })],
    givens: [onCircle(['A', 'B', 'C'], 4), gv.ang('B', 'A', 'C', 30)],
    answer: function (g) { return dist(g.P.B, g.P.C); },
    hintLines: [['O', 'B'], ['O', 'C']],
    hints: ['A を うごかしても 角A も BC も かわらない。O と B・C を むすぶと、中心角は 30° の 2倍で 60° → 正三角形。', '', 'BC ＝ 直径 × sin30° ＝ 8 × 1/2 ＝ ？'],
    steps: [
      { lines: [['O', 'B'], ['O', 'C']], text: '円周角技：中心角BOC ＝ 30° × 2 ＝ 60°。OB ＝ OC ＝ 4 だから 三角形OBC は 正三角形。' },
      { lines: [['B', 'C']], text: 'だから BC ＝ 4。A が どこでも 同じ。' },
      { lines: [['B', 'C']], text: '正弦定理技で 言うと：BC ＝ 直径 8 × sin30° ＝ 4' }
    ]
  });
  add({
    id: 'c16a', ch: 'c16', lv: 'a', title: '外の 円の 半径', ans: [6, 1], unit: '', tech: ['c16'],
    q: '三角形ABC で、BC ＝ 6、角A ＝ 30°。この 三角形が ぴったり 入る 円（外の 円）の 半径は いくつ？',
    move: 'A は 円の上を うごかせる（角A は 30° の まま）。',
    view: [-7.6, -2.4, 7.6, 12.8], init: { th: 70 },
    build: function (s) { var g = chordCircle(6, 30, s.th); g.dims = [{ a: 'B', b: 'C', text: '6', side: -1 }]; return g; },
    handles: { A: arcA(-20, 200, 3 * Math.sqrt(3)) },
    watch: [w.len('A', 'B'), w.ang('B', 'A', 'C', { t: '角A', same: 1 }), { t: '外の 円の 半径', same: 1, ask: 1, f: circumR }],
    givens: [gv.len('B', 'C', 6), gv.ang('B', 'A', 'C', 30), { t: 'A・B・C は 同じ 円の上', v: 0, f: function (g) { return Math.abs(dist(g.P.O, g.P.A) - g.vals.R) + Math.abs(dist(g.P.O, g.P.B) - g.vals.R) + Math.abs(dist(g.P.O, g.P.C) - g.vals.R); } }],
    answer: circumR,
    hintLines: [['O', 'B'], ['O', 'C']],
    hints: ['辺 ÷ sin（むかいの 角）＝ 外の 円の 直径。BC ÷ sin30°。', '', '6 ÷ 1/2 ＝ 12 が 直径。半径は その 半分'],
    steps: [
      { lines: [['B', 'C']], text: '正弦定理技：BC ÷ sin A ＝ 外の 円の 直径。' },
      { lines: [['O', 'B'], ['O', 'C']], text: '6 ÷ sin30° ＝ 6 ÷ 1/2 ＝ 12（直径）' },
      { lines: [['O', 'B']], text: '半径 ＝ 12 ÷ 2 ＝ 6' }
    ]
  });
  add({
    id: 'c16b', ch: 'c16', lv: 'b', title: '角 2つと 辺 1つ', ans: [3, 1, 2], unit: '', tech: ['c16', 'c13'],
    q: '三角形ABC で、角A ＝ 45°、角B ＝ 30°、BC ＝ 6。辺AC の 長さは いくつ？',
    view: [-1.6, -1.6, 9.2, 5.8], init: {},
    build: function () {
      var g = { P: {} }, B = pt(0, 0), C = pt(6, 0), A = G.meet(B, G.dir(30), C, G.dir(75));
      ptsF(g, { A: A, B: B, C: C }); tri3(g, [60, 225, 300]); askSeg(g, 'A', 'C');
      g.dims = [{ a: 'B', b: 'C', text: '6', side: -1 }, { a: 'A', b: 'C', text: '？', k: 'ask', side: -1 }];
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '45°', rpx: 30 }, { at: 'B', a: 'C', b: 'A', text: '30°', rpx: 40 }];
      return g;
    },
    givens: [gv.len('B', 'C', 6), gv.ang('B', 'A', 'C', 45), gv.ang('A', 'B', 'C', 30)],
    answer: function (g) { return dist(g.P.A, g.P.C); },
    hintLines: [['B', 'C'], ['A', 'C']],
    hints: ['辺 ÷ sin（むかいの 角）は どの 辺でも 同じ。BC ÷ sin45° ＝ AC ÷ sin30°。', '', 'AC ＝ 6 × sin30° ÷ sin45° ＝ 6 × 1/2 ÷ (√2/2) ＝ 6/√2'],
    steps: [
      { lines: [['B', 'C']], text: '正弦定理技：BC ÷ sin A ＝ 6 ÷ (√2/2)' },
      { lines: [['A', 'C']], text: 'AC ÷ sin B ＝ AC ÷ 1/2。この 2つが 等しい。' },
      { lines: [['A', 'C']], text: 'AC ＝ 6 × 1/2 ÷ (√2/2) ＝ 6/√2 ＝ 3√2' }
    ]
  });
  add({
    id: 'c16c', ch: 'c16', lv: 'c', title: '60° と 外の 円', ans: [2, 1, 3], unit: '', tech: ['c16', 'c13'],
    q: '三角形ABC で、BC ＝ 6、角A ＝ 60°。外の 円の 半径は いくつ？',
    move: 'A は 円の上を うごかせる（角A は 60° の まま）。',
    view: [-4.6, -2.8, 4.6, 6.2], init: { th: 110 },
    build: function (s) { var g = chordCircle(6, 60, s.th); g.dims = [{ a: 'B', b: 'C', text: '6', side: -1 }]; return g; },
    handles: { A: arcA(5, 175, Math.sqrt(3)) },
    watch: [w.len('A', 'B'), w.ang('B', 'A', 'C', { t: '角A', same: 1 }), { t: '外の 円の 半径', same: 1, ask: 1, f: circumR }],
    givens: [gv.len('B', 'C', 6), gv.ang('B', 'A', 'C', 60), { t: 'A・B・C は 同じ 円の上', v: 0, f: function (g) { return Math.abs(dist(g.P.O, g.P.A) - g.vals.R) + Math.abs(dist(g.P.O, g.P.B) - g.vals.R) + Math.abs(dist(g.P.O, g.P.C) - g.vals.R); } }],
    answer: circumR,
    hintLines: [['O', 'B'], ['O', 'C']],
    hints: ['BC ÷ sin60° ＝ 直径。sin60° ＝ √3/2。', '', '直径 ＝ 6 ÷ (√3/2) ＝ 12/√3。半径 ＝ 6/√3'],
    steps: [
      { lines: [['B', 'C']], text: '正弦定理技：直径 ＝ BC ÷ sin60° ＝ 6 ÷ (√3/2) ＝ 12/√3' },
      { lines: [['O', 'B']], text: '半径 ＝ その 半分 ＝ 6/√3' },
      { lines: [['O', 'B'], ['O', 'C']], text: '6/√3 ＝ 2√3（6 ＝ 2√3 × √3 だから）' }
    ]
  });

  /* ================= 17. りゅう天神：余弦定理技 ================= */
  function cosProb(o) {
    add({
      id: o.id, ch: 'c17', lv: o.lv, title: o.title, ans: o.ans, unit: '', tech: o.tech || ['c17'],
      q: '三角形ABC で、AB ＝ ' + o.cT + '、AC ＝ ' + o.bT + '、はさむ 角A ＝ ' + o.ang + '°。のこりの 辺BC の 長さは いくつ？',
      view: o.view, init: {},
      build: function () {
        var g = sas(o.c, o.b, o.ang); askSeg(g, 'B', 'C');
        g.dims = [{ a: 'A', b: 'B', text: o.cT, side: -1 }, { a: 'A', b: 'C', text: o.bT, side: 1 }, { a: 'B', b: 'C', text: '？', k: 'ask', side: 1 }];
        g.angs = [{ at: 'A', a: 'B', b: 'C', text: o.ang + '°', rpx: 24 }];
        g.P.H = at(G.foot(g.P.C, g.P.A, g.P.B), { f: 1, ld: 270 });
        if (o.ang > 90) g.segs.push({ a: 'H', b: 'A', k: 'dash' });
        return g;
      },
      givens: [gv.len('A', 'B', o.c), gv.len('A', 'C', o.b), gv.ang('B', 'A', 'C', o.ang), gv.perp('C', 'H', 'A', 'B'), gv.on('H', 'A', 'B')],
      answer: function (g) { return dist(g.P.B, g.P.C); },
      hintLines: [['C', 'H']],
      hints: ['C から AB（を のばした 線）へ まっすぐ 線CH を おろすと、直角三角形が 2つ。まとめた ものが 余弦定理。', '', o.h3],
      steps: [
        { lines: [['C', 'H']], rights: [{ at: 'H', a: 'C', b: 'B' }], text: 'わけわけ技：C から 線CH を おろして 直角三角形を 作る。' },
        { lines: [['C', 'H'], ['H', 'B'], ['B', 'C']], text: '余弦定理技：BC×BC ＝ AB×AB ＋ AC×AC − 2×AB×AC×cos A' },
        { lines: [['B', 'C']], text: o.s3 }
      ]
    });
  }
  cosProb({ id: 'c17p', lv: 'p', title: '直角で ない 三角形', c: 8, b: 3, cT: '8', bT: '3', ang: 60, ans: [7, 1], view: [-1.6, -1.6, 9.6, 4.4],
    h3: 'BC×BC ＝ 8×8 ＋ 3×3 − 2×8×3×1/2 ＝ 64 ＋ 9 − 24 ＝ 49', s3: '＝ 64 ＋ 9 − 2×8×3×1/2 ＝ 49 → BC ＝ 7' });
  cosProb({ id: 'c17a', lv: 'a', title: 'ルートが のこる', c: 3, b: 2, cT: '3', bT: '2', ang: 60, ans: [1, 1, 7], view: [-1.2, -1.2, 4.2, 2.9],
    h3: 'BC×BC ＝ 3×3 ＋ 2×2 − 2×3×2×1/2 ＝ 9 ＋ 4 − 6 ＝ 7', s3: '＝ 9 ＋ 4 − 6 ＝ 7 → BC ＝ √7' });
  cosProb({ id: 'c17b', lv: 'b', title: '120° の とき', c: 5, b: 3, cT: '5', bT: '3', ang: 120, ans: [7, 1], view: [-3, -1.4, 6.4, 4.2],
    h3: 'cos120° ＝ −1/2。BC×BC ＝ 5×5 ＋ 3×3 − 2×5×3×(−1/2) ＝ 25 ＋ 9 ＋ 15 ＝ 49', s3: 'cos120° ＝ −1/2 だから「ひく」が「足す」に：25 ＋ 9 ＋ 15 ＝ 49 → BC ＝ 7' });
  add({
    id: 'c17c', ch: 'c17', lv: 'c', title: '3つの 辺から 角', ans: [60, 1], unit: '°', tech: ['c17'],
    q: '三角形ABC で、AB ＝ 8、AC ＝ 5、BC ＝ 7。角A は 何度？',
    view: [-1.6, -1.6, 9.6, 5.8], init: {},
    build: function () {
      var g = { P: {} }, A = pt(0, 0), B = pt(8, 0), C = G.circCirc(A, 5, B, 7)[0];
      ptsF(g, { A: A, B: B, C: C }); tri3(g, [225, 315, 90]);
      g.dims = [{ a: 'A', b: 'B', text: '8', side: -1 }, { a: 'A', b: 'C', text: '5', side: 1 }, { a: 'B', b: 'C', text: '7', side: 1 }];
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '？', k: 'ask', rpx: 24 }];
      return g;
    },
    givens: [gv.len('A', 'B', 8), gv.len('A', 'C', 5), gv.len('B', 'C', 7)],
    answer: function (g) { return G.angle(g.P.B, g.P.A, g.P.C); },
    hintLines: [['A', 'B'], ['A', 'C']],
    hints: ['余弦定理を 逆に 使う：cos A ＝ (AB×AB ＋ AC×AC − BC×BC) ÷ (2×AB×AC)。', '', 'cos A ＝ (64 ＋ 25 − 49) ÷ 80 ＝ 1/2。cos が 1/2 に なる 角は？'],
    steps: [
      { lines: [['A', 'B'], ['A', 'C']], text: '余弦定理技：7×7 ＝ 8×8 ＋ 5×5 − 2×8×5×cos A' },
      { lines: [['B', 'C']], text: '49 ＝ 89 − 80×cos A → cos A ＝ 40/80 ＝ 1/2' },
      { lines: [['A', 'B'], ['A', 'C']], text: 'さんかく定規技：cos が 1/2 に なるのは 60°。角A ＝ 60°' }
    ]
  });
  cosProb({ id: 'c17d', lv: 'd', title: '45° と √2', c: 3, b: Math.SQRT2, cT: '3', bT: '√2', ang: 45, ans: [1, 1, 5], tech: ['c17', 'c13'], view: [-1, -1, 4, 2],
    h3: 'cos45° ＝ √2/2。BC×BC ＝ 3×3 ＋ √2×√2 − 2×3×√2×√2/2 ＝ 9 ＋ 2 − 6 ＝ 5', s3: '＝ 9 ＋ 2 − 2×3×√2×(√2/2) ＝ 11 − 6 ＝ 5 → BC ＝ √5' });

  /* ================= 18. ほうおう神宮：くみあわせ技 ================= */
  add({
    id: 'c18p', ch: 'c18', lv: 'p', title: '川の はば', ans: [10, 1], unit: '', tech: ['c18', 'c14'],
    q: '川の むこう岸の 木C の ま正面に 立ち（点A）、岸に そって 10 歩いた 点B から 木を 見ると、岸との 角が 45° だった。川の はば AC は いくつ？',
    view: [-1.8, -1.8, 12, 11.8], init: {},
    build: function () {
      var g = { P: {} }, A = pt(0, 0), B = pt(10, 0), C = G.meet(A, pt(0, 1), B, G.dir(135));
      ptsF(g, { A: A, B: B, C: C }); tri3(g, [225, 315, 90]); askSeg(g, 'A', 'C');
      g.dims = [{ a: 'A', b: 'B', text: '10', side: -1 }, { a: 'A', b: 'C', text: '？', k: 'ask', side: 1 }];
      g.angs = [{ at: 'B', a: 'C', b: 'A', text: '45°', rpx: 28 }];
      g.rights = [{ at: 'A', a: 'B', b: 'C' }];
      return g;
    },
    givens: [gv.len('A', 'B', 10), gv.ang('A', 'B', 'C', 45), gv.perp('A', 'B', 'A', 'C')],
    answer: function (g) { return dist(g.P.A, g.P.C); },
    hintLines: [['A', 'B'], ['A', 'C']],
    hints: ['tan45° ＝ むかいの 辺AC ÷ となりの 辺AB。45° の 直角二等辺三角形は 1：1：√2 だから tan45° ＝ 1。', '', 'AC ＝ 10 × tan45° ＝ 10 × 1'],
    steps: [
      { lines: [['A', 'B'], ['A', 'C'], ['B', 'C']], text: '三角形ABC は、角A が 直角・角B が 45° の 直角二等辺三角形。' },
      { lines: [['A', 'C'], ['A', 'B']], text: '比の名前技：tan45° ＝ AC ÷ AB ＝ 1。' },
      { lines: [['A', 'C']], text: '川の はば ＝ 10 × 1 ＝ 10（わたらずに はかれた！）' }
    ]
  });
  add({
    id: 'c18a', ch: 'c18', lv: 'a', title: '塔の 高さ', ans: [3, 1, 3], unit: '', tech: ['c14', 'c13'],
    q: '塔の ねもと F から 9 はなれた 点P で、塔の てっぺん T を 見上げると 30° だった。塔の 高さ TF は いくつ？',
    view: [-1.8, -1.8, 11, 6.8], init: {},
    build: function () {
      var g = { P: {} }, Pp = pt(0, 0), F = pt(9, 0), T = G.meet(Pp, G.dir(30), F, pt(0, 1));
      ptsF(g, { P: Pp, F: F, T: T }); g.P.P.ld = 200; g.P.F.ld = 315; g.P.T.ld = 60;
      g.polys = [{ pts: ['P', 'F', 'T'] }];
      g.segs = [{ a: 'P', b: 'F' }, { a: 'F', b: 'T', k: 'ask' }, { a: 'T', b: 'P', k: 'thin' }];
      g.dims = [{ a: 'P', b: 'F', text: '9', side: -1 }, { a: 'F', b: 'T', text: '？', k: 'ask', side: -1 }];
      g.angs = [{ at: 'P', a: 'F', b: 'T', text: '30°', rpx: 36 }];
      g.rights = [{ at: 'F', a: 'P', b: 'T' }];
      return g;
    },
    givens: [gv.len('P', 'F', 9), gv.ang('F', 'P', 'T', 30), gv.perp('P', 'F', 'F', 'T')],
    answer: function (g) { return dist(g.P.T, g.P.F); },
    hintLines: [['P', 'F'], ['F', 'T']],
    hints: ['30°・60°・90° の 比は 1：2：√3。30° の むかい（高さ）が 1、となり（きょり 9）が √3。', '', '高さ ＝ 9 ÷ √3 ＝ 9/√3'],
    steps: [
      { lines: [['P', 'F'], ['F', 'T'], ['T', 'P']], text: 'さんかく定規技：三角形PFT は 30°・60°・90°。高さ：きょり ＝ 1：√3。' },
      { lines: [['F', 'T']], text: '比の名前技：tan30° ＝ 1/√3。高さ ＝ 9 × 1/√3 ＝ 9/√3' },
      { lines: [['F', 'T']], text: '9/√3 ＝ 3√3（9 ＝ 3√3 × √3 だから）' }
    ]
  });
  add({
    id: 'c18b', ch: 'c18', lv: 'b', title: '円の 中の 正三角形', ans: [2, 1, 3], unit: '', tech: ['c16', 'c13'],
    q: '半径 2 の 円に ぴったり 入った 正三角形ABC。1辺の 長さは いくつ？',
    view: [-2.8, -2.8, 2.8, 2.8], init: {},
    build: function () {
      var g = { P: {} }, O = pt(0, 0); ptsF(g, { O: O, A: G.polar(O, 2, 90), B: G.polar(O, 2, 210), C: G.polar(O, 2, 330) });
      g.P.O.ld = 270; g.circs = [{ c: 'O', r: 2 }]; tri3(g);
      g.dims = [{ a: 'B', b: 'C', text: '？', k: 'ask', side: -1 }];
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '60°', rpx: 26 }];
      g.texts = [{ x: 1.75, y: 1.9, text: '半径 2' }];
      return g;
    },
    givens: [onCircle(['A', 'B', 'C'], 2), { t: '正三角形（3辺が 同じ）', v: 0, f: function (g) { var a = dist(g.P.A, g.P.B); return Math.abs(dist(g.P.B, g.P.C) - a) + Math.abs(dist(g.P.C, g.P.A) - a); } }],
    answer: function (g) { return dist(g.P.B, g.P.C); },
    hintLines: [['O', 'B'], ['O', 'C']],
    hints: ['正三角形の 角は 60°。正弦定理技：辺 ＝ 直径 × sin60°。', '', '1辺 ＝ 4 × √3/2'],
    steps: [
      { lines: [['O', 'B'], ['O', 'C']], text: '外の 円の 直径は 2 × 2 ＝ 4。正三角形の 角は どれも 60°。' },
      { lines: [['B', 'C']], text: '正弦定理技：辺 ÷ sin60° ＝ 直径 4' },
      { lines: [['B', 'C']], text: '1辺 ＝ 4 × √3/2 ＝ 2√3' }
    ]
  });
  function tri578(withCircle) {
    var A = pt(0, 0), B = pt(8, 0), C = G.circCirc(A, 5, B, 7)[0], g;
    if (withCircle) { g = inFig(A, B, C); g.P.D.lb = ''; g.P.E.lb = ''; g.P.F.lb = ''; }
    else { g = { P: {} }; ptsF(g, { A: A, B: B, C: C }); tri3(g); }
    g.P.A.ld = 225; g.P.B.ld = 315; g.P.C.ld = 90;
    g.dims = [{ a: 'A', b: 'B', text: '8', side: -1, t: 0.8, off: 18 }, { a: 'A', b: 'C', text: '5', side: 1 }, { a: 'B', b: 'C', text: '7', side: 1 }];
    return g;
  }
  var g578 = [gv.len('A', 'B', 8), gv.len('A', 'C', 5), gv.len('B', 'C', 7)];
  add({
    id: 'c18c', ch: 'c18', lv: 'c', title: '3つの 辺から 面積', ans: [10, 1, 3], unit: '', tech: ['c17', 'c15'],
    q: '三角形ABC で、AB ＝ 8、AC ＝ 5、BC ＝ 7。面積は いくつ？',
    view: [-1.6, -1.6, 9.6, 5.8], init: {},
    build: function () { return tri578(false); },
    givens: g578,
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['A', 'B'], ['A', 'C']],
    hints: ['まず 角A を 出す（余弦定理技）。そのあと 2辺と はさむ 角で 面積（面積の サイン技）。', '', 'cos A ＝ (64 ＋ 25 − 49) ÷ 80 ＝ 1/2 → A ＝ 60°。面積 ＝ 1/2 × 8 × 5 × √3/2'],
    steps: [
      { lines: [['A', 'B'], ['A', 'C']], text: '余弦定理技：cos A ＝ (8×8 ＋ 5×5 − 7×7) ÷ (2×8×5) ＝ 1/2 → 角A ＝ 60°' },
      { lines: [['A', 'B'], ['A', 'C']], text: '面積の サイン技：面積 ＝ 1/2 × 8 × 5 × sin60°' },
      { lines: [['A', 'B'], ['B', 'C'], ['C', 'A']], text: '＝ 20 × √3/2 ＝ 10√3' }
    ]
  });
  add({
    id: 'c18d', ch: 'c18', lv: 'd', title: '算額の しめくくり', ans: [1, 1, 3], unit: '', tech: ['c17', 'c15', 'c11'],
    q: '三角形ABC（AB ＝ 8、AC ＝ 5、BC ＝ 7）の 3つの 辺に ぴったり 接する 円（中心 I）の 半径は いくつ？',
    view: [-1.6, -1.6, 9.6, 5.8], init: {},
    build: function () { return tri578(true); },
    givens: g578.concat([inGiven]),
    answer: function (g) { return G.distLine(g.P.I, g.P.A, g.P.B); },
    hintLines: [['I', 'A'], ['I', 'B'], ['I', 'C']],
    hints: ['上級と 同じ 三角形。面積は 10√3。中の 円は「面積 ＝ 半径 × まわりの 長さ ÷ 2」。', '', '10√3 ＝ 半径 ×（8 ＋ 5 ＋ 7）÷ 2 ＝ 半径 × 10'],
    steps: [
      { lines: [['A', 'B'], ['A', 'C']], text: '余弦定理技＋面積の サイン技：角A ＝ 60°、面積 ＝ 10√3。' },
      { lines: [['I', 'A'], ['I', 'B'], ['I', 'C']], text: '外の円・中の円技：面積 ＝ 半径 ×（8 ＋ 5 ＋ 7）÷ 2 ＝ 半径 × 10' },
      { lines: [['I', 'D']], text: '半径 × 10 ＝ 10√3 → 半径 ＝ √3。技を つないで、ぜんぶの 道を めぐった！' }
    ]
  });

  function byCh(id) { for (var i = 0; i < CH.length; i++) if (CH[i].id === id) return CH[i]; return null; }
  CH.forEach(function (c, i) { c.index = i; });
  L.forEach(function (p, i) {
    p.index = i; p.kind = p.lv === 'p' ? 'practice' : 'main'; p.level = LEVELS[p.lv]; p.chapter = byCh(p.ch);
    p.movable = !!p.handles; p.handles = p.handles || {}; p.watch = p.watch || [];
    p.ans = G.norm(p.ans); p.root = p.chapter.part === 'p3';          // 第3部は √ の キーが 出る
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

  /* ---------- 第2部の お手本 ---------- */
  INTRO.c7 = {
    view: [-6.8, -6.8, 6.8, 6.8],
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0);
      g.P.O = at(O, { f: 1, ld: 270 }); g.P.B = at(G.polar(O, 5, -30), { f: 1, hide: s.tri < 0.5 ? 1 : 0 }); g.P.A = at(G.polar(O, 5, s.th), { d: 1 });
      g.circs = [{ c: 'O', r: 5 }];
      g.segs = [{ a: 'O', b: 'A' }];
      if (s.tri >= 0.5) { g.polys = [{ pts: ['O', 'A', 'B'] }]; g.segs.push({ a: 'O', b: 'B' }, { a: 'A', b: 'B' }); }
      g.dims = [{ a: 'O', b: 'A', text: '5', side: 1 }];
      return g;
    },
    watch: [{ t: 'A・B の きょり', f: function (g) { return g.P.B.hide ? NaN : dist(g.P.A, g.P.B); } }, w.len('O', 'A', { t: 'OA', same: 1 }), { t: 'OB', same: 1, f: function (g) { return g.P.B.hide ? NaN : dist(g.P.O, g.P.B); } }],
    scenes: [
      { d: 4, a: { th: 120, tri: 0 }, cap: '円の 中心O から、円の上の 点A までの 長さが「半径」。ここでは 5。' },
      { d: 5, a: { th: 120, tri: 0 }, b: { th: 250, tri: 0 }, finger: 'A', cap: 'A を 円の上の どこへ うごかしても、OA は 5 の まま！' },
      { d: 4.5, a: { th: 250, tri: 1 }, hl: [['O', 'A'], ['O', 'B']], cap: 'もう 1つの 点B も 同じ。OA ＝ OB だから、三角形OAB は 二等辺三角形。', big: 'OA ＝ OB ＝ 5' },
      { d: 5.5, a: { th: 250, tri: 1 }, b: { th: 100, tri: 1 }, finger: 'A', marks: [{ at: 'A', a: 'B', b: 'O', text: '●', tr: 30 }, { at: 'B', a: 'O', b: 'A', text: '●', tr: 30 }], cap: '二等辺三角形は、下の 2つの 角（●）が いつも 等しい。' },
      { d: 4.5, a: { th: 100, tri: 1 }, cap: '中心と むすんで 二等辺三角形を さがす。これが「おなじ半径技」。' }
    ]
  };
  INTRO.c8 = {
    view: [-6.6, -6.6, 6.6, 6.6],
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0);
      g.P.O = at(O, { f: 1, ld: 90 }); g.P.A = at(G.polar(O, 5, -140), { f: 1 }); g.P.B = at(G.polar(O, 5, -40), { f: 1 }); g.P.C = at(G.polar(O, 5, s.th), { d: 1, hide: s.c < 0.5 ? 1 : 0 });
      g.circs = [{ c: 'O', r: 5 }];
      g.segs = [{ a: 'O', b: 'A' }, { a: 'O', b: 'B' }];
      g.angs = [{ at: 'O', a: 'A', b: 'B', text: '100°', rpx: 16 }];
      if (s.c >= 0.5) { g.segs.push({ a: 'C', b: 'A' }, { a: 'C', b: 'B' }); g.angs.push({ at: 'C', a: 'A', b: 'B', text: clampA(G.angle(g.P.A, g.P.C, g.P.B)) + '°', k: 'ask', rpx: 24 }); }
      return g;
    },
    watch: [{ t: '角CAB', u: '°', f: function (g) { return g.P.C.hide ? NaN : G.angle(g.P.C, g.P.A, g.P.B); } }, { t: '円周角ACB', u: '°', same: 1, f: function (g) { return g.P.C.hide ? NaN : G.angle(g.P.A, g.P.C, g.P.B); } }, { t: '中心角AOB', u: '°', same: 1, f: function () { return 100; } }],
    scenes: [
      { d: 4, a: { th: 70, c: 0 }, cap: '弧AB を 中心O から 見た 角を「中心角」と いう。ここでは 100°。' },
      { d: 4.5, a: { th: 70, c: 1 }, cap: '同じ 弧AB を、円の上の 点C から 見た 角が「円周角」。はかると 50°。' },
      { d: 5.5, a: { th: 70, c: 1 }, b: { th: 180, c: 1 }, finger: 'C', cap: 'C を うごかしても、円周角は 50° の まま！' },
      { d: 5, a: { th: 180, c: 1 }, b: { th: 20, c: 1 }, finger: 'C', aux: [['C', 'O']], cap: 'C と O を むすぶと 二等辺三角形が 2つ（おなじ半径技）。だから ちょうど 半分に なる。' },
      { d: 4.5, a: { th: 80, c: 1 }, cap: '円周角は 中心角の 半分。同じ 弧なら どこでも 同じ。これが「円周角技」。', big: '100 ÷ 2 ＝ 50' }
    ]
  };
  INTRO.c9 = {
    view: [-15, -7.6, 6.6, 7.6],
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0), Pp = pt(-s.d, 0), T = G.circCirc(O, 5, G.mid(O, Pp), s.d / 2);
      g.P.O = at(O, { f: 1, ld: 0 }); g.P.P = at(Pp, { d: 1, ld: 180 }); g.P.A = at(T[1], { ld: 80 }); g.P.B = at(T[0], { ld: 280, hide: s.two < 0.5 ? 1 : 0 });
      g.circs = [{ c: 'O', r: 5 }];
      g.segs = [{ a: 'P', b: 'A' }];
      if (s.two >= 0.5) g.segs.push({ a: 'P', b: 'B' });
      return g;
    },
    watch: [w.len('P', 'A', { t: 'PA' }), { t: 'PB', f: function (g) { return g.P.B.hide ? NaN : dist(g.P.P, g.P.B); } }, { t: 'PA と PB の 差', same: 1, f: function (g) { return g.P.B.hide ? NaN : Math.abs(dist(g.P.P, g.P.A) - dist(g.P.P, g.P.B)); } }],
    scenes: [
      { d: 4, a: { d: 13, two: 0 }, cap: '円に 1点だけで ふれる まっすぐな 線が「接線」。ふれる 点A が「接点」。' },
      { d: 4.5, a: { d: 13, two: 0 }, aux: [['O', 'A']], rights: [{ at: 'A', a: 'O', b: 'P' }], cap: '接点と 中心を むすぶと、接線と かならず 直角に 交わる。' },
      { d: 4.5, a: { d: 13, two: 1 }, cap: '外の 点P からは、接線が 2本 ひける（PA と PB）。' },
      { d: 5.5, a: { d: 13, two: 1 }, b: { d: 8, two: 1 }, finger: 'P', cap: 'P を うごかすと 長さは かわる。でも PA と PB は いつも 同じ 長さ！' },
      { d: 5, a: { d: 8, two: 1 }, b: { d: 13, two: 1 }, aux: [['O', 'A'], ['O', 'B'], ['O', 'P']], cap: '2つの 直角三角形が ぴったり 重なるから。これが「ぴったり接線技」。', big: 'PA ＝ PB' }
    ]
  };
  INTRO.c10 = {
    view: [-1.8, -7.6, 11.8, 7.6],
    build: function (s) {
      var g = paraFig(pt(0, 0), pt(10, 0), pt(s.x, s.y)); g.P.B.d = 1;
      if (s.dg < 0.5) { g.segs = g.segs.slice(0, 4); g.P.O.hide = 1; }
      return g;
    },
    watch: [w.len('A', 'B'), { t: 'BO と OD の 差', same: 1, f: function (g) { return g.P.O.hide ? NaN : Math.abs(dist(g.P.B, g.P.O) - dist(g.P.O, g.P.D)); } }, { t: 'AO', same: 1, f: function (g) { return g.P.O.hide ? NaN : dist(g.P.A, g.P.O); } }, { t: 'OC', same: 1, f: function (g) { return g.P.O.hide ? NaN : dist(g.P.O, g.P.C); } }],
    scenes: [
      { d: 4, a: { x: 3, y: -4, dg: 0 }, cap: '平行四辺形（むかいあう 辺が 平行な 四角形）。' },
      { d: 4.5, a: { x: 3, y: -4, dg: 1 }, hl: [['A', 'C'], ['B', 'D']], cap: 'むかいの 角を むすぶ 線が「対角線」。2本は 点O で 交わる。' },
      { d: 4.5, a: { x: 3, y: -4, dg: 1 }, hl: [['A', 'O'], ['O', 'C']], cap: 'O は、どちらの 対角線でも ちょうど まん中。AO ＝ OC ＝ 5。', big: 'AO ＝ OC・BO ＝ OD' },
      { d: 5.5, a: { x: 3, y: -4, dg: 1 }, b: { x: 7, y: -5.5, dg: 1 }, finger: 'B', cap: '形を かえても、まん中で 交わるのは かわらない！' },
      { d: 5, a: { x: 7, y: -5.5, dg: 1 }, b: { x: 5, y: -3.4, dg: 1 }, finger: 'B', cap: 'ひし形に すると 直角に 交わる。対角線で 三角形に 分けて 考える。これが「対角線技」。' }
    ]
  };
  INTRO.c11 = {
    view: [-2.2, -2.2, 11, 8],
    build: function (s) {
      var A = pt(0, 6), B = pt(0, 0), C = pt(s.b, 0), g = inFig(A, B, C);
      g.P.C.f = 0; g.P.C.d = 1; g.P.A.ld = 135; g.P.B.ld = 225; g.P.C.ld = 315;
      g.P.D.lb = ''; g.P.E.lb = ''; g.P.F.lb = '';
      var r1 = function (v) { return Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(1); };
      g.dims = [{ a: 'A', b: 'B', text: '6', side: 1, t: 0.8 }, { a: 'B', b: 'C', text: r1(s.b), side: -1, t: 0.8, off: 20 }, { a: 'A', b: 'C', text: r1(dist(A, C)), side: 1, t: 0.6 }];
      return g;
    },
    watch: [{ t: '三角形の 面積', f: function (g) { return G.area(g.P.A, g.P.B, g.P.C); } },
      { t: '半径 × まわり ÷ 2', f: function (g) { return g.vals.r * (dist(g.P.A, g.P.B) + dist(g.P.B, g.P.C) + dist(g.P.C, g.P.A)) / 2; } },
      { t: '2つの 差', same: 1, f: function () { return 0; } }],
    scenes: [
      { d: 4, a: { b: 8 }, cap: '三角形の 3つの 辺に ぴったり ふれる 円（中の 円）。中心は I。' },
      { d: 4.5, a: { b: 8 }, hl: [['I', 'D'], ['I', 'E'], ['I', 'F']], rights: [{ at: 'D', a: 'I', b: 'C' }, { at: 'E', a: 'I', b: 'C' }, { at: 'F', a: 'I', b: 'A' }], cap: '中心から 辺までは どれも 半径。接線だから 辺と 直角（ぴったり接線技）。' },
      { d: 5, a: { b: 8 }, aux: [['I', 'A'], ['I', 'B'], ['I', 'C']], cap: '中心と 3つの 角を むすぶと 三角形が 3つ。高さは ぜんぶ 半径！', big: '面積 ＝ 半径 × まわり ÷ 2' },
      { d: 5.5, a: { b: 8 }, b: { b: 4.5 }, finger: 'C', aux: [['I', 'A'], ['I', 'B'], ['I', 'C']], cap: '形を かえても「面積 ＝ 半径 × まわりの 長さ ÷ 2」は かわらない。' },
      { d: 5, a: { b: 4.5 }, b: { b: 8 }, aux: [['I', 'A'], ['I', 'B'], ['I', 'C']], cap: '24 ＝ 半径 × 24 ÷ 2 → 半径 2。中心を むすぶ「外の円・中の円技」。', big: '24 ＝ 半径 × 12' }
    ]
  };
  INTRO.c12 = {
    view: [-1.8, -1.6, 7.4, 14.6],
    build: function (s) {
      var g = box3(4, 3, s.h, { G: 'd' });
      g.P.G.f = 0;
      if (s.cut > 0.5) { g.polys = [{ pts: ['A', 'C', 'G'], k: 'ask' }]; g.segs.push({ a: 'A', b: 'C', k: 'ask' }); }
      g.segs.push({ a: 'A', b: 'G', k: 'ask' });
      var r1 = function (v) { return Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(1); };
      g.dims = [{ a: 'A', b: 'B', text: '4', side: -1 }, { a: 'B', b: 'C', text: '3', side: -1 }, { a: 'C', b: 'G', text: r1(s.h), side: -1 }];
      return g;
    },
    watch: [{ t: 'ななめの 線AG', f: function (g) { return d3(g.V.A, g.V.G); } }, { t: '底の ななめAC', same: 1, f: function (g) { return d3(g.V.A, g.V.C); } },
      { t: '切り口の 角C', u: '°', same: 1, f: function (g) { var V = g.V; return Math.acos(dot3(V.C, V.A, V.C, V.G) / (d3(V.C, V.A) * d3(V.C, V.G))) * 180 / Math.PI; } }],
    scenes: [
      { d: 4, a: { h: 12, cut: 0 }, hl: [['A', 'G']], cap: '箱（直方体）の 中を ななめに 通る 線AG。長さを 知りたい。' },
      { d: 5, a: { h: 12, cut: 0 }, hl: [['A', 'B'], ['B', 'C'], ['A', 'C']], cap: 'まず 底の 面だけを 見る。4 と 3 の 直角三角形 → ましかく技で AC ＝ 5。', big: '4×4 ＋ 3×3 ＝ 5×5' },
      { d: 4.5, a: { h: 12, cut: 1 }, hl: [['A', 'C'], ['C', 'G'], ['A', 'G']], cap: 'つぎに、AC と 高さCG で できる「切り口」の 三角形ACG を 見る。' },
      { d: 5.5, a: { h: 12, cut: 1 }, b: { h: 7, cut: 1 }, finger: 'G', cap: '高さを かえても、切り口の 角C は いつも 直角（柱は 底に まっすぐ 立つ）。' },
      { d: 5, a: { h: 7, cut: 1 }, b: { h: 12, cut: 1 }, cap: '5×5 ＋ 12×12 ＝ 13×13 → AG ＝ 13。立体は 切り口を 平らに かき直す。これが「切り口技」。', big: 'AG ＝ 13' }
    ]
  };

  /* ---------- 第3部の お手本 ---------- */
  function r2(v) { return Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(1); }
  INTRO.c13 = {
    view: [-1.1, -1.2, 5.1, 4.2],
    build: function (s) {
      var g = { P: {} }, k = s.k, A, B, C;
      if (s.m < 0.5) {            /* ましかくを ななめに：45°・45°・90° */
        A = pt(0, 0); B = pt(3 * k, 0); C = pt(3 * k, 3 * k);
        g.P.A = at(A, { f: 1, ld: 200 }); g.P.B = at(B, { ld: 315 }); g.P.C = at(C, { d: 1, ld: 60 }); g.P.D = P(0, 3 * k, { ld: 135 });
        tri3(g);
        g.segs.unshift({ a: 'C', b: 'D', k: 'dash' }, { a: 'D', b: 'A', k: 'dash' });
        g.dims = [{ a: 'A', b: 'B', text: r2(k), side: -1 }, { a: 'B', b: 'C', text: r2(k), side: -1 }, { a: 'A', b: 'C', text: k === 1 ? '√2' : '', side: 1, k: 'ask' }];
        g.angs = [{ at: 'A', a: 'B', b: 'C', text: '45°', rpx: 30 }];
        g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      } else {                     /* 正三角形を まっぷたつ：30°・60°・90° */
        B = pt(0, 0); C = pt(4 * k, 0); A = G.circCirc(B, 4 * k, C, 4 * k)[0];
        g.P.A = at(A, { d: 1, ld: 90 }); g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { ld: 315 }); g.P.M = at(G.mid(B, C), { ld: 270 });
        g.polys = [{ pts: ['A', 'B', 'M'] }, { pts: ['A', 'M', 'C'], fill: 'rgba(31,111,184,.10)' }];
        g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
        if (s.cut > 0.5) {
          g.segs.push({ a: 'A', b: 'M', k: 'ask' });
          g.dims = [{ a: 'B', b: 'M', text: r2(k), side: -1 }, { a: 'A', b: 'B', text: r2(2 * k), side: -1 }];
          if (k === 1) g.dims.push({ a: 'A', b: 'M', text: '√3', side: -1, k: 'ask' });
          g.rights = [{ at: 'M', a: 'A', b: 'B' }];
          g.angs = [{ at: 'B', a: 'C', b: 'A', text: '60°', rpx: 22 }];
        } else g.dims = [{ a: 'A', b: 'B', text: '2', side: 1 }, { a: 'B', b: 'C', text: '2', side: -1 }, { a: 'A', b: 'C', text: '2', side: -1 }];
      }
      return g;
    },
    watch: [{ t: 'みじかい 辺', f: function (g) { return g.P.M ? dist(g.P.B, g.P.M) / 2 : dist(g.P.A, g.P.B) / 3; } },
      { t: 'ななめ ÷ みじかい 辺', same: 1, dp: 2, f: function (g) { return g.P.M ? dist(g.P.A, g.P.B) / dist(g.P.B, g.P.M) : dist(g.P.A, g.P.C) / dist(g.P.A, g.P.B); } },
      { t: '高さ ÷ みじかい 辺', same: 1, dp: 2, f: function (g) { return g.P.M ? dist(g.P.A, g.P.M) / dist(g.P.B, g.P.M) : NaN; } }],
    scenes: [
      { d: 4.5, a: { m: 0, k: 1, cut: 0 }, hl: [['A', 'C']], cap: '1辺 1 の ましかくを ななめに 切ると、45° の 直角三角形。ななめは ましかく技で √2（やく 1.41）。', big: '1×1 ＋ 1×1 ＝ 2 → √2' },
      { d: 5, a: { m: 0, k: 1, cut: 0 }, b: { m: 0, k: 0.55, cut: 0 }, finger: 'C', cap: '大きさを かえても、辺の 比は 1：1：√2 の まま。' },
      { d: 4.5, a: { m: 1, k: 1, cut: 0 }, cap: 'こんどは 1辺 2 の 正三角形。角は ぜんぶ 60°。' },
      { d: 5, a: { m: 1, k: 1, cut: 1 }, hl: [['A', 'M']], cap: 'まっぷたつに すると 30°・60°・90° の 三角形。みじかい 辺 1、ななめ 2、高さは ましかく技で √3（やく 1.73）。', big: '2×2 − 1×1 ＝ 3 → √3' },
      { d: 5, a: { m: 1, k: 1, cut: 1 }, b: { m: 1, k: 0.6, cut: 1 }, finger: 'A', cap: '比は いつも 1：2：√3。2つの 三角形の 比を 使うのが「さんかく定規技」。' }
    ]
  };
  INTRO.c14 = {
    view: [-1.6, -1.8, 10.6, 6.6],
    build: function (s) {
      var g = { P: {} }, A = pt(0, 0), B = pt(s.x, 0), C = G.meet(A, G.dir(30), B, pt(0, 1));
      g.P.A = at(A, { f: 1, ld: 200 }); g.P.B = at(B, { ld: 315 }); g.P.C = at(C, { d: 1, ld: 60 });
      tri3(g);
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '30°', rpx: 32 }];
      g.rights = [{ at: 'B', a: 'A', b: 'C' }];
      g.dims = s.nm > 0.5 ? [{ a: 'B', b: 'C', text: 'むかい', side: -1 }, { a: 'A', b: 'C', text: 'ななめ', side: 1 }, { a: 'A', b: 'B', text: 'となり', side: -1 }]
        : [{ a: 'B', b: 'C', text: r2(dist(B, C)), side: -1 }, { a: 'A', b: 'C', text: r2(dist(A, C)), side: 1 }];
      return g;
    },
    watch: [w.len('B', 'C', { t: 'むかいの 辺BC' }), w.len('A', 'C', { t: 'ななめの 辺AC' }),
      { t: 'sin＝むかい÷ななめ', same: 1, dp: 2, f: function (g) { return dist(g.P.B, g.P.C) / dist(g.P.A, g.P.C); } },
      { t: 'cos＝となり÷ななめ', same: 1, dp: 2, f: function (g) { return dist(g.P.A, g.P.B) / dist(g.P.A, g.P.C); } }],
    scenes: [
      { d: 4.5, a: { x: 5.2, nm: 0 }, cap: '直角三角形は、角を 1つ 決めると 形が 決まる（大きさだけ ちがう）。ここでは 30°。' },
      { d: 5.5, a: { x: 5.2, nm: 0 }, b: { x: 8.6, nm: 0 }, finger: 'C', cap: '大きさを かえても「むかいの 辺 ÷ ななめの 辺」は かわらない。この 比の 名前が sin（サイン）。' },
      { d: 5, a: { x: 8.6, nm: 1 }, cap: '「となりの 辺 ÷ ななめ」が cos（コサイン）、「むかい ÷ となり」が tan（タンジェント）。', big: 'sin・cos・tan ＝ 辺の 比の 名前' },
      { d: 5, a: { x: 6.93, nm: 0 }, hl: [['B', 'C'], ['A', 'C']], cap: '30° なら さんかく定規技で 1：2：√3。だから sin30° ＝ 1/2、cos30° ＝ √3/2。表を おぼえなくても 図から 読める。', big: 'sin30° ＝ 4 ÷ 8 ＝ 1/2' },
      { d: 4.5, a: { x: 6.93, nm: 0 }, b: { x: 5.2, nm: 0 }, cap: '角度と 辺が 1つ わかれば、のこりの 辺が わかる。これが「比の名前技」。' }
    ]
  };
  INTRO.c15 = {
    view: [-1.6, -1.8, 9.6, 7],
    build: function (s) {
      var g = { P: {} }, B = pt(0, 0), C = pt(8, 0), A = G.polar(B, 6, s.th), H = G.foot(A, B, C);
      g.P.A = at(A, { d: 1, ld: 90 }); g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 }); g.P.H = at(H, { ld: 270 });
      tri3(g);
      g.dims = [{ a: 'A', b: 'B', text: '6', side: 1 }, { a: 'B', b: 'C', text: '8', side: -1, t: 0.85, off: 20 }];
      g.angs = [{ at: 'B', a: 'C', b: 'A', text: Math.round(s.th) + '°', rpx: 30 }];
      return g;
    },
    watch: [{ t: '高さAH', f: function (g) { return dist(g.P.A, g.P.H); } }, w.area('A', 'B', 'C', { t: '面積', same: 0 }),
      { t: '1/2×8×6×sinB', f: function (g) { return 0.5 * 8 * 6 * Math.sin(G.angle(g.P.A, g.P.B, g.P.C) * Math.PI / 180); } }, { t: '2つの 差', same: 1, f: function () { return 0; } }],
    scenes: [
      { d: 4, a: { th: 30 }, cap: '2つの 辺 8 と 6、はさむ 角は 30°。高さが 書いて ない。面積は？' },
      { d: 5, a: { th: 30 }, aux: [['A', 'H']], rights: [{ at: 'H', a: 'A', b: 'C' }], cap: '高さを ひくと 30° の 直角三角形。比の名前技：高さ ＝ 6 × sin30° ＝ 3。', big: '高さ ＝ 6 × 1/2 ＝ 3' },
      { d: 4.5, a: { th: 30 }, aux: [['A', 'H']], cap: 'あとは はんぶん技：面積 ＝ 8 × 3 ÷ 2 ＝ 12。', big: '1/2 × 8 × 6 × sin30° ＝ 12' },
      { d: 5.5, a: { th: 30 }, b: { th: 75 }, finger: 'A', aux: [['A', 'H']], cap: '角を かえても「1/2 × 2つの 辺 × sin（はさむ 角）」は 面積と ぴったり 同じ。' },
      { d: 4.5, a: { th: 75 }, b: { th: 60 }, cap: '高さが なくても、2辺と はさむ 角で 面積。これが「面積の サイン技」。' }
    ]
  };
  INTRO.c16 = {
    view: [-6.4, -6.4, 6.4, 6.4],
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0);
      g.P.O = at(O, { f: 1, ld: 270 }); g.P.B = at(G.polar(O, 5, -120), { f: 1 }); g.P.C = at(G.polar(O, 5, -60), { f: 1 }); g.P.A = at(G.polar(O, 5, s.th), { d: 1 });
      g.circs = [{ c: 'O', r: 5 }]; tri3(g);
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: '30°', rpx: 30 }];
      g.dims = [{ a: 'B', b: 'C', text: '5', side: -1 }];
      return g;
    },
    watch: [w.len('A', 'B'), w.ang('B', 'A', 'C', { t: '角A', same: 1 }),
      { t: 'BC ÷ sin A', same: 1, f: function (g) { return dist(g.P.B, g.P.C) / Math.sin(G.angle(g.P.B, g.P.A, g.P.C) * Math.PI / 180); } }, { t: '円の 直径', same: 1, f: function () { return 10; } }],
    scenes: [
      { d: 4, a: { th: 110 }, cap: '三角形ABC を、3つの 角を 通る 円（外の 円・半径 5）に 入れる。' },
      { d: 5, a: { th: 110 }, b: { th: 20 }, finger: 'A', cap: 'A を 円の上で うごかしても、角A は 30° の まま（円周角技）。' },
      { d: 5, a: { th: 20 }, b: { th: 60 }, finger: 'A', cap: 'A を、B の ま反対（BA が 直径に なる 所）まで はこぶ。' },
      { d: 5.5, a: { th: 60 }, hl: [['A', 'B']], rights: [{ at: 'C', a: 'A', b: 'B' }], cap: '直径を 見る 角C は 90°。直角三角形だから sin A ＝ BC ÷ 直径。つまり BC ÷ sin A ＝ 直径！', big: '5 ÷ 1/2 ＝ 10 ＝ 直径' },
      { d: 4.5, a: { th: 60 }, b: { th: 100 }, cap: 'どの 辺でも「辺 ÷ sin（むかいの 角）＝ 外の 円の 直径」。これが「正弦定理技」。' }
    ]
  };
  INTRO.c17 = {
    view: [-3.4, -1.8, 9.6, 6.6],
    build: function (s) {
      var g = sas(8, 5, s.th); g.P.C.f = 0; g.P.C.d = 1;
      g.P.H = at(G.foot(g.P.C, g.P.A, g.P.B), { ld: 270 });
      askSeg(g, 'B', 'C');
      g.dims = [{ a: 'A', b: 'B', text: '8', side: -1, t: 0.85, off: 20 }, { a: 'A', b: 'C', text: '5', side: 1 }, { a: 'B', b: 'C', text: r2(dist(g.P.B, g.P.C)), side: 1, k: 'ask' }];
      g.angs = [{ at: 'A', a: 'B', b: 'C', text: Math.round(s.th) + '°', rpx: 24 }];
      return g;
    },
    watch: [{ t: 'BC × BC', f: function (g) { var d = dist(g.P.B, g.P.C); return d * d; } },
      { t: '25＋64−80×cosA', f: function (g) { return 89 - 80 * Math.cos(G.angle(g.P.B, g.P.A, g.P.C) * Math.PI / 180); } }, { t: '2つの 差', same: 1, f: function () { return 0; } }],
    scenes: [
      { d: 4, a: { th: 60 }, cap: '直角で ない 三角形。2つの 辺 5 と 8、はさむ 角 60°。のこりの 辺BC は？' },
      { d: 5, a: { th: 60 }, aux: [['C', 'H']], rights: [{ at: 'H', a: 'C', b: 'B' }], cap: 'C から まっすぐ 線を おろすと 直角三角形が 2つ（わけわけ技）。ましかく技を 2回 使える。' },
      { d: 5, a: { th: 60 }, aux: [['C', 'H']], cap: 'まとめると：BC×BC ＝ 5×5 ＋ 8×8 − 2×5×8×cos60° ＝ 25 ＋ 64 − 40 ＝ 49。', big: '49 → BC ＝ 7' },
      { d: 5.5, a: { th: 60 }, b: { th: 90 }, finger: 'C', cap: '角を 90° に すると cos が 0 に なって、ましかく技 そのもの。つまり ましかく技の ひろがり。' },
      { d: 4.5, a: { th: 90 }, b: { th: 120 }, finger: 'C', cap: '90° より 大きいと cos が マイナスで、そのぶん 長くなる。これが「余弦定理技」。' }
    ]
  };
  INTRO.c18 = {
    view: [-2, -1.8, 17.6, 7.6],
    build: function (s) {
      var g = { P: {} }, F = pt(15, 0), T = pt(15, 3 * Math.sqrt(3)), Pp = pt(15 - s.d, 0);
      g.P.P = at(Pp, { d: 1, ld: 225 }); g.P.F = at(F, { f: 1, ld: 315 }); g.P.T = at(T, { f: 1, ld: 60 });
      g.P.G1 = P(-1.5, 0, { hide: 1 }); g.P.G2 = P(17, 0, { hide: 1 });
      g.polys = [{ pts: ['P', 'F', 'T'] }];
      g.segs = [{ a: 'G1', b: 'G2', k: 'thin' }, { a: 'P', b: 'F' }, { a: 'F', b: 'T', k: 'ask' }, { a: 'T', b: 'P', k: 'dash' }];
      g.dims = [{ a: 'P', b: 'F', text: r2(s.d), side: -1 }, { a: 'F', b: 'T', text: '？', k: 'ask', side: -1 }];
      g.angs = [{ at: 'P', a: 'F', b: 'T', text: Math.round(G.angle(F, Pp, T)) + '°', rpx: 34 }];
      g.rights = [{ at: 'F', a: 'P', b: 'T' }];
      return g;
    },
    watch: [w.len('P', 'F', { t: 'はなれた きょり' }), w.ang('F', 'P', 'T', { t: '見上げる 角' }),
      { t: 'きょり × tan（角）', same: 1, dp: 2, f: function (g) { return dist(g.P.P, g.P.F) * Math.tan(G.angle(g.P.F, g.P.P, g.P.T) * Math.PI / 180); } }],
    scenes: [
      { d: 4, a: { d: 9 }, cap: 'とどかない 塔の 高さを 知りたい。はなれた 所から、てっぺんを 見上げる 角を はかる。' },
      { d: 5, a: { d: 9 }, hl: [['P', 'F'], ['F', 'T']], cap: '地面と 塔で 直角三角形。比の名前技：高さ ＝ はなれた きょり × tan（見上げる 角）。' },
      { d: 5.5, a: { d: 9 }, b: { d: 14 }, finger: 'P', cap: 'どこから はかっても、「きょり × tan」は 同じ 高さに なる。' },
      { d: 5, a: { d: 14 }, b: { d: 9 }, finger: 'P', cap: '9 はなれて 30° なら、さんかく定規技で tan30° ＝ 1/√3。高さ ＝ 9/√3 ＝ 3√3。', big: '9 ÷ √3 ＝ 3√3' },
      { d: 4.5, a: { d: 9 }, cap: 'これまでの 技を つないで とく。これが さいごの「くみあわせ技」。' }
    ]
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
