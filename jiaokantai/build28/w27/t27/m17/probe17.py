import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port = sys.argv[1], int(sys.argv[2]); srv = h.serve(site, port)
PR = r"""() => { const L = document.querySelector('#main nav.col.list'); if (!L) return null; const lr = L.getBoundingClientRect();
 const out = []; const walk = (el, d) => { if (d > 3) return; for (const c of el.children) { if (c.matches('.ci,.pv15g')) continue; const r = c.getBoundingClientRect();
   out.push({ tag: c.tagName, cls: c.className, id: c.id, d, w: Math.round(r.width), sw: c.scrollWidth, cw: c.clientWidth, ox: getComputedStyle(c).overflowX, txt: (c.textContent||'').slice(0, 40), right: Math.round(r.right - lr.right) }); walk(c, d + 1); } };
 walk(L, 0); return { navW: Math.round(lr.width), navSW: L.scrollWidth, navCW: L.clientWidth, aria: L.getAttribute('aria-label'), items: out }; }"""
with h.sync_playwright() as p:
    b = h.browser(p)
    for W in [1440, 900, 2560]:
        ctx = b.new_context(viewport={"width": W, "height": 900}); ctx.add_init_script(h.FAKE); pg = ctx.new_page()
        pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1.5)
        for cat in ['字', '框']:
            pg.evaluate("c => { P().view='cards'; P().catf=c; P().pvVol='卷232'; UI.prefChanged(); UI.rerender(null); }", cat); time.sleep(1.5)
            print(W, cat, json.dumps(pg.evaluate(PR), ensure_ascii=False))
        if W == 1440: pg.screenshot(path='/home/claude/w27/r_m17/probe_1440.png')
        ctx.close()
    b.close()
srv.terminate()
