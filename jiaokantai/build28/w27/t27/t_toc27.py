# 27.0 m12 目錄欄改版驗收：t_toc27.py <站台> <埠> <輸出.json> <基準 toc_dump_cb90.json>
# 1 條數／順序／層級／確認與否＝s_cb90；2 圓點色（三層色、未確認空心）；3 目錄欄與定本窗圓點一致；4 點目錄跳到對的位置（每卷 ≥3 條、含三層）；
# v02（12/01 15:10 總監驗收）：「目前位置」框色＝目錄欄框色和定本窗框色相同（淺色、深色都測；舊判準只比 --accent，抓不到兩邊不同）。
# 5 換句（↓ 逐句、點定本字）目前位置跟著換（目錄欄整列＋藍框、定本窗藍框，各只有一個）；6 樹線幾何（直線不穿過下一組、連續、橫線接點）；
# 7 拿掉的東西不見；8 改層級按鈕切換、改一條→存雲端→↶ 復原→重整；9 深色模式色與對比。印「合計 {...}」。
import sys, json, time, random; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out, basef = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]; BASE = json.load(open(basef))
DATA = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else None   # m13：給目錄資料 v02 → 已核條目的條數、順序、層級和資料比；候選和 s_cb90 比
VOLS = ['卷232', '卷233', '卷234', '卷235', '卷236', '卷237', '卷238', '卷239', '卷240']
KNOWN = "Cannot read properties of null (reading 'dataset')"   # s_cb90 開頁就有（既有，非本次）
LIGHT = {0: 'rgb(83, 74, 183)', 1: 'rgb(29, 158, 117)', 2: 'rgb(216, 90, 48)'}; RING_P = 'rgb(31, 111, 235)'
srv = h.serve(site, port); R = {'卷': {}}; errs = []; tot = {}
def add(k, n): tot[k] = tot.get(k, 0) + n
GO = "([v, s]) => { P().view = 'text'; P().pvVol = v; P().pv8s = P().pv8s || {}; if (s != null) P().pv8s[v] = s; P().pv8sel = null; P().pv12z = {def: 1}; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }"
LIST = """() => [...document.querySelectorAll('.pv10toc li.n27')].map(li => { const b = li.querySelector(':scope>.row>button[data-a="pv10t"]'), d = li.querySelector(':scope>.row>.tdl');
  return [+b.dataset.c, b.textContent.trim(), (li.className.match(/lv(\\d)/) || [])[1] | 0, d.classList.contains('cand') ? 0 : 1]; })"""
COL = """() => { const cs = getComputedStyle(document.documentElement), V = n => cs.getPropertyValue(n).trim(), nav = document.querySelector('.pv10toc'), ncs = getComputedStyle(nav);
  const probe = c => { const e = document.createElement('i'); e.style.color = c; document.body.append(e); const r = getComputedStyle(e).color; e.remove(); return r; };
  const exp = [0, 1, 2].map(n => probe(V('--toc' + n))), panel = ncs.backgroundColor, bad = [];
  document.querySelectorAll('.pv10toc li.n27').forEach(li => { const lv = (li.className.match(/lv(\\d)/) || [])[1] | 0, d = li.querySelector(':scope>.row>.tdl'), s = getComputedStyle(d), cand = d.classList.contains('cand');
    if (!cand && s.backgroundColor !== exp[lv]) bad.push(['實心色', li.textContent.slice(0, 12), s.backgroundColor, exp[lv]]);
    if (cand && (s.backgroundColor !== panel || !s.boxShadow.includes(exp[lv]) || !s.boxShadow.includes('inset'))) bad.push(['空心', li.textContent.slice(0, 12), s.backgroundColor, s.boxShadow]);
    if (d.getBoundingClientRect().width < 8) bad.push(['點太小', li.textContent.slice(0, 12)]); });
  const txt = [...document.querySelectorAll('.pv10toc .row>button')].filter(b => getComputedStyle(b).color !== probe(V('--ink'))).length;
  const line = getComputedStyle(document.querySelector('.pv10toc .t27v')).borderLeftColor;
  return { exp, panel, ink: probe(V('--ink')), line, bad, txt, navBg: ncs.backgroundColor, panelVar: probe(V('--panel')) }; }"""
