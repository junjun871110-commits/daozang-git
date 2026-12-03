# 27.0 m15 校框卡框 vs 整頁框：python3 t_cardbox27.py <站台> <port> <輸出.json> [flow=1] [題號清單逗號，空＝全部]
# 第1項：每張校框卡（有位置的），每欄的框 vs 整頁同一處的框（你的框↔整頁色塊 bf；Claude 欄↔整頁 Claude 建議虛線 ref16；鄰頁框↔整頁 nbbx）
#   座標（影像原始座標）：框數、逐框最大差 → 不同＝(b) 座標來源不同
#   螢幕：每框「看得到的外緣」（getBoundingClientRect＋框線一半）用各自 CTM 換回影像座標，與整頁比，再乘卡片倍率＝卡片上差幾 px；>1px＝(a) 畫法不同
#   樣式：底色、透明度、框線粗（螢幕 px）與整頁色塊同 → 同；不同＝(a)
#   影像：卡片本頁影像段與整頁本頁影像的位置（換回影像座標）差
# 第2項（flow=1）：Jun 那張卡（宮內廳 3637-0009 西斗）從你的框改：拖框、加框、刪框、確定（修好了・下一題），存檔正確；↶ 撤回正常
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, outp = sys.argv[1], int(sys.argv[2]), sys.argv[3]
FLOW = len(sys.argv) > 4 and sys.argv[4] == '1'; ONLY = [x for x in (sys.argv[5] if len(sys.argv) > 5 else '').split(',') if x]
JUN = 'gnt-3637-0009#q34-F000'
JS_LIST = r"""() => TL().filter(t => t.cards.length && t.rect && ((t.cards[0] && t.cards[0].cat) || "框") !== "字").map(t => [t.id, window.__PV15NO ? __PV15NO(t.id) : "", t.page, t.ed])"""
JS_LIST_ALL = r"""() => TL().filter(t => t.cards.length && t.rect).map(t => [t.id, window.__PV15NO ? __PV15NO(t.id) : "", t.page, t.ed, (t.cards[0] && t.cards[0].cat) || "框"])"""
GEO = r"""() => { window.__GEO = (sv, sel, inv) => { const M = sv.getScreenCTM(); return [...sv.querySelectorAll(sel)].map(e => { const cs = getComputedStyle(e), r = e.getBoundingClientRect();
  const sw = cs.stroke !== "none" && parseFloat(cs.strokeWidth) > 0 && +cs.opacity > 0 ? parseFloat(cs.strokeWidth) : 0;   /* non-scaling：螢幕 px */
  const vis = [r.x - sw / 2, r.y - sw / 2, r.width + sw, r.height + sw], img = [(vis[0] - M.e) / M.a, (vis[1] - M.f) / M.d, vis[2] / M.a, vis[3] / M.d];
  return { g: [(r.x - M.e) / M.a, (r.y - M.f) / M.d, r.width / M.a, r.height / M.d], b: ["x", "y", "width", "height"].map(k => +e.getAttribute(k)), img, st: { fill: cs.fill, fop: cs.fillOpacity, op: cs.opacity, sw, stroke: sw ? cs.stroke : "none", dash: cs.strokeDasharray } }; }); }; }"""
JS_CARD = r"""(id) => { const t = taskById(id), S = P(); S.view = "cards"; S.catf = ((t.cards[0] && t.cards[0].cat) || "框") === "字" ? "全部" : "框"; S.jf2 = "all"; S.edf = "全部"; S.pv10K = "全部"; S.pvVol = "全部"; S.curT = id; S.sel3 = null; S.task = null;
  UI.prefChanged(); UI.rerender(null); const o = { cur: P().curT === id, cols: {} };
  document.querySelectorAll('#main .ver3').forEach(btn => { const sv = btn.querySelector("svg.csv"); if (!sv) return; const M = sv.getScreenCTM();
    const im = sv.querySelector('[data-dzseg="C"] image'), ir = im && im.getBoundingClientRect();
    o.cols[btn.dataset.v] = { label: (btn.querySelector("b") || btn).textContent, vb: sv.getAttribute("viewBox").split(/\s+/).map(Number), k: M.a,
      own: __GEO(sv, "rect.jb:not(.jbn)"), nb: __GEO(sv, "rect.jbn"), imgC: im ? [(ir.x - M.e) / M.a, (ir.y - M.f) / M.d] : null}; });
  return o; }"""
