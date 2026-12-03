import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, data, out = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
X = json.load(open(data))['data']
srv = h.serve(site, port); errs = []
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    pg.evaluate("(X) => { Object.keys(X).forEach(k => D()[k] = X[k]); try { TASKS_ = null; } catch (e) {} UI.rerender(null); }", X); time.sleep(2)
    R = pg.evaluate("""() => { const all = TL(); const pick = all.filter(t => t.cards.some(c => /k0[37]|k1[02]|q34-D1$|q34-F022$|q238-B01-01|q34-F138$/.test(c.id)));
      const ex = all.filter(t => t.cards.some(c => /^k\\d\\d/.test(c.id))).map(t => t.id);
      return { n: all.length, todoAll: all.filter(t => !tDone(t)).map(t => t.id), kTasks: ex, pick: pick.map(t => ({ id: t.id, no: window.__PV15NO ? __PV15NO(t.id) : null, done: tDone(t), cj: !!(window.__M19 && __M19.tCJ(t)), cards: t.cards.map(c => ({ id: c.id, dec: (typeof decided === 'function') ? !!decided(c.id) : null, ans: c.ans || null, j: (D().jdg || {})[c.id] || null })) })) }; }""")
    b.close()
srv.terminate(); R['errs'] = errs[:5]; json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1)
