# 27.0 m11：圖內字＋他本補的格，在圖上畫出他本補的字（淡綠底，樣式同正文他本補）
# 背景：判匡判字 35.0 看圖定案，卷234 gnt-3639-0015 序216「令」屬符圖 g26（圖內小字），圖不縮、定本不改；
#   宮內廳該格標記含 b（他本補），字＝他本補的字（依白雲觀）。舊畫面：defItems 遇到被圖蓋住的格（FPn.cover）一律不畫，只收進圖記號 → 看不到。
# 改法（通則）：被圖蓋住、且宮內廳標記含 b 的格，另畫一格疊在圖上（類別 tb＋ftb，字級同正文他本補的大字）：
#   ①defItems：這種格另收一份（ftb），放在整卷項目最後（DOM 排在圖後面＝畫在圖上層）；圖記號照舊（data-cov、文字檔不變）。
#   ②typeset：ftb 不算正文（不進字身、行距、行格、頁首的統計，不佔字格、不推擠別的字）；位置＝原框中心＋所在頁的圖同一個上下位移（跟著圖走），框＝一個大字身。
#   ③scrollExtent：ftb 不算頁的範圍（頁的大小、位置不變）。
#   ④CSS：.c.ftb 疊在圖上（z-index 3）；淡綠底由 m10 的 #pv10:not(.no-tb) .c.tb 規則提供。
import sys, os
D = sys.argv[1]; TAG = 'M11FTB'
f = os.path.join(D, 'pv10.js'); s = open(f, encoding='utf-8').read()
if TAG in s: print('m11 已套 pv10.js')
else:
    P = [
     ('        else if (FPn.cover.has(j)) return;   // v16：圖內字不另排（只在圖的記號裡）',
      '        else if (FPn.cover.has(j)) { if (/b/.test(g[7] || "")) FTB.push({ p: last.p, b: lv.b, z: mm.ch, st: lv.rr ? 1 : (mm.diff ? 0 : mm.st), cls: (lv.rr ? cls.concat(["rr"]) : cls).concat(["tb", "ftb"]), j, sel, tb: true, ftb: true, rr: lv.rr }); return; }   // v16：圖內字不另排（只在圖的記號裡）；M11FTB 27.0：圖內字＋他本補 → 另畫在圖上'),
     ('  function defItems(Z, want, sel) { const R = Z.R, pg = R.d.pages["宮內廳"], out = []; let last = null, k = 0;',
      '  function defItems(Z, want, sel) { const R = Z.R, pg = R.d.pages["宮內廳"], out = [], FTB = []; let last = null, k = 0;   /* M11FTB */'),
     ('    const txt = it => !it.img && !it.fig && !it.dot, blk = it => (it.img || it.fig) && !it.dot;',
      '    const txt = it => !it.img && !it.fig && !it.dot && !it.ftb, blk = it => (it.img || it.fig) && !it.dot;   /* M11FTB：圖上的他本補不算正文 */'),
     ('    pages.forEach((P0, pid) => { const dy = Tg - T0of.get(pid); P0.B = P0.B.map(',
      '    items.forEach(it => { if (!it.ftb) return; let dy = Tg - T0of.get(it.p); if (!isFinite(dy)) dy = 0; const cx = it.b[0] + it.b[2] / 2, cy = it.b[1] + it.b[3] / 2 + dy; out.set(it, [cx - S / 2, cy - S / 2, S, S]); });   /* M11FTB：跟著圖同一個上下位移，原框中心、一個大字身 */\n'
      '    pages.forEach((P0, pid) => { const dy = Tg - T0of.get(pid); P0.B = P0.B.map('),
     ('    items.forEach(it => { if (it.dot) return; const b = it.b; let m = M.get(it.p);',
      '    items.forEach(it => { if (it.dot || it.ftb) return; const b = it.b; let m = M.get(it.p);   /* M11FTB：圖上的他本補不改頁範圍 */'),
    ]
    for a, b in P: assert s.count(a) == 1, (a[:90], s.count(a)); s = s.replace(a, b)
    # defItems 結尾：FTB 接在最後（畫在圖上層）
    i = s.index('  function defItems(Z, want, sel) {'); e = s.index('\n    return out; }', i)
    seg = s[i:e]; assert 'FTB.push' in seg
    s = s[:e] + '\n    out.push(...FTB);   /* M11FTB：放最後，DOM 在圖後面 */' + s[e:]
    open(f, 'w', encoding='utf-8').write(s); print('m11 ok pv10.js')
c = os.path.join(D, 'pv10.css'); t = open(c, encoding='utf-8').read()
if TAG in t: print('m11 已套 pv10.css')
else:
    assert 'M10TB end' in t, '要先套 m10'
    t += '/* M11FTB 27.0：圖內字＋他本補疊在圖上層 */\n.fpg .c.ftb{z-index:3}\n'
    open(c, 'w', encoding='utf-8').write(t); print('m11 ok pv10.css')
