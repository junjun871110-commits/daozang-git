# m18 探查：s_m13 用 FAKE（只有舊台匯入基準）開站，看清單篩選列與卷列數字、rv 原因
import sys, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; srv = h.serve(site, port); errs = []
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); pg.wait_for_timeout(1500)
    r = pg.evaluate("""() => { const S = P(), o = { pref: { jf2: S.jf2, catf: S.catf, pvVol: S.pvVol, view: S.view } };
      o.bar = [...document.querySelectorAll('#pv8bar button')].map(b => b.dataset.a + ':' + b.dataset.v + '=' + b.textContent.trim()).slice(0, 40);
      o.cflt = [...document.querySelectorAll('.cflt button')].map(b => b.textContent.trim());
      const why = {}; const add = (r, src) => { const k = src + '|' + (r.by || '') + '|' + String(r.why || '（無）').slice(0, 40); why[k] = (why[k] || 0) + 1; };
      CARDS.forEach(c => { if (c.rv) add(c.rv, '卡'); }); (window.COLL || []).forEach(c => { if (c.rv) add(c.rv, '字'); }); Object.values(D().rv || {}).forEach(r => r && add(r, 'D'));
      o.why = why; o.nCards = CARDS.length; o.nColl = collAll().length; o.nTasks = TL().length; o.jdg = Object.keys(D().jdg || {}).length; o.coll = Object.keys(D().coll || {}).length;
      o.oldAnsRv = CARDS.filter(c => !(D().jdg || {})[c.id] && oldAns(c) && rvOf(c.id, c)).length;
      return o; }""")
    pg.screenshot(path=out.replace('.json', '.png'))
    b.close()
srv.terminate(); r['err'] = errs[:3]; json.dump(r, open(out, 'w'), ensure_ascii=False, indent=1); print(json.dumps(r, ensure_ascii=False)[:3000])
