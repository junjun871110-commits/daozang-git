# 27.0 m17 t_listbar27：清單頂端橫列（篩選列 .cflt、排序 .pv15sort、最近看過 .pv15rec）
# t_listbar27.py <站台> <埠> <輸出json>
# 1. 每顆鈕點得到：清單欄最窄（1440 寬，清單 230px）、最寬（800 寬一欄，清單佔全寬）；只用「在列上滾輪」把鈕捲進來，再用滑鼠點中心；
#    點下去 elementFromPoint 要是那顆鈕、點完重繪後那顆鈕（同 data-a/v/id）要整顆看得見。
# 2. 四種捲法：觸控板（deltaX 為主、帶一點 deltaY）、滾輪（deltaY）、Shift＋滾輪、觸控（CDP 單指左滑，hasTouch 情境）：
#    列的 scrollLeft 要變大；清單 scrollTop、整頁 scrollY 不能變。
# 3. ↑↓ 換題 6 次：列的 scrollLeft 不能變。
# 4. 淡出提示：右邊被切時有 m17r、捲到中間左右都有、捲到底只有 m17l。
# 印「合計 {...}」：每項錯誤數（全 0 才算過）。
import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; srv = h.serve(site, port)
R = {}; ex = []; errs = []
ROWSEL = {'cflt': '#main nav.col.list .cflt', 'sort': '#main nav.col.list .pv15top .pv15sort', 'rec': '#main nav.col.list .pv15top .pv15rec'}
INFO = """(sel) => { const r = document.querySelector(sel), n = document.querySelector('#main nav.col.list'); if (!r || !n) return null; const rr = r.getBoundingClientRect();
  return { sl: Math.round(r.scrollLeft), sw: r.scrollWidth, cw: r.clientWidth, x: rr.left, y: rr.top, w: rr.width, h: rr.height, st: Math.round(n.scrollTop), sy: Math.round(scrollY),
    l: r.classList.contains('m17l'), rr: r.classList.contains('m17r'), nb: r.querySelectorAll('button').length }; }"""
BTN = """([sel, i]) => { const r = document.querySelector(sel); if (!r) return null; const b = r.querySelectorAll('button')[i]; if (!b) return null; const rr = r.getBoundingClientRect(), br = b.getBoundingClientRect();
  return { a: b.dataset.a || '', v: b.dataset.v || '', id: b.dataset.id || '', t: b.textContent.trim().slice(0, 12), x: br.left + br.width / 2, y: br.top + br.height / 2, vis: br.left >= rr.left - 1 && br.right <= rr.right + 1, dis: b.disabled }; }"""
FIND = """([sel, a, v, id]) => { const r = document.querySelector(sel); if (!r) return null; const b = [...r.querySelectorAll('button')].find(x => (x.dataset.a || '') === a && (x.dataset.v || '') === v && (x.dataset.id || '') === id); if (!b) return { gone: 1 };
  const rr = r.getBoundingClientRect(), br = b.getBoundingClientRect(); return { vis: br.left >= rr.left - 1 && br.right <= rr.right + 1, pressed: b.getAttribute('aria-pressed') }; }"""
HIT = """([x, y, sel, i]) => { const e = document.elementFromPoint(x, y), b = document.querySelector(sel).querySelectorAll('button')[i]; return !!(e && b && (e === b || b.contains(e))); }"""
SETUP = """([c, v]) => { const S = P(); S.view = 'cards'; S.catf = c; S.pvVol = v; S.jf2 = 'all'; S.edf = '全部'; S.pv10K = '全部'; S.pv10Z = '全部'; S.pv15q = ''; S.pv15sort = 'pos';
  if (typeof CSQ !== 'undefined') CSQ = '';
  const ids = c === '字' ? (window.COLL || []).filter(x => (x.vol || '') === v).slice(0, 6).map(x => x.id) : TL().filter(t => window.__PV4 && __PV4.volOfTask(t) === v).slice(0, 6).map(t => t.id);
  S.pv15rec = ids; UI.prefChanged(); UI.rerender(null); window.scrollTo(0, 0); }"""
def addc(t, k, n=1): t[k] = t.get(k, 0) + n
def wait_rows(pg): time.sleep(.9)
def bring(pg, sel, i):
    """只用滾輪把第 i 顆鈕捲進來（最多 40 下）；回傳鈕資訊"""
    for _ in range(40):
        b = pg.evaluate(BTN, [sel, i])
        if not b or b['vis']: return b
        inf = pg.evaluate(INFO, sel); pg.mouse.move(inf['x'] + inf['w'] / 2, inf['y'] + inf['h'] / 2)
        r = pg.evaluate("([sel,i]) => { const r = document.querySelector(sel), b = r.querySelectorAll('button')[i]; return b.getBoundingClientRect().left < r.getBoundingClientRect().left ? -1 : 1; }", [sel, i])
        pg.mouse.wheel(0, 50 * r); time.sleep(.08)
    return pg.evaluate(BTN, [sel, i])
