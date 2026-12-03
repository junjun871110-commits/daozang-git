# m18 改前改後截圖：清單（含卷列數字、狀態鈕），卷233，題型「全部」與「校字」各一張，假雲端
import sys; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; srv = h.serve(site, port)
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE); pg = ctx.new_page()
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); pg.wait_for_timeout(1500)
    for cat, suf in [("全部", ""), ("字", "_字")]:
        pg.evaluate("(c) => { P().pvVol = '卷233'; P().view = 'cards'; P().catf = c; if (!P().jf2) P().jf2 = 'all'; P().edf = '全部'; UI.prefChanged(); UI.rerender(null); }", cat); pg.wait_for_timeout(1200)
        pg.screenshot(path=out.replace('.png', suf + '.png'))
    b.close()
srv.terminate()
