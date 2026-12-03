# 27.0 m12 跑版截圖比對：t_shot27.py <舊站> <新站> <埠> <輸出夾>
# 同一組畫面（卷232／237／240 第 10 句；1440×900、800×900；淺色、深色）兩站各截一張，比像素。
# 遮罩：① 目錄欄（nav 外框＋右邊 10px 空隙＝拖拉分隔線所在）② 定本窗每個目錄圓點外擴 5px（圓點換色、加藍框）；兩站遮罩取聯集。
# 寬度：兩站都用預設目錄欄寬 200（localStorage 無 pv27tocw），右邊版面寬度相同，可逐像素比；拖寬後右邊本來就會變，不在此比。
import sys, json, time, os; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
from PIL import Image, ImageChops, ImageDraw
A, B, port, od = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]; os.makedirs(od, exist_ok=True)
VOLS = ['卷232', '卷237', '卷240']; WS = [1440, 800]; THS = ['light', 'dark']
GO = "(v) => { localStorage.removeItem('pv27tocw'); P().view = 'text'; P().pvVol = v; P().pv8s = P().pv8s || {}; P().pv8s[v] = 10; P().pv8sel = null; P().pv12z = {def: 1}; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }"
MASK = """() => { const m = [], n = document.querySelector('.pv10toc'); if (n && n.getBoundingClientRect().width > 0) { const r = n.getBoundingClientRect(); m.push([r.left - 1, r.top - 1, r.right + 11, r.bottom + 1]); }
  document.querySelectorAll('.pv10full .tdot').forEach(d => { const r = d.getBoundingClientRect(); if (r.width > 0) m.push([r.left - 5, r.top - 5, r.right + 5, r.bottom + 5]); }); return m; }"""
def shoot(site, tag):
    srv = h.serve(site, port); M = {}; errs = []
    with h.sync_playwright() as p:
        b = h.browser(p)
        for w in WS:
            for th in THS:
                ctx = b.new_context(viewport={"width": w, "height": 900}, color_scheme=th); ctx.add_init_script(h.FAKE); ctx.add_init_script(f"document.documentElement.dataset.theme='{th}'")
                pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:120])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
                for v in VOLS:
                    pg.evaluate(GO, v); time.sleep(3); pg.evaluate("() => document.activeElement && document.activeElement.blur()"); time.sleep(.3)
                    k = f"{v}_{w}_{th}"; pg.screenshot(path=f"{od}/{tag}_{k}.png"); M[k] = pg.evaluate(MASK)
                ctx.close()
        b.close()
    srv.terminate(); return M, errs
MA, EA = shoot(A, 'old'); MB, EB = shoot(B, 'new'); R = {}; tot = {'畫面': 0, '遮罩外差異像素': 0, '遮罩內差異像素': 0}
for k in MA:
    ia, ib = Image.open(f"{od}/old_{k}.png").convert('RGB'), Image.open(f"{od}/new_{k}.png").convert('RGB')
    mk = Image.new('L', ia.size, 0); dr = ImageDraw.Draw(mk)
    for r in MA[k] + MB[k]: dr.rectangle([int(r[0]), int(r[1]), int(r[2]) + 1, int(r[3]) + 1], fill=255)
    df = ImageChops.difference(ia, ib).convert('L').point(lambda x: 255 if x > 0 else 0)
    out_ = ImageChops.subtract(df, mk); inn = ImageChops.multiply(df, mk)
    no, ni = sum(1 for x in out_.getdata() if x), sum(1 for x in inn.getdata() if x)
    bb = out_.getbbox(); R[k] = {'遮罩外': no, '遮罩內': ni, '遮罩外範圍': bb, '遮罩數': len(MA[k] + MB[k])}
    if no: out_.save(f"{od}/diff_{k}.png")
    tot['畫面'] += 1; tot['遮罩外差異像素'] += no; tot['遮罩內差異像素'] += ni
    print(k, R[k], flush=True)
R['合計'] = tot; R['頁面錯誤'] = {'舊': EA[:3], '新': EB[:3]}
json.dump(R, open(f"{od}/shot27.json", 'w'), ensure_ascii=False, indent=1); print('合計', json.dumps(tot, ensure_ascii=False))
