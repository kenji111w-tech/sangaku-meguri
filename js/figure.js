/* キュッポの算額めぐり：図を かく（canvas）。問題の 座標（y 上向き）→ 画面の 座標 */
(function (root) {
  'use strict';
  var G = root.SangakuGeo;
  var C = { ink: '#2B2118', soft: '#6B5A48', ask: '#D6452B', aux: '#1F6FB8', glow: '#F5C21B', board: '#F6E3BC', fill: 'rgba(245,194,27,.20)', knob: '#F5C21B' };
  var FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","BIZ UDPGothic","Noto Sans JP","Noto Sans CJK JP","Yu Gothic UI","Meiryo",system-ui,sans-serif';

  /* 画面への 写し方。o = { zoom, panX, panY, pad } */
  function xf(view, w, h, o) {
    o = o || {};
    var pad = o.pad == null ? 22 : o.pad, top = o.top || 0, vw = view[2] - view[0], vh = view[3] - view[1];   // top ＝ 上に あけておく 高さ（かわる／かわらない の 札）
    var k0 = Math.min((w - pad * 2) / vw, (h - top - pad * 2) / vh), k = k0 * (o.zoom || 1);
    var cx = (view[0] + view[2]) / 2, cy = (view[1] + view[3]) / 2, px = o.panX || 0, py = o.panY || 0;
    return {
      k: k, k0: k0,
      toS: function (p) { return { x: (p.x - cx) * k + w / 2 + px, y: -(p.y - cy) * k + (h + top) / 2 + py }; },
      toW: function (x, y) { return { x: (x - w / 2 - px) / k + cx, y: -(y - (h + top) / 2 - py) / k + cy }; }
    };
  }

  function center(g) {
    if (g.center) return g.center;
    var sx = 0, sy = 0, n = 0;
    for (var k in g.P) { if (g.P[k].hide) continue; sx += g.P[k].x; sy += g.P[k].y; n++; }
    return { x: sx / (n || 1), y: sy / (n || 1) };
  }

  function halo(c, text, x, y, color, size, weight) {
    c.font = (weight || 800) + ' ' + size + 'px ' + FONT;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = Math.max(3, size * 0.32); c.strokeStyle = C.board;
    c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y);
  }

  function seg(c, a, b) { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }

  function rightMark(c, T, g, m, q, color) {
    var p = T.toS(g.P[m.at]), a = T.toS(g.P[m.a]), b = T.toS(g.P[m.b]);
    var u = G.unit(G.sub(a, p)), v = G.unit(G.sub(b, p));
    if (!isFinite(u.x + v.x)) return;
    c.strokeStyle = color; c.lineWidth = 1.5; c.setLineDash([]);
    c.beginPath(); c.moveTo(p.x + u.x * q, p.y + u.y * q); c.lineTo(p.x + (u.x + v.x) * q, p.y + (u.y + v.y) * q); c.lineTo(p.x + v.x * q, p.y + v.y * q); c.stroke();
  }

  function angleMark(c, T, g, m, f, drawArc) {
    var p = T.toS(g.P[m.at]), a = T.toS(g.P[m.a]), b = T.toS(g.P[m.b]);
    var a1 = Math.atan2(a.y - p.y, a.x - p.x), a2 = Math.atan2(b.y - p.y, b.x - p.x);
    var d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    var col = m.k === 'ask' ? C.ask : C.ink, r = (m.rpx || 20) * f;
    if (drawArc) { c.strokeStyle = col; c.lineWidth = 2 * f; c.setLineDash([]); c.beginPath(); c.arc(p.x, p.y, r, a1, a1 + d, d < 0); c.stroke(); }
    var mid = a1 + d / 2, tr = drawArc ? r + 15 * f : (m.tr || 19) * f;
    if (m.text) halo(c, m.text, p.x + Math.cos(mid) * tr, p.y + Math.sin(mid) * tr, col, (drawArc ? 15 : 13) * f, 900);
  }

  /* 図を かく。o = { zoom, panX, panY, aux:[[a,b]], hint:[[a,b]], hl:[[a,b]], rights, marks, sel, auxMode, mini, t, pulse, grab } */
  function draw(c, g, view, w, h, o) {
    o = o || {};
    var sc = o.scale || 1, T = xf(view, w, h, o), f = (o.mini ? 0.74 : 1) * sc, P = g.P, cen = center(g), cS = T.toS(cen), i, s, a, b;
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';

    (g.polys || []).forEach(function (pl) {
      c.beginPath();
      pl.pts.forEach(function (n, j) { var q = T.toS(P[n]); if (j) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
      c.closePath(); c.fillStyle = pl.fill || (pl.k === 'ask' ? 'rgba(214,69,43,.22)' : C.fill); c.fill();
    });

    (g.circs || []).forEach(function (ci) {
      var q = T.toS(P[ci.c]);
      c.beginPath(); c.arc(q.x, q.y, ci.r * T.k, 0, Math.PI * 2);
      if (ci.k === 'ask') { c.fillStyle = 'rgba(214,69,43,.10)'; c.fill(); }
      c.setLineDash([]); c.strokeStyle = ci.k === 'ask' ? C.ask : C.ink; c.lineWidth = (ci.k === 'thin' ? 1.5 : 2.6) * f; c.stroke();
    });

    (g.segs || []).forEach(function (sg) {
      a = T.toS(P[sg.a]); b = T.toS(P[sg.b]);
      c.setLineDash(sg.k === 'dash' ? [6 * f, 6 * f] : []);
      c.strokeStyle = sg.k === 'ask' ? C.ask : sg.k === 'dash' || sg.k === 'dim' ? C.soft : C.ink;
      c.lineWidth = (sg.k === 'thin' || sg.k === 'dash' || sg.k === 'dim' ? 1.5 : sg.k === 'ask' ? 3 : 2.6) * f;
      seg(c, a, b);
      if (sg.k === 'dim') {   // 長さを しめす 線：両はしに 小さな 横ぼう
        var u = G.unit(G.sub(b, a)), n = { x: -u.y * 6 * f, y: u.x * 6 * f };
        seg(c, G.add(a, n), G.sub(a, n)); seg(c, G.add(b, n), G.sub(b, n));
      }
    });
    c.setLineDash([]);

    (g.ticks || []).forEach(function (tk) {
      a = T.toS(P[tk.a]); b = T.toS(P[tk.b]);
      var m = G.mid(a, b), u = G.unit(G.sub(b, a)), n = { x: -u.y * 6 * f, y: u.x * 6 * f };
      c.strokeStyle = C.ink; c.lineWidth = 1.8 * f; seg(c, G.add(m, n), G.sub(m, n));
    });
    (g.pars || []).forEach(function (pr) {
      a = T.toS(P[pr.a]); b = T.toS(P[pr.b]);
      var pt_ = pr.t == null ? 0.36 : pr.t, m = { x: a.x + (b.x - a.x) * pt_, y: a.y + (b.y - a.y) * pt_ }, u = G.unit(G.sub(b, a)), n = { x: -u.y, y: u.x }, q = 6 * f;
      c.strokeStyle = C.ink; c.lineWidth = 1.8 * f;
      c.beginPath(); c.moveTo(m.x - u.x * q + n.x * q, m.y - u.y * q + n.y * q); c.lineTo(m.x, m.y); c.lineTo(m.x - u.x * q - n.x * q, m.y - u.y * q - n.y * q); c.stroke();
    });
    (g.rights || []).concat(o.rights || []).forEach(function (m) { rightMark(c, T, g, m, 9 * f, C.ink); });
    (g.angs || []).forEach(function (m) { angleMark(c, T, g, m, f, true); });

    /* ヒント①：ひくと よい 補助線が 光る */
    (o.hint || []).forEach(function (ln) {
      a = T.toS(P[ln[0]]); b = T.toS(P[ln[1]]);
      var al = o.pulse ? 0.55 + 0.35 * Math.sin((o.t || 0) / 260) : 0.8;
      c.strokeStyle = 'rgba(245,194,27,' + al.toFixed(2) + ')'; c.lineWidth = 11 * f; c.setLineDash([]); seg(c, a, b);
      c.strokeStyle = '#B88F0C'; c.lineWidth = 1.6 * f; c.setLineDash([3 * f, 7 * f]); seg(c, a, b); c.setLineDash([]);
    });
    /* 解き方の コマで 目立たせる 線 */
    (o.hl || []).forEach(function (ln) {
      a = T.toS(P[ln[0]]); b = T.toS(P[ln[1]]);
      c.strokeStyle = C.ask; c.lineWidth = 3.4 * f; seg(c, a, b);
    });
    /* 自分で ひいた 補助線 */
    (o.aux || []).forEach(function (ln) {
      a = T.toS(P[ln[0]]); b = T.toS(P[ln[1]]);
      c.strokeStyle = C.aux; c.lineWidth = 3 * f; c.setLineDash([9 * f, 6 * f]); seg(c, a, b); c.setLineDash([]);
    });
    (o.marks || []).forEach(function (m) { angleMark(c, T, g, m, f, false); });

    /* 長さの 数字（bare ＝ カードの 小さな 絵では 数字と 名前を かかない） */
    (o.bare ? [] : g.dims || []).forEach(function (dm) {
      a = T.toS(P[dm.a]); b = T.toS(P[dm.b]);
      var t = dm.t == null ? 0.5 : dm.t, m = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, u = G.unit(G.sub(b, a));
      if (!isFinite(u.x)) return;
      var n = { x: u.y, y: -u.x };      // 画面で a→b の 左がわ（問題の 座標で 左）
      var side = dm.side;
      if (!side) side = G.dot(n, G.sub(m, cS)) >= 0 ? 1 : -1;
      var off = (dm.off || (dm.k === 'ratio' ? 13 : 14)) * f * side;
      halo(c, dm.text, m.x + n.x * off, m.y + n.y * off, dm.k === 'ask' ? C.ask : dm.k === 'ratio' ? C.aux : C.ink, (dm.k === 'ratio' ? 15 : 16) * f, 900);
    });
    (g.texts || []).forEach(function (tx) { var q = T.toS(tx); halo(c, tx.text, q.x, q.y, C.soft, 13 * f, 800); });

    /* 点 と 名前 */
    for (var name in P) {
      s = P[name]; if (s.hide) continue;
      var q = T.toS(s), sel = o.sel === name;
      if (s.d && !o.mini) {
        var pr2 = o.pulse && !o.touched ? 2.5 * Math.sin((o.t || 0) / 300) : 0;
        c.beginPath(); c.arc(q.x, q.y, 17 * sc + pr2, 0, 7); c.fillStyle = o.grab === name ? 'rgba(245,194,27,.5)' : 'rgba(245,194,27,.28)'; c.fill();
        c.beginPath(); c.arc(q.x, q.y, 9.5 * sc, 0, 7); c.fillStyle = C.knob; c.fill(); c.lineWidth = 2.4 * sc; c.strokeStyle = C.ink; c.stroke();
        c.beginPath(); c.arc(q.x - 2.5 * sc, q.y - 2.5 * sc, 2.6 * sc, 0, 7); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
      } else {
        c.beginPath(); c.arc(q.x, q.y, (s.f ? 4.6 : 3.8) * f, 0, 7); c.fillStyle = s.f || o.mini ? C.ink : '#fff'; c.fill();
        c.lineWidth = 2 * f; c.strokeStyle = C.ink; c.stroke();
      }
      if (o.auxMode && s.tap !== 0) {
        c.beginPath(); c.arc(q.x, q.y, (sel ? 15 : 12.5) * sc, 0, 7); c.lineWidth = (sel ? 4 : 2) * sc; c.strokeStyle = C.aux; c.setLineDash(sel ? [] : [3, 4]); c.stroke(); c.setLineDash([]);
        if (sel) { c.fillStyle = 'rgba(31,111,184,.25)'; c.fill(); }
      }
    }
    for (name in P) {
      s = P[name]; if (s.hide || o.bare || s.lb === '') continue;
      q = T.toS(s);
      var dx, dy;
      if (s.ld != null) { var dd = G.dir(s.ld); dx = dd.x; dy = -dd.y; }
      else { var uu = G.sub(q, cS); if (G.len(uu) < 2) uu = { x: 0.6, y: -0.8 }; uu = G.unit(uu); dx = uu.x; dy = uu.y; }
      var rr = (s.d && !o.mini ? 24 : 15) * f;
      halo(c, s.lb || name, q.x + dx * rr, q.y + dy * rr, s.d && !o.mini ? '#7A5A00' : C.ink, 16 * f, 900);
    }
    c.restore();
    return T;
  }

  root.SangakuFig = { draw: draw, xf: xf, colors: C, font: FONT };
})(window);