with h.sync_playwright() as p:
    b = h.browser(p)
    for (W, H, tag) in [(1440, 900, '最窄230'), (800, 900, '最寬一欄')]:
        ctx = b.new_context(viewport={"width": W, "height": H}); ctx.add_init_script(h.FAKE); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1.5)
        for cat in ['字', '框']:
            for vol in ['卷232', '卷237']:
                k = f'{tag}|{cat}|{vol}'; t = {'點不到': 0, '點完看不見': 0, '列不存在': 0}; R[k] = t
                pg.evaluate(SETUP, [cat, vol]); wait_rows(pg)
                nw = pg.evaluate("() => Math.round(document.querySelector('#main nav.col.list').getBoundingClientRect().width)"); t['清單寬'] = nw
                for rk in (['cflt', 'sort', 'rec'] if cat == '字' else ['sort', 'rec']):
                    sel = ROWSEL[rk]; inf = pg.evaluate(INFO, sel)
                    if not inf: addc(t, '列不存在'); ex.append([k, rk, '列不存在']); continue
                    t[rk + '溢出'] = max(0, inf['sw'] - inf['cw'])
                    for i in range(inf['nb']):
                        pg.evaluate(SETUP, [cat, vol]); wait_rows(pg)
                        bt = bring(pg, sel, i)
                        if not bt or not bt['vis'] or bt['dis']: addc(t, '點不到'); ex.append([k, rk, i, '點不到', bt and bt['t']]); continue
                        if not pg.evaluate(HIT, [bt['x'], bt['y'], sel, i]): addc(t, '點不到'); ex.append([k, rk, i, '被蓋住', bt['t']]); continue
                        pg.mouse.click(bt['x'], bt['y']); wait_rows(pg)
                        f = pg.evaluate(FIND, [sel, bt['a'], bt['v'], bt['id']])
                        if f and not f.get('gone') and not f['vis']: addc(t, '點完看不見'); ex.append([k, rk, i, '點完看不見', bt['t']])
                        addc(t, '點了')
                # 2. 四種捲法＋3. ↑↓：拿最會溢出的那列（字＝篩選列；框＝最近看過）
                pg.evaluate(SETUP, [cat, vol]); wait_rows(pg)
                sel = ROWSEL['cflt' if cat == '字' else 'rec']; inf = pg.evaluate(INFO, sel)
                for m in ['觸控板', '滾輪', 'Shift滾輪']: t[m] = 0
                t['↑↓跟著捲'] = 0; t['淡出錯'] = 0
                if not inf or inf['sw'] <= inf['cw'] + 1: t['不溢出（跳過捲動測試）'] = 1; continue
                pg.evaluate("() => { const n = document.querySelector('#main nav.col.list'); n.scrollTop = 400; }"); time.sleep(.3)
                def go(m):
                    pg.evaluate("(sel) => { document.querySelector(sel).scrollLeft = 0; }", sel); time.sleep(.15)
                    a = pg.evaluate(INFO, sel); pg.mouse.move(a['x'] + a['w'] / 2, a['y'] + a['h'] / 2)
                    if m == '觸控板':
                        for _ in range(3): pg.mouse.wheel(40, 4); time.sleep(.05)
                    elif m == '滾輪':
                        for _ in range(3): pg.mouse.wheel(0, 40); time.sleep(.05)
                    else:
                        pg.keyboard.down('Shift')
                        for _ in range(3): pg.mouse.wheel(0, 40); time.sleep(.05)
                        pg.keyboard.up('Shift')
                    time.sleep(.4); z = pg.evaluate(INFO, sel)
                    bad = z['sl'] <= a['sl'] or z['st'] != a['st'] or z['sy'] != a['sy']
                    if bad: t[m] += 1; ex.append([k, m, a['sl'], z['sl'], a['st'], z['st'], a['sy'], z['sy']])
                for m in ['觸控板', '滾輪', 'Shift滾輪']: go(m)
                # 4. 淡出
                pg.evaluate("(sel) => { document.querySelector(sel).scrollLeft = 0; }", sel); time.sleep(.2); z = pg.evaluate(INFO, sel)
                if not (z['rr'] and not z['l']): t['淡出錯'] += 1; ex.append([k, '淡出 左端', z['l'], z['rr']])
                pg.evaluate("(sel) => { const r = document.querySelector(sel); r.scrollLeft = (r.scrollWidth - r.clientWidth) / 2; }", sel); time.sleep(.2); z = pg.evaluate(INFO, sel)
                if not (z['rr'] and z['l']): t['淡出錯'] += 1; ex.append([k, '淡出 中間', z['l'], z['rr']])
                pg.evaluate("(sel) => { const r = document.querySelector(sel); r.scrollLeft = r.scrollWidth; }", sel); time.sleep(.2); z = pg.evaluate(INFO, sel)
                if not (z['l'] and not z['rr']): t['淡出錯'] += 1; ex.append([k, '淡出 右端', z['l'], z['rr']])
                # 3. ↑↓ 換題：先把列捲到中間，點一題，按 ↓×4 ↑×2
                pg.evaluate("(sel) => { const r = document.querySelector(sel); r.scrollLeft = Math.round((r.scrollWidth - r.clientWidth) / 2); }", sel); time.sleep(.3)
                s0 = pg.evaluate(INFO, sel)['sl']
                rs = pg.query_selector_all('#main nav.col.list .ci[data-id]:not(.pv15top *)')
                if len(rs) > 3: rs[1].click(); time.sleep(.8)
                z = pg.evaluate(INFO, sel)
                if abs(z['sl'] - s0) > 1: t['↑↓跟著捲'] += 1; ex.append([k, '點題後列跑掉', s0, z['sl']])
                for key in ['ArrowDown'] * 4 + ['ArrowUp'] * 2:
                    pg.keyboard.press(key); time.sleep(.8); z = pg.evaluate(INFO, sel)
                    if abs(z['sl'] - s0) > 1: t['↑↓跟著捲'] += 1; ex.append([k, key, s0, z['sl']])
                print(k, json.dumps(t, ensure_ascii=False), flush=True)
        ctx.close()
    # 觸控：手機情境（390 寬，一欄，清單在「題目清單」收合區內→先打開）＋觸控筆電／平板橫放（1280 寬，清單 230px）
    for (W, H, MOB) in [(390, 844, True), (1280, 800, False)]:
        ctx = b.new_context(viewport={"width": W, "height": H}, is_mobile=MOB, has_touch=True, device_scale_factor=2); ctx.add_init_script(h.FAKE); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1.5)
        cdp = ctx.new_cdp_session(pg); T = lambda ty, pts: cdp.send('Input.dispatchTouchEvent', {'type': ty, 'touchPoints': pts})
        for cat in ['字', '框']:
            k = f'觸控{W}|{cat}'; t = {'觸控': 0, '觸控上下滑跑清單': 0}; R[k] = t
            pg.evaluate(SETUP, [cat, '卷232']); wait_rows(pg)
            sel = ROWSEL['cflt' if cat == '字' else 'rec']
            pg.evaluate("(sel) => { const r = document.querySelector(sel); const d = r.closest('details'); if (d) d.open = true; r.scrollIntoView({block: 'center'}); r.scrollLeft = 0; }", sel); time.sleep(.5)
            a = pg.evaluate(INFO, sel)
            if not a or a['sw'] <= a['cw'] + 1: t['不溢出（跳過）'] = 1; print(k, t); continue
            x0, y0 = a['x'] + a['w'] * .8, a['y'] + a['h'] / 2
            T('touchStart', [{'x': x0, 'y': y0, 'id': 0}])
            for i in range(1, 11): T('touchMove', [{'x': x0 - i * 14, 'y': y0 + (1 if i % 2 else 0), 'id': 0}]); time.sleep(.016)
            T('touchEnd', []); time.sleep(.8); z = pg.evaluate(INFO, sel)
            if z['sl'] <= a['sl'] or z['st'] != a['st'] or abs(z['sy'] - a['sy']) > 1: t['觸控'] += 1; ex.append([k, '左滑', a, z])
            # 在列上斜斜往上滑（橫為主）：清單、整頁都不動
            a = pg.evaluate(INFO, sel)
            T('touchStart', [{'x': x0, 'y': y0, 'id': 0}])
            for i in range(1, 11): T('touchMove', [{'x': x0 - i * 10, 'y': y0 - i * 3, 'id': 0}]); time.sleep(.016)
            T('touchEnd', []); time.sleep(.8); z = pg.evaluate(INFO, sel)
            if z['st'] != a['st'] or abs(z['sy'] - a['sy']) > 1: t['觸控上下滑跑清單'] += 1; ex.append([k, '斜滑', a, z])
            print(k, json.dumps(t, ensure_ascii=False), flush=True)
        ctx.close()
    b.close()
srv.terminate()
ERRK = ['點不到', '點完看不見', '列不存在', '觸控板', '滾輪', 'Shift滾輪', '↑↓跟著捲', '淡出錯', '觸控', '觸控上下滑跑清單']
tot = {}
for k, v in R.items():
    for a, n in v.items():
        if a in ERRK: tot[a] = tot.get(a, 0) + n
tot['頁面錯誤'] = len(errs)
R['合計'] = tot; R['點了'] = sum(v.get('點了', 0) for k, v in R.items() if isinstance(v, dict) and k != '合計'); R['例'] = ex[:40]; R['頁面錯誤'] = errs[:5]
json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1); print('合計', json.dumps(tot, ensure_ascii=False), '點了', R['點了'])
