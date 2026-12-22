/* キュッポの算額めぐり：画面・操作・記録 */
(function () {
  'use strict';
  var G = window.SangakuGeo, D = window.SangakuData, Fig = window.SangakuFig;
  var $ = function (id) { return document.getElementById(id); };
  var K = window.KyuppoBrand = window.KyuppoBrand || {};
  function kyuSay(t, o) { try { var k = window.KyuppoBrand; if (k && k.say) k.say(t, o); } catch (e) {} }
  var REDUCE = false;
  try { REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- 記録（localStorage：sangaku-meguri.〜） ---------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('sangaku-meguri.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('sangaku-meguri.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var save = store.get('save', null);
  if (!save || typeof save !== 'object') save = {};
  save.v = 1; save.stars = save.stars || {}; save.hints = save.hints || {}; save.seals = save.seals || {}; save.daily = save.daily || null;
  var settings = store.get('settings', null) || {};
  function persist() { store.set('save', save); }

  var KANJI = ['一', '二', '三', '四', '五'];
  var TOTAL = D.problems.length * 3;
  function starOf(id) { return save.stars[id] || 0; }
  function solved(id) { return starOf(id) > 0; }
  function shrineStars(k) { return D.ofShrine(k).reduce(function (a, p) { return a + starOf(p.id); }, 0); }
  function shrineSolved(k) { return D.ofShrine(k).filter(function (p) { return solved(p.id); }).length; }
  function totalStars() { return D.problems.reduce(function (a, p) { return a + starOf(p.id); }, 0); }
  function shrineOpen(k) { return k === 0 || shrineSolved(k - 1) >= D.shrines[k].need; }
  function problemOpen(p) { return p.no === 1 || solved(p.id) || solved(D.ofShrine(p.shrine)[p.no - 2].id); }
  function starText(n, max) { var s = ''; for (var i = 0; i < (max || 3); i++) s += i < n ? '★' : '<i>★</i>'; return s; }

  /* ---------- 絵（鳥居・御朱印） ---------- */
  function toriiSVG(color) {
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#2B2118" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M5 14 Q32 7 59 14 L56 21 H8Z" fill="' + color + '"/><rect x="11" y="27" width="42" height="5.5" fill="' + color + '"/>' +
      '<rect x="16" y="21" width="6.5" height="36" fill="' + color + '"/><rect x="41.5" y="21" width="6.5" height="36" fill="' + color + '"/>' +
      '<rect x="13" y="54" width="12.5" height="5" fill="#2B2118"/><rect x="38.5" y="54" width="12.5" height="5" fill="#2B2118"/></g></svg>';
  }
  function emblem(id) {
    if (id === 'koneko') return '<path d="M30 78 L38 44 L52 56 Q60 53 68 56 L82 44 L90 78 Q60 100 30 78Z"/><path d="M48 72 l4 3 l4 -3 M64 72 l4 3 l4 -3" stroke-width="3"/><path d="M57 82 h6 l-3 4Z" fill="#D6452B"/>';
    if (id === 'marumaru') return '<circle cx="60" cy="68" r="26"/><circle cx="47" cy="68" r="13"/><circle cx="73" cy="68" r="13"/><circle cx="60" cy="50.7" r="8.7"/>';
    return '<circle cx="60" cy="68" r="26"/><path d="M60 42 L37.5 81 H82.5Z"/><circle cx="52" cy="66" r="4.5" fill="#D6452B"/><circle cx="68" cy="66" r="4.5" fill="#D6452B"/><path d="M57 73 h6 l-3 5Z" fill="#D6452B"/>';
  }
  function sealSVG(sh, got) {
    if (!got) return '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="8" y="8" width="104" height="104" rx="14" fill="none" stroke="#B9AC98" stroke-width="3" stroke-dasharray="7 7"/><text x="60" y="76" font-size="44" font-weight="900" text-anchor="middle" fill="#B9AC98">？</text></svg>';
    var name = sh.name, t = '';
    for (var i = 0; i < name.length; i++) t += '<text x="100" y="' + (22 + i * 16.5) + '" font-size="15" font-weight="900" text-anchor="middle" fill="#2B2118">' + name[i] + '</text>';
    return '<svg viewBox="0 0 120 120" role="img" aria-label="' + name + 'の 御朱印"><rect x="5" y="5" width="110" height="110" rx="12" fill="#FFFDF6" stroke="#D6452B" stroke-width="5"/>' +
      '<rect x="12" y="12" width="76" height="96" rx="6" fill="none" stroke="#D6452B" stroke-width="2"/>' +
      '<g fill="none" stroke="#D6452B" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" transform="translate(-10 -6)">' + emblem(sh.id) + '</g>' +
      '<text x="50" y="30" font-size="12" font-weight="900" text-anchor="middle" fill="#D6452B" letter-spacing="2">算額奉納</text>' + t + '</svg>';
  }

  /* ---------- 画面の 切りかえ ---------- */
  var SCREENS = ['title', 'map', 'shrine', 'play', 'book'], cur = 'title';
  function show(name) {
    cur = name;
    if (name !== 'play') $('clear').hidden = true;
    SCREENS.forEach(function (n) { $('scr-' + n).hidden = n !== name; });
    if (name === 'title') refreshTitle();
    if (name === 'map') refreshMap();
    if (name === 'book') refreshBook();
    if (name === 'play') { resizeFig(); loop(); }
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function today() { return D.dateStr(new Date()); }
  function dailyProblem() { return D.problems[D.dailyIndex(today())]; }
  function refreshTitle() {
    $('start-sub').textContent = '★ ' + totalStars() + ' / ' + TOTAL;
    var d = save.daily, done = d && d.date === today() && d.done;
    $('btn-daily').classList.toggle('done', !!done);
    $('daily-sub').innerHTML = done ? 'とけた！ ' + starText(d.stars).replace(/<i>★<\/i>/g, '☆') + '・また あした' : 'まだ・みんな 同じ 1問';
  }

  /* ---------- 町の 地図 ---------- */
  var PIN_KYU = [{ l: 69, t: 79 }, { l: 22, t: 46 }, { l: 66, t: 13 }];
  function refreshMap() {
    $('map-stars').textContent = '★ ' + totalStars() + ' / ' + TOTAL;
    var at = 0;
    D.shrines.forEach(function (sh, k) {
      var b = $('pin-' + k), open = shrineOpen(k), got = !!save.seals[sh.id];
      b.classList.toggle('locked', !open);
      b.setAttribute('aria-label', sh.name + (open ? '' : '（まだ ひらいていない）'));
      b.innerHTML = toriiSVG(sh.color) + '<b>' + sh.name + '</b>' +
        (open ? '<span class="pin-star">★ ' + shrineStars(k) + ' / 15' + (got ? '　<span class="pin-seal">御朱印 ㊞</span>' : '') + '</span><span class="pin-sub">' + sh.theme + '</span>'
          : '<span class="pin-sub">' + D.shrines[k - 1].name + 'で ' + sh.need + '問 とくと ひらく</span>');
      if (open && shrineSolved(k) < D.PER_SHRINE && (k === 0 || shrineSolved(k - 1) > 0)) at = k;
      else if (open && k > at && shrineSolved(at) >= D.PER_SHRINE) at = k;
    });
    var ky = $('town-kyuppo'); ky.style.left = PIN_KYU[at].l + '%'; ky.style.top = PIN_KYU[at].t + '%';
  }
  function tapShrine(k) {
    if (!shrineOpen(k)) { kyuSay(D.shrines[k - 1].name + 'で ' + D.shrines[k].need + '問 とくと ひらくよ'); flashNote($('map-note'), D.shrines[k - 1].name + 'で ' + D.shrines[k].need + '問 とくと、' + D.shrines[k].name + 'への 道が ひらく。'); return; }
    openShrine(k);
  }
  function flashNote(el, text) { el.textContent = text; }

  /* ---------- 神社 ---------- */
  var shrineK = 0;
  function openShrine(k) {
    shrineK = k;
    var sh = D.shrines[k];
    $('shrine-name').textContent = sh.name;
    $('shrine-stars').textContent = '★ ' + shrineStars(k) + ' / 15';
    $('shrine-art').innerHTML = toriiSVG(sh.color);
    $('shrine-theme').textContent = sh.theme;
    $('shrine-lead').textContent = sh.lead;
    var grid = $('ema-grid'); grid.innerHTML = '';
    D.ofShrine(k).forEach(function (p) {
      var open = problemOpen(p), b = document.createElement('button');
      b.className = 'ema' + (solved(p.id) ? ' done' : '') + (open ? '' : ' locked');
      b.id = 'ema-' + p.id;
      b.setAttribute('aria-label', KANJI[p.no - 1] + '問目 ' + p.title + (open ? '' : '（まえの 問題を とくと ひらく）'));
      b.innerHTML = '<span class="ema-no">' + KANJI[p.no - 1] + '</span><span class="ema-t">' + (open ? p.title : 'まえの 問題を といてね') + '</span><span class="ema-s">' + starText(starOf(p.id)) + '</span>';
      b.addEventListener('click', function () {
        if (!problemOpen(p)) { kyuSay('まえの 問題を とくと ひらくよ'); return; }
        startProblem(p, 'shrine');
      });
      grid.appendChild(b);
    });
    var got = save.seals[sh.id], line = $('shrine-seal');
    line.classList.toggle('got', !!got);
    line.innerHTML = sealSVG(sh, !!got) + '<span>' + (got ? sh.name + 'の 御朱印を もらった！（' + got + '）' : '5問 ぜんぶ とくと 御朱印が もらえる。<br>いま ' + shrineSolved(k) + ' / 5 問') + '</span>';
    show('shrine');
  }

  /* ---------- 御朱印帳 ---------- */
  function refreshBook() {
    $('book-stars').textContent = '★ ' + totalStars() + ' / ' + TOTAL;
    $('book').innerHTML = D.shrines.map(function (sh, k) {
      var got = save.seals[sh.id];
      return '<div class="page' + (got ? '' : ' none') + '" id="page-' + sh.id + '">' + sealSVG(sh, !!got) + '<div><b>' + sh.name + '</b><span>' + sh.theme + '</span>' +
        '<span class="pg-star">★ ' + shrineStars(k) + ' / 15</span><span>' + (got ? 'いただいた日：' + got : 'まだ（' + shrineSolved(k) + ' / 5 問）') + '</span></div></div>';
    }).join('');
  }
  var bookFrom = 'title';

  /* ---------- 問題 ---------- */
  var P = null, S = null, Gm = null, from = 'shrine';
  var aux = [], auxMode = false, sel = null, hintsUsed = 0, hintTab = 0, input = '', done = false, wrong = 0, clearOnKey = false;
  var view = { zoom: 1, panX: 0, panY: 0 }, touched = false, grab = null;
  var cv = $('fig'), ctx = cv.getContext('2d'), fw = 300, fh = 300, dpr = 1, dirty = true, raf = 0;

  function startProblem(p, src) {
    P = p; from = src; S = D.newState(p); Gm = p.build(S);
    aux = []; auxMode = false; sel = null; input = ''; done = false; wrong = 0; clearOnKey = false; touched = false; grab = null;
    hintsUsed = solved(p.id) ? 0 : Math.min(3, save.hints[p.id] || 0); hintTab = Math.max(0, hintsUsed - 1);
    view = { zoom: 1, panX: 0, panY: 0 };
    var sh = D.shrines[p.shrine];
    $('p-shrine').textContent = (src === 'daily' ? '今日の算額・' : '') + sh.name;
    $('p-title').textContent = KANJI[p.no - 1] + '　' + p.title;
    $('p-text').textContent = p.q;
    $('p-move').textContent = '● ' + p.move;
    $('ans-unit').textContent = p.unit || '';
    $('sei').hidden = true; $('clear').hidden = true;
    refreshTools(); refreshInput();
    show('play');
    msg('');
  }
  function leavePlay() {
    $('clear').hidden = true;
    if (from === 'daily') show('title'); else openShrine(P.shrine);
  }

  function refreshTools() {
    $('p-stars').innerHTML = starText(D.starsFor(hintsUsed));
    $('p-stars').setAttribute('aria-label', 'もらえる ★ ' + D.starsFor(hintsUsed));
    $('btn-aux').setAttribute('aria-pressed', auxMode ? 'true' : 'false');
    $('aux-n').textContent = aux.length + ' / ' + D.MAX_LINES + ' 本';
    $('btn-undo').disabled = !aux.length;
    $('fig-tip').hidden = !auxMode;
    $('fig-tip').textContent = sel ? 'もう 1つ 点を タップ' : '点を 2つ タップして 線を ひこう';
    var hb = $('btn-hint');
    hb.disabled = hintsUsed >= 3;
    $('hint-main').textContent = hintsUsed >= 3 ? 'ヒント' : 'ヒント' + '①②③'[hintsUsed];
    $('hint-sub').textContent = hintsUsed >= 3 ? 'ぜんぶ 見た' : hintsUsed >= 2 ? '★は へらない' : '★が 1つ へる';
    var box = $('p-hint'), was = box.hidden;
    box.hidden = hintsUsed === 0;
    if (hintsUsed) {
      var tabs = $('hint-tabs'); tabs.innerHTML = '';
      for (var i = 0; i < hintsUsed; i++) (function (i) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = '①②③'[i];
        b.setAttribute('aria-pressed', i === hintTab ? 'true' : 'false'); b.setAttribute('aria-label', 'ヒント' + (i + 1));
        b.addEventListener('click', function () { hintTab = i; refreshTools(); });
        tabs.appendChild(b);
      })(i);
      $('hint-text').textContent = (hintTab === 0 ? '光っている 線を ひいてみよう。' : hintTab === 1 ? 'つかう 決まり：' : '式：') + P.hints[hintTab];
    }
    if (was !== box.hidden) resizeFig();
    dirty = true;
  }
  function refreshInput() {
    $('ans-view').textContent = input;
    $('ans-box').classList.remove('bad');
  }
  var msgT = 0;
  function msg(t, bad) {
    var m = $('fig-msg'); clearTimeout(msgT);
    if (!t) { m.classList.remove('on'); return; }
    m.textContent = t; m.classList.toggle('bad', !!bad); m.classList.add('on');
    msgT = setTimeout(function () { m.classList.remove('on'); }, 2200);
  }

  /* 補助線 */
  function sameLine(a, b) { return (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]); }
  function addAux(a, b) {
    if (a === b) return false;
    if (aux.length >= D.MAX_LINES) { msg('補助線は 3本まで。1本 けしてから ひこう', true); return false; }
    for (var i = 0; i < aux.length; i++) if (sameLine(aux[i], [a, b])) { msg('その 線は もう ひいてあるよ'); return false; }
    aux.push([a, b]);
    if (hintsUsed && P.hintLines.some(function (h) { return sameLine(h, [a, b]); })) msg('いい 線！');
    return true;
  }
  function toggleAux() {
    if (done) return;
    if (!auxMode && aux.length >= D.MAX_LINES) { msg('補助線は 3本まで。1本 けしてから ひこう', true); return; }
    auxMode = !auxMode; sel = null; refreshTools();
  }
  function undoAux() { if (!aux.length || done) return; aux.pop(); sel = null; refreshTools(); }
  function tapPoint(name) {
    if (!sel) { sel = name; }
    else if (sel === name) { sel = null; }
    else { addAux(sel, name); sel = null; if (aux.length >= D.MAX_LINES) auxMode = false; }
    refreshTools();
  }

  /* ヒント */
  function useHint() {
    if (done || hintsUsed >= 3) return;
    hintsUsed++; hintTab = hintsUsed - 1;
    if (!solved(P.id)) { save.hints[P.id] = hintsUsed; persist(); }
    refreshTools();
  }

  /* 数字キー */
  function pressKey(k) {
    if (done) return;
    if (clearOnKey) { input = ''; clearOnKey = false; }
    if (k === 'del') input = input.slice(0, -1);
    else if (k === '/') { if (input.length && input.indexOf('/') < 0 && input.length < 8) input += '/'; }
    else if (/^\d$/.test(k)) {
      var parts = input.split('/'), last = parts[parts.length - 1];
      if (last === '0') input = input.slice(0, -1) + k;          // 0 の あとは 置きかえ（007 を 作らない）
      else if (last.length < 4 && input.length < 9) input += k;
    }
    refreshInput();
  }
  function submit() {
    if (done) return;
    var a = G.parseAnswer(input);
    if (!a) { msg(input ? '分数は「9/4」のように 入れてね' : '数字キーで 答えを 入れてね', true); if (input) wrongShake(); return; }
    if (G.sameFraction(a, P.ans)) correct();
    else { wrong++; msg(wrong >= 3 && hintsUsed < 3 ? 'ちがうみたい。ヒントも 使えるよ' : 'ちがうみたい。もう いちど！', true); wrongShake(); }
  }
  function wrongShake() {
    var b = $('ans-box'); b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); clearOnKey = true;
  }

  function ansText(p) { return (p.ans[1] === 1 ? String(p.ans[0]) : p.ans[0] + '/' + p.ans[1]) + (p.unit || ''); }
  function correct() {
    done = true; auxMode = false; sel = null;
    var stars = D.starsFor(hintsUsed), first = !solved(P.id), sh = D.shrines[P.shrine];
    save.stars[P.id] = Math.max(starOf(P.id), stars);
    delete save.hints[P.id];
    var d = today();
    if (from === 'daily' && dailyProblem().id === P.id) {
      var old = save.daily && save.daily.date === d && save.daily.done ? save.daily.stars : 0;
      save.daily = { date: d, id: P.id, done: true, stars: Math.max(old, stars) };
    }
    var newSeal = false;
    if (!save.seals[sh.id] && shrineSolved(P.shrine) >= D.PER_SHRINE) { save.seals[sh.id] = d; newSeal = true; }
    persist();
    refreshTools();
    $('sei').hidden = false;
    kyuSay(newSeal ? 'やったー！ 御朱印を もらったよ' : stars === 3 ? '正解！ ひらめいたね〜' : '正解！ やったね', { pos: 'top', ms: 1800 });
    var gClear = Gm;
    setTimeout(function () { if (done && cur === 'play') openClear(stars, newSeal, first, gClear); }, REDUCE ? 150 : 750);
  }

  function nextProblem() {
    if (from === 'daily') return null;
    var list = D.ofShrine(P.shrine);
    return P.no < list.length ? list[P.no] : null;
  }
  function openClear(stars, newSeal, first, g) {
    var sh = D.shrines[P.shrine];
    $('clear-stars').innerHTML = starText(stars);
    $('clear-stars').setAttribute('aria-label', '★ ' + stars);
    $('clear-ans').textContent = '答え ' + ansText(P) + (hintsUsed ? '（ヒント ' + hintsUsed + '回）' : '（ヒントなし）');
    var sg = $('seal-get'); sg.hidden = !newSeal;
    if (newSeal) sg.innerHTML = sealSVG(sh, true) + '<span>' + sh.name + 'の 5問を ぜんぶ といた！<br>御朱印を もらったよ。</span>';
    var ol = $('steps'); ol.innerHTML = '';
    P.steps.forEach(function (st, i) {
      var li = document.createElement('li'); li.setAttribute('data-n', i + 1);
      var c = document.createElement('canvas'), p = document.createElement('p');
      p.textContent = st.text; li.appendChild(c); li.appendChild(p); ol.appendChild(li);
      var w = window.innerWidth < 375 ? 128 : 150, h = window.innerWidth < 375 ? 106 : 124, r = Math.min(3, window.devicePixelRatio || 1);
      c.style.width = w + 'px'; c.style.height = h + 'px';
      c.width = w * r; c.height = h * r;
      var x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0);
      Fig.draw(x, g, fitView(g, P.view), w, h, { mini: true, pad: 15, hl: st.lines, rights: st.rights, marks: st.marks });
    });
    var nx = nextProblem();
    $('clear-next').textContent = nx ? 'つぎの 問題へ' : from === 'daily' ? 'タイトルへ' : '神社へ もどる';
    $('clear-back').textContent = from === 'daily' ? '地図へ' : nx ? '神社へ' : '地図へ';
    $('clear').hidden = false;
    $('clear').querySelector('.sheet').scrollTop = 0;
    $('clear-next').focus();
  }
  /* 解き方の 小さな コマ：その ときの 図が ちょうど 入る はんい */
  function fitView(g, v) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n;
    for (n in g.P) { var q = g.P[n]; if (q.hide) continue; x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
    (g.circs || []).forEach(function (c) { var q = g.P[c.c]; x0 = Math.min(x0, q.x - c.r); y0 = Math.min(y0, q.y - c.r); x1 = Math.max(x1, q.x + c.r); y1 = Math.max(y1, q.y + c.r); });
    var m = Math.max(x1 - x0, y1 - y0) * 0.12;
    return [Math.max(v[0], x0 - m), Math.max(v[1], y0 - m), Math.min(v[2], x1 + m), Math.min(v[3], y1 + m)];
  }

  /* ---------- 図（canvas）と 指の 操作 ---------- */
  function resizeFig() {
    var r = $('p-fig').getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    dpr = Math.min(3, window.devicePixelRatio || 1);
    fw = r.width - 4; fh = r.height - 4;       // わくの 線の ぶん
    var ch = cv.width !== Math.round(fw * dpr) || cv.height !== Math.round(fh * dpr);
    if (ch) { cv.width = Math.round(fw * dpr); cv.height = Math.round(fh * dpr); }
    clampPan(); dirty = true;
    if (ch && P && cur === 'play') { dirty = false; drawFig(performance.now()); }   // 大きさを かえると 絵が 消えるので すぐ かき直す（ちらつかない）
  }
  function T() { return Fig.xf(P.view, fw, fh, view); }
  function figScale() { return G.clamp(Math.min(fw, fh) / 380, 1, 1.5); }   // 広い 画面では 線と 文字を 少し 大きく
  function drawFig(t) {
    if (!P) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, fw, fh);
    var hint = hintsUsed >= 1 && !done ? P.hintLines.filter(function (h) { return !aux.some(function (a) { return sameLine(a, h); }); }) : [];
    Fig.draw(ctx, Gm, P.view, fw, fh, {
      zoom: view.zoom, panX: view.panX, panY: view.panY, aux: aux, hint: hint, sel: sel, auxMode: auxMode,
      scale: figScale(), t: t || 0, pulse: !REDUCE && !done, touched: touched || done, grab: grab
    });
    $('btn-zoom').hidden = view.zoom <= 1.01;
  }
  function loop() {
    cancelAnimationFrame(raf);
    (function tick(t) {
      if (cur !== 'play') return;
      var anim = !REDUCE && !done && (!touched || hintsUsed >= 1);
      if (dirty || anim) { dirty = false; drawFig(t); }
      raf = requestAnimationFrame(tick);
    })(performance.now());
  }
  function clampPan() {
    var mx = (view.zoom - 1) * fw / 2 + (view.zoom > 1 ? 40 : 0), my = (view.zoom - 1) * fh / 2 + (view.zoom > 1 ? 40 : 0);
    view.panX = G.clamp(view.panX, -mx, mx); view.panY = G.clamp(view.panY, -my, my);
  }
  function zoomAt(x, y, z, x0, y0, base) {
    /* (x0,y0) に あった 所が (x,y) に 来るように 拡大（base ＝ はじめの zoom・pan） */
    base = base || { zoom: view.zoom, panX: view.panX, panY: view.panY }; if (x0 == null) { x0 = x; y0 = y; }
    var nz = G.clamp(z, 1, 4), k = nz / base.zoom;
    view.zoom = nz;
    view.panX = x - fw / 2 - (x0 - fw / 2 - base.panX) * k;
    view.panY = y - fh / 2 - (y0 - fh / 2 - base.panY) * k;
    if (nz <= 1.001) { view.panX = 0; view.panY = 0; }
    clampPan(); dirty = true;
  }
  function local(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function nearest(pos, filter, maxD) {
    var t = T(), best = null, bd = maxD;
    for (var n in Gm.P) {
      var q = Gm.P[n]; if (q.hide || !filter(q, n)) continue;
      var s = t.toS(q), d = Math.hypot(s.x - pos.x, s.y - pos.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  var ptrs = {}, nPtr = 0, drag = null, pinch = null;
  function dragTo(pos) {
    var w = T().toW(pos.x - drag.ox, pos.y - drag.oy);
    P.handles[drag.name](S, w);
    Gm = P.build(S); dirty = true;
  }
  cv.addEventListener('pointerdown', function (e) {
    if (!P || cur !== 'play') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    var pos = local(e);
    ptrs[e.pointerId] = pos; nPtr = Object.keys(ptrs).length;
    if (nPtr === 2) {                    // 2本指：拡大・移動
      var ids = Object.keys(ptrs), a = ptrs[ids[0]], b = ptrs[ids[1]];
      pinch = { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, base: { zoom: view.zoom, panX: view.panX, panY: view.panY } };
      drag = null; grab = null; dirty = true; return;
    }
    if (nPtr > 2) return;
    var h = done ? null : nearest(pos, function (q, n) { return q.d && P.handles[n]; }, 34);
    var tp = auxMode && !done ? nearest(pos, function (q) { return q.tap !== 0; }, 30) : null;
    if (auxMode && tp) { drag = { tap: tp, x: pos.x, y: pos.y, name: h === tp ? h : null, id: e.pointerId, moved: false }; if (drag.name) { var s0 = T().toS(Gm.P[h]); drag.ox = pos.x - s0.x; drag.oy = pos.y - s0.y; } }
    else if (h) { var s1 = T().toS(Gm.P[h]); drag = { name: h, ox: pos.x - s1.x, oy: pos.y - s1.y, id: e.pointerId, moved: true }; grab = h; touched = true; cv.style.cursor = 'grabbing'; dirty = true; }
    else drag = { pan: true, x: pos.x, y: pos.y, px: view.panX, py: view.panY, id: e.pointerId };
  });
  cv.addEventListener('pointermove', function (e) {
    if (!ptrs[e.pointerId]) return;
    var pos = local(e); ptrs[e.pointerId] = pos;
    if (pinch && nPtr >= 2) {
      var ids = Object.keys(ptrs), a = ptrs[ids[0]], b = ptrs[ids[1]];
      var d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      zoomAt(mx, my, pinch.base.zoom * d / pinch.d, pinch.mx, pinch.my, pinch.base);
      return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.pan) { if (view.zoom > 1) { view.panX = drag.px + pos.x - drag.x; view.panY = drag.py + pos.y - drag.y; clampPan(); dirty = true; } return; }
    if (drag.tap && !drag.moved) {
      if (Math.hypot(pos.x - drag.x, pos.y - drag.y) < 9) return;
      drag.moved = true;                               // 補助線モードでも 黄色い 点は ひきずれば うごく
      if (!drag.name) { drag = null; return; }
      grab = drag.name; touched = true;
    }
    if (drag.name && drag.moved) dragTo(pos);
  });
  function endPtr(e) {
    if (!ptrs[e.pointerId]) return;
    delete ptrs[e.pointerId]; nPtr = Object.keys(ptrs).length;
    if (pinch) { if (nPtr < 2) pinch = null; drag = null; return; }
    if (drag && drag.id === e.pointerId) {
      if (drag.tap && !drag.moved && e.type === 'pointerup') tapPoint(drag.tap);
      drag = null; grab = null; cv.style.cursor = ''; dirty = true;
    }
  }
  cv.addEventListener('pointerup', endPtr);
  cv.addEventListener('pointercancel', endPtr);
  $('p-fig').addEventListener('wheel', function (e) {
    if (!P) return; e.preventDefault();
    var pos = local(e); zoomAt(pos.x, pos.y, view.zoom * Math.exp(-e.deltaY * 0.0016));
  }, { passive: false });
  cv.addEventListener('dblclick', function (e) { e.preventDefault(); });
  $('btn-zoom').addEventListener('click', function () { view = { zoom: 1, panX: 0, panY: 0 }; dirty = true; });
  if (window.ResizeObserver) new ResizeObserver(function () { if (cur === 'play') resizeFig(); }).observe($('p-fig'));
  addEventListener('resize', function () { if (cur === 'play') resizeFig(); });

  /* ---------- ボタン ---------- */
  $('btn-start').addEventListener('click', function () { if (!settings.tutDone) openTutorial(function () { show('map'); }); else show('map'); });
  $('btn-daily').addEventListener('click', function () {
    var go = function () { startProblem(dailyProblem(), 'daily'); };
    if (!settings.tutDone) openTutorial(go); else go();
  });
  $('btn-howto').addEventListener('click', function () { openTutorial(null); });
  $('btn-book').addEventListener('click', function () { bookFrom = 'title'; show('book'); });
  $('btn-map-book').addEventListener('click', function () { bookFrom = 'map'; show('book'); });
  $('btn-book-back').addEventListener('click', function () { show(bookFrom); });
  $('btn-map-back').addEventListener('click', function () { show('title'); });
  $('btn-shrine-back').addEventListener('click', function () { show('map'); });
  [0, 1, 2].forEach(function (k) { $('pin-' + k).addEventListener('click', function () { tapShrine(k); }); });
  $('btn-quit').addEventListener('click', leavePlay);
  /* 指・マウスで おした ボタンには フォーカスを のこさない（そのあとの Enter は「こたえる」に する） */
  function tool(id, f) { $(id).addEventListener('click', function (e) { if (e.detail > 0) this.blur(); f(); }); }
  tool('btn-aux', toggleAux); tool('btn-undo', undoAux); tool('btn-hint', useHint); tool('btn-ok', submit);
  $('p-keys').addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('.key') : null; if (b) { if (e.detail > 0) b.blur(); pressKey(b.getAttribute('data-k')); } });
  $('clear-next').addEventListener('click', function () {
    var nx = nextProblem(); $('clear').hidden = true;
    if (nx) startProblem(nx, 'shrine'); else if (from === 'daily') show('title'); else openShrine(P.shrine);
  });
  $('clear-back').addEventListener('click', function () {
    $('clear').hidden = true;
    if (from !== 'daily' && nextProblem()) openShrine(P.shrine); else show('map');
  });
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!$('tut').hidden) { if (e.key === 'Escape') closeTutorial(); else if (e.key === 'Enter') { e.preventDefault(); tutNext(); } return; }
    if (cur !== 'play' || !$('clear').hidden) return;
    if (/^\d$/.test(e.key)) { pressKey(e.key); e.preventDefault(); }
    else if (e.key === '/') { pressKey('/'); e.preventDefault(); }
    else if (e.key === 'Backspace') { pressKey('del'); e.preventDefault(); }
    else if (e.key === 'Enter' && !(document.activeElement && document.activeElement.tagName === 'BUTTON' && document.activeElement.id !== 'btn-ok' && !document.activeElement.classList.contains('key'))) { submit(); e.preventDefault(); }
    else if (e.key === 'Escape') leavePlay();
  });

  /* ---------- 遊び方（4ステップ） ---------- */
  var TUT = [
    { t: '図に さわって たしかめる', p: '神社の 絵馬に、図と 問いが かいてあるよ。黄色い 点は 指で うごかせる。形が かわっても かわらない ものを さがそう。2本指で 大きく できる。' },
    { t: '補助線を ひく', p: '「補助線」を おして、点を 2つ タップすると 線が ひける（1問 3本まで・けせる）。うまい 線 1本で、答えへの 道が 見えてくる。' },
    { t: '数字キーで 答える', p: '答えは 整数か 分数。分数は「9／4」の ように 入れる（約分 しなくても 正解）。まちがえても 何回でも やり直せる。' },
    { t: 'こまったら フクロウ神主', p: 'ヒントは 3だんかい（光る 線 → 決まりの 名前 → 式）。使うと ★が へる（なし ★3・1回 ★2・2回から ★1）。5問 とくと 御朱印！' }
  ];
  var tutStep = 0, tutThen = null, tutRaf = 0, imgK = new Image(), imgF = new Image();
  imgK.src = 'img/kyuppo.svg'; imgF.src = 'img/fukurou.svg';
  function openTutorial(then) {
    tutThen = then || null; tutStep = 0;
    $('tut').hidden = false; drawTut(); $('tut-next').focus();
    cancelAnimationFrame(tutRaf);
    if (!REDUCE) (function tick(t) { if ($('tut').hidden) return; drawTutCv(t); tutRaf = requestAnimationFrame(tick); })(performance.now());
  }
  function closeTutorial() {
    $('tut').hidden = true; cancelAnimationFrame(tutRaf);
    settings.tutDone = true; store.set('settings', settings);
    var f = tutThen; tutThen = null; if (f) f();
  }
  function tutNext() { if (tutStep < TUT.length - 1) { tutStep++; drawTut(); } else closeTutorial(); }
  function drawTut() {
    $('tut-dots').innerHTML = TUT.map(function (_, i) { return '<i class="' + (i === tutStep ? 'on' : '') + '">' + (i + 1) + '</i>'; }).join('');
    $('tut-title').textContent = TUT[tutStep].t; $('tut-text').textContent = TUT[tutStep].p;
    $('tut-next').textContent = tutStep < TUT.length - 1 ? 'つぎへ' : tutThen ? 'はじめる' : 'とじる';
    drawTutCv(performance.now());
  }
  function drawTutCv(t) {
    var c = $('tut-cv').getContext('2d'), W = 560, H = 300, p, s, g;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    var ph = REDUCE ? 0.6 : (t / 1000) % 4;
    if (tutStep === 0) {
      p = D.byId('k1'); s = { t: REDUCE ? 3 : 4 + 4.2 * Math.sin(t / 900) }; g = p.build(s);
      var tr = Fig.draw(c, g, p.view, W, H, { pad: 34, touched: true, scale: 1.7 }), q = tr.toS(g.P.A);
      finger(c, q.x + 18, q.y + 30);
    } else if (tutStep === 1) {
      p = D.byId('k3'); g = p.build({ th: 0 });
      var on = REDUCE || ph > 1.6, pick = !REDUCE && ph > 0.6 && ph <= 1.6;
      var tr2 = Fig.draw(c, g, p.view, W, H, { pad: 40, scale: 1.7, touched: true, auxMode: true, sel: pick ? 'A' : null, aux: on ? [['A', 'M']] : [] });
      var qa = tr2.toS(g.P.A), qm = tr2.toS(g.P.M);
      if (!REDUCE) { if (ph <= 1.6) finger(c, qa.x + 18, qa.y + 30); else if (ph < 2.6) finger(c, qm.x + 18, qm.y + 30); }
    } else if (tutStep === 2) {
      var txt = REDUCE ? '9/4' : ['', '9', '9/', '9/4', '9/4', '9/4', '9/4', '9/4'][Math.min(7, Math.floor(ph * 2))];
      c.fillStyle = '#fff'; c.strokeStyle = '#2B2118'; c.lineWidth = 3; rr(c, 110, 42, 340, 76, 16); c.fill(); c.stroke();
      c.fillStyle = '#6B5A48'; c.font = '800 20px ' + Fig.font; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('答え', 130, 80);
      c.fillStyle = '#2B2118'; c.font = '800 46px ' + Fig.font; c.textAlign = 'center'; c.fillText(txt || '？', 300, 82);
      var keys = ['1', '2', '3', '4', '5', '／', '6', '7', '8', '9', '0', 'けす'];
      keys.forEach(function (k, i) {
        var x = 86 + (i % 6) * 66, y = 150 + Math.floor(i / 6) * 62;
        c.fillStyle = k === '／' ? '#FFF6D6' : k === 'けす' ? '#EADBBB' : '#fff'; rr(c, x, y, 58, 50, 10); c.fill(); c.stroke();
        c.fillStyle = '#2B2118'; c.font = '800 ' + (k === 'けす' ? 17 : 26) + 'px ' + Fig.font; c.fillText(k, x + 29, y + 27);
      });
      if (REDUCE || ph > 2.4) stamp(c, 468, 78, 40);
    } else {
      if (imgF.complete && imgF.naturalWidth) c.drawImage(imgF, 40, 70, 170, 170);
      c.fillStyle = '#FFF6D6'; c.strokeStyle = '#B88F0C'; c.lineWidth = 3; rr(c, 232, 50, 290, 116, 18); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(234, 120); c.lineTo(206, 134); c.lineTo(234, 142); c.fillStyle = '#FFF6D6'; c.fill(); c.stroke();
      c.fillStyle = '#2B2118'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '800 21px ' + Fig.font;
      c.fillText('① 光る 補助線', 252, 80); c.fillText('② 決まりの 名前', 252, 108); c.fillText('③ とちゅうの 式', 252, 136);
      c.textAlign = 'center'; c.font = '900 44px ' + Fig.font;
      var n = REDUCE ? 2 : 3 - Math.min(2, Math.floor(ph));
      for (var i = 0; i < 3; i++) { c.fillStyle = i < n ? '#E0A800' : 'rgba(43,33,24,.18)'; c.fillText('★', 318 + i * 56, 216); }
      if (imgK.complete && imgK.naturalWidth) c.drawImage(imgK, 468, 190, 70, 70);
    }
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function finger(c, x, y) {
    c.save(); c.fillStyle = '#fff'; c.strokeStyle = '#2B2118'; c.lineWidth = 3; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x - 9, y + 34); c.lineTo(x - 9, y); c.arc(x, y, 9, Math.PI, 0); c.lineTo(x + 9, y + 14); c.arc(x + 18, y + 20, 9, -Math.PI / 2 - 0.6, 0); c.lineTo(x + 27, y + 34); c.arc(x + 9, y + 36, 18, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  function stamp(c, x, y, r) {
    c.save(); c.translate(x, y); c.rotate(-0.2); c.strokeStyle = '#D6452B'; c.fillStyle = '#D6452B'; c.lineWidth = 5;
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.font = '900 ' + Math.round(r * 1.15) + 'px ' + Fig.font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('正', 0, 3); c.restore();
  }
  $('tut-next').addEventListener('click', tutNext);
  $('tut-skip').addEventListener('click', closeTutorial);
  imgF.onload = imgK.onload = function () { if (!$('tut').hidden) drawTutCv(performance.now()); };

  /* ---------- キット（?tutorial=1） ---------- */
  function tutorialFromKit() {
    if (cur !== 'play') show('title');
    openTutorial(null);
    kyuSay('まずは 遊び方だよ。4つだけ！', { pos: 'top' });
  }
  K.onTutorial = tutorialFromKit;
  if (/[?&]tutorial=1(&|$)/.test(location.search)) {
    addEventListener('load', function () { setTimeout(function () { if (!K.ready && $('tut').hidden) tutorialFromKit(); }, 0); });
  }

  /* ---------- テスト用の 入口 ---------- */
  window.__sg = {
    screen: function () { return cur; },
    problem: function () { return P ? P.id : null; },
    state: function () { return JSON.parse(JSON.stringify(S)); },
    geom: function () { var o = {}; for (var n in Gm.P) o[n] = { x: Gm.P[n].x, y: Gm.P[n].y, d: !!Gm.P[n].d, f: !!Gm.P[n].f, hide: !!Gm.P[n].hide }; return o; },
    pos: function (name) { var r = cv.getBoundingClientRect(), s = T().toS(Gm.P[name]); return { x: r.left + 2 + s.x - 2, y: r.top + s.y }; },
    check: function () { return { ans: P.answer(Gm), want: P.ans[0] / P.ans[1], givens: P.givens.map(function (gv) { return { t: gv.t, got: gv.f(Gm), v: gv.v }; }) }; },
    aux: function () { return aux.slice(); }, auxMode: function () { return auxMode; }, sel: function () { return sel; },
    hints: function () { return hintsUsed; }, input: function () { return input; }, done: function () { return done; },
    view: function () { return { zoom: view.zoom, panX: view.panX, panY: view.panY }; },
    save: function () { return JSON.parse(JSON.stringify(save)); },
    open: function (id, src) { startProblem(D.byId(id), src || 'shrine'); },
    openShrine: openShrine, show: show, daily: function () { return dailyProblem().id; }
  };

  refreshTitle();
})();
