# 27.0 m12：卷 v 目錄欄＋定本窗截圖（淺色／深色）。用法：shot_toc27.py <站台> <埠> <輸出前綴> [卷] [寬] [第幾句]
import sys, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, pre = sys.argv[1], int(sys.argv[2]), sys.argv[3]; v = sys.argv[4] if len(sys.argv) > 4 else '卷237'; W = int(sys.argv[5]) if len(sys.argv) > 5 else 1440; si = int(sys.argv[6]) if len(sys.argv) > 6 else 40
srv = h.serve(site, port); errs = []
with h.sync_playwright() as p:
    b = h.browser(p)
    for th in ['light', 'dark']:
        ctx = b.new_context(viewport={"width": W, "height": 900}, color_scheme=th); ctx.add_init_script(h.FAKE); ctx.add_init_script(f"document.documentElement.dataset.theme='{th}'")
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
        pg.evaluate("([v,s]) => { P().view = 'text'; P().pvVol = v; P().pv8s = P().pv8s || {}; P().pv8s[v] = s; P().pv8sel = null; P().pv12z = {def: 1}; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }", [v, si]); time.sleep(3)
        pg.screenshot(path=f"{pre}_{th}.png"); ctx.close()
    b.close()
srv.terminate(); print('shots', pre, errs[:3])
