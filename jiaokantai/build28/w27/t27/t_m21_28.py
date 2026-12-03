# 28.0 m21 缺本照樣出欄：python3 t_m21_28.py <站台> <port> <輸出.json> [截圖題號逗號]
import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; SHOT = [x for x in (sys.argv[4] if len(sys.argv) > 4 else '').split(',') if x]
srv = h.serve(site, port); errs = []; R = {}
try:
  with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 1000}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html", timeout=180000); h.wait_ready(pg); time.sleep(1.5)
    R['缺本題'] = pg.evaluate("""() => { const B = ["宮內廳","白雲觀","中華"], o = [];
      collAll().forEach(c => { if (!c.eds) return; const R = (window.PV8D||{})[c.vol]; if (!R) return; const miss = B.filter(e => R.eds.includes(e) && (!(c.v[e] && (c.v[e].sp || (c.v[e].p && Array.isArray(c.v[e].b)))) || /^（無此字/.test(String((c.v[e]||{}).c||""))));
        if (miss.length) o.push([c.id, window.__PV15NO ? __PV15NO(c.id) : "", miss.join("、")]); }); return o; }""")
    R['逐題'] = []
    for cid, no, miss in R['缺本題']:
      r = pg.evaluate("""(id) => { const S = P(); S.view = "cards"; S.catf = "字"; S.jf2 = "all"; S.pvVol = "全部"; S.edf = "全部"; S.ccur = id; UI.prefChanged(); UI.rerender(null);
        const cvs = [...document.querySelectorAll('.cgrid .cv')].map(v => ({ h: (v.querySelector('.cvh')||{}).textContent, m21: !!v.querySelector('.cimg.m21'), lab: (v.querySelector('.m21lab')||{}).textContent || "", none: !!v.querySelector('.m21none'), box: !!v.querySelector('i.m21b'), html: v.innerHTML.slice(0, 300) }));
        return { cur: P().ccur === id, cvs }; }""", cid)
      r['id'] = cid; r['no'] = no; r['miss'] = miss; R['逐題'].append(r)
      if no in SHOT or cid in SHOT:
        time.sleep(1.2)
        try:
          bb = pg.evaluate("() => { const e = document.querySelector('.cgrid'); if (!e) return null; e.scrollIntoView(); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, 900) }; }")
          pg.screenshot(path=out.replace('.json', f'_{cid}.png'), clip=bb) if bb else pg.screenshot(path=out.replace('.json', f'_{cid}.png'))
        except Exception as e: errs.append('截圖 ' + cid + ' ' + str(e)[:80])
    b.close()
finally: srv.terminate()
bad = 0
for r in R['逐題']:
  hs = [c['h'] for c in r['cvs']]; e = []
  for m in r['miss'].split('、'):
    c = next((c for c in r['cvs'] if c['h'] == m), None)
    if not c: e.append(f'{m}沒出欄')
    elif not c['lab']: e.append(f'{m}沒標')
  r['錯'] = e; bad += 1 if e else 0
import collections
R['統計'] = {'缺本題': len(R['缺本題']), '錯題': bad, '頁面錯誤': errs[:5], '標示分類': dict(collections.Counter((c['lab'].split('（')[0][-4:] if c['lab'] else '') for r in R['逐題'] for c in r['cvs'] if c['lab']))}
R['錯合計'] = bad + len(errs)
json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1); print(json.dumps(R['統計'], ensure_ascii=False))
