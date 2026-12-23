/* キュッポの算額めぐり v2：画面・操作・記録（問題・章・お手本の 中身は js/problems.js） */
(function () {
  'use strict';
  var G = window.SangakuGeo, D = window.SangakuData, Fig = window.SangakuFig;
  var $ = function (id) { return document.getElementById(id); };
  var K = window.KyuppoBrand = window.KyuppoBrand || {};
  function kyuSay(t, o) { try { var k = window.KyuppoBrand; if (k && k.say) k.say(t, o); } catch (e) {} }
  /* 音（js/sound.js。読めなくても ゲームは 動く） */
  var Snd = window.SangakuSound || { setScene: function () {}, setMusic: function () {}, setSfx: function () {}, sfx: function () {}, jingle: function () {}, sinceSfx: function () { return 1e9; } };
  var REDUCE = false;
  try { REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- 記録（localStorage：sangaku-meguri.〜）。問題 id・章 id ごとに 持つので、章や 部が ふえても そのまま 使える ---------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('sangaku-meguri.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('sangaku-meguri.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function obj(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  var save = store.get('save', null);
  if (!save || typeof save !== 'object' || save.v !== 2) save = { v: 2 };   // v1（15問の ころ）の 記録は 作り直しに つき はじめから
  save.stars = obj(save.stars); save.hints = obj(save.hints); save.prac = obj(save.prac); save.seen = obj(save.seen); save.cards = obj(save.cards);
  save.daily = save.daily && typeof save.daily === 'object' ? save.daily : null;
  var settings = obj(store.get('settings', null));
  function persist() { store.set('save', save); }
  if (settings.music === undefined) settings.music = true;
  if (settings.sfx === undefined) settings.sfx = true;
  Snd.setMusic(settings.music !== false); Snd.setSfx(settings.sfx !== false);

  var TOTAL = D.mains.length * 3;
  function starOf(id) { var n = save.stars[id]; return n === 1 || n === 2 || n === 3 ? n : 0; }
  function solved(id) { return starOf(id) > 0; }
  function chStars(c) { return D.mainsOf(c.id).reduce(function (a, p) { return a + starOf(p.id); }, 0); }
  function chSolved(c) { return D.mainsOf(c.id).filter(function (p) { return solved(p.id); }).length; }
  function totalStars() { return D.mains.reduce(function (a, p) { return a + starOf(p.id); }, 0); }
  function hasCard(c) { return !!save.cards[c.id]; }
  function cardCount() { return D.chapters.filter(hasCard).length; }
  /* カード ＝ 初級と 中級を といたら（次の 神社が ひらく）。金の しるし ＝ その 神社の 本番を ぜんぶ といたら */
  function cardReady(c) { var ms = D.mainsOf(c.id).filter(function (p) { return p.lv === 'a' || p.lv === 'b'; }); return ms.length > 0 && ms.every(function (p) { return solved(p.id); }); }
  function isGold(c) { var ms = D.mainsOf(c.id); return hasCard(c) && ms.length > 0 && ms.every(function (p) { return solved(p.id); }); }
  function goldCount() { return D.chapters.filter(isGold).length; }
  function chOpen(c) { return c.index === 0 || hasCard(D.chapters[c.index - 1]); }
  function pracDone(c) { var p = D.practiceOf(c.id); return !p || !!save.prac[p.id]; }
  function problemOpen(p) {
    if (p.kind === 'practice') return true;
    if (solved(p.id)) return true;
    var ms = D.mainsOf(p.ch), i = ms.indexOf(p);
    return i === 0 ? pracDone(p.chapter) : solved(ms[i - 1].id);
  }
  function starText(n, max) { var s = ''; for (var i = 0; i < (max || 3); i++) s += i < n ? '★' : '<i>★</i>'; return s; }
  /* √ の あとの 数字に 上の 線を つける（数式らしく） */
  function mathHTML(t) { return esc(t).replace(/√(\d+)/g, '<span class="sq">√<span class="rad">$1</span></span>'); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  D.chapters.forEach(function (c) { if (!hasCard(c) && cardReady(c)) { save.cards[c.id] = D.dateStr(new Date()); persist(); } });   // 前の きまり（ぜんぶ とく）の ころの 記録にも カードを わたす

  /* ---------- 絵（鳥居） ---------- */
  function toriiSVG(color) {
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#2B2118" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M5 14 Q32 7 59 14 L56 21 H8Z" fill="' + color + '"/><rect x="11" y="27" width="42" height="5.5" fill="' + color + '"/>' +
      '<rect x="16" y="21" width="6.5" height="36" fill="' + color + '"/><rect x="41.5" y="21" width="6.5" height="36" fill="' + color + '"/>' +
      '<rect x="13" y="54" width="12.5" height="5" fill="#2B2118"/><rect x="38.5" y="54" width="12.5" height="5" fill="#2B2118"/></g></svg>';
  }
  /* 崩し方カード：お手本の 図（さいごの コマ）を 小さく かく */
  function cardHTML(c, got, withId) {      /* id は カード帳の 中だけ（同じ id を 2つ 作らない） */
    var idAttr = withId ? ' id="card-' + c.id + '"' : '';
    if (!got) return '<div class="tcard none"' + idAttr + '><div class="tcard-art q">？</div><div class="tcard-body"><small>' + c.name + '</small><b>？？？技</b><span>' + c.name + 'の 初級と 中級を とくと もらえる</span></div></div>';
    var gold = isGold(c);
    return '<div class="tcard' + (gold ? ' gold' : '') + '"' + idAttr + ' style="--tc:' + c.color + '"><div class="tcard-art"><canvas data-ch="' + c.id + '" width="10" height="10"></canvas><i>印</i></div>' +
      '<div class="tcard-body"><small>' + c.name + '</small><b>' + c.tech + '</b><span>' + mathHTML(c.rule) + '</span>' +
      (gold ? '<em class="gold-mark">★ 金の しるし（全問クリア）</em>' : '<em class="gold-todo">のこりの 本番も とくと 金の しるし（' + chSolved(c) + ' / ' + D.mainsOf(c.id).length + ' 問）</em>') + '</div></div>';
  }
  function introState(it, sc, u) { var b = sc.b || sc.a, s = {}; for (var k in sc.a) s[k] = sc.a[k] + (b[k] - sc.a[k]) * u; return s; }
  function drawCardArts(root) {
    Array.prototype.forEach.call(root.querySelectorAll('canvas[data-ch]'), function (cv) {
      var it = D.intro[cv.getAttribute('data-ch')]; if (!it) return;
      var w = cv.parentNode.clientWidth || 104, h = cv.parentNode.clientHeight || 84, r = Math.min(3, window.devicePixelRatio || 1), sc = it.scenes[it.scenes.length - 1];
      cv.width = w * r; cv.height = h * r; cv.style.width = w + 'px'; cv.style.height = h + 'px';
      var x = cv.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0);
      Fig.draw(x, it.build(introState(it, sc, 1)), it.view, w, h, { mini: true, pad: 12, aux: sc.aux, hl: sc.hl, bare: true });
    });
  }

  /* ---------- 曲の 場面：タイトル・道のり・神社＝map／問題＝think／お手本＝intro（第2部は 2 つき） ---------- */
  function partNo(c) { var i = 0; if (c) D.parts.forEach(function (pt, k) { if (pt.id === c.part) i = k; }); return i ? String(i + 1) : ''; }
  function music() {
    var s = 'map';
    if (!$('intro').hidden && IN.ch) s = 'intro' + partNo(IN.ch);
    else if (cur === 'play' && P) s = 'think' + partNo(P.chapter);
    else if (cur === 'shrine') s = 'map' + partNo(shrineCh);
    Snd.setScene(s);
  }
  function refreshSound() {
    var m = $('btn-music'), f = $('btn-sfx');
    m.setAttribute('aria-pressed', settings.music ? 'true' : 'false'); m.textContent = '音楽 ' + (settings.music ? 'オン' : 'オフ');
    f.setAttribute('aria-pressed', settings.sfx ? 'true' : 'false'); f.textContent = '効果音 ' + (settings.sfx ? 'オン' : 'オフ');
  }

  /* ---------- 画面の 切りかえ ---------- */
  var SCREENS = ['title', 'map', 'shrine', 'play', 'book'], cur = 'title';
  function show(name) {
    if (cur !== name) Snd.sfx('nav');
    cur = name;
    if (name !== 'play') $('clear').hidden = true;
    SCREENS.forEach(function (n) { $('scr-' + n).hidden = n !== name; });
    if (name === 'title') refreshTitle();
    if (name === 'map') refreshMap();
    if (name === 'book') refreshBook();
    if (name === 'play') { resizeFig(); loop(); }
    music();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function today() { return D.dateStr(new Date()); }
  function dailyProblem() { return D.mains[D.dailyIndex(today())]; }
  function refreshTitle() {
    $('start-sub').textContent = 'カード ' + cardCount() + ' / ' + D.chapters.length + '・★ ' + totalStars() + ' / ' + TOTAL;
    var d = save.daily, done = d && d.date === today() && d.done;
    $('btn-daily').classList.toggle('done', !!done);
    $('daily-sub').innerHTML = done ? 'とけた！ ' + starText(d.stars).replace(/<i>★<\/i>/g, '☆') + '・また あした' : 'まだ・みんな 同じ 1問';
  }

  /* ---------- 道のり（部 → 神社が 一本道に ならぶ） ---------- */
  function currentChapter() {
    for (var i = 0; i < D.chapters.length; i++) if (!hasCard(D.chapters[i])) return D.chapters[i];
    return null;
  }
  var openSeen = -1;
  function refreshMap() {
    var nOpen = D.chapters.filter(chOpen).length;
    if (openSeen >= 0 && nOpen > openSeen) setTimeout(function () { Snd.sfx('unlock'); }, 350);      // 神社が ひらいた
    openSeen = nOpen;
    $('map-stars').textContent = '★ ' + totalStars() + ' / ' + TOTAL;
    var now = currentChapter(), html = '';
    D.parts.forEach(function (pt) {
      var chs = D.chaptersOf(pt.id);
      if (pt.soon || !chs.length) {
        html += '<div class="part soon" id="part-' + pt.id + '" aria-disabled="true"><div class="part-h"><b>' + pt.name + '</b><span>' + pt.title + '</span><small>' + pt.sub + '</small></div>' +
          '<div class="soon-box">つづきは じゅんび中</div></div>';
        return;
      }
      var got = chs.filter(hasCard).length;
      html += '<div class="part" id="part-' + pt.id + '"><div class="part-h"><b>' + pt.name + '</b><span>' + pt.title + '</span><small>' + pt.sub + '・カード ' + got + ' / ' + chs.length + '</small></div><ol class="stops">';
      chs.forEach(function (c, i) {
        var open = chOpen(c), card = hasCard(c), gold = isGold(c), isNow = now && now.id === c.id;
        html += '<li class="stop' + (card ? ' done' : isNow ? ' now' : '') + (gold ? ' gold' : '') + (open ? '' : ' locked') + '"><span class="stop-no">' + (gold ? '金' : card ? '済' : c.index + 1) + '</span>' +
          (isNow ? '<img class="stop-kyuppo" src="img/kyuppo.svg" alt="いま ここ">' : '') +
          '<button class="pin' + (open ? '' : ' locked') + '" id="pin-' + c.id + '" aria-label="' + c.name + (open ? '' : '（まだ ひらいていない）') + '">' + toriiSVG(c.color) +
          '<b>' + c.name + '</b>' +
          (open ? '<span class="pin-tech">' + c.tech + (card ? '　<span class="pin-seal">カード ㊞</span>' : '') + (gold ? '<span class="pin-gold">★ 金の しるし</span>' : '') + '</span><span class="pin-sub">★ ' + chStars(c) + ' / ' + D.mainsOf(c.id).length * 3 + '・' + esc(c.lead) + '</span>'
            : '<span class="pin-tech">？？？技</span><span class="pin-sub">' + D.chapters[c.index - 1].name + 'の 初級と 中級を とくと ひらく</span>') +
          '</button></li>';
      });
      html += '<li class="stop goal' + (got === chs.length ? ' done' : '') + '"><span class="stop-no">★</span><div class="goal-box"><b>' + pt.name + ' ゴール</b><span>' +
        (got === chs.length ? 'カードが ' + chs.length + 'まい そろった！ ' + pt.title + '、めんきょ かいでん。' : 'カードを ' + chs.length + 'まい あつめると「' + pt.title + '」めんきょ かいでん。') + ' 金の しるし ' + chs.filter(isGold).length + ' / ' + chs.length + '</span></div></li></ol></div>';
    });
    var all = D.chapters.every(hasCard), golds = goldCount();
    html += '<div class="final' + (all ? ' done' : '') + '" id="final-goal"><b>' + (all ? 'ぜんぶの 道を めぐった！' : 'さいごの ゴール') + '</b><span>' +
      (all ? '崩し方カード ' + D.chapters.length + 'まい、ぜんぶ そろった。キュッポは 算額めいじん！ 金の しるし ' + golds + ' / ' + D.chapters.length : 'ぜんぶの 神社で カードを もらうと「ぜんぶの 道を めぐった！」。いま ' + cardCount() + ' / ' + D.chapters.length + ' まい') + '</span></div>';
    $('road').innerHTML = html;
    D.chapters.forEach(function (c) { var b = $('pin-' + c.id); if (b) b.addEventListener('click', function () { tapShrine(c); }); });
  }
  function tapShrine(c) {
    if (!chOpen(c)) { var pv = D.chapters[c.index - 1]; kyuSay(pv.name + 'の 初級と 中級を とくと ひらくよ'); $('map-note').textContent = pv.name + 'の 初級と 中級を といて カードを もらうと、' + c.name + 'への 道が ひらく。'; return; }
    openShrine(c);
    if (!save.seen[c.id] && D.intro[c.id]) openIntro(c);          // はじめて 入る 神社では、まず お手本
  }

  /* ---------- 神社（お手本 → ためし → 本番） ---------- */
  var shrineCh = D.chapters[0];
  function openShrine(c) {
    if (typeof c === 'string') c = D.chapter(c);
    shrineCh = c;
    var ms = D.mainsOf(c.id), pr = D.practiceOf(c.id);
    $('shrine-name').textContent = c.name;
    $('shrine-stars').textContent = '★ ' + chStars(c) + ' / ' + ms.length * 3;
    $('shrine-art').innerHTML = toriiSVG(c.color);
    $('shrine-theme').textContent = c.tech;
    $('shrine-lead').innerHTML = mathHTML(c.rule + '。');
    var grid = $('ema-grid'); grid.innerHTML = '';
    function tile(id, no, title, sub, cls, fn, label) {
      var b = document.createElement('button');
      b.className = 'ema ' + cls; b.id = id; b.setAttribute('aria-label', label);
      b.innerHTML = '<span class="ema-no">' + no + '</span><span class="ema-t">' + title + '</span><span class="ema-s">' + sub + '</span>';
      b.addEventListener('click', fn); grid.appendChild(b);
    }
    if (D.intro[c.id]) tile('ema-anim', 'お手本', c.tech + 'を 見る', save.seen[c.id] ? '見た' : 'まず ここ', 'anim' + (save.seen[c.id] ? ' done' : ''), function () { openIntro(c); }, 'お手本アニメ：' + c.tech);
    if (pr) tile('ema-' + pr.id, 'ためし', pr.title, save.prac[pr.id] ? 'できた' : 'れんしゅう', 'prac' + (save.prac[pr.id] ? ' done' : ''), function () { startProblem(pr, 'shrine'); }, 'ためし：' + pr.title);
    ms.forEach(function (p) {
      var open = problemOpen(p);
      tile('ema-' + p.id, p.level, open ? p.title : (ms.indexOf(p) === 0 ? 'ためしを やると ひらく' : 'まえの 問題を といてね'), starText(starOf(p.id)),
        (solved(p.id) ? 'done' : '') + (open ? '' : ' locked'), function () {
          if (!problemOpen(p)) { kyuSay(ms.indexOf(p) === 0 ? 'さきに「ためし」を やってみよう' : 'まえの 問題を とくと ひらくよ'); return; }
          startProblem(p, 'shrine');
        }, p.level + ' ' + p.title + (open ? '' : '（まだ ひらいていない）'));
    });
    var line = $('shrine-seal'), got = hasCard(c);
    line.classList.toggle('got', got);
    line.innerHTML = got ? cardHTML(c, true) : '<span>初級と 中級を とくと、崩し方カード「' + c.tech + '」が もらえて 次の 神社が ひらく。本番を ぜんぶ とくと 金の しるし。いま ' + chSolved(c) + ' / ' + ms.length + ' 問</span>';
    show('shrine');
    drawCardArts(line);
  }

  /* ---------- 崩し方カード帳 ---------- */
  function refreshBook() {
    $('book-stars').textContent = cardCount() + ' / ' + D.chapters.length + ' まい';
    $('book').innerHTML = D.parts.map(function (pt) {
      var chs = D.chaptersOf(pt.id); if (!chs.length) return '';
      return '<h3 class="book-part"><b>' + pt.name + '</b>' + pt.title + '</h3>' + chs.map(function (c) { return cardHTML(c, hasCard(c), true); }).join('');
    }).join('');
    drawCardArts($('book'));
  }
  var bookFrom = 'title';

  /* ---------- 問題 ---------- */
  var P = null, S = null, Gm = null, G0 = null, from = 'shrine', practice = false;
  var aux = [], auxMode = false, sel = null, hintsUsed = 0, hintTab = 0, input = '', done = false, wrong = 0, clearOnKey = false;
  var view = { zoom: 1, panX: 0, panY: 0, top: 0 }, touched = false, grab = null;
  var cv = $('fig'), ctx = cv.getContext('2d'), fw = 300, fh = 300, dpr = 1, dirty = true, raf = 0;

  function startProblem(p, src) {
    P = p; from = src; practice = p.kind === 'practice'; S = D.newState(p); Gm = p.build(S); G0 = Gm;
    aux = []; auxMode = false; sel = null; input = ''; done = false; wrong = 0; clearOnKey = false; touched = false; grab = null;
    hintsUsed = practice ? 3 : solved(p.id) ? 0 : Math.min(3, Math.max(0, save.hints[p.id] | 0)); hintTab = practice ? 0 : Math.max(0, hintsUsed - 1);
    view = { zoom: 1, panX: 0, panY: 0, top: 0 };
    var c = p.chapter;
    $('p-shrine').textContent = (src === 'daily' ? '今日の算額・' : '') + c.name + '（' + c.tech + '）';
    $('p-title').textContent = p.level + '　' + p.title;
    $('p-text').innerHTML = mathHTML(p.q);
    $('scr-play').classList.toggle('root', !!p.root);
    $('p-move').textContent = (p.movable ? '● ' : '') + p.move;
    $('p-move').classList.toggle('fixed', !p.movable);
    $('ans-unit').textContent = p.unit || '';
    $('sei').hidden = true; $('clear').hidden = true;
    buildWatch(); refreshTools(); refreshInput();
    try { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); } catch (e) {}   // 前の 画面の ボタンに フォーカスが のこると Enter で 答えられない
    show('play');
    msg('');
  }
  function leavePlay() {
    $('clear').hidden = true;
    if (from === 'daily') show('title'); else openShrine(P.chapter);
  }

  /* 「かわる／かわらない」の 札：動かせる 問題だけ。たずねている ものは ？（ためし・正解の あとは 数字） */
  function buildWatch() {
    var box = $('watch');
    box.hidden = !(P.movable && P.watch.length);
    box.innerHTML = '';
    if (box.hidden) return;
    P.watch.forEach(function (wt) {
      var e = document.createElement('span');
      e.className = 'chip ' + (wt.same ? 'same' : 'chg');
      e.innerHTML = '<em>' + (wt.same ? 'かわらない' : 'かわる') + '</em><b></b><i></i>';
      e.querySelector('b').textContent = wt.t;
      box.appendChild(e);
    });
    updateWatch();
  }
  function updateWatch() {
    if (!P || !P.movable) return;
    var chips = $('watch').children;
    for (var i = 0; i < P.watch.length; i++) {
      var wt = P.watch[i], v = wt.f(Gm), hideV = wt.ask && !practice && !done;
      chips[i].setAttribute('data-v', String(v));
      chips[i].querySelector('i').textContent = (hideV ? '？' : D.fmt(v, wt)) + (wt.same && touched ? '（そのまま！）' : '');
      chips[i].classList.toggle('lit', !!(wt.same && touched));
      chips[i].classList.toggle('moved', !wt.same && Math.abs(v - wt.f(G0)) > 0.05);
    }
  }

  function refreshTools() {
    $('p-stars').innerHTML = practice ? '<span class="prac-tag">れんしゅう</span>' : starText(D.starsFor(hintsUsed));
    $('p-stars').setAttribute('aria-label', practice ? 'れんしゅう（★なし）' : 'もらえる ★ ' + D.starsFor(hintsUsed));
    $('btn-aux').setAttribute('aria-pressed', auxMode ? 'true' : 'false');
    $('aux-n').textContent = aux.length + ' / ' + D.MAX_LINES + ' 本';
    $('btn-undo').disabled = !aux.length;
    $('fig-tip').hidden = !auxMode;
    $('fig-tip').textContent = sel ? 'もう 1つ 点を タップ' : '点を 2つ タップして 線を ひこう';
    $('btn-hint').disabled = hintsUsed >= 3;
    $('hint-main').textContent = hintsUsed >= 3 ? 'ヒント' : 'ヒント' + '①②③'[hintsUsed];
    $('hint-sub').textContent = practice ? '下に ぜんぶ あるよ' : hintsUsed >= 3 ? 'ぜんぶ 見た' : hintsUsed >= 2 ? '★は へらない' : '★が 1つ へる';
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
      $('hint-text').innerHTML = mathHTML((hintTab === 0 ? '光っている 線に 注目。' : hintTab === 1 ? '使う 技：' : '式：') + P.hints[hintTab]);
    }
    if (was !== box.hidden) resizeFig();
    dirty = true;
  }
  function refreshInput() { $('ans-view').innerHTML = mathHTML(input); $('ans-box').classList.remove('bad'); }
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
    aux.push([a, b]); Snd.sfx('line');
    if (hintsUsed && P.hintLines.some(function (h) { return sameLine(h, [a, b]); })) msg('いい 線！');
    return true;
  }
  function toggleAux() {
    if (done) return;
    if (!auxMode && aux.length >= D.MAX_LINES) { msg('補助線は 3本まで。1本 けしてから ひこう', true); return; }
    auxMode = !auxMode; sel = null; refreshTools();
  }
  function undoAux() { if (!aux.length || done) return; aux.pop(); sel = null; Snd.sfx('erase'); refreshTools(); }
  function tapPoint(name) {
    if (!sel) { sel = name; Snd.sfx('select'); }
    else if (sel === name) sel = null;
    else { addAux(sel, name); sel = null; if (aux.length >= D.MAX_LINES) auxMode = false; }
    refreshTools();
  }

  /* ヒント */
  function useHint() {
    if (done || hintsUsed >= 3) return;
    hintsUsed++; hintTab = hintsUsed - 1; Snd.sfx('hint');
    if (!solved(P.id)) { save.hints[P.id] = hintsUsed; persist(); }
    refreshTools();
  }

  /* 数字キー */
  function pressKey(k) {
    if (done) return;
    if (clearOnKey) { input = ''; clearOnKey = false; }
    Snd.sfx(k === 'del' ? 'del' : 'key');
    var parts = input.split('/'), side = parts[parts.length - 1], run = /(\d*)$/.exec(side)[1];
    if (k === 'del') input = input.slice(0, -1);
    else if (k === '/') { if (input.length && input.indexOf('/') < 0 && input.length < 9 && !/√$/.test(input)) input += '/'; }
    else if (k === '√') { if (P.root && side.indexOf('√') < 0 && input.length < 9) input += '√'; }      // √ は 分子・分母に 1つずつまで
    else if (/^\d$/.test(k)) {
      if (run === '0' && !/√0$/.test(side)) input = input.slice(0, -1) + k;          // 0 の あとは 置きかえ（007 を 作らない）
      else if (run.length < 4 && input.length < 10) input += k;
    }
    refreshInput();
  }
  function submit() {
    if (done) return;
    Snd.sfx('submit');
    var a = G.parseAnswer(input, P.root);
    if (!a) { msg(input ? (P.root ? '「3√2」「√3/2」「9/4」の ように 入れてね' : '分数は「9/4」のように 入れてね') : '数字キーで 答えを 入れてね', true); Snd.sfx(input ? 'wrong' : 'submit'); if (input) wrongShake(); return; }
    if (G.sameAnswer(a, P.ans)) correct();
    else {
      wrong++; Snd.sfx('wrong');
      if (practice) { hintTab = Math.min(2, wrong); refreshTools(); msg('おしい！ 下の ヒントを 見てみよう', true); }
      else msg(wrong >= 3 && hintsUsed < 3 ? 'ちがうみたい。ヒントも 使えるよ' : 'ちがうみたい。もう いちど！', true);
      wrongShake();
    }
  }
  function wrongShake() { var b = $('ans-box'); b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); clearOnKey = true; }

  function ansText(p) { return G.ansText(p.ans) + (p.unit || ''); }
  function correct() {
    done = true; auxMode = false; sel = null;
    var c = P.chapter, stars = practice ? 0 : D.starsFor(hintsUsed), newCard = false, newGold = false, d = today(), wasGold = isGold(c);
    if (practice) save.prac[P.id] = true;
    else {
      save.stars[P.id] = Math.max(starOf(P.id), stars);
      delete save.hints[P.id];
      if (from === 'daily' && dailyProblem().id === P.id) {
        var old = save.daily && save.daily.date === d && save.daily.done ? save.daily.stars : 0;
        save.daily = { date: d, id: P.id, done: true, stars: Math.max(old, stars) };
      }
      if (!hasCard(c) && cardReady(c)) { save.cards[c.id] = d; newCard = true; }
      newGold = !wasGold && isGold(c);
    }
    persist();
    refreshTools(); updateWatch();
    $('sei').hidden = false;
    Snd.jingle('correct');
    if (newCard || newGold) setTimeout(function () { Snd.jingle(newGold ? 'gold' : 'card'); }, REDUCE ? 300 : 900);
    kyuSay(newCard ? 'やったー！「' + c.tech + '」の カードだ' : newGold ? 'ぜんぶ クリア！ 金の しるしだ' : practice ? 'できた！ つぎは 本番だよ' : stars === 3 ? '正解！ ひらめいたね〜' : '正解！ やったね', { pos: 'top', ms: 1800 });
    var gClear = Gm;
    setTimeout(function () { if (done && cur === 'play') openClear(stars, newCard, gClear, newGold); }, REDUCE ? 150 : 750);
  }

  function nextProblem() {
    if (from === 'daily') return null;
    var ms = D.mainsOf(P.ch);
    if (practice) return ms[0] || null;
    var i = ms.indexOf(P);
    return i >= 0 && i < ms.length - 1 ? ms[i + 1] : null;
  }
  var backToMap = false;
  function openClear(stars, newCard, g, newGold) {
    var c = P.chapter;
    $('clear-title').textContent = practice ? 'できた！' : '正解！';
    $('clear-stars').innerHTML = practice ? '<span class="prac-tag">れんしゅう クリア</span>' : starText(stars);
    $('clear-stars').setAttribute('aria-label', practice ? 'れんしゅう クリア' : '★ ' + stars);
    /* 同じ 値を べつの 書き方で 入れた とき（√8・6/√2・96/10 など）：正解に して、すっきりした 形を 一言 */
    var typed = input, canon = G.ansText(P.ans), other = typed && typed !== canon;
    $('clear-ans').innerHTML = mathHTML('答え ' + ansText(P) + (practice ? '（つぎは 本番の 初級）' : hintsUsed ? '（ヒント ' + hintsUsed + '回）' : '（ヒントなし）')) +
      (other ? '<span class="same-as" id="same-as">' + mathHTML(typed + ' も 正解！ ' + canon + ' とも 書けるよ。') + '</span>' : '');
    var cg = $('card-get'); cg.hidden = !(newCard || newGold);
    if (newCard || newGold) cg.innerHTML = '<p>' + (newCard ? c.name + 'の 初級と 中級を といた！ 崩し方カードを もらったよ。' + (D.chapters[c.index + 1] ? '次の 神社も ひらいた。' : '') : '') + (newGold ? c.name + 'の 本番を ぜんぶ クリア！ カードに 金の しるしが ついた。' : '') + '</p>' + cardHTML(c, true);
    var ol = $('steps'); ol.innerHTML = '';
    P.steps.forEach(function (st, i) {
      var li = document.createElement('li'); li.setAttribute('data-n', i + 1);
      var cx = document.createElement('canvas'), p = document.createElement('p');
      p.innerHTML = mathHTML(st.text); li.appendChild(cx); li.appendChild(p); ol.appendChild(li);
      var w = window.innerWidth < 375 ? 128 : 150, h = window.innerWidth < 375 ? 106 : 124, r = Math.min(3, window.devicePixelRatio || 1);
      cx.style.width = w + 'px'; cx.style.height = h + 'px';
      cx.width = w * r; cx.height = h * r;
      var x = cx.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0);
      Fig.draw(x, g, fitView(g, P.view), w, h, { mini: true, pad: 15, hl: st.lines, rights: st.rights, marks: st.marks });
    });
    var nx = nextProblem(), nextCh = D.chapters[c.index + 1];
    $('clear-next').textContent = nx ? (practice ? '本番（初級）へ' : 'つぎの 問題へ') : from === 'daily' ? 'タイトルへ' : hasCard(c) && nextCh ? 'つぎの 神社へ' : '道のりへ';
    backToMap = from !== 'daily' && newCard && !!nx && !!nextCh;        // カードを もらった ところ：のこりの 本番へ 進むか、次の 神社へ 行くか えらべる
    $('clear-back').textContent = from === 'daily' ? '道のりへ' : backToMap ? 'つぎの 神社へ' : '神社へ';
    $('clear').hidden = false;
    drawCardArts(cg);
    $('clear').querySelector('.sheet').scrollTop = 0;
    try { $('clear-next').focus({ preventScroll: true }); } catch (e) {}
    $('clear').querySelector('.sheet').scrollTop = 0;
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
    var wb = $('watch'), top = wb.hidden ? 0 : Math.min(fh * 0.4, wb.offsetHeight + 4);
    var ch = cv.width !== Math.round(fw * dpr) || cv.height !== Math.round(fh * dpr) || top !== view.top;
    view.top = top;
    if (cv.width !== Math.round(fw * dpr) || cv.height !== Math.round(fh * dpr)) { cv.width = Math.round(fw * dpr); cv.height = Math.round(fh * dpr); }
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
      zoom: view.zoom, panX: view.panX, panY: view.panY, top: view.top, aux: aux, hint: hint, sel: sel, auxMode: auxMode,
      scale: figScale(), t: t || 0, pulse: !REDUCE && !done, touched: touched || done, grab: grab
    });
    $('btn-zoom').hidden = view.zoom <= 1.01;
  }
  function loop() {
    cancelAnimationFrame(raf);
    (function tick(t) {
      if (cur !== 'play') return;
      var anim = !REDUCE && !done && ((P.movable && !touched) || hintsUsed >= 1);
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
    var nz = G.clamp(z, 1, 4), k = nz / base.zoom, cy = (fh + view.top) / 2;
    view.zoom = nz;
    view.panX = x - fw / 2 - (x0 - fw / 2 - base.panX) * k;
    view.panY = y - cy - (y0 - cy - base.panY) * k;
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
    Gm = P.build(S); dirty = true; updateWatch();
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
    else if (h) { var s1 = T().toS(Gm.P[h]); drag = { name: h, ox: pos.x - s1.x, oy: pos.y - s1.y, id: e.pointerId, moved: true }; grab = h; touched = true; cv.style.cursor = 'grabbing'; dirty = true; updateWatch(); Snd.sfx('grab'); }
    else {
      drag = { pan: true, x: pos.x, y: pos.y, px: view.panX, py: view.panY, id: e.pointerId };
      if (!P.movable && !auxMode && !done && view.zoom <= 1 && nearest(pos, function () { return true; }, 30)) { msg('この 図は うごかない（形が 1つに 決まる）'); Snd.sfx('fixed'); }
    }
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
      grab = drag.name; touched = true; Snd.sfx('grab');
    }
    if (drag.name && drag.moved) dragTo(pos);
  });
  function endPtr(e) {
    if (!ptrs[e.pointerId]) return;
    delete ptrs[e.pointerId]; nPtr = Object.keys(ptrs).length;
    if (pinch) { if (nPtr < 2) pinch = null; drag = null; return; }
    if (drag && drag.id === e.pointerId) {
      if (drag.tap && !drag.moved && e.type === 'pointerup') tapPoint(drag.tap);
      else if (drag.name && drag.moved) Snd.sfx('release');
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
  $('btn-zoom').addEventListener('click', function () { view.zoom = 1; view.panX = 0; view.panY = 0; dirty = true; });
  if (window.ResizeObserver) new ResizeObserver(function () { if (cur === 'play') resizeFig(); }).observe($('p-fig'));
  addEventListener('resize', function () { if (cur === 'play') resizeFig(); if (!$('intro').hidden) sizeIntro(); });

  /* ---------- お手本アニメ（章の はじめ。動画の かわりに 本物の 図を 動かす） ---------- */
  var IN = { ch: null, it: null, t: 0, total: 0, idx: 0, done: false, raf: 0, last: 0, w: 320, h: 200, capI: -1 };
  var icv = $('intro-cv'), ictx = icv.getContext('2d');
  function openIntro(c) {
    var it = D.intro[c.id]; if (!it) return;
    IN.ch = c; IN.it = it; IN.t = 0; IN.idx = 0; IN.done = false; IN.capI = -1;
    IN.total = it.scenes.reduce(function (a, s) { return a + s.d; }, 0);
    $('intro-shrine').textContent = c.name + 'の お手本';
    $('intro-title').textContent = c.tech;
    $('intro-step').hidden = !REDUCE;
    var wb = $('intro-watch'); wb.innerHTML = '';
    it.watch.forEach(function (wt) {
      var e = document.createElement('span'); e.className = 'chip ' + (wt.same ? 'same' : 'chg');
      e.innerHTML = '<em>' + (wt.same ? 'かわらない' : 'かわる') + '</em><b></b><i></i>'; e.querySelector('b').textContent = wt.t; wb.appendChild(e);
    });
    $('intro').hidden = false; music();
    sizeIntro(); introButtons(); renderIntro();
    $('intro-go').focus();
    cancelAnimationFrame(IN.raf); IN.last = 0;
    if (!REDUCE) IN.raf = requestAnimationFrame(introTick);
  }
  function sizeIntro() {
    var st = icv.parentNode.getBoundingClientRect(), r = Math.min(3, window.devicePixelRatio || 1);
    IN.w = Math.max(200, st.width - 4); IN.h = Math.round(Math.min(IN.w * 0.8, Math.max(150, window.innerHeight * 0.34)));
    icv.style.height = IN.h + 'px';
    icv.width = Math.round(IN.w * r); icv.height = Math.round(IN.h * r); IN.r = r;
    if (IN.it) renderIntro();
  }
  function introTick(now) {
    if ($('intro').hidden) return;
    var dt = IN.last ? Math.min(0.1, (now - IN.last) / 1000) : 0; IN.last = now;
    if (!IN.done) { IN.t += dt; if (IN.t >= IN.total) { IN.t = IN.total; IN.done = true; markSeen(); introButtons(); } }
    renderIntro();
    IN.raf = requestAnimationFrame(introTick);
  }
  function introScene() {
    var sc = IN.it.scenes, i, acc = 0;
    if (REDUCE) return { i: IN.idx, u: 1 };
    for (i = 0; i < sc.length; i++) { if (IN.t < acc + sc[i].d || i === sc.length - 1) return { i: i, u: G.clamp((IN.t - acc) / sc[i].d, 0, 1) }; acc += sc[i].d; }
    return { i: 0, u: 0 };
  }
  function renderIntro() {
    var it = IN.it, at = introScene(), sc = it.scenes[at.i];
    /* 動きは コマの まん中 60% で（はじめと おわりに 読む 間を とる） */
    var mv = G.clamp((at.u - 0.2) / 0.6, 0, 1), e = REDUCE ? 1 : mv * mv * (3 - 2 * mv);
    var g = it.build(introState(it, sc, e)), c = ictx;
    c.setTransform(IN.r, 0, 0, IN.r, 0, 0); c.clearRect(0, 0, IN.w, IN.h);
    var moving = !!sc.finger && sc.b && mv > 0 && mv < 1, bigFs = Math.round(G.clamp(IN.w / 16, 17, 26));
    var Tr = Fig.draw(c, g, it.view, IN.w, IN.h, { pad: 22, top: bigFs + 14, scale: G.clamp(IN.w / 330, 1, 1.5), aux: sc.aux, hl: sc.hl, marks: sc.marks, rights: sc.rights, touched: true, grab: moving ? sc.finger : null });
    if (sc.finger && g.P[sc.finger] && !g.P[sc.finger].hide) { var q = Tr.toS(g.P[sc.finger]); finger(c, q.x + 12, q.y + 20, 0.8); }
    if (sc.big && (REDUCE || at.u > 0.3)) {
      var al = REDUCE ? 1 : G.clamp((at.u - 0.3) / 0.15, 0, 1), fs = bigFs;
      c.save(); c.globalAlpha = al; c.font = '900 ' + fs + 'px ' + Fig.font; c.textAlign = 'center'; c.textBaseline = 'middle';
      var tw = c.measureText(sc.big).width + 26, bx = IN.w / 2 - tw / 2, by = 6;
      c.fillStyle = '#fff'; c.strokeStyle = '#D6452B'; c.lineWidth = 2.5; rr(c, bx, by, tw, fs + 14, 10); c.fill(); c.stroke();
      c.fillStyle = '#D6452B'; c.fillText(sc.big, IN.w / 2, by + (fs + 14) / 2 + 1); c.restore();
    }
    if (IN.capI !== at.i) {
      IN.capI = at.i; $('intro-cap').innerHTML = mathHTML(sc.cap);
      $('intro').setAttribute('data-scene', at.i);
    }
    var chips = $('intro-watch').children;
    for (var i = 0; i < it.watch.length; i++) {
      var wt = it.watch[i], v = wt.f(g);
      chips[i].querySelector('i').textContent = D.fmt(v, wt);
      chips[i].setAttribute('data-v', String(v));
      chips[i].classList.toggle('lit', !!(wt.same && moving));
      chips[i].hidden = !isFinite(v);
    }
    $('intro-bar').style.width = (REDUCE ? (IN.idx + 1) / it.scenes.length * 100 : IN.t / IN.total * 100).toFixed(1) + '%';
  }
  function introButtons() {
    var pr = D.practiceOf(IN.ch.id), go = $('intro-go');
    go.textContent = pr && !save.prac[pr.id] ? 'ためしに やってみよう' : pr ? 'ためしを もう一度' : 'とじる';
    go.classList.toggle('ready', IN.done);
    $('intro-skip').textContent = IN.done ? 'とじる' : 'スキップ';
    if (REDUCE) $('intro-step').disabled = IN.idx >= IN.it.scenes.length - 1;
  }
  function markSeen() { if (!save.seen[IN.ch.id]) { save.seen[IN.ch.id] = true; persist(); } }
  function closeIntro(goPractice) {
    var c = IN.ch; cancelAnimationFrame(IN.raf);
    markSeen(); $('intro').hidden = true; music();
    var pr = D.practiceOf(c.id);
    if (goPractice && pr) startProblem(pr, 'shrine');
    else if (cur === 'shrine') openShrine(c);
  }
  $('intro-skip').addEventListener('click', function () { closeIntro(false); });
  $('intro-go').addEventListener('click', function () { closeIntro(true); });
  $('intro-again').addEventListener('click', function () { IN.t = 0; IN.idx = 0; IN.done = false; IN.capI = -1; IN.last = 0; introButtons(); renderIntro(); });
  $('intro-step').addEventListener('click', function () {
    if (IN.idx < IN.it.scenes.length - 1) IN.idx++;
    Snd.sfx('step');
    if (IN.idx >= IN.it.scenes.length - 1) { IN.done = true; markSeen(); }
    introButtons(); renderIntro();
  });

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
  $('btn-quit').addEventListener('click', leavePlay);
  /* 指・マウスで おした ボタンには フォーカスを のこさない（そのあとの Enter は「こたえる」に する） */
  function tool(id, f) { $(id).addEventListener('click', function (e) { if (e.detail > 0) this.blur(); f(); }); }
  tool('btn-aux', toggleAux); tool('btn-undo', undoAux); tool('btn-hint', useHint); tool('btn-ok', submit);
  $('btn-music').addEventListener('click', function () { settings.music = !settings.music; store.set('settings', settings); Snd.setMusic(settings.music); Snd.sfx('toggle'); refreshSound(); });
  $('btn-sfx').addEventListener('click', function () { settings.sfx = !settings.sfx; store.set('settings', settings); Snd.setSfx(settings.sfx); Snd.sfx('toggle'); refreshSound(); });
  /* ボタン全般：ほかの 音が 鳴らなかった ときだけ「こつ」 */
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('button') : null; if (b && !b.disabled && Snd.sinceSfx() > 60) Snd.sfx('btn'); });
  /* iPhone：ダブルタップ・つまむ 動きで ページごと 大きく ならない（図の 拡大は 図の 中で する） */
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });
  $('btn-del2').addEventListener('click', function (e) { if (e.detail > 0) this.blur(); pressKey('del'); });
  $('p-keys').addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('.key') : null; if (b) { if (e.detail > 0) b.blur(); pressKey(b.getAttribute('data-k')); } });
  $('clear-next').addEventListener('click', function () {
    var nx = nextProblem(); $('clear').hidden = true;
    if (nx) startProblem(nx, 'shrine'); else if (from === 'daily') show('title'); else show('map');
  });
  $('clear-back').addEventListener('click', function () {
    $('clear').hidden = true;
    if (from === 'daily' || backToMap) show('map'); else openShrine(P.chapter);
  });
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!$('tut').hidden) { if (e.key === 'Escape') closeTutorial(); else if (e.key === 'Enter') { e.preventDefault(); tutNext(); } return; }
    if (!$('intro').hidden) { if (e.key === 'Escape') closeIntro(false); return; }
    if (cur !== 'play' || !$('clear').hidden) return;
    if (/^\d$/.test(e.key)) { pressKey(e.key); e.preventDefault(); }
    else if (e.key === '/') { pressKey('/'); e.preventDefault(); }
    else if (e.key === 'r' || e.key === 'R' || e.key === '√') { pressKey('√'); e.preventDefault(); }      // PC：R キーで √
    else if (e.key === 'Backspace') { pressKey('del'); e.preventDefault(); }
    else if (e.key === 'Enter' && !(document.activeElement && document.activeElement.tagName === 'BUTTON' && document.activeElement.id !== 'btn-ok' && !document.activeElement.classList.contains('key'))) { submit(); e.preventDefault(); }
    else if (e.key === 'Escape') leavePlay();
  });

  /* ---------- 遊び方（5まい） ---------- */
  var TUT = [
    { t: '算額（さんがく）って？', p: 'むかしの 人は、とけた 図形の なぞを 絵馬に して 神社に かざった。それが 算額。キュッポは 町の 神社を めぐって、その なぞに ちょうせん するよ。' },
    { t: '神社で“崩し方”を 1つ 教わる', p: '神社は 一本道に ならんでいる。1つの 神社で、図形の 崩し方（考え方）を 1つ。お手本 → ためし → 本番（初級から）。初級と 中級を とくと カードが もらえて 次の 神社へ。ぜんぶ とくと 金の しるし。' },
    { t: '点を うごかして たしかめる', p: '黄色い 点は 指で うごかせる。うごかすと「かわる もの（青）」と「かわらない もの（赤）」が 出る。かわらない ものが、答えへの 手がかり。' },
    { t: '補助線を ひく', p: '「補助線」を おして、点を 2つ タップすると 線が ひける（1問 3本まで・けせる）。うまい 線 1本で、図が 知っている 形に 分かれる。' },
    { t: '数字キーで 答える', p: '答えは 整数か 分数（「9／4」の ように。約分 しなくても 正解）。まちがえても 何回でも OK。こまったら フクロウ神主の ヒント（使うと ★が へる）。' }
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
  function chipCv(c, x, y, same, label, val) {
    c.font = '800 19px ' + Fig.font; c.textAlign = 'left'; c.textBaseline = 'middle';
    var tag = same ? 'かわらない' : 'かわる', w1 = c.measureText(tag).width + 16, w2 = c.measureText(label + ' ' + val).width + 18;
    c.fillStyle = same ? '#D6452B' : '#1F6FB8'; rr(c, x, y, w1 + w2, 32, 16); c.fill();
    c.fillStyle = '#fff'; rr(c, x + w1, y + 3, w2 - 3, 26, 13); c.fill();
    c.fillStyle = '#fff'; c.fillText(tag, x + 9, y + 17); c.fillStyle = same ? '#D6452B' : '#1F6FB8'; c.fillText(label + ' ' + val, x + w1 + 8, y + 17);
    return w1 + w2;
  }
  function drawTutCv(t) {
    var c = $('tut-cv').getContext('2d'), W = 560, H = 300, p, s, g, i;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    var ph = REDUCE ? 0.6 : (t / 1000) % 4;
    if (tutStep === 0) {
      c.save(); c.translate(196, 26); c.strokeStyle = '#2B2118'; c.lineWidth = 4; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(0, 70); c.lineTo(84, 20); c.lineTo(168, 70); c.lineTo(168, 236); c.lineTo(0, 236); c.closePath(); c.fillStyle = '#FFF6E0'; c.fill(); c.stroke();
      c.beginPath(); c.arc(84, 44, 5, 0, 7); c.fillStyle = '#2B2118'; c.fill();
      c.lineWidth = 3.4; c.beginPath(); c.moveTo(30, 196); c.lineTo(138, 196); c.lineTo(84, 96); c.closePath(); c.fillStyle = 'rgba(245,194,27,.4)'; c.fill(); c.stroke();
      c.setLineDash([7, 6]); c.strokeStyle = '#1F6FB8'; c.beginPath(); c.moveTo(84, 96); c.lineTo(84, 196); c.stroke(); c.setLineDash([]);
      c.restore(); stamp(c, 340, 236, 24);
      if (imgK.complete && imgK.naturalWidth) c.drawImage(imgK, 70, 170, 100, 100);
      if (imgF.complete && imgF.naturalWidth) c.drawImage(imgF, 404, 164, 104, 104);
    } else if (tutStep === 1) {
      var chs1 = D.chaptersOf(D.parts[0].id), n = chs1.length, x0 = 54, dx = (W - 108) / (n - 1), at = REDUCE ? 1 : Math.floor(ph * 1.5) % n;
      c.strokeStyle = '#C9A77C'; c.lineWidth = 8; c.setLineDash([2, 14]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, 150); c.lineTo(W - 54, 150); c.stroke(); c.setLineDash([]);
      for (i = 0; i < n; i++) {
        var ch = chs1[i], x = x0 + dx * i;
        c.fillStyle = i < at ? ch.color : '#fff'; c.strokeStyle = '#2B2118'; c.lineWidth = 3; c.beginPath(); c.arc(x, 150, 22, 0, 7); c.fill(); c.stroke();
        c.fillStyle = i < at ? '#fff' : '#2B2118'; c.font = '900 20px ' + Fig.font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), x, 151);
        c.fillStyle = '#2B2118'; c.font = '800 19px ' + Fig.font; c.fillText(ch.tech.replace('技', ''), x, 200 + (i % 2) * 28);
      }
      if (imgK.complete && imgK.naturalWidth) c.drawImage(imgK, x0 + dx * at - 26, 74, 52, 52);
      c.fillStyle = '#6B5A48'; c.font = '800 24px ' + Fig.font; c.textAlign = 'center'; c.fillText('お手本 → ためし → 本番 → カード', W / 2, 40);
    } else if (tutStep === 2) {
      p = D.byId('c2p'); s = { t: REDUCE ? 3 : 4 + 4.2 * Math.sin(t / 900) }; g = p.build(s);
      var tr = Fig.draw(c, g, p.view, W, H, { pad: 34, top: 44, touched: true, scale: 1.6 }), q = tr.toS(g.P.A);
      finger(c, q.x + 18, q.y + 30);
      var wx = 14 + chipCv(c, 14, 10, false, '辺AB', D.fmt(G.dist(g.P.A, g.P.B))); chipCv(c, wx + 10, 10, true, '面積', '24');
    } else if (tutStep === 3) {
      p = D.byId('c5b'); g = p.build({});
      var on = REDUCE || ph > 1.6, pick = !REDUCE && ph > 0.6 && ph <= 1.6;
      var tr2 = Fig.draw(c, g, p.view, W, H, { pad: 40, scale: 1.7, touched: true, auxMode: true, sel: pick ? 'A' : null, aux: on ? [['A', 'M']] : [] });
      var qa = tr2.toS(g.P.A), qm = tr2.toS(g.P.M);
      if (!REDUCE) { if (ph <= 1.6) finger(c, qa.x + 18, qa.y + 30); else if (ph < 2.6) finger(c, qm.x + 18, qm.y + 30); }
    } else {
      var txt = REDUCE ? '9/4' : ['', '9', '9/', '9/4', '9/4', '9/4', '9/4', '9/4'][Math.min(7, Math.floor(ph * 2))];
      c.fillStyle = '#fff'; c.strokeStyle = '#2B2118'; c.lineWidth = 3; rr(c, 110, 30, 340, 70, 16); c.fill(); c.stroke();
      c.fillStyle = '#6B5A48'; c.font = '800 20px ' + Fig.font; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('答え', 130, 66);
      c.fillStyle = '#2B2118'; c.font = '800 44px ' + Fig.font; c.textAlign = 'center'; c.fillText(txt || '？', 300, 68);
      var keys = ['1', '2', '3', '4', '5', '／', '6', '7', '8', '9', '0', 'けす'];
      keys.forEach(function (k, i) {
        var x = 86 + (i % 6) * 66, y = 122 + Math.floor(i / 6) * 58;
        c.fillStyle = k === '／' ? '#FFF6D6' : k === 'けす' ? '#EADBBB' : '#fff'; rr(c, x, y, 58, 48, 10); c.fill(); c.stroke();
        c.fillStyle = '#2B2118'; c.font = '800 ' + (k === 'けす' ? 17 : 26) + 'px ' + Fig.font; c.fillText(k, x + 29, y + 26);
      });
      if (REDUCE || ph > 2.4) stamp(c, 478, 64, 34);
      if (imgF.complete && imgF.naturalWidth) c.drawImage(imgF, 20, 232, 58, 58);
      c.font = '900 30px ' + Fig.font; c.textAlign = 'left';
      c.fillStyle = '#6B5A48'; c.font = '800 16px ' + Fig.font; c.fillText('ヒント 0回 ★★★　1回 ★★　2回から ★', 88, 264);
    }
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function finger(c, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k || 1, k || 1); c.fillStyle = '#fff'; c.strokeStyle = '#2B2118'; c.lineWidth = 3; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-9, 34); c.lineTo(-9, 0); c.arc(0, 0, 9, Math.PI, 0); c.lineTo(9, 14); c.arc(18, 20, 9, -Math.PI / 2 - 0.6, 0); c.lineTo(27, 34); c.arc(9, 36, 18, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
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
    if (!$('intro').hidden) closeIntro(false);
    if (cur !== 'play') show('title');
    openTutorial(null);
    kyuSay('まずは 遊び方だよ。5まいだけ！', { pos: 'top' });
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
    pos: function (name) { var r = cv.getBoundingClientRect(), s = T().toS(Gm.P[name]); return { x: r.left + s.x, y: r.top + s.y }; },
    check: function () { return { ans: P.answer(Gm), want: G.ansValue(P.ans), givens: P.givens.map(function (gv) { return { t: gv.t, got: gv.f(Gm), v: gv.v }; }) }; },
    aux: function () { return aux.slice(); }, auxMode: function () { return auxMode; }, sel: function () { return sel; },
    sound: function () { return window.SangakuSound ? window.SangakuSound.debug() : null; },
    hints: function () { return hintsUsed; }, input: function () { return input; }, done: function () { return done; },
    view: function () { return { zoom: view.zoom, panX: view.panX, panY: view.panY }; },
    save: function () { return JSON.parse(JSON.stringify(save)); },
    open: function (id, src) { $('intro').hidden = true; startProblem(D.byId(id), src || 'shrine'); },
    openShrine: openShrine, show: show, daily: function () { return dailyProblem().id; },
    openIntro: function (id) { openIntro(D.chapter(id)); },
    intro: function () { var at = IN.it ? introScene() : { i: -1 }; return { open: !$('intro').hidden, ch: IN.ch && IN.ch.id, t: IN.t, total: IN.total, scene: at.i, scenes: IN.it ? IN.it.scenes.length : 0, done: IN.done, reduce: REDUCE }; },
    introSeek: function (t) { IN.t = Math.min(t, IN.total - 0.01); IN.done = false; renderIntro(); }
  };

  refreshTitle(); refreshSound(); music();
})();
