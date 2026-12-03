# 27.0 m19 驗收：t_m19cj27.py <站台> <埠> <輸出.json>
# 1 逐題分類（頁內另寫判準）：已確認＝decided／cok；否則名單 cj 內＝Claude 一致；其餘＝待確認。和 __M18.vol 每卷數字、狀態鈕數字、清單長度比。
# 2 每卷 待確認＋Claude一致＋已確認＝全部；3 待確認清單裡出現 cj 題＝0、Claude 一致清單裡出現非 cj 題＝0；
# 4 不用重看 107 題：rvOf／__RVS 都不再算需重看；5 json 題號在站上找不到的列出；6 頁面錯誤 0。
import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
J = json.load(open('/home/claude/w27/m19_ids.json', encoding='utf-8'))
srv = h.serve(site, port); errs = []; R = {}
VS = ["卷232", "卷233", "卷234", "卷235", "卷236", "卷237", "卷238", "卷239", "卷240"]
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1.5)
    R['逐卷'] = pg.evaluate("""(VS) => { const CJ = __M19.CJ, K = D().coll || {}, out = {};
      const volT = t => __PV4.volOfTask ? __PV4.volOfTask(t) : __PV4.volOfPage(t.page), volC = c => __PV4.volOfColl(c);
      const cnt = (k, v) => { const S = P(), o = [S.jf2, S.pvVol, S.catf, S.edf, S.pv10K]; Object.assign(S, { jf2: k, pvVol: v, catf: "框", edf: "全部", pv10K: "全部" });
        try { const a = visibleTasks(); S.catf = "字"; const z = collNavRaw(); return [a, z]; } finally { [S.jf2, S.pvVol, S.catf, S.edf, S.pv10K] = o; } };
      for (const v of VS) { const T = TL().filter(t => volT(t) === v), Z = collAll().filter(c => volC(c) === v);
        const my = { 框: { 待: 0, cj: 0, 已: 0 }, 字: { 待: 0, cj: 0, 已: 0 } };
        const cat = id => { const d = decided(id); if (CJ.has(id) && (!d || /^自動/.test(String(d.note || "")))) return "cj"; return d ? "已" : "待"; };
        T.forEach(t => { const k = t.cards.map(c => cat(c.id)); my.框[k.includes("待") ? "待" : k.includes("cj") ? "cj" : "已"]++; });
        Z.forEach(c => { my.字[cok(K[c.id]) ? "已" : CJ.has(c.id) ? "cj" : "待"]++; });
        const m = __M18.vol(v), [tT, tZ] = cnt("todo", v), [cT, cZ] = cnt("cj", v), [dT, dZ] = cnt("done", v);
        out[v] = { my, m18: { 框: [m.框.待確認, m.框.cj || 0, m.框.已確認, m.框.全部], 字: [m.字.待確認, m.字.cj || 0, m.字.已確認, m.字.全部] },
          清單: { 框: [tT.length, cT.length, dT.length], 字: [tZ.length, cZ.length, dZ.length] }, 卷鈕: __VOLTODO(v).框.length + __VOLTODO(v).字.length,
          待清單含cj: tT.filter(t => __M19.tCJ(t)).length + tZ.filter(c => CJ.has(c.id)).length, cj清單含非cj: cT.filter(t => !__M19.tCJ(t)).length + cZ.filter(c => !CJ.has(c.id)).length }; }
      return out; }""", VS)
    R['不用重看'] = pg.evaluate("""(ok) => { const cards = new Map(); TL().forEach(t => t.cards.forEach(c => cards.set(c.id, c))); const Z = new Map(collAll().map(c => [c.id, c]));
      let rv = 0, n = 0; ok.forEach(id => { const c = cards.get(id) || Z.get(id); if (!c) return; n++; if (rvOf(id, c)) rv++; }); return { 找到: n, 仍需重看: rv }; }""", J['ok'])
    R['站上找不到'] = pg.evaluate("""(A) => { const S = new Set(); TL().forEach(t => t.cards.forEach(c => S.add(c.id))); collAll().forEach(c => S.add(c.id)); return A.filter(([i]) => !S.has(i)).map(x => x.join('|')); }""", J['all'])
    pg.evaluate("() => { P().view = 'cards'; P().catf = '全部'; P().jf2 = 'cj'; P().pvVol = '卷233'; UI.rerender(null); }"); time.sleep(1.5)
    R['鈕'] = pg.evaluate("() => [...document.querySelectorAll('[data-a=\"pv8S\"]')].map(b => b.textContent.trim().replace(/\\s+/g, ' '))")
    pg.screenshot(path=out.replace('.json', '_cj.png'))
    b.close()
bad = 0
for v, r in R['逐卷'].items():
    for k in ('框', '字'):
        my = r['my'][k]; m = r['m18'][k]; e = 0
        if [my['待'], my['cj'], my['已']] != m[:3]: e += 1
        if sum(m[:3]) != m[3]: e += 1
        if r['清單'][k] != [my['待'], my['cj'], my['已']]: e += 1
        r.setdefault('錯', {})[k] = e; bad += e
    if r['卷鈕'] != r['my']['框']['待'] + r['my']['字']['待']: bad += 1; r['卷鈕錯'] = 1
    bad += r['待清單含cj'] + r['cj清單含非cj']
bad += R['不用重看']['仍需重看'] + len(errs)
R['頁面錯誤'] = errs; R['錯合計'] = bad
json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1)
print('錯合計', bad, '不用重看', R['不用重看'], '站上找不到', len(R['站上找不到']), '鈕', R['鈕'][:6])