JS_PAGE = r"""(id) => { const t = taskById(id), S = P(); S.view = "pages"; S.page = t.page; S.task = id; S.edit = false; UI.prefChanged(); UI.rerender(null);
  const sv = document.querySelector("#pgbox svg"); if (!sv) return { err: "整頁沒畫出來" }; const M = sv.getScreenCTM();
  const im = document.querySelector("#pgbox img.pgimg"), ir = im && im.getBoundingClientRect(), p = PG[t.page];
  const o = { k: M.a, bstyle: P().bstyle || "fill", mine: __GEO(sv, "rect.bf, rect.bl, g.bc > rect.hit"), claude: __GEO(sv, "rect.ref16"), nb: __GEO(sv, "rect.nbbx"),
    imgC: ir ? [(ir.x - M.e) / M.a, (ir.y - M.f) / M.d] : null, n16: !!(tver(t, "claude")) };
  S.view = "cards"; S.task = null; UI.prefChanged(); return o; }"""
def ov(b, vb):
    X, Y, W, H = vb; return b[0] < X + W and b[1] < Y + H and b[0] + b[2] > X and b[1] + b[3] > Y
def cmp(card, page, vb, k, psw=None, pk=None, geom=False):
    # v02（主對話）：鄰頁框兩邊都是 non-scaling 2px 虛線（螢幕 px 一樣），舊算法把框線一半各用自己的縮放換回影像座標，卡片和整頁縮放差很多→假差 5–6px。geom=True：比框本身幾何（不含框線），框線另比螢幕 px 粗細。
    """card/page: __GEO 清單。回：框數、座標最大差、螢幕外緣最大差（卡片 px）、樣式是否同"""
    P = [g for g in page if ov(g['b'], vb)]
    key = lambda g: tuple(round(v) for v in g['b'])
    A, B = sorted(card, key=key), sorted(P, key=key)
    r = {'n卡': len(A), 'n頁': len(B)}
    if len(A) != len(B) or not A:
        r['座標同'] = len(A) == len(B); r['座標差max'] = None
        sa, sb = {key(g) for g in A}, {key(g) for g in B}; r['只卡'] = sorted(sa - sb)[:5]; r['只頁'] = sorted(sb - sa)[:5]
    else:
        d = max(max(abs(a['b'][i] - b['b'][i]) for i in range(4)) for a, b in zip(A, B)); r['座標差max'] = d; r['座標同'] = d <= 0.5
        def pv(b):   # 整頁外緣：psw（整頁色塊樣式的框線，螢幕 px）給了就用它，否則用該框自己的
            if psw is None: return b['img']
            e = psw / 2 / pk; g = b['g']; return [g[0] - e, g[1] - e, g[2] + 2 * e, g[3] + 2 * e]
        if geom:
            r['螢幕差max_px'] = round(max(max(abs(a['g'][i] - b['g'][i]) for i in range(4)) for a, b in zip(A, B)) * k, 2)
            r['框線粗同'] = all(abs(a['st']['sw'] - b['st']['sw']) < .01 and a['st']['dash'] == b['st']['dash'] for a, b in zip(A, B))
            if not r['框線粗同']: r['螢幕差max_px'] = max(r['螢幕差max_px'], 9.99)
        else:
            r['螢幕差max_px'] = round(max(max(abs(a['img'][i] - pv(b)[i]) for i in range(4)) for a, b in zip(A, B)) * k, 2)
    r['樣式卡'] = A[0]['st'] if A else None; r['樣式頁'] = B[0]['st'] if B else None
    return r
def same_style(a, b):
    if not a or not b: return True
    # v02（主對話）：比畫法不比顏色——顏色依框的種類（大字／小注／圖…）本來就不同；比「有無底色、透明度、框線粗、有無框線、虛線」
    f = lambda s: (s['fill'] != 'none', round(float(s['op']) * float(s['fop']), 2), round(s['sw'], 1), s['stroke'] != 'none', s.get('dash', 'none') if (s['stroke'] != 'none' and s['sw']) else 'none')
    return f(a) == f(b)
