import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
X = json.load(open(sys.argv[4]))['data']
srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1); pg.evaluate("(X) => { Object.keys(X).forEach(k => D()[k] = X[k]); try { TASKS_ = null; } catch (e) {} UI.rerender(null); }", X); time.sleep(1.5)
    R = pg.evaluate("() => { const o = {}; TL().forEach(t => o[t.id] = __PV15NO(t.id)); (window.COLL || []).forEach(c => o[c.id] = __PV15NO(c.id)); return o; }")
    b.close()
srv.terminate(); json.dump(R, open(out, 'w'), ensure_ascii=False)
