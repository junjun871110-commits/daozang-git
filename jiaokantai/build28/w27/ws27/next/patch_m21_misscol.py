# 28.0 m21（總監 12/01 21:40〈校字卡缺中華欄〉第二節）：校字卡有一本缺對應字時，那一欄照樣顯示。
# 根因：校字卡的欄由 EDSV(c)＝題目 eds＋有影像的本 決定；判匡判字出題時 eds 只列有字的本（例 233-180 只有宮、白），
#   中華沒有對應字就連欄都不出，Jun 看不到圖、無法自己確認「真的沒有」。
# 修：顯示層——
#   1. EDSV：題目有 eds 時，補上該卷逐字資料（PV8D[卷].eds＝宮內廳、白雲觀、中華）的每一本，缺的本也出欄。
#   2. 缺的那一欄（c.v[本] 沒有資料）：用逐字資料找本題字的對齊位置（以有 seq 的本為錨），往前、往後找這本最近的字，
#      裁出前一字到後一字之間，紅框畫在應該出現的位置，欄下標「X無此字」；判匡判字給了 window.M21LIST[題號][本]（cat a/b/c、p、b、note）就以它為準：
#      a＝依它給的位置畫、標「X無此字（看圖確認：…）」；b＝不畫、標「對齊待修（判匡判字修資料中）」；c＝標「缺頁」。
#   3. 對齊資料其實有這本的字（題目沒列）：畫那個字的框，標「X此處對齊到「字」（題目沒列這本，判匡判字查核中）」。
#   不動題目資料、不動答案、不動存檔。
import sys, os
D = sys.argv[1]
def rep(fn, a, b, mark):
    f = os.path.join(D, fn); s = open(f, encoding='utf-8').read()
    if mark in s: return
    assert s.count(a) == 1, (fn, a[:60], s.count(a)); s = s.replace(a, b); open(f, 'w', encoding='utf-8').write(s)

rep('index.html', 'const EDSV = c => [...new Set([...(c.eds || VORD),',
    'const EDSV = c => [...new Set([...(c.eds || VORD), ...(c.eds && window.M21EDS ? M21EDS(c) : []) /* M21MISS */,', 'M21MISS */,')
rep('index.html', '? window.CMPV.cell(c, v) : crop(r, v)}', '? window.CMPV.cell(c, v) + (window.M21LAB ? M21LAB(c, v) : "") /* M21LAB */ : crop(r, v)}', 'M21LAB */')
rep('index.html', 'const crop = (r, ev) => { if (!r) return `<div class="cimg empty">',
    'const crop = (r, ev) => { if ((!r || (!r.sp && !(r.p && Array.isArray(r.b))) || /^（無此字/.test(String(r.c || ""))) && c.eds && window.M21MISS) { const mm = M21MISS(c, ev); if (mm) return mm; } /* M21MISS2 */ if (!r) return `<div class="cimg empty">', 'M21MISS2 */')