DEF = """() => { __PV14.fillAll(); return [...document.querySelectorAll('.pv10full .tdot')].map(d => { const s = getComputedStyle(d); return [d.dataset.l + '|' + d.dataset.t, d.dataset.t, (d.className.match(/lv(\\d)/) || [])[1] | 0, s.boxShadow.includes('inset') ? 0 : 1, s.backgroundColor, s.boxShadow, s.color]; }); }"""
CUR = """() => { __PV14.fillAll(); const rows = [...document.querySelectorAll('.pv10toc .row.cur')], nav = document.querySelector('.pv10toc'), nr = nav.getBoundingClientRect(), hh = nav.querySelector('h3').getBoundingClientRect().bottom;
  const ring = [...document.querySelectorAll('.pv10full .tdot')].filter(d => getComputedStyle(d).boxShadow.includes('""" + RING_P + """')).map(d => d.dataset.l + '|' + d.dataset.t);
  const r0 = rows[0], cs = r0 ? getComputedStyle(r0) : null, dcs = r0 ? getComputedStyle(r0.querySelector('.tdl')) : null, acc = (() => { const e = document.createElement('i'); e.style.color = getComputedStyle(document.documentElement).getPropertyValue('--accent'); document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
  const bgv = (() => { const e = document.createElement('i'); e.style.color = getComputedStyle(document.documentElement).getPropertyValue('--accent-bg'); document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; })();
  const rr = r0 ? r0.getBoundingClientRect() : null;
  const lastRgb = t => { const m = (t || '').match(/rgba?\\([^)]*\\)/g) || []; return m.length ? m[m.length - 1] : null; };
  const tocRing = dcs ? lastRgb(dcs.boxShadow) : null, dd = [...document.querySelectorAll('.pv10full .tdot')].map(d => getComputedStyle(d).boxShadow).filter(b => b.includes('3.5px')), defRingC = dd.length ? lastRgb(dd[0]) : null;
  return { n: rows.length, c: r0 ? +r0.dataset.c : null, bg: cs ? cs.backgroundColor === bgv : false, ring: !!(tocRing && (!dd.length || tocRing === defRingC)), tocRing, defRingC, panelC: getComputedStyle(nav).backgroundColor, aria: r0 ? r0.getAttribute('aria-current') : null,
    vis: rr ? (rr.top >= hh - 1 && rr.bottom <= nr.bottom + 1) : false, defRing: ring, s: P().pv8s[P().pvVol], sel: P().pv8sel ? P().pv8sel.c : -1 }; }"""
EXPC = """(v) => { const Rr = __PV8.prep(v), s = P().pv8s[v], S = Rr.S[s], sel = P().pv8sel && P().pv8sel.vol === v && Rr.sOf[P().pv8sel.c] === s ? P().pv8sel.c : -1, c = sel >= 0 ? sel : S[0];
  const cols = [...document.querySelectorAll('.pv10toc .row')].map(r => +r.dataset.c).sort((a, b) => a - b); let cur = null; cols.forEach(x => { if (x <= c) cur = x; }); return { cur, c, nS: Rr.S.length }; }"""
