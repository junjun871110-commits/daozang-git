# m18 驗收 3：待確認清單答一題按確認 → 立刻移到已確認、↑↓ 跳下一題；⌘Z 復原 → 回到待確認清單（假雲端 FAKE，不碰真雲端）
import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; srv = h.serve(site, port); errs = []; R = {}
LST = """(cat) => { const S = P(), k = S.jf2, o = {}; window.__PV15COUNT = true; try { for (const f of ['todo', 'done']) { S.jf2 = f; o[f] = cat === '字' ? collNavRaw().map(c => c.id) : visibleTasks().map(t => t.id); } } finally { S.jf2 = k; window.__PV15COUNT = false; } return o; }"""
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); pg.wait_for_timeout(1500)
    R['開站狀態'] = pg.evaluate("() => P().jf2")
    # ---- 校字 ----
    pg.evaluate("() => { P().pvVol = '卷233'; P().view = 'cards'; P().catf = '字'; P().jf2 = 'todo'; P().pv10Z = '全部'; UI.prefChanged(); UI.rerender(null); }"); pg.wait_for_timeout(800)
    pg.click('#main nav.col.list .ci >> nth=0'); pg.wait_for_timeout(600)
    cid = pg.evaluate("() => P().ccur"); L0 = pg.evaluate(LST, '字')
    pg.evaluate("() => { document.querySelectorAll('.coll .cv').forEach(e => e.scrollIntoView()); }"); pg.wait_for_timeout(400)
    st = pg.evaluate("() => { const b = document.querySelector('[data-a=\"cok\"]'); return b ? { dis: b.disabled, t: b.title } : null; }")
    if st and st['dis']:
        pg.evaluate("() => { const c = document.querySelector('[data-a=\"cset\"][data-v=\"對\"]'); if (c && !c.disabled) c.click(); }"); pg.wait_for_timeout(400)
    pg.evaluate("() => { const b = document.querySelector('[data-a=\"cok\"]'); if (b) { b.disabled = false; b.click(); } }"); pg.wait_for_timeout(900)   # R105 各本看過：測試直接按
    L1 = pg.evaluate(LST, '字'); cur1 = pg.evaluate("() => P().ccur"); dom1 = pg.evaluate("(id) => !!document.querySelector('#main nav.col.list .ci[data-id=\"' + id + '\"]')", cid)
    R['校字'] = {'題': cid, '確認前在待確認': cid in L0['todo'], '確認後不在待確認': cid not in L1['todo'], '確認後在已確認': cid in L1['done'], '清單畫面還看得到': dom1, '目前題換成': cur1, '換到待確認的下一題': cur1 != cid and cur1 in L1['todo']}
    pg.keyboard.press('ArrowDown'); pg.wait_for_timeout(500); cur2 = pg.evaluate("() => P().ccur"); R['校字']['↓後'] = cur2; R['校字']['↓有換題'] = cur2 != cur1
    pg.keyboard.press('ArrowUp'); pg.wait_for_timeout(500); R['校字']['↑回到'] = pg.evaluate("() => P().ccur") == cur1
    pg.keyboard.press('ControlOrMeta+z'); pg.wait_for_timeout(1200)
    L2 = pg.evaluate(LST, '字'); R['校字']['⌘Z後回待確認'] = cid in L2['todo']; R['校字']['⌘Z後不在已確認'] = cid not in L2['done']
    R['校字']['⌘Z後清單畫面看得到'] = pg.evaluate("(id) => !!document.querySelector('#main nav.col.list .ci[data-id=\"' + id + '\"]')", cid)
    # ---- 校框 ----
    pg.evaluate("() => { P().pvVol = '卷233'; P().catf = '框'; P().jf2 = 'todo'; P().edf = '全部'; P().pv10K = '全部'; UI.prefChanged(); UI.rerender(null); }"); pg.wait_for_timeout(800)
    L0 = pg.evaluate(LST, '框'); tid = L0['todo'][0]
    pg.evaluate("(id) => { P().curT = id; UI.prefChanged(); UI.rerender(null); }", tid); pg.wait_for_timeout(600)
    pg.evaluate("(id) => { P().task = id; finishTask('選', 'mine'); P().task = null; }", tid); pg.wait_for_timeout(1000)
    L1 = pg.evaluate(LST, '框'); cur1 = pg.evaluate("() => P().curT")
    R['校框'] = {'題': tid, '確認後不在待確認': tid not in L1['todo'], '確認後在已確認': tid in L1['done'], '目前題換成': cur1, '換到待確認的下一題': cur1 != tid and cur1 in L1['todo']}
    pg.keyboard.press('ArrowDown'); pg.wait_for_timeout(500); cur2 = pg.evaluate("() => P().curT"); R['校框']['↓有換題'] = cur2 != cur1
    pg.keyboard.press('ControlOrMeta+z'); pg.wait_for_timeout(1200); L2 = pg.evaluate(LST, '框'); R['校框']['⌘Z後回待確認'] = tid in L2['todo']; R['校框']['⌘Z後不在已確認'] = tid not in L2['done']
    R['假雲端寫入'] = pg.evaluate("() => (window.__W || {}).set")
    b.close()
srv.terminate(); R['頁面錯誤'] = errs[:3]
ok = all(v for k, v in R['校字'].items() if isinstance(v, bool) and k != '清單畫面還看得到') and all(v for v in R['校框'].values() if isinstance(v, bool))
R['通過'] = ok; json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1); print(json.dumps(R, ensure_ascii=False))
