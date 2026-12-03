# 27.0 t_next27：同 t_next20，加 SEG（每答 SEG 題重新載入頁面一次，答案在假雲端 localStorage 不會丟；0＝不重載＝原測試）與 SEQ（記答題順序，供分段與不分段比對）
# 第一節：卷232–240 每卷照順序答到最後一題（校框兩種畫面、各本篩選；校字），卷內跳卷要 0、淡色格別卷要 0、卷列數字＝實際未答
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; MAXN = int(sys.argv[4]) if len(sys.argv) > 4 else 9999
VS = ['卷232','卷233','卷234','卷235','卷236','卷237','卷238','卷239','卷240']
import os
if os.environ.get('VS'): VS = os.environ['VS'].split(',')
SC = [('框', '全部', 'cards'), ('框', '宮內廳', 'pages'), ('框', '中華', 'cards'), ('字', '全部', 'cards')]
if len(sys.argv) > 5: SC = [SC[int(i)] for i in sys.argv[5].split(',')]
SEG = int(os.environ.get('SEG', '40')); PROG = os.environ.get('PROG')
srv = h.serve(site, port); errs = []; RES = []
# 28.0：own 照 511 口徑（Claude 判定一致不算待確認，M19B）
JS_CNT = """(V) => { const a = __PV4.volCounts()[V], T = window.__VOLTODO ? __VOLTODO(V) : null, K = D().coll || {};
  const own = TL().filter(t => !tDone(t) && !(window.__M19 && __M19.tCJ(t)) && __PV4.volOfPage(t.page) === V).length + collAll().filter(c => !cok(K[c.id]) && !(window.__M19 && __M19.CJ.has(c.id)) && (__PV4.volOfColl ? __PV4.volOfColl(c) : (c.vol || '其他')) === V).length;
  return [a, T ? T.框.length + T.字.length : a, own]; }"""
