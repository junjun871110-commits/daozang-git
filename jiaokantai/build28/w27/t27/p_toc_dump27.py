# 27.0 m12：倒出各卷目錄（Z.toc 經 DOM）：條數、順序、層級、ok
import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
VOLS = ['卷232','卷233','卷234','卷235','卷236','卷237','卷238','卷239','卷240']
srv = h.serve(site, port); R = {}; errs = []
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    for v in VOLS:
        pg.evaluate("(v) => { P().view = 'text'; P().pvVol = v; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }", v); time.sleep(1.5)
        R[v] = pg.evaluate("""() => [...document.querySelectorAll('.pv10toc li')].map(li => { const b = li.querySelector(':scope button[data-a="pv10t"], :scope > .row > button[data-a="pv10t"]'); const d = li.querySelector(':scope > .tdl, :scope > .row > .tdl');
          return [ +b.dataset.c, b.textContent.trim(), (li.className.match(/lv(\\d)/) || [])[1] | 0, d && d.classList.contains('cand') ? 0 : 1 ]; })""")
        __PV14 = pg.evaluate("() => { __PV14.fillAll(); return 1; }"); time.sleep(.5)
        R[v + '_tdot'] = pg.evaluate("() => [...document.querySelectorAll('.pv10full .tdot')].map(d => [d.dataset.t, (d.className.match(/lv(\\d)/) || [])[1] | 0, d.classList.contains('cand') ? 1 : 0, d.dataset.l])")
    b.close()
srv.terminate()
R['_n'] = {v: len(R[v]) for v in VOLS}; R['_nt'] = {v: len(R[v + '_tdot']) for v in VOLS}; R['_tot'] = sum(R['_n'].values()); R['_err'] = errs
json.dump(R, open(out, 'w'), ensure_ascii=False); print(R['_n'], R['_tot'], R['_nt'], errs[:2])
