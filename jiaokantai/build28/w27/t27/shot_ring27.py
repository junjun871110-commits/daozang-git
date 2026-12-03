# 目錄目前位置框色 改前改後截圖：shot_ring27.py <站台> <埠> <輸出前綴>
import sys, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
GO = "([v, s]) => { P().view = 'text'; P().pvVol = v; P().pv8s = P().pv8s || {}; P().pv8s[v] = s; P().pv8sel = null; P().pv12z = {def: 1}; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }"
srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p)
    for th in ('light', 'dark'):
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, color_scheme=th); ctx.add_init_script(h.FAKE); ctx.add_init_script(f"document.documentElement.dataset.theme='{th}'")
        pg = ctx.new_page(); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
        pg.evaluate(GO, ['卷237', 5]); time.sleep(2)
        pg.screenshot(path=f"{out}_{th}.png"); ctx.close()
    b.close()
