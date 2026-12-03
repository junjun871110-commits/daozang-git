# 27.0 v02（取代 t_collr24；v02 加「顯示的頁號＝檔號」與逐字標記不跨卷，配 m4）：校字欄頁號（COLL v.p）不得指到「撞名舊頁號」。
# 舊判準（24.0）：v.p 只要有同名的 r 頁（X 與 Xr 都在頁表）就算舊頁號 → 44d8 新題 z235-N034、z239-N018 用的是正確的頁表 id（gnt-3638-0018＝檔號 3640-0018、
#   gnt-3640-0008＝檔號 3642-0008，框與定本逐格完全相同），被誤報。另「COLLR24.n ≠ 改了」也過時：24.0b 起「改了」＝n（r 頁換號）＋byNo（檔號換頁表 id）。
# 新判準：撞名的 v.p，要看「卷」：這欄所屬校字卡的卷，必須在 v.p 那頁的卷別裡（PV4MAP.vol 陣列，跨卷頁有兩卷）；不在、而 Xr 頁的卷對得上 → 才是指錯（舊頁號）。
#   改了 ＝ COLLR24.n ＋ COLLR24.byNo。
# BREAK=1：自我驗證，先把 z232-J064/宮內廳 改回舊頁號 gnt-3637-0012（24.0 修過的真錯），新判準要報 舊頁號≥1。
import sys, os, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; errs = []; BRK = os.environ.get('BREAK') == '1'
srv = h.serve(site, port); R = {}
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg)
    if os.environ.get('BREAK') == '2': R['人為弄壞'] = pg.evaluate("() => { const c = (window.COLL || []).find(x => x.id === 'z235-N034'), v = c && c.v['宮內廳']; if (!v) return null; v.no = v.p; return [v.p, v.no]; }")
    if BRK: R['人為弄壞'] = pg.evaluate("() => { const c = (window.COLL || []).find(x => x.id === 'z232-J064'), v = c && c.v['宮內廳']; if (!v) return null; const was = v.p; v.p = v.p0 || 'gnt-3637-0012'; delete v.p0; return [was, v.p]; }")
    R.update(pg.evaluate("""() => { const PG = {}; (window.PAGES || []).forEach(p => PG[p.id] = p); const rid = new Set(Object.keys(PG).filter(k => /r$/.test(k)).map(k => k.slice(0, -1)));
      const M = (window.PV4MAP || {}).vol || {}, vols = id => { const a = (M[id] || []).slice(); const v = window.__PV4 ? __PV4.volOfPage(id) : null; if (v && v !== '其他' && !a.includes(v)) a.push(v); return a; };
      const cvol = c => c.vol || ('卷' + String(c.id).slice(1, 4));
      let n = 0, coll = 0, ok = [], old = [], unk = [], miss = [], nofit = [], changed = [];
      (window.COLL || []).forEach(c => Object.entries(c.v || {}).forEach(([e, v]) => { if (!v || !v.p) return; n++; if (!PG[v.p]) miss.push(c.id + '/' + e + ' ' + v.p);
        if (rid.has(v.p)) { coll++; const cv = cvol(c), a = vols(v.p), ar = vols(v.p + 'r'); const s = c.id + '/' + e + ' ' + v.p + ' 卡' + cv + ' 頁' + a.join('+') + ' r頁' + ar.join('+');
          if (a.includes(cv)) ok.push(s); else if (ar.includes(cv)) old.push(s); else unk.push(s); }
        if (v.p0) { changed.push([c.id, e]); const r = PG[v.p], q = v.b; if (r && Array.isArray(q) && q.length >= 4 && (q[0] < 0 || q[1] < 0 || q[0] + q[2] > r.W || q[1] + q[3] > r.H)) nofit.push(c.id + '/' + e); } }));
      return { COLLR24: window.COLLR24 || null, 欄: n, 撞名欄: coll, 撞名卷對: ok.length, 撞名卷對例: ok.slice(0, 4), 舊頁號: old.length, 舊例: old.slice(0, 5), 卷都不對: unk.length, 卷都不對例: unk.slice(0, 5),
        頁表沒有: miss.length, 沒有例: miss.slice(0, 5), r頁放不下: nofit.length, 改了: changed.length, _ch: changed }; }"""))
    # v02（m4）：顯示的頁號＝檔號。①資料：每個宮內廳欄 v.no＝DZI.no(v.p)（檔號），頁籤標籤（PV6MAP name）＝檔號 ②畫面：z235-N034、z239-N018 清單位置字樣是檔號
    #   ③逐字畫面題目標記不得標到別卷的題（頁表 id 與檔號撞名，m4 前會標錯）
    R.update(pg.evaluate("""() => { const no = id => (window.DZI && DZI.no) ? DZI.no(id) : null, M6 = window.PV6MAP || {}; let n = 0, bad = [], lab = [];
      (window.COLL || []).forEach(c => { const v = (c.v || {})['宮內廳']; if (!v || !v.p) return; n++; const k = no(v.p); if (!v.no || v.no !== k) bad.push(c.id + ' ' + v.p + ' 顯示' + (v.no || '無') + ' 檔號' + k);
        const nm = (M6[v.p] || {}).name; if (k && nm && k.slice(4) !== nm) lab.push(c.id + ' ' + v.p + ' 標籤' + nm + ' 檔號' + k); });
      const X = window.__PV8, cross = {}; let nc = 0; Object.keys(X.DATA).forEach(v => { const mk = X.marks(X.prep(v), v); const ids = new Set(Object.values(mk.Q).flat().filter(q => q.k === '框').map(q => q.id));
        const w = [...ids].filter(id => { const t = TL().find(x => x.id === id); return t && !((PV4MAP.vol || {})[t.page] || [__PV4.volOfPage(t.page)]).includes(v); }); if (w.length) { cross[v] = w.slice(0, 3); nc += w.length; } });
      return { 宮內廳欄: n, 顯示不是檔號: bad.length, 顯示例: bad.slice(0, 5), 標籤不是檔號: lab.length, 標籤例: lab.slice(0, 5), 逐字標到別卷題: nc, 別卷例: cross }; }"""))
    dom = {}
    for cid, want, old in [('z235-N034', '3640-0018', '3638-0018'), ('z239-N018', '3642-0008', '3640-0008')]:
        t = pg.evaluate("""(id) => { const c = COLL.find(x => x.id === id); const S = P(); S.view = 'cards'; S.catf = '字'; S.pvVol = c.vol; S.jf2 = 'all'; S.ccur = id; UI.prefChanged(); UI.rerender(null);
          return new Promise(res => setTimeout(() => { const el = document.querySelector('[data-id="' + id + '"] .pv15loc'); res(el ? el.textContent : null); }, 900)); }""", cid)
        dom[cid] = [t, bool(t and want in t and old not in t)]
    R['畫面頁號'] = dom; R['畫面不是檔號'] = sum(1 for v in dom.values() if not v[1])
    drawn, nod = 0, []
    for cid, e in R.pop('_ch'):
        r = pg.evaluate("""([id, e]) => { const S = P(); S.view = 'cards'; S.catf = '字'; S.pvVol = '全部'; S.jf2 = 'all'; S.ccur = id; UI.prefChanged(); UI.rerender(null);
          return new Promise(res => setTimeout(() => { const cv = [...document.querySelectorAll('canvas.cpcv')].find(c => c.dataset.ci === id && c.dataset.ed === e); res(cv ? { dz: cv.dataset.dz22 === '1' } : null); }, 700)); }""", [cid, e])
        if not (r and r['dz']):   # 27.0：同頁連兩張（J064→J066）時 700ms 內畫布還沒換好，偶發；多等 1.5 秒再看一次（不重設狀態）
            time.sleep(1.5); r = pg.evaluate("([id, e]) => { const cv = [...document.querySelectorAll('canvas.cpcv')].find(c => c.dataset.ci === id && c.dataset.ed === e); return cv ? { dz: cv.dataset.dz22 === '1', retry: 1 } : null; }", [cid, e])
        if r and r['dz']: drawn += 1
        else: nod.append([cid, e, r])
    R['卡片畫出（拼接影像）'] = drawn; R['沒畫出'] = nod[:8]
    b.close()
srv.terminate()
C = R['COLLR24'] or {}
# 28.0：題目資料自己已帶 p0（已換成 r 頁）的欄，collr24 依規則跳過（skip），但仍算「改了」。不合數＝n＋byNo＋這種欄（從 coll*.js 讀 "p0"）
import re as _re, glob as _gl
R['資料已帶p0'] = sum(len(_re.findall(r'"p0"\s*:', open(_f, encoding='utf-8').read())) for _f in _gl.glob(site + '/coll*.js'))
R['改了數不合'] = int(C.get('n', 0) + C.get('byNo', 0) + R['資料已帶p0'] != R['改了'])
R['錯'] = R['顯示不是檔號'] + R['標籤不是檔號'] + R['逐字標到別卷題'] + R['畫面不是檔號'] + R['舊頁號'] + R['卷都不對'] + R['頁表沒有'] + R['r頁放不下'] + R['改了數不合'] + len(nod) + len(errs); R['頁面錯誤'] = errs[:3]
print(json.dumps(R, ensure_ascii=False)); json.dump(R, open(out, 'w'), ensure_ascii=False)
