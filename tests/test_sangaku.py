#!/usr/bin/env python3
"""キュッポの算額めぐり の確かめ（Playwright・chromium）。仕様書 docs/spec.md の 完了チェックリストを 上から 順に。
使い方: python3 tests/test_sangaku.py   （サーバーは自分で立てる。キットは手元の kenji111w-tech.github.io/kit を使う）
写真: docs/shots/（360x780：title・map・shrine・problem・hint・clear・card_get・book・howto・intro_1〜3、1280x800：pc_problem・pc_clear・pc_intro・pc_map）"""
import functools, http.server, math, os, pathlib, random, socketserver, sys, threading
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kyuppo_kit_pw as KIT
from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parent.parent
SHOTS = REPO / 'docs' / 'shots'
SHOTS.mkdir(parents=True, exist_ok=True)
IDS = ['c1p', 'c1a', 'c1b', 'c1c', 'c2p', 'c2a', 'c2b', 'c2c', 'c3p', 'c3a', 'c3b', 'c3c', 'c4p', 'c4a', 'c4b', 'c4c',
       'c5p', 'c5a', 'c5b', 'c5c', 'c5d', 'c6p', 'c6a', 'c6b', 'c6c', 'c6d',
       'c7p', 'c7a', 'c7b', 'c7c', 'c8p', 'c8a', 'c8b', 'c8c', 'c9p', 'c9a', 'c9b', 'c9c', 'c10p', 'c10a', 'c10b', 'c10c',
       'c11p', 'c11a', 'c11b', 'c11c', 'c11d', 'c12p', 'c12a', 'c12b', 'c12c', 'c12d',
       'c13p', 'c13a', 'c13b', 'c13c', 'c14p', 'c14a', 'c14b', 'c14c', 'c15p', 'c15a', 'c15b', 'c15c', 'c16p', 'c16a', 'c16b', 'c16c',
       'c17p', 'c17a', 'c17b', 'c17c', 'c17d', 'c18p', 'c18a', 'c18b', 'c18c', 'c18d']
CHS1 = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6']
CHS2 = ['c7', 'c8', 'c9', 'c10', 'c11', 'c12']
CHS3 = ['c13', 'c14', 'c15', 'c16', 'c17', 'c18']
CHS = CHS1 + CHS2 + CHS3
NCH = len(CHS)
def ch_of(pid): return pid[:-1]
R2, R3, R5, R7 = math.sqrt(2), math.sqrt(3), math.sqrt(5), math.sqrt(7)
MAINS = [i for i in IDS if not i.endswith('p')]
TOT = len(MAINS) * 3
# 答えの 検算（プログラムとは 別に、公式から 手で 立てた 式）
BY_HAND = {
    'c1p': 6 * 4 / 2, 'c1a': 8 * 5 / 2, 'c1b': 10 * 7 / 2, 'c1c': 9 * 5 / 2 - 3 * 5 / 2,
    'c2p': 8 * 6 / 2, 'c2a': 12 * 5 / 2, 'c2b': 20, 'c2c': 30 - 18,
    'c3p': 30 / 2, 'c3a': 4 * 5 / 2, 'c3b': 10 * 3 / 2 + 10 * 5 / 2, 'c3c': 48 * 2 / 10,
    'c4p': 180, 'c4a': 180 - 60 - 70, 'c4b': 50 + 60, 'c4c': 180 / 2,
    'c5p': math.sqrt(3 ** 2 + 4 ** 2), 'c5a': math.sqrt(13 ** 2 - 5 ** 2), 'c5b': 6 * math.sqrt(5 ** 2 - 3 ** 2) / 2, 'c5c': 10 * 10,
    'c5d': 12 * math.sqrt(10 ** 2 - 6 ** 2) / 10,
    'c6p': 3 * (8 / 4), 'c6a': 9 * 2 / 3, 'c6b': 10 * 6 / (6 + 9), 'c6c': 9 * (1 / 3) + 3 * (2 / 3), 'c6d': 3 * 6 / (3 + 6),
    # 第2部
    'c7p': 5 + 5, 'c7a': (180 - 80) / 2, 'c7b': math.sqrt(5 ** 2 - 4 ** 2), 'c7c': math.sqrt(13 ** 2 - 12 ** 2) + math.sqrt(13 ** 2 - 5 ** 2),
    'c8p': 100 / 2, 'c8a': 140 / 2, 'c8b': 35, 'c8c': 180 - 110,
    'c9p': 12, 'c9a': math.sqrt(13 ** 2 - 5 ** 2), 'c9b': 7 + 8 - 9, 'c9c': math.sqrt((9 + 4) ** 2 - (9 - 4) ** 2),
    'c10p': 10 / 2, 'c10a': 8 * 6 / 2, 'c10b': math.sqrt(4 ** 2 + 3 ** 2), 'c10c': 48 / 4,
    'c11p': 5 + 3, 'c11a': 2 * (6 * 8 / 2) / (6 + 8 + 10), 'c11b': 12 ** 2 / (2 * (6 + 12)), 'c11c': 2 * 84 / (13 + 14 + 15), 'c11d': 5 * 5 * 6 / (4 * (6 * 4 / 2)),
    # 第3部（√ が 入る。値は 数で、書き方は FORM で たしかめる）
    'c13p': 2, 'c13a': 4 * R2, 'c13b': 6 * R3 / 2, 'c13c': 6 / (R3 / 2),
    'c14p': 3 / 5, 'c14a': 3 / 6, 'c14b': 4 / (4 * R2), 'c14c': 10 * math.tan(math.radians(60)),
    'c15p': 6 * math.sin(math.radians(30)), 'c15a': 0.5 * 6 * 4 * math.sin(math.radians(30)), 'c15b': 0.5 * 6 * 4 * math.sin(math.radians(60)), 'c15c': 8 * 5 * math.sin(math.radians(60)),
    'c16p': 2 * 4 * math.sin(math.radians(30)), 'c16a': 6 / math.sin(math.radians(30)) / 2, 'c16b': 6 * math.sin(math.radians(30)) / math.sin(math.radians(45)), 'c16c': 6 / math.sin(math.radians(60)) / 2,
    'c17p': math.sqrt(64 + 9 - 2 * 8 * 3 * 0.5), 'c17a': math.sqrt(9 + 4 - 2 * 3 * 2 * 0.5), 'c17b': math.sqrt(25 + 9 + 2 * 5 * 3 * 0.5), 'c17c': math.degrees(math.acos((64 + 25 - 49) / 80)),
    'c17d': math.sqrt(9 + 2 - 2 * 3 * R2 * (R2 / 2)),
    'c18p': 10 * math.tan(math.radians(45)), 'c18a': 9 * math.tan(math.radians(30)), 'c18b': 2 * 2 * math.sin(math.radians(60)), 'c18c': 0.5 * 8 * 5 * math.sin(math.radians(60)), 'c18d': 2 * (0.5 * 8 * 5 * (R3 / 2)) / (8 + 5 + 7),
    'c12p': math.sqrt(4 ** 2 + 3 ** 2), 'c12a': math.sqrt(8 ** 2 + 6 ** 2) * 5, 'c12b': math.sqrt(4 ** 2 + 3 ** 2 + 12 ** 2), 'c12c': math.sqrt(8 ** 2 + (4 + 2) ** 2), 'c12d': 6 * math.sqrt(4 ** 2 + 3 ** 2) / 2,
}

# 第3部の 答えの「すっきりした 書き方」（記号の 形）
FORM = {'c13p': '2', 'c13a': '4√2', 'c13b': '3√3', 'c13c': '4√3', 'c14p': '3/5', 'c14a': '1/2', 'c14b': '√2/2', 'c14c': '10√3',
        'c15p': '3', 'c15a': '6', 'c15b': '6√3', 'c15c': '20√3', 'c16p': '4', 'c16a': '6', 'c16b': '3√2', 'c16c': '2√3',
        'c17p': '7', 'c17a': '√7', 'c17b': '7', 'c17c': '60', 'c17d': '√5', 'c18p': '10', 'c18a': '3√3', 'c18b': '2√3', 'c18c': '10√3', 'c18d': '√3'}

fails = []
def ok(cond, msg, info=''):
    print(('  OK  ' if cond else '  NG  ') + msg + (('  … ' + str(info)) if info and not cond else ''), flush=True)
    if not cond: fails.append(msg)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(REPO)))
srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]

ALL_SEEN = '{"v":2,"seen":{"c1":true,"c2":true,"c3":true,"c4":true,"c5":true,"c6":true}}'
def seed_js(save=None):
    s = "localStorage.setItem('sangaku-meguri.settings', JSON.stringify({tutDone:true}));"
    if save is not None: s += "localStorage.setItem('sangaku-meguri.save', %r);" % save
    return "try{ if(!sessionStorage.getItem('__seed')){ " + s + " sessionStorage.setItem('__seed','1'); } }catch(e){}"

# にせものの AudioContext（音の 部品が いくつ 作られたかを 数える。時計は 本物の 時間で 進む）
MOCK_AUDIO = """(() => {
  const A = window.__audio = { ctx: 0, osc: 0, gain: 0, src: 0, state: 'none' };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = (extra) => Object.assign({ connect() {}, disconnect() {}, start() {}, stop() {} }, extra || {});
  class FakeCtx {
    constructor() { A.ctx++; this.state = 'suspended'; A.state = this.state; this.sampleRate = 8000; this.destination = node(); this._t0 = performance.now(); }
    get currentTime() { return (performance.now() - this._t0) / 1000; }
    resume() { this.state = 'running'; A.state = this.state; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; A.state = this.state; return Promise.resolve(); }
    createOscillator() { A.osc++; return node({ type: 'sine', frequency: param() }); }
    createGain() { A.gain++; return node({ gain: param() }); }
    createBiquadFilter() { return node({ type: 'lowpass', frequency: param(), Q: param() }); }
    createDynamicsCompressor() { return node(); }
    createBuffer(c, n) { return { getChannelData() { return new Float32Array(n); } }; }
    createBufferSource() { A.src++; return node({ buffer: null }); }
  }
  window.AudioContext = FakeCtx; window.webkitAudioContext = FakeCtx;
})();"""

def open_page(b, kit='local', query='', w=360, h=780, seen=True, mobile=True, dpr=1, save=None, reduce=True, audio=False):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, has_touch=mobile, is_mobile=mobile,
                        locale='ja-JP', timezone_id='Asia/Tokyo', reduced_motion='reduce' if reduce else 'no-preference')
    if kit == 'off': ctx.route(KIT.PATTERN, lambda r: r.abort())
    else: ctx.route(KIT.PATTERN, KIT._sync_handler)
    if seen: ctx.add_init_script(seed_js(save))
    if audio: ctx.add_init_script(MOCK_AUDIO)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    def con(m):
        if m.type != 'error': return
        url = (m.location or {}).get('url', '')
        if kit == 'off' and url.startswith(KIT.PREFIX): return
        errs.append(m.text)
    pg.on('console', con)
    pg.goto(BASE + query, wait_until='load')
    pg.wait_for_timeout(400)
    return ctx, pg, errs

def sg(pg, expr): return pg.evaluate('__sg.' + expr)
def pos(pg, name): p = sg(pg, "pos('%s')" % name); return p['x'], p['y']
def drag(pg, name, dx, dy, steps=8):
    x, y = pos(pg, name)
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + dx, y + dy, steps=steps); pg.mouse.up()
def tap(pg, name):
    x, y = pos(pg, name); pg.mouse.click(x, y)
def type_answer(pg, text):
    for ch in text: pg.click('.key[data-k="%s"]' % ch)
def ans_text(pg, pid):
    return pg.evaluate("SangakuGeo.ansText(SangakuData.byId('%s').ans)" % pid)
def solve(pg, pid, hints=0, text=None, src='shrine'):
    sg(pg, "open('%s','%s')" % (pid, src)); pg.wait_for_timeout(120)
    for _ in range(hints): pg.click('#btn-hint')
    type_answer(pg, text or ans_text(pg, pid)); pg.click('#btn-ok')
    pg.wait_for_selector('#clear:not([hidden])', timeout=4000)
def givens_ok(c): return all(abs(g['got'] - g['v']) < 1e-6 for g in c['givens'])
def rects(pg, sels):
    return pg.evaluate("(s)=>s.map(q=>{const e=document.querySelector(q);if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})", sels)
def overlap(a, b): return a and b and a[0] < b[2] - 0.5 and b[0] < a[2] - 0.5 and a[1] < b[3] - 0.5 and b[1] < a[3] - 0.5

def chips(pg, sel='#watch'):
    return pg.evaluate("(s)=>[...document.querySelectorAll(s+' .chip')].map(e=>({same:e.classList.contains('same'),lit:e.classList.contains('lit'),v:parseFloat(e.getAttribute('data-v')),t:e.querySelector('i').textContent,label:e.querySelector('b').textContent,hidden:e.hidden}))", sel)
INK = "(()=>{const c=document.getElementById('%s'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>0)n++;return n})()"

