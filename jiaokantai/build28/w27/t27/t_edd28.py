# 28.0 m20：校框卡「你的框」改過虛線 vs 整頁：python3 t_edd28.py <站台> <port> <輸出.json> [卡數上限]
# 做法：在假雲端上，每張校框卡把它範圍內「你的框」一半用 setBox 原位改一次（＝改過），再加 1 個新框（addBox）；
#   三種畫法（底色／細框／四角）各比一次：卡片「你的框」欄每框有沒有虛線、虛線樣式（dash、粗、顏色）＝整頁同一框；Claude／程式欄虛線數＝0。
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, outp = sys.argv[1], int(sys.argv[2]), sys.argv[3]; LIM = int(sys.argv[4]) if len(sys.argv) > 4 else 40
LIST = r"""() => TL().filter(t => t.cards.length && t.rect && ((t.cards[0] && t.cards[0].cat) || "框") !== "字").map(t => [t.id, t.page])"""
EDIT = r"""(id) => { const t = taskById(id), p = PG[t.page], [X, Y, W, H] = t.rect, A = eff(p); let n = 0;
  A.boxes.forEach((b, k) => { if (b[0] < X + W && b[0] + b[2] > X && b[1] < Y + H && b[1] + b[3] > Y && k % 2 === 0) { setBox(p, A.refs[k], { x: b[0], y: b[1], w: b[2], h: b[3], kind: KINDS[b[4]] }, "測試m20"); n++; } });
  addBox(p, { x: X + 2, y: Y + 2, w: Math.max(8, Math.round(W / 3)), h: Math.max(8, Math.round(H / 3)), kind: KINDS[0] }, "測試m20加"); return n + 1; }"""
SIG = r"""(sv, sel) => [...sv.querySelectorAll(sel)].map(e => { const cs = getComputedStyle(e); return { b: ["x","y","width","height"].map(k => Math.round(+e.getAttribute(k))), dash: cs.strokeDasharray, sw: cs.strokeWidth, stroke: cs.stroke, vis: cs.stroke !== "none" && parseFloat(cs.strokeWidth) > 0 && +cs.opacity > 0 }; })"""
CARD = r"""([id, st]) => { const t = taskById(id), S = P(); S.bstyle = st; S.view = "cards"; S.catf = "框"; S.jf2 = "all"; S.edf = "全部"; S.pv10K = "全部"; S.pvVol = "全部"; S.curT = id; S.sel3 = null;
  UI.prefChanged(); UI.rerender(null); const sig = eval(window.__SIG), o = {};
  document.querySelectorAll('#main .ver3').forEach(btn => { const sv = btn.querySelector("svg.csv"); if (!sv) return; const vb = sv.getAttribute("viewBox").split(/\s+/).map(Number);
    o[btn.dataset.v] = { vb, edd: sig(sv, ".edd"), all: sig(sv, "g.m15b rect.jb") }; }); return o; }"""
PAGE = r"""([id, st]) => { const t = taskById(id), S = P(); S.bstyle = st; S.view = "pages"; S.page = t.page; S.task = id; S.edit = false; UI.prefChanged(); UI.rerender(null);
  const sv = document.querySelector("#pgbox svg"); if (!sv) return null; const sig = eval(window.__SIG), r = { edd: sig(sv, ".edd") }; S.view = "cards"; S.task = null; UI.prefChanged(); return r; }"""
def ov(b, vb): X, Y, W, H = vb; return b[0] < X + W and b[1] < Y + H and b[0] + b[2] > X and b[1] + b[3] > Y
srv = h.serve(site, port); errs = []; res = {'site': site, 'at': time.strftime('%Y-%m-%d %H:%M:%S'), 'cards': []}; bad = 0
try:
    with h.sync_playwright() as p:
        b = h.browser(p); ctx = b.new_context(viewport={'width': 1440, 'height': 900}, color_scheme='light'); ctx.add_init_script(h.FAKE)
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(f'http://localhost:{port}/index.html', timeout=180000, wait_until='domcontentloaded'); h.wait_ready(pg); time.sleep(1)
        pg.evaluate("s => { window.__SIG = s; }", SIG)
        ids = pg.evaluate(LIST); step = max(1, len(ids) // LIM); ids = ids[::step][:LIM]; res['卡數'] = len(ids)
        for ii, (tid, page) in enumerate(ids):
            if ii and ii % 10 == 0:   # 28.0：每 10 張卡換新頁（40 張在同一頁累積修框，s28b 會撐爆分頁記憶體）
                pg.close(); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
                pg.goto(f'http://localhost:{port}/index.html', timeout=180000, wait_until='domcontentloaded'); h.wait_ready(pg); time.sleep(1); pg.evaluate("s => { window.__SIG = s; }", SIG)
            print('卡', tid, flush=True); r = {'id': tid, 'page': page, '改框': pg.evaluate(EDIT, tid), 'st': {}}
            for st in ('fill', 'line', 'corner'):
                c = pg.evaluate(CARD, [tid, st]); q = pg.evaluate(PAGE, [tid, st]); e = []
                if not c.get('mine') or q is None: e.append('沒畫出來'); r['st'][st] = e; bad += 1; continue
                vb = c['mine']['vb']; key = lambda g: tuple(g['b'])
                K = {key(g): g for g in c['mine']['edd']}; Pg = {key(g): g for g in q['edd'] if ov(g['b'], vb)}
                if set(K) != set(Pg): e.append({'只卡': sorted(set(K) - set(Pg))[:3], '只頁': sorted(set(Pg) - set(K))[:3]})
                for k2 in set(K) & set(Pg):
                    a, bb = K[k2], Pg[k2]
                    if (a['dash'], a['sw'], a['stroke'], a['vis']) != (bb['dash'], bb['sw'], bb['stroke'], bb['vis']): e.append({'框': k2, '卡': a, '頁': bb}); break
                if not K: e.append('卡上沒有改過的框（測試沒改到）')
                for v, col in c.items():
                    if v != 'mine' and col['edd']: e.append({'欄': v, '虛線數': len(col['edd'])})
                r['st'][st] = {'虛線卡': len(K), '虛線頁': len(Pg), '錯': e}; bad += 1 if e else 0
            res['cards'].append(r)
        b.close()
finally: srv.terminate()
res['summary'] = {'卡數': len(res['cards']), '比對次數': len(res['cards']) * 3, '虛線框合計': sum(x['st'][s]['虛線卡'] for x in res['cards'] for s in x['st'] if isinstance(x['st'][s], dict)),
                  '錯': bad + len(errs), '頁面錯誤': errs[:5]}
json.dump(res, open(outp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(res['summary'], ensure_ascii=False)); [print(json.dumps(x, ensure_ascii=False)[:600]) for x in res['cards'] if any(isinstance(v, list) or v.get('錯') for v in x['st'].values())][:5]
