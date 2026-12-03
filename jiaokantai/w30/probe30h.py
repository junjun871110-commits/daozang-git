import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, data, cid, V = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4], sys.argv[5]
X = json.load(open(data))['data']
srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(.8)
    pg.evaluate("(X) => { Object.keys(X).forEach(k => D()[k] = X[k]); try { TASKS_ = null; } catch (e) {} UI.rerender(null); }", X); time.sleep(1.2)
    print(pg.evaluate("""([cid, V]) => { const K = D().coll, F = D().fuTasks; const tid = 't-' + F[cid].id; const S = P(); Object.assign(S, { view: 'cards', pvVol: V, catf: '框', jf2: 'todo', edf: '全部', pv10K: '全部' });
      const t = TL().find(t => t.id === tid); const vt = visibleTasks().map(x => x.id);
      return { tid, inTL: !!t, done: t ? tDone(t) : null, rv: !!(D().rv || {})[F[cid].id], inVis: vt.includes(tid), vis: vt.slice(0, 5), pvVol: S.pvVol, volOf: window.__PV15VOL ? __PV15VOL(t) : null, page: t && t.page, ed: t && t.ed }; }""", [cid, V]))
    b.close()
srv.terminate()