with sync_playwright() as p:
    b = p.chromium.launch()

    print('[1] ぜんぶの 問題の 検算：答え ＝ 座標からの 計算 ＝ 手で 立てた 式（はじめの 図＋動かした 図 200とおり）')
    ctx, pg, errs = open_page(b, save=ALL_SEEN)
    ids = pg.evaluate('SangakuData.problems.map(p=>p.id)')
    ok(ids == IDS and 25 <= len([i for i in ids if ch_of(i) in CHS1]) <= 30 and 25 <= len([i for i in ids if ch_of(i) in CHS2]) <= 30 and 25 <= len([i for i in ids if ch_of(i) in CHS3]) <= 30, '問題は %d問（ためし %d ＋ 本番 %d。第1部・第2部・第3部 26 ずつ）' % (len(ids), NCH, len(MAINS)), ids)
    st = pg.evaluate('''() => ({ parts: SangakuData.parts.map(p => [p.id, !!p.soon, SangakuData.chaptersOf(p.id).length]),
      chs: SangakuData.chapters.map(c => ({ id: c.id, part: c.part, intro: !!SangakuData.intro[c.id], prac: !!SangakuData.practiceOf(c.id), mains: SangakuData.mainsOf(c.id).map(p => p.lv).join(''), tech: c.tech, rule: c.rule })) })''')
    ok(st['parts'] == [['p1', False, 6], ['p2', False, 6], ['p3', False, 6]], '部は 3つ：どの 部にも 神社 6つ', st['parts'])
    ok([c['id'] for c in st['chs']] == CHS and all(c['intro'] and c['prac'] and c['mains'][:3] == 'abc' and c['tech'].endswith('技') and c['rule'] for c in st['chs']), 'どの 神社にも お手本・ためし・本番（初級→中級→上級）・崩し方（技）が ある', st['chs'])
    ok(len(set(c['tech'] for c in st['chs'])) == NCH and [c['part'] for c in st['chs']] == ['p1'] * 6 + ['p2'] * 6 + ['p3'] * 6, '崩し方は 18：' + '・'.join(c['tech'] for c in st['chs']))
    res = pg.evaluate('''() => SangakuData.problems.map(p => {
      let seed = 20261223; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      const want = SangakuGeo.ansValue(p.ans), s = SangakuData.newState(p), names = Object.keys(p.handles), g0 = p.build(SangakuData.newState(p));
      let worst = 0, bad = [], moved = 0, out = 0, prev = JSON.stringify(s), wbad = [], chg = 0;
      for (let k = 0; k < 200; k++) {
        if (k && names.length) p.handles[names[k % names.length]](s, { x: p.view[0] + rnd() * (p.view[2] - p.view[0]), y: p.view[1] + rnd() * (p.view[3] - p.view[1]) });
        if (JSON.stringify(s) !== prev) moved++; prev = JSON.stringify(s);
        const g = p.build(s);
        worst = Math.max(worst, Math.abs(p.answer(g) - want));
        for (const gv of p.givens) if (!(Math.abs(gv.f(g) - gv.v) < 1e-6)) bad.push(gv.t);
        for (const w of p.watch) { const d = Math.abs(w.f(g) - w.f(g0)); if (w.same && d > 1e-6) wbad.push(w.t); if (!w.same && d > 0.05) chg++; }
        for (const n in g.P) { const q = g.P[n]; if (!(q.x >= p.view[0] && q.x <= p.view[2] && q.y >= p.view[1] && q.y <= p.view[3])) out++; }
        for (const c of g.circs || []) { const q = g.P[c.c]; if (q.x - c.r < p.view[0] || q.x + c.r > p.view[2] || q.y - c.r < p.view[1] || q.y + c.r > p.view[3]) out++; }
      }
      const pts = Object.keys(g0.P), lines = p.hintLines.concat(...p.steps.map(s => s.lines));
      return { id: p.id, want, worst, bad: [...new Set(bad)], wbad: [...new Set(wbad)], chg, moved, out, givens: p.givens.length, hints: p.hints.length, steps: p.steps.length, movable: p.movable,
        dpts: pts.filter(n => g0.P[n].d).length, same: p.watch.filter(w => w.same).length, chgN: p.watch.filter(w => !w.same).length, askSame: p.watch.filter(w => w.ask).every(w => w.same),
        linesOk: lines.every(l => pts.includes(l[0]) && pts.includes(l[1])), hintN: p.hintLines.length, techOk: p.tech.length >= 1 && p.tech.every(t => !!SangakuData.chapter(t)) && p.tech.every(t => p.hints[1].includes(SangakuData.chapter(t).tech)),
        later: p.tech.every(t => SangakuData.chapter(t).index <= p.chapter.index || p.lv === 'c' || p.lv === 'd'),
        int: p.ans.length === 3 && p.ans.every(Number.isInteger) && p.ans[1] > 0 && p.ans[2] >= 1, form: SangakuGeo.ansText(p.ans), root: p.root, part: p.chapter.part,
        noRoot: !/π/.test(p.q + p.hints.join('') + p.steps.map(s => s.text).join('')) && (p.root || (p.ans[2] === 1 && !/√/.test(p.q + p.hints.join('') + p.steps.map(s => s.text).join(''))))  };
    })''')
    for r in res:
        hand = BY_HAND[r['id']]
        ok(r['worst'] < 1e-6 and abs(hand - r['want']) < 1e-9, '%s 答え %s（%.6g）：座標からの 計算と 一致（ずれ %.1e）・手の 式と 一致' % (r['id'], r['form'], r['want'], r['worst']), (r, hand))
        if r['id'] in FORM: ok(r['form'] == FORM[r['id']] and r['root'], '%s 答えの 書き方（記号の 形）＝ %s' % (r['id'], FORM[r['id']]), r['form'])
        ok(not r['bad'] and r['givens'] >= 2 and r['out'] == 0, '%s 問題文の 条件（%d こ）が どの 図でも なりたつ・図が 板の 外に 出ない' % (r['id'], r['givens']), r)
        if r['movable']:
            ok(r['moved'] > 40 and r['dpts'] >= 1 and r['same'] >= 1 and r['chgN'] >= 1 and not r['wbad'] and r['chg'] > 40 and r['askSame'], '%s 動かせる：「かわらない」もの（%d こ）は 本当に かわらず、「かわる」もの（%d こ）は かわる' % (r['id'], r['same'], r['chgN']), r)
        else:
            ok(r['moved'] == 0 and r['dpts'] == 0, '%s 形が 1つに 決まる 問題：動かせる 点は ない' % r['id'], r)
    ok(all(r['hints'] == 3 and r['steps'] == 3 and r['linesOk'] and 1 <= r['hintN'] <= 3 and r['int'] and r['noRoot'] for r in res), 'どの 問題も ヒント 3だん・解き方 3コマ・光る 線は 3本まで。第1部・第2部は 整数か 分数（√ なし）、第3部だけ √。π は どこにも なし', [r['id'] for r in res if not (r['int'] and r['noRoot'])])
    ok(all(r['techOk'] for r in res), 'ヒント②は 使う 崩し方カード（○○技）を さす', [r['id'] for r in res if not r['techOk']])
    ok(all(r['later'] for r in res), 'まだ 教わっていない 技は、上級・ちょうせん 以外では 使わない', [r['id'] for r in res if not r['later']])
    mv = [r['id'] for r in res if r['movable']]
    print('      動かせる 問題 %d：%s' % (len(mv), ' '.join(mv)))

    print('[2] 動かせる 問題：「かわる／かわらない」が 出る。動かせない 問題：点は 動かない')
    for pid in IDS:
        sg(pg, "open('%s')" % pid); pg.wait_for_timeout(80)
        g0 = sg(pg, 'geom()'); s0 = sg(pg, 'state()')
        hs = [n for n in g0 if g0[n]['d']]; fx = [n for n in g0 if g0[n]['f']]
        movable = pg.evaluate("SangakuData.byId('%s').movable" % pid); prac = pid.endswith('p')
        if movable:
            c0 = chips(pg)
            ok(pg.is_visible('#watch') and any(c['same'] for c in c0) and any(not c['same'] for c in c0) and not any(c['lit'] for c in c0), '%s 図の そばに「かわる」「かわらない」の 札が 出る（%s）' % (pid, '／'.join(c['label'] for c in c0)), c0)
            okall = True; movedAny = False
            for (dx, dy) in ((46, -32), (-70, 40), (30, 55)):
                drag(pg, hs[0], dx, dy)
                c = sg(pg, 'check()'); g1 = sg(pg, 'geom()')
                if not (givens_ok(c) and abs(c['ans'] - c['want']) < 1e-6): okall = False
                if any(abs(g1[n]['x'] - g0[n]['x']) + abs(g1[n]['y'] - g0[n]['y']) > 1e-9 for n in fx): okall = False
                if sg(pg, 'state()') != s0: movedAny = True
            ok(movedAny and okall, '%s 点%s を ひきずる → 形が かわる・条件と 答えは そのまま・固定の 点（%s）は 動かない' % (pid, hs[0], '・'.join(fx)), sg(pg, 'check()'))
            c1 = chips(pg)
            same_ok = all(abs(a['v'] - b_['v']) < 1e-6 and b_['lit'] and 'そのまま' in b_['t'] for a, b_ in zip(c0, c1) if a['same'])
            chg_ok = any(abs(a['v'] - b_['v']) > 0.05 for a, b_ in zip(c0, c1) if not a['same'])
            ok(same_ok and chg_ok, '%s 動かすと「かわる」数字は かわり、「かわらない」数字は そのまま（光って「そのまま！」）' % pid, (c0, c1))
            asks = pg.evaluate("SangakuData.byId('%s').watch.map(w=>!!w.ask)" % pid)
            if prac: ok(all('？' not in c['t'] for c in c1), '%s ためし：かわらない 数字が そのまま 見える（答えの 手がかり）' % pid, c1)
            else: ok(any(asks) and all(('？' in c['t']) == a for c, a in zip(c1, asks)), '%s 本番：たずねている ものは「？」（かわらない ことだけ 見せる）' % pid, c1)
            tops = pg.evaluate("(()=>{const w=document.getElementById('watch').getBoundingClientRect(),f=document.getElementById('p-fig').getBoundingClientRect(),g=__sg.geom();return {in:w.left>=f.left&&w.right<=f.right&&w.top>=f.top&&w.bottom<=f.bottom,under:Object.keys(g).filter(n=>!g[n].hide&&__sg.pos(n).y<w.bottom-2)}})()")
            ok(tops['in'] and not tops['under'], '%s 札は 板の 中・図の 点に かぶらない' % pid, tops)
        else:
            ok(not hs and pg.is_hidden('#watch') and 'うごかせない' in pg.inner_text('#p-move'), '%s 動かせる 点が ない・「うごかせない」と 書いてある' % pid, pg.inner_text('#p-move'))
            for n in list(g0)[:4]:
                if not g0[n]['hide']: drag(pg, n, 44, -30)
            ok(sg(pg, 'state()') == s0 and sg(pg, 'geom()') == g0, '%s どの 点を ひきずっても 図は 動かない' % pid)
    sg(pg, "open('c5b')"); x, y = pos(pg, 'A'); pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.up()
    ok('on' in pg.get_attribute('#fig-msg', 'class') and 'うごかない' in pg.inner_text('#fig-msg'), '動かせない 図の 点を さわると「うごかない」と 教える', pg.inner_text('#fig-msg'))
    sg(pg, "open('c2p')"); x, y = pos(pg, 'A')
    pg.mouse.move(x + 9, y + 7); pg.mouse.down(); pg.mouse.move(x + 10, y + 7)
    ok(abs(pos(pg, 'A')[0] - x) < 1.5, '点の 少し 横を つかんでも 点が とびつかない（ぐらぐら しない）', (pos(pg, 'A'), x))
    pg.mouse.move(x + 49, y + 7, steps=4); pg.mouse.up()
    ok(abs(pos(pg, 'A')[0] - (x + 40)) < 1.5, 'ひきずった ぶんだけ 点が ついてくる（40px → 40px）', (pos(pg, 'A')[0] - x))

    print('[3] 拡大（ホイール・2本指）')
    sg(pg, "open('c4c')"); bx = pg.locator('#fig').bounding_box()
    pg.mouse.move(bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2); pg.mouse.wheel(0, -500); pg.wait_for_timeout(150)
    ok(sg(pg, 'view()')['zoom'] > 1.5 and pg.is_visible('#btn-zoom'), 'ホイールで 大きく なる・「もとの 大きさ」ボタンが 出る', sg(pg, 'view()'))
    pg.click('#btn-zoom'); ok(sg(pg, 'view()')['zoom'] == 1, '「もとの 大きさ」で もどる')
    pg.evaluate('''() => { const c = document.getElementById('fig'), r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const ev = (t, id, x) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: x, clientY: cy, bubbles: true, cancelable: true, button: 0 }));
      ev('pointerdown', 11, cx - 30); ev('pointerdown', 12, cx + 30); ev('pointermove', 11, cx - 90); ev('pointermove', 12, cx + 90); ev('pointerup', 11, cx - 90); ev('pointerup', 12, cx + 90); }''')
    v = sg(pg, 'view()'); ok(2.7 < v['zoom'] < 3.3, '2本指を ひろげると 大きく なる（3倍 ひろげて 約3倍）', v)
    pg.mouse.wheel(0, 3000); pg.wait_for_timeout(300); ok(sg(pg, 'view()') == {'zoom': 1, 'panX': 0, 'panY': 0}, 'ちぢめきると もとの 位置に もどる（1倍より 小さく ならない）', sg(pg, 'view()'))

    print('[4] 補助線は 1問 3本まで')
    sg(pg, "open('c5d')"); pg.click('#btn-aux')
    ok(sg(pg, 'auxMode()') and pg.is_visible('#fig-tip'), '「補助線」で 線を ひく モードに なる')
    tap(pg, 'A'); ok(sg(pg, 'sel()') == 'A', '1つ目の 点を タップ → えらばれる')
    tap(pg, 'M'); ok(sg(pg, 'aux()') == [['A', 'M']], '2つ目の 点を タップ → 線が 1本', sg(pg, 'aux()'))
    tap(pg, 'M'); tap(pg, 'A'); ok(len(sg(pg, 'aux()')) == 1, '同じ 線は 2回 ひけない', sg(pg, 'aux()'))
    tap(pg, 'M'); tap(pg, 'H'); tap(pg, 'H'); tap(pg, 'C')
    ok(len(sg(pg, 'aux()')) == 3 and pg.inner_text('#aux-n').replace(' ', '') == '3/3本', '3本まで ひける（3 / 3 本）', sg(pg, 'aux()'))
    ok(not sg(pg, 'auxMode()'), '3本 ひいたら モードが おわる')
    pg.click('#btn-aux'); ok(not sg(pg, 'auxMode()') and 'on' in pg.get_attribute('#fig-msg', 'class') and '3本まで' in pg.inner_text('#fig-msg'), '4本目は ひけない（「3本まで」と 出る）', pg.inner_text('#fig-msg'))
    tap(pg, 'B'); tap(pg, 'M'); ok(len(sg(pg, 'aux()')) == 3, '4本目を ひこうと しても 3本の まま')
    pg.click('#btn-undo'); ok(len(sg(pg, 'aux()')) == 2, '「1本 けす」で 1本 へる')
    pg.click('#btn-aux'); tap(pg, 'B'); tap(pg, 'M'); ok(len(sg(pg, 'aux()')) == 3, 'けしたあとは また ひける')
    pg.click('#btn-undo'); pg.click('#btn-undo'); pg.click('#btn-undo'); ok(pg.is_disabled('#btn-undo') and sg(pg, 'aux()') == [], 'ぜんぶ けせる')
    sg(pg, "open('c3c')"); pg.click('#btn-aux'); tap(pg, 'A'); tap(pg, 'P'); c0 = sg(pg, 'aux()'); pg.click('#btn-aux')
    drag(pg, 'P', 40, 0); ok(c0 == [['A', 'P']] and sg(pg, 'aux()') == c0 and givens_ok(sg(pg, 'check()')), '図を 動かしても 補助線は 点に ついてくる')
    pg.click('#btn-undo'); pg.click('#btn-aux'); s0 = sg(pg, 'state()'); drag(pg, 'P', 50, 0); ok(sg(pg, 'state()') != s0 and sg(pg, 'aux()') == [], '補助線モードでも 黄色い 点は ひきずれば 動く（線は ひかれない）')
    pg.click('#btn-aux')

    print('[5] 数字キー：整数と a/b の 分数・約分前も 正解・まちがえても やり直せる')
    sg(pg, "open('c3c')")
    type_answer(pg, '48/5'); ok(pg.inner_text('#ans-view') == '48/5', '数字キーで 48/5 と 入れられる', pg.inner_text('#ans-view'))
    pg.click('.key[data-k="del"]'); pg.click('.key[data-k="del"]'); ok(sg(pg, 'input()') == '48', '「けす」で 1文字ずつ けせる')
    pg.click('.key[data-k="/"]'); pg.click('.key[data-k="/"]'); ok(sg(pg, 'input()') == '48/', '「／」は 1回だけ')
    pg.click('#btn-ok'); ok(not sg(pg, 'done()') and 'on' in pg.get_attribute('#fig-msg', 'class'), '「48/」の ような とちゅうの 形は 答えに ならない（やり直し）')
    type_answer(pg, '9'); ok(sg(pg, 'input()') == '9', 'まちがいの あとは 次の キーで 入れ直し', sg(pg, 'input()'))
    pg.click('#btn-ok'); ok(not sg(pg, 'done()') and sg(pg, 'save()')['stars'] == {}, 'まちがい（9）→ 正解に ならない・★は へらない'); ok('bad' in pg.get_attribute('#ans-box', 'class'), 'まちがいが 見て わかる')
    ok(pg.inner_html('#p-stars').count('<i>') == 0, 'まちがえても もらえる ★は 3つの まま（減点なし）')
    for bad in ('0', '48/0', '5/48'):
        type_answer(pg, bad); pg.click('#btn-ok')
    ok(not sg(pg, 'done()'), '0・分母 0・さかさまの 分数は 正解に ならない')
    type_answer(pg, '96/10'); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])', timeout=4000)
    ok(sg(pg, 'done()') and sg(pg, 'save()')['stars'].get('c3c') == 3, '約分前の 96/10 も 正解（48/5 と 同じ）', sg(pg, 'save()'))
    ok(pg.is_visible('#sei') and pg.inner_text('#sei') == '正', '正解で 板に 朱色の「正」の 印')
    ok(pg.locator('#steps li').count() == 3 and pg.locator('#steps canvas').count() == 3, '解き方の 図解が 3コマ 出る')
    ok(pg.inner_html('#clear-stars').count('<i>') == 0, '★ 3つ（ヒントなし）')
    ok(all('？' not in c['t'] for c in chips(pg)), '正解の あとは 札の「？」が 数字に なる', chips(pg))
    pg.wait_for_timeout(300); pg.screenshot(path=str(SHOTS / 'clear.png'))
    solve(pg, 'c1a'); pg.click('#clear-next'); ok(sg(pg, 'problem()') == 'c1b' and sg(pg, 'screen()') == 'play', '「つぎの 問題へ」で 次の 問題（初級 → 中級）')
    sg(pg, "open('c2a')"); pg.keyboard.type('60/2'); pg.keyboard.press('Enter'); pg.wait_for_selector('#clear:not([hidden])', timeout=4000)
    ok(sg(pg, 'done()'), 'PC の キーボード（数字・/・Enter）でも 答えられる（60/2 ＝ 30）')
    ok(not errs, 'ここまで エラー 0', errs); ctx.close()

    print('[6] ★は ヒントの 回数どおり（なし 3・1回 2・2回から 1）')
    for hints, want in ((0, 3), (1, 2), (2, 1), (3, 1)):
        ctx, pg, errs = open_page(b, save=ALL_SEEN)
        solve(pg, 'c1b', hints=hints)
        ok(sg(pg, 'save()')['stars'].get('c1b') == want and pg.inner_html('#clear-stars').count('<i>') == 3 - want, 'ヒント %d回 → ★%d' % (hints, want), sg(pg, 'save()'))
        ctx.close()
    ctx, pg, errs = open_page(b, save=ALL_SEEN)
    sg(pg, "open('c5b')"); pg.wait_for_timeout(100); n0 = pg.evaluate(INK % 'fig'); pg.click('#btn-hint'); n1 = pg.evaluate(INK % 'fig')
    ok(n0 > 3000 and n1 > 3000, 'ヒントの らんが 出て 図の 大きさが かわっても、図は すぐ かき直される（ちらつかない）', (n0, n1))
    ok(pg.is_visible('#p-hint') and '光っている' in pg.inner_text('#hint-text') and pg.inner_html('#p-stars').count('<i>') == 1, 'ヒント①：線が 光る・もらえる ★が 2つに', pg.inner_text('#hint-text'))
    pg.click('#btn-hint'); t2 = pg.inner_text('#hint-text'); ok('わけわけ技' in t2 and 'ましかく技' in t2 and 'はんぶん技' in t2 and pg.inner_html('#p-stars').count('<i>') == 2, 'ヒント②：使う 崩し方カード（○○技）を さす・★1', t2)
    pg.click('#btn-hint'); ok('式' in pg.inner_text('#hint-text') and pg.is_disabled('#btn-hint') and pg.inner_html('#p-stars').count('<i>') == 2, 'ヒント③：とちゅうの 式（★は もう へらない）・ボタンは おしまい', pg.inner_text('#hint-text'))
    pg.locator('#hint-tabs button').nth(0).click(); ok('光っている' in pg.inner_text('#hint-text'), '前の ヒントも ①②③ で 見直せる')
    pg.wait_for_timeout(200); pg.screenshot(path=str(SHOTS / 'hint.png'))
    pg.reload(); pg.wait_for_timeout(300); sg(pg, "open('c5b')")
    ok(sg(pg, 'hints()') == 3, 'とく前に とじても ヒントの 回数は おぼえている（ぬけ道なし）')
    type_answer(pg, '12'); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])')
    ok(sg(pg, 'save()')['stars']['c5b'] == 1, 'その まま とくと ★1')
    solve(pg, 'c5b'); ok(sg(pg, 'save()')['stars']['c5b'] == 3, 'といた 問題を ヒントなしで とき直すと ★3 に ふえる（へることは ない）')
    solve(pg, 'c5b', hints=2); ok(sg(pg, 'save()')['stars']['c5b'] == 3, '★は いちばん よかった 数を のこす')
    ok(not errs, 'エラー 0', errs); ctx.close()

    print('[7] 道のり：お手本 → ためし → 本番 → カード → 次の 神社（章の 順番どおりに ひらく）')
    ctx, pg, errs = open_page(b)
    pg.click('#btn-start'); ok(sg(pg, 'screen()') == 'map', 'はじめる → 道のり')
    ok(pg.locator('.pin').count() == NCH and pg.locator('#part-p1 .pin').count() == 6 and pg.locator('#part-p2 .pin').count() == 6 and pg.locator('#part-p3 .pin').count() == 6 and pg.locator('.pin.locked').count() == NCH - 1 and pg.locator('.stop.now #pin-c1').count() == 1, '一本道に 神社が 第1部・第2部・第3部 6つずつ。はじめは 1つ目だけ ひらいていて、キュッポは そこに いる')
    order = pg.evaluate("[...document.querySelectorAll('.pin')].map(e=>[e.id,Math.round(e.getBoundingClientRect().top),Math.round(e.getBoundingClientRect().left)])")
    ok([o[0] for o in order] == ['pin-' + c for c in CHS] and all(order[i][1] < order[i + 1][1] for i in range(NCH - 1)) and len(set(o[2] for o in order)) == 1, '神社は 上から 下へ 1列（順番が ひと目で わかる）', order)
    ok(pg.locator('.part').count() == 3 and pg.locator('.part.soon').count() == 0 and '角度と 長さ' in pg.inner_text('#part-p3 .part-h') and '円と 四角形' in pg.inner_text('#part-p2 .part-h') and pg.locator('#final-goal').count() == 1 and pg.locator('#final-goal.done').count() == 0 and '0 / 18' in pg.inner_text('#final-goal'), '第3部まで 道が ならび、さいごに ゴール（まだ 0 / 18）')
    pg.click('#pin-c13'); pg.click('#final-goal'); pg.click('#pin-c7'); ok(sg(pg, 'screen()') == 'map' and 'ふくろう天神' in pg.inner_text('#pin-c7') and 'つる神宮' in pg.inner_text('#pin-c13'), 'まだ ひらいていない 第2部・第3部は さわっても 入れない（前の 神社の 名前が 出る）', pg.inner_text('#pin-c13'))
    pg.wait_for_timeout(100); pg.evaluate('scrollTo(0,0)'); pg.screenshot(path=str(SHOTS / 'map.png'))
    pg.click('#pin-c2'); ok(sg(pg, 'screen()') == 'map' and 'こねこ稲荷' in pg.inner_text('#map-note'), 'ひらいていない 神社には 入れない（どうすれば ひらくか 出る）', pg.inner_text('#map-note'))
    pg.click('#pin-c1'); it = sg(pg, 'intro()')
    ok(sg(pg, 'screen()') == 'shrine' and it['open'] and it['ch'] == 'c1', 'はじめて 入る 神社では、まず お手本アニメが 出る', it)
    ok(it['reduce'] and pg.is_visible('#intro-step') and pg.inner_text('#intro-cap') != '', '動きを 減らす 設定では コマ送り（「つぎの コマ」ボタン・字幕つき）')
    caps = [pg.inner_text('#intro-cap')]
    for i in range(it['scenes'] - 1): pg.click('#intro-step'); caps.append(pg.inner_text('#intro-cap'))
    ok(len(set(caps)) == it['scenes'] and sg(pg, 'intro()')['done'] and pg.is_disabled('#intro-step'), 'コマ送りで さいごの コマまで 見られる（%d コマ）' % it['scenes'], caps)
    pg.click('#intro-skip'); ok(pg.is_hidden('#intro') and sg(pg, 'screen()') == 'shrine' and sg(pg, 'save()')['seen'] == {'c1': True}, 'とじると 神社の 画面（見た ことを おぼえる）')
    ok(pg.locator('.ema').count() == 5 and [e for e in pg.evaluate("[...document.querySelectorAll('.ema')].map(e=>e.id)")] == ['ema-anim', 'ema-c1p', 'ema-c1a', 'ema-c1b', 'ema-c1c'] and pg.locator('.ema.locked').count() == 3, '神社：お手本・ためし・初級・中級・上級 の 順（本番は まだ ひらかない）')
    pg.screenshot(path=str(SHOTS / 'shrine.png'))
    pg.click('#ema-c1a'); ok(sg(pg, 'screen()') == 'shrine', '「ためし」の 前に 本番は できない')
    pg.click('#ema-anim'); ok(sg(pg, 'intro()')['open'], '「お手本」の 絵馬で いつでも もう一度 見られる')
    pg.click('#intro-go'); ok(pg.is_hidden('#intro') and sg(pg, 'screen()') == 'play' and sg(pg, 'problem()') == 'c1p', '「ためしに やってみよう」→ ためしの 問題')
    ok('れんしゅう' in pg.inner_text('#p-stars') and pg.is_visible('#p-hint') and pg.locator('#hint-tabs button').count() == 3 and pg.is_disabled('#btn-hint'), 'ためし：★なし・ヒントは はじめから ぜんぶ 見られる（手取り足取り）')
    type_answer(pg, '24'); pg.click('#btn-ok'); ok(not sg(pg, 'done()') and pg.locator('#hint-tabs button[aria-pressed="true"]').inner_text() == '②', 'ためしで まちがえると 次の ヒントを ひらいて 見せる')
    type_answer(pg, '12'); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])')
    sv = sg(pg, 'save()'); ok(sv['prac'] == {'c1p': True} and sv['stars'] == {} and 'れんしゅう' in pg.inner_text('#clear-stars') and pg.inner_text('#clear-next') == '本番（初級）へ', 'ためし クリア：★は つかない・「本番（初級）へ」', sv)
    pg.click('#clear-next'); ok(sg(pg, 'problem()') == 'c1a', '本番の 初級が 出る')
    ok('はんぶん技' in pg.inner_text('#p-shrine') and '初級' in pg.inner_text('#p-title') and pg.is_visible('#fig'), '上：神社と 技の 名前・むずかしさ、中：図')
    drag(pg, 'P', -50, 0); pg.wait_for_timeout(200); pg.screenshot(path=str(SHOTS / 'problem.png'))
    for i, pid in enumerate(['c1a', 'c1b']):
        ok(sg(pg, 'problem()') == pid, '%s（%s）が 順に 出る' % (pid, ['初級', '中級'][i]))
        type_answer(pg, ans_text(pg, pid)); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])', timeout=4000)
        sv = sg(pg, 'save()')
        if i < 1:
            ok('c1' not in sv['cards'] and pg.is_hidden('#card-get'), '初級だけでは まだ カードなし')
            pg.click('#clear-next')
    ok(sv['cards'].get('c1') and pg.is_visible('#card-get') and 'はんぶん技' in pg.inner_text('#card-get') and pg.locator('#card-get canvas').count() == 1 and pg.locator('#card-get .tcard.gold').count() == 0, '初級と 中級を とくと 崩し方カード「はんぶん技」が もらえる（上級は まだ・金の しるしは なし）', sv)
    pg.wait_for_timeout(700); pg.screenshot(path=str(SHOTS / 'card_get.png'))
    ok(pg.inner_text('#clear-next') == 'つぎの 問題へ' and pg.inner_text('#clear-back') == 'つぎの 神社へ', 'カードを もらった ところで「つぎの 問題へ（上級）」か「つぎの 神社へ」を えらべる', (pg.inner_text('#clear-next'), pg.inner_text('#clear-back')))
    pg.click('#clear-back')
    ok(sg(pg, 'screen()') == 'map' and pg.locator('.pin.locked').count() == NCH - 2 and pg.locator('.stop.done #pin-c1').count() == 1 and pg.locator('.stop.now #pin-c2').count() == 1 and 'カード' in pg.inner_text('#pin-c1'), '道のり：1つ目に「済」と カードの しるし・2つ目が ひらいて キュッポが 進む（上級を とかなくても）')
    ok(pg.locator('.stop.gold').count() == 0 and pg.locator('.pin-gold').count() == 0 and '金の しるし 0 / 6' in pg.inner_text('#part-p1 .stop.goal'), 'まだ 金の しるしは ない（地図）', pg.inner_text('#part-p1 .stop.goal'))
    ok('すずめ神社の 初級と 中級を とくと ひらく' in pg.inner_text('#pin-c3'), 'ひらいていない 神社の 文言：「○○の 初級と 中級を とくと ひらく」', pg.inner_text('#pin-c3'))
    pg.click('#btn-map-book'); ok(pg.locator('#card-c1.gold').count() == 0 and '金の しるし' in pg.inner_text('#card-c1 .gold-todo') and '2 / 3' in pg.inner_text('#card-c1 .gold-todo') and '初級と 中級' in pg.inner_text('#card-c2'), 'カード帳：金の しるしは まだ（のこり 2 / 3 と 出る）', pg.inner_text('#card-c1'))
    pg.click('#btn-book-back'); pg.click('#pin-c1'); ok(pg.locator('#ema-c1c.locked').count() == 0, '上級は あとから いつでも ちょうせん できる')
    pg.click('#ema-c1c'); ok(sg(pg, 'problem()') == 'c1c', '上級が 出る')
    type_answer(pg, ans_text(pg, 'c1c')); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])', timeout=4000)
    ok(pg.is_visible('#card-get') and '金の しるし' in pg.inner_text('#card-get') and pg.locator('#card-get .tcard.gold').count() == 1, '本番を ぜんぶ とくと カードに「金の しるし（全問クリア）」が つく', pg.inner_text('#card-get'))
    pg.wait_for_timeout(700); pg.screenshot(path=str(SHOTS / 'card_gold.png'))
    pg.click('#clear-next')
    ok(sg(pg, 'screen()') == 'map' and pg.locator('.stop.gold #pin-c1').count() == 1 and pg.inner_text('.stop.gold .stop-no') == '金' and '金の しるし' in pg.inner_text('#pin-c1 .pin-gold') and '金の しるし 1 / 6' in pg.inner_text('#part-p1 .stop.goal'), '地図：1つ目に 金の しるし（番号が「金」・ふだに「★ 金の しるし」・ゴールに 1 / 6）')
    pg.screenshot(path=str(SHOTS / 'map_gold.png'))
    pg.click('#pin-c3'); ok(sg(pg, 'screen()') == 'map', '3つ目は まだ（順番は とばせない）')
    pg.click('#btn-map-book'); ok(sg(pg, 'screen()') == 'book' and pg.locator('#book .tcard').count() == NCH and pg.locator('#book .tcard.none').count() == NCH - 1 and pg.locator('#book .book-part').count() == 3 and 'はんぶん技' in pg.inner_text('#card-c1') and '底辺 × 高さ ÷ 2' in pg.inner_text('#card-c1') and 'すべらせ技' not in pg.inner_text('#book'), 'カード帳：もらった カードは 技の 名前と 決まりが 見返せる・まだの 技は「？？？」')
    ok(pg.locator('#card-c1.gold').count() == 1 and '全問クリア' in pg.inner_text('#card-c1 .gold-mark') and pg.locator('#book .tcard.gold').count() == 1, 'カード帳：金の しるし（全問クリア）が わかる')
    ok(pg.evaluate(INK.replace("document.getElementById('%s')", "document.querySelector('#card-c1 canvas')")) > 300, 'カードに 図が かいてある')
    pg.screenshot(path=str(SHOTS / 'book.png'))
    pg.reload(); pg.wait_for_timeout(300)
    ok('カード 1 / %d' % NCH in pg.inner_text('#start-sub') and '★ 9 / %d' % TOT in pg.inner_text('#start-sub'), 'とじて 開いても 記録が のこる（カード 1 / 18・★ 9）', pg.inner_text('#start-sub'))
    keys = pg.evaluate('Object.keys(localStorage)'); ok(keys and all(k.startswith('sangaku-meguri.') for k in keys), '記録の キーは sangaku-meguri. で はじまる', keys)
    pg.click('#btn-start'); ok(pg.locator('.stop.gold #pin-c1').count() == 1 and pg.locator('.pin.locked').count() == NCH - 2, '読みこみ後も 金の しるし・ひらいた 神社は そのまま')
    pg.click('#btn-map-book'); ok(pg.locator('#card-c1.gold').count() == 1, '読みこみ後も カード帳に 金の しるし'); pg.click('#btn-book-back')
    pg.click('#pin-c1'); ok(sg(pg, 'screen()') == 'shrine' and pg.is_hidden('#intro') and pg.locator('#shrine-seal .tcard.gold').count() == 1, '2回目からは お手本を はさまない（絵馬から 見られる）・神社にも 金の カード')
    pg.click('#btn-shrine-back'); pg.click('#pin-c2'); ok(sg(pg, 'intro()')['open'] and sg(pg, 'intro()')['ch'] == 'c2', '次の 神社でも、はじめは お手本から'); pg.click('#intro-skip')
    for k, c in enumerate(CHS1[1:], start=2):
        solve(pg, c + 'p'); solve(pg, c + 'a'); sg(pg, "show('map')")
        ok(len(sg(pg, 'save()')['cards']) == k - 1 and pg.locator('.pin.locked').count() == NCH - k, '%s 初級だけ → まだ カードなし・次は ひらかない' % c)
        solve(pg, c + 'b'); sg(pg, "show('map')")
        ok(len(sg(pg, 'save()')['cards']) == k and pg.locator('.pin.locked').count() == NCH - k - 1 and pg.locator('.stop.gold').count() == 1, '%s 初級＋中級 → カード %d まい・次が ひらく（金は まだ）' % (c, k))
    ok(pg.locator('#pin-c7.locked').count() == 0 and pg.locator('.stop.now #pin-c7').count() == 1 and pg.locator('#part-p1 .stop.goal.done').count() == 1 and '金の しるし 1 / 6' in pg.inner_text('#part-p1 .stop.goal'), 'ふくろう天神の カードを とると 第1部 ゴール → 第2部の 道（りす神社）が ひらく')
    pg.locator('#part-p2').scroll_into_view_if_needed(); pg.wait_for_timeout(100); pg.screenshot(path=str(SHOTS / 'map_part2.png'))
    pg.click('#pin-c7'); it = sg(pg, 'intro()'); ok(sg(pg, 'screen()') == 'shrine' and it['open'] and it['ch'] == 'c7' and pg.inner_text('#intro-title') == 'おなじ半径技', '第2部の 神社でも はじめは お手本から', it); pg.click('#intro-skip')
    pg.reload(); pg.wait_for_timeout(300); ok('カード 6 / %d' % NCH in pg.inner_text('#start-sub') and '★ 39 / %d' % TOT in pg.inner_text('#start-sub'), '初級・中級だけで 第1部の カード 6まい（★ 39）。読みこみ後も 同じ', pg.inner_text('#start-sub'))
    for k, c in enumerate(CHS2, start=7):
        solve(pg, c + 'p'); solve(pg, c + 'a'); sg(pg, "show('map')")
        ok(len(sg(pg, 'save()')['cards']) == k - 1 and pg.locator('.pin.locked').count() == NCH - k, '第2部 %s 初級だけ → まだ カードなし' % c)
        solve(pg, c + 'b'); sg(pg, "show('map')")
        ok(len(sg(pg, 'save()')['cards']) == k and pg.locator('.pin.locked').count() == max(0, NCH - k - 1), '第2部 %s 初級＋中級 → カード %d まい・次が ひらく' % (c, k))
    ok(pg.locator('#part-p2 .stop.goal.done').count() == 1 and '金の しるし 0 / 6' in pg.inner_text('#part-p2 .stop.goal') and pg.locator('#pin-c13.locked').count() == 0 and pg.locator('.stop.now #pin-c13').count() == 1, '第2部の カードを ぜんぶ とると 第2部 ゴール → 第3部の 道（とんび神社）が ひらく')
    for k, c in enumerate(CHS3, start=13):
        solve(pg, c + 'p'); solve(pg, c + 'a'); sg(pg, "show('map')")
        ok(len(sg(pg, 'save()')['cards']) == k - 1 and pg.locator('.pin.locked').count() == NCH - k, '第3部 %s 初級だけ → まだ カードなし' % c)
        solve(pg, c + 'b'); sg(pg, "show('map')")
        ok(len(sg(pg, 'save()')['cards']) == k and pg.locator('.pin.locked').count() == max(0, NCH - k - 1), '第3部 %s 初級＋中級 → カード %d まい・次が ひらく' % (c, k))
    ok(pg.locator('#part-p3 .stop.goal.done').count() == 1 and pg.locator('#final-goal.done').count() == 1 and 'ぜんぶの 道を めぐった！' in pg.inner_text('#final-goal') and '金の しるし 1 / 18' in pg.inner_text('#final-goal'), 'カード 18まいで さいごの ゴール「ぜんぶの 道を めぐった！」', pg.inner_text('#final-goal'))
    pg.locator('#final-goal').scroll_into_view_if_needed(); pg.wait_for_timeout(150); pg.screenshot(path=str(SHOTS / 'map_part3_goal.png'))
    solve(pg, 'c5c'); ok(pg.is_hidden('#card-get'), 'ちょうせんが のこっている 神社は、上級を といても まだ 金では ない')
    solve(pg, 'c5d'); ok(pg.is_visible('#card-get') and pg.locator('#card-get .tcard.gold').count() == 1, 'ちょうせんまで とくと 金の しるし（うさぎ明神）')
    for pid in MAINS:
        if not sg(pg, 'save()')['stars'].get(pid): solve(pg, pid)
    sg(pg, "show('map')")
    sv = sg(pg, 'save()'); ok(len(sv['cards']) == NCH and sum(sv['stars'].values()) == TOT and pg.locator('.stop.gold').count() == NCH and '金の しるし 6 / 6' in pg.inner_text('#part-p1 .stop.goal') and '金の しるし 6 / 6' in pg.inner_text('#part-p3 .stop.goal') and '金の しるし 18 / 18' in pg.inner_text('#final-goal'), 'ぜんぶ とくと カード 18まい・★ %d・金の しるし 18' % TOT, sv)
    pg.locator('#part-p1 .stop.goal').scroll_into_view_if_needed(); pg.wait_for_timeout(100); pg.screenshot(path=str(SHOTS / 'map_goal.png'))
    ok(not errs, 'エラー 0', errs); ctx.close()

    print('[8] お手本アニメ（字幕つき・スキップ・もう一度）')
    ctx, pg, errs = open_page(b, reduce=False)
    pg.click('#btn-start'); pg.click('#pin-c1'); pg.wait_for_timeout(1500)
    it = sg(pg, 'intro()'); ok(it['open'] and not it['reduce'] and 1.0 < it['t'] < 2.5 and pg.is_hidden('#intro-step'), '自動で 再生される（1.5秒で %.1f秒ぶん 進む）' % it['t'], it)
    ok(pg.inner_text('#intro-cap') != '' and pg.inner_text('#intro-title') == 'はんぶん技' and pg.evaluate(INK % 'intro-cv') > 2000, '字幕と 技の 名前・図が 出ている')
    w0 = pg.evaluate("parseFloat(document.getElementById('intro-bar').style.width)"); pg.wait_for_timeout(600); w1 = pg.evaluate("parseFloat(document.getElementById('intro-bar').style.width)")
    ok(w1 > w0 > 0, '進みぐあいの 線が のびる', (w0, w1))
    sg(pg, 'introSeek(10.5)'); pg.wait_for_timeout(120); c = chips(pg, '#intro-watch'); f1 = pg.evaluate(INK % 'intro-cv')
    ok(sg(pg, 'intro()')['scene'] == 2 and any(x['same'] and x['lit'] and abs(x['v'] - 12) < 1e-6 for x in c), '指が 点を 動かす コマ：かわらない 数字（面積 12）が 光る', c)
    pg.screenshot(path=str(SHOTS / 'intro_1.png'))
    sg(pg, 'introSeek(16.5)'); pg.wait_for_timeout(120); pg.screenshot(path=str(SHOTS / 'intro_2.png'))
    sg(pg, 'introSeek(22.5)'); pg.wait_for_timeout(120); pg.screenshot(path=str(SHOTS / 'intro_3.png'))
    ok('はんぶん技' in pg.inner_text('#intro-cap'), 'さいごの コマで 技の 名前を 言う', pg.inner_text('#intro-cap'))
    pg.click('#intro-again'); pg.wait_for_timeout(200); it = sg(pg, 'intro()'); ok(it['t'] < 0.6 and it['scene'] == 0 and not it['done'], '「もう一度 見る」で はじめから', it)
    sg(pg, 'introSeek(%f)' % (it['total'] - 0.3)); pg.wait_for_timeout(700); it = sg(pg, 'intro()')
    ok(it['done'] and 'ready' in pg.get_attribute('#intro-go', 'class') and pg.inner_text('#intro-skip') == 'とじる' and sg(pg, 'save()')['seen'].get('c1'), 'さいごまで 見ると「ためしに やってみよう」が 光る', it)
    pg.click('#intro-again'); pg.wait_for_timeout(300); ok(0 < sg(pg, 'intro()')['t'] < 0.8, '見おわった あとでも「もう一度 見る」')
    pg.click('#intro-skip'); ok(pg.is_hidden('#intro') and sg(pg, 'screen()') == 'shrine', '「スキップ」で すぐ とじる')
    pg.click('#ema-anim'); pg.wait_for_timeout(200); pg.click('#intro-go'); ok(sg(pg, 'problem()') == 'c1p', 'とちゅうでも「ためしに やってみよう」で ためしへ')
    info = pg.evaluate("SangakuData.chapters.map(c=>{const it=SangakuData.intro[c.id];return [c.id,it.scenes.reduce((a,s)=>a+s.d,0),it.scenes.length,it.scenes.every(s=>s.cap&&s.cap.length>8),it.scenes.some(s=>s.finger&&s.b),it.watch.some(w=>w.same),it.scenes[it.scenes.length-1].cap.includes(c.tech)]})")
    for r in info:
        ok(15 <= r[1] <= 30 and r[2] >= 4 and r[3] and r[4] and r[5] and r[6], 'お手本 %s：%.1f秒・%d コマ・字幕・指で 動かす コマ・かわらない もの・技の 名前' % (r[0], r[1], r[2]), r)
    for c in CHS:
        sg(pg, "openShrine('%s')" % c); sg(pg, "openIntro('%s')" % c); n = sg(pg, 'intro()')['scenes']; tot = sg(pg, 'intro()')['total']; inks = []
        for k in range(n * 2): sg(pg, 'introSeek(%f)' % (tot * (k + 0.5) / (n * 2))); inks.append(pg.evaluate(INK % 'intro-cv'))
        ok(min(inks) > 2000 and pg.inner_text('#intro-shrine') != '', 'お手本 %s：どの コマも かける' % c, inks)
        pg.click('#intro-skip')
    ok(not errs, 'エラー 0', errs); ctx.close()

    print('[9] 前の 版の 記録・こわれた 記録が あっても 動く')
    OLD = '{"v":1,"stars":{"k1":3,"m3":2},"hints":{"k4":2},"seals":{"koneko":"2026-12-01"},"daily":{"date":"2026-12-01","id":"k1","done":true,"stars":3}}'
    for name, sv in (('前の 版（15問の ころ）の 記録', OLD), ('こわれた 記録（文字）', '"abc"'), ('こわれた 記録（中身が へん）', '{"v":2,"stars":"x","hints":[1],"cards":null,"seen":7,"prac":"y","daily":"z"}'),
                     ('知らない 章・問題が 入った 記録（あとで 章が ふえた・へった）', '{"v":2,"stars":{"c1a":3,"z9a":3,"c1b":99},"cards":{"z9":"2030-01-01"},"seen":{"z9":true},"prac":{"z9p":true},"hints":{"zz":2}}')):
        ctx, pg, errs = open_page(b, save=sv)
        pg.click('#btn-start'); n = pg.locator('.pin').count(); pg.click('#btn-map-book'); m = pg.locator('#book .tcard').count(); sg(pg, "open('c1a')"); pg.wait_for_timeout(100)
        st = pg.inner_text('#p-stars')
        solve(pg, 'c1b')
        ok(n == NCH and m == NCH and not errs and sg(pg, 'save()')['v'] == 2 and sg(pg, 'save()')['stars'].get('c1b') == 3, name + ' → エラーなしで 遊べる', (errs, sg(pg, 'save()')))
        if 'z9a' in sv: sg(pg, "show('title')"); ok('★ 6 / %d' % TOT in pg.inner_text('#start-sub') and 'カード 1 / %d' % NCH in pg.inner_text('#start-sub'), '知らない id は 数えない（★ 6 / 60・知らない 章の カードも 数えない）・いまの 章の 記録は そのまま', pg.inner_text('#start-sub'))
        if sv == OLD: sg(pg, "show('title')"); ok('★ 3 / %d' % TOT in pg.inner_text('#start-sub'), '前の 版の ★は ひきつがず はじめから（作り直しの ため）', pg.inner_text('#start-sub'))
        ctx.close()

    ctx, pg, errs = open_page(b, save='{"v":2,"stars":{"c1a":3,"c1b":2},"prac":{"c1p":true},"seen":{"c1":true}}')
    pg.click('#btn-start'); ok(sg(pg, 'save()')['cards'].get('c1') and pg.locator('.pin.locked').count() == NCH - 2 and pg.locator('.stop.gold').count() == 0 and not errs, '前の きまりの ころの 記録（初級・中級は といたが カードが ない）→ 開いた ときに カードを わたす', sg(pg, 'save()'))
    ctx.close()
    ctx, pg, errs = open_page(b, save='{"v":2,"stars":{"c1a":3,"c1b":2,"c1c":1},"cards":{"c1":"2026-12-01"},"seen":{"c1":true}}')
    pg.click('#btn-start'); ok(pg.locator('.stop.gold #pin-c1').count() == 1 and sg(pg, 'save()')['cards']['c1'] == '2026-12-01', '金の しるしは ★の 記録から 決まる（保存した 記録を 読みこんでも 同じ・もらった 日は そのまま）')
    ctx.close()

    P1DONE = '{"v":2,"stars":{' + ','.join('"%s":3' % i for i in MAINS if ch_of(i) in CHS1) + '},"prac":{},"seen":{"c1":true,"c2":true,"c3":true,"c4":true,"c5":true,"c6":true},"cards":{' + ','.join('"%s":"2026-12-20"' % c for c in CHS1) + '}}'
    ctx, pg, errs = open_page(b, save=P1DONE)
    ok('カード 6 / %d' % NCH in pg.inner_text('#start-sub') and '★ 60 / %d' % TOT in pg.inner_text('#start-sub'), '第2部が できる 前の 記録（第1部を ぜんぶ クリア）は そのまま 使える（カード 6・★ 60）', pg.inner_text('#start-sub'))
    pg.click('#btn-start'); ok(pg.locator('#part-p1 .stop.gold').count() == 6 and pg.locator('#pin-c7.locked').count() == 0 and pg.locator('.pin.locked').count() == NCH - 7 and pg.locator('.stop.now #pin-c7').count() == 1 and not errs, 'その 記録で 開くと 第2部の 1つ目（りす神社）が ひらいていて、キュッポが そこに いる', errs)
    ctx.close()

    print('[10] 今日の算額：同じ 日付なら 同じ 問題')
    ctx, pg, errs = open_page(b)
    a = pg.evaluate("[SangakuData.dailyIndex('2026-12-23'), SangakuData.dailyIndex('2026-12-23'), SangakuData.dailyIndex('2026-12-24')]")
    ctx2, pg2, errs2 = open_page(b, w=1280, h=800, mobile=False)
    a2 = pg2.evaluate("SangakuData.dailyIndex('2026-12-23')"); ctx2.close()
    ok(a[0] == a[1] == a2 and 0 <= a[0] < len(MAINS), '同じ 日付 → 同じ 問題（べつの 端末でも）', (a, a2))
    days = pg.evaluate("Array.from({length:700},(_,i)=>{const d=new Date(2026,11,23+i);return SangakuData.dailyIndex(SangakuData.dateStr(d))})")
    ok(len(set(days)) == len(MAINS) and sum(1 for i in range(1, 700) if days[i] == days[i - 1]) < 40, '日が かわると 問題も かわる（700日で 本番 %d問 ぜんぶ 出る）' % len(MAINS), sorted(set(days)))
    want = sg(pg, 'daily()'); ok(want == MAINS[pg.evaluate('SangakuData.dailyIndex(SangakuData.dateStr(new Date()))')], '今日の 問題 ＝ 今日の 日付から 決まる 本番の 1問')
    pg.click('#btn-daily'); ok(sg(pg, 'screen()') == 'play' and sg(pg, 'problem()') == want and '今日の算額' in pg.inner_text('#p-shrine') and '技' in pg.inner_text('#p-shrine'), 'タイトルの「今日の算額」→ その 問題（どの 技の 問題かも 出る）')
    type_answer(pg, ans_text(pg, want)); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])')
    pg.click('#clear-next'); ok(sg(pg, 'screen()') == 'title' and 'とけた' in pg.inner_text('#daily-sub') and sg(pg, 'save()')['daily']['done'], 'とくと タイトルに「とけた！」', pg.inner_text('#daily-sub'))
    pg.reload(); pg.wait_for_timeout(300); ok('とけた' in pg.inner_text('#daily-sub'), '開き直しても 今日は「とけた！」')
    ok(not errs, 'エラー 0', errs); ctx.close()

    print('[11] 画面：360px で 図と 数字キーが 重ならない・PC 幅でも くずれない（6つの 大きさ）')
    SEL = ['.p-head', '.p-q', '#p-fig', '#p-hint', '.p-tools', '.p-ans', '#p-keys']
    HALF = '{"v":2,"stars":{"c1a":3,"c1b":2,"c1c":3,"c2a":1},"prac":{"c1p":true,"c2p":true},"seen":{"c1":true,"c2":true},"cards":{"c1":"2026-12-23"}}'
    for (w, h, mobile) in ((360, 780, True), (390, 844, True), (320, 568, True), (768, 1024, True), (1280, 800, False), (1920, 1080, False)):
        ctx, pg, errs = open_page(b, w=w, h=h, mobile=mobile, save=HALF)
        tag = '%dx%d' % (w, h); bad = []; figmin = 1e9
        for pid in IDS:
            for hint in (0, 3):
                sg(pg, "open('%s')" % pid)
                for _ in range(hint):
                    if pg.is_enabled('#btn-hint'): pg.click('#btn-hint')
                pg.wait_for_timeout(60)
                rs = rects(pg, SEL)
                for i in range(len(rs)):
                    r = rs[i]
                    if r is None: continue
                    if r[0] < -0.5 or r[1] < -0.5 or r[2] > w + 0.5 or r[3] > h + 0.5: bad.append((pid, hint, SEL[i], 'はみ出す'))
                    for j in range(i + 1, len(rs)):
                        if overlap(r, rs[j]): bad.append((pid, hint, SEL[i], SEL[j], '重なる'))
                f = rs[2]; figmin = min(figmin, f[3] - f[1])
                cvb = pg.evaluate("(()=>{const c=document.getElementById('fig'),r=c.getBoundingClientRect(),f=document.getElementById('p-fig').getBoundingClientRect();return [r.width,r.height,f.width,f.height,c.width,c.height,devicePixelRatio]})()")
                if abs(cvb[0] - (cvb[2] - 4)) > 1 or abs(cvb[1] - (cvb[3] - 4)) > 1 or abs(cvb[4] - cvb[0] * cvb[6]) > 2: bad.append((pid, hint, 'canvas の 大きさ', cvb))
                pts = pg.evaluate("(()=>{const r=document.getElementById('p-fig').getBoundingClientRect(),wb=document.getElementById('watch'),top=wb.hidden?r.top+8:wb.getBoundingClientRect().bottom-2,g=__sg.geom();return Object.keys(g).filter(n=>!g[n].hide).filter(n=>{const p=__sg.pos(n);return p.x<r.left+8||p.x>r.right-8||p.y<top||p.y>r.bottom-8})})()")
                if pts: bad.append((pid, hint, '点が 板の はし・札に 近すぎる', pts))
                wc = pg.evaluate("(()=>{const wb=document.getElementById('watch');if(wb.hidden)return null;const f=document.getElementById('p-fig').getBoundingClientRect();return [...wb.children].filter(e=>{const r=e.getBoundingClientRect();return r.left<f.left-0.5||r.right>f.right+0.5||r.bottom>f.top+f.height*0.45}).length})()")
                if wc: bad.append((pid, hint, '札が はみ出す', wc))
        sw = pg.evaluate('document.documentElement.scrollWidth')
        need = 120 if h < 600 else 200
        ok(not bad and sw <= w, tag + ' %d問（ヒントなし／3つ 見た）：問い・図・札・ボタン・数字キーが 重ならない・はみ出さない・横スクロールなし' % len(IDS), bad[:6])
        ok(figmin >= need, tag + ' 図の 高さが いつも %dpx 以上（いちばん 小さくて %dpx）' % (need, figmin), figmin)
        KB = "[...document.querySelectorAll('.key')].map(e=>{const r=e.getBoundingClientRect();return [r.width,r.height,e.getAttribute('data-k')]}).filter(k=>k[0]>0)"
        sg(pg, "open('c1a')"); kb = pg.evaluate(KB)
        ok(len(kb) == 12 and all(k[0] >= 44 and k[1] >= 38 for k in kb) and '√' not in [k[2] for k in kb], tag + ' 数字キー 12こ が 押しやすい 大きさ（第1部・第2部に √ キーは 出ない）', kb[:2])
        rbad = []
        for pid in [i for i in IDS if ch_of(i) in CHS3]:
            sg(pg, "open('%s')" % pid); pg.keyboard.type('12r3/5'); pg.wait_for_timeout(40)
            kb = pg.evaluate(KB); r = rects(pg, ['#ans-box', '#btn-del2', '#btn-ok', '#ans-view'])
            if not (len(kb) == 12 and all(k[0] >= 44 and k[1] >= 38 for k in kb) and '√' in [k[2] for k in kb] and 'del' not in [k[2] for k in kb]): rbad.append((pid, 'キー', kb))
            if any(x is None for x in r) or overlap(r[0], r[1]) or overlap(r[1], r[2]) or r[1][2] - r[1][0] < 44 or r[1][3] - r[1][1] < 38 or r[3][0] < r[0][0] - 0.5 or r[3][2] > r[0][2] + 0.5: rbad.append((pid, '答えの 行', r))
            if pg.evaluate("(()=>{const b=document.getElementById('ans-view');return b.scrollWidth>b.clientWidth+1})()"): rbad.append((pid, '入力が はみ出す'))
        ok(not rbad, tag + ' 第3部：√ キーつきの 数字キー 12こ＋答えの 横の「けす」。「12√3/5」と 入れても はみ出さない', rbad[:4])
        if (w, h) == (1280, 800):
            sg(pg, "open('c3c')"); drag(pg, 'P', 60, 0); pg.wait_for_timeout(200); pg.screenshot(path=str(SHOTS / 'pc_problem.png'))
            sg(pg, "open('c12a')"); pg.wait_for_timeout(200); pg.screenshot(path=str(SHOTS / 'pc_problem_part2.png'))
            r = rects(pg, ['#p-fig', '.p-q']); ok(r[0][2] <= r[1][0] and r[0][3] - r[0][1] > 500, 'PC：図が 左・問いと キーが 右に ならぶ', r)
            solve(pg, 'c3c'); pg.wait_for_timeout(300); pg.screenshot(path=str(SHOTS / 'pc_clear.png'))
        solve(pg, 'c6c'); pg.wait_for_timeout(200)
        r = rects(pg, ['#clear .sheet', '#clear-next'])
        ok(r[0][1] >= -0.5 and r[0][3] <= h + 0.5 and r[0][0] >= -0.5 and r[0][2] <= w + 0.5, tag + ' 正解の シートが 画面に おさまる', r)
        pg.locator('#clear-next').scroll_into_view_if_needed(); r = rects(pg, ['#clear-next']); ok(r[0][3] <= h + 0.5, tag + ' 「つぎへ」ボタンに とどく')
        # お手本アニメの シート
        ibad = []
        for c in CHS:
            sg(pg, "openShrine('%s')" % c); sg(pg, "openIntro('%s')" % c); pg.wait_for_timeout(60)
            n = sg(pg, 'intro()')['scenes']
            for k in range(n):
                r = rects(pg, ['#intro .sheet', '.intro-stage', '#intro-watch', '#intro-cap', '#intro-skip', '#intro-again', '#intro-go'])
                if r[0][0] < -0.5 or r[0][2] > w + 0.5 or r[0][1] < -0.5 or r[0][3] > h + 0.5: ibad.append((c, k, 'シートが はみ出す', r[0]))
                if h >= 700 and (r[6][3] > h + 0.5 or pg.evaluate("document.querySelector('#intro .sheet').scrollHeight > document.querySelector('#intro .sheet').clientHeight + 1")): ibad.append((c, k, 'スクロールが いる'))
                for i in range(1, 7):
                    for j in range(i + 1, 7):
                        if overlap(r[i], r[j]): ibad.append((c, k, i, j, '重なる'))
                if pg.evaluate("[...document.querySelectorAll('#intro-watch .chip')].some(e=>{if(e.hidden)return false;const r=e.getBoundingClientRect();return r.right>innerWidth-4||r.left<4})"): ibad.append((c, k, '札が はみ出す'))
                if r[1][3] - r[1][1] < (110 if h < 600 else 150): ibad.append((c, k, '図が 小さい', r[1][3] - r[1][1]))
                if k < n - 1: pg.click('#intro-step')
            if (w, h) == (1280, 800) and c == 'c5': pg.wait_for_timeout(100); pg.screenshot(path=str(SHOTS / 'pc_intro.png'))
            if (w, h) == (360, 780) and c == 'c8': pg.wait_for_timeout(100); pg.screenshot(path=str(SHOTS / 'intro_part2.png'))
            if (w, h) == (360, 780) and c == 'c13': pg.wait_for_timeout(100); pg.screenshot(path=str(SHOTS / 'intro_part3.png'))
            pg.locator('#intro-skip').scroll_into_view_if_needed(); pg.click('#intro-skip')
        ok(not ibad, tag + ' お手本アニメ（6つ・ぜんぶの コマ）：図・札・字幕・ボタンが 重ならない・はみ出さない', ibad[:5])
        for scr in ('title', 'map', 'book'):
            sg(pg, "show('%s')" % scr); pg.wait_for_timeout(60)
            sw = pg.evaluate('document.documentElement.scrollWidth')
            cut = pg.evaluate("[...document.querySelectorAll('#scr-%s button, #scr-%s h1, #scr-%s h2, #scr-%s .tcard, #scr-%s .part')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-0.5||r.right>innerWidth+0.5||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+1))}).map(e=>e.id||e.textContent)" % ((scr,) * 5))
            ok(sw <= w and not cut, tag + ' %s：横に はみ出さない' % scr, (sw, cut))
            if scr == 'map':
                pins = rects(pg, ['#pin-' + c for c in CHS1] + ['#part-p1 .stop.goal'] + ['#pin-' + c for c in CHS2] + ['#part-p2 .stop.goal'] + ['#pin-' + c for c in CHS3] + ['#part-p3 .stop.goal', '#final-goal'])
                ok(all(not overlap(pins[i], pins[j]) for i in range(len(pins)) for j in range(i + 1, len(pins))) and all(pins[i][3] <= pins[i + 1][1] + 0.5 for i in range(len(pins) - 1)), tag + ' 道のり：第1部 → 第2部 → 第3部（6つずつ・ゴールつき）→ さいごの ゴール が 上から 順に ならぶ（重ならない）', pins)
                if (w, h) == (1280, 800): pg.screenshot(path=str(SHOTS / 'pc_map.png'))
        for c in ('c1', 'c5', 'c11', 'c17'):
            sg(pg, "openShrine('%s')" % c); pg.wait_for_timeout(60)
            em = pg.evaluate("[...document.querySelectorAll('.ema')].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})")
            ok(pg.evaluate('document.documentElement.scrollWidth') <= w and all(not overlap(em[i], em[j]) for i in range(len(em)) for j in range(i + 1, len(em))) and all(e[0] >= 0 and e[2] <= w for e in em), tag + ' 神社 %s：絵馬 %d まいが 重ならない' % (c, len(em)), em)
        if (w, h) == (360, 780):
            sg(pg, "open('c8c')"); drag(pg, 'D', -60, 0); pg.wait_for_timeout(200); pg.screenshot(path=str(SHOTS / 'problem_part2.png'))
            sg(pg, "open('c12b')"); pg.wait_for_timeout(200); pg.screenshot(path=str(SHOTS / 'problem_part2_box.png'))
            sg(pg, "show('title')"); r = rects(pg, ['#btn-start', '#btn-daily', '#btn-howto']); ok(r[2][3] <= h, '360x780 タイトル：はじめる・今日の算額・遊び方が 最初の 画面に 入る', r)
        ok(not errs, tag + ' エラー 0', errs); ctx.close()

    print('[13] 音：音楽と 効果音（設定の 保存・オンオフ・場面ごとの 曲・ジングル）')
    snd = lambda pg: sg(pg, 'sound()')
    au = lambda pg: pg.evaluate('window.__audio')
    ctx, pg, errs = open_page(b, audio=True, save=ALL_SEEN)
    info = pg.evaluate('SangakuSound.info()')
    ok(sorted(info['tracks']) == ['intro', 'intro2', 'intro3', 'map', 'map2', 'map3', 'think', 'think2', 'think3'] and all(55 <= t['len'] <= 65 and t['notes'] >= 40 for t in info['tracks'].values()), '曲は 9つ（道のり・問題・お手本 × 第1部／第2部／第3部）。どれも 約1分で ループ', info['tracks'])
    ok(0.5 <= info['fade'] <= 1 and info['maxMusic'] <= 32 and info['maxSfx'] <= 12, '切りかえは 0.5〜1秒の クロスフェード・同時に 鳴る 数に 上限', info)
    ok(info['tracks']['think']['vol'] < info['tracks']['map']['vol'] and info['tracks']['think']['notes'] < info['tracks']['map']['notes'] < info['tracks']['intro']['notes'], '問題の 曲は 音が 少なく 小さい（考える じゃまを しない）')
    ok(info['tracks']['map2']['notes'] != info['tracks']['map']['notes'] and info['tracks']['think2']['notes'] != info['tracks']['think']['notes'] and len(set(info['tracks'][k]['notes'] for k in ('map', 'map2', 'map3'))) == 3 and len(set(info['tracks'][k]['notes'] for k in ('think', 'think2', 'think3'))) == 3 and len(set(info['tracks'][k]['notes'] for k in ('intro', 'intro2', 'intro3'))) == 3, '第2部・第3部の 曲は それぞれ ちがう（楽器・調を かえた）')
    need = ['grab', 'release', 'fixed', 'line', 'erase', 'key', 'del', 'submit', 'wrong', 'hint', 'step', 'unlock', 'nav', 'btn']
    ok(all(n in info['sfx'] for n in need) and sorted(info['jingles']) == ['card', 'correct', 'gold'], '効果音 %d しゅるい・ジングル 3つ（正解・カード・金の しるし）' % len(info['sfx']), info['sfx'])
    # 本物の 音の 計算（音は 出さない）：無音でも 音割れでも ないこと
    rr_ = pg.evaluate("""async () => { const S = SangakuSound, I = S.info(), out = { t: {}, j: {}, s: {} };
      for (const k of Object.keys(I.tracks)) out.t[k] = await S.render('track', k, 16);
      for (const k of I.jingles) out.j[k] = await S.render('jingle', k, 4.5);
      for (const k of I.sfx) out.s[k] = await S.render('sfx', k, 1.2);
      return out; }""")
    if rr_['t']['map'] is None: print('      （OfflineAudioContext が ないので 音の 計算は とばす）')
    else:
        bad = [(k, v) for grp in rr_.values() for k, v in grp.items() if v.get('err') or v['bad'] or not (0.004 < v['peak'] < 0.98)]
        ok(not bad, '曲 9・ジングル 3・効果音 %d を 本物の WebAudio で 計算：無音・音割れ・エラーなし' % len(rr_['s']), bad)
        print('      曲の 大きさ（peak / rms）：' + '　'.join('%s %.2f/%.3f' % (k, v['peak'], v['rms']) for k, v in rr_['t'].items()))
        print('      ジングル：' + '　'.join('%s %.2f（%.1f秒）' % (k, v['peak'], v['soundSec']) for k, v in rr_['j'].items()))
        ok(all(rr_['t']['think' + v]['rms'] < rr_['t']['map' + v]['rms'] and rr_['t']['think' + v]['rms'] < rr_['t']['intro' + v]['rms'] for v in ('', '2', '3')), '問題の 曲は ほかの 曲より 小さい（計算した 音量で・どの 部でも）', rr_['t'])
        ok(all(v['soundSec'] < 1.3 for v in rr_['s'].values()) and sum(1 for v in rr_['s'].values() if v['soundSec'] < 0.3) >= 10 and rr_['j']['correct']['soundSec'] < rr_['j']['card']['soundSec'] < rr_['j']['gold']['soundSec'] < 4.2, '効果音は みじかい（どれも 1.3秒 未満・ほとんどは 0.3秒 未満）・ジングルは 正解 ＜ カード ＜ 金の しるし の 順に 長い', {k: v['soundSec'] for k, v in list(rr_['s'].items()) + list(rr_['j'].items())})
        ok(max(v['peak'] for v in rr_['s'].values()) <= max(v['peak'] for v in rr_['j'].values()) + 0.05, '効果音は ジングルより 大きく ない')
    pg.wait_for_timeout(500); d = snd(pg); a0 = au(pg)
    ok(not d['started'] and d['playing'] is None and a0['ctx'] == 0 and a0['osc'] == 0, '最初の タップまで 音は 鳴らさない（AudioContext も 作らない）', (d, a0))
    ok(pg.inner_text('#btn-music') == '音楽 オン' and pg.inner_text('#btn-sfx') == '効果音 オン' and pg.get_attribute('#btn-music', 'aria-pressed') == 'true', 'タイトルに「音楽 オン／オフ」「効果音 オン／オフ」が べつべつに ある（はじめは オン）')
    pg.click('#btn-howto'); pg.wait_for_timeout(700); d = snd(pg); a1 = au(pg)
    ok(d['started'] and d['state'] == 'running' and d['playing'] == 'map' and a1['ctx'] == 1 and a1['osc'] > 0, '最初の タップで 鳴りはじめる（タイトルの 曲 map）', (d, a1))
    pg.click('#tut-skip'); pg.wait_for_timeout(900); a2 = au(pg); ok(a2['osc'] > a1['osc'], '曲が 鳴りつづける（音が 予約されて いく）', (a1, a2))
    def scene_is(want, msg):
        pg.wait_for_timeout(150); d = snd(pg); ok(d['scene'] == want and d['playing'] == want, msg + ' → ' + want, d)
    pg.click('#btn-start'); scene_is('map', '道のり')
    pg.click('#pin-c1'); scene_is('map', '神社（第1部）')
    pg.click('#ema-anim'); scene_is('intro', 'お手本アニメ')
    pg.click('#intro-step'); ok('step' in snd(pg)['log'], 'お手本の コマ送りに 効果音')
    pg.click('#intro-go'); scene_is('think', 'ためし・問題（静かな 曲）')
    sg(pg, "open('c2a')"); lg0 = len(snd(pg)['log']); drag(pg, 'A', 40, 0); lg = snd(pg)['log'][lg0:]
    ok('grab' in lg and 'release' in lg, '点を つかむ・はなす 音', lg)
    sg(pg, "open('c5b')"); x, y = pos(pg, 'A'); pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.up(); ok(snd(pg)['log'][-1] == 'fixed', '動かせない 点は「ポコッ」', snd(pg)['log'][-3:])
    pg.click('#btn-aux'); tap(pg, 'A'); tap(pg, 'M'); ok('line' in snd(pg)['log'][-3:], '補助線を ひく 音', snd(pg)['log'][-4:])
    pg.wait_for_timeout(80); pg.click('#btn-undo'); ok(snd(pg)['log'][-1] == 'erase', '補助線を けす 音')
    pg.wait_for_timeout(80); pg.click('#btn-hint'); ok(snd(pg)['log'][-1] == 'hint', 'ヒントを ひらく 音')
    pg.wait_for_timeout(80); pg.click('.key[data-k="7"]'); ok(snd(pg)['log'][-1] == 'key', '数字キーの 音'); pg.wait_for_timeout(80); pg.click('.key[data-k="del"]'); ok(snd(pg)['log'][-1] == 'del', '「けす」の 音')
    pg.wait_for_timeout(80); type_answer(pg, '7'); pg.wait_for_timeout(80); pg.click('#btn-ok'); ok(snd(pg)['log'][-2:] == ['submit', 'wrong'] and snd(pg)['jingles'] == [], 'こたえる → まちがい：やさしい 音（ジングルは 鳴らない）', snd(pg)['log'][-3:])
    pg.wait_for_timeout(80); solve(pg, 'c1a'); ok(snd(pg)['jingles'] == ['correct'], '正解：鈴と 太鼓の ジングル', snd(pg)['jingles'])
    solve(pg, 'c1b'); pg.wait_for_timeout(1300); ok(snd(pg)['jingles'][-2:] == ['correct', 'card'], 'カードを もらう：晴れやかな ジングル', snd(pg)['jingles'])
    lg0 = len(snd(pg)['log']); pg.click('#clear-back'); pg.wait_for_timeout(700); lg = snd(pg)['log'][lg0:]
    ok('nav' in lg and 'unlock' in lg, '画面の 切りかえの 音・神社が ひらく 音', lg); scene_is('map', '道のりに もどる')
    solve(pg, 'c1c'); pg.wait_for_timeout(1300); ok(snd(pg)['jingles'][-2:] == ['correct', 'gold'], '金の しるし：もう一段 はなやかな ジングル', snd(pg)['jingles'])
    sg(pg, "show('book')"); pg.wait_for_timeout(100); lg0 = len(snd(pg)['log']); pg.click('#btn-book-back'); pg.wait_for_timeout(50); ok(snd(pg)['log'][lg0:] != [], 'ボタンを おすと 何か 音が する', snd(pg)['log'][lg0:])
    sg(pg, "openShrine('c7')"); scene_is('map2', '第2部の 神社（曲が かわる）')
    sg(pg, "openIntro('c7')"); scene_is('intro2', '第2部の お手本'); pg.click('#intro-skip'); scene_is('map2', 'お手本を とじる')
    sg(pg, "open('c7a')"); scene_is('think2', '第2部の 問題')
    sg(pg, "openShrine('c13')"); scene_is('map3', '第3部の 神社（また 曲が かわる）')
    sg(pg, "openIntro('c13')"); scene_is('intro3', '第3部の お手本'); pg.click('#intro-skip')
    sg(pg, "open('c13a')"); scene_is('think3', '第3部の 問題')
    sg(pg, "show('title')"); scene_is('map', 'タイトル')
    # タブが 見えない 間は 止める
    pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(200); d = snd(pg); a3 = au(pg)
    pg.wait_for_timeout(700); ok(d['state'] == 'suspended' and d['playing'] is None and au(pg)['osc'] == a3['osc'], 'タブが 見えない 間は 止まる（新しい 音を 作らない）', (d, a3, au(pg)))
    pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(700); d = snd(pg)
    ok(d['state'] == 'running' and d['playing'] == 'map' and au(pg)['osc'] > a3['osc'], '見えるように なると また 鳴る', d)
    # 音楽 オフ
    pg.click('#btn-music'); pg.wait_for_timeout(2700); a4 = au(pg); d = snd(pg)
    ok(pg.inner_text('#btn-music') == '音楽 オフ' and pg.get_attribute('#btn-music', 'aria-pressed') == 'false' and d['playing'] is None and not d['music'], '「音楽 オフ」で 曲が 止まる', d)
    st = pg.evaluate("JSON.parse(localStorage.getItem('sangaku-meguri.settings'))"); ok(st.get('music') is False and st.get('sfx') is True and st.get('tutDone') is True, '設定は sangaku-meguri.settings に 保存（音楽 オフ・効果音 オン）', st)
    pg.wait_for_timeout(900); ok(au(pg)['osc'] == a4['osc'], '曲の 音は もう 作られない', (a4, au(pg)))
    sg(pg, "open('c1a')"); pg.wait_for_timeout(200); ok(snd(pg)['playing'] is None, '場面が かわっても 曲は 鳴らない')
    pg.click('.key[data-k="3"]'); pg.wait_for_timeout(100); ok(snd(pg)['log'][-1] == 'key' and au(pg)['osc'] > a4['osc'], '音楽が オフでも 効果音は 鳴る', snd(pg)['log'][-2:])
    sg(pg, "show('title')"); pg.wait_for_timeout(100); pg.click('#btn-sfx'); pg.wait_for_timeout(200); n0 = len(snd(pg)['log']); a5 = au(pg)
    ok(pg.inner_text('#btn-sfx') == '効果音 オフ' and not snd(pg)['sfx'], '「効果音 オフ」')
    sg(pg, "open('c1a')"); pg.click('.key[data-k="3"]'); pg.click('#btn-hint'); solve(pg, 'c1a'); pg.wait_for_timeout(300)
    ok(len(snd(pg)['log']) == n0 and snd(pg)['jingles'][-1] == 'gold' and au(pg)['osc'] == a5['osc'], '効果音 オフ：キー・ヒント・正解でも 何も 鳴らない', (snd(pg)['log'][n0:], a5, au(pg)))
    pg.reload(); pg.wait_for_timeout(400); d = snd(pg)
    ok(pg.inner_text('#btn-music') == '音楽 オフ' and pg.inner_text('#btn-sfx') == '効果音 オフ' and not d['music'] and not d['sfx'], '開き直しても 設定は そのまま（両方 オフ）', d)
    pg.click('#btn-music'); pg.wait_for_timeout(600); d = snd(pg); ok(pg.inner_text('#btn-music') == '音楽 オン' and d['playing'] == 'map' and pg.evaluate("JSON.parse(localStorage.getItem('sangaku-meguri.settings')).music") is True, '「音楽 オン」に もどすと すぐ 鳴る・保存される', d)
    ok(not errs, '音：エラー 0', errs); ctx.close()
    for (w, h, mobile) in ((360, 780, True), (390, 844, True), (320, 568, True), (768, 1024, True), (1280, 800, False), (1920, 1080, False)):
        ctx, pg, errs = open_page(b, w=w, h=h, mobile=mobile)
        r = rects(pg, ['#btn-music', '#btn-sfx', '.title-logo', '#btn-start', '.hero'])
        okk = all(x and x[0] >= 0 and x[2] <= w for x in r[:2]) and not overlap(r[0], r[1]) and not overlap(r[0], r[2]) and not overlap(r[1], r[2]) and not overlap(r[1], r[3]) and r[0][3] - r[0][1] >= 28 and r[1][2] - r[1][0] >= 60
        ok(okk and pg.evaluate('document.documentElement.scrollWidth') <= w, '%dx%d タイトルの 音ボタンが はみ出さない・名前や ボタンに 重ならない' % (w, h), r)
        ctx.close()
    ctx, pg, errs = open_page(b)            # 本物の AudioContext（ヘッドレス）でも エラーに ならない
    pg.click('#btn-start'); pg.click('#pin-c1'); pg.click('#intro-skip') if pg.is_visible('#intro') else None; solve(pg, 'c1p'); pg.wait_for_timeout(600)
    ok(not errs and snd(pg)['supported'], '本物の AudioContext でも エラー 0（状態：%s）' % snd(pg)['state'], errs); ctx.close()
    ctx = b.new_context(viewport={'width': 360, 'height': 780}); ctx.route(KIT.PATTERN, KIT._sync_handler)
    ctx.add_init_script("delete window.AudioContext; delete window.webkitAudioContext; window.AudioContext = undefined; window.webkitAudioContext = undefined;" + seed_js(ALL_SEEN))
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(BASE); pg.wait_for_timeout(300)
    pg.click('#btn-start'); solve(pg, 'c1a'); ok(not errs and not snd(pg)['supported'] and sg(pg, 'save()')['stars'].get('c1a') == 3, '音が 使えない ブラウザでも ふつうに 遊べる', errs); ctx.close()

    print('[14] √ の 入力（第3部）：正しい 形・同じ 値の べつの 書き方・まちがい')
    ctx, pg, errs = open_page(b, save=ALL_SEEN)
    def same(text, ans): return pg.evaluate("([t,a])=>{const x=SangakuGeo.parseAnswer(t,true);return x?SangakuGeo.sameAnswer(x,a):null}", [text, ans])
    TABLE = [  # 入力, 答え [p,q,r], 正解か（None ＝ 形が だめ）
        ('3√2', [3, 1, 2], True), ('√18', [3, 1, 2], True), ('6/√2', [3, 1, 2], True), ('6√2/2', [3, 1, 2], True), ('12/√8', [3, 1, 2], True), ('2√3', [3, 1, 2], False), ('3√3', [3, 1, 2], False), ('3', [3, 1, 2], False), ('18', [3, 1, 2], False), ('√2', [3, 1, 2], False), ('3/√2', [3, 1, 2], False),
        ('√3/2', [1, 2, 3], True), ('√12/4', [1, 2, 3], True), ('3/√12', [1, 2, 3], True), ('2√3/4', [1, 2, 3], True), ('√3', [1, 2, 3], False), ('3/2', [1, 2, 3], False), ('2/√3', [1, 2, 3], False), ('√3/3', [1, 2, 3], False),
        ('2√2', [2, 1, 2], True), ('√8', [2, 1, 2], True), ('4/√2', [2, 1, 2], True), ('√4', [2, 1, 1], True), ('2', [2, 1, 1], True), ('√4', [2, 1, 2], False),
        ('1/√2', [1, 2, 2], True), ('√2/2', [1, 2, 2], True), ('√8/4', [1, 2, 2], True), ('2/√2', [1, 2, 2], False),
        ('12/√3', [4, 1, 3], True), ('√48', [4, 1, 3], True), ('8√3/2', [4, 1, 3], True), ('9/4', [9, 4, 1], True), ('18/8', [9, 4, 1], True), ('√81/4', [9, 4, 1], True), ('9/√16', [9, 4, 1], True),
        ('√', None, None), ('3√', None, None), ('√/2', None, None), ('3/', None, None), ('/3', None, None), ('3//2', None, None), ('3√2√3', None, None), ('5/0', None, None), ('5/√0', None, None), ('', None, None), ('√-2', None, None), ('3.5', None, None), ('1+√5', None, None)]
    bad = [(t, a, w_, same(t, a or [1, 1, 1])) for (t, a, w_) in TABLE if same(t, a or [1, 1, 1]) != w_]
    ok(not bad, '同じ 値の 判定：%d とおり（√18＝3√2＝6/√2、√12/4＝√3/2、1/√2＝√2/2 … は 正解。2√3・3/√2 などは ちがう。形が だめな ものは うけつけない）' % len(TABLE), bad)
    canon = pg.evaluate("['√18','6/√2','√12/4','1/√2','12/√3','18/8','√4','√81/4'].map(t=>SangakuGeo.ansText(SangakuGeo.parseAnswer(t,true)))")
    ok(canon == ['3√2', '3√2', '√3/2', '√2/2', '4√3', '9/4', '2', '9/4'], 'すっきりした 書き方に 直せる（√18 → 3√2、6/√2 → 3√2、1/√2 → √2/2 …）', canon)
    ok(pg.evaluate("SangakuGeo.parseAnswer('√8', false)") is None and pg.evaluate("SangakuGeo.sameAnswer(SangakuGeo.parseAnswer('96/10', false), [48, 5])"), '第1部・第2部の 入力は そのまま（√ は うけつけない・分数は 約分前も 正解）')
    sg(pg, "open('c1a')"); ok(pg.is_hidden('.key[data-k="√"]') and pg.is_visible('.key[data-k="del"]') and pg.is_hidden('#btn-del2'), '第1部の 問題：√ キーは 出ない（キーの ならびは 前の まま）')
    pg.keyboard.type('2r0'); ok(sg(pg, 'input()') == '20', '第1部では キーボードからも √ は 入らない', sg(pg, 'input()'))
    sg(pg, "open('c13a')")
    ok(pg.is_visible('.key[data-k="√"]') and pg.is_hidden('.key[data-k="del"]') and pg.is_visible('#btn-del2') and 'root' in pg.get_attribute('#scr-play', 'class'), '第3部の 問題：数字キーに「√」・「けす」は 答えの 横')
    type_answer(pg, '4√2'); ok(sg(pg, 'input()') == '4√2' and pg.locator('#ans-view .rad').count() == 1 and pg.inner_text('#ans-view .rad') == '2' and pg.evaluate("parseFloat(getComputedStyle(document.querySelector('#ans-view .rad')).borderTopWidth)") >= 2, '「4√2」と 入れられる・√ の 上に 線が つく（数式らしく）', pg.inner_html('#ans-view'))
    pg.wait_for_timeout(150); pg.screenshot(path=str(SHOTS / 'problem_root.png'))
    pg.click('#btn-del2'); pg.click('#btn-del2'); ok(sg(pg, 'input()') == '4', '答えの 横の「けす」で 1文字ずつ けせる')
    type_answer(pg, '√√'); ok(sg(pg, 'input()') == '4√', '√ は つづけて 2つ 入らない'); pg.click('.key[data-k="/"]'); ok(sg(pg, 'input()') == '4√', '√ の すぐ あとに「／」は 入らない')
    pg.click('#btn-ok'); ok(not sg(pg, 'done()') and '√' in pg.inner_text('#fig-msg'), '「4√」の ような とちゅうの 形は 答えに ならない（入れ方を 出す）', pg.inner_text('#fig-msg'))
    type_answer(pg, '4√3'); pg.click('#btn-ok'); ok(not sg(pg, 'done()') and sg(pg, 'save()')['stars'] == {}, 'まちがい（4√3）は 正解に ならない')
    type_answer(pg, '√32'); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])')
    ok(sg(pg, 'save()')['stars'].get('c13a') == 3 and pg.is_visible('#same-as') and '4√2 とも 書けるよ' in pg.inner_text('#same-as').replace('\n', '') and '√32 も 正解' in pg.inner_text('#same-as').replace('\n', ''), '同じ 値の べつの 書き方（√32）も 正解。正解の ときに「4√2 とも 書けるよ」と 一言', pg.inner_text('#clear-ans'))
    ok(pg.locator('#clear-ans .rad').count() >= 2, '正解の 画面でも √ の 上に 線')
    pg.wait_for_timeout(700); pg.screenshot(path=str(SHOTS / 'clear_root.png'))
    solve(pg, 'c13a'); ok(pg.locator('#same-as').count() == 0 and '4√2' in pg.inner_text('#clear-ans').replace('\n', ''), 'すっきりした 形（4√2）で 入れた ときは 一言は 出ない')
    for pid, typed, canon_ in (('c14b', '1/√2', '√2/2'), ('c13c', '12/√3', '4√3'), ('c16c', '6/√3', '2√3'), ('c16b', '6/√2', '3√2'), ('c18a', '9/√3', '3√3'), ('c17a', '√7', None), ('c14a', '3/6', '1/2'), ('c17c', '60', None)):
        solve(pg, pid, text=typed)
        note = pg.inner_text('#same-as').replace('\n', '') if pg.locator('#same-as').count() else ''
        ok(sg(pg, 'save()')['stars'].get(pid) == 3 and ((canon_ + ' とも 書けるよ') in note if canon_ else note == ''), '%s：「%s」で 正解%s' % (pid, typed, '（%s とも 書けるよ）' % canon_ if canon_ else ''), note)
    solve(pg, 'c3c', text='96/10'); ok('48/5 とも 書けるよ' in pg.inner_text('#same-as').replace('\n', ''), '第1部でも 約分前（96/10）なら「48/5 とも 書けるよ」', pg.inner_text('#clear-ans'))
    sg(pg, "open('c15b')"); pg.keyboard.type('6r3'); ok(sg(pg, 'input()') == '6√3', 'PC：R キーで √'); pg.keyboard.press('Enter'); pg.wait_for_selector('#clear:not([hidden])'); ok(sg(pg, 'done()'), 'キーボードだけで √ の 答えを 入れて 正解')
    sg(pg, "open('c13b')"); pg.click('#btn-hint'); pg.click('#btn-hint'); pg.click('#btn-hint'); ok(pg.locator('#hint-text .rad').count() >= 1 and pg.locator('#p-text .rad').count() == 0, 'ヒントの 文の √ にも 上の 線', pg.inner_html('#hint-text'))
    pg.reload(); pg.wait_for_timeout(300); sv = sg(pg, 'save()'); ok(sv['stars'].get('c13a') == 3 and sv['stars'].get('c14b') == 3 and sv['stars'].get('c3c') == 3, '√ の 問題の 記録も 同じ 形で のこる（第1部・第2部の 記録と いっしょ）', sv['stars'])
    ok(not errs, '√ の 入力：エラー 0', errs); ctx.close()

    print('[12] 遊び方・タイトル（説明）')
    ctx, pg, errs = open_page(b, seen=False, reduce=False)
    pg.wait_for_timeout(300); pg.screenshot(path=str(SHOTS / 'title.png'))
    ok(pg.is_visible('#btn-start') and pg.is_visible('#btn-daily') and pg.is_visible('#btn-howto') and pg.locator('#other-games-slot').count() == 1, 'タイトル：はじめる／今日の算額／遊び方・#other-games-slot')
    tt = pg.inner_text('#scr-title'); ok('算額めぐり' in tt and '崩し方' in tt and '神社を めぐって' in tt and '絵馬' in tt, 'タイトル：名前は そのまま＋副題「三角形の 崩し方」・ひとことで 何を するか・算額の 意味', tt[:160])
    pg.click('#btn-start'); ok(pg.is_visible('#tut') and sg(pg, 'screen()') == 'title', 'はじめての「はじめる」→ 先に 遊び方')
    ok('算額' in pg.inner_text('#tut-title') and '絵馬' in pg.inner_text('#tut-text'), '1まい目：算額とは（お話の はじまり）')
    pg.wait_for_timeout(300); pg.screenshot(path=str(SHOTS / 'howto.png'))
    pg.click('#tut-next'); t2 = pg.inner_text('#tut-text'); ok('一本道' in t2 and 'お手本' in t2 and 'カード' in t2, '2まい目：神社の つながり（一本道・お手本→ためし→本番→カード）', t2)
    pg.wait_for_timeout(300); pg.screenshot(path=str(SHOTS / 'howto_2.png'))
    pg.click('#tut-next'); ok('かわらない' in pg.inner_text('#tut-text'), '3まい目：なぜ 動かすのか（かわる もの・かわらない もの）')
    pg.wait_for_timeout(300); pg.screenshot(path=str(SHOTS / 'howto_3.png'))
    pg.click('#tut-next'); pg.click('#tut-next')
    ok(pg.inner_text('#tut-next') == 'はじめる', '遊び方は 5まい'); pg.click('#tut-next')
    ok(pg.is_hidden('#tut') and sg(pg, 'screen()') == 'map', '読みおわると 道のりへ')
    sg(pg, "show('title')"); pg.click('#btn-start'); ok(pg.is_hidden('#tut') and sg(pg, 'screen()') == 'map', '2回目からは 遊び方を はさまない')
    sg(pg, "open('c6c')"); pg.wait_for_timeout(700); ok(not errs, '動きあり（アニメーション）でも エラー 0', errs)
    ctx.close()
    b.close()

print('\n%s（NG %d）' % ('ぜんぶ OK' if not fails else 'NG あり', len(fails)))
for f in fails: print('   NG: ' + f)
sys.exit(1 if fails else 0)
