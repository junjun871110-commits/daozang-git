import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
srv = h.serve('/home/claude/w27/s_m13', 9970)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE); pg = ctx.new_page()
    pg.goto("http://localhost:9970/index.html"); h.wait_ready(pg); time.sleep(1.5)
    pg.evaluate("() => new Promise(r => { if (!window.COMP || COMP.ready()) return r(); COMP.load(() => r()); })")
    pg.evaluate("""() => { const S = P(); S.view = 'cards'; S.catf = '字'; S.pvVol = '卷232'; S.jf2 = 'all'; S.pv15q=''; CSQ=''; UI.prefChanged(); UI.rerender(null); }"""); time.sleep(1)
    for q in ['眞', 'ㄅㄆ', '']:
        pg.fill('#csrch', q); time.sleep(1)
        print(q, pg.evaluate("() => ({ top: !!document.querySelector('.pv15top'), q: !!document.querySelector('#pv15q'), nav: !!document.querySelector('#main nav.col.list'), n: collNav().length, main: document.querySelector('#main').textContent.slice(0,80) })"))
    b.close()
srv.terminate()
