# 27.0（取代 t_collr24）：校字欄頁號（COLL v.p）不得指到「撞名舊頁號」。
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
C = R['COLLR24'] or {}; R['改了數不合'] = int(C.get('n', 0) + C.get('byNo', 0) != R['改了'])
R['錯'] = R['舊頁號'] + R['卷都不對'] + R['頁表沒有'] + R['r頁放不下'] + R['改了數不合'] + len(nod) + len(errs); R['頁面錯誤'] = errs[:3]
print(json.dumps(R, ensure_ascii=False)); json.dump(R, open(out, 'w'), ensure_ascii=False)
