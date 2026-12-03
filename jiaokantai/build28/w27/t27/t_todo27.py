# 27.0 m18 核算：待確認＝(a) 沒作答紀錄、(b) 答了沒確認、(c) 答後標需重看（rv.at 晚於最後作答）；已確認＝其餘
# 用法：t_todo27.py <站台> <埠> <輸出.json> [雲端文件檔.json（選用：{n7/ev/<區>/<文件>: data}，灌進假雲端 localStorage；不碰真雲端）]
# 1. 頁內另寫一份判準（直接讀 D() 的 jdg／coll／rv 與卡片 rv），逐卷算 a、b、c；2. 和畫面數字（卷鈕、題型×狀態鈕）逐卷比；
# 3. 每卷 待確認＋已確認＝全部；4. 已確認清單裡出現 a／b／c 題的次數＝0。
import sys, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; evf = sys.argv[4] if len(sys.argv) > 4 else None
srv = h.serve(site, port); errs = []
VS = ["卷232", "卷233", "卷234", "卷235", "卷236", "卷237", "卷238", "卷239", "卷240", "其他"]
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    if evf: ctx.add_init_script("(() => { const M = " + open(evf, encoding='utf-8').read() + "; for (const p in M) if (localStorage.getItem('fk:' + p) == null) localStorage.setItem('fk:' + p, JSON.stringify(M[p])); })();")   # {路徑 n7/ev/<區>/<文件>: 文件 data}，只灌假雲端
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); pg.wait_for_timeout(1500)
    pref0 = pg.evaluate("() => P().jf2")
    calc = pg.evaluate("""(VS) => { const J = D().jdg || {}, K = D().coll || {}, X = D().rv || {};
      const newer = (a, b) => a && b ? (a.at > b.at ? a : b) : a || b || null;
      const vT = t => __PV4.volOfTask ? __PV4.volOfTask(t) : __PV4.volOfPage(t.page), vC = c => { const v = __PV4.volOfColl(c); return VS.includes(v) ? v : "其他"; };
      const CUT = /切法|頁表|頁號|換頁|改頁|換張|下一張|完整的那張|完整那張|整行完整|拼|接縫|跨縫|切頁|重切/;
      const kind = (r, gnt) => !r || !String(r.why || "").trim() ? "沒記原因" : CUT.test(r.why) && gnt ? "宮內廳切法或頁表" : "其他";
      function card(c) { const d = J[c.id], r = newer(c.rv, X[c.id]); if (!d) { const o = oldAns(c); if (!o) return ["a"]; return r && !(o.at > r.at) ? ["ok", "舊答案後有rv"] : ["ok"]; }
        if (r && !(d.at > r.at)) return ["c", kind(r, c.ed === "宮內廳" || /宮內廳|gnt/.test(r.why || ""))]; return decided(c.id) ? ["ok"] : ["b"]; }
      function task(t) { let k = "ok", w = null, note = null; for (const c of t.cards) { const [x, y] = card(c); if (x === "ok") { if (y) note = y; continue; } if (x === "c") { k = "c"; w = y; break; } if (x === "b" || k === "ok") k = x; } return [k, w, note]; }
      const has = o => !!(o && (o.v || o.more || o.fu || o.to || o.note || (o.posx && Object.keys(o.posx).length)));
      function coll(c) { const o = K[c.id]; if (!has(o)) return ["a"]; const r = newer(c.rv, /^z\\d/.test(c.id) ? X[c.id] : null);
        if (r && !(ANSAT(o) > r.at)) return ["c", kind(r, !!(c.v && c.v["宮內廳"]))]; return o.v && o.ok !== false ? ["ok"] : ["b"]; }
      const z = () => ({ a: 0, b: 0, c: 0, c宮內廳切法或頁表: 0, c沒記原因: 0, 待確認: 0, 已確認: 0, 全部: 0 }), R = {}, ids = { 框: {}, 字: {} }; let oldRv = 0;
      VS.concat(["全部"]).forEach(v => R[v] = { 框: z(), 字: z(), 規則題: z() }); ids.規則題 = {};
      const put = (cat, v, id, [k, w]) => { for (const vv of [v, "全部"]) { const o = R[vv][cat]; o.全部++; if (k === "ok") { o.已確認++; continue; } o.待確認++; o[k]++; if (k === "c" && w !== "其他") o["c" + w]++; } ids[cat][id] = k; };
      TL().forEach(t => { const x = task(t); if (x[2]) oldRv++; put(((t.cards[0] && t.cards[0].cat) || "框") === "字" ? "規則題" : "框", vT(t), t.id, x); });   /* 規則題（舊卡 cat 字）只在題型「全部」清單出現 */ collAll().forEach(c => put("字", vC(c), c.id, coll(c)));
      window.__T27IDS = ids; return { R, oldRv }; }""", VS)
    # 頁內 __M18 和另寫判準比
    m18 = pg.evaluate("(VS) => window.__M18 ? Object.fromEntries(VS.concat(['全部']).map(v => [v, __M18.vol(v)])) : null", VS)
    # 畫面數字：每卷點卷鈕，再切題型（框／字／全部），讀狀態鈕
    scr = {}
    for v in VS:
        pg.evaluate("(v) => { P().pvVol = v; P().view = 'cards'; P().edf = '全部'; P().pv10K = '全部'; P().pv10Z = '全部'; P().pv15q = ''; UI.prefChanged(); UI.rerender(null); }", v); pg.wait_for_timeout(400)
        row = {}
        for cat in ["框", "字", "全部"]:
            pg.evaluate("(c) => { P().catf = c; UI.prefChanged(); UI.rerender(null); window.__PV8BAR && __PV8BAR(); }", cat); pg.wait_for_timeout(500)
            row[cat] = pg.evaluate("""() => { const g = s => { const b = document.querySelector('#pv8bar [data-a="pv8S"][data-v="' + s + '"]'); return b ? [b.querySelector('.p19t').textContent, +(b.querySelector('.p19n').textContent || 0)] : null; };
              const vb = document.querySelector('#pv8bar [data-a="pvVol"][aria-pressed="true"]'); return { todo: g('todo'), done: g('done'), all: g('all'), vol: vb ? +(vb.querySelector('.p19n').textContent || 0) : null, volTip: vb ? vb.title : '' }; }""")
        # 已確認清單裡的 a／b／c 題
        row['已確認裡的待確認題'] = pg.evaluate("""() => { const S = P(), k = [S.jf2, S.catf]; S.jf2 = 'done'; window.__PV15COUNT = true; let n = 0, ex = [];
          try { S.catf = '框'; visibleTasks().forEach(t => { if ((__T27IDS.框[t.id] || __T27IDS.規則題[t.id]) !== 'ok') { n++; ex.push(t.id); } }); S.catf = '字'; collNavRaw().forEach(c => { if (__T27IDS.字[c.id] !== 'ok') { n++; ex.push(c.id); } }); }
          finally { S.jf2 = k[0]; S.catf = k[1]; window.__PV15COUNT = false; } return { n, ex: ex.slice(0, 5) }; }""")
        scr[v] = row
    b.close()
