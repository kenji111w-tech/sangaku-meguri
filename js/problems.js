/* キュッポの算額めぐり：神社 3つ・問題 15問（ぜんぶ 工房の オリジナル）
   1問ごとに「図の作り方（build：座標）」「問題文の 条件（givens：座標から はかる）」
   「答えを 座標から 計算する 関数（answer）」を 持つ。テストで ans と つきあわせる。 */
(function (root) {
  'use strict';
  var G = root.SangakuGeo || (typeof require !== 'undefined' ? require('./geo.js') : null);
  var pt = G.pt, dist = G.dist;

  var SHRINES = [
    { id: 'koneko', name: 'こねこ稲荷', kana: 'こねこいなり', theme: '三角形の 面積・二等辺三角形', color: '#D6452B', need: 0,
      lead: 'まずは 三角形の ひろさ から。高さの 線が 見えたら もう とけた も同じ。' },
    { id: 'marumaru', name: 'まるまる八幡', kana: 'まるまるはちまん', theme: '円の 接線・三平方の定理', color: '#2F6FB0', need: 3,
      lead: '円と 線が ぴたっと ふれる ところに 直角が かくれているよ。' },
    { id: 'fukurou', name: 'ふくろう天神', kana: 'ふくろうてんじん', theme: '相似・円の 中の 三角形', color: '#3E7F4F', need: 3,
      lead: '同じ形の 三角形を さがそう。円の 上の 角には ひみつが ある。' }
  ];

  /* 点を作る：o = { f:1 固定の点, d:1 動かせる点, lb:'名前', ld:名前を置く向き（度）, tap:0 補助線に使わない, hide:1 } */
  function P(x, y, o) { var p = { x: x, y: y }; if (o) for (var k in o) p[k] = o[k]; return p; }
  function at(p, o) { return P(p.x, p.y, o); }

  var L = [];

  /* ================= こねこ稲荷 ================= */
  L.push({
    id: 'k1', shrine: 0, title: 'ひろさは かわる？', ans: [24, 1], unit: '',
    q: '三角形ABC は、底辺BC が 8、高さが 6。この 三角形の 面積は いくつ？',
    move: 'A は BC と 平行な 線の上を うごかせるよ。',
    view: [-3.6, -1.8, 13.4, 7.8], init: { t: 3 },
    build: function (s) {
      var g = { P: {} };
      g.P.B = P(0, 0, { f: 1, ld: 225 }); g.P.C = P(8, 0, { f: 1, ld: 315 });
      g.P.A = P(s.t, 6, { d: 1, ld: 90 }); g.P.H = P(s.t, 0, { ld: 270 });
      g.P.L1 = P(-3, 6, { hide: 1 }); g.P.L2 = P(11, 6, { hide: 1 });
      g.P.M1 = P(-3, 0, { hide: 1 }); g.P.M2 = P(11, 0, { hide: 1 });
      g.P.N1 = P(12, 0, { hide: 1 }); g.P.N2 = P(12, 6, { hide: 1 });
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'L1', b: 'L2', k: 'dash' }, { a: 'M1', b: 'M2', k: 'dash' }, { a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'N1', b: 'N2', k: 'dim' }];
      g.dims = [{ a: 'B', b: 'C', text: '8', side: -1, off: 34 }, { a: 'N1', b: 'N2', text: '6', side: -1 }];
      return g;
    },
    handles: { A: function (s, p) { s.t = G.clamp(p.x, -2, 10); } },
    givens: [
      { t: 'BC = 8', v: 8, f: function (g) { return dist(g.P.B, g.P.C); } },
      { t: '高さ = 6', v: 6, f: function (g) { return G.distLine(g.P.A, g.P.B, g.P.C); } },
      { t: 'AH は BC に 垂直', v: 0, f: function (g) { return G.dot(G.sub(g.P.A, g.P.H), G.sub(g.P.C, g.P.B)); } }
    ],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['A', 'H']],
    hints: ['A から BC（を のばした 線）へ まっすぐ おろした 線が 高さ。', '三角形の 面積 ＝ 底辺 × 高さ ÷ 2', '8 × 6 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['A', 'H']], text: 'A から BC へ まっすぐ 線AH を おろす。これが 高さ。' },
      { lines: [['A', 'H'], ['B', 'C']], text: 'A を うごかしても、底辺 8 と 高さ 6 は かわらない。' },
      { lines: [['A', 'H']], text: '面積 ＝ 8 × 6 ÷ 2 ＝ 24' }
    ]
  });

  L.push({
    id: 'k2', shrine: 0, title: '四角の 中の 三角', ans: [12, 1], unit: '',
    q: '長方形ABCD は、AB が 6、BC が 4。辺CD の上に 点P を とる。三角形ABP の 面積は いくつ？',
    move: 'P は 辺CD の上を うごかせるよ。',
    view: [-1.6, -1.6, 7.6, 5.6], init: { t: 4.2 },
    build: function (s) {
      var g = { P: {} };
      g.P.A = P(0, 0, { f: 1, ld: 225 }); g.P.B = P(6, 0, { f: 1, ld: 315 }); g.P.C = P(6, 4, { f: 1, ld: 45 }); g.P.D = P(0, 4, { f: 1, ld: 135 });
      g.P.P = P(s.t, 4, { d: 1, ld: 90 }); g.P.H = P(s.t, 0, { ld: 270 });
      g.polys = [{ pts: ['A', 'B', 'P'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }, { a: 'A', b: 'P' }, { a: 'B', b: 'P' }];
      g.dims = [{ a: 'A', b: 'B', text: '6', side: -1, off: 34 }, { a: 'B', b: 'C', text: '4', side: -1 }];
      g.rights = [{ at: 'A', a: 'B', b: 'D' }, { at: 'B', a: 'C', b: 'A' }, { at: 'C', a: 'D', b: 'B' }, { at: 'D', a: 'A', b: 'C' }];
      return g;
    },
    handles: { P: function (s, p) { s.t = G.clamp(p.x, 0.5, 5.5); } },
    givens: [
      { t: 'AB = 6', v: 6, f: function (g) { return dist(g.P.A, g.P.B); } },
      { t: 'BC = 4', v: 4, f: function (g) { return dist(g.P.B, g.P.C); } },
      { t: '角B は 直角', v: 0, f: function (g) { return G.dot(G.sub(g.P.A, g.P.B), G.sub(g.P.C, g.P.B)); } },
      { t: 'P は 辺CD の上', v: 0, f: function (g) { return G.distLine(g.P.P, g.P.C, g.P.D); } },
      { t: 'CD は AB と 平行', v: 0, f: function (g) { return G.cross(G.sub(g.P.B, g.P.A), G.sub(g.P.C, g.P.D)); } }
    ],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.P); },
    hintLines: [['P', 'H']],
    hints: ['P から AB へ まっすぐ おろした 線PH が、三角形ABP の 高さ。', '三角形の 面積 ＝ 底辺 × 高さ ÷ 2（高さは 長方形の たて と 同じ）', '6 × 4 ÷ 2 ＝ ？'],
    steps: [
      { lines: [['P', 'H']], text: 'P から AB へ まっすぐ 線PH を おろす。' },
      { lines: [['P', 'H'], ['B', 'C']], text: 'PH は 長方形の たて BC と 同じ 4。P が どこでも 同じ。' },
      { lines: [['P', 'H'], ['A', 'B']], text: '面積 ＝ 6 × 4 ÷ 2 ＝ 12（長方形の ちょうど 半分）' }
    ]
  });

  /* 二等辺三角形（B を 固定して C で まわす） */
  function isoBuild(s, leg, base) {
    var g = { P: {} }, B = pt(0, 0), C = G.polar(B, base, s.th);
    var A = G.circCirc(B, leg, C, leg)[0];
    g.P.B = at(B, { f: 1 }); g.P.C = at(C, { d: 1 }); g.P.A = at(A);
    g.P.M = at(G.mid(B, C));
    g.center = pt((A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3);
    return g;
  }
  function isoHandle(lo, hi) { return function (s, p) { s.th = G.clamp(G.angDeg(p, pt(0, 0)), lo, hi); }; }

  L.push({
    id: 'k3', shrine: 0, title: 'おなじ 長さの 2つの 辺', ans: [12, 1], unit: '',
    q: 'AB ＝ AC ＝ 5、BC ＝ 6 の 二等辺三角形ABC。面積は いくつ？（M は BC の まん中の 点）',
    move: 'C を うごかすと 三角形が まわるよ（形は そのまま）。',
    view: [-1.6, -4.2, 7.2, 6.2], init: { th: 0 },
    build: function (s) {
      var g = isoBuild(s, 5, 6);
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
      g.dims = [{ a: 'A', b: 'B', text: '5' }, { a: 'A', b: 'C', text: '5' }, { a: 'B', b: 'C', text: '6', t: 0.25 }];
      g.ticks = [{ a: 'A', b: 'B', n: 1 }, { a: 'A', b: 'C', n: 1 }];
      return g;
    },
    handles: { C: isoHandle(-35, 35) },
    givens: [
      { t: 'AB = 5', v: 5, f: function (g) { return dist(g.P.A, g.P.B); } },
      { t: 'AC = 5', v: 5, f: function (g) { return dist(g.P.A, g.P.C); } },
      { t: 'BC = 6', v: 6, f: function (g) { return dist(g.P.B, g.P.C); } },
      { t: 'M は BC の まん中', v: 0, f: function (g) { return dist(g.P.M, g.P.B) - dist(g.P.M, g.P.C) + G.distLine(g.P.M, g.P.B, g.P.C); } }
    ],
    answer: function (g) { return G.area(g.P.A, g.P.B, g.P.C); },
    hintLines: [['A', 'M']],
    hints: ['A と、BC の まん中 M を むすぶ。二等辺三角形では これが 高さに なる。', '三平方の定理（3・4・5 の 直角三角形）', 'AM × AM ＝ 5×5 − 3×3 ＝ 16 だから AM ＝ 4。面積 ＝ 6 × 4 ÷ 2'],
    steps: [
      { lines: [['A', 'M']], rights: [{ at: 'M', a: 'A', b: 'C' }], text: 'A と BC の まん中 M を むすぶ。AM は BC に 垂直（高さ）。' },
      { lines: [['A', 'M'], ['B', 'M'], ['A', 'B']], rights: [{ at: 'M', a: 'A', b: 'B' }], text: '三平方の定理：AM × AM ＝ 5×5 − 3×3 ＝ 16 → AM ＝ 4' },
      { lines: [['A', 'M'], ['B', 'C']], text: '面積 ＝ 6 × 4 ÷ 2 ＝ 12' }
    ]
  });

  L.push({
    id: 'k4', shrine: 0, title: 'ななめの 高さ', ans: [48, 5], unit: '',
    q: 'AB ＝ AC ＝ 10、BC ＝ 12 の 二等辺三角形ABC。B から 辺AC に おろした 垂線BH の 長さは いくつ？（M は BC の まん中の 点）',
    move: 'C を うごかすと 三角形が まわるよ（形は そのまま）。',
    view: [-2.4, -7.6, 14, 11.6], init: { th: 0 },
    build: function (s) {
      var g = isoBuild(s, 10, 12);
      g.P.H = at(G.foot(g.P.B, g.P.A, g.P.C));
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'B', b: 'H', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '10' }, { a: 'A', b: 'C', text: '10', t: 0.66 }, { a: 'B', b: 'C', text: '12', t: 0.25 }, { a: 'B', b: 'H', text: '？', k: 'ask', side: 1, t: 0.62 }];
      g.rights = [{ at: 'H', a: 'B', b: 'A' }];
      return g;
    },
    handles: { C: isoHandle(-25, 25) },
    givens: [
      { t: 'AB = 10', v: 10, f: function (g) { return dist(g.P.A, g.P.B); } },
      { t: 'AC = 10', v: 10, f: function (g) { return dist(g.P.A, g.P.C); } },
      { t: 'BC = 12', v: 12, f: function (g) { return dist(g.P.B, g.P.C); } },
      { t: 'BH は AC に 垂直', v: 0, f: function (g) { return G.dot(G.sub(g.P.H, g.P.B), G.sub(g.P.C, g.P.A)); } },
      { t: 'H は AC の上', v: 0, f: function (g) { return G.distLine(g.P.H, g.P.A, g.P.C); } }
    ],
    answer: function (g) { return dist(g.P.B, g.P.H); },
    hintLines: [['A', 'M']],
    hints: ['A と BC の まん中 M を むすぶと、もう1つの 高さ AM が できる。', '三平方の定理 と、面積を 2とおりで 表す', 'AM ＝ 8 だから、面積 ＝ 12 × 8 ÷ 2 ＝ 10 × BH ÷ 2'],
    steps: [
      { lines: [['A', 'M']], rights: [{ at: 'M', a: 'A', b: 'C' }], text: 'A と BC の まん中 M を むすぶ。三平方の定理で AM × AM ＝ 10×10 − 6×6 ＝ 64 → AM ＝ 8' },
      { lines: [['A', 'M'], ['B', 'C']], text: 'BC を 底辺に すると、面積 ＝ 12 × 8 ÷ 2 ＝ 48' },
      { lines: [['B', 'H'], ['A', 'C']], text: 'AC を 底辺に すると、10 × BH ÷ 2 ＝ 48 → BH ＝ 48/5' }
    ]
  });

  L.push({
    id: 'k5', shrine: 0, title: '2本の 垂線', ans: [120, 13], unit: '',
    q: 'AB ＝ AC ＝ 13、BC ＝ 10 の 二等辺三角形ABC。辺BC の上の 点P から AB・AC に 垂線PQ・PR を おろす。PQ ＋ PR は いくつ？',
    move: 'P は 辺BC の上を うごかせるよ。',
    view: [-3, -2, 13, 13.6], init: { t: 3.6 },
    build: function (s) {
      var g = { P: {} }, B = pt(0, 0), C = pt(10, 0), A = G.circCirc(B, 13, C, 13)[0], Pp = pt(s.t, 0);
      g.P.A = at(A, { f: 1, ld: 90 }); g.P.B = at(B, { f: 1, ld: 225 }); g.P.C = at(C, { f: 1, ld: 315 });
      g.P.P = at(Pp, { d: 1, ld: 270 });
      g.P.Q = at(G.foot(Pp, A, B), { ld: 150 }); g.P.R = at(G.foot(Pp, A, C), { ld: 30 });
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }, { a: 'P', b: 'Q', k: 'ask' }, { a: 'P', b: 'R', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '13', side: 1, t: 0.36 }, { a: 'A', b: 'C', text: '13', side: -1, t: 0.36 }, { a: 'B', b: 'C', text: '10', side: -1, off: 34 }];
      g.rights = [{ at: 'Q', a: 'P', b: 'A' }, { at: 'R', a: 'P', b: 'A' }];
      return g;
    },
    handles: { P: function (s, p) { s.t = G.clamp(p.x, 1, 9); } },
    givens: [
      { t: 'AB = 13', v: 13, f: function (g) { return dist(g.P.A, g.P.B); } },
      { t: 'AC = 13', v: 13, f: function (g) { return dist(g.P.A, g.P.C); } },
      { t: 'BC = 10', v: 10, f: function (g) { return dist(g.P.B, g.P.C); } },
      { t: 'P は BC の上', v: 0, f: function (g) { return G.distLine(g.P.P, g.P.B, g.P.C); } },
      { t: 'PQ は AB に 垂直', v: 0, f: function (g) { return G.dot(G.sub(g.P.Q, g.P.P), G.sub(g.P.B, g.P.A)); } },
      { t: 'PR は AC に 垂直', v: 0, f: function (g) { return G.dot(G.sub(g.P.R, g.P.P), G.sub(g.P.C, g.P.A)); } },
      { t: 'Q は AB の上・R は AC の上', v: 0, f: function (g) { return G.distLine(g.P.Q, g.P.A, g.P.B) + G.distLine(g.P.R, g.P.A, g.P.C); } }
    ],
    answer: function (g) { return dist(g.P.P, g.P.Q) + dist(g.P.P, g.P.R); },
    hintLines: [['A', 'P']],
    hints: ['A と P を むすぶと、三角形が 2つに 分かれる。PQ・PR は それぞれの 高さ。', '面積を 2つに 分けて 足す（全体の 高さは 三平方の定理で 12）', '13 × PQ ÷ 2 ＋ 13 × PR ÷ 2 ＝ 10 × 12 ÷ 2'],
    steps: [
      { lines: [['A', 'P']], text: 'A と P を むすぶ。三角形ABP（底辺 13・高さ PQ）と 三角形ACP（底辺 13・高さ PR）に 分かれる。' },
      { lines: [['A', 'P'], ['B', 'C']], text: '全体の 高さは 三平方の定理で 12（5・12・13）。全体の 面積 ＝ 10 × 12 ÷ 2 ＝ 60' },
      { lines: [['P', 'Q'], ['P', 'R']], text: '13 × (PQ ＋ PR) ÷ 2 ＝ 60 → PQ ＋ PR ＝ 120/13' }
    ]
  });

  /* ================= まるまる八幡 ================= */
  L.push({
    id: 'm1', shrine: 1, title: '接線の 長さ', ans: [12, 1], unit: '',
    q: '半径 5 の 円O。OP ＝ 13 の 点P から 円に 接線を ひき、接点を T とする。PT の 長さは いくつ？',
    move: 'P は 円の まわりを ぐるっと うごかせるよ。',
    view: [-14.6, -14.6, 14.6, 14.6], init: { th: 205 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0), Pp = G.polar(O, 13, s.th);
      /* 接点：円O と「OP を 直径とする 円」の 交点（直径の 円周角は 直角） */
      var T = G.circCirc(O, 5, G.mid(O, Pp), dist(O, Pp) / 2)[1];
      g.P.O = at(O, { f: 1 }); g.P.P = at(Pp, { d: 1 }); g.P.T = at(T);
      g.center = pt(T.x * 0.2, T.y * 0.2);
      g.circs = [{ c: 'O', r: 5 }];
      g.segs = [{ a: 'O', b: 'P', k: 'thin' }, { a: 'P', b: 'T', k: 'ask' }];
      g.dims = [{ a: 'O', b: 'P', text: '13', t: 0.6 }, { a: 'P', b: 'T', text: '？', k: 'ask' }];
      g.texts = [{ x: 0, y: -6.6, text: '半径 5' }];
      return g;
    },
    handles: { P: function (s, p) { s.th = G.angDeg(p, pt(0, 0)); } },
    givens: [
      { t: '半径 OT = 5', v: 5, f: function (g) { return dist(g.P.O, g.P.T); } },
      { t: 'OP = 13', v: 13, f: function (g) { return dist(g.P.O, g.P.P); } },
      { t: 'PT は 接線（OT に 垂直）', v: 0, f: function (g) { return G.dot(G.sub(g.P.T, g.P.O), G.sub(g.P.P, g.P.T)); } }
    ],
    answer: function (g) { return dist(g.P.P, g.P.T); },
    hintLines: [['O', 'T']],
    hints: ['中心O と 接点T を むすぶ。半径OT は 接線と 直角に 交わる。', '接線は 接点を 通る 半径に 垂直 ＋ 三平方の定理', 'PT × PT ＝ 13×13 − 5×5 ＝ 144'],
    steps: [
      { lines: [['O', 'T']], rights: [{ at: 'T', a: 'O', b: 'P' }], text: '中心O と 接点T を むすぶ。半径OT（＝5）は 接線PT に 垂直。' },
      { lines: [['O', 'T'], ['O', 'P'], ['P', 'T']], rights: [{ at: 'T', a: 'O', b: 'P' }], text: '三角形OTP は 直角三角形。三平方の定理が 使える。' },
      { lines: [['P', 'T']], text: 'PT × PT ＝ 13×13 − 5×5 ＝ 144 → PT ＝ 12' }
    ]
  });

  L.push({
    id: 'm2', shrine: 1, title: '弦までの きょり', ans: [3, 1], unit: '',
    q: '半径 5 の 円O に、長さ 8 の 弦AB を ひく。中心O から 弦AB までの きょり（OM の 長さ）は いくつ？',
    move: 'A を うごかすと 弦が 円の上を すべるよ（長さは 8 の まま）。',
    view: [-6.9, -6.9, 6.9, 6.9], init: { th: 217 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0), A = G.polar(O, 5, s.th);
      var B = G.circCirc(O, 5, A, 8)[0], M = G.foot(O, A, B);
      g.P.O = at(O, { f: 1, ld: G.angDeg(M, O) + 180 }); g.P.A = at(A, { d: 1 }); g.P.B = at(B); g.P.M = at(M);
      g.circs = [{ c: 'O', r: 5 }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'O', b: 'M', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '8', t: 0.74 }, { a: 'O', b: 'M', text: '？', k: 'ask', side: 1 }];
      g.rights = [{ at: 'M', a: 'O', b: 'B' }];
      var u = G.unit(G.sub(O, M)); g.texts = [{ x: u.x * 5.95, y: u.y * 5.95, text: '半径 5' }];
      return g;
    },
    handles: { A: function (s, p) { s.th = G.angDeg(p, pt(0, 0)); } },
    givens: [
      { t: '半径 OA = OB = 5', v: 10, f: function (g) { return dist(g.P.O, g.P.A) + dist(g.P.O, g.P.B); } },
      { t: 'AB = 8', v: 8, f: function (g) { return dist(g.P.A, g.P.B); } },
      { t: 'OM は AB に 垂直', v: 0, f: function (g) { return G.dot(G.sub(g.P.M, g.P.O), G.sub(g.P.B, g.P.A)); } },
      { t: 'M は AB の上', v: 0, f: function (g) { return G.distLine(g.P.M, g.P.A, g.P.B); } }
    ],
    answer: function (g) { return G.distLine(g.P.O, g.P.A, g.P.B); },
    hintLines: [['O', 'A']],
    hints: ['中心O と 弦の はし A を むすぶと、直角三角形OAM が できる。', '中心から 弦への 垂線は 弦を 2等分する ＋ 三平方の定理', 'AM ＝ 4 だから OM × OM ＝ 5×5 − 4×4 ＝ 9'],
    steps: [
      { lines: [['O', 'A']], text: '中心O と A を むすぶ。OA は 半径だから 5。' },
      { lines: [['O', 'A'], ['A', 'M'], ['O', 'M']], text: 'OM は 弦を 2等分する → AM ＝ 4。三角形OAM は 直角三角形。' },
      { lines: [['O', 'M']], text: 'OM × OM ＝ 5×5 − 4×4 ＝ 9 → OM ＝ 3' }
    ]
  });

  L.push({
    id: 'm3', shrine: 1, title: 'よりそう 2つの 円', ans: [12, 1], unit: '',
    q: '半径 9 の 円O と 半径 4 の 円Q が 外がわで 接している。2つの 円に 接する 直線の 接点を A・B とする。AB の 長さは いくつ？（H は Q から OA に おろした 垂線の 足）',
    move: 'Q を うごかすと 小さい円が 大きい円の まわりを ころがるよ。',
    view: [-10.4, -19.4, 19.4, 10.4], init: { th: -22.62 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0), r1 = 9, r2 = 4, Q = G.polar(O, r1 + r2, s.th);
      /* 共通の 接線：法線 n は OQ の向きと cosφ ＝ (r1−r2)/OQ の 角を なす */
      var d = G.unit(G.sub(Q, O)), c = (r1 - r2) / dist(O, Q), sn = Math.sqrt(1 - c * c), dp = G.perp(d);
      var n = pt(c * d.x - sn * dp.x, c * d.y - sn * dp.y);
      var A = G.add(O, G.mul(n, r1)), B = G.add(Q, G.mul(n, r2)), u = G.unit(G.sub(B, A));
      g.P.O = at(O, { f: 1, ld: G.angDeg(n, pt(0, 0)) + 135 }); g.P.Q = at(Q, { d: 1, ld: G.angDeg(n, pt(0, 0)) + 180 });
      g.P.A = at(A, { ld: G.angDeg(n, pt(0, 0)) }); g.P.B = at(B, { ld: G.angDeg(n, pt(0, 0)) });
      g.P.H = at(G.foot(Q, O, A), { ld: G.angDeg(u, pt(0, 0)) + 180 });
      g.P.E1 = at(G.sub(A, G.mul(u, 4)), { hide: 1 }); g.P.E2 = at(G.add(B, G.mul(u, 4)), { hide: 1 });
      g.circs = [{ c: 'O', r: r1 }, { c: 'Q', r: r2 }];
      g.segs = [{ a: 'E1', b: 'E2' }, { a: 'O', b: 'A', k: 'thin' }, { a: 'Q', b: 'B', k: 'thin' }];
      g.dims = [{ a: 'O', b: 'A', text: '9', side: 1, t: 0.25 }, { a: 'Q', b: 'B', text: '4', side: -1, t: 0.62 }, { a: 'A', b: 'B', text: '？', k: 'ask', side: -1, off: 18 }];
      g.rights = [{ at: 'A', a: 'O', b: 'B' }, { at: 'B', a: 'Q', b: 'A' }];
      return g;
    },
    handles: { Q: function (s, p) { s.th = G.clamp(G.angDeg(p, pt(0, 0)), -95, 15); } },
    givens: [
      { t: '2つの 円は 外がわで 接する（OQ = 9 + 4）', v: 13, f: function (g) { return dist(g.P.O, g.P.Q); } },
      { t: '直線AB は 円O に 接する', v: 9, f: function (g) { return G.distLine(g.P.O, g.P.A, g.P.B); } },
      { t: '直線AB は 円Q に 接する', v: 4, f: function (g) { return G.distLine(g.P.Q, g.P.A, g.P.B); } },
      { t: 'OA = 9・QB = 4', v: 13, f: function (g) { return dist(g.P.O, g.P.A) + dist(g.P.Q, g.P.B); } },
      { t: 'QH は OA に 垂直・H は OA の上', v: 0, f: function (g) { return Math.abs(G.dot(G.sub(g.P.H, g.P.Q), G.sub(g.P.A, g.P.O))) + G.distLine(g.P.H, g.P.O, g.P.A); } }
    ],
    answer: function (g) { return dist(g.P.A, g.P.B); },
    hintLines: [['O', 'Q'], ['Q', 'H']],
    hints: ['中心どうし O・Q を むすぶ。Q から OA へ 垂線QH を ひくと 直角三角形OQH が できる。', '接する 円の 中心の きょり ＝ 半径の 和 ＋ 三平方の定理', 'OQ ＝ 9 ＋ 4 ＝ 13、OH ＝ 9 − 4 ＝ 5。QH × QH ＝ 13×13 − 5×5（AB ＝ QH）'],
    steps: [
      { lines: [['O', 'Q'], ['Q', 'H']], rights: [{ at: 'H', a: 'Q', b: 'O' }], text: 'O と Q を むすぶ（13 ＝ 9 ＋ 4）。Q から OA へ 垂線QH を ひく。' },
      { lines: [['O', 'Q'], ['Q', 'H'], ['O', 'H']], rights: [{ at: 'H', a: 'Q', b: 'O' }], text: '四角形HABQ は 長方形 → HA ＝ 4、OH ＝ 9 − 4 ＝ 5、AB ＝ QH。' },
      { lines: [['Q', 'H'], ['A', 'B']], text: 'QH × QH ＝ 13×13 − 5×5 ＝ 144 → AB ＝ QH ＝ 12' }
    ]
  });

  L.push({
    id: 'm4', shrine: 1, title: '円の 中の 円', ans: [4, 1], unit: '',
    q: '半径 12 の 大きい円O の 中に、半径 6 の 円P・Q が ならんでいる。大きい円の 内がわに 接し、円P・Q の 両方に 接する 小さい円S の 半径は いくつ？',
    move: 'S を うごかすと 中の 円が そろって まわるよ。',
    view: [-13.6, -13.6, 13.6, 13.6], init: { th: 90 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0), R = 12, m = 6, u = G.dir(s.th), w = pt(u.y, -u.x);
      var Pc = G.mul(w, -m), Qc = G.mul(w, m);
      /* 小さい円の 半径 r：中心 S ＝ O ＋ (R−r)u が、円P と ちょうど 接する r を 二分法で さがす */
      var r = G.bisect(function (x) { return (m + x) - dist(G.mul(u, R - x), Pc); }, 0.01, R - 0.01);
      var S = G.mul(u, R - r);
      g.P.O = at(O, { f: 1, ld: s.th + 180 }); g.P.P = at(Pc, { ld: s.th + 180 }); g.P.Q = at(Qc, { ld: s.th + 180 });
      g.P.S = at(S, { d: 1, ld: s.th + 35 });
      g.P.D1 = at(G.mul(w, -R), { hide: 1 }); g.P.D2 = at(G.mul(w, R), { hide: 1 });
      g.circs = [{ c: 'O', r: R }, { c: 'P', r: m }, { c: 'Q', r: m }, { c: 'S', r: r, k: 'ask' }];
      g.segs = [{ a: 'D1', b: 'D2', k: 'thin' }];
      g.dims = [{ a: 'O', b: 'D2', text: '12', side: -1, t: 0.78 }, { a: 'P', b: 'O', text: '6', side: -1, t: 0.5 }];
      g.vals = { r: r };
      return g;
    },
    handles: { S: function (s, p) { s.th = G.angDeg(p, pt(0, 0)); } },
    givens: [
      { t: '円P・Q は 半径 6 で 大きい円の 直径の上に ならぶ', v: 12, f: function (g) { return dist(g.P.O, g.P.P) + dist(g.P.O, g.P.Q) + G.distLine(g.P.O, g.P.P, g.P.Q); } },
      { t: '円P と 円Q は 接する', v: 12, f: function (g) { return dist(g.P.P, g.P.Q); } },
      { t: '円S は 円P に 接する', v: 0, f: function (g) { return dist(g.P.S, g.P.P) - (6 + g.vals.r); } },
      { t: '円S は 円Q に 接する', v: 0, f: function (g) { return dist(g.P.S, g.P.Q) - (6 + g.vals.r); } },
      { t: '円S は 大きい円の 内がわに 接する', v: 12, f: function (g) { return dist(g.P.O, g.P.S) + g.vals.r; } }
    ],
    answer: function (g) { return g.vals.r; },
    hintLines: [['O', 'S'], ['P', 'S']],
    hints: ['O と S、P と S を むすぶと、直角三角形OPS が できる。', '接する 円は 中心の きょり ＝ 半径の 和（内がわなら 差）＋ 三平方の定理', '半径を r とすると (6 ＋ r)×(6 ＋ r) ＝ 6×6 ＋ (12 − r)×(12 − r)'],
    steps: [
      { lines: [['O', 'S'], ['P', 'S']], rights: [{ at: 'O', a: 'P', b: 'S' }], text: 'O と S、P と S を むすぶ。半径を r とすると OS ＝ 12 − r、PS ＝ 6 ＋ r、OP ＝ 6。' },
      { lines: [['O', 'S'], ['P', 'S'], ['O', 'P']], rights: [{ at: 'O', a: 'P', b: 'S' }], text: '三角形OPS は 直角三角形。(6 ＋ r)×(6 ＋ r) ＝ 6×6 ＋ (12 − r)×(12 − r)' },
      { lines: [['O', 'S']], text: 'ひらくと 12r ＋ 36 ＝ 180 − 24r → 36r ＝ 144 → r ＝ 4' }
    ]
  });

  L.push({
    id: 'm5', shrine: 1, title: '円を かこむ 四角形', ans: [6, 1], unit: '',
    q: '四角形ABCD の 4つの 辺は どれも 円O に 接している（接点は E・F・G・K）。AB ＝ 7、BC ＝ 9、CD ＝ 8 のとき、DA の 長さは いくつ？',
    move: '接点E を うごかすと 四角形の 形が かわるよ（3つの 辺の 長さは そのまま）。',
    view: [-4.4, -2, 12.2, 11.4], init: { a: 3 },
    build: function (s) {
      var g = { P: {} }, a = s.a, b = 7 - a, c = 9 - b, d = 8 - c, T = [a, b, c, d];
      /* 接線の 長さ a,b,c,d を もつ 四角形が とじるような 円の 半径 r を 二分法で さがす */
      var r = G.bisect(function (x) { var t = 0; for (var i = 0; i < 4; i++) t += Math.atan(x / T[i]); return t - Math.PI; }, 0.05, 60);
      var O = pt(a, r), deg = 180 / Math.PI, ang = -90;
      var E = G.polar(O, r, ang);
      var hb = Math.atan(b / r) * deg, Bv = G.polar(O, Math.hypot(r, b), ang + hb); ang += 2 * hb; var F = G.polar(O, r, ang);
      var hc = Math.atan(c / r) * deg, Cv = G.polar(O, Math.hypot(r, c), ang + hc); ang += 2 * hc; var Gp = G.polar(O, r, ang);
      var hd = Math.atan(d / r) * deg, Dv = G.polar(O, Math.hypot(r, d), ang + hd); ang += 2 * hd; var K = G.polar(O, r, ang);
      var ha = Math.atan(a / r) * deg, Av = G.polar(O, Math.hypot(r, a), ang + ha);
      g.P.A = at(Av, { f: 1, ld: 225 }); g.P.B = at(Bv, { f: 1, ld: 315 }); g.P.C = at(Cv, { ld: 45 }); g.P.D = at(Dv, { ld: 135 });
      g.P.O = at(O, { ld: 90 }); g.P.E = at(E, { d: 1, ld: 270 }); g.P.F = at(F); g.P.G = at(Gp); g.P.K = at(K);
      g.center = O;
      g.circs = [{ c: 'O', r: r }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'B', text: '7', t: 0.9, side: -1 }, { a: 'B', b: 'C', text: '9', t: 0.25 }, { a: 'C', b: 'D', text: '8', t: 0.25 }, { a: 'D', b: 'A', text: '？', k: 'ask', t: 0.3 }];
      g.vals = { r: r };
      return g;
    },
    handles: { E: function (s, p) { s.a = G.clamp(p.x, 1.4, 4.6); } },
    givens: [
      { t: 'A・B は うごかない（A＝(0,0)・B＝(7,0)）', v: 0, f: function (g) { return dist(g.P.A, pt(0, 0)) + dist(g.P.B, pt(7, 0)); } },
      { t: 'AB = 7', v: 7, f: function (g) { return dist(g.P.A, g.P.B); } },
      { t: 'BC = 9', v: 9, f: function (g) { return dist(g.P.B, g.P.C); } },
      { t: 'CD = 8', v: 8, f: function (g) { return dist(g.P.C, g.P.D); } },
      { t: '4つの 辺が 円O に 接する', v: 0, f: function (g) { var r = g.vals.r, O = g.P.O; return Math.abs(G.distLine(O, g.P.A, g.P.B) - r) + Math.abs(G.distLine(O, g.P.B, g.P.C) - r) + Math.abs(G.distLine(O, g.P.C, g.P.D) - r) + Math.abs(G.distLine(O, g.P.D, g.P.A) - r); } },
      { t: 'E・F・G・K は 接点（辺の上で 中心から r）', v: 0, f: function (g) { var r = g.vals.r, O = g.P.O; return G.distLine(g.P.E, g.P.A, g.P.B) + G.distLine(g.P.F, g.P.B, g.P.C) + G.distLine(g.P.G, g.P.C, g.P.D) + G.distLine(g.P.K, g.P.D, g.P.A) + Math.abs(dist(O, g.P.E) - r) + Math.abs(dist(O, g.P.F) - r) + Math.abs(dist(O, g.P.G) - r) + Math.abs(dist(O, g.P.K) - r); } }
    ],
    answer: function (g) { return dist(g.P.D, g.P.A); },
    hintLines: [['O', 'A'], ['O', 'E'], ['O', 'K']],
    hints: ['O と A・E・K を むすぶ。三角形OAE と 三角形OAK は ぴったり 重なる 直角三角形。', '円の 外の 1点から ひいた 2本の 接線の 長さは 等しい', 'AB ＋ CD ＝ BC ＋ DA だから 7 ＋ 8 ＝ 9 ＋ DA'],
    steps: [
      { lines: [['O', 'A'], ['O', 'E'], ['O', 'K']], rights: [{ at: 'E', a: 'O', b: 'A' }, { at: 'K', a: 'O', b: 'A' }], text: 'O と A・E・K を むすぶ。2つの 直角三角形は 合同 → AE ＝ AK。' },
      { lines: [['A', 'E'], ['A', 'K'], ['B', 'E'], ['B', 'F'], ['C', 'F'], ['C', 'G'], ['D', 'G'], ['D', 'K']], text: 'ほかの 角でも 同じ：BE ＝ BF、CF ＝ CG、DG ＝ DK。' },
      { lines: [['D', 'A']], text: 'AB ＋ CD ＝ BC ＋ DA → 7 ＋ 8 ＝ 9 ＋ DA → DA ＝ 6' }
    ]
  });

  /* ================= ふくろう天神 ================= */
  L.push({
    id: 'f1', shrine: 2, title: '直径の 上の 角', ans: [90, 1], unit: '°',
    q: 'AB は 円O の 直径。C は 円の上の 点。角ACB は 何度？',
    move: 'C は 円の上を うごかせるよ。角の 大きさを よく 見てね。',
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
    handles: { C: function (s, p) {
      var a = G.angDeg(p, pt(0, 0));
      s.th = a >= 0 ? G.clamp(a, 14, 166) : G.clamp(a, -166, -14);
    } },
    givens: [
      { t: 'A・B・C は 円O の上（半径 5）', v: 15, f: function (g) { return dist(g.P.O, g.P.A) + dist(g.P.O, g.P.B) + dist(g.P.O, g.P.C); } },
      { t: 'AB は 直径（O は AB の まん中）', v: 0, f: function (g) { return dist(G.mid(g.P.A, g.P.B), g.P.O); } }
    ],
    answer: function (g) { return G.angle(g.P.A, g.P.C, g.P.B); },
    hintLines: [['O', 'C']],
    hints: ['中心O と C を むすぶ。OA・OB・OC は ぜんぶ 半径で 同じ 長さ。', '二等辺三角形の 底角は 等しい ＋ 三角形の 角の 和は 180°', '● ＋ ● ＋ × ＋ × ＝ 180 だから ● ＋ × ＝ ？'],
    steps: [
      { lines: [['O', 'C']], text: '中心O と C を むすぶ。OA ＝ OB ＝ OC（半径）。' },
      { lines: [['O', 'C'], ['O', 'A'], ['A', 'C']], marks: [{ at: 'A', a: 'O', b: 'C', text: '●' }, { at: 'C', a: 'A', b: 'O', text: '●' }, { at: 'B', a: 'O', b: 'C', text: '×' }, { at: 'C', a: 'O', b: 'B', text: '×' }], text: '三角形OAC・OBC は 二等辺三角形。底角が 等しい（●・×）。' },
      { lines: [['A', 'C'], ['B', 'C']], marks: [{ at: 'C', a: 'A', b: 'O', text: '●' }, { at: 'C', a: 'O', b: 'B', text: '×' }], text: '三角形ABC の 角の 和：●＋●＋×＋× ＝ 180° → 角ACB ＝ ●＋× ＝ 90°' }
    ]
  });

  L.push({
    id: 'f2', shrine: 2, title: '中心の 角と 円の上の 角', ans: [50, 1], unit: '°',
    q: '円O の 上に 点A・B・C が ある。角AOB ＝ 100° のとき、角ACB は 何度？',
    move: 'C は 円の上（A・B の 上がわ）を うごかせるよ。',
    view: [-6.6, -6.6, 6.6, 6.6], init: { th: 74 },
    build: function (s) {
      var g = { P: {} }, O = pt(0, 0), A = G.polar(O, 5, -140), B = G.polar(O, 5, -40), C = G.polar(O, 5, s.th);
      g.P.O = at(O, { f: 1, ld: 90 }); g.P.A = at(A, { f: 1 }); g.P.B = at(B, { f: 1 }); g.P.C = at(C, { d: 1 });
      g.circs = [{ c: 'O', r: 5 }];
      g.segs = [{ a: 'O', b: 'A' }, { a: 'O', b: 'B' }, { a: 'C', b: 'A' }, { a: 'C', b: 'B' }];
      g.angs = [{ at: 'O', a: 'A', b: 'B', text: '100°', r: 1.5 }, { at: 'C', a: 'A', b: 'B', text: '？', k: 'ask' }];
      return g;
    },
    handles: { C: function (s, p) {
      var a = G.angDeg(p, pt(0, 0)); if (a < -90) a += 360;
      s.th = G.clamp(a, -18, 198);
    } },
    givens: [
      { t: 'A・B・C は 円O の上（半径 5）', v: 15, f: function (g) { return dist(g.P.O, g.P.A) + dist(g.P.O, g.P.B) + dist(g.P.O, g.P.C); } },
      { t: '角AOB = 100°', v: 100, f: function (g) { return G.angle(g.P.A, g.P.O, g.P.B); } },
      { t: 'C は 弧AB の 長い ほう（直線AB について O と 同じ がわ）', v: 1, f: function (g) { var u = G.sub(g.P.B, g.P.A); return G.cross(u, G.sub(g.P.C, g.P.A)) * G.cross(u, G.sub(g.P.O, g.P.A)) > 0 ? 1 : 0; } }
    ],
    answer: function (g) { return G.angle(g.P.A, g.P.C, g.P.B); },
    hintLines: [['C', 'O']],
    hints: ['C と 中心O を むすぶ。二等辺三角形OCA・OCB が できる。', '円周角の定理（円周角は 同じ 弧の 中心角の 半分）', '角ACB ＝ 100 ÷ 2'],
    steps: [
      { lines: [['C', 'O']], text: 'C と 中心O を むすぶ。OA ＝ OB ＝ OC だから 二等辺三角形が 2つ。' },
      { lines: [['C', 'O'], ['O', 'A'], ['O', 'B']], text: '円周角の定理：円周角ACB は 中心角AOB の 半分。C が どこでも 同じ。' },
      { lines: [['C', 'A'], ['C', 'B']], text: '角ACB ＝ 100 ÷ 2 ＝ 50°' }
    ]
  });

  L.push({
    id: 'f3', shrine: 2, title: '台形の よこ線', ans: [5, 1], unit: '',
    q: '台形ABCD は AD と BC が 平行で、AD ＝ 3、BC ＝ 9。AE：EB ＝ 1：2 の 点E から BC に 平行な 線を ひき、CD と 交わる 点を F とする。EF の 長さは いくつ？',
    move: 'A を うごかすと 台形の 形が かわるよ（AD ＝ 3 の まま）。',
    view: [-3.4, -1.8, 11.4, 9.6], init: { x: 2, y: 6.6 },
    build: function (s) {
      var g = { P: {} }, B = pt(0, 0), C = pt(9, 0), A = pt(s.x, s.y), D = pt(s.x + 3, s.y);
      var E = G.add(A, G.mul(G.sub(B, A), 1 / 3));
      var F = G.meet(E, G.sub(C, B), D, G.sub(C, D));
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
    givens: [
      { t: 'AD = 3', v: 3, f: function (g) { return dist(g.P.A, g.P.D); } },
      { t: 'BC = 9', v: 9, f: function (g) { return dist(g.P.B, g.P.C); } },
      { t: 'AD と BC は 平行', v: 0, f: function (g) { return G.cross(G.sub(g.P.D, g.P.A), G.sub(g.P.C, g.P.B)); } },
      { t: 'AE：EB = 1：2', v: 0.5, f: function (g) { return dist(g.P.A, g.P.E) / dist(g.P.E, g.P.B); } },
      { t: 'E は AB の上・F は CD の上', v: 0, f: function (g) { return G.distLine(g.P.E, g.P.A, g.P.B) + G.distLine(g.P.F, g.P.C, g.P.D); } },
      { t: 'EF と BC は 平行', v: 0, f: function (g) { return G.cross(G.sub(g.P.F, g.P.E), G.sub(g.P.C, g.P.B)); } }
    ],
    answer: function (g) { return dist(g.P.E, g.P.F); },
    hintLines: [['A', 'C']],
    hints: ['対角線AC を ひくと、EF が 2つの 部分に 分かれる。', '相似（平行線と 辺の 比）', 'EF ＝ 9 × 1/3 ＋ 3 × 2/3'],
    steps: [
      { lines: [['A', 'C']], text: '対角線AC を ひく。EF と 交わる 点で EF を 2つに 分けて 考える。' },
      { lines: [['A', 'C'], ['A', 'B'], ['B', 'C']], text: '三角形ABC の 中：AE は AB の 1/3 だから、左の 部分 ＝ 9 × 1/3 ＝ 3' },
      { lines: [['A', 'C'], ['A', 'D'], ['C', 'D'], ['E', 'F']], text: '三角形ACD の 中：右の 部分 ＝ 3 × 2/3 ＝ 2。EF ＝ 3 ＋ 2 ＝ 5' }
    ]
  });

  L.push({
    id: 'f4', shrine: 2, title: '交わる 2本の 弦', ans: [6, 1], unit: '',
    q: '円の 中で 弦AB と 弦CD が 点P で 交わっている。PA ＝ 3、PB ＝ 8、PC ＝ 4 のとき、PD の 長さは いくつ？',
    move: 'C を うごかすと 円の 大きさが かわるよ（PC ＝ 4 の まま）。',
    view: [-2.2, -10, 13, 8], init: { th: 105 },
    build: function (s) {
      var g = { P: {} }, A = pt(0, 0), B = pt(11, 0), Pp = pt(3, 0), C = G.polar(Pp, 4, s.th);
      var O = G.circumcenter(A, B, C), R = dist(O, A);
      /* D：直線CP が 円と もう1回 交わる 点 */
      var D = G.lineCirc(C, G.sub(Pp, C), O, R)[1];
      g.P.A = at(A, { f: 1, ld: 180 }); g.P.B = at(B, { f: 1, ld: 0 }); g.P.P = at(Pp, { f: 1, ld: 300 });
      g.P.C = at(C, { d: 1 }); g.P.D = at(D);
      g.P.O = at(O, { hide: 1 });
      g.center = O;
      g.circs = [{ c: 'O', r: R }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'C', b: 'P' }, { a: 'P', b: 'D', k: 'ask' }];
      g.dims = [{ a: 'A', b: 'P', text: '3', side: 1 }, { a: 'P', b: 'B', text: '8', side: 1 }, { a: 'P', b: 'C', text: '4', side: -1 }, { a: 'P', b: 'D', text: '？', k: 'ask', side: -1 }];
      g.vals = { R: R };
      return g;
    },
    handles: { C: function (s, p) { s.th = G.clamp(G.angDeg(p, pt(3, 0)), 58, 138); } },
    givens: [
      { t: 'PA = 3', v: 3, f: function (g) { return dist(g.P.P, g.P.A); } },
      { t: 'PB = 8', v: 8, f: function (g) { return dist(g.P.P, g.P.B); } },
      { t: 'PC = 4', v: 4, f: function (g) { return dist(g.P.P, g.P.C); } },
      { t: 'A・B・C・D は 同じ 円の上', v: 0, f: function (g) { var R = g.vals.R, O = g.P.O; return Math.abs(dist(O, g.P.A) - R) + Math.abs(dist(O, g.P.B) - R) + Math.abs(dist(O, g.P.C) - R) + Math.abs(dist(O, g.P.D) - R); } },
      { t: 'P は 弦AB・弦CD の上', v: 0, f: function (g) { return G.distLine(g.P.P, g.P.A, g.P.B) + G.distLine(g.P.P, g.P.C, g.P.D); } },
      { t: 'D は C と ちがう 点（P の 反対がわ）', v: 1, f: function (g) { return G.dot(G.sub(g.P.C, g.P.P), G.sub(g.P.D, g.P.P)) < 0 ? 1 : 0; } }
    ],
    answer: function (g) { return dist(g.P.P, g.P.D); },
    hintLines: [['A', 'C'], ['B', 'D']],
    hints: ['A と C、B と D を むすぶ。三角形PAC と 三角形PDB を くらべよう。', '相似（同じ 弧の 円周角は 等しい → 三角形PAC ∽ 三角形PDB）', 'PA × PB ＝ PC × PD だから 3 × 8 ＝ 4 × PD'],
    steps: [
      { lines: [['A', 'C'], ['B', 'D']], text: 'A と C、B と D を むすぶ。三角形PAC と 三角形PDB が できる。' },
      { lines: [['A', 'C'], ['B', 'D'], ['A', 'P'], ['C', 'P'], ['P', 'D'], ['P', 'B']], marks: [{ at: 'A', a: 'P', b: 'C', text: '●' }, { at: 'D', a: 'P', b: 'B', text: '●' }], text: '同じ 弧の 円周角は 等しい（●）。向かい合う 角も 等しい → 2つの 三角形は 相似。' },
      { lines: [['P', 'D']], text: 'PA：PD ＝ PC：PB → 3 × 8 ＝ 4 × PD → PD ＝ 6' }
    ]
  });

  L.push({
    id: 'f5', shrine: 2, title: '三角形を つつむ 円', ans: [25, 8], unit: '',
    q: 'AB ＝ AC ＝ 5、BC ＝ 6 の 二等辺三角形ABC が 円O に ぴったり 入っている。円O の 半径は いくつ？（M は BC の まん中、AD は 直径）',
    move: 'A を うごかすと 三角形が 円の 中で まわるよ（形は そのまま）。',
    view: [-4.3, -4.3, 4.3, 4.3], init: { th: 0 },
    build: function (s) {
      var g = { P: {} }, B0 = pt(-3, 0), C0 = pt(3, 0), A0 = G.circCirc(B0, 5, C0, 5)[0];
      var O0 = G.circumcenter(A0, B0, C0), O = pt(0, 0);
      function tr(p) { return G.rot(G.sub(p, O0), O, s.th); }
      var A = tr(A0), B = tr(B0), C = tr(C0), R = dist(O, A);
      g.P.O = at(O, { f: 1, ld: s.th + 10 }); g.P.A = at(A, { d: 1 }); g.P.B = at(B); g.P.C = at(C);
      g.P.M = at(G.mid(B, C), { ld: s.th - 55 }); g.P.D = at(G.sub(G.mul(O, 2), A));
      g.circs = [{ c: 'O', r: R }];
      g.polys = [{ pts: ['A', 'B', 'C'] }];
      g.segs = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'A' }];
      g.dims = [{ a: 'A', b: 'B', text: '5', side: 1, t: 0.45 }, { a: 'A', b: 'C', text: '5', side: -1, t: 0.45 }, { a: 'B', b: 'C', text: '6', side: 1, t: 0.2 }];
      g.vals = { R: R };
      return g;
    },
    handles: { A: function (s, p) { s.th = G.angDeg(p, pt(0, 0)) - 90; } },
    givens: [
      { t: 'AB = 5', v: 5, f: function (g) { return dist(g.P.A, g.P.B); } },
      { t: 'AC = 5', v: 5, f: function (g) { return dist(g.P.A, g.P.C); } },
      { t: 'BC = 6', v: 6, f: function (g) { return dist(g.P.B, g.P.C); } },
      { t: 'A・B・C・D は 円O の上', v: 0, f: function (g) { var R = g.vals.R, O = g.P.O; return Math.abs(dist(O, g.P.A) - R) + Math.abs(dist(O, g.P.B) - R) + Math.abs(dist(O, g.P.C) - R) + Math.abs(dist(O, g.P.D) - R); } },
      { t: 'AD は 直径（O は AD の まん中）・M は BC の まん中', v: 0, f: function (g) { return dist(G.mid(g.P.A, g.P.D), g.P.O) + dist(G.mid(g.P.B, g.P.C), g.P.M); } }
    ],
    answer: function (g) { return dist(g.P.O, g.P.A); },
    hintLines: [['A', 'D'], ['B', 'D']],
    hints: ['直径AD を ひき、B と D を むすぶ。角ABD は 直径の 円周角。', '直径の 円周角は 90° ＋ 相似（三角形ABM ∽ 三角形ADB）', 'AM ＝ 4。AB × AB ＝ AM × AD だから 5 × 5 ＝ 4 × AD（半径は AD ÷ 2）'],
    steps: [
      { lines: [['A', 'D'], ['B', 'D']], rights: [{ at: 'B', a: 'A', b: 'D' }, { at: 'M', a: 'A', b: 'B' }], text: '直径AD を ひき、B と D を むすぶ。角ABD ＝ 90°（直径の 円周角）。AM も BC に 垂直で、三平方の定理から AM ＝ 4。' },
      { lines: [['A', 'D'], ['B', 'D'], ['A', 'B'], ['B', 'M']], rights: [{ at: 'B', a: 'A', b: 'D' }, { at: 'M', a: 'A', b: 'B' }], text: '三角形ABM と 三角形ADB は、角A が 共通で 直角が 1つずつ → 相似。' },
      { lines: [['A', 'D']], text: 'AB：AD ＝ AM：AB → 5 × 5 ＝ 4 × AD → AD ＝ 25/4。半径 ＝ 25/8' }
    ]
  });

  L.forEach(function (p, i) { p.index = i; p.no = (i % 5) + 1; });

  /* 今日の算額：日付（YYYY-MM-DD）から 0〜14。同じ 日付なら みんな 同じ */
  function dailyIndex(dateStr) {
    var h = 2166136261 >>> 0, s = 'sangaku:' + dateStr;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
    return (h >>> 0) % L.length;
  }
  function dateStr(d) {
    d = d || new Date();
    function z(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }

  var D = {
    shrines: SHRINES, problems: L, MAX_LINES: 3, PER_SHRINE: 5,
    byId: function (id) { for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; },
    ofShrine: function (k) { return L.filter(function (p) { return p.shrine === k; }); },
    newState: function (p) { return JSON.parse(JSON.stringify(p.init)); },
    starsFor: function (hints) { return hints <= 0 ? 3 : hints === 1 ? 2 : 1; },
    dailyIndex: dailyIndex, dateStr: dateStr
  };
  root.SangakuData = D;
  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
