import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
srv = h.serve('/home/claude/w27/s_m13', 9971)
Z = ["眞", "真", "黒", "髙", "爲", "黑", "衞", "詗", "寃", "準", "鬼", "雨鬼", "⿺鬼", "氵", "口", "爲", "為", "真", "不明", "ㄅㄆ"]
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE); pg = ctx.new_page()
    pg.goto("http://localhost:9971/index.html"); h.wait_ready(pg); time.sleep(1.5)
    pg.evaluate("() => new Promise(r => { if (!window.COMP || COMP.ready()) return r(); COMP.load(() => r()); })")
    pg.evaluate("""() => { const S = P(); S.view = 'cards'; S.catf = '字'; S.pvVol = '卷232'; S.jf2 = 'all'; S.pv15q=''; CSQ=''; UI.prefChanged(); UI.rerender(null); }"""); time.sleep(1)
    ST = "() => { const q = document.querySelector('#pv15q'); return { q: !!q, vis: q && !!q.offsetParent, r: q && JSON.stringify(q.getBoundingClientRect()), det: (document.querySelector('#main details') || {}).open, csq: CSQ }; }"
    for q in Z + ['']:
        pg.fill('#csrch', q); time.sleep(1); s = pg.evaluate(ST)
        if not s['vis']: print('BAD', q, s)
    print('end', pg.evaluate(ST))
    pg.screenshot(path='/home/claude/w27/r_m17/dbgs2.png')
    b.close()
srv.terminate()