srv.terminate()
R = calc['R']; bad = []; tab = []
for v in VS:
    s = scr[v]; F, Z, G = R[v]['框'], R[v]['字'], R[v]['規則題']
    want = {'框': (F['待確認'], F['已確認'], F['全部']), '字': (Z['待確認'], Z['已確認'], Z['全部']), '全部': (F['待確認'] + Z['待確認'] + G['待確認'], F['已確認'] + Z['已確認'] + G['已確認'], F['全部'] + Z['全部'] + G['全部'])}
    for cat, (a, d, n) in want.items():
        got = (s[cat]['todo'][1] if s[cat]['todo'] else None, s[cat]['done'][1] if s[cat]['done'] else None, s[cat]['all'][1] if s[cat]['all'] else None)
        if got != (a, d, n): bad.append(f"{v} {cat} 畫面{got} 算{(a, d, n)}")
        if a + d != n: bad.append(f"{v} {cat} 待確認+已確認≠全部")
    if s['框']['vol'] != F['待確認'] + Z['待確認'] + G['待確認']: bad.append(f"{v} 卷鈕 {s['框']['vol']} 算 {F['待確認'] + Z['待確認'] + G['待確認']}")
    if s['已確認裡的待確認題']['n']: bad.append(f"{v} 已確認裡有待確認題 {s['已確認裡的待確認題']}")
    if m18:
        FG = {k: F[k] + G[k] for k in F}
        if m18[v]['框'] != FG or m18[v]['字'] != Z: bad.append(f"{v} __M18 和另寫判準不同 {m18[v]} {FG} {Z}")
    tab.append([v, F['a'], F['b'], F['c'], F['c宮內廳切法或頁表'], F['c沒記原因'], F['待確認'], F['已確認'], F['全部'], Z['a'], Z['b'], Z['c'], Z['c宮內廳切法或頁表'], Z['c沒記原因'], Z['待確認'], Z['已確認'], Z['全部'], G['全部'], G['待確認'], s['框']['vol'], s['全部']['todo'][0] if s['全部']['todo'] else '', s['框']['volTip']])
tot = {'框': R['全部']['框'], '字': R['全部']['字'], '規則題': R['全部']['規則題']}
r = {'站': site, '雲端事件檔': evf, '開站狀態預設': pref0, '表頭': ['卷', '框a', '框b', '框c', '框c宮內廳切法頁表', '框c沒記原因', '框待確認', '框已確認', '框全部', '字a', '字b', '字c', '字c宮內廳切法頁表', '字c沒記原因', '字待確認', '字已確認', '字全部', '規則題全部', '規則題待確認', '卷鈕', '狀態鈕字樣', '卷鈕滑過'],
     '每卷': tab, '合計': tot, '舊答案後有rv的校框題': calc['oldRv'], '畫面': scr, '不符': bad, '頁面錯誤': errs[:3]}
json.dump(r, open(out, 'w'), ensure_ascii=False, indent=1)
for row in tab: print('\t'.join(map(str, row[:20])))
print('合計', json.dumps(r['合計'], ensure_ascii=False)); print('開站預設', pref0, '舊答案後有rv', calc['oldRv'], '不符', len(bad), bad[:6], '錯誤', errs[:2])