KEYS = "() => Object.fromEntries([...document.querySelectorAll('.pv10toc .row')].map(r => [r.dataset.c, r.dataset.l + '|' + r.querySelector('button[data-a=\"pv10t\"]').textContent]))"
GEO = """() => { const bad = [], nav = document.querySelector('.pv10toc'); let groups = 0; const B = e => e.getBoundingClientRect();
  const dc = li => { const r = B(li.querySelector(':scope>.row>.tdl')); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const seg = e => { if (!e) return null; const r = B(e), s = getComputedStyle(e); if (s.display === 'none' || r.height < .5) return null; return [r.left, r.top, r.bottom]; };
  function chk(ul, lineX, startY, root) { const lis = [...ul.children].filter(x => x.matches('li.n27')); if (!lis.length) return; groups++;
    const S = lis.map(li => seg(li.querySelector(':scope>.t27v'))).filter(Boolean); if (!root) { const d = seg(ul.parentElement.querySelector(':scope>.row>.t27d')); if (d) S.unshift(d); else bad.push(['缺下線', ul.parentElement.textContent.slice(0, 10)]); }
    S.sort((a, b) => a[1] - b[1]); S.forEach(s => { if (Math.abs(s[0] - lineX) > 1.01) bad.push(['線歪', s[0], lineX]); });
    const last = dc(lis[lis.length - 1])[1], first = root ? dc(lis[0])[1] : startY;
    if (S.length) { const top = S[0][1], bot = Math.max(...S.map(s => s[2]));
      if (Math.abs(top - first) > 1.5) bad.push(['線頭', ul.parentElement.textContent.slice(0, 10), top, first]);
      if (Math.abs(bot - last) > 1.5) bad.push(['線尾（穿過或沒到最後一條）', (lis[lis.length - 1].textContent || '').slice(0, 10), bot, last]);
      for (let i = 1; i < S.length; i++) if (S[i][1] - S[i - 1][2] > 1) bad.push(['線斷', i]);
      if (!root) { const nx = ul.parentElement.nextElementSibling; if (nx) { const nr = B(nx.querySelector(':scope>.row')); if (bot > nr.top + .5) bad.push(['穿過下一組', (nx.textContent || '').slice(0, 10), bot, nr.top]); } } }
    else if (lis.length > 1 || !root) bad.push(['沒線', lis.length]);
    lis.forEach(li => { const [cx, cy] = dc(li), on0 = li.classList.contains('on0');
      if (on0) { if (Math.abs(cx - lineX) > 1.01) bad.push(['點不在主線', li.textContent.slice(0, 10)]); }
      else { const hz = li.querySelector(':scope>.t27h'), r = B(hz), bw = parseFloat(getComputedStyle(hz).borderTopWidth); if (!(bw > 0) || Math.abs(r.top - (cy - .5)) > 1.5 || Math.abs(r.left - lineX) > 1.01 || Math.abs(r.right - (cx - 4.5)) > 1.6) bad.push(['橫線', li.textContent.slice(0, 10), r.top, cy, r.left, lineX, r.right, cx]); }
      const k = li.querySelector(':scope>ul'); if (k) { const d = B(li.querySelector(':scope>.row>.t27d')); if (Math.abs(d.left - cx) > 1.01 || Math.abs(d.top - cy) > 1.5) bad.push(['下線位置', li.textContent.slice(0, 10)]); chk(k, cx, cy, false); } }); }
  const root = nav.querySelector('ul.t27r'), f = root.querySelector(':scope>li.n27'); if (!f) return { groups, bad: ['沒有目錄'] };
  const lx = f.classList.contains('on0') ? dc(f)[0] : B(f.querySelector(':scope>.t27v')).left; chk(root, lx, null, true); return { groups, bad: bad.slice(0, 12), nbad: bad.length }; }"""
GONE = """() => { const nav = document.querySelector('.pv10toc'), t = nav.textContent;
  return { leg: !!nav.querySelector('.pv16leg'), pill: !!nav.querySelector('.pv17t3'), dec: !!nav.querySelector('.c6dec.done'), tcand: !!nav.querySelector('.tcand'),
    txt: ['【個人推論】', '三層目錄', '已決定', '第一層（卷）', '紅點', '空心點'].filter(w => t.includes(w)), tlvVis: [...nav.querySelectorAll('.tlv')].filter(e => e.getBoundingClientRect().width > 0).length,
    title: (nav.querySelector('h3 .t27ttl') || {}).textContent || '', btn: (nav.querySelector('.pv27lvb') || {}).textContent || '',
    btnRight: (() => { const b = nav.querySelector('.pv27lvb'), n = nav.getBoundingClientRect(); return b ? n.right - b.getBoundingClientRect().right : -1; })() }; }"""
def lum(c):
    import re; v = [int(x) / 255 for x in re.findall(r'\d+', c)[:3]]; v = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in v]; return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]
