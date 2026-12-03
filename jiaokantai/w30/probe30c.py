import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port = sys.argv[1], int(sys.argv[2])
srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    print(json.dumps(pg.evaluate("""() => { const ids = ['gnt-3638-0007#q34-D1','gnt-3638-0007#q34-F022','gnt-3642-0008#q34-F138'];
      return ids.map(id => ({ id, judge: !!(window.JUDGE && JUDGE.items.find(c => c.id === id)), cards: !!CARDS.find(c => c.id === id), tl: (TL().find(t => t.cards.some(c => c.id === id)) || {}).id || null, page: !!PG[id.split('#')[0]] })); }"""), ensure_ascii=False))
    print(pg.evaluate("() => [window.__FIX34, JUDGE.items.length, CARDS.length]"))
    b.close()
srv.terminate()
