import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port = sys.argv[1], int(sys.argv[2]); JS = sys.argv[3]
srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    pg.evaluate("() => { P().view = 'text'; P().pvVol = '卷237'; P().pv8s = {卷237: 40}; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }"); time.sleep(2.5)
    print(json.dumps(pg.evaluate(JS), ensure_ascii=False, indent=0)[:4000]); b.close()
srv.terminate()
