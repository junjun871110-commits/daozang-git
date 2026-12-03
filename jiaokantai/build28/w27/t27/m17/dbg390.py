import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
srv = h.serve('/home/claude/w27/fx_m17', 9965)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2); ctx.add_init_script(h.FAKE); pg = ctx.new_page()
    pg.goto("http://localhost:9965/index.html"); h.wait_ready(pg); time.sleep(1.5)
    pg.evaluate("() => { const S = P(); S.view='cards'; S.catf='字'; S.pvVol='卷232'; S.jf2='all'; UI.prefChanged(); UI.rerender(null); }"); time.sleep(1.5)
    print(pg.evaluate("() => { const n=document.querySelector('#main nav.col.list'); const r=n&&n.querySelector('.cflt'); return {iw: innerWidth, nw: n&&n.getBoundingClientRect().width, sw: r&&r.scrollWidth, cw: r&&r.clientWidth, cls: r&&r.className, rect: r && JSON.stringify(r.getBoundingClientRect())}; }"))
    pg.screenshot(path='/home/claude/w27/r_m17/dbg390.png')
    b.close()
srv.terminate()