with h.sync_playwright() as p:
    b = h.browser(p)
    for cat, ed, view in SC:
        ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
        for V in VS:
            r = {"情境": f"{cat}/{ed}/{view}", "卷": V, "答": 0, "跳卷": 0, "淡色別卷": 0, "數字不一致": 0, "沒提示": 0, "例": []}
            pg.evaluate("([V, cat, ed]) => { const S = P(); S.view = 'cards'; S.pvVol = V; S.catf = cat; S.jf2 = 'todo'; S.edf = ed; S.pv10K = '全部'; S.pv15q = ''; UI.prefChanged(); UI.rerender(null); }", [V, cat, ed]); time.sleep(.3)
            r["順序"] = []; r["重載"] = 0
            r["預期"] = pg.evaluate("([V, cat]) => cat === '框' ? (window.__PV15COUNT = true, visibleTasks()).filter(t => !tDone(t)).map(t => t.id) : (() => { const K = D().coll || {}; return collNav().filter(x => !cok(K[x.id])).map(x => x.id); })()", [V, cat]); window_reset = pg.evaluate("() => { window.__PV15COUNT = false; }")
            def _reapply():
                pg.evaluate("([V, cat, ed]) => { const S = P(); S.view = 'cards'; S.pvVol = V; S.catf = cat; S.jf2 = 'todo'; S.edf = ed; S.pv10K = '全部'; S.pv15q = ''; UI.prefChanged(); UI.rerender(null); }", [V, cat, ed]); time.sleep(.3)
            r["重開"] = 0; k = 0
            while k < MAXN:
              try:
                    if SEG and k and k % SEG == 0:
                        pg.reload(); h.wait_ready(pg); time.sleep(1); _reapply(); r["重載"] += 1
                    if PROG: print("PROG", k, flush=True)
                    if cat == '框':
                        cur = pg.evaluate("() => { const L = (window.__PV15COUNT = true, visibleTasks()); window.__PV15COUNT = false; const t = taskById(P().curT); return t && !tDone(t) && L.some(x => x.id === t.id) ? t.id : (L.find(x => !tDone(x)) || {}).id || null; }")
                        if not cur: break
                        if view == 'pages':
                            pg.evaluate("(id) => { openTask(taskById(id)); }", cur); time.sleep(.15)
                            pg.evaluate("() => finishTask('修', 'edit:mine')")
                        else:
                            pg.evaluate("(id) => { P().view = 'cards'; P().curT = id; P().task = id; finishTask('選', 'mine'); P().task = null; }", cur)
                        time.sleep(.2)
                        s = pg.evaluate("(V) => { const t = taskById(P().curT), L = visibleTasks(), n = document.getElementById('q18note'); return { cv: P().pvVol, nxt: t ? [__PV4.volOfPage(t.page), tDone(t)] : null, other: L.filter(x => __PV4.volOfPage(x.page) !== V).map(x => x.id).slice(0, 3), note: !!(n && !n.hidden), left: L.filter(x => !tDone(x)).length }; }", V)
                    else:
                        cur = pg.evaluate("() => { const K = D().coll || {}, L = collNav(); const c = L.find(x => x.id === P().ccur && !cok(K[x.id])) || L.find(x => !cok(K[x.id])); return c ? c.id : null; }")
                        if not cur: break
                        if PROG: print("CUR", k, cur, flush=True)
                        pg.evaluate("(id) => { P().ccur = id; const K = D().coll = D().coll || {}; if (!(K[id] || {}).v) K[id] = { ...(K[id] || {}), v: '改', to: '測', ok: false, at: Date.now() }; UI.prefChanged(); UI.rerender(null); }", cur); time.sleep(.2)
                        pg.evaluate("(id) => { const s = __PV4.SEEN; s.set(id, new Set(['宮內廳','白雲觀','中華','涵芬樓','三家本'])); document.querySelectorAll('canvas.cpcv[data-ci]').forEach(c => s.get(id).add(c.dataset.ed)); }", cur)
                        ok = False
                        for _k in range(5):
                            btn = pg.query_selector('[data-a="cok"]')
                            if not btn: time.sleep(.3); continue
                            try: btn.click(timeout=3000); ok = True; break
                            except Exception as _e: time.sleep(.3)
                        if not ok: r["例"].append([cur, '沒有確認鈕']); break
                        time.sleep(.25)
                        s = pg.evaluate("(V) => { const K = D().coll || {}, c = (window.COLL || []).find(x => x.id === P().ccur), L = collNav(), n = document.getElementById('q18note'); return { cv: P().pvVol, nxt: c ? [(__PV4.volOfColl ? __PV4.volOfColl(c) : (c.vol || '其他')), cok(K[c.id])] : null, other: L.filter(x => (__PV4.volOfColl ? __PV4.volOfColl(x) : (x.vol || '其他')) !== V).map(x => x.id).slice(0, 3), note: !!(n && !n.hidden), left: L.filter(x => !cok(K[x.id])).length }; }", V)
                    r["答"] += 1; r["順序"].append(cur)
                    if s['cv'] != V or (s['nxt'] and not s['nxt'][1] and s['nxt'][0] != V): r["跳卷"] += 1; r["例"].append([cur, s])
                    if s['other']: r["淡色別卷"] += 1; r["例"].append([cur, 'other', s['other']])
                    if s['left'] == 0 and not s['note']: r["沒提示"] += 1
                    c3 = pg.evaluate(JS_CNT, V)
                    if len(set(c3)) != 1: r["數字不一致"] += 1; r["例"].append([cur, 'cnt', c3])
              except Exception as _ce:
                if 'crashed' not in str(_ce) or r['重開'] >= 5: raise
                r['重開'] += 1; print('CRASH-REOPEN', k, flush=True)
                try: pg.close()
                except Exception: pass
                pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1); _reapply()
                continue
              k += 1
            r["順序同預期"] = r["順序"] == r["預期"]; r["順序不同"] = 0 if r["順序同預期"] else 1; r["預期"] = len(r["預期"])
            r["例"] = r["例"][:4]; RES.append(r); print(json.dumps(r, ensure_ascii=False), flush=True)
        ctx.close()
    b.close()
srv.terminate()
tot = {k: sum(r[k] for r in RES) for k in ["答", "跳卷", "淡色別卷", "數字不一致", "沒提示", "順序不同"]}; tot["頁面錯誤"] = errs[:5]
print("合計", json.dumps(tot, ensure_ascii=False)); json.dump({"合計": tot, "各卷": RES}, open(out, "w"), ensure_ascii=False, indent=1)
