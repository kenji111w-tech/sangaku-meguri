/* キュッポの算額めぐり：音（ぜんぶ WebAudio の 合成。音の ファイル・よその 曲は 使わない。ふしと 和音は 工房の オリジナル）
   - BGM：約1分で つなぎ目なく ループ。和風の 合成音（琴・三味線・笛・鈴・太鼓）と 五音音階（陽音階・都節）
   - 場面：map（タイトル・道のり・神社）／think（問題）／intro（お手本）。第2部は 調と 楽器を かえた 2 つき
   - 最初の タップまで 鳴らさない・タブが 見えない 間は 止める・切りかえは クロスフェード */
(function (root) {
  'use strict';
  var AC = root.AudioContext || root.webkitAudioContext;
  var ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
  var started = false, musicOn = true, sfxOn = true, scene = 'map', cur = null, timer = 0;
  var FADE = 0.7, MUSIC_VOL = 0.30, SFX_VOL = 0.5, MAX_MUSIC = 26, MAX_SFX = 10;
  var voices = { m: [], s: [] }, log = [], jlog = [], lastSfx = {}, lastSfxAt = 0, duckT = 0;

  /* ---------- 音階 ---------- */
  var YO = [0, 2, 5, 7, 9], MIYAKO = [0, 1, 5, 7, 8];          // 陽音階／都節
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function deg(base, scale, d) { var o = Math.floor(d / 5), i = ((d % 5) + 5) % 5; return hz(base + 12 * o + scale[i]); }

  /* ---------- 楽器（t から 鳴る 1音。dest は つなぐ 先） ---------- */
  function room(kind, t, len) {            // 同時に 鳴る 数を かぎる
    var a = voices[kind], now = ctx.currentTime, i;
    for (i = a.length - 1; i >= 0; i--) if (a[i] < now) a.splice(i, 1);
    if (a.length >= (kind === 'm' ? MAX_MUSIC : MAX_SFX)) return false;
    a.push(t + len); return true;
  }
  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function osc(type, f, t, stop, dest) { var o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(dest); o.start(t); o.stop(stop); return o; }
  function noise(t, len, dest) { var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.connect(dest); s.start(t); s.stop(t + len); return s; }
  var INST = {
    koto: function (dest, t, f, dur, v) {            // 琴：はじいて すっと きえる
      var g = ctx.createGain(), lp = ctx.createBiquadFilter(), len = Math.max(1.1, Math.min(2.2, dur + 0.9));
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 6), t); lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.6), t + 0.35);
      env(g, t, 0.004, v, len); lp.connect(g); g.connect(dest);
      var o = osc('triangle', f * 1.012, t, t + len + 0.05, lp); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
      var g2 = ctx.createGain(); g2.gain.value = 0.28; g2.connect(lp); osc('sawtooth', f, t, t + len + 0.05, g2);
      return len;
    },
    shami: function (dest, t, f, dur, v) {           // 三味線：かわいた みじかい 音
      var g = ctx.createGain(), bp = ctx.createBiquadFilter(), len = 0.42;
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(Math.min(6000, f * 2.4), t); bp.Q.value = 1.4;
      env(g, t, 0.003, v * 1.5, len); bp.connect(g); g.connect(dest);
      osc('sawtooth', f, t, t + len + 0.05, bp);
      var ng = ctx.createGain(); env(ng, t, 0.001, v * 0.5, 0.03); ng.connect(dest); noise(t, 0.04, ng);
      return len;
    },
    fue: function (dest, t, f, dur, v) {             // 笛：やわらかく のびる（ゆれ つき）
      var g = ctx.createGain(), len = Math.max(0.25, dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.07); g.gain.setValueAtTime(v, t + Math.max(0.08, len - 0.12)); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.1);
      g.connect(dest);
      var o = osc('sine', f, t, t + len + 0.15, g), lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + 0.3);
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + len + 0.15);
      var g2 = ctx.createGain(); g2.gain.value = 0.16; g2.connect(g); osc('triangle', f * 2, t, t + len + 0.15, g2);
      return len + 0.15;
    },
    suzu: function (dest, t, f, dur, v) {            // 鈴
      var g = ctx.createGain(), len = 0.7; env(g, t, 0.002, v, len); g.connect(dest);
      [1, 2.76, 5.4].forEach(function (k, i) { var gg = ctx.createGain(); gg.gain.value = [1, 0.5, 0.25][i]; gg.connect(g); osc('sine', f * k, t, t + len + 0.05, gg); });
      return len;
    },
    taiko: function (dest, t, f, dur, v) {           // 太鼓
      var g = ctx.createGain(), len = 0.34; env(g, t, 0.003, v, len); g.connect(dest);
      var o = osc('sine', f * 2.2, t, t + len + 0.05, g); o.frequency.exponentialRampToValueAtTime(f, t + 0.16);
      var ng = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; env(ng, t, 0.001, v * 0.5, 0.06); lp.connect(ng); ng.connect(dest); noise(t, 0.07, lp);
      return len;
    },
    ki: function (dest, t, f, dur, v) {              // 拍子木（こつ）
      var g = ctx.createGain(), bp = ctx.createBiquadFilter(), len = 0.05; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 6;
      env(g, t, 0.001, v, len); bp.connect(g); g.connect(dest); osc('square', f, t, t + len + 0.02, bp);
      return len;
    },
    pad: function (dest, t, f, dur, v) {             // ひくい のばし（空気）
      var g = ctx.createGain(), len = Math.max(1, dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.9); g.gain.setValueAtTime(v, t + Math.max(1, len - 0.9)); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.6);
      g.connect(dest); osc('sine', f, t, t + len + 0.7, g);
      return len + 0.7;
    },
    blip: function (dest, t, f, dur, v, f2) {        // 効果音の もと：みじかい 音（f → f2 に すべる）
      var g = ctx.createGain(), len = Math.max(0.03, dur); env(g, t, 0.004, v, len); g.connect(dest);
      var o = osc('sine', f, t, t + len + 0.03, g); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
      return len;
    },
    swish: function (dest, t, f, dur, v, f2) {       // しゅっ
      var g = ctx.createGain(), bp = ctx.createBiquadFilter(), len = dur; bp.type = 'bandpass'; bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(f, t); bp.frequency.exponentialRampToValueAtTime(f2 || f, t + len);
      env(g, t, 0.01, v, len); bp.connect(g); g.connect(dest); noise(t, Math.min(0.24, len + 0.02), bp);
      return len;
    }
  };

  /* ---------- 曲（イベントの ならび を 作る）。[はじまりの 拍, 長さ, 音階の 何番目] ---------- */
  function phr(list, off, out, inst, v, base, scale, spb, shift) {
    list.forEach(function (n) { out.push({ t: (off + n[0]) * spb, d: n[1] * spb, f: deg(base, scale, n[2] + (shift || 0)), i: inst, v: v }); });
  }
  var MAP = {
    A: [[0, 2, 3], [2, 1, 4], [3, 1, 5], [4, 3, 4], [8, 1.5, 3], [9.5, 0.5, 2], [10, 2, 3], [12, 3, 1]],
    B: [[0, 1.5, 5], [1.5, 0.5, 6], [2, 2, 5], [4, 1, 4], [5, 1, 3], [6, 2, 4], [8, 2, 3], [10, 1, 2], [11, 1, 1], [12, 4, 0]],
    C: [[0, 2, 2], [2, 2, 3], [4, 1, 5], [5, 1, 4], [6, 2, 3], [8, 1, 2], [9, 1, 3], [10, 2, 4], [12, 3, 3]],
    D: [[0, 3, 6], [3, 1, 5], [4, 2, 4], [6, 2, 5], [8, 1, 4], [9, 1, 3], [10, 1, 2], [11, 1, 1], [12, 4, 0]],
    roots: [0, 0, 3, 0, 2, 0, 3, 0, 2, 3, 0, 3, 2, 0, 3, 0]
  };
  function buildMap(v2) {                 // ゆったり：神社を めぐる（64拍・64bpm ＝ 60秒）。v2：1 ＝ 第2部、2 ＝ 第3部
    var v3 = v2 === 2, spb = 60 / 64, ev = [], base = v3 ? 60 : v2 ? 65 : 62, lead = v3 ? 'shami' : v2 ? 'koto' : 'fue', lv = v3 ? 0.3 : v2 ? 0.36 : 0.15, b;
    ['A', 'B', 'C', 'D'].forEach(function (k, i) { phr(MAP[k], i * 16, ev, lead, lv, base, YO, spb, v2 ? 5 : 0); });
    if (v2) { phr(MAP.B, 16, ev, 'fue', 0.1, base, YO, spb); phr(MAP.D, 48, ev, 'fue', 0.1, base, YO, spb); }
    if (v3) {                             // 第3部：笛が 高く 重なり、太鼓が きざむ（少し カッコよく）
      phr(MAP.A, 0, ev, 'fue', 0.09, base + 12, YO, spb); phr(MAP.C, 32, ev, 'fue', 0.09, base + 12, YO, spb);
      for (b = 0; b < 64; b += 2) ev.push({ t: b * spb, d: 1, f: b % 8 === 0 ? 58 : 70, i: 'taiko', v: b % 8 === 0 ? 0.2 : 0.07 });
      for (b = 1; b < 64; b += 2) ev.push({ t: b * spb, d: 1, f: 1500, i: 'ki', v: 0.03 });
    }
    for (b = 0; b < 16; b++) {            // 琴の 分散和音
      var r = MAP.roots[b] - 5;
      [[0, r], [1, r + 3], [2, r + 5], [2.5, r + 3], [3, r + 2]].forEach(function (a, j) { if (v2 || j !== 3) ev.push({ t: (b * 4 + a[0]) * spb, d: spb, f: deg(base, YO, a[1]), i: 'koto', v: 0.13 }); });
    }
    for (b = 0; b < 8; b++) ev.push({ t: b * 8 * spb, d: 8 * spb, f: deg(base - 24, YO, MAP.roots[b * 2] === 3 ? 3 : 0), i: 'pad', v: 0.06 });
    for (b = 0; b < 64; b += (v2 ? 16 : 32)) ev.push({ t: b * spb, d: 1, f: 1760, i: 'suzu', v: 0.05 });
    return { ev: ev, len: 64 * spb, vol: 1 };
  }
  var THINK = [
    [[0, 3, 5], [4, 2, 6], [7, 1, 5], [8, 4, 3], [14, 2, 4]],
    [[0, 2, 3], [2, 2, 2], [5, 3, 1], [9, 1, 0], [10, 4, 0]],
    [[0, 3, 7], [4, 1, 6], [5, 3, 5], [9, 1, 6], [10, 2, 5], [13, 3, 3]],
    [[0, 2, 2], [3, 1, 3], [4, 4, 1], [9, 1, 1], [10, 6, 0]]
  ];
  function buildThink(v2) {               // しずかで 少し はりつめた：考える じゃまを しない（64拍・64bpm ＝ 60秒）
    var v3 = v2 === 2, spb = 60 / 64, ev = [], base = v3 ? 52 : v2 ? 55 : 57, b;
    THINK.forEach(function (p, i) { phr(p, i * 16, ev, v2 && i % 2 ? 'shami' : 'koto', v2 && i % 2 ? 0.13 : 0.24, base, MIYAKO, spb); });
    for (b = 0; b < 4; b++) {
      ev.push({ t: b * 16 * spb, d: 16 * spb, f: hz(base - 24), i: 'pad', v: 0.05 });
      ev.push({ t: b * 16 * spb, d: 16 * spb, f: hz(base - 17), i: 'pad', v: 0.025 });
    }
    for (b = 0; b < 8; b++) { ev.push({ t: b * 8 * spb, d: 1, f: 52, i: 'taiko', v: 0.07 }); ev.push({ t: (b * 8 + 6) * spb, d: 1, f: 52, i: 'taiko', v: 0.035 }); }
    if (v2) for (b = 0; b < 4; b++) ev.push({ t: (b * 16 + 12) * spb, d: 1, f: 2093, i: 'suzu', v: 0.03 });
    if (v3) for (b = 0; b < 16; b++) ev.push({ t: (b * 4 + 2) * spb, d: 1, f: 1300, i: 'ki', v: 0.02 });      // 第3部：とおくで 拍子木
    return { ev: ev, len: 64 * spb, vol: 0.62 };
  }
  var INTRO = {
    A: [[0, 1, 0], [1, 1, 2], [2, 1, 3], [3, 1, 4], [4, 2, 5], [6, 1, 4], [7, 1, 3], [8, 1, 4], [9, 1, 5], [10, 2, 6], [12, 2, 5], [14, 2, 3]],
    B: [[0, 1, 5], [1, 0.5, 6], [1.5, 0.5, 5], [2, 2, 4], [4, 1, 3], [5, 1, 4], [6, 2, 5], [8, 1, 3], [9, 1, 2], [10, 1, 3], [11, 1, 1], [12, 4, 0]],
    C: [[0, 2, 7], [2, 1, 6], [3, 1, 5], [4, 2, 6], [6, 2, 4], [8, 1, 5], [9, 1, 4], [10, 1, 3], [11, 1, 2], [12, 3, 3]],
    D: [[0, 1, 2], [1, 1, 3], [2, 2, 5], [4, 1, 3], [5, 1, 4], [6, 2, 6], [8, 2, 5], [10, 1, 4], [11, 1, 3], [12, 2, 2], [14, 2, 1]],
    roots: [0, 3, 0, 2]
  };
  function buildIntro(v2) {               // かろやか：「なるほど」（96拍・96bpm ＝ 60秒）
    var v3 = v2 === 2, spb = 60 / 96, ev = [], base = v3 ? 58 : v2 ? 63 : 60, b;
    ['A', 'B', 'A', 'C', 'D', 'B'].forEach(function (k, i) {
      phr(INTRO[k], i * 16, ev, 'shami', 0.26, base, YO, spb);
      if (v2 || i >= 3) phr(INTRO[k], i * 16, ev, 'fue', 0.07, base + 12, YO, spb);
    });
    for (b = 0; b < 24; b++) {
      var r = INTRO.roots[b % 4] - 5;
      [[0.5, r + 3], [1.5, r + 5], [2.5, r + 3], [3.5, r + 5]].forEach(function (a) { ev.push({ t: (b * 4 + a[0]) * spb, d: spb, f: deg(base, YO, a[1]), i: 'koto', v: 0.17 }); });
      ev.push({ t: b * 4 * spb, d: spb, f: deg(base, YO, r), i: 'koto', v: 0.24 });
      ev.push({ t: (b * 4 + 1) * spb, d: 1, f: 1500, i: 'ki', v: 0.035 }); ev.push({ t: (b * 4 + 3) * spb, d: 1, f: 1500, i: 'ki', v: 0.035 });
    }
    for (b = 0; b < 96; b += 16) ev.push({ t: b * spb, d: 1, f: 1976, i: 'suzu', v: 0.05 });
    if (v3) for (b = 0; b < 96; b += 4) ev.push({ t: b * spb, d: 1, f: 60, i: 'taiko', v: b % 16 === 0 ? 0.16 : 0.07 });      // 第3部：太鼓が 入る
    return { ev: ev, len: 96 * spb, vol: 1 };
  }
  var BUILD = { map: function () { return buildMap(0); }, map2: function () { return buildMap(1); }, think: function () { return buildThink(0); }, think2: function () { return buildThink(1); }, intro: function () { return buildIntro(0); }, intro2: function () { return buildIntro(1); },
    map3: function () { return buildMap(2); }, think3: function () { return buildThink(2); }, intro3: function () { return buildIntro(2); } };
  var TRACKS = {};
  function track(id) {
    if (!TRACKS[id]) { var t = BUILD[id](); t.ev.sort(function (a, b) { return a.t - b.t; }); t.id = id; TRACKS[id] = t; }
    return TRACKS[id];
  }

  /* ---------- 曲を 鳴らす（少し 先までを こまめに 予約 → ループの つなぎ目が 出ない） ---------- */
  function startTrack(id) {
    var tr = track(id), g = ctx.createGain(), now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(tr.vol, now + FADE); g.connect(musicBus);
    return { id: id, tr: tr, g: g, t0: now + 0.08, idx: 0, loop: 0, dead: false };
  }
  function stopTrack(p) {
    if (!p || p.dead) return; p.dead = true;
    var now = ctx.currentTime;
    try { p.g.gain.cancelScheduledValues(now); p.g.gain.setValueAtTime(Math.max(0.0001, p.g.gain.value || p.tr.vol), now); p.g.gain.linearRampToValueAtTime(0.0001, now + FADE); } catch (e) {}
    setTimeout(function () { try { p.g.disconnect(); } catch (e) {} }, (FADE + 2.6) * 1000);
  }
  function pump() {
    if (!ctx || !cur || cur.dead || ctx.state !== 'running') return;
    var horizon = ctx.currentTime + 0.45, ev = cur.tr.ev, n = 0;
    while (n++ < 60) {
      var e = ev[cur.idx], at = cur.t0 + cur.loop * cur.tr.len + e.t;
      if (at > horizon) break;
      if (at >= ctx.currentTime - 0.02 && room('m', at, 0.5)) { try { INST[e.i](cur.g, Math.max(at, ctx.currentTime), e.f, e.d, e.v); } catch (er) {} }
      cur.idx++; if (cur.idx >= ev.length) { cur.idx = 0; cur.loop++; }
    }
  }
  function apply() {                       // いまの 設定と 場面に 合わせる
    if (!ctx || !started) return;
    var want = musicOn && !document.hidden ? scene : null;
    if (cur && (!want || cur.id !== want)) { stopTrack(cur); cur = null; }
    if (want && !cur && ctx.state === 'running') { cur = startTrack(want); pump(); }
  }

  /* ---------- はじめる（最初の タップで）・止める（タブが 見えない 間） ---------- */
  function boot() {
    if (!AC) return;
    if (!ctx) {
      try { ctx = new AC(); } catch (e) { ctx = null; return; }
      master = ctx.createDynamicsCompressor ? ctx.createDynamicsCompressor() : ctx.createGain();
      master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = MUSIC_VOL; musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.gain.value = SFX_VOL; sfxBus.connect(master);
      var len = Math.floor(ctx.sampleRate * 0.25); noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0), s = 1234567; for (var i = 0; i < len; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; }
      timer = setInterval(pump, 110);
    }
    started = true;
    var go = function () { try { var b = ctx.createBufferSource(); b.buffer = noiseBuf; var z = ctx.createGain(); z.gain.value = 0; b.connect(z); z.connect(ctx.destination); b.start(0); b.stop(ctx.currentTime + 0.02); } catch (e) {} apply(); };   // iPhone：タップの 中で 無音を 1回 鳴らす
    if (ctx.state !== 'running' && ctx.resume) { try { var p = ctx.resume(); if (p && p.then) p.then(go, function () {}); else go(); } catch (e) {} } else go();
  }
  function firstTouch() { if (!started || (ctx && ctx.state !== 'running' && !document.hidden)) boot(); }
  ['pointerdown', 'touchend', 'keydown', 'click'].forEach(function (n) { root.addEventListener(n, firstTouch, true); });
  document.addEventListener('visibilitychange', function () {
    if (!ctx || !started) return;
    if (document.hidden) { if (cur) { stopTrack(cur); cur = null; } try { ctx.suspend(); } catch (e) {} }
    else { try { var p = ctx.resume(); if (p && p.then) p.then(apply, function () {}); else apply(); } catch (e) {} }
  });

  /* ---------- 効果音 ---------- */
  var SFX = {
    grab: [['blip', 0, 520, 0.07, 0.22, 700]],
    release: [['blip', 0, 660, 0.08, 0.18, 440]],
    fixed: [['blip', 0, 230, 0.1, 0.3, 130]],                                   // ポコッ（うごかない 点）
    select: [['blip', 0, 740, 0.06, 0.2, 780]],
    line: [['shami', 0, 587, 0.2, 0.2], ['blip', 0.05, 880, 0.12, 0.12, 900]],   // 補助線を ひく
    erase: [['swish', 0, 2600, 0.14, 0.2, 700]],
    key: [['ki', 0, 1050, 0.04, 0.3]],
    del: [['ki', 0, 700, 0.04, 0.28]],
    submit: [['ki', 0, 900, 0.04, 0.28], ['ki', 0.07, 1300, 0.04, 0.28]],
    wrong: [['koto', 0, 330, 0.2, 0.16], ['koto', 0.14, 262, 0.3, 0.14]],         // やさしく
    hint: [['suzu', 0, 1760, 0.3, 0.12], ['suzu', 0.11, 2093, 0.3, 0.1]],
    step: [['ki', 0, 1400, 0.04, 0.26]],
    unlock: [['taiko', 0, 60, 0.3, 0.4], ['koto', 0.08, 587, 0.3, 0.2], ['koto', 0.2, 784, 0.3, 0.2], ['koto', 0.32, 1175, 0.5, 0.22], ['suzu', 0.34, 2349, 0.4, 0.1]],
    nav: [['blip', 0, 392, 0.12, 0.1, 523]],
    btn: [['ki', 0, 820, 0.03, 0.2]],
    toggle: [['blip', 0, 600, 0.06, 0.2, 900]]
  };
  var JINGLE = {
    correct: [['taiko', 0, 62, 0.3, 0.5], ['suzu', 0, 1568, 0.4, 0.22], ['suzu', 0.13, 2093, 0.4, 0.2], ['koto', 0.05, 587, 0.4, 0.26], ['koto', 0.17, 784, 0.4, 0.26], ['koto', 0.29, 880, 0.4, 0.26], ['koto', 0.41, 1175, 0.9, 0.3]],
    card: [['taiko', 0, 58, 0.3, 0.55], ['shami', 0.02, 294, 0.2, 0.2], ['shami', 0.12, 330, 0.2, 0.2], ['shami', 0.22, 392, 0.2, 0.2], ['shami', 0.32, 440, 0.2, 0.2], ['shami', 0.42, 494, 0.2, 0.2],
      ['taiko', 0.56, 62, 0.3, 0.5], ['koto', 0.56, 587, 1, 0.3], ['koto', 0.56, 880, 1, 0.24], ['fue', 0.6, 1175, 0.9, 0.16], ['suzu', 0.6, 1760, 0.5, 0.16], ['suzu', 0.82, 2093, 0.5, 0.14], ['suzu', 1.04, 2349, 0.6, 0.14]],
    gold: [['taiko', 0, 58, 0.3, 0.55], ['taiko', 0.18, 58, 0.3, 0.4], ['shami', 0.02, 294, 0.2, 0.2], ['shami', 0.11, 392, 0.2, 0.2], ['shami', 0.2, 440, 0.2, 0.2], ['shami', 0.29, 587, 0.2, 0.2], ['shami', 0.38, 784, 0.2, 0.2],
      ['taiko', 0.52, 62, 0.3, 0.55], ['koto', 0.52, 587, 1, 0.3], ['koto', 0.52, 880, 1, 0.24], ['koto', 0.52, 1175, 1, 0.2], ['fue', 0.58, 1175, 0.5, 0.16], ['fue', 1.1, 1319, 0.4, 0.16], ['fue', 1.5, 1760, 1.1, 0.18],
      ['suzu', 0.6, 1760, 0.5, 0.15], ['suzu', 0.78, 2093, 0.5, 0.14], ['suzu', 0.96, 2349, 0.5, 0.14], ['suzu', 1.14, 2637, 0.5, 0.13], ['suzu', 1.32, 3136, 0.5, 0.12], ['suzu', 1.5, 3520, 0.8, 0.14],
      ['taiko', 1.5, 62, 0.3, 0.5], ['koto', 1.5, 587, 1.4, 0.26], ['koto', 1.56, 880, 1.4, 0.22], ['koto', 1.62, 1175, 1.4, 0.2], ['koto', 1.68, 1760, 1.4, 0.18]]
  };
  function playList(list, t0) {
    var end = 0;
    list.forEach(function (n) {
      var t = t0 + n[1]; if (!room('s', t, 0.25)) return;
      try { INST[n[0]](sfxBus, t, n[2], n[3], n[4], n[5]); } catch (e) {}
      end = Math.max(end, n[1] + n[3]);
    });
    return end;
  }
  function sfx(name) {
    var now = Date.now();
    lastSfxAt = now;
    if (!sfxOn || !SFX[name]) return;
    if (lastSfx[name] && now - lastSfx[name] < 45) return;          // 同じ 音を たてつづけに 重ねない
    lastSfx[name] = now;
    log.push(name); if (log.length > 80) log.shift();
    if (!ctx || !started || ctx.state !== 'running') return;
    playList(SFX[name], ctx.currentTime + 0.005);
  }
  function jingle(name) {
    lastSfxAt = Date.now();
    if (!sfxOn || !JINGLE[name]) return;
    jlog.push(name); if (jlog.length > 40) jlog.shift();
    if (!ctx || !started || ctx.state !== 'running') return;
    voices.s.length = 0;
    var now = ctx.currentTime, len = playList(JINGLE[name], now + 0.02) + 0.4;
    try {                                                            // ジングルの 間は 曲を 少し さげる
      musicBus.gain.cancelScheduledValues(now); musicBus.gain.setValueAtTime(musicBus.gain.value, now);
      musicBus.gain.linearRampToValueAtTime(MUSIC_VOL * 0.3, now + 0.08); musicBus.gain.setValueAtTime(MUSIC_VOL * 0.3, now + len); musicBus.gain.linearRampToValueAtTime(MUSIC_VOL, now + len + 0.6);
    } catch (e) {}
    duckT = now + len;
  }

  /* たしかめ用：曲・ジングル・効果音を 音を 出さずに 計算して（OfflineAudioContext）、大きさを しらべる */
  function render(kind, id, sec) {
    var OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    if (!OAC) return Promise.resolve(null);
    var keep = { ctx: ctx, master: master, musicBus: musicBus, sfxBus: sfxBus, noiseBuf: noiseBuf, vm: voices.m, vs: voices.s };
    var sr = 22050, off = new OAC(1, Math.ceil(sr * sec), sr);
    ctx = off; voices.m = []; voices.s = [];
    master = off.createDynamicsCompressor(); master.connect(off.destination);
    musicBus = off.createGain(); musicBus.gain.value = MUSIC_VOL; musicBus.connect(master);
    sfxBus = off.createGain(); sfxBus.gain.value = SFX_VOL; sfxBus.connect(master);
    var n = Math.floor(sr * 0.25), i; noiseBuf = off.createBuffer(1, n, sr);
    var d = noiseBuf.getChannelData(0), sd = 1234567; for (i = 0; i < n; i++) { sd = (sd * 1103515245 + 12345) & 0x7fffffff; d[i] = sd / 0x3fffffff - 1; }
    var count = 0, err = null;
    try {
      if (kind === 'track') {
        var tr = track(id), g = off.createGain(); g.gain.value = tr.vol; g.connect(musicBus);
        tr.ev.forEach(function (e) { if (e.t < sec - 0.05) { INST[e.i](g, e.t + 0.02, e.f, e.d, e.v); count++; } });
      } else { (kind === 'jingle' ? JINGLE : SFX)[id].forEach(function (x) { INST[x[0]](sfxBus, 0.02 + x[1], x[2], x[3], x[4], x[5]); count++; }); }
    } catch (e) { err = String(e); }
    ctx = keep.ctx; master = keep.master; musicBus = keep.musicBus; sfxBus = keep.sfxBus; noiseBuf = keep.noiseBuf; voices.m = keep.vm; voices.s = keep.vs;
    if (err) return Promise.resolve({ err: err });
    return off.startRendering().then(function (buf) {
      var x = buf.getChannelData(0), peak = 0, sum = 0, bad = 0, last = 0;
      for (var k = 0; k < x.length; k++) { var v = x[k]; if (!isFinite(v)) { bad++; continue; } var a = Math.abs(v); if (a > peak) peak = a; sum += v * v; if (a > 0.002) last = k; }
      return { peak: peak, rms: Math.sqrt(sum / x.length), bad: bad, notes: count, soundSec: last / sr };
    });
  }

  root.SangakuSound = {
    render: render,
    setScene: function (s) { if (!BUILD[s]) return; scene = s; apply(); },
    setMusic: function (on) { musicOn = !!on; apply(); },
    setSfx: function (on) { sfxOn = !!on; },
    sfx: sfx, jingle: jingle,
    sinceSfx: function () { return Date.now() - lastSfxAt; },
    info: function () {
      var o = {}; Object.keys(BUILD).forEach(function (k) { var t = track(k); o[k] = { len: t.len, notes: t.ev.length, vol: t.vol }; });
      return { tracks: o, fade: FADE, maxMusic: MAX_MUSIC, maxSfx: MAX_SFX, sfx: Object.keys(SFX), jingles: Object.keys(JINGLE) };
    },
    debug: function () { return { supported: !!AC, started: started, state: ctx ? ctx.state : 'none', scene: scene, playing: cur ? cur.id : null, music: musicOn, sfx: sfxOn, log: log.slice(), jingles: jlog.slice(), voices: voices.m.length + voices.s.length }; }
  };
})(window);
