# 30.0 m24：Jun 重答「接縫改版標需重看」的題後，重開台不再重標（rev36936 真答案；只在本機假雲端）
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, data, out = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
X = json.load(open(data))['data']; errs = []; SN = json.load(open(sys.argv[5]))
srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    pg.evaluate("(X) => { Object.keys(X).forEach(k => D()[k] = X[k]); try { TASKS_ = null; } catch (e) {} UI.rerender(null); }", X); time.sleep(1)
    r = pg.evaluate("""async (SN) => { const id = 'gnt-3641-0017#q236-B01-04', J = D().jdg, R = D().rv; const before = { j: J[id].at, r: R[id].at, done: tDone(taskById('t-' + id)) };
      J[id] = Object.assign({}, J[id], { at: Date.now() }); const after1 = tDone(taskById('t-' + id));
      window.__MOVE20 = null; window.__HEAL6 = null; (0, eval)(SN[0]); (0, eval)(SN[1]);
      await new Promise(r => setTimeout(r, 3500)); return { before, answeredDone: after1, rerun: window.__MOVE20, heal6: window.__HEAL6, rvAt: R[id].at, jAt: J[id].at, doneAfterRerun: tDone(taskById('t-' + id)) }; }""", SN)
    b.close()
srv.terminate(); r['errs'] = errs[:3]; print(json.dumps(r, ensure_ascii=False)); json.dump(r, open(out, 'w'), ensure_ascii=False)
