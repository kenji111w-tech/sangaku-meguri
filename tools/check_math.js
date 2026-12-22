// node tools/check_math.js … 15問の 検算（はじめの 図＋ランダムに 動かした 図）と、点が 画面の 外に 出ないかの 確かめ
const G = require('../js/geo.js'), D = require('../js/problems.js');
let bad = 0, seed = 12345;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
for (const p of D.problems) {
  const want = p.ans[0] / p.ans[1];
  let worst = 0, ext = [1e9, 1e9, -1e9, -1e9];
  const s = D.newState(p);
  for (let k = 0; k < 400; k++) {
    if (k) { const names = Object.keys(p.handles); const h = names[k % names.length];
      p.handles[h](s, { x: p.view[0] + rnd() * (p.view[2] - p.view[0]), y: p.view[1] + rnd() * (p.view[3] - p.view[1]) }); }
    const g = p.build(s);
    const a = p.answer(g); worst = Math.max(worst, Math.abs(a - want));
    for (const gv of p.givens) { const e = Math.abs(gv.f(g) - gv.v); if (!(e < 1e-6)) { bad++; console.log('NG', p.id, gv.t, gv.f(g), JSON.stringify(s)); } }
    for (const n in g.P) { const q = g.P[n]; if (!isFinite(q.x + q.y)) { bad++; console.log('NaN', p.id, n); }
      ext = [Math.min(ext[0], q.x), Math.min(ext[1], q.y), Math.max(ext[2], q.x), Math.max(ext[3], q.y)]; }
    for (const c of g.circs || []) { const q = g.P[c.c]; ext = [Math.min(ext[0], q.x - c.r), Math.min(ext[1], q.y - c.r), Math.max(ext[2], q.x + c.r), Math.max(ext[3], q.y + c.r)]; }
    for (const pr of p.hintLines.concat(...p.steps.map(s => s.lines))) if (!g.P[pr[0]] || !g.P[pr[1]]) { bad++; console.log('no point', p.id, pr); }
  }
  const v = p.view, out = ext[0] < v[0] || ext[1] < v[1] || ext[2] > v[2] || ext[3] > v[3];
  if (!(worst < 1e-6)) { bad++; }
  if (out) bad++;
  console.log(p.id, 'ans', p.ans.join('/'), 'err', worst.toExponential(1), worst < 1e-6 ? 'OK' : 'NG', 'extent', ext.map(x => x.toFixed(1)).join(','), out ? 'OUT of view ' + v : '');
}
console.log(bad ? 'NG ' + bad : 'ぜんぶ OK');
process.exit(bad ? 1 : 0);
