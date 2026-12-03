import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, data = sys.argv[1], int(sys.argv[2]), sys.argv[3]
X = json.load(open(data))['data']
srv = h.serve(site, port); errs = []
SC = [('plain', "{}"), ('pv8Ret', "{pv8Ret: {k: '字', id: CID}}"), ('search', "{pv15q: '彰'}"), ('jfall', "{jf2: 'all'}"), ('cj', "{jf2: 'cj'}"), ('done', "{jf2: 'done'}"), ('vol全部', "{pvVol: '全部'}")]
with h.sync_playwright() as p:
    b = h.browser(p)
    for nm, extra in SC:
        for cid in ['z239-J027', 'z234-N084']:
            ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
            pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(.8)
            pg.evaluate("(X) => { Object.keys(X).forEach(k => D()[k] = X[k]); try { TASKS_ = null; } catch (e) {} UI.rerender(null); }", X); time.sleep(1.2)
            V = '卷' + cid[1:4]
            pg.evaluate("([cid, V, ex]) => { const CID = cid; const K = D().coll, F = D().fuTasks; delete F[cid]; const old = K[cid]; K[cid] = { to: old.to, fu: old.fu, at: Date.now() }; try { TASKS_ = null; } catch (e) {} window.__PV12FU.inject(); const S = P(); Object.assign(S, { view: 'cards', pvVol: V, catf: '字', jf2: 'todo', ccur: cid, fuBack: null }, eval('(' + ex + ')')); UI.prefChanged(); UI.rerender(null); }", [cid, V, extra]); time.sleep(.6)
            ok = pg.evaluate("() => { const b = document.querySelector('[data-a=\"cok\"]'); if (!b) return 'nobtn'; b.click(); return 'ok'; }"); time.sleep(2.5)
            r = pg.evaluate("(cid) => { const S = P(), F = (D().fuTasks || {})[cid]; const t = F && TL().find(t => t.cards.some(x => x.id === F.id)); return { view: S.view, catf: S.catf, jump: !!t && S.curT === t.id, cur: (S.curT || '').slice(0, 30), toFrame: !!((D().coll[cid] || {}).toFrame) }; }", cid)
            print(nm, cid, ok, json.dumps(r, ensure_ascii=False), flush=True); ctx.close()
    b.close()
srv.terminate(); print(errs[:3])