def cr(a, b): A, B_ = lum(a), lum(b); return (max(A, B_) + .05) / (min(A, B_) + .05)
random.seed(27)
with h.sync_playwright() as p:
    b = h.browser(p)
    # ===== 淺色 =====
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, color_scheme='light'); ctx.add_init_script(h.FAKE); ctx.add_init_script("document.documentElement.dataset.theme='light'")
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    for v in VOLS:
        r = {}; pg.evaluate(GO, [v, 0]); time.sleep(1.5)
        L = pg.evaluate(LIST); BL = BASE[v]
        r['條數'] = [len(L), len(BL)]; r['確認條數'] = sum(x[3] for x in L)
        if DATA is None: r['和s_cb90不同'] = sum(1 for a, c in zip(L, BL) if a != c) + abs(len(L) - len(BL)); add('和s_cb90不同', r['和s_cb90不同'])
        else:
            conf = [[x[1], x[2]] for x in L if x[3]]; exp = [[t['t'].strip(), t['lv']] for t in DATA if t['卷'] == v]
            r['已核和資料不同'] = sum(1 for a, c in zip(conf, exp) if a != c) + abs(len(conf) - len(exp)); add('已核和資料不同', r['已核和資料不同'])
            ca, cb = [[x[0], x[1], x[2]] for x in L if not x[3]], [[x[0], x[1], x[2]] for x in BL if not x[3]]
            r['候選和s_cb90不同'] = sum(1 for a, c in zip(ca, cb) if a != c) + abs(len(ca) - len(cb)); add('候選和s_cb90不同', r['候選和s_cb90不同'])
            r['順序和s_cb90不同'] = int([x[0] for x in L] != [x[0] for x in BL]); add('順序和s_cb90不同', r['順序和s_cb90不同'])
            r['和s_cb90畫面層級不同（說明）'] = sum(1 for a, c in zip(L, BL) if a[0] == c[0] and a[2] != c[2]); add('和s_cb90畫面層級不同（說明）', r['和s_cb90畫面層級不同（說明）'])
        add('條數', len(L)); add('確認條數', r['確認條數'])
        C = pg.evaluate(COL); r['色錯'] = len(C['bad']) + sum(1 for n in range(3) if C['exp'][n] != LIGHT[n]); r['色例'] = C['bad'][:3]; add('圓點色錯', r['色錯'])
        r['字色不是--ink'] = C['txt']; add('字色錯', C['txt']); r['底不是--panel'] = int(C['navBg'] != C['panelVar']); add('底色錯', r['底不是--panel'])
        DT = pg.evaluate(DEF); TB = BASE[v + '_tdot']; KM = pg.evaluate(KEYS); byc = {KM[str(x[0])]: x for x in L}
        bad = []
        if ([[x[1], x[2]] for x in DT] if DATA is None else [x[1] for x in DT]) != ([[x[0], x[1]] for x in TB] if DATA is None else [x[0] for x in TB]): bad.append('定本窗圓點順序（＋層級）和 s_cb90 不同')
        for d in DT:
            t = byc.get(d[0])
            if not t: bad.append(['定本窗點找不到目錄條', d[:2]]); continue
            if d[2] != t[2] or d[3] != t[3]: bad.append(['層級／空心不一致', d[:4], t])
            if d[3] and d[4] != LIGHT[d[2]]: bad.append(['定本窗實心色', d[1], d[4]])
            if not d[3] and (d[4] != 'rgb(255, 255, 255)' or LIGHT[d[2]] not in d[5]): bad.append(['定本窗空心', d[1], d[4], d[5]])
        r['目錄欄與定本窗不一致'] = len(bad); r['不一致例'] = bad[:3]; add('目錄欄與定本窗不一致', len(bad)); add('定本窗圓點', len(DT))
        G = pg.evaluate(GEO); r['線組'] = G['groups']; r['線錯'] = G.get('nbad', len(G['bad'])); r['線錯例'] = G['bad'][:3]; add('線組', G['groups']); add('線錯', r['線錯'])
        Gn = pg.evaluate(GONE); r['拿掉'] = Gn; nb = int(Gn['leg']) + int(Gn['pill']) + int(Gn['dec']) + int(Gn['tcand']) + len(Gn['txt']) + Gn['tlvVis'] + int(Gn['title'] != v + ' 目錄') + int(Gn['btn'] != '改層級') + int(not (0 <= Gn['btnRight'] < 20))
        r['拿掉的還在'] = nb; add('拿掉的還在', nb)
        # 點目錄：第一、二、三層各至少一條（沒有第三層的卷多點一條第二層），外加隨機 2 條
        picks = []
        for lv in (0, 1, 2):
            c = [x for x in L if x[2] == lv]
            if c: picks.append(c[len(c) // 2] if lv else c[0])
        rest = [x for x in L if x not in picks]; random.shuffle(rest); picks += rest[:max(2, 5 - len(picks))]
        cb = []
        for t in picks:
            pg.evaluate("(c) => document.querySelector(`.pv10toc .row>button[data-c=\"${c}\"]`).click()", t[0]); time.sleep(.6)
            q = pg.evaluate("""([v, c]) => { const Rr = __PV8.prep(v), fu = document.querySelector('.pv10full'), fr = fu.getBoundingClientRect();
              const el = fu.querySelector(`.c[data-c="${c}"]`) || fu.querySelector(`[data-c="${c}"]`), r = el ? el.getBoundingClientRect() : null;
              return { s: P().pv8s[v], exp: Rr.sOf[c], sel: P().pv8sel && P().pv8sel.c, vis: r ? (r.left >= fr.left - 1 && r.right <= fr.right + 1) : false, has: !!el }; }""", [v, t[0]])
            k = pg.evaluate(CUR)
            ok = q['s'] == q['exp'] and q['sel'] == t[0] and q['vis'] and k['n'] == 1 and k['c'] == t[0] and k['bg'] and k['ring'] and k['aria'] == 'location' and k['vis'] and k['defRing'] == [KM[str(t[0])]]
            if not ok: cb.append([t[1], t[2], q, k])
        r['點目錄'] = len(picks); r['點目錄錯'] = len(cb); r['點目錄錯例'] = cb[:2]; add('點目錄', len(picks)); add('點目錄錯', len(cb)); add('點目錄含三層', len({t[2] for t in picks}))
        # 換句：從第 0 句按 ↓（卷237 全部句，其他卷前 30 句），再隨機點 5 個定本字
        pg.evaluate(GO, [v, 0]); time.sleep(1.2); pg.evaluate("() => document.activeElement && document.activeElement.blur()"); nS = pg.evaluate(EXPC, v)['nS']; steps = nS - 1 if v == '卷237' else min(30, nS - 1); sb = []; nchk = 0
        for i in range(steps + 1):
            if i: pg.keyboard.press('ArrowDown'); time.sleep(.12)
            e = pg.evaluate(EXPC, v); k = pg.evaluate(CUR); nchk += 1
            want = [KM[str(e['cur'])]] if e['cur'] is not None else []
            if not (k['n'] == len(want) and (not want or (k['c'] == e['cur'] and k['ring'] and k['bg'] and k['vis'])) and k['defRing'] == want): sb.append([i, e, k])
        cols = pg.evaluate("() => [...document.querySelectorAll('.pv10full .c.f[data-c]')].map(e => +e.dataset.c)"); random.shuffle(cols)
        for c in cols[:5]:
            pg.evaluate("(c) => { const e = document.querySelector(`.pv10full .c.f[data-c=\"${c}\"]`); e.scrollIntoView({inline: 'center', block: 'nearest'}); e.click(); }", c); time.sleep(.4)
            e = pg.evaluate(EXPC, v); k = pg.evaluate(CUR); nchk += 1; want = [KM[str(e['cur'])]] if e['cur'] is not None else []
            if not (e['c'] == c and k['n'] == len(want) and (not want or (k['c'] == e['cur'] and k['ring'])) and k['defRing'] == want): sb.append(['點字', c, e, k])
        r['換句檢查'] = nchk; r['換句錯'] = len(sb); r['換句錯例'] = sb[:2]; add('換句檢查', nchk); add('換句錯', len(sb))
        R['卷'][v] = r; print(v, {k: r.get(k) for k in ['條數', '和s_cb90不同', '已核和資料不同', '候選和s_cb90不同', '和s_cb90畫面層級不同（說明）', '色錯', '目錄欄與定本窗不一致', '線組', '線錯', '拿掉的還在', '點目錄錯', '換句檢查', '換句錯']}, flush=True)
    # ===== 改層級（卷237）=====
    v = '卷237'; pg.evaluate(GO, [v, 0]); time.sleep(1.5); M = {}
    vis = lambda: pg.evaluate("() => [...document.querySelectorAll('.pv10toc .tlv')].filter(e => e.getBoundingClientRect().width > 0).length")
    M['預設看得到控制'] = vis()
    pg.click('.pv27lvb'); time.sleep(.3); n_all = pg.evaluate("() => document.querySelectorAll('.pv10toc li.n27').length")
    M['按下後看得到控制'] = [vis(), n_all]; M['按鈕'] = pg.evaluate("() => [document.querySelector('.pv27lvb').textContent, document.querySelector('.pv27lvb').getAttribute('aria-pressed')]")
    TL = 2 if DATA is None else 1; SRC = 'ul.t27r>li.n27.lv1' if DATA is None else 'li.n27.lv2'   # m13：卷237 只有 1 條第二層 → 改拿一條已核第三層改成第二層再復原
    tgt = pg.evaluate("([src, tl]) => { const li = [...document.querySelectorAll('.pv10toc ' + src)].filter(l => !l.querySelector(':scope>ul') && !l.querySelector(':scope>.row>.tdl.cand'))[2]; return [+li.querySelector('.row').dataset.c, li.querySelector('.row>button').textContent, li.querySelector('.tl' + tl).dataset.k, (li.className.match(/lv(\\d)/) || [])[1] | 0]; }", [SRC, TL])
    log0 = pg.evaluate("() => JSON.stringify(D().log || [])"); n0 = pg.evaluate("() => (D().log || []).length")
    pg.evaluate("([k, tl]) => document.querySelector(`.pv10toc .tl${tl}[data-k=\"${k}\"]`).click()", [tgt[2], TL]); time.sleep(1.5)
    st = lambda: pg.evaluate("""(c) => { const row = document.querySelector(`.pv10toc .row[data-c="${c}"]`), li = row.closest('li.n27'), par = li.parentElement.closest('li.n27');
      const L = (D().log || []).filter(x => x.act === '目錄層級'); return { lv: (li.className.match(/lv(\\d)/) || [])[1] | 0, par: par ? par.querySelector(':scope>.row>button').textContent : null, dot: row.querySelector('.tdl').className,
        undo: !!row.querySelector('.tlu'), lvm: document.querySelector('.pv10toc').classList.contains('lvm'), n: (D().log || []).length, last: L[L.length - 1] || null, dirty: UI.S.dirty }; }""", tgt[0])
    a = st(); M['改後'] = a
    pg.evaluate("() => UI.cloud && UI.cloud.ev && UI.cloud.ev.flush && UI.cloud.ev.flush()"); time.sleep(4)
    M['雲端有事件'] = pg.evaluate("(k) => { let n = 0; for (let i = 0; i < localStorage.length; i++) { const x = localStorage.key(i); if (x.startsWith('fk:') && (localStorage.getItem(x) || '').includes(k)) n++; } return n; }", tgt[2])
    log1 = pg.evaluate("() => JSON.stringify(D().log || [])")
    pg.reload(); h.wait_ready(pg); time.sleep(1.5); pg.evaluate(GO, [v, 0]); time.sleep(1.5)
    M['重整後'] = st()
    pg.click('.pv27lvb'); time.sleep(.3); pg.evaluate("(k) => document.querySelector(`.pv10toc .tlu[data-k=\"${k}\"]`).click()", tgt[2]); time.sleep(1.5)
    u = st(); M['復原後'] = u; log2 = pg.evaluate("() => JSON.stringify(D().log || [])")
    pg.click('.pv27lvb'); time.sleep(.3); M['收起後看得到控制'] = vis()
    L0, L1, L2 = json.loads(log0), json.loads(log1), json.loads(log2)
    chk = {'預設不顯示': M['預設看得到控制'] == 0, '按下全顯示': M['按下後看得到控制'][0] == n_all and M['按鈕'] == ['✓ 完成', 'true'],
      '改層級': a['lv'] == TL and ((a['par'] is not None) if TL == 2 else (a['par'] is None)) and ('lv%d' % TL) in a['dot'] and a['lvm'] and a['undo'] and a['last'] and a['last']['lv'] == TL and a['n'] == n0 + 1,
      '存雲端': M['雲端有事件'] > 0, '重整後還在': M['重整後']['lv'] == TL,
      '只增不改': L1[:len(L0)] == L0 and L2[:len(L1)] == L1 and len(L2) == len(L1) + 1,
      '復原回原層級': u['lv'] == tgt[3] and u['last'] and u['last'].get('undo') is True and u['last']['lv'] == tgt[3] and ((u['par'] is not None) if tgt[3] == 2 else True), '收起': M['收起後看得到控制'] == 0}
    M['檢查'] = chk; R['改層級'] = M; add('改層級錯', sum(1 for x in chk.values() if not x)); print('改層級', chk, flush=True)
    ctx.close()
    # ===== 深色 =====
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, color_scheme='dark'); ctx.add_init_script(h.FAKE); ctx.add_init_script("document.documentElement.dataset.theme='dark'")
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1); DK = {}
    for v in ['卷232', '卷237', '卷240']:
        pg.evaluate(GO, [v, 3]); time.sleep(1.5); C = pg.evaluate(COL); G = pg.evaluate(GEO); k = pg.evaluate(CUR); DT = pg.evaluate(DEF); L = pg.evaluate(LIST); KM = pg.evaluate(KEYS); byc = {KM[str(x[0])]: x for x in L}
        incons = sum(1 for d in DT if d[0] in byc and (d[2] != byc[d[0]][2] or d[3] != byc[d[0]][3]))
        con = {'字對底': round(cr(C['ink'], C['panel']), 2), '線對底': round(cr(C['line'], C['panel']), 2), '點對底': [round(cr(x, C['panel']), 2) for x in C['exp']], '底是暗色': lum(C['panel']) < .05}
        bad = len(C['bad']) + C['txt'] + G.get('nbad', len(G['bad'])) + incons + int(con['字對底'] < 4.5) + int(con['線對底'] < 2) + sum(1 for x in con['點對底'] if x < 3) + int(not con['底是暗色']) + int(k['n'] != 1 or not k['ring'] or not k['bg']) + int(cr(k['tocRing'], k['panelC']) < 3 if k.get('tocRing') else 1)
        con['框對底'] = round(cr(k['tocRing'], k['panelC']), 2) if k.get('tocRing') else None; DK[v] = {'對比': con, '色錯': C['bad'][:3], '線錯': G['bad'][:3], '不一致': incons, '目前位置': k, '錯': bad}; add('深色錯', bad); print('深色', v, con, bad, flush=True)
    R['深色'] = DK; ctx.close(); b.close()
srv.terminate()
new_errs = [e for e in errs if KNOWN not in e]; R['頁面錯誤'] = errs[:6]; R['新頁面錯誤'] = new_errs[:6]; add('新頁面錯誤', len(new_errs)); tot['既有頁面錯誤（s_cb90 也有）'] = len(errs) - len(new_errs)
ERRK = ['和s_cb90不同', '已核和資料不同', '候選和s_cb90不同', '順序和s_cb90不同', '圓點色錯', '字色錯', '底色錯', '目錄欄與定本窗不一致', '線錯', '拿掉的還在', '點目錄錯', '換句錯', '改層級錯', '深色錯', '新頁面錯誤']
tot['錯合計'] = sum(tot.get(k, 0) for k in ERRK); R['合計'] = tot
json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1); print('合計', json.dumps(tot, ensure_ascii=False))
