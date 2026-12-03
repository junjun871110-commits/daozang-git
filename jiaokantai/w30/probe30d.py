import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port = sys.argv[1], int(sys.argv[2])
srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    print(json.dumps(pg.evaluate("""() => { const cs = new Set(CARDS.map(c => c.id)); const miss = JUDGE.items.filter(c => !cs.has(c.id));
      const pids = (window.PAGES || []).map(p => p.id); 
      return { miss: miss.map(c => [c.id, c.page, !!PG[c.page], pids.includes(c.page)]), pages: pids.filter(x => /3638-0007|3642-0008/.test(x)), pv6: Object.keys(window.PV6MAP||{}).filter(x => /3638-0007|3642-0008/.test(x)) }; }"""), ensure_ascii=False))
    b.close()
srv.terminate()
