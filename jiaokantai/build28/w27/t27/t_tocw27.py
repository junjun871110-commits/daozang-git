# 27.0 m12 目錄欄寬度拖拉：t_tocw27.py <站台> <埠> <輸出.json>
# 滑鼠拖到最窄 160、最寬約一半（720＠1440）、右邊跟著縮放、重整保持、雙擊恢復 200、鍵盤 ←→、觸控拖、最窄時九卷文字不被切掉（含改層級模式）、
# 窄畫面（≤900）不出現分隔線、視窗變小時夾回一半、收起目錄時分隔線不見、整頁不出現水平捲動。印「合計 {...}」。
import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
VOLS = ['卷232', '卷233', '卷234', '卷235', '卷236', '卷237', '卷238', '卷239', '卷240']; KNOWN = "Cannot read properties of null (reading 'dataset')"
GO = "(v) => { P().view = 'text'; P().pvVol = v; P().pv12z = {def: 1}; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }"
GEO = """() => { const n = document.querySelector('.pv10toc'), e = document.querySelector('.pv10eds'), d = document.querySelector('.pv10def'), g = document.querySelector('.pv10grid'), sp = document.querySelector('.pv27tw');
  const R = x => x ? x.getBoundingClientRect() : null, nr = R(n), er = R(e), dr = R(d), gr = R(g), sr = R(sp); let ls = null; try { ls = localStorage.getItem('pv27tocw'); } catch (_) {}
  return { w: nr ? Math.round(nr.width) : null, navR: nr && nr.right, edsL: er.left, edsR: er.right, defL: dr.left, defR: dr.right, gridR: gr.right, sp: sr && sr.width > 0 ? [sr.left, sr.top, sr.width, sr.height] : null,
    ls, hs: document.documentElement.scrollWidth > innerWidth + 1, iw: innerWidth, now: sp ? sp.getAttribute('aria-valuenow') : null,
    crop: Math.max(...[...document.querySelectorAll('.pv10ed .pv8img')].map(b => b.getBoundingClientRect().right)) }; }"""
CUT = """() => { const n = document.querySelector('.pv10toc'), nr = n.getBoundingClientRect(), bad = [];
  if (n.scrollWidth > n.clientWidth + 1) bad.push(['目錄欄橫捲', n.scrollWidth, n.clientWidth]);
  n.querySelectorAll('.row').forEach(r => { const rr = r.getBoundingClientRect(); if (r.scrollWidth > r.clientWidth + 1) bad.push(['列被撐寬', r.textContent.slice(0, 10)]);
    r.querySelectorAll('button, .tdl').forEach(b => { const q = b.getBoundingClientRect(); if (q.width > 0 && q.right > nr.right - 1) bad.push(['超出欄', b.textContent.slice(0, 10), q.right, nr.right]); }); });
  const h3 = n.querySelector('h3'), b = h3.querySelector('.pv27lvb'), t = h3.querySelector('.t27ttl'); if (b.getBoundingClientRect().right > nr.right) bad.push(['改層級鈕超出']); if (t.scrollWidth > t.clientWidth + 1) bad.push(['標題被切']);
  return bad; }"""
srv = h.serve(site, port); R = {}; errs = []; chk = {}
def drag(pg, dx, steps=12):
    g = pg.evaluate(GEO); x, y = g['sp'][0] + g['sp'][2] / 2, g['sp'][1] + g['sp'][3] / 2
    pg.mouse.move(x, y); pg.mouse.down()
    for i in range(1, steps + 1): pg.mouse.move(x + dx * i / steps, y)
    pg.mouse.up(); time.sleep(1.2); return pg.evaluate(GEO)
