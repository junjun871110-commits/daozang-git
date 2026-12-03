import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, data = sys.argv[1], int(sys.argv[2]), sys.argv[3]
cid = sys.argv[4] if len(sys.argv) > 4 else 'z239-J027'
X = json.load(open(data))['data']
srv = h.serve(site, port); errs = []
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    pg.evaluate("(X) => { Object.keys(X).forEach(k => D()[k] = X[k]); try { TASKS_ = null; } catch (e) {} UI.rerender(null); }", X); time.sleep(2)
    V = sys.argv[5] if len(sys.argv) > 5 else '卷' + cid[1:4]
    pg.evaluate("""([cid, V]) => { const K = D().coll, F = D().fuTasks; delete F[cid]; const old = K[cid]; K[cid] = { to: old.to, fu: old.fu, at: Date.now() }; try { TASKS_ = null; } catch (e) {} window.__PV12FU.inject();
      const S = P(); S.view = 'cards'; S.pvVol = (window.__VV || V); S.catf = '字'; S.jf2 = 'todo'; S.ccur = cid; S.fuBack = null; UI.prefChanged(); UI.rerender(null);
      window.__TR = []; let v = S.curT; Object.defineProperty(S, 'curT', { configurable: true, get() { return v; }, set(n) { if (n !== v) window.__TR.push([Date.now() % 100000, n, (new Error().stack || '').split('\\n').slice(2, 6).join(' | ')]); v = n; } });
      let c = S.catf; Object.defineProperty(S, 'catf', { configurable: true, get() { return c; }, set(n) { if (n !== c) window.__TR.push([Date.now() % 100000, 'catf=' + n, (new Error().stack || '').split('\\n').slice(2, 5).join(' | ')]); c = n; } }); }""", [cid, V]); time.sleep(.6)
    pg.evaluate("() => { document.querySelector('[data-a=\"cok\"]').click(); }"); time.sleep(3)
    for r in pg.evaluate("() => window.__TR"): print(r[0], r[1], '\n    ', r[2][:600])
    print('fu', pg.evaluate("(cid) => (D().fuTasks[cid] || {}).id", cid), 'final', pg.evaluate("() => P().curT"))
    b.close()
srv.terminate(); print(errs[:3])
