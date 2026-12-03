/* ===== 道藏校勘台 預覽頁 v14（pv14.js v01，2026-11-27；Jun 12:07–12:13）=====
 * 1. 逐字讀「目前的框」：每一個定本字，照它所在那一頁的目前框（eff()：Jun 修過的優先，其次 Claude、程式）對位；
 *    對到一框（重疊率 ≥ 0.5、而且那一框只對到這一個字）→ 用那一框的位置與種類；
 *    拆、併、刪造成對不上 → 這個字標「未確認（框已改，待重讀）」，不猜字。整頁沒有 PAGES 影像的頁（只有縮圖）照定本檔的座標。
 * 2. 每個框的來源：Jun（舊台修過，或整頁按過已校完＝同意）、Claude 判框、程式框；整頁滑過顯示，可開小色角，可篩「只看 Jun 定案的框」。
 * 3. 示範資料不是最新（不是 rev3028）時，頂端提示按「放回示範資料」更新；不自動清 Jun 的預覽作答。
 * 4. 逐字點字 → 「修這個框」「這個字有問題」：都在清單產生一題「從逐字轉來」、排第一列（新的在上）並直接打開；答完可回逐字原句原字。
 */
(function () {
  if (typeof UI === "undefined") return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const H = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const EDS = ["宮內廳", "白雲觀", "中華"];

  /* ---------- 1. 逐字讀目前的框 ---------- */
  /* v16（第 4 項）：stamp 一次動作只算一次。根本原因之一：逐字每個字對位都呼叫 stamp()，每次都把整份修框表的鍵列一遍（卷233 一次切換約 1 萬次，CPU 降速 4 倍時約 0.2 秒） */
  let STC = null; const stamp = () => { if (STC !== null) return STC; Promise.resolve().then(() => { STC = null; }); return STC = (D().log || []).length + ":" + Object.keys(D().fix || {}).length + ":" + Object.keys(D().done || {}).length; };
  let ST = null, CACHE = new Map();
  const iou = (a, b) => { const x = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])), y = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1])), i = x * y; return i / (a[2] * a[3] + b[2] * b[3] - i || 1); };
  const cov = (a, b) => { const x = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])), y = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1])); return x * y / (a[2] * a[3] || 1); };
  function pageLive(R, e, pi) {
    const key = R.d.vol + "|" + e + "|" + pi; if (CACHE.has(key)) return CACHE.get(key);
    const id = R.d.pages[e][pi], pid = window.PGID ? PGID(id) : null, out = new Map();
    if (!pid || !PG[pid]) { CACHE.set(key, null); return null; }
    const A0 = eff(PG[pid]), B = A0.boxes, idx = []; R.T[e].forEach((t, i) => { if (t[0] === pi) idx.push(i); });
    const G = 512, GX = new Map(); B.forEach((b, k) => { for (let gx = Math.floor(b[0] / G); gx <= Math.floor((b[0] + b[2]) / G); gx++) { let L = GX.get(gx); if (!L) GX.set(gx, L = []); L.push(k); } });   // v16：框照 x 分格，每個字只比同一格附近的框（原本每個字比整頁全部框）
    const near = tb => { const a = Math.floor(tb[0] / G), b = Math.floor((tb[0] + tb[2]) / G); if (a === b) return GX.get(a) || [];
      const o = new Set(); for (let gx = a; gx <= b; gx++) (GX.get(gx) || []).forEach(k => o.add(k)); return [...o].sort((x, y) => x - y); };
    const best = idx.map(i => { const t = R.T[e][i], tb = [t[1], t[2], t[3], t[4]]; let bi = -1, bv = 0, cv = 0;
      let nc = 0; near(tb).forEach(k => { const b = B[k]; const v = iou(tb, b); if (v > bv) { bv = v; bi = k; } const c = cov(tb, b); cv = Math.max(cv, c); if (c > .25 && cov(b, tb) > .7) nc++; /* 拆框：兩個以上的框大半落在這個字裡 */ }); return { i, bi, bv, cv, nc }; });
    const used = new Map(); best.forEach(x => { if (x.bv >= .5) used.set(x.bi, (used.get(x.bi) || 0) + 1); });
    best.forEach(({ i, bi, bv, nc }) => { const t = R.T[e][i];
      if (bv >= .5 && used.get(bi) === 1 && nc < 2) { const b = B[bi], kind = KINDS[b[4]];
        out.set(i, { b: [b[0], b[1], b[2], b[3]], kind, ref: (A0.refs || [])[bi], note: kind === "小注" || (/[RL]/.test(t[7]) && /n/.test(t[7])), xr: kind !== "小注" && /[RL]/.test(t[7]) && !/n/.test(t[7]), img: kind === "圖像", rr: /^(標點|版心|頁碼|不明)$/.test(kind), why: /^(標點|版心|頁碼|不明)$/.test(kind) ? "種類改成" + kind : "" }); }
      else out.set(i, { b: [t[1], t[2], t[3], t[4]], note: /n/.test(t[7]), xr: /[RL]/.test(t[7]) && !/n/.test(t[7]), img: false, rr: true, /* K3XR */ why: nc >= 2 ? "一個字對到兩個框（拆框）" : bv >= .5 ? "兩個字對到同一框（併框）" : "框已改（拆、刪或移動）" }); });
    CACHE.set(key, out); return out; }
  window.__PV14LIVE = {
    stamp,
    tok(R, e, i) { const s = stamp(); if (s !== ST) { ST = s; CACHE = new Map(); } const t = R.T[e][i]; const L = pageLive(R, e, t[0]); return L ? L.get(i) : null; },
    dump(v) { const R = window.__PV8.prep(v), o = {}; EDS.forEach(e => R.d.pages[e].forEach((id, pi) => { const L = pageLive(R, e, pi); if (!L) return; const pid = PGID(id);
      const used = [], rr = [...L.values()].filter(x => x.rr).length; L.forEach(x => { if (!x.rr) used.push(x.b.concat([(x.kind === "要更多資料" ? KINDS.indexOf("不明") : KINDS.indexOf(x.kind))   /* MORE-17.0 */])); }); o[pid] = { used, rr, 定本頁: id }; })); return o; } };

  /* ---------- 2. 框的來源 ---------- */
  const SRC = { J: "Jun（舊台修過）", A: "Jun（整頁已校完，同意）", C: "Claude 判框複核", G: "程式框" };   /* C7-14.0：定本 v09 的框算 Claude 判框複核 */
  function boxSrc(p) { const DB = (window.PV17PG || []).includes(p.id) || (window.PV17PG || []).includes(String(p.id).replace(/r$/, "")), A = eff(p), f = (D().fix || {})[p.id] || {}, done = !!(D().done || {})[p.id], V = ((window.V16 || {}).pages || {})[p.id] || ((window.V17 || {}).pages || {})[p.id];
    return A.boxes.map((b, k) => { if (A.ed[k]) return "J"; if (done) return "A"; if (V && (V.b || []).some(c => iou(b, c) > .9)) return "C"; if (DB) return "C"; return "G"; }); }
  window.__PV14SRC = boxSrc;
  function decorate() { if ((P().view || "cards") !== "pages") return; const p = PG[P().page]; if (!p) return; const svg = $("#pgbox svg"); if (!svg) return;
    const A = eff(p), S = boxSrc(p), ix = new Map(A.refs.map((r, k) => [String(r), k])), onlyJ = !!P().pv14OnlyJ, corner = !!P().pv14Corner;
    if (svg.__pv14 === stamp() + onlyJ + corner + p.id) return; svg.__pv14 = stamp() + onlyJ + corner + p.id;
    svg.querySelectorAll(".pv14c").forEach(x => x.remove());
    svg.querySelectorAll("[data-r]").forEach(el => { if (el.parentElement && el.parentElement.closest && el.parentElement.closest("[data-r]") && el.parentElement !== svg) return; const k = ix.get(el.dataset.r); if (k === undefined) return; const s = S[k];
      el.dataset.src = s; el.classList.toggle("pv14hide", onlyJ && s !== "J" && s !== "A");
      let t = el.querySelector(":scope > title"); if (!t) { t = document.createElementNS("http://www.w3.org/2000/svg", "title"); el.prepend(t); } t.textContent = "來源：" + SRC[s];
      if (corner && !(onlyJ && s !== "J" && s !== "A")) { const b = A.boxes[k], z = Math.max(10, Math.min(b[2], b[3]) * .3), c = document.createElementNS("http://www.w3.org/2000/svg", "path");
        c.setAttribute("d", `M${b[0]} ${b[1]}h${z}L${b[0]} ${b[1] + z}Z`); c.setAttribute("class", "pv14c pv14c-" + s); svg.append(c); } });
    let bar = $("#pv14srcbar"); const pbar = $("#main .pbar"); if (pbar && !bar) { bar = document.createElement("span"); bar.id = "pv14srcbar"; pbar.append(bar); }
    if (bar) { const n = { J: 0, A: 0, C: 0, G: 0 }; S.forEach(s => n[s]++);
      const h = `<button type="button" data-a="pv14OnlyJ" aria-pressed="${onlyJ}" title="只顯示 Jun 修過或整頁已校完（同意）的框">只看 Jun 定案的框</button><button type="button" data-a="pv14Corner" aria-pressed="${corner}" title="框的左上角加小色角表示來源：紅＝Jun 修過、綠＝Jun 同意、藍＝Claude、灰＝程式">來源色角</button><span class="pv14n">Jun ${n.J}・同意 ${n.A}・Claude ${n.C}・程式 ${n.G}</span>`;
      if (bar.__h !== h) { bar.innerHTML = h; bar.__h = h; } } }
  UI.act("pv14OnlyJ", () => { P().pv14OnlyJ = !P().pv14OnlyJ; UI.prefChanged(); decorate(); });
  UI.act("pv14Corner", () => { P().pv14Corner = !P().pv14Corner; UI.prefChanged(); decorate(); });

  /* ---------- 3. 示範資料不是最新 ---------- */
  function stale() { const F = D().fix || {}; return Object.keys(F).length > 0 && !F["byg-8839"] && Object.keys(D().jdg || {}).length < 942; }
  function banner() { let b = $("#pv14stale"); const on = stale();
    if (!on) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "pv14stale"; b.setAttribute("role", "status"); b.innerHTML = "示範資料不是最新（舊台 rev3028，11/26 18:51）：整頁和題目看到的是較舊的框。按頂端「放回示範資料」更新（會清掉這個預覽頁上的作答；不按就照舊）。"; const bar = $(".pvbar") || document.body.firstElementChild; bar.after(b); } }
  window.__PV14STALE = stale;

  /* ---------- 4. 從逐字轉來的題 ---------- */
  const isZx = t => t.cards.some(c => /#zx-/.test(c.id));
  const isFu = t => t.cards.some(c => /#fu-/.test(c.id));
  const atOf = t => { const c = t.cards.find(c => /#(zx|fu)-/.test(c.id)); if (!c) return 0; if (c.at) return c.at; const id = c.id.split("#fu-")[1]; return ((D().coll || {})[id] || {}).toFrame || 0; };
  function injectT() { const F = D().zxTasks || {}; let n = 0; Object.values(F).forEach(cd => { if (!CARDS.some(x => x.id === cd.id)) { CARDS.push(cd); n++; } }); if (n) { try { TASKS_ = null; } catch (e) {} } }
  function injectC() { const F = D().zxColl || {}; Object.values(F).forEach(c => { if (!(window.COLL || []).some(x => x.id === c.id)) (window.COLL = window.COLL || []).push(c); }); }
  const oVT = window.visibleTasks;
  window.visibleTasks = function () { const L = oVT.apply(this, arguments), F = L.filter(t => isZx(t) || isFu(t)).sort((a, b) => atOf(b) - atOf(a)); return F.length ? F.concat(L.filter(t => !(isZx(t) || isFu(t)))) : L; };
  const oCN = window.collNavRaw;
  window.collNavRaw = function () { const L = oCN.apply(this, arguments), zx = L.filter(c => /^zx-/.test(c.id)).sort((a, b) => (b.at || 0) - (a.at || 0)); return zx.length ? zx.concat(L.filter(c => !/^zx-/.test(c.id))) : L; };
  function ctxOf(R, col) { const s = R.S[R.sOf[col]]; let o = ""; for (let j = s[0]; j < s[1]; j++) o += j === col ? "【□】" : R.M[j].ch; return o; }
  function hit(el) { const v = P().pvVol, X = window.__PV8, R = X.prep(v), col = +el.dataset.c, box = el.closest(".pv10ed"), e = box ? box.dataset.e : "宮內廳", k = EDS.indexOf(e), x = R.C[col][k];
    return { v, R, col, e, k, x }; }
  function retSet(h) { P().pv14Ret = { vol: h.v, s: h.R.sOf[h.col], c: h.col }; }
  function frameTask(h) {
    if (h.x < 0) { UI.toast(h.e + "這一處沒有字，請在別本點"); return; }
    const t = h.R.T[h.e][h.x], id0 = h.R.d.pages[h.e][t[0]], pid = PGID(id0); if (!pid) { UI.toast("這一頁在預覽頁只有縮圖，不能修框（" + id0 + "）"); return; }
    const lv = window.__PV14LIVE.tok(h.R, h.e, h.x) || { b: [t[1], t[2], t[3], t[4]], kind: "大字" }, b = lv.b, now = Date.now(), pad = Math.max(b[2], b[3]);
    const id = pid + "#zx-" + now, cd = { id, page: pid, ed: h.e, cat: "框", k: "改", src: "逐字轉來", at: now, to: "",
      what: "從逐字轉來：" + h.e + "「" + t[5] + "」這個框", ask: "逐字回報：＿（" + h.v + " 第 " + (h.R.sOf[h.col] + 1) + " 句，" + h.e + "「" + t[5] + "」；紅框是這個框，請在整頁修好按確定）",
      note: "Jun 在逐字點「修這個框」產生（" + new Date(now).toLocaleString("zh-TW") + "）。定本字：" + h.R.M[h.col].ch, boxes: [[b[0], b[1], b[2], b[3], lv.kind || "大字"]], add: null, ans: "", from: { vol: h.v, col: h.col, e: h.e } };
    (D().zxTasks = D().zxTasks || {})[id] = cd; (D().log = D().log || []).push({ at: now, act: "從逐字轉來：建校框題", id, pg: pid, from: b.concat([lv.kind || ""]) }); injectT(); UI.changed();
    retSet(h); P().view = "cards"; P().catf = "框"; P().jf2 = "all"; P().edf = "全部"; P().pv10K = "全部";
    const T = TL().find(x => x.cards.some(c => c.id === id)); if (T) P().curT = T.id; UI.prefChanged(); UI.rerender(null); UI.toast("已建校框題（從逐字轉來），排在第 1 題"); return T && T.id; }
  function charTask(h) { const mk = window.__PV8.marks(h.R, h.v).Q[h.col] || [], ex = mk.find(q => q.k === "字");
    retSet(h); P().view = "cards"; P().catf = "字"; P().jf2 = "all"; P().pv10Z = "全部";
    if (ex) { P().ccur = ex.id; UI.prefChanged(); UI.rerender(null); UI.toast("這個字已有校字題 " + ex.id + "，已打開"); return ex.id; }
    const now = Date.now(), id = "zx-" + h.v.slice(1) + "-" + h.col + "-" + now, m = h.R.M[h.col], V = {};
    EDS.forEach((e, k) => { const x = h.R.C[h.col][k]; if (x < 0) return; const t = h.R.T[e][x], lv = window.__PV14LIVE.tok(h.R, e, x) || { b: [t[1], t[2], t[3], t[4]] };
      V[e] = { c: t[5], p: PGID(h.R.d.pages[e][t[0]]) || h.R.d.pages[e][t[0]], b: lv.b, st: t[6] === 2 ? 2 : t[6] === 1 ? 1 : 0, j: (e === h.e ? "本題（從逐字轉來）" : "") + (t[10] || ""), n: "" }; });
    const c = { id, vol: h.v, at: now, ctx: ctxOf(h.R, h.col), v: V, sug: m.ch, why: "從逐字轉來：Jun 在逐字點「這個字有問題」（" + h.e + "）", eds: EDS.filter(e => V[e]), yi: {}, cand: [], src: "逐字轉來" };
    (D().zxColl = D().zxColl || {})[id] = c; (D().log = D().log || []).push({ at: now, act: "從逐字轉來：建校字題", id }); injectC(); UI.changed();
    P().ccur = id; UI.prefChanged(); UI.rerender(null); UI.toast("已建校字題（從逐字轉來），排在第 1 題"); return id; }
  window.__PV14ZX = { frameTask, charTask, hit };
  // 點字出現兩個動作
  function pop(el, r0) { let d = $("#pv14pop"); if (d) d.remove(); d = document.createElement("div"); d.id = "pv14pop"; d.setAttribute("role", "menu");
    d.innerHTML = `<button type="button" role="menuitem" data-a="pv14fix">修這個框</button><button type="button" role="menuitem" data-a="pv14bad">這個字有問題</button>`;
    const r = r0 || el.getBoundingClientRect(); d.style.left = Math.min(innerWidth - 220, Math.max(4, r.left)) + "px"; d.style.top = Math.min(innerHeight - 60, r.bottom + 4) + "px"; d.__el = el; document.body.append(d); }
  document.addEventListener("click", e => { const c = e.target.closest && e.target.closest('#pv10 [data-a="pv10c"]'); const pp = $("#pv14pop");
    if (pp && !e.target.closest("#pv14pop")) pp.remove(); if (c && c.dataset.c !== undefined) { const r = c.getBoundingClientRect(); setTimeout(() => pop(c, r), 0); } }, true);
  UI.act("pv14fix", () => { const d = $("#pv14pop"); if (!d) return; const h = hit(d.__el); d.remove(); frameTask(h); });
  UI.act("pv14bad", () => { const d = $("#pv14pop"); if (!d) return; const h = hit(d.__el); d.remove(); charTask(h); });
  // 回逐字
  function back() { const r = P().pv14Ret; if (!r) return; P().pv14Ret = null; P().view = "text"; P().pvVol = r.vol; P().pv8s = P().pv8s || {}; P().pv8s[r.vol] = r.s; P().pv8sel = { vol: r.vol, c: r.c }; UI.prefChanged();
    const rt = $("#pv10"); if (rt) rt.dataset.key = ""; UI.rerender(null); }
  UI.act("pv14back", back);
  function retBtn() { const r = P().pv14Ret, show = !!r && (P().view || "cards") !== "text"; let b = $("#pv14ret");
    if (!show) { if (b) b.remove(); return; } if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "pv14ret"; b.dataset.a = "pv14back"; document.body.append(b); }
    b.textContent = "↩ 回逐字（" + r.vol + " 第 " + (r.s + 1) + " 句）"; }
  // 清單上的小標
  function tags() { $$('#main nav [data-id]').forEach(el => { const zx = /#zx-|^zx-/.test(el.dataset.id); if (!zx || el.querySelector(".pv14zt")) return; const s = document.createElement("span"); s.className = "s pv14zt"; s.textContent = "從逐字轉來"; el.append(s); }); }

  injectT(); injectC();
  let q = false; const after = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { injectT(); injectC(); banner(); decorate(); retBtn(); tags(); } catch (e) { console.warn("[pv14]", e); } }); };
  new MutationObserver(after).observe(document.getElementById("main"), { childList: true, subtree: true });
  after();
})();

/* M15CARDBOX（27.0 m15，Jun 12/01 15:51）：校框卡的框改用整頁同一套樣式（底色／細框／四角跟整頁設定），座標不變 */
(function () {
  if (typeof cropSvg !== "function" || window.__M15CB) return; window.__M15CB = 1;
  const css = document.createElement("style"); css.id = "m15cardbox";
  css.textContent = ".ver3 .csv.m15 .jb{stroke-width:0}.ver3 .csv.m15 g.m15b{mix-blend-mode:multiply}" +
    ".ver3 .csv.m15 .jb.bf{opacity:.22;stroke:none}" +
    ".ver3 .csv.m15 .jb.bl{fill:transparent;stroke-width:1px;vector-effect:non-scaling-stroke;opacity:.9}" +
    ".ver3 .csv.m15 .jb.bch{fill:transparent;stroke:none}.ver3 .csv.m15 path.bcp{fill:none;stroke-width:1.5px;vector-effect:non-scaling-stroke}" +
    ".ver3 .csv.m15 .jb.jbn{fill:none;stroke-width:2px;stroke-dasharray:6 4;opacity:.6;vector-effect:non-scaling-stroke}";
  document.head.appendChild(css);
  const o = cropSvg, E = v => String(v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  window.M15STYLE = () => { const b = (P() || {}).bstyle; return b === "line" || b === "corner" ? b : "fill"; };
  window.M15SHAPE = (b, st) => { const [x, y, w, h] = b, c = KCOL[b[4]] || "#e11d48";   /* 和整頁 renderPages 的 shape() 同一套畫法（不含修框把手） */
    if (st === "fill") return `<rect x="${x}" y="${y}" width="${w}" height="${h}" style="fill:${c}" class="jb bf"/>`;
    if (st === "line") return `<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" class="jb bl"/>`;
    const t = Math.max(4, Math.round(Math.min(w, h) * .28));
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="jb bch"/><path class="bcp" stroke="${c}" d="M${x} ${y + t}V${y}H${x + t}M${x + w - t} ${y}H${x + w}V${y + t}M${x + w} ${y + h - t}V${y + h}H${x + w - t}M${x + t} ${y + h}H${x}V${y + h - t}"/>`; };
  cropSvg = function (p, x, y, w, h, maxw, rects, nbr) {
    if (arguments.length < 8) return o.apply(this, arguments);   /* 只換校框卡；其他呼叫（pv18 待決定面板）照舊 */
    const S = DZI.strip(p), [X, Y, W, H] = DZI.clampRect(S, x, y, w, h), st = M15STYLE();
    return `<svg class="csv m15 s-${st}" viewBox="${X} ${Y} ${W} ${H}" style="max-width:${Math.round(maxw)}px" role="img" aria-label="${E(p.ed)}原圖局部" data-dzw="題卡" data-dzp="${E(p.id)}" data-dzv="${X},${Y},${W},${H}">` + DZI.svgInner(S, [X, Y, W, H]) +
      `<g class="m15b">` + (rects || []).map(b => M15SHAPE(b, st)).join("") + `</g>` +
      (nbr || []).map(b => `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" stroke="${KCOL[b[4]] || "#e11d48"}" class="jb jbn" data-nb="${b[5]}"><title>鄰頁 ${E(b[6] || "")} 的框（在那一頁修）</title></rect>`).join("") + `</svg>`;
  };
})();

/* M20EDD（28.0 m20，總監 12/01 22:30）：校框卡「你的框」改過的框，照整頁畫改過虛線（條件 eff.ed、9 5、3px、框色） */
(function () {
  if (typeof M15SHAPE !== "function" || window.__M20EDD) return; window.__M20EDD = 1;
  const css = document.createElement("style"); css.id = "m20edd";
  css.textContent = ".ver3 .csv.m15 .edd{stroke-dasharray:9 5;stroke-width:3px!important;vector-effect:non-scaling-stroke}.ver3 .csv.m15 .eddc{fill:none!important;opacity:1;pointer-events:none}";
  document.head.appendChild(css);
  const o = M15SHAPE;
  window.M15SHAPE = (b, st) => { const h = o(b, st); if (!b || !b.ed) return h;
    const [x, y, w, hh] = b, c = KCOL[b[4]] || "#e11d48";
    if (st === "line") return h.replace('class="jb bl"', 'class="jb bl edd"');
    return h + `<rect x="${x}" y="${y}" width="${w}" height="${hh}" class="edd eddc" stroke="${c}"/>`; };
})();
