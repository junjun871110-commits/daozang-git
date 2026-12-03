# 27.0 m12：t_c6_26 的新版。目錄改版後「三層目錄」膠囊、「已決定：用三層／改答」、圖例都拿掉（Jun 12:08–12:22），舊判準（找 .pv17t3、.pv16leg、改答鈕）過時。
# 新判準：預設（雲端沒紀錄＝11/29 決定三層）用三層、看不到決定字樣與膠囊；雲端被改成待決定時才出現「待決定」兩鈕；答「維持兩層」→第三層候選消失、存共用＋紀錄；
# m13 後第三層＝資料的第三層＋候選，所以只要求第三層數 ≥ 候選數。
# 再（由雲端）回到待決定、答「用三層」→候選回來；重整還在；個人開關 pv17toc3 已不作用（膠囊拿掉，避免關掉回不來）。
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; errs = []; KNOWN = "Cannot read properties of null (reading 'dataset')"
srv = h.serve(site, port); R = {}
GO = "() => { P().view = 'text'; P().pvVol = '卷232'; const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }"
ST = """() => { const n = document.querySelector('.pv10toc'); return { ask: !!n.querySelector('.c6dec [data-v="兩層"]'), dec: !!n.querySelector('.c6dec.done'), pill: !!n.querySelector('.pv17t3'), leg: !!n.querySelector('.pv16leg'),
  txt: ['已決定', '三層目錄', '【個人推論】'].filter(w => n.textContent.includes(w)), n: n.querySelectorAll('li.n27').length, third: n.querySelectorAll('li.n27 .tdl.cand').length, lv2: n.querySelectorAll('li.n27.lv2').length,
  c6: (D().sysdec || {}).c6 || null, log: (D().log || []).filter(x => /^系統待決定 C6/.test(x.act || '')).length }; }"""
CLR = "() => { (D().sysdec = D().sysdec || {}).c6 = { v: '', at: Date.now(), by: '測試' }; const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }"
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg)
    pg.evaluate(GO); time.sleep(1.5); R['預設'] = pg.evaluate(ST)
    pg.evaluate(CLR); time.sleep(1.2); R['待決定'] = pg.evaluate(ST)
    pg.evaluate("() => document.querySelector('.pv10toc .c6dec [data-v=\"兩層\"]').click()"); time.sleep(1.2); R['答兩層'] = pg.evaluate(ST)
    pg.evaluate(CLR); time.sleep(1.2); pg.evaluate("() => document.querySelector('.pv10toc .c6dec [data-v=\"三層\"]').click()"); time.sleep(1.2); R['答三層'] = pg.evaluate(ST)
    pg.evaluate("() => UI.cloud && UI.cloud.ev && UI.cloud.ev.flush && UI.cloud.ev.flush()"); time.sleep(4)
    pg.reload(); h.wait_ready(pg); time.sleep(2); pg.evaluate(GO); time.sleep(1.5); R['重整後'] = pg.evaluate(ST)
    pg.evaluate("() => { P().pv17toc3 = false; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }"); time.sleep(1.2); R['個人關'] = pg.evaluate(ST)
    b.close()
srv.terminate()
d, q, a2, a3, r, k = R['預設'], R['待決定'], R['答兩層'], R['答三層'], R['重整後'], R['個人關']
clean = lambda s: not s['dec'] and not s['pill'] and not s['leg'] and not s['txt']
chk = {'預設三層且乾淨': clean(d) and not d['ask'] and d['third'] > 0 and d['lv2'] >= d['third'], '雲端待決定才出現兩鈕': q['ask'] and not q['third'] and not q['pill'],
  '答兩層存共用': (a2['c6'] or {}).get('v') == '兩層' and a2['third'] == 0 and not a2['ask'] and a2['log'] == 1 and a2['n'] == d['n'] - d['third'],
  '答三層候選回來': (a3['c6'] or {}).get('v') == '三層' and a3['third'] == d['third'] and a3['n'] == d['n'] and a3['log'] == 2 and clean(a3),
  '重整還在': (r['c6'] or {}).get('v') == '三層' and r['n'] == d['n'] and clean(r), '個人開關不再作用': k['n'] == d['n'] and k['third'] == d['third']}
new = [e for e in errs if KNOWN not in e]
R['檢查'] = chk; R['錯'] = sum(1 for v in chk.values() if not v) + len(new); R['頁面錯誤'] = errs[:3]
print(json.dumps({'檢查': chk, '錯': R['錯'], '項數': [d['n'], d['third'], a2['n']]}, ensure_ascii=False)); print('合計', json.dumps({'項': len(chk), '錯': R['錯']}, ensure_ascii=False)); json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1)
