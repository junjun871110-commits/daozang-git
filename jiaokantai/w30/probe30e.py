import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, data, out = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
X = json.load(open(data))['data']
srv = h.serve(site, port); errs = []; R = []
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); toasts = []; pg.expose_function("__tlog", lambda s: toasts.append(s))
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    pg.evaluate("(X) => { Object.keys(X).forEach(k => D()[k] = X[k]); const o = UI.toast; UI.toast = function (m) { try { __tlog(String(m)); } catch (e) {} return o.apply(this, arguments); }; try { TASKS_ = null; } catch (e) {} UI.rerender(null); }", X); time.sleep(2)
    for cid, mode in [('z239-J027', 'type'), ('z238-J006', 'btn'), ('z234-N084', 'type'), ('z240-N073', 'type')]:
        V = '卷' + cid[1:4]
        st = pg.evaluate("""([cid, V, mode]) => { const K = D().coll, F = D().fuTasks; delete F[cid]; const old = K[cid]; K[cid] = mode === 'type' ? { to: old.to, fu: old.fu, at: Date.now() } : {}; try { TASKS_ = null; } catch (e) {} window.__PV12FU.inject();
          const S = P(); S.view = 'cards'; S.pvVol = V; S.catf = '字'; S.jf2 = 'todo'; S.ccur = cid; S.fuBack = null; UI.prefChanged(); UI.rerender(null); return { ccur: P().ccur, inNav: collNav().some(c => c.id === cid) }; }""", [cid, V, mode]); time.sleep(.6)
        if mode == 'btn': pg.evaluate("() => document.querySelector('[data-a=\"cfu\"]').click()"); time.sleep(.4)
        btn = pg.evaluate("() => { const b = document.querySelector('[data-a=\"cok\"]'); return b ? { dis: b.disabled, t: b.textContent.trim(), wait: b.dataset.pvUnseen || '' } : null; }")
        toasts.clear(); pg.evaluate("() => { const b = document.querySelector('[data-a=\"cok\"]'); b && b.click(); }")
        snaps = []
        for dt in [0.1, 0.3, 0.6, 1.2, 2.5]:
            time.sleep(dt if not snaps else dt - prev); prev = dt
            snaps.append(pg.evaluate("(cid) => { const S = P(), F = (D().fuTasks || {})[cid]; return [S.catf, S.curT === (F && F.id), (S.ccur || '').slice(0, 12), !!((D().coll || {})[cid] || {}).toFrame]; }", cid)) if True else None
            if not snaps[:-1]: prev = dt
        R.append({ 'id': cid, 'mode': mode, 'st': st, 'btn': btn, 'toast': toasts[:4], 'snaps': snaps })
        print(json.dumps(R[-1], ensure_ascii=False)[:700], flush=True)
    b.close()
srv.terminate(); print('errs', errs[:3]); json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1)