srv = h.serve(site, port); errs = []; res = {'site': site, 'at': time.strftime('%Y-%m-%d %H:%M:%S'), 'cards': []}
try:
    with h.sync_playwright() as p:
        b = h.browser(p); ctx = b.new_context(viewport={'width': 1440, 'height': 900}, color_scheme='light'); ctx.add_init_script(h.FAKE)
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(f'http://localhost:{port}/index.html', timeout=180000, wait_until='domcontentloaded'); h.wait_ready(pg); time.sleep(1); pg.evaluate(GEO)
        ids = pg.evaluate(JS_LIST_ALL); res['卡片題（字）略過'] = sum(1 for x in ids if x[4] == '字'); ids = [x for x in ids if x[4] != '字']
        if ONLY: ids = [x for x in ids if any(x[0].endswith(o) or x[1] == o for o in ONLY)]
        for tid, no, page, ed, _ in ids:
            r = {'id': tid, 'no': no, 'page': page, 'ed': ed}
            try:
                c = pg.evaluate(JS_CARD, tid); q = pg.evaluate(JS_PAGE, tid)
                if q.get('err') or not c['cols']: r['err'] = q.get('err') or '卡片沒畫出來'; res['cards'].append(r); continue
                r['cols'] = {}
                for v, col in c['cols'].items():
                    ref = {'mine': q['mine'], 'claude': q['claude'] if q['n16'] else None}.get(v)
                    o = {'label': col['label'], 'n': len(col['own']), 'k': round(col['k'], 4)}
                    if ref is not None:
                        psw = q['mine'][0]['st']['sw'] if q['mine'] else 0
                        o.update(cmp(col['own'], ref, col['vb'], col['k'], psw, q['k']))
                        o['樣式同'] = same_style(o['樣式卡'], cmp(col['own'], q['mine'], col['vb'], col['k'])['樣式頁'])   # 每欄都以整頁色塊（你的框）的樣式為準
                    else:
                        o['無整頁對照'] = True; o['樣式卡'] = col['own'][0]['st'] if col['own'] else None; o['樣式頁'] = cmp(col['own'], q['mine'], col['vb'], col['k'])['樣式頁']; o['樣式同'] = same_style(o['樣式卡'], o['樣式頁'])
                    nbr = cmp(col['nb'], q['nb'], col['vb'], col['k'], geom=True); o['鄰頁'] = {k2: nbr[k2] for k2 in ('n卡', 'n頁', '座標同', '螢幕差max_px') if k2 in nbr}
                    if col['imgC'] and q['imgC']: o['影像差_px'] = round(max(abs(col['imgC'][0] - q['imgC'][0]), abs(col['imgC'][1] - q['imgC'][1])) * col['k'], 2)
                    r['cols'][v] = o
                B = any(o.get('座標同') is False for o in r['cols'].values())
                A = any((o.get('螢幕差max_px') or 0) > 1 or not o.get('樣式同', True) for o in r['cols'].values())
                r['類'] = ('b' if B else '') + ('a' if A else '') or '一致'
            except Exception as e: r['err'] = str(e)[:200]
            res['cards'].append(r)
        if FLOW:
            res['flow'] = flow = {}
            exec(open('/home/claude/w27/t27/t_cardbox27_flow.py', encoding='utf-8').read())
        b.close()
finally: srv.terminate()
C = [c for c in res['cards'] if not c.get('err')]
cnt = {}
for c in C: cnt[c['類']] = cnt.get(c['類'], 0) + 1
vol = {}
for c in C:
    v = (c.get('no') or '')[1:4] or '?'; vol.setdefault(v, {}); vol[v][c['類']] = vol[v].get(c['類'], 0) + 1
S = {'校框卡': len(res['cards']), '比對成功': len(C), '錯誤': len(res['cards']) - len(C), '分類': cnt, '各卷': dict(sorted(vol.items())),
     '座標不同(b)框欄數': sum(1 for c in C for o in c['cols'].values() if o.get('座標同') is False),
     '螢幕差>1px欄數': sum(1 for c in C for o in c['cols'].values() if (o.get('螢幕差max_px') or 0) > 1),
     '樣式不同欄數': sum(1 for c in C for o in c['cols'].values() if not o.get('樣式同', True)),
     '鄰頁框不同欄數': sum(1 for c in C for o in c['cols'].values() if o['鄰頁'].get('座標同') is False or (o['鄰頁'].get('螢幕差max_px') or 0) > 1),
     '螢幕差max_px': max([o.get('螢幕差max_px') or 0 for c in C for o in c['cols'].values()] or [0]),
     '影像差max_px': max([o.get('影像差_px') or 0 for c in C for o in c['cols'].values()] or [0]),
     'Jun那張': next(({'no': c['no'], '類': c['類'], 'cols': {k: {kk: o.get(kk) for kk in ('label', 'n', 'n頁', '座標差max', '螢幕差max_px', '樣式卡', '樣式頁', '樣式同')} for k, o in c['cols'].items()}} for c in C if c['id'].endswith(JUN)), None),
     '頁面錯誤': errs[:5]}
if FLOW: S['作答流程'] = res.get('flow')
S['錯'] = S['錯誤'] + S['座標不同(b)框欄數'] * 0 + S['螢幕差>1px欄數'] + S['樣式不同欄數'] + S['鄰頁框不同欄數'] + len(errs) + (0 if not FLOW else res['flow'].get('錯', 1))
res['summary'] = S
json.dump(res, open(outp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('合計', json.dumps({k: S[k] for k in ('校框卡', '比對成功', '錯誤', '分類', '座標不同(b)框欄數', '螢幕差>1px欄數', '樣式不同欄數', '鄰頁框不同欄數', '螢幕差max_px', '錯')}, ensure_ascii=False))
print(json.dumps(S, ensure_ascii=False, indent=1)[:4000])
