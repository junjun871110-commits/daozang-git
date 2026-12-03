import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, data = sys.argv[1], int(sys.argv[2]), sys.argv[3]
X = json.load(open(data))['data']
srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(.8)
    pg.evaluate("(X) => { Object.keys(X).forEach(k => D()[k] = X[k]); try { TASKS_ = null; } catch (e) {} UI.rerender(null); }", X); time.sleep(1.2)
    R = pg.evaluate("""() => { const F = D().fuTasks, J = D().jdg, out = []; const VS = ['卷232','卷233','卷234','卷235','卷236','卷237','卷238','卷239','卷240'];
      for (const [cid, cd] of Object.entries(F)) { if (!cd || cd.back) continue; const keep = J[cd.id]; delete J[cd.id]; const c = (window.COLL || []).find(x => x.id === cid); const nc = c ? window.__PV12FU.cardOf(c) : null;
        const t = TL().find(t => t.cards.some(x => x.id === cd.id)); const vols = t ? VS.filter(v => __VOLTODO(v).框.some(x => x.id === t.id)) : [];
        out.push({ cid, stored: cd.id, now: nc && nc.id, task: t && t.id, vols }); if (keep) J[cd.id] = keep; }
      return out; }""")
    for r in R: print(json.dumps(r, ensure_ascii=False))
    b.close()
srv.terminate()
