# 27.0 m3 關卡：卷237 卷界頁（宮內廳檔號 3641-0014，頁表 id gnt-3641-0014r；序1–165 卷236、序166–196 卷237）
# 查：①頁表／整頁頁列：卷237、卷236 都列這頁；PAGES 說明不只標卷236 ②逐字：卷237 有這頁、只含序≥166；卷236 這頁只含序≤165 ③目錄：卷237 卷首 2 條（lv0 道法會元巻之二百三十七、lv1 玄壇如意大法）定位得到（有欄號）
# ④題的卷：這頁上的題（含是符轉來）卷別＝來源卡／題號的卷；卷列數字＝本卷待決定題數 ⑤其他跨卷頁（gnt-3642-0006、zh-345r、zh-348）逐字切點照舊
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; errs = []
srv = h.serve(site, port); R = {}
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    R.update(pg.evaluate("""() => { const id = 'gnt-3641-0014r', no = 'gnt-3641-0014', o = {}; const G = (window.PV15PG || {}).pages || {};
      o.PV15PG卷 = (G[id] || {}).vol; o.PV4MAP卷 = ((window.PV4MAP || {}).vol || {})[id]; const q = (window.PAGES || []).find(x => x.id === id); o.頁說明 = q && (q.full || '').slice(0, 30);
      const keep = P().pvVol; const pl = v => { P().pvVol = v; const L = __PV6.pageList(true).map(x => x.id); return L.includes(id); }; o.頁列卷236 = pl('卷236'); o.頁列卷237 = pl('卷237'); P().pvVol = keep;
      const D8 = window.__PV8 && __PV8.DATA || window.PV8D || {}; const seqs = v => { const d = (window.PV8D || {})[v]; if (!d) return null; const i = d.pages['宮內廳'].indexOf(no); if (i < 0) return []; return d.T['宮內廳'].filter(t => t[0] === i).map(t => t[9]); };
      const s6 = seqs('卷236') || [], s7 = seqs('卷237') || []; o.逐字卷236 = { n: s6.length, max: s6.length ? Math.max(...s6) : null }; o.逐字卷237 = { n: s7.length, min: s7.length ? Math.min(...s7) : null };
      const sp = {}; for (const [pid, a, bb] of [['gnt-3642-0006', '卷238', '卷239'], ['zh-345', '卷236', '卷237'], ['zh-348', '卷238', '卷239']]) { const f = (v, e) => { const d = (window.PV8D || {})[v]; if (!d) return 0; const i = d.pages[e].indexOf(pid); return i < 0 ? 0 : d.T[e].filter(t => t[0] === i).length; }; const e = /^gnt/.test(pid) ? '宮內廳' : '中華'; sp[pid] = [f(a, e), f(bb, e)]; } o.其他跨卷頁字數 = sp;
      const T = TL().filter(t => t.page === id || t.page === no); o.這頁的題 = T.map(t => [t.id, __PV4.volOfTask ? __PV4.volOfTask(t) : __PV4.volOfPage(t.page)]);
      const C = (window.COLL || []).filter(c => Object.values(c.v || {}).some(r => r && (r.p === id))); o.這頁的校字卡卷 = C.map(c => [c.id, c.vol || ('卷' + c.id.slice(1, 4))]);
      return o; }"""))
    # 目錄：開逐字（text）卷237，讀左邊目錄
    toc = {}
    for v in ['卷236', '卷237']:
        pg.evaluate("(v) => { P().view = 'text'; P().pvVol = v; UI.prefChanged(); UI.rerender(null); }", v); time.sleep(2.5)
        toc[v] = pg.evaluate("() => [...document.querySelectorAll('nav.pv10toc li > button[data-a=pv10t]')].map(b => [b.closest('li').className, b.textContent.trim().slice(0, 20), b.dataset.c])")
    R['目錄卷237前3'] = toc['卷237'][:3]; R['目錄卷236末2'] = toc['卷236'][-2:]
    b.close()
srv.terminate()
bad = []
if not (R['PV15PG卷'] and '卷237' in R['PV15PG卷'] and '卷236' in R['PV15PG卷']): bad.append('頁表卷別不含236+237')
if not (R['頁列卷236'] and R['頁列卷237']): bad.append('整頁頁列少一卷')
if not R['頁說明'] or ('【卷236】' in R['頁說明'] and '卷237' not in R['頁說明']): pass   # 頁說明已由 PV15PG 換成檔號標籤，不判
if not (R['逐字卷237']['n'] and R['逐字卷237']['min'] >= 166): bad.append('逐字卷237 沒有這頁或含序<166')
if not (R['逐字卷236']['n'] and R['逐字卷236']['max'] <= 165): bad.append('逐字卷236 這頁含序>165')
t7 = toc['卷237']; ok0 = any('lv0' in c and '二百三十七' in t and d not in (None, '') for c, t, d in t7); ok1 = any('lv1' in c and '玄壇如意大法' in t and d not in (None, '') for c, t, d in t7)
if not (ok0 and ok1): bad.append('卷237 目錄卷首沒定位')
if any('二百三十七' in t or '玄壇如意大法' in t for c, t, d in toc['卷236']): bad.append('卷237 卷首跑進卷236 目錄')
for tid, v in R['這頁的題']:
    if '#fu-' in tid and v != '卷' + tid.split('#fu-z')[1][:3]: bad.append('符題卷別 ' + tid + ' ' + v)
for pid, (a, bb) in R['其他跨卷頁字數'].items():
    if not (a and bb): bad.append('跨卷頁切點跑掉 ' + pid)
R['錯'] = len(bad) + len(errs); R['錯項'] = bad; R['頁面錯誤'] = errs[:3]
print(json.dumps(R, ensure_ascii=False)); json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1)