def lay(g, w): return abs(g['w'] - w) <= 1 and abs(g['edsL'] - (g['navR'] + 10)) <= 1.5 and abs(g['defL'] - g['edsL']) <= 1 and abs(g['edsR'] - g['gridR']) <= 1 and not g['hs'] and g['crop'] <= g['edsR'] + 1
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    pg.evaluate(GO, '卷237'); time.sleep(1.5)
    g0 = pg.evaluate(GEO); R['預設'] = g0; chk['預設200'] = lay(g0, 200) and g0['ls'] is None
    g1 = drag(pg, -400); R['拖到最窄'] = g1; chk['最窄160'] = lay(g1, 160) and g1['ls'] == '160' and g1['now'] == '160'
    cut = {}
    for v in VOLS:
        pg.evaluate(GO, v); time.sleep(1.2); c = pg.evaluate(CUT); pg.click('.pv27lvb'); time.sleep(.3); c2 = pg.evaluate(CUT); pg.click('.pv27lvb'); time.sleep(.2)
        cut[v] = [len(c), len(c2), (c + c2)[:3]]
    R['最窄文字被切'] = cut; chk['最窄文字不被切'] = all(x[0] == 0 and x[1] == 0 for x in cut.values()); chk['最窄仍是160'] = pg.evaluate(GEO)['w'] == 160
    pg.evaluate(GO, '卷237'); time.sleep(1.2)
    g2 = drag(pg, 1200); R['拖到最寬'] = g2; chk['最寬一半'] = lay(g2, 720) and g2['ls'] == '720'
    pg.reload(); h.wait_ready(pg); time.sleep(1); pg.evaluate(GO, '卷237'); time.sleep(1.5); g3 = pg.evaluate(GEO); R['重整後'] = g3; chk['重整保持'] = lay(g3, 720)
    g = pg.evaluate(GEO); pg.mouse.dblclick(g['sp'][0] + g['sp'][2] / 2, g['sp'][1] + g['sp'][3] / 2); time.sleep(1.2); g4 = pg.evaluate(GEO); R['雙擊'] = g4; chk['雙擊恢復200'] = lay(g4, 200) and g4['ls'] is None
    g5 = drag(pg, 137); R['拖到337'] = g5; chk['拖到中間值'] = lay(g5, 337)
    pg.focus('.pv27tw'); pg.keyboard.press('ArrowRight'); time.sleep(.6); k1 = pg.evaluate(GEO)['w']; pg.keyboard.press('ArrowLeft'); pg.keyboard.press('ArrowLeft'); time.sleep(.6); k2 = pg.evaluate(GEO)['w']
    pg.keyboard.press('Enter'); time.sleep(.6); k3 = pg.evaluate(GEO); R['鍵盤'] = [k1, k2, k3['w'], k3['ls']]; chk['鍵盤←→Enter'] = k1 == 347 and k2 == 327 and k3['w'] == 200 and k3['ls'] is None
    cur = pg.evaluate("() => getComputedStyle(document.querySelector('.pv27tw')).cursor"); chk['游標col-resize'] = cur == 'col-resize'
    pg.click('[data-a="pv10toc"]'); time.sleep(.5); off = pg.evaluate(GEO); pg.click('[data-a="pv10toc"]'); time.sleep(.5); on = pg.evaluate(GEO); R['收起目錄'] = [off['sp'], on['w']]; chk['收起目錄時分隔線不見'] = off['sp'] is None and on['w'] == 200
    pg.evaluate("() => localStorage.setItem('pv27tocw', '720')"); pg.set_viewport_size({"width": 1100, "height": 900}); time.sleep(1); pg.evaluate(GO, '卷237'); time.sleep(1.5); g6 = pg.evaluate(GEO); R['視窗1100'] = g6; chk['視窗變小夾回一半'] = lay(g6, 550)
    pg.set_viewport_size({"width": 800, "height": 900}); time.sleep(1); pg.evaluate(GO, '卷237'); time.sleep(1.5); g7 = pg.evaluate(GEO); R['視窗800'] = g7; chk['窄畫面沒有分隔線'] = g7['sp'] is None and not g7['hs']
    pg.evaluate("() => localStorage.removeItem('pv27tocw')"); ctx.close()
    # 觸控（pointer events 由觸控產生）
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, has_touch=True); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1); pg.evaluate(GO, '卷237'); time.sleep(1.5)
    pg.evaluate("() => { window.__pt = []; document.addEventListener('pointerdown', e => __pt.push(e.pointerType), true); }")
    g = pg.evaluate(GEO); x, y = g['sp'][0] + g['sp'][2] / 2, g['sp'][1] + g['sp'][3] / 2; cdp = ctx.new_cdp_session(pg)
    T = lambda t, pts: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': pts})
    T('touchStart', [{'x': x, 'y': y, 'id': 0}])
    for i in range(1, 11): T('touchMove', [{'x': x + 15 * i, 'y': y, 'id': 0}])
    T('touchEnd', []); time.sleep(1.2); g8 = pg.evaluate(GEO); pt = pg.evaluate("() => __pt"); R['觸控'] = [g8, pt]; chk['觸控拖'] = 'touch' in pt and lay(g8, 350) and g8['ls'] == '350'
    pg.evaluate("() => localStorage.removeItem('pv27tocw')"); ctx.close(); b.close()
srv.terminate()
new = [e for e in errs if KNOWN not in e]; R['檢查'] = chk; R['頁面錯誤'] = errs[:5]
tot = {'項': len(chk), '錯': sum(1 for v in chk.values() if not v) + len(new), '新頁面錯誤': len(new), '既有頁面錯誤（s_cb90 也有）': len(errs) - len(new)}; R['合計'] = tot
json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1); print(json.dumps(chk, ensure_ascii=False)); print('合計', json.dumps(tot, ensure_ascii=False))
