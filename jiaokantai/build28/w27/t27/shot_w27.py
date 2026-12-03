import sys, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out, w = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE); ctx.add_init_script(f"localStorage.setItem('pv27tocw','{w}')")
    pg = ctx.new_page(); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    pg.evaluate("() => { P().view = 'text'; P().pvVol = '卷232'; P().pv8s = {卷232: 20}; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }"); time.sleep(3)
    if len(sys.argv) > 5: pg.click('.pv27lvb'); time.sleep(.4)
    pg.screenshot(path=out); b.close()
srv.terminate()
