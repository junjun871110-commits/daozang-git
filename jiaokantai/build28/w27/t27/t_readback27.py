# 27.0 t_readback27＝t_readback26，排除「圖上他本補」（m11 的 .c.ftb／it.ftb：圖內字疊在圖上，不屬正文讀序，和圖一樣不參加回讀）
# 26.0 三之10 畫面回讀測試：定本窗排好的字照直排右→左、上→下讀回來（雙行小注：右小行先；交錯排：照讀序號），
# 必須和定本順序一字不差；不得字壓字；每字只畫一次；每圖只畫一次（同一圖不得在接縫兩頁各畫一次）。
import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; VOLS = (sys.argv[4] if len(sys.argv) > 4 else '卷232,卷233,卷234,卷235,卷236,卷237,卷238,卷239,卷240').split(',')
srv = h.serve(site, port); R = {}; errs = []
JS = r"""(v) => { const fu = document.querySelector('.pv10full'); __PV14.fillAll(); const Rr = __PV8.prep(v);
  const exp = (window.__PV17SET || []).filter(it => !it.img && !it.fig && !it.dot && !it.ftb && it.j >= 0 && it.j !== undefined).map(it => it.j);
  const pages = [...fu.querySelectorAll('.fpg')]; const read = [], rects = [], seen = new Map(), figs = [];
  const RD = (cs, out) => { if (!cs.length) return; const bw = cs.filter(c => c.k === 'b').map(c => Math.min(c.w, c.h)).sort((a, b) => a - b); const S = bw[bw.length >> 1] || Math.min(cs[0].w, cs[0].h);   /* 原框與排版同一算法：大字框短邊中位數 */
    const so = cs.slice().sort((a, b) => b.cx - a.cx), cols = []; so.forEach(c => { const L = cols[cols.length - 1]; if (L && L.sum / L.a.length - c.cx < S * .6) { L.a.push(c); L.sum += c.cx; } else cols.push({ a: [c], sum: c.cx }); });   /* 直行＝離本行中心（已收字的平均）< 0.6 字；不再一個接一個串（原本兩行相距 0.75 字內會被串成一行、交錯讀） */
    cols.forEach(C => { const a = C.a.sort((p, q) => p.t - q.t || q.cx - p.cx); let i = 0; while (i < a.length) { const c = a[i];
        if (c.xr || c.k === 'n') { let e = i; const kind = c.xr ? 'x' : 'n'; while (e < a.length && (kind === 'x' ? a[e].xr : (a[e].k === 'n' && !a[e].xr))) e++; const blk = a.slice(i, e);
          if (kind === 'x') blk.sort((p, q) => (p.xl || 0) - (q.xl || 0) || p.n - q.n || p.t - q.t); else { const mid = blk.reduce((s, q) => s + q.cx, 0) / blk.length; const rr = blk.filter(q => q.cx >= mid - 1).sort((p, q) => p.t - q.t), ll = blk.filter(q => q.cx < mid - 1).sort((p, q) => p.t - q.t); const one = Math.max(...blk.map(q => q.cx)) - Math.min(...blk.map(q => q.cx)) < S * .2; blk.splice(0, blk.length, ...(one ? blk.sort((p, q) => p.t - q.t) : rr.concat(ll))); }
          blk.forEach(q => out.push(q.j)); i = e; continue; }
        out.push(c.j); i++; } }); };
  const IT = new Map(); (window.__PV17SET || []).forEach(it => { if (it.j >= 0 && !it.img && !it.fig && !it.dot) IT.set(it.j, it); }); const read0 = [], byOP = new Map(), opOrd = [];
  pages.forEach((pg, pi) => { const cs = [...pg.querySelectorAll('.c.f[data-c]:not(.ftb)')].map(c => { const l = parseFloat(c.style.left), t = parseFloat(c.style.top), w = parseFloat(c.style.width), hh = parseFloat(c.style.height); return { j: +c.dataset.c, l, t, w, h: hh, cx: l + w / 2, k: c.dataset.k, n: +(c.dataset.n || 0), xr: c.classList.contains('xr') || c.classList.contains('xn'), xl: +(c.dataset.l || 0), z: c.textContent, pi }; });
    pg.querySelectorAll('.fig, .c.g.fimg').forEach(f => figs.push({ pi, l: parseFloat(f.style.left), t: parseFloat(f.style.top), w: parseFloat(f.style.width), h: parseFloat(f.style.height), key: f.dataset.fig || f.dataset.p || '' }));
    cs.forEach(c => { seen.set(c.j, (seen.get(c.j) || 0) + 1); rects.push(c); const it = IT.get(c.j); if (it && it.b0 && !it.ins) { const b = it.b0; if (!byOP.has(it.p)) { byOP.set(it.p, []); opOrd.push(it.p); } byOP.get(it.p).push({ j: c.j, l: b[0], t: b[1], w: b[2], h: b[3], cx: b[0] + b[2] / 2, k: c.k, n: c.n, xr: c.xr, xl: c.xl }); } });
    RD(cs, read); });
  opOrd.forEach(p => RD(byOP.get(p), read0));
  let ov = 0, ovx = []; const byP = new Map(); rects.forEach(c => { if (!byP.has(c.pi)) byP.set(c.pi, []); byP.get(c.pi).push(c); });
  byP.forEach(a => { for (let i = 0; i < a.length; i++) for (let k = i + 1; k < a.length; k++) { const p = a[i], q = a[k]; const ix = Math.min(p.l + p.w, q.l + q.w) - Math.max(p.l, q.l), iy = Math.min(p.t + p.h, q.t + q.h) - Math.max(p.t, q.t); if (ix > 0 && iy > 0 && ix * iy > .15 * Math.min(p.w * p.h, q.w * q.h)) { ov++; if (ovx.length < 8) ovx.push([p.j, q.j, p.z, q.z]); } } });
  let figOv = 0; for (let i = 0; i < figs.length; i++) for (let k = i + 1; k < figs.length; k++) { const p = figs[i], q = figs[k]; if (p.pi !== q.pi) continue; const ix = Math.min(p.l + p.w, q.l + q.w) - Math.max(p.l, q.l), iy = Math.min(p.t + p.h, q.t + q.h) - Math.max(p.t, q.t); if (ix > 0 && iy > 0 && ix * iy > .3 * Math.min(p.w * p.h, q.w * q.h)) figOv++; }
  const twice = [...seen.entries()].filter(([, n]) => n > 1).length, missing = exp.filter(j => !seen.has(j)).length;
  const ch = j => { const m = Rr.M[j], g = m.t[0]; return (g && g[6] === 2) || m.ch === '不明' ? '□' : String(m.ch); };
  const LN = {}, INF = {}; IT.forEach((it, j) => { const g = Rr.M[j].t[0]; if (g && it.b0) LN[j] = [g[0], g[8], it.b0]; if (g) INF[j] = [Rr.d.pages['宮內廳'][g[0]], g[8], g[9], String(Rr.M[j].ch)]; });
  return { LN, INF, chs: exp.map(ch), exp: exp.map(ch).join(''), got: read.map(ch).join(''), expJ: exp, gotJ: read, origJ: read0, ov, ovx, twice, missing, figs: figs.length, figOv }; }"""
