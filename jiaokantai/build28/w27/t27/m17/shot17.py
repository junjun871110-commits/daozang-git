# 截清單頂端（篩選列、搜尋欄）：shot17.py <site> <port> <prefix>
import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, pre = sys.argv[1], int(sys.argv[2]), sys.argv[3]; srv = h.serve(site, port); errs = []
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2); ctx.add_init_script(h.FAKE); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1.5)
    pg.evaluate("() => { P().view='cards'; P().catf='字'; P().pvVol='卷232'; P().jf2='all'; const L=(window.COLL||[]).slice(0,6).map(c=>c.id); P().pv15rec=L; UI.prefChanged(); UI.rerender(null); }"); time.sleep(2)
    nav = pg.query_selector('#main nav.col.list'); bb = nav.bounding_box()
    pg.screenshot(path=pre + '_bar.png', clip={'x': bb['x'] - 4, 'y': bb['y'] - 4, 'width': bb['width'] + 8, 'height': 200})
    if pg.query_selector('.cflt.m17x'):
        pg.evaluate("() => { const r = document.querySelector('.cflt'); r.scrollLeft = (r.scrollWidth - r.clientWidth) / 2; }"); time.sleep(.5)
        pg.screenshot(path=pre + '_bar_mid.png', clip={'x': bb['x'] - 4, 'y': bb['y'] - 4, 'width': bb['width'] + 8, 'height': 200})
        pg.evaluate("() => { const r = document.querySelector('.cflt'); r.scrollLeft = 0; }"); time.sleep(.3)
    # 搜尋欄：打一個字
    sel = '#m17q' if pg.query_selector('#m17q') else '#csrch'
    pg.click(sel); pg.keyboard.type('鬼'); time.sleep(1.5)
    if not pg.evaluate("() => window.COMP && COMP.ready()"): time.sleep(4)
    nav = pg.query_selector('#main nav.col.list'); bb = nav.bounding_box()
    pg.screenshot(path=pre + '_search.png', clip={'x': bb['x'] - 4, 'y': bb['y'] - 4, 'width': bb['width'] + 8, 'height': 240})
    print(json.dumps(pg.evaluate("() => ({ csq: CSQ, q: P().pv15q, m: window.__M17 && __M17.mode(), n: collNav().length, ae: document.activeElement.id })"), ensure_ascii=False), errs[:3])
    b.close()
srv.terminate()
