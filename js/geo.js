/* キュッポの算額めぐり：図形の計算の部品（座標は 問題の長さ そのまま・y は上向き） */
(function (root) {
  'use strict';
  var G = {};
  G.pt = function (x, y) { return { x: x, y: y }; };
  G.add = function (a, b) { return { x: a.x + b.x, y: a.y + b.y }; };
  G.sub = function (a, b) { return { x: a.x - b.x, y: a.y - b.y }; };
  G.mul = function (a, k) { return { x: a.x * k, y: a.y * k }; };
  G.dot = function (a, b) { return a.x * b.x + a.y * b.y; };
  G.cross = function (a, b) { return a.x * b.y - a.y * b.x; };
  G.len = function (a) { return Math.hypot(a.x, a.y); };
  G.dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  G.mid = function (a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  G.unit = function (a) { var l = G.len(a) || 1; return { x: a.x / l, y: a.y / l }; };
  G.perp = function (a) { return { x: -a.y, y: a.x }; };            // 左へ 90°
  G.dir = function (deg) { var r = deg * Math.PI / 180; return { x: Math.cos(r), y: Math.sin(r) }; };
  G.polar = function (c, r, deg) { var d = G.dir(deg); return { x: c.x + r * d.x, y: c.y + r * d.y }; };
  G.rot = function (p, c, deg) {
    var r = deg * Math.PI / 180, s = Math.sin(r), k = Math.cos(r), dx = p.x - c.x, dy = p.y - c.y;
    return { x: c.x + dx * k - dy * s, y: c.y + dx * s + dy * k };
  };
  G.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  G.angDeg = function (p, c) { return Math.atan2(p.y - c.y, p.x - c.x) * 180 / Math.PI; };
  /* 三角形の面積（座標から） */
  G.area = function (a, b, c) { return Math.abs(G.cross(G.sub(b, a), G.sub(c, a))) / 2; };
  /* 点 p から 直線 ab に おろした 垂線の足 */
  G.foot = function (p, a, b) {
    var d = G.sub(b, a), t = G.dot(G.sub(p, a), d) / G.dot(d, d);
    return { x: a.x + d.x * t, y: a.y + d.y * t };
  };
  G.distLine = function (p, a, b) { return Math.abs(G.cross(G.sub(b, a), G.sub(p, a))) / G.dist(a, b); };
  /* 直線 (a, a+u) と (b, b+v) の 交点 */
  G.meet = function (a, u, b, v) {
    var den = G.cross(u, v); if (Math.abs(den) < 1e-12) return null;
    var t = G.cross(G.sub(b, a), v) / den;
    return { x: a.x + u.x * t, y: a.y + u.y * t };
  };
  /* 2つの円の交点（c1 から c2 を見て 左がわ が [0]） */
  G.circCirc = function (c1, r1, c2, r2) {
    var d = G.dist(c1, c2); if (d < 1e-12 || d > r1 + r2 + 1e-9 || d < Math.abs(r1 - r2) - 1e-9) return null;
    var a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
    var u = G.unit(G.sub(c2, c1)), m = G.add(c1, G.mul(u, a)), n = G.perp(u);
    return [G.add(m, G.mul(n, h)), G.sub(m, G.mul(n, h))];
  };
  /* 直線 (p, p+u) と 円の交点（u の向きに 小さい順） */
  G.lineCirc = function (p, u, c, r) {
    var w = G.unit(u), f = G.sub(p, c), b = G.dot(f, w), q = G.dot(f, f) - r * r, D = b * b - q;
    if (D < 0) return null;
    var s = Math.sqrt(D);
    return [G.add(p, G.mul(w, -b - s)), G.add(p, G.mul(w, -b + s))];
  };
  /* 外心（2辺の 垂直二等分線の 交点） */
  G.circumcenter = function (a, b, c) {
    return G.meet(G.mid(a, b), G.perp(G.sub(b, a)), G.mid(a, c), G.perp(G.sub(c, a)));
  };
  /* 角 a-c-b の大きさ（度・0〜180） */
  G.angle = function (a, c, b) {
    var u = G.sub(a, c), v = G.sub(b, c);
    return Math.atan2(Math.abs(G.cross(u, v)), G.dot(u, v)) * 180 / Math.PI;
  };
  /* f(x)=0 を 二分法で（f は lo で負・hi で正） */
  G.bisect = function (f, lo, hi) {
    for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
    return (lo + hi) / 2;
  };
  /* 1つの数 t（lo〜hi）で 動く点 pos(t) が、指の位置 p に いちばん近くなる t */
  G.nearest1 = function (pos, lo, hi, p) {
    var N = 120, best = lo, bd = Infinity, i, t, d;
    for (i = 0; i <= N; i++) { t = lo + (hi - lo) * i / N; d = G.dist(pos(t), p); if (d < bd) { bd = d; best = t; } }
    var a = Math.max(lo, best - (hi - lo) / N), b = Math.min(hi, best + (hi - lo) / N);
    for (i = 0; i < 40; i++) {
      var m1 = a + (b - a) / 3, m2 = b - (b - a) / 3;
      if (G.dist(pos(m1), p) < G.dist(pos(m2), p)) b = m2; else a = m1;
    }
    return (a + b) / 2;
  };
  /* ---------- 答え：整数・分数・√ の 入った 数。ぜんぶ「(p/q)×√r」の 形（r は これ以上 外に 出せない 数）に そろえて くらべる ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  /* [p, q, r] を そろえる：√ の 中の 平方数を 外に 出し、約分する。0 は [0,1,1] */
  G.norm = function (a) {
    if (!a) return null;
    var p = a[0], q = a[1] == null ? 1 : a[1], r = a[2] == null ? 1 : a[2];
    if (!q || q < 0 || r < 0 || !isFinite(p + q + r)) return null;
    if (p === 0 || r === 0) return [0, 1, 1];
    for (var f = 2; f * f <= r; f++) while (r % (f * f) === 0) { r /= f * f; p *= f; }
    var g = gcd(p, q);
    return [p / g, q / g, r];
  };
  /* 文字 → [p, q, r]。形：12 ／ 9/4 ／ 3√2 ／ √3/2 ／ 2√3/3 ／ 6/√2（分母の √ も よい）。root が 偽なら √ は だめ。だめなら null */
  G.parseAnswer = function (s, root) {
    var m = /^(\d{1,6})?(?:√(\d{1,4}))?(?:\/(\d{1,6})?(?:√(\d{1,4}))?)?$/.exec(String(s).trim());
    if (!m || (m[1] == null && m[2] == null)) return null;
    var hasDen = String(s).indexOf('/') >= 0;
    if (hasDen && m[3] == null && m[4] == null) return null;
    if (!root && (m[2] != null || m[4] != null)) return null;
    var a1 = m[1] == null ? 1 : parseInt(m[1], 10), b1 = m[2] == null ? 1 : parseInt(m[2], 10);
    var a2 = m[3] == null ? 1 : parseInt(m[3], 10), b2 = m[4] == null ? 1 : parseInt(m[4], 10);
    if (!a2 || !b2) return null;                       // 0 で わる のは だめ
    /* a1√b1 ÷ (a2√b2) ＝ a1√(b1×b2) ÷ (a2×b2) */
    return G.norm([a1, a2 * b2, b1 * b2]);
  };
  G.sameAnswer = function (a, b) { a = G.norm(a); b = G.norm(b); return !!a && !!b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; };
  G.sameFraction = G.sameAnswer;                        // 前の 名前（約分していなくても 同じ値なら 正解）
  G.ansValue = function (a) { a = G.norm(a); return a[0] / a[1] * Math.sqrt(a[2]); };
  /* いちばん すっきりした 書き方：3√2・√3/2・48/5・12 */
  G.ansText = function (a) {
    a = G.norm(a);
    if (a[2] === 1) return a[1] === 1 ? String(a[0]) : a[0] + '/' + a[1];
    return (a[0] === 1 ? '' : a[0]) + '√' + a[2] + (a[1] === 1 ? '' : '/' + a[1]);
  };
  root.SangakuGeo = G;
  if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
