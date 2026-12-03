# 27.0 m16 校字卡白雲觀影像（小改）驗收：python3 t_bygimg27.py <改前站> <改後站> <port> <輸出.json>
# 1. 逐像素：9 卷各 3 題（卷內第一、中間、最後一題，有白雲觀影像的），改前、改後各開一次校字卡，等該欄全部影像段都畫上後再重畫一次，
#    取 canvas 全部像素算雜湊比對（白雲觀欄必比；宮內廳、中華欄一併比）。
# 2. 改後：同一網址整段只下載一次（重複下載＝0）；本頁圖要求不晚於看不到的鄰頁段。
# 影像用仿真素材庫（r_m16/simsrv.py：每個素材庫檔一張內容不同的合成圖、真實位元組數），不限速。
import sys, json, time, subprocess, os, collections; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
A, B, port, outp = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
SIM = '/home/claude/w27/r_m16'
INIT = r"""(() => { const P0 = CanvasRenderingContext2D.prototype, f = P0.drawImage; window.__T = {};
  P0.drawImage = function (im) { const r = f.apply(this, arguments); try { const cv = this.canvas; if (cv && cv.dataset && cv.dataset.ed && im && im.naturalWidth) { const k = cv.dataset.ci + '|' + cv.dataset.ed, o = (window.__T[k] = window.__T[k] || {});
      const s = String(im.currentSrc || im.src || '').replace(/^https?:\/\/[^/]+/, ''); if (o[s] == null) o[s] = performance.now(); } } catch (e) {} return r; }; })();"""
OPEN = r"""(id) => { performance.clearResourceTimings(); performance.setResourceTimingBufferSize(20000); window.__T = {}; window.__OPEN = performance.now();
  const S = P(); S.view = 'cards'; S.catf = '字'; S.pvVol = '全部'; S.jf2 = 'all'; S.ccur = id; UI.prefChanged(); UI.rerender(null); }"""
DONE = r"""(id) => { const o = {}; Object.entries(COLLIMG[id] || {}).forEach(([ed, m]) => { const q = DZI.byNo(String(m[9])), S = q && q.W === m[13] && q.H === m[14] ? DZI.strip(q) : null;
    const need = (S ? [...new Set(S.segs.map(sg => sg.src))] : [window.__CMPOWN(m[9])]).filter(u => /^\/_blob\//.test(u));   /* 本機沒有的舊路徑圖兩邊都畫不出，不等 */
    const T = window.__T[id + '|' + ed] || {}; o[ed] = need.every(u => T[u] != null); }); return o; }"""
HASH = r"""(id) => { window.CMPV.drawAll(); const o = {}; document.querySelectorAll('canvas.cpcv').forEach(cv => { if (cv.dataset.ci !== id) return;
    const g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data; let h1 = 2166136261 >>> 0, h2 = 0;
    for (let i = 0; i < d.length; i += 4) { const v = (d[i] | (d[i + 1] << 8) | (d[i + 2] << 16)) >>> 0; h1 = Math.imul(h1 ^ v, 16777619) >>> 0; h2 = (h2 + v * ((i >> 2) % 65521 + 1)) % 4294967291; }
    const k = cv.dataset.ed + (cv.closest('.cvtop') ? '' : '#cmp'); o[k] = { wh: [cv.width, cv.height], h: h1.toString(16) + '-' + h2.toString(16), v: cv.__dzv ? [cv.__dzv.x, cv.__dzv.y, cv.__dzv.s].map(x => +x.toFixed(4)) : null }; });
  return o; }"""
REQ = r"""() => performance.getEntriesByType('resource').filter(e => /\/_blob\//.test(e.name)).map(e => [e.name.replace(/^https?:\/\/[^/]+/, ''), +(e.startTime - window.__OPEN).toFixed(0), e.transferSize])"""
def pick(pg):
    ids = pg.evaluate("() => collAll().filter(c => ((window.COLLIMG || {})[c.id] || {})['白雲觀']).map(c => c.id)")
    V = collections.OrderedDict()
    for i in ids: V.setdefault(i[1:4], []).append(i)
    out = []
    for v, L in sorted(V.items()): out += [(v, x) for x in dict.fromkeys([L[0], L[len(L) // 2], L[-1]])]
    return out
def run(site, cards=None):
    srv = subprocess.Popen(['python3', os.path.join(SIM, 'simsrv.py'), site, str(port), os.path.join(SIM, 'simcache')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    R = {}; errs = []; reqs = []
    try:
        with h.sync_playwright() as p:
            b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1); ctx.add_init_script(h.FAKE); ctx.add_init_script(INIT); pg = ctx.new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            pg.goto(f"http://localhost:{port}/index.html", timeout=180000); h.wait_ready(pg); time.sleep(1)
            cards = cards or pick(pg)
            for v, cid in cards:
                pg.evaluate(OPEN, cid); t0 = time.time(); ok = {}
                while time.time() - t0 < 25:
                    ok = pg.evaluate(DONE, cid)
                    if ok and all(ok.values()): break
                    pg.wait_for_timeout(100)
                pg.wait_for_timeout(300); r = pg.evaluate(HASH, cid); r['_全段畫上'] = ok; R[cid] = r
                reqs.append([cid, pg.evaluate(REQ)])
            b.close()
    finally: srv.terminate()
    return cards, R, errs, reqs
cards, RA, eA, _ = run(A)
_, RB, eB, qB = run(B, cards)
res = {'改前': A, '改後': B, 'at': time.strftime('%Y-%m-%d %H:%M:%S'), '題': []}
tot = collections.Counter()
for v, cid in cards:
    a, b = RA.get(cid, {}), RB.get(cid, {}); row = {'卷': v, 'id': cid, '欄': {}}
    for k in sorted(set(a) | set(b)):
        if k.startswith('_'): continue
        same = k in a and k in b and a[k]['h'] == b[k]['h'] and a[k]['wh'] == b[k]['wh']
        row['欄'][k] = {'同': same, '改前': a.get(k), '改後': b.get(k)}
        ed = k.split('#')[0]; tot[ed + ('相同' if same else '不同')] += 1
    row['全段畫上'] = {'改前': a.get('_全段畫上'), '改後': b.get('_全段畫上')}
    if not all((a.get('_全段畫上') or {}).values()) or not all((b.get('_全段畫上') or {}).values()): tot['沒等到全段畫上'] += 1
    res['題'].append(row)
# 改後：整段重複下載（同網址傳了兩次以上，transferSize>0）
seen = collections.Counter()
for cid, L in qB:
    for u, s, ts in L:
        if ts > 0: seen[u] += 1
tot['改後重複下載'] = sum(1 for u, n in seen.items() if n > 1)
s = {'卷數': len({v for v, _ in cards}), '題數': len(cards), '白雲觀相同': tot['白雲觀相同'], '白雲觀不同': tot['白雲觀不同'],
     '三本欄相同': sum(tot[e + '相同'] for e in ['宮內廳', '白雲觀', '中華']), '三本欄不同': sum(tot[e + '不同'] for e in ['宮內廳', '白雲觀', '中華']),
     '沒等到全段畫上': tot['沒等到全段畫上'], '改後重複下載': tot['改後重複下載'], '頁面錯誤': len(eA) + len(eB)}
res['合計'] = s; res['頁面錯誤'] = {'改前': eA[:5], '改後': eB[:5]}
json.dump(res, open(outp, 'w'), ensure_ascii=False, indent=1)
print('合計', json.dumps(s, ensure_ascii=False))