import difflib
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(2)
    for v in VOLS:
        ok = pg.evaluate("(v) => { if (!window.__PV8.DATA[v]) return false; P().view = 'text'; P().pvVol = v; P().pv12z = {def: 1}; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); return true; }", v)
        if not ok: R[v] = '沒有資料'; print(v, '沒有資料'); continue
        time.sleep(3); print(v, "render ok", flush=True); x = pg.evaluate(JS, v); print(v, "eval ok", flush=True)
        sm = difflib.SequenceMatcher(None, x['expJ'], x['gotJ'], autojunk=False); bad = []; nb = 0
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op != 'equal': nb += max(i2 - i1, j2 - j1); bad.append([op, x['exp'][max(0, i1 - 3):i2 + 3], x['got'][max(0, j1 - 3):j2 + 3]]) if len(bad) < 15 else None
        bj = set()
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op != 'equal': bj.update(x['expJ'][i1:i2]); bj.update(x['gotJ'][j1:j2])
        O = set(x['origJ']); fe = [j for j in x['expJ'] if j in O]; fl = [j for j in x['gotJ'] if j in O]; fo = x['origJ']
        pv = lambda L: {j: (L[i - 1] if i else None) for i, j in enumerate(L)}
        pE, pL, pO = pv(fe), pv(fl), pv(fo)
        scr = [j for j in fe if pO.get(j) == pE.get(j) and pL.get(j) != pE.get(j)]   # 原框讀得通、排版後讀不通
        dat = [j for j in fe if pO.get(j) != pE.get(j)]                              # 原框本身讀序就不通
        # 資料層的行號問題：本格的行在原框裡和同頁相鄰一行（行號 ±1）是同一直行（左右重疊過半、上下不重疊），或行號是 -1／0（null）→ 算資料層（判匡判字 行號）
        LN = x['LN']; LX = {}
        for j, (pi, ln, bb) in LN.items():
            k = (pi, ln); a0 = LX.get(k); LX[k] = [min(a0[0], bb[0]), max(a0[1], bb[0] + bb[2]), min(a0[2], bb[1]), max(a0[3], bb[1] + bb[3])] if a0 else [bb[0], bb[0] + bb[2], bb[1], bb[1] + bb[3]]
        def lnbad(j):
            q = LN.get(str(j)) or LN.get(j)
            if not q: return False
            pi, ln, _ = q
            if ln is None or ln <= 0: return True
            A = LX[(pi, ln)]
            for d in (-1, 1):
                B = LX.get((pi, ln + d))
                if not B: continue
                ov = min(A[1], B[1]) - max(A[0], B[0])
                if ov > .5 * min(A[1] - A[0], B[1] - B[0]) and (A[3] <= B[2] + 20 or B[3] <= A[2] + 20): return True
            return False
        # 框異常：本格或排版／資料的前一字，原框最長邊 > 1.6 字（一框框了兩字以上）→ 原框中心不可靠，「原框讀得通」不成立 → 資料層（判框）
        SB = sorted(min(q[2][2], q[2][3]) for q in LN.values()); SO = SB[len(SB) // 2] if SB else 150
        def boxbad(j):
            q = LN.get(str(j)) or LN.get(j)
            return bool(q) and max(q[2][2], q[2][3]) > 1.6 * SO
        def nbbad(j): return any(k is not None and (lnbad(k) or boxbad(k)) for k in (j, pL.get(j), pE.get(j)))   # 連帶到前一字：前一字行號 null／框異常
        lnj = [j for j in scr if lnbad(j) or nbbad(j)]; scr = [j for j in scr if j not in set(lnj)]; dat = dat + lnj
        # 連帶：同一段（前後 3 字內）已有資料層讀序錯，或兩邊都是還沒讀的〔圖內字〕佔位（彼此沒有順序可言）→ 歸資料層
        CH = {}; ii = 0
        for j in x['expJ']: CH[j] = x['chs'][ii]; ii += 1
        DS = set(dat); posE = {j: i for i, j in enumerate(fe)}
        def tie(j):
            i = posE.get(j)
            if i is None: return False
            if any(fe[k] in DS for k in range(max(0, i - 6), min(len(fe), i + 7))): return True
            pj = pE.get(j); return str(CH.get(j, '')).startswith('〔圖內字') or (pj is not None and str(CH.get(pj, '')).startswith('〔圖內字'))
        tj = [j for j in scr if tie(j)]; scr = [j for j in scr if j not in set(tj)]; dat = dat + tj
        bj = set(scr); oj = set()
        nscr = len(scr); ndat = len(dat); nln = len(lnj)
        r = {'資料層清單': [[j] + (x['INF'].get(str(j)) or x['INF'].get(j) or []) + ['原框讀序與資料讀序不同（前一字：資料 ' + str(CH.get(pE.get(j), '')) + '／原框 ' + str(CH.get(pO.get(j), '')) + '）'] for j in sorted(set(dat))], '字數': len(x['expJ']), '讀回不符字': nb, '畫面層': nscr, '其中行號問題（併入資料層）': nln, '資料層（原框也讀不通）': ndat, '畫面層j': sorted(bj - oj), '畫面層細節': [[j, CH.get(j), pE.get(j), CH.get(pE.get(j)), pL.get(j), CH.get(pL.get(j)), pO.get(j)] for j in sorted(bj)], '畫面層對照': [[x['exp'][x['expJ'].index(j)-5:x['expJ'].index(j)+5], x['got'][x['gotJ'].index(j)-5:x['gotJ'].index(j)+5]] for j in scr[:12] if j in x['gotJ']], '畫面層例': [x['exp'][max(0, x['expJ'].index(j) - 4):x['expJ'].index(j) + 4] for j in sorted(bj - oj)[:12] if j in x['expJ']], '字壓字': x['ov'], '畫兩次的字': x['twice'], '沒畫的字': x['missing'], '圖': x['figs'], '圖疊圖': x['figOv'], '例': bad[:15], '壓字例': x['ovx']}
        R[v] = r; print(v, {k: r[k] for k in ['字數', '讀回不符字', '畫面層', '資料層（原框也讀不通）', '字壓字', '畫兩次的字', '沒畫的字', '圖', '圖疊圖']}, flush=True)
    b.close()
srv.terminate()
tot = {}
for k, v in R.items():
    if isinstance(v, dict):
        for a in ['讀回不符字', '畫面層', '資料層（原框也讀不通）', '字壓字', '畫兩次的字', '沒畫的字', '圖疊圖']: tot[a] = tot.get(a, 0) + v[a]
R['合計'] = tot; R['頁面錯誤'] = errs[:5]; json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1); print('合計', json.dumps(tot, ensure_ascii=False), errs[:2])
