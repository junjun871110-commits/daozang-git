# 28.0 版（m18 口徑）＋原：第4、7項：卷232–240 各挑 2 題校字按「是符」＋確認（再連按 Enter）：狀態錯、沒跳過去、自動填答、不在第一列都要 0；校框答完後校字算完成；舊的自動填答改回待決定
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 2
VS = ['卷232','卷233','卷234','卷235','卷236','卷237','卷238','卷239','卷240']
CHK = """(cid) => { const F = (D().fuTasks || {})[cid], S = P(), t = F && TL().find(t => t.cards.some(x => x.id === F.id)); const keep = S.jf2; S.jf2 = 'done'; const inDone = collNavRaw().some(c => c.id === cid); S.jf2 = keep;
  let first = null; if (t) { const k = { catf: S.catf, jf2: S.jf2 }; S.catf = '框'; S.jf2 = 'todo'; window.__PV15COUNT = true; const L = visibleTasks(); window.__PV15COUNT = false; first = L.length ? L[0].id : null; S.catf = k.catf; S.jf2 = k.jf2; }
  return { task: t ? t.id : null, card: F ? F.id : null, inDone, cur: S.curT, catf: S.catf, jf2: S.jf2, jdg: F ? !!(D().jdg || {})[F.id] : null, done: t ? tDone(t) : null, first }; }"""
srv = h.serve(site, port); errs = []; RES = []
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    tot = {'轉': 0, '狀態錯': 0, '沒跳過去': 0, '自動填答': 0, '不在第一列': 0, '篩選不是待決定': 0, '答完沒算完成': 0, '例': []}
    for V in VS:
        for i in range(N):
            pg.evaluate("(V) => { const S = P(); S.view = 'cards'; S.pvVol = V; S.catf = '字'; S.jf2 = 'todo'; UI.prefChanged(); UI.rerender(null); }", V); time.sleep(.5)
            cid = pg.evaluate("() => { const K = D().coll || {}, c = collNav().find(x => !(K[x.id] || {}).v && !(K[x.id] || {}).toFrame); if (!c) return null; P().ccur = c.id; UI.prefChanged(); UI.rerender(null); return c.id; }")
            if not cid: break
            time.sleep(.4); fu = pg.query_selector('[data-a="cfu"]')
            if not fu: tot['例'].append([cid, '沒有是符鈕']); continue
            pg.evaluate("() => document.querySelector('[data-a=\"cfu\"]').click()"); time.sleep(.3); pg.evaluate("() => { const b = document.querySelector('[data-a=\"cok\"]'); b && b.click(); }")
            time.sleep(.1); pg.keyboard.press('Enter'); time.sleep(.3); pg.keyboard.press('Enter'); time.sleep(1.8); pg.keyboard.press('Enter'); time.sleep(.6)
            r = pg.evaluate(CHK, cid)
            if not r['task']: tot['例'].append([cid, '沒轉成', r]); continue
            tot['轉'] += 1
            # 28.0：m18 口徑（27.0 定）：是符＋確認後，校字題算已確認（字的決定已做），工作移到校框題（算待確認）→ 校字在已完成是對的；改查「校框題不在已完成」
            if r['done']: tot['狀態錯'] += 1; tot['例'].append([cid, '校框題已算完成'])
            if r['catf'] != '框' or r['cur'] != r['task']: tot['沒跳過去'] += 1; tot['例'].append([cid, 'jump', r])
            if r['jdg']: tot['自動填答'] += 1; tot['例'].append([cid, 'auto'])
            if r['first'] != r['task']: tot['不在第一列'] += 1; tot['例'].append([cid, 'first', r['first']])
            if r['jf2'] != 'todo': tot['篩選不是待決定'] += 1
            # Jun 勾一個框法再確定 → 校框完成 → 校字算完成
            pg.evaluate("(t) => { P().sel3 = { t, k: ['mine'] }; UI.prefChanged(); UI.rerender(null); }", r['task']); time.sleep(.4)
            ok = pg.query_selector('[data-a="okVer"]')
            if ok: pg.evaluate("() => document.querySelector('[data-a=\"okVer\"]').click()"); time.sleep(.6)
            r2 = pg.evaluate(CHK, cid)
            if not (r2['done'] and r2['inDone']): tot['答完沒算完成'] += 1; tot['例'].append([cid, 'after', r2])
        print(V, json.dumps({k: v for k, v in tot.items() if k != '例'}, ensure_ascii=False), flush=True)
    # 舊的自動填答：造一筆（轉過去 0.5 秒內 選 mine、沒勾），跑修復，要變回待決定、答案還在
    h2 = pg.evaluate("""() => { const F = D().fuTasks || {}, K = D().coll || {}, J = D().jdg = D().jdg || {}; let n = 0, back = 0, kept = 0;
      for (const [cid, cd] of Object.entries(F)) { if (!cd || cd.back || !(K[cid] || {}).toFrame) continue; J[cd.id] = { v: '選', pick: 'mine', at: K[cid].toFrame + 500, note: '', ver: 'test' }; if (D().rv) delete D().rv[cd.id]; n++; }
      const m = window.__FUHEAL19 ? __FUHEAL19() : -1; for (const [cid, cd] of Object.entries(F)) { if (!cd || cd.back) continue; if (!decided(cd.id)) back++; if (J[cd.id]) kept++; } return { 造: n, 修: m, 回待決定: back, 答案還在: kept }; }""")
    tot['自動填修復'] = h2
    b.close()
srv.terminate()
tot['頁面錯誤'] = errs[:3]; tot['例'] = tot['例'][:8]; print('合計', json.dumps(tot, ensure_ascii=False)); json.dump(tot, open(out, 'w'), ensure_ascii=False, indent=1)