f = os.path.join(D, 'comp4.js'); s = open(f, encoding='utf-8').read()
if 'M21MISS' not in s:
    s = s.rstrip('\n') + '\n' + r'''
/* M21MISS（28.0 m21，總監 12/01 21:40）：校字卡缺一本時照樣出欄：裁前一字到後一字、紅框標應出現的位置、欄下標「X無此字」 */
(function () {
  if (window.__M21) return; window.__M21 = 1;
  const css = document.createElement("style"); css.id = "m21miss";
  css.textContent = ".cimg.m21{position:relative;background-repeat:no-repeat}.cimg.m21 i.m21b{position:absolute;border:2px solid #dc2626;box-sizing:border-box;pointer-events:none}" +
    ".m21lab{font-size:12px;color:#991b1b;margin:4px 0 0;line-height:1.4}.cimg.m21none{display:flex;align-items:center;justify-content:center;min-height:80px}";
  document.head.appendChild(css);
  const E = v => String(v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const BASE = ["宮內廳", "白雲觀", "中華"];
  /* 判匡判字 36.0（12/02 00:10 收件第二節 3）：(c) 缺頁 */
  window.M21LIST = Object.assign(window.M21LIST || {}, { "z240-N301": { "宮內廳": { cat: "c", note: "宮內廳官方影像缺拍（gnt-3643-0011 與 0012 之間），不補" } } });
  window.M21EDS = c => { const R = (window.PV8D || {})[c.vol]; return R ? R.eds.filter(e => BASE.includes(e)) : []; };
  /* 找位置：以有 seq 的本為錨，找對齊欄 j，往前往後找缺的本最近的字 */
  window.M21POS = (c, ev) => { const R = (window.PV8D || {})[c.vol]; if (!R) return null; const km = R.eds.indexOf(ev); if (km < 0) return null;
    for (const ea of R.eds) { const r = (c.v || {})[ea]; if (!r || !r.p || r.seq == null) continue; const ka = R.eds.indexOf(ea), pi = (R.pages[ea] || []).indexOf(r.p); if (pi < 0) continue;
      const x = R.T[ea].findIndex(t => t[0] === pi && t[9] === r.seq); if (x < 0) continue; const j = R.C.findIndex(cc => cc[ka] === x); if (j < 0) continue;
      const tk = i => { const t = R.T[ev][i]; return { p: R.pages[ev][t[0]], b: [t[1], t[2], t[3], t[4]], z: t[5] }; };
      if (R.C[j][km] >= 0) return { have: tk(R.C[j][km]), anchor: ea };
      let a = j - 1; while (a >= 0 && R.C[a][km] < 0) a--; let b = j + 1; while (b < R.C.length && R.C[b][km] < 0) b++;
      return { P: a >= 0 ? tk(R.C[a][km]) : null, N: b < R.C.length ? tk(R.C[b][km]) : null, anchor: ea }; }
    return null; };
  /* 應出現的位置：前後字同頁同一直行＝兩字之間；否則＝前一字下方（沒有前一字＝後一字上方），大小同前（後）字 */
  const guess = (P, N) => { if (P && N && P.p === N.p) { const ov = Math.min(P.b[0] + P.b[2], N.b[0] + N.b[2]) - Math.max(P.b[0], N.b[0]);
      if (ov > Math.min(P.b[2], N.b[2]) * .3 && N.b[1] > P.b[1]) { const y = P.b[1] + P.b[3], h = Math.max(N.b[1] - y, Math.round(P.b[3] * .4)); return { p: P.p, b: [Math.min(P.b[0], N.b[0]), y, Math.max(P.b[2], N.b[2]), h], reg: [P.b, N.b] }; } }
    if (P) return { p: P.p, b: [P.b[0], P.b[1] + P.b[3] + 2, P.b[2], P.b[3]], reg: [P.b].concat(N && N.p === P.p ? [N.b] : []) };
    if (N) return { p: N.p, b: [N.b[0], Math.max(0, N.b[1] - N.b[3] - 2), N.b[2], N.b[3]], reg: [N.b] }; return null; };
  const img = (pid, box, regs, lab) => { const p = (typeof PG !== "undefined" && PG[pid]); if (!p) return null;
    const R = regs.concat([box]), x0 = Math.min(...R.map(r => r[0])), y0 = Math.min(...R.map(r => r[1])), x1 = Math.max(...R.map(r => r[0] + r[2])), y1 = Math.max(...R.map(r => r[1] + r[3]));
    const u = Math.max(40, ...R.map(r => r[3])), pad = Math.round(u * .3), X = Math.max(0, x0 - pad), Y = Math.max(0, y0 - pad), w = Math.min(p.W, x1 + pad) - X, hh = Math.min(p.H, y1 + pad) - Y;
    const s = Math.min(220 / hh, 200 / w);
    return `<div class="cimg m21" data-m21="${E(pid)}" style="width:${Math.round(w * s)}px;height:${Math.round(hh * s)}px;background-image:url('${E(DZI.page(p).best)}');background-size:${Math.round(p.W * s)}px ${Math.round(p.H * s)}px;background-position:${-Math.round(X * s)}px ${-Math.round(Y * s)}px" role="img" aria-label="${E(lab)}">` +
      `<i class="m21b" style="left:${Math.round((box[0] - X) * s) - 2}px;top:${Math.round((box[1] - Y) * s) - 2}px;width:${Math.round(box[2] * s) + 4}px;height:${Math.round(box[3] * s) + 4}px"></i></div>`; };
  /* 可縮放影像那條路（COLLIMG，11/22 藍虛線相對位置）：欄下也標「X無此字」 */
  window.M21LAB = (c, ev) => { const r = (c.v || {})[ev]; if (!r || !/^（無此字/.test(String(r.c || ""))) return ""; const t = String(r.n || r.j || "");
    return ev === "中華" && /版心/.test(t) && !/^.{0,6}此處沒有對應字/.test(t) ? `<p class="m21lab">${E(ev)}不印版心</p>` : `<p class="m21lab">${E(ev)}無此字${t ? "（" + E(t.length > 80 ? t.slice(0, 80) + "…" : t) + "）" : ""}</p>`; };
  window.M21MISS = (c, ev) => { const L = ((window.M21LIST || {})[c.id] || {})[ev], rv = (c.v || {})[ev], rz = rv && rv.c ? String(rv.c) : "";
    if (L && L.cat === "c") return `<div class="cimg empty m21none">（缺頁）</div><p class="m21lab">${E(ev)}缺頁${L.note ? "：" + E(L.note) : ""}</p>`;
    if (L && L.cat === "b") return `<div class="cimg empty m21none">（對齊待修）</div><p class="m21lab">${E(ev)}對齊待修（判匡判字修資料中）</p>`;
    if (L && L.cat === "a" && L.p && L.b) { const h = img(L.p, L.b, L.reg || [], ev + "無此字"); if (h) return h + `<p class="m21lab">${E(ev)}無此字${L.note ? "（" + E(L.note) + "）" : ""}</p>`; }
    const rv0 = (c.v || {})[ev], nt0 = window.NOIMG ? String(NOIMG(c, ev) || "") : "", note = nt0 && nt0 !== "這本找不到同一處" ? nt0 : "";
    if (rv0 && /^（無此字/.test(String(rv0.c || "")) && rv0.p && Array.isArray(rv0.b)) { const h = img(rv0.p, rv0.b, [], ev + "無此字"); if (h) return h + `<p class="m21lab">${E(ev)}無此字${rv0.n ? "（" + E(String(rv0.n).replace(/^.{0,4}此處沒有對應字（?/, "").replace(/）$/, "")) + "）" : ""}（紅框＝應出現的位置）</p>`; }
    if (ev === "中華" && /版心/.test(note)) return `<div class="cimg empty m21none">（${E(note)}）</div><p class="m21lab">${E(ev)}不印版心</p>`;
    if (/缺拍|缺頁/.test(note)) return `<div class="cimg empty m21none">（${E(note)}）</div><p class="m21lab">${E(ev)}缺頁</p>`;
    const q = M21POS(c, ev); if (!q) { const t = window.NOIMG ? NOIMG(c, ev) : ""; return `<div class="cimg empty m21none">（${E(t && t !== "這本找不到同一處" ? t : "逐字資料找不到這一處")}）</div><p class="m21lab">${note ? E(note) : E(ev) + "無此字？（逐字資料對不上本題位置）"}</p>`; }
    if (q.have) { const h = img(q.have.p, q.have.b, [], ev); return h ? h + `<p class="m21lab">${E(ev)}此處對齊到「${E(q.have.z)}」（題目沒列這本）</p>` : null; }
    const g = guess(q.P, q.N); if (!g) return `<div class="cimg empty m21none">（找不到前後字）</div><p class="m21lab">${E(ev)}無此字（找不到前後字）</p>`;
    const h = img(g.p, g.b, g.reg, ev + "無此字"); return h ? h + `<p class="m21lab">${note ? E(note) : E(ev) + "無此字" + (rz ? "「" + E(rz) + "」" : "")}（紅框＝依前後字推估應出現的位置）</p>` : null; };
})();
'''
    open(f, 'w', encoding='utf-8').write(s)
print('m21 ok')
