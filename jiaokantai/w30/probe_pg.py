import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port = sys.argv[1], int(sys.argv[2])
srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    print(json.dumps(pg.evaluate("""() => { const p = PG['gnt-3638-0007']; if (!p) return null; return { fix34: p.__fix34, img: p.boxes.filter(b => b[4] === 2).map(b => b.slice(0, 8)), n: p.boxes.length, src: p.src, pi: X ? null : null }; }""")))
    print(json.dumps(pg.evaluate("""() => { try { const im = window.__PV10X ? null : null; } catch (e) {} const P8 = PV8D['卷233'], pi = P8.pages['宮內廳'].indexOf('gnt-3638-0007'); return (P8.IMG['宮內廳'] || []).filter(r => r[1] === pi).map(r => r.slice(2, 8)); }""")))
    b.close()
srv.terminate()
