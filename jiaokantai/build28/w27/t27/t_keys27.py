# 27.0 t_keys27：同 t_keys（19.0），加 VS 環境變數可分卷跑（keys_字 全跑超過 1800 秒）；合計由 keys_merge27.py 合併各段。
# 第2項：清單上下鍵。卷232–240、校框／校字、待決定／全部：從第一列按↓到底、再按↑回來；錯位、重排、跳卷、看不見、多捲都要 0
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
VS = ['卷232','卷233','卷234','卷235','卷236','卷237','卷238','卷239','卷240']
import os as _os
if _os.environ.get('VS'): VS = _os.environ['VS'].split(',')
ST = """() => { const n = document.querySelector('#main nav.col.list'); if (!n) return null; const L = [...n.querySelectorAll('.ci[data-id]')].filter(e => e.offsetParent);
  const c = n.querySelector('.ci[aria-current="true"]'), nr = n.getBoundingClientRect(), cr = c ? c.getBoundingClientRect() : null;
  let T = nr.top; for (const el of n.children) { if (c && el.contains(c)) continue; const cs = getComputedStyle(el); if (cs.position !== 'sticky') continue; const r = el.getBoundingClientRect(); if (r.height && r.top <= nr.top + (parseFloat(cs.top) || 0) + 2) T = Math.max(T, r.bottom); }
  return { ids: L.map(e => e.dataset.id), cur: c ? c.dataset.id : null, vol: P().pvVol, st: n.scrollTop, vis: cr ? (cr.top >= T - 1 && cr.bottom <= nr.bottom + 1) : false,
    top: cr ? cr.top - T : 0, bot: cr ? cr.bottom - T : 0, ch: nr.bottom - T }; }"""
srv = h.serve(site, port); errs = []; RES = []
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    import os
    for cat in os.environ.get('CATS','框,字').split(','):
        for jf in os.environ.get('JFS','todo,all').split(','):
            for V in VS:
                pg.evaluate("([V,c,j]) => { const S = P(); S.view = 'cards'; S.pvVol = V; S.catf = c; S.jf2 = j; S.edf = '全部'; S.pv10K = '全部'; S.pv10Z = '全部'; S.pv15q = ''; UI.prefChanged(); UI.rerender(null); }", [V, cat, jf]); time.sleep(.5)
                s0 = pg.evaluate(ST)
                r = {'情境': f'{cat}/{jf}', '卷': V, '列': 0, '按鍵': 0, '錯位': 0, '重排': 0, '跳卷': 0, '看不見': 0, '多捲': 0, '例': []}
                if not s0 or not s0['ids']: RES.append(r); continue
                ids = s0['ids']; r['列'] = len(ids)
                pg.click(f'#main nav.col.list .ci[data-id="{ids[0]}"]'); time.sleep(.4)
                prev = pg.evaluate(ST)
                seq = [('ArrowDown', i + 1) for i in range(len(ids) - 1)] + [('ArrowUp', len(ids) - 2 - i) for i in range(len(ids) - 1)]
                for key, want in seq:
                    pg.keyboard.press(key); time.sleep(.22); s = pg.evaluate(ST); r['按鍵'] += 1
                    if s is None: r['錯位'] += 1; r['例'].append([key, want, 'no list']); break
                    if s['cur'] != ids[want]: r['錯位'] += 1; r['例'].append([key, ids[want], s['cur']])
                    if s['ids'] != ids: r['重排'] += 1; r['例'].append([key, 'reorder', len(s['ids'])]); ids = s['ids']
                    if s['vol'] != V: r['跳卷'] += 1
                    if not s['vis']: r['看不見'] += 1
                    # 多捲：目前列在原捲動位置就看得見，卻捲了
                    if s['st'] != prev['st']:
                        t0 = s['top'] + (s['st'] - prev['st']); b0 = s['bot'] + (s['st'] - prev['st'])
                        if t0 >= 0 and b0 <= s['ch']: r['多捲'] += 1; r['例'].append([key, 'scroll', prev['st'], s['st']])
                    prev = s
                    if r['錯位'] > 5: break
                r['例'] = r['例'][:4]; RES.append(r); print(json.dumps(r, ensure_ascii=False), flush=True)
    b.close()
srv.terminate()
tot = {k: sum(x[k] for x in RES) for k in ['列', '按鍵', '錯位', '重排', '跳卷', '看不見', '多捲']}; tot['頁面錯誤'] = errs[:3]
print('合計', json.dumps(tot, ensure_ascii=False)); json.dump({'合計': tot, '各卷': RES}, open(out, 'w'), ensure_ascii=False, indent=1)
