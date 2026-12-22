#!/usr/bin/env python3
"""キュッポの算額めぐり の確かめ（Playwright・chromium）。仕様書 docs/spec.md の 完了チェックリストを 上から 順に。
使い方: python3 tests/test_sangaku.py   （サーバーは自分で立てる。キットは手元の kenji111w-tech.github.io/kit を使う）
写真: docs/shots/title.png・map.png・shrine.png・problem.png・hint.png・clear.png・book.png（360x780）・pc_problem.png・pc_clear.png（1280x800）"""
import functools, http.server, math, os, pathlib, random, socketserver, sys, threading
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kyuppo_kit_pw as KIT
from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parent.parent
SHOTS = REPO / 'docs' / 'shots'
SHOTS.mkdir(parents=True, exist_ok=True)
IDS = ['k1', 'k2', 'k3', 'k4', 'k5', 'm1', 'm2', 'm3', 'm4', 'm5', 'f1', 'f2', 'f3', 'f4', 'f5']
# 答えの 検算（プログラムとは 別に、公式から 手で 立てた 式）
BY_HAND = {
    'k1': 8 * 6 / 2, 'k2': 6 * 4 / 2, 'k3': 6 * math.sqrt(5 ** 2 - 3 ** 2) / 2,
    'k4': 12 * math.sqrt(10 ** 2 - 6 ** 2) / 10, 'k5': 10 * math.sqrt(13 ** 2 - 5 ** 2) / 13,
    'm1': math.sqrt(13 ** 2 - 5 ** 2), 'm2': math.sqrt(5 ** 2 - 4 ** 2), 'm3': 2 * math.sqrt(9 * 4),
    'm4': 12 ** 2 / (2 * (6 + 12)), 'm5': 7 + 8 - 9,
    'f1': 90, 'f2': 100 / 2, 'f3': 9 * (1 / 3) + 3 * (2 / 3), 'f4': 3 * 8 / 4, 'f5': 5 * 5 * 6 / (4 * (6 * 4 / 2)),
}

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

def seed_js(save=None):
    s = "localStorage.setItem('sangaku-meguri.settings', JSON.stringify({tutDone:true}));"
    if save is not None: s += "localStorage.setItem('sangaku-meguri.save', %r);" % save
    return "try{ if(!sessionStorage.getItem('__seed')){ " + s + " sessionStorage.setItem('__seed','1'); } }catch(e){}"

def open_page(b, kit='local', query='', w=360, h=780, seen=True, mobile=True, dpr=1, save=None, reduce=True):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, has_touch=mobile, is_mobile=mobile,
                        locale='ja-JP', timezone_id='Asia/Tokyo', reduced_motion='reduce' if reduce else 'no-preference')
    if kit == 'off': ctx.route(KIT.PATTERN, lambda r: r.abort())
    else: ctx.route(KIT.PATTERN, KIT._sync_handler)
    if seen: ctx.add_init_script(seed_js(save))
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
    a = pg.evaluate("SangakuData.byId('%s').ans" % pid)
    return str(a[0]) if a[1] == 1 else '%d/%d' % (a[0], a[1])
def solve(pg, pid, hints=0, text=None, src='shrine'):
    sg(pg, "open('%s','%s')" % (pid, src)); pg.wait_for_timeout(120)
    for _ in range(hints): pg.click('#btn-hint')
    type_answer(pg, text or ans_text(pg, pid)); pg.click('#btn-ok')
    pg.wait_for_selector('#clear:not([hidden])', timeout=4000)
def givens_ok(c): return all(abs(g['got'] - g['v']) < 1e-6 for g in c['givens'])
def rects(pg, sels):
    return pg.evaluate("(s)=>s.map(q=>{const e=document.querySelector(q);if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})", sels)
def overlap(a, b): return a and b and a[0] < b[2] - 0.5 and b[0] < a[2] - 0.5 and a[1] < b[3] - 0.5 and b[1] < a[3] - 0.5

