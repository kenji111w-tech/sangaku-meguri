// node tools/check_math.js … ぜんぶの 問題の 検算（はじめの 図＋ランダムに 動かした 図）と、点が 板の 外に 出ないか・お手本アニメの 図が 作れるかの 確かめ
const G = require('../js/geo.js'), D = require('../js/problems.js');
let bad = 0, seed = 12345;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function extent(g, ext) {
  for (const n in g.P) { const q = g.P[n]; if (!isFinite(q.x + q.y)) { bad++; console.log('NaN', n); } ext = [Math.min(ext[0], q.x), Math.min(ext[1], q.y), Math.max(ext[2], q.x), Math.max(ext[3], q.y)]; }
  for (const c of g.circs || []) { const q = g.P[c.c]; ext = [Math.min(ext[0], q.x - c.r), Math.min(ext[1], q.y - c.r), Math.max(ext[2], q.x + c.r), Math.max(ext[3], q.y + c.r)]; }
  return ext;
}
for (const p of D.problems) {
  const want = p.ans[0] / p.ans[1];
  let worst = 0, ext = [1e9, 1e9, -1e9, -1e9];
  const s = D.newState(p), names = Object.keys(p.handles), g0 = p.build(D.newState(p));
  for (let k = 0; k < 400; k++) {
    if (k && names.length) p.handles[names[k % names.length]](s, { x: p.view[0] + rnd() * (p.view[2] - p.view[0]), y: p.view[1] + rnd() * (p.view[3] - p.view[1]) });
    const g = p.build(s);
    worst = Math.max(worst, Math.abs(p.answer(g) - want));
    for (const gv of p.givens) { const e = Math.abs(gv.f(g) - gv.v); if (!(e < 1e-6)) { bad++; console.log('NG', p.id, gv.t, gv.f(g), JSON.stringify(s)); } }
    for (const wt of p.watch) if (wt.same && Math.abs(wt.f(g) - wt.f(g0)) > 1e-6) { bad++; console.log('NG watch', p.id, wt.t); }
    ext = extent(g, ext);
    for (const pr of p.hintLines.concat(...p.steps.map(s => s.lines))) if (!g.P[pr[0]] || !g.P[pr[1]]) { bad++; console.log('no point', p.id, pr); }
  }
  const v = p.view, out = ext[0] < v[0] || ext[1] < v[1] || ext[2] > v[2] || ext[3] > v[3];
  if (!(worst < 1e-6)) bad++;
  if (out) bad++;
  if (p.movable && !p.watch.some(w => w.same)) { bad++; console.log('NG no watch', p.id); }
  console.log(p.id, p.level, p.movable ? '動く' : '固定', 'ans', p.ans.join('/'), 'err', worst.toExponential(1), worst < 1e-6 ? 'OK' : 'NG', 'extent', ext.map(x => x.toFixed(1)).join(','), out ? 'OUT of view ' + v : '');
}
for (const id in D.intro) {
  const it = D.intro[id]; let ext = [1e9, 1e9, -1e9, -1e9], T = 0;
  for (const sc of it.scenes) { T += sc.d; for (const u of [0, 0.5, 1]) { const b = sc.b || sc.a, s = {}; for (const k in sc.a) s[k] = sc.a[k] + (b[k] - sc.a[k]) * u; const g = it.build(s); ext = extent(g, ext);
    for (const wt of it.watch) wt.f(g);
    for (const pr of (sc.aux || []).concat(sc.hl || [])) if (!g.P[pr[0]] || !g.P[pr[1]]) { bad++; console.log('no point', id, pr); }
    if (sc.finger && !g.P[sc.finger]) { bad++; console.log('no finger', id); } } }
  const v = it.view, out = ext[0] < v[0] || ext[1] < v[1] || ext[2] > v[2] || ext[3] > v[3];
  if (out || T < 15 || T > 30) bad++;
  console.log('お手本', id, T + '秒', 'extent', ext.map(x => x.toFixed(1)).join(','), out ? 'OUT ' + v : '');
}
console.log(bad ? 'NG ' + bad : 'ぜんぶ OK');
process.exit(bad ? 1 : 0);
