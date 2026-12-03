# 27.0 m11 驗證：卷232–240 定本窗全部字格、圖記號的位置快照（逐頁填滿後取 style），兩站比對用
# 用法：t_dump27.py <站台> <埠> <輸出.json>
import sys, json, time, subprocess; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
while int(subprocess.run("free -m | awk '/Mem:/{print $7}'", shell=True, capture_output=True, text=True).stdout) < 3500: time.sleep(30)
srv = h.serve(site, port); R = {}
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={'width': 1440, 'height': 900}); ctx.add_init_script(h.FAKE); pg = ctx.new_page()
    pg.goto(f'http://localhost:{port}/index.html'); h.wait_ready(pg); time.sleep(1.5)
    for v in ['卷%d' % x for x in range(232, 241)]:
        pg.evaluate("(v) => { P().view = 'text'; P().pvVol = v; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }", v); time.sleep(2.5)
        for _ in range(400):
            n = pg.evaluate("() => { const e = document.querySelector('#pv10 .pv10full .fpg[data-lz]'); if (!e) return 0; e.scrollIntoView({ block: 'center', inline: 'center' }); return 1; }")
            if not n: break
            time.sleep(.15)
        R[v] = pg.evaluate("""() => ({ pages: [...document.querySelectorAll('#pv10 .pv10full .fpg')].map(p => [p.dataset.p, p.style.width, p.style.height]),
          cells: [...document.querySelectorAll('#pv10 .pv10full .fpg .c')].map(c => [c.closest('.fpg').dataset.p, c.dataset.c || c.dataset.fig || '', c.className, c.querySelector('.cp') ? c.querySelector('.cp').textContent : c.textContent, c.style.left, c.style.top, c.style.width, c.style.height, c.style.fontSize]) })""")
        print(v, len(R[v]['cells']), flush=True)
    b.close()
srv.terminate(); json.dump(R, open(out, 'w'), ensure_ascii=False)
