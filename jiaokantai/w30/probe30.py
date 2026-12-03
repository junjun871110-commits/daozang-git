# 30.0 探測：用 rev36936 真答案灌進本機站，看 16 處能不能作答
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, data, out = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
X = json.load(open(data))['data']
FIVE = ['z232-J216','z232-J399','z232-J401','z233-K121','z233-K130']
srv = h.serve(site, port); errs = []; R = {}
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    toasts = []; pg.expose_function("__tlog", lambda s: toasts.append(s))
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    pg.evaluate("(X) => { Object.keys(X).forEach(k => D()[k] = X[k]); const o = UI.toast; UI.toast = function (m) { try { __tlog(String(m)); } catch (e) {} return o.apply(this, arguments); }; try { TASKS_ = null; } catch (e) {} UI.rerender(null); }", X); time.sleep(2)
    # 待確認校框
    R['todo框'] = pg.evaluate("""() => { const L = TL().filter(t => !tDone(t) && !(window.__M19 && __M19.tCJ(t))); return L.map(t => ({ id: t.id, no: window.__PV15NO ? __PV15NO(t.id) : null, cards: t.cards.map(c => c.id), j: t.cards.map(c => { const j = (D().jdg || {})[c.id]; return j ? (j.v + ':' + (j.pick || '')) : null; }) })); }""")
    R['five'] = []
    for cid in FIVE:
        v = '卷' + cid[1:4]
        pre = pg.evaluate("""([cid, V]) => { const S = P(); S.view = 'cards'; S.pvVol = V; S.catf = '字'; S.jf2 = 'all'; S.ccur = cid; UI.prefChanged(); UI.rerender(null);
           const c = (window.COLL || []).find(x => x.id === cid); return { inColl: !!c, inNav: collNav().some(x => x.id === cid), card: c ? (window.__PV12FU.cardOf(c) || null) : 'nocoll', ccur: P().ccur }; }""", [cid, v]); time.sleep(.6)
        btn = pg.evaluate("() => { const b = document.querySelector('[data-a=\"cok\"]'), f = document.querySelector('[data-a=\"cfu\"]'); return { cok: b ? { dis: b.disabled, txt: b.textContent.trim() } : null, cfu: !!f, head: (document.querySelector('#main h2,#main .chead') || {}).textContent || '' }; }")
        toasts.clear()
        pg.evaluate("() => { const b = document.querySelector('[data-a=\"cok\"]'); b && b.click(); }"); time.sleep(1.5)
        post = pg.evaluate("(cid) => { const F = (D().fuTasks || {})[cid], S = P(); return { fu: F ? F.id : null, toFrame: !!((D().coll || {})[cid] || {}).toFrame, catf: S.catf, curT: S.curT, view: S.view }; }", cid)
        R['five'].append({ 'id': cid, 'pre': pre if pre.get('card') in (None, 'nocoll') else {**pre, 'card': 'ok'}, 'btn': btn, 'toast': toasts[:3], 'post': post })
    # 已轉過的題再按確認：會不會跳
    R['again'] = []
    ids = pg.evaluate("() => Object.keys(D().fuTasks || {}).filter(k => !(D().fuTasks[k] || {}).back)")
    for cid in ids[:14]:
        v = '卷' + cid[1:4]
        pg.evaluate("([cid, V]) => { const S = P(); S.view = 'cards'; S.pvVol = V; S.catf = '字'; S.jf2 = 'all'; S.ccur = cid; S.fuBack = null; UI.prefChanged(); UI.rerender(null); }", [cid, v]); time.sleep(.5)
        toasts.clear(); pg.evaluate("() => { const b = document.querySelector('[data-a=\"cok\"]'); b && b.click(); }"); time.sleep(1.2)
        R['again'].append(pg.evaluate("(cid) => { const S = P(), F = D().fuTasks[cid]; return { id: cid, fu: F.id, catf: S.catf, curT: S.curT, jumped: S.curT === F.id && S.catf === '框', jdg: !!(D().jdg || {})[F.id] }; }", cid) | {'toast': toasts[:2]})
    b.close()
srv.terminate(); R['errs'] = errs[:5]
json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1); print('ok')