with sync_playwright() as p:
    b = p.chromium.launch()

    print('[1] 15問の 検算：答え ＝ 座標からの 計算 ＝ 手で 立てた 式（はじめの 図＋動かした 図 200とおり）')
    ctx, pg, errs = open_page(b)
    ok(pg.evaluate('SangakuData.problems.length') == 15 and pg.evaluate('SangakuData.problems.map(p=>p.id)') == IDS, '問題は 15問（神社 3つ × 5問）')
    res = pg.evaluate('''() => SangakuData.problems.map(p => {
      let seed = 20261223; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      const want = p.ans[0] / p.ans[1], s = SangakuData.newState(p), names = Object.keys(p.handles);
      let worst = 0, bad = [], moved = 0, out = 0, prev = JSON.stringify(s);
      for (let k = 0; k < 200; k++) {
        if (k) p.handles[names[k % names.length]](s, { x: p.view[0] + rnd() * (p.view[2] - p.view[0]), y: p.view[1] + rnd() * (p.view[3] - p.view[1]) });
        if (JSON.stringify(s) !== prev) moved++; prev = JSON.stringify(s);
        const g = p.build(s);
        worst = Math.max(worst, Math.abs(p.answer(g) - want));
        for (const gv of p.givens) if (!(Math.abs(gv.f(g) - gv.v) < 1e-6)) bad.push(gv.t);
        for (const n in g.P) { const q = g.P[n]; if (!(q.x >= p.view[0] && q.x <= p.view[2] && q.y >= p.view[1] && q.y <= p.view[3])) out++; }
        for (const c of g.circs || []) { const q = g.P[c.c]; if (q.x - c.r < p.view[0] || q.x + c.r > p.view[2] || q.y - c.r < p.view[1] || q.y + c.r > p.view[3]) out++; }
      }
      const g0 = p.build(SangakuData.newState(p)), pts = Object.keys(g0.P);
      const lines = p.hintLines.concat(...p.steps.map(s => s.lines));
      return { id: p.id, want, worst, bad: [...new Set(bad)], moved, out, givens: p.givens.length, hints: p.hints.length, steps: p.steps.length,
        linesOk: lines.every(l => pts.includes(l[0]) && pts.includes(l[1]) && !g0.P[l[0]].hide && !g0.P[l[1]].hide), hintN: p.hintLines.length,
        int: Number.isInteger(p.ans[0]) && Number.isInteger(p.ans[1]) && p.ans[1] > 0, noRoot: !/[√π]/.test(p.q + p.hints.join('') + p.steps.map(s => s.text).join('')) };
    })''')
    for r in res:
        hand = BY_HAND[r['id']]
        ok(r['worst'] < 1e-6 and abs(hand - r['want']) < 1e-9, '%s 答え %.6g：座標からの 計算と 一致（ずれ %.1e）・手の 式と 一致' % (r['id'], r['want'], r['worst']), (r, hand))
        ok(not r['bad'] and r['givens'] >= 2, '%s 問題文の 条件（%d こ）が どの 図でも なりたつ' % (r['id'], r['givens']), r['bad'])
        ok(r['moved'] > 40 and r['out'] == 0, '%s 動かしても 図が 板の 外に 出ない' % r['id'], r)
    ok(all(r['hints'] == 3 and r['steps'] == 3 and r['linesOk'] and 1 <= r['hintN'] <= 3 and r['int'] and r['noRoot'] for r in res), 'どの 問題も ヒント 3だん・解き方 3コマ・光る 線は 3本まで・答えは 整数か 分数（√・π なし）')

    print('[2] さわれる 図：動かせる 点を ひきずると 条件を 保ったまま 形が かわる／固定の 点は 動かない')
    random.seed(7)
    for pid in IDS:
        sg(pg, "open('%s')" % pid); pg.wait_for_timeout(80)
        g0 = sg(pg, 'geom()'); s0 = sg(pg, 'state()')
        hs = [n for n in g0 if g0[n]['d']]; fx = [n for n in g0 if g0[n]['f']]
        okall = True; movedAny = False
        for (dx, dy) in ((46, -32), (-70, 40), (30, 55)):
            drag(pg, hs[0], dx, dy)
            c = sg(pg, 'check()'); g1 = sg(pg, 'geom()')
            if not (givens_ok(c) and abs(c['ans'] - c['want']) < 1e-6): okall = False
            if any(abs(g1[n]['x'] - g0[n]['x']) + abs(g1[n]['y'] - g0[n]['y']) > 1e-9 for n in fx): okall = False
            if sg(pg, 'state()') != s0: movedAny = True
        ok(len(hs) >= 1 and movedAny and okall, '%s 点%s を ひきずる → 形が かわる・条件と 答えは そのまま・固定の 点（%s）は 動かない' % (pid, hs[0], '・'.join(fx)), sg(pg, 'check()'))
        if fx:
            s1 = sg(pg, 'state()'); g1 = sg(pg, 'geom()')
            far = [n for n in fx if all(math.hypot(g1[n]['x'] - g1[h]['x'], g1[n]['y'] - g1[h]['y']) > 2 for h in hs)]
            if far:
                drag(pg, far[0], 40, 30)
                ok(sg(pg, 'state()') == s1, '%s 固定の 点%s を ひきずっても 何も 動かない' % (pid, far[0]))
    sg(pg, "open('k1')"); x, y = pos(pg, 'A')
    pg.mouse.move(x + 9, y + 7); pg.mouse.down(); pg.mouse.move(x + 10, y + 7)
    ok(abs(pos(pg, 'A')[0] - x) < 1.5, '点の 少し 横を つかんでも 点が とびつかない（ぐらぐら しない）', (pos(pg, 'A'), x))
    pg.mouse.move(x + 49, y + 7, steps=4); pg.mouse.up()
    ok(abs(pos(pg, 'A')[0] - (x + 40)) < 1.5, 'ひきずった ぶんだけ 点が ついてくる（40px → 40px）', (pos(pg, 'A')[0] - x))

    print('[3] 拡大（ホイール・2本指）')
    sg(pg, "open('m1')"); bx = pg.locator('#fig').bounding_box()
    pg.mouse.move(bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2); pg.mouse.wheel(0, -500); pg.wait_for_timeout(120)
    ok(sg(pg, 'view()')['zoom'] > 1.5 and pg.is_visible('#btn-zoom'), 'ホイールで 大きく なる・「もとの 大きさ」ボタンが 出る', sg(pg, 'view()'))
    pg.click('#btn-zoom'); ok(sg(pg, 'view()')['zoom'] == 1, '「もとの 大きさ」で もどる')
    pg.evaluate('''() => { const c = document.getElementById('fig'), r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const ev = (t, id, x) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: x, clientY: cy, bubbles: true, cancelable: true, button: 0 }));
      ev('pointerdown', 11, cx - 30); ev('pointerdown', 12, cx + 30); ev('pointermove', 11, cx - 90); ev('pointermove', 12, cx + 90); ev('pointerup', 11, cx - 90); ev('pointerup', 12, cx + 90); }''')
    v = sg(pg, 'view()'); ok(2.7 < v['zoom'] < 3.3, '2本指を ひろげると 大きく なる（3倍 ひろげて 約3倍）', v)
    pg.mouse.wheel(0, 3000); pg.wait_for_timeout(300); ok(sg(pg, 'view()') == {'zoom': 1, 'panX': 0, 'panY': 0}, 'ちぢめきると もとの 位置に もどる（1倍より 小さく ならない）', sg(pg, 'view()'))

    print('[4] 補助線は 1問 3本まで')
    sg(pg, "open('k4')"); pg.click('#btn-aux')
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
    c0 = sg(pg, 'aux()'); drag(pg, 'C', 0, -40); ok(sg(pg, 'aux()') == c0 and givens_ok(sg(pg, 'check()')), '図を 動かしても 補助線は 点に ついてくる')
    pg.click('#btn-undo'); pg.click('#btn-undo'); pg.click('#btn-undo'); ok(pg.is_disabled('#btn-undo') and sg(pg, 'aux()') == [], 'ぜんぶ けせる')
    pg.click('#btn-aux'); s0 = sg(pg, 'state()'); drag(pg, 'C', 0, 50); ok(sg(pg, 'state()') != s0 and sg(pg, 'aux()') == [], '補助線モードでも 黄色い 点は ひきずれば 動く（線は ひかれない）')
    pg.click('#btn-aux')

    print('[5] 数字キー：整数と a/b の 分数・約分前も 正解・まちがえても やり直せる')
    sg(pg, "open('k4')")
    type_answer(pg, '48/5'); ok(pg.inner_text('#ans-view') == '48/5', '数字キーで 48/5 と 入れられる', pg.inner_text('#ans-view'))
    pg.click('.key[data-k="del"]'); pg.click('.key[data-k="del"]'); ok(sg(pg, 'input()') == '48', '「けす」で 1文字ずつ けせる')
    pg.click('.key[data-k="/"]'); pg.click('.key[data-k="/"]'); ok(sg(pg, 'input()') == '48/', '「／」は 1回だけ')
    pg.click('#btn-ok'); ok(not sg(pg, 'done()') and 'on' in pg.get_attribute('#fig-msg', 'class'), '「48/」の ような とちゅうの 形は 答えに ならない（やり直し）')
    type_answer(pg, '9'); ok(sg(pg, 'input()') == '9', 'まちがいの あとは 次の キーで 入れ直し', sg(pg, 'input()'))
    pg.click('#btn-ok'); ok(not sg(pg, 'done()') and sg(pg, 'save()')['stars'] == {}, 'まちがい（9）→ 正解に ならない・★は へらない'); ok('bad' in pg.get_attribute('#ans-box', 'class'), 'まちがいが 見て わかる')
    ok(pg.inner_html('#p-stars').count('<i>') == 0, 'まちがえても もらえる ★は 3つの まま（減点なし）')
    type_answer(pg, '96/10'); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])', timeout=4000)
    ok(sg(pg, 'done()') and sg(pg, 'save()')['stars'].get('k4') == 3, '約分前の 96/10 も 正解（48/5 と 同じ）', sg(pg, 'save()'))
    ok(pg.is_visible('#sei') and pg.inner_text('#sei') == '正', '正解で 板に 朱色の「正」の 印')
    ok(pg.locator('#steps li').count() == 3 and pg.locator('#steps canvas').count() == 3, '解き方の 図解が 3コマ 出る')
    ok(pg.inner_html('#clear-stars').count('<i>') == 0, '★ 3つ（ヒントなし）')
    pg.screenshot(path=str(SHOTS / 'clear.png'))
    pg.click('#clear-next'); ok(sg(pg, 'problem()') == 'k5' and sg(pg, 'screen()') == 'play', '「つぎの 問題へ」で 次の 問題')
    for bad in ('0', '120/0', '13/120'):
        type_answer(pg, bad); pg.click('#btn-ok')
    ok(not sg(pg, 'done()'), '0・分母 0・さかさまの 分数は 正解に ならない')
    sg(pg, "open('k1')"); pg.keyboard.type('48/2'); pg.keyboard.press('Enter'); pg.wait_for_selector('#clear:not([hidden])', timeout=4000)
    ok(sg(pg, 'done()'), 'PC の キーボード（数字・/・Enter）でも 答えられる（48/2 ＝ 24）')
    ok(not errs, 'ここまで エラー 0', errs); ctx.close()

    print('[6] ★は ヒントの 回数どおり（なし 3・1回 2・2回から 1）')
    for hints, want in ((0, 3), (1, 2), (2, 1), (3, 1)):
        ctx, pg, errs = open_page(b)
        solve(pg, 'k2', hints=hints)
        ok(sg(pg, 'save()')['stars'].get('k2') == want and pg.inner_html('#clear-stars').count('<i>') == 3 - want, 'ヒント %d回 → ★%d' % (hints, want), sg(pg, 'save()'))
        ctx.close()
    ctx, pg, errs = open_page(b)
    sg(pg, "open('k3')"); pg.click('#btn-hint')
    ok(pg.is_visible('#p-hint') and '光っている' in pg.inner_text('#hint-text') and pg.inner_html('#p-stars').count('<i>') == 1, 'ヒント①：線が 光る・もらえる ★が 2つに', pg.inner_text('#hint-text'))
    pg.click('#btn-hint'); ok('三平方の定理' in pg.inner_text('#hint-text') and pg.inner_html('#p-stars').count('<i>') == 2, 'ヒント②：使う 決まりの 名前・★1', pg.inner_text('#hint-text'))
    pg.click('#btn-hint'); ok('式' in pg.inner_text('#hint-text') and pg.is_disabled('#btn-hint') and pg.inner_html('#p-stars').count('<i>') == 2, 'ヒント③：とちゅうの 式（★は もう へらない）・ボタンは おしまい', pg.inner_text('#hint-text'))
    pg.locator('#hint-tabs button').nth(0).click(); ok('光っている' in pg.inner_text('#hint-text'), '前の ヒントも ①②③ で 見直せる')
    ink = "(()=>{const c=document.getElementById('fig'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>0)n++;return n})()"
    sg(pg, "open('k4')"); pg.wait_for_timeout(100); n0 = pg.evaluate(ink); pg.click('#btn-hint'); n1 = pg.evaluate(ink)
    ok(n0 > 3000 and n1 > 3000, 'ヒントの らんが 出て 図の 大きさが かわっても、図は すぐ かき直される（ちらつかない）', (n0, n1))
    sg(pg, "open('k3')"); pg.wait_for_timeout(100)
    pg.screenshot(path=str(SHOTS / 'hint.png'))
    pg.reload(); pg.wait_for_timeout(300); sg(pg, "open('k3')")
    ok(sg(pg, 'hints()') == 3, 'とく前に とじても ヒントの 回数は おぼえている（ぬけ道なし）')
    type_answer(pg, '12'); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])')
    ok(sg(pg, 'save()')['stars']['k3'] == 1, 'その まま とくと ★1')
    solve(pg, 'k3'); ok(sg(pg, 'save()')['stars']['k3'] == 3, 'といた 問題を ヒントなしで とき直すと ★3 に ふえる（へることは ない）')
    solve(pg, 'k3', hints=2); ok(sg(pg, 'save()')['stars']['k3'] == 3, '★は いちばん よかった 数を のこす')
    ok(not errs, 'エラー 0', errs); ctx.close()

    print('[7] 5問で 御朱印・神社が ひらく・記録が のこる')
    ctx, pg, errs = open_page(b)
    pg.click('#btn-start'); ok(sg(pg, 'screen()') == 'map', 'はじめる → 町の 地図')
    ok(pg.locator('.pin').count() == 3 and pg.locator('.pin.locked').count() == 2, '神社は 3つ（はじめは こねこ稲荷だけ ひらいている）')
    pg.screenshot(path=str(SHOTS / 'map.png'))
    pg.click('#pin-1'); ok(sg(pg, 'screen()') == 'map', 'ひらいていない 神社には 入れない')
    pg.click('#pin-0'); ok(sg(pg, 'screen()') == 'shrine' and pg.locator('.ema').count() == 5 and pg.locator('.ema.locked').count() == 4, '神社 → 絵馬が 5まい（はじめは 1問目だけ）')
    pg.screenshot(path=str(SHOTS / 'shrine.png'))
    pg.click('#ema-k2'); ok(sg(pg, 'screen()') == 'shrine', 'まえの 問題を とくまで 次は ひらかない')
    pg.click('#ema-k1'); ok(sg(pg, 'screen()') == 'play' and sg(pg, 'problem()') == 'k1', '絵馬を えらぶと 図と 問いが 出る')
    ok('底辺BC' in pg.inner_text('#p-text') and pg.is_visible('#fig'), '上：問い・中：図')
    pg.wait_for_timeout(200); pg.screenshot(path=str(SHOTS / 'problem.png'))
    for i, pid in enumerate(IDS[:5]):
        if i: ok(sg(pg, 'problem()') == pid, '%s が つづけて 出る' % pid)
        type_answer(pg, ans_text(pg, pid)); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])', timeout=4000)
        sv = sg(pg, 'save()')
        if i < 4:
            ok('koneko' not in sv['seals'] and pg.is_hidden('#seal-get'), '%d問目：まだ 御朱印なし' % (i + 1))
            pg.click('#clear-next')
    ok('koneko' in sv['seals'] and pg.is_visible('#seal-get') and '御朱印' in pg.inner_text('#seal-get'), '5問目を とくと こねこ稲荷の 御朱印が もらえる', sv)
    pg.click('#clear-next'); ok(sg(pg, 'screen()') == 'shrine' and 'got' in pg.get_attribute('#shrine-seal', 'class') and pg.inner_text('#shrine-stars').replace(' ', '') == '★15/15', '神社に もどる・御朱印と ★ 15/15 が 出る')
    pg.click('#btn-shrine-back'); ok(pg.locator('.pin.locked').count() == 1 and '御朱印' in pg.inner_text('#pin-0') and pg.inner_text('#map-stars').replace(' ', '') == '★15/45', '地図：まるまる八幡が ひらく・御朱印の しるし・★合計')
    pg.click('#btn-map-book'); ok(sg(pg, 'screen()') == 'book' and pg.locator('#book .page').count() == 3 and pg.locator('#book .page.none').count() == 2, '御朱印帳：1つ もらって 2つ まだ')
    pg.screenshot(path=str(SHOTS / 'book.png'))
    pg.reload(); pg.wait_for_timeout(300)
    ok(pg.inner_text('#start-sub').replace(' ', '') == '★15/45' and 'koneko' in sg(pg, 'save()')['seals'], 'とじて 開いても 記録が のこる（★ 15 / 45）')
    keys = pg.evaluate('Object.keys(localStorage)'); ok(keys and all(k.startswith('sangaku-meguri.') for k in keys), '記録の キーは sangaku-meguri. で はじまる', keys)
    solve(pg, 'm1'); solve(pg, 'm2'); sg(pg, "show('map')"); ok(pg.locator('.pin.locked').count() == 1, 'まるまる八幡 2問では ふくろう天神は まだ')
    solve(pg, 'm3'); sg(pg, "show('map')"); ok(pg.locator('.pin.locked').count() == 0, '3問 とくと ふくろう天神が ひらく')
    for pid in IDS[8:]: solve(pg, pid)
    sv = sg(pg, 'save()'); ok(len(sv['seals']) == 3 and sum(sv['stars'].values()) == 45, '15問 ぜんぶ とくと 御朱印 3つ・★ 45', sv)
    ok(not errs, 'エラー 0', errs); ctx.close()

    print('[8] 今日の算額：同じ 日付なら 同じ 問題')
    ctx, pg, errs = open_page(b)
    a = pg.evaluate("[SangakuData.dailyIndex('2026-12-23'), SangakuData.dailyIndex('2026-12-23'), SangakuData.dailyIndex('2026-12-24')]")
    ctx2, pg2, errs2 = open_page(b, w=1280, h=800, mobile=False)
    a2 = pg2.evaluate("SangakuData.dailyIndex('2026-12-23')"); ctx2.close()
    ok(a[0] == a[1] == a2 and 0 <= a[0] < 15, '同じ 日付 → 同じ 問題（べつの 端末でも）', (a, a2))
    days = pg.evaluate("Array.from({length:120},(_,i)=>{const d=new Date(2026,11,23+i);return SangakuData.dailyIndex(SangakuData.dateStr(d))})")
    ok(len(set(days)) == 15 and all(0 <= d < 15 for d in days) and sum(1 for i in range(1, 120) if days[i] == days[i - 1]) < 20, '日が かわると 問題も かわる（120日で 15問 ぜんぶ 出る）', sorted(set(days)))
    want = sg(pg, 'daily()'); ok(want == IDS[pg.evaluate('SangakuData.dailyIndex(SangakuData.dateStr(new Date()))')], '今日の 問題 ＝ 今日の 日付から 決まる 1問')
    pg.click('#btn-daily'); ok(sg(pg, 'screen()') == 'play' and sg(pg, 'problem()') == want and '今日の算額' in pg.inner_text('#p-shrine'), 'タイトルの「今日の算額」→ その 問題が 出る')
    type_answer(pg, ans_text(pg, want)); pg.click('#btn-ok'); pg.wait_for_selector('#clear:not([hidden])')
    pg.click('#clear-next'); ok(sg(pg, 'screen()') == 'title' and 'とけた' in pg.inner_text('#daily-sub') and sg(pg, 'save()')['daily']['done'], 'とくと タイトルに「とけた！」', pg.inner_text('#daily-sub'))
    pg.reload(); pg.wait_for_timeout(300); ok('とけた' in pg.inner_text('#daily-sub'), '開き直しても 今日は「とけた！」')
    ok(not errs, 'エラー 0', errs); ctx.close()

    print('[9] 画面：360px で 図と 数字キーが 重ならない・PC 幅でも くずれない')
    SEL = ['.p-head', '.p-q', '#p-fig', '#p-hint', '.p-tools', '.p-ans', '#p-keys']
    for (w, h, mobile) in ((360, 780, True), (390, 844, True), (320, 568, True), (768, 1024, True), (1280, 800, False), (1920, 1080, False)):
        ctx, pg, errs = open_page(b, w=w, h=h, mobile=mobile)
        tag = '%dx%d' % (w, h); bad = []; figmin = 1e9
        for pid in IDS:
            for hint in (0, 3):
                sg(pg, "open('%s')" % pid)
                for _ in range(hint): pg.click('#btn-hint')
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
                pts = pg.evaluate("(()=>{const r=document.getElementById('p-fig').getBoundingClientRect(),g=__sg.geom();return Object.keys(g).filter(n=>!g[n].hide).filter(n=>{const p=__sg.pos(n);return p.x<r.left+8||p.x>r.right-8||p.y<r.top+8||p.y>r.bottom-8})})()")
                if pts: bad.append((pid, hint, '点が 板の はしに 近すぎる', pts))
        sw = pg.evaluate('document.documentElement.scrollWidth')
        need = 120 if h < 600 else 200
        ok(not bad and sw <= w, tag + ' 15問（ヒントなし／3つ 見た）：問い・図・ボタン・数字キーが 重ならない・はみ出さない・横スクロールなし', bad[:6])
        ok(figmin >= need, tag + ' 図の 高さが いつも %dpx 以上（いちばん 小さくて %dpx）' % (need, figmin), figmin)
        kb = pg.evaluate("[...document.querySelectorAll('.key')].map(e=>{const r=e.getBoundingClientRect();return [r.width,r.height]})")
        ok(len(kb) == 12 and all(k[0] >= 44 and k[1] >= 38 for k in kb), tag + ' 数字キー 12こ が 押しやすい 大きさ', kb[:2])
        if (w, h) == (1280, 800):
            sg(pg, "open('m3')"); pg.wait_for_timeout(200); pg.screenshot(path=str(SHOTS / 'pc_problem.png'))
            r = rects(pg, ['#p-fig', '.p-q']); ok(r[0][2] <= r[1][0] and r[0][3] - r[0][1] > 500, 'PC：図が 左・問いと キーが 右に ならぶ', r)
            solve(pg, 'm3'); pg.wait_for_timeout(300); pg.screenshot(path=str(SHOTS / 'pc_clear.png'))
        # 正解の シート：ボタンまで 見える
        solve(pg, 'f5'); pg.wait_for_timeout(200)
        r = rects(pg, ['#clear .sheet', '#clear-next'])
        ok(r[0][1] >= -0.5 and r[0][3] <= h + 0.5 and r[0][0] >= -0.5 and r[0][2] <= w + 0.5, tag + ' 正解の シートが 画面に おさまる', r)
        pg.locator('#clear-next').scroll_into_view_if_needed(); r = rects(pg, ['#clear-next']); ok(r[0][3] <= h + 0.5, tag + ' 「つぎへ」ボタンに とどく')
        for scr in ('title', 'map', 'book'):
            sg(pg, "show('%s')" % scr); pg.wait_for_timeout(60)
            sw = pg.evaluate('document.documentElement.scrollWidth')
            cut = pg.evaluate("[...document.querySelectorAll('#scr-%s button, #scr-%s h1, #scr-%s h2')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-0.5||r.right>innerWidth+0.5||e.scrollWidth>e.clientWidth+1)}).map(e=>e.id||e.textContent)" % (scr, scr, scr))
            ok(sw <= w and not cut, tag + ' %s：横に はみ出さない' % scr, (sw, cut))
            if scr == 'map':
                pins = rects(pg, ['#pin-0', '#pin-1', '#pin-2']); ok(not overlap(pins[0], pins[1]) and not overlap(pins[1], pins[2]), tag + ' 地図：神社の ふだが 重ならない', pins)
        if (w, h) == (360, 780):
            sg(pg, "show('title')"); r = rects(pg, ['#btn-start', '#btn-daily', '#btn-howto']); ok(r[2][3] <= h, '360x780 タイトル：はじめる・今日の算額・遊び方が 最初の 画面に 入る', r)
        ok(not errs, tag + ' エラー 0', errs); ctx.close()

    print('[10] 遊び方・タイトル')
    ctx, pg, errs = open_page(b, seen=False, reduce=False)
    pg.wait_for_timeout(300); pg.screenshot(path=str(SHOTS / 'title.png'))
    ok(pg.is_visible('#btn-start') and pg.is_visible('#btn-daily') and pg.is_visible('#btn-howto') and pg.locator('#other-games-slot').count() == 1, 'タイトル：はじめる／今日の算額／遊び方・#other-games-slot')
    pg.click('#btn-start'); ok(pg.is_visible('#tut') and sg(pg, 'screen()') == 'title', 'はじめての「はじめる」→ 先に 遊び方')
    pg.wait_for_timeout(300); pg.screenshot(path=str(SHOTS / 'howto.png'))
    for i in range(3): pg.click('#tut-next')
    ok(pg.inner_text('#tut-next') == 'はじめる', '遊び方は 4まい'); pg.click('#tut-next')
    ok(pg.is_hidden('#tut') and sg(pg, 'screen()') == 'map', '読みおわると 地図へ')
    sg(pg, "show('title')"); pg.click('#btn-start'); ok(pg.is_hidden('#tut') and sg(pg, 'screen()') == 'map', '2回目からは 遊び方を はさまない')
    sg(pg, "open('f3')"); pg.wait_for_timeout(700); ok(not errs, '動きあり（アニメーション）でも エラー 0', errs)
    ctx.close()
    b.close()

print('\n%s（NG %d）' % ('ぜんぶ OK' if not fails else 'NG あり', len(fails)))
for f in fails: print('   NG: ' + f)
sys.exit(1 if fails else 0)
