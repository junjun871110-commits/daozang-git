/* ===== 預覽頁 v08 共用篩選列（pv8bar.js v01，Jun 11/26 18:35「全台只留一條共用篩選列」）=====
 * 放在頂端工具列下方（原卷列那一行），要改清單、整頁、逐字共用；切檢視時卷與狀態保留。
 * 卷 → 本 → 狀態（依檢視用對應的字樣、附數字）；要改清單多「本：全部」與「題型」。
 * 原本頂列的「全部／待決定／已完成」「全部／校框／校字」「版本 6 鈕」與卷列的卷鈕藏起來，由這一列取代（偏好照用：jf2、catf、edf、pvVol、pv7Ed、pv7St、pv8f）。
 */
(function () {
  if (typeof UI === "undefined") return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const H = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const EDS5 = ["宮內廳", "白雲觀", "中華", "涵芬樓", "三家本"];   // v16：版本順序統一（原 白雲觀、涵芬樓、宮內廳、三家本、中華）
  const VOLS = ["卷232", "卷233", "卷234", "卷235", "卷236", "卷237", "卷238", "卷239", "卷240", "其他"];   // 15.0 v01（11/28）：加卷235～卷240
  /* 15.0 v01：卷235～240 有頁或有題才顯示鈕（卷232～234 照舊一律顯示；「其他」照舊有待決定才顯示） */
  let HV = { k: "", s: new Set() };
  function volsWithData() { const A = window.PAGES || [], C = typeof collAll === "function" ? collAll() : [], k = A.length + ":" + C.length; if (k === HV.k) return HV.s;
    const s = new Set(), V4 = window.__PV4 || {}; if (V4.volOfPage) for (const q of A) s.add(V4.volOfPage(q.id));
    for (const c of C) s.add(c.vol || ("卷" + String(c.id).slice(1, 4))); HV = { k, s }; return s; }
  /* P19BAR（19.0，18.0 補充第五節）：卷鈕一律顯示（含「其他」），數字 0 變淡、不藏——藏鈕會讓後面的鈕往前移 */
  const showVol = () => true;
  const view = () => { const v = P().view || "cards"; return v === "pages" ? "pages" : v === "text" ? "text" : v === "cards" ? "cards" : v === "overview" ? "overview" : "other"; };
  const CST = [["all", "全部"], ["todo", "待確認"], ["cj", "Claude 判定一致"], ["done", "已確認"], ["rv", "需重看"]];   /* M19CJ */   /* M18TODO：待確認＝沒答、沒按確認、或答後標需重看；其餘＝已確認 */   // P19BAR：校框、校字共用「需重看」（原本校框的需重看鈕在藏起來的舊列）
  const CAT = [["全部", "全部"], ["框", "校框"], ["字", "校字"]];
  if (!VOLS.includes(P().pvVol)) { P().pvVol = "卷232"; }

  /* 用暫時換偏好的方法算清單題數（跟清單本身用同一個篩選函式，數字一定一致） */
  /* v16（第 1 項）：篩選列的題數照「資料＋篩選」記住；只換目前題（點清單）不重算。根本原因：每次 #main 一變，這裡就把 22 個篩選各跑一次整份清單（CPU 降速 4 倍時每次約 150ms）。 */
  const LC = new Map(); let LCK = "";
  let DS = null; const dsig = () => { if (DS !== null) return DS; Promise.resolve().then(() => { DS = null; }); return DS = dsig0(); };   // 同一次重畫只算一次
  const dsig0 = () => { let a = 0, n = 0; const J = D().jdg || {}, K = D().coll || {}; for (const k in J) { a += +J[k].at || 0; n++; } for (const k in K) { a += +K[k].at || 0; n++; } return [a, n, (D().log || []).length, typeof CARDS !== "undefined" ? CARDS.length : 0, Object.keys(D().qno || {}).length].join(":"); };
  function listCount(o) { const S = P(), base = [S.jf2, S.catf, S.edf, S.pv10K, S.pv10Z, S.pvVol, S.pv15q, S.pv15sort, typeof CSQ !== "undefined" ? CSQ : ""].join("|") + "|" + dsig();
    if (base !== LCK) { LCK = base; LC.clear(); } const k = JSON.stringify(o); if (LC.has(k)) return LC.get(k); const r = listCount0(o); LC.set(k, r); return r; }
  function listCount0(o) { const S = P(), keep = { jf2: S.jf2, catf: S.catf, edf: S.edf, pv10K: S.pv10K, pv10Z: S.pv10Z }; Object.assign(S, o); window.__PV15COUNT = true;
    try { const c0 = S.catf || "全部"; if (c0 === "字") return collNav().length; let n = visibleTasks().length; if (c0 === "全部" && (S.edf || "全部") === "全部" && (S.pv10K || "全部") === "全部") { S.catf = "字"; n += collNavRaw().length; } return n; } finally { Object.assign(S, keep); window.__PV15COUNT = false; } }
  function volCounts() { const R = {}; $$("#pvVolSeg [data-a=pvVol]").forEach(b => { const m = b.textContent.match(/(\d+)\s*$/); R[b.dataset.v] = m ? +m[1] : 0; }); return R; }
  const seg = (label, items, cls = "") => `<span class="pv8lab">${label}</span><div class="seg ${cls}" role="group" aria-label="${label}">${items.join("")}</div>`;
  /* P19BAR：每個鈕的數字一律有一格（等寬數字、先留好位數）；0 變淡不藏；不適用的鈕照樣在原位、停用變淡（n＝undefined 時也留空格） */
  const btn = (a, v, on, txt, n, tip, off) => `<button type="button" data-a="${a}" data-v="${H(v)}" aria-pressed="${on}"${off ? " disabled" : ""} class="${off ? "p19off" : (n === 0 || n === "0" || (typeof n === "string" && /^0\s/.test(n))) ? "p19z" : ""}"${tip ? ` title="${H(tip)}"` : ""}><span class="p19t">${txt}</span><small class="p19n">${n === undefined || n === null || off ? "" : n}</small></button>`;
  const rowH = (r, inner) => `<div class="p19r" data-r="${r}">${inner}</div>`;

  function render() {
    const row = $("#pvRow"); if (!row) return;
    let bar = $("#pv8bar"); if (!bar) { bar = document.createElement("div"); bar.id = "pv8bar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "共用篩選"); row.prepend(bar); }
    const v = view(), vc = volCounts(), vol = P().pvVol; let h = "";
    const volRow = rowH("vol", seg("卷", VOLS.filter(x => showVol(x, vc, vol)).map(x => btn("pvVol", x, vol === x, x, vc[x] || 0, "待確認 " + (vc[x] || 0) + "／全部 " + (window.__M18 ? __M18.all(x) : "?") + "（校框＋校字）"))));
    h += volRow;
    if (v === "cards") {
      /* P19BAR：要改清單固定三排，順序、個數、寬度都不隨題型／狀態／卷變：
         1. 卷  2. 題型｜狀態｜本（校字時「本」照樣在原位，停用變淡，滑過說明「校字題一題含三本」）
         3. 分類＝校框九類＋校字專用類的聯集，固定順序；不適用目前題型的停用變淡（原本換題型整排換掉，按鈕全部移位） */
      const ed = P().edf || "全部", st = P().jf2 || "all", cat = P().catf || "全部";
      const isZ = cat === "字";
      let r2 = seg("題型", CAT.map(([k, t]) => btn("catf", k, cat === k, t, listCount({ catf: k }))));
      r2 += seg("狀態", CST.map(([k, t]) => btn("pv8S", k, st === k, t, listCount({ jf2: k }), k === "rv" ? "題目或圖改過、你之前答的要再看一次（答案還在）" : k === "todo" ? "沒答、只存草稿沒按確認、或確認後又標了需重看（不含 Claude 一致）" : k === "cj" ? "Claude 看圖讀法和三本一致、只有自動答案的題；你選甲：不用看，要看再點" : k === "done" ? "按過確認、之後沒有新的需重看" : "")));
      r2 += seg("本", ["全部"].concat(EDS5).map(e => btn("pv8E", e, !isZ && ed === e, e, isZ ? null : listCount({ edf: e }), isZ ? "校字題一題含三本（本的篩選只用在校框）" : e === "全部" ? "一題常涉三本，預設全部" : "", isZ)));
      h += rowH("b", r2);
      const X10 = window.__PV10;
      if (X10) { const KO = X10.KOPT, ZO = X10.ZOPT, U = KO.filter(k => k !== "舊答案待轉").concat(ZO.filter(k => !KO.includes(k) && k !== "舊答案待轉")).concat(["舊答案待轉"]);
        const kk = P().pv10K || "全部", zz = P().pv10Z || "全部", col = n => { const i = typeof KINDS !== "undefined" ? KINDS.findIndex(k => KN(k) === n) : -1; return i >= 0 ? `<i class="sw" style="background:${KCOL[KINDS[i]]}"></i>` : `<i class="sw sw0"></i>`; };
        h += rowH("k", seg("分類", U.map(k => { const okK = cat === "框" && KO.includes(k), okZ = isZ && ZO.includes(k), off = !(okK || okZ), on = okK ? kk === k : okZ ? zz === k : false;
          const n = off ? null : listCount(okK ? { pv10K: k } : { pv10Z: k });
          const tip = off ? (cat === "全部" ? "先選題型（校框或校字）再分類" : "這一類只用在" + (KO.includes(k) ? "校框" : "校字")) : k === "舊答案待轉" ? ("Jun 以前答「" + (okZ ? "定本不明" : "不明") + "」的題（只列不改）") : k === "全部" ? "" : okK ? "題的範圍裡有「" + k + "」框" : "";
          return btn("pv19K", k, on, col(k) + k, n, tip, off); }))); }
    } else if (v === "pages") {
      const T = window.__PV8T, c = T && T.counts(), ed = (T && T.last && T.last.ed) || P().pv7Ed, st = (T && T.last && T.last.st) || P().pv7St || "待決定";
      const EDP = /^卷(\d+)$/.test(vol) && +vol.slice(1) >= 234 ? EDS5.filter(e => e !== "涵芬樓" && e !== "三家本") : EDS5;   // v10：卷234 起整頁不列涵芬樓、三家本
      h += rowH("b", seg("本", EDS5.map(e => btn("pv8E", e, ed === e, e, c ? (c.ed[e] || 0) : null, EDP.includes(e) ? "這本符合目前狀態的頁數" : "卷234 起整頁不列涵芬樓、三家本", !EDP.includes(e))))
        + seg("狀態", (T ? T.STS : ["全部", "待決定", "還沒打開", "做完", "沒題"]).map(s => btn("pv8S", s, st === s, s, c ? (c.st[s] || 0) : null))) + `<span class="pv15prog"></span>`);   // P19BAR：本固定五個（不適用的停用、不藏）；進度字留固定位置
    } else if (v === "text") {
      const X = window.__PV8, vol8 = (X && X.DATA[vol]) ? vol : null, f = P().pv8f || "全部";
      let n = {}; if (vol8) { const ck = "text|" + vol8 + "|" + dsig(); n = LC.get(ck); if (!n) { const R = X.prep(vol8), mk = X.marks(R, vol8), F = X.sentFlags(R, mk.Q); n = { 全部: R.S.length, 有差異: F.filter(x => x.d).length, 有題: F.filter(x => x.q).length, 未確認: R.M.filter(X.isU).length }; LC.set(ck, n); } }   // v16：句數照資料記住
      h += rowH("b", `<span class="pv8lab">本</span><span class="tvleg">三本都顯示（宮內廳｜白雲觀｜中華）</span>` + seg("狀態", [["全部", "全部", "句"], ["有差異", "有差異", "句"], ["有題", "有題", "句"], ["未確認", "未確認", "字"]].map(([k, t, u]) => btn("pv8f", k, f === k, t, vol8 ? n[k] + " " + u : null))));
    }
    if (v === "overview" && window.__PV9) h += rowH("b", window.__PV9.barHTML(seg, btn));
    if (bar.__h !== h) { const keep = {}; bar.querySelectorAll(".p19r").forEach(r => { const g = r.querySelector(".seg"); keep[r.dataset.r] = r.scrollLeft; });   // P19BAR：重畫不改橫捲位置
      const pg15 = bar.querySelector(".pv15prog"), t15 = pg15 ? pg15.textContent : "";
      bar.innerHTML = h; bar.__h = h; bar.querySelectorAll(".p19r").forEach(r => { if (keep[r.dataset.r]) r.scrollLeft = keep[r.dataset.r]; });
      const n15 = bar.querySelector(".pv15prog"); if (n15 && t15) n15.textContent = t15; }
    [...row.children].forEach(c => { if (c.matches && c.matches('span.tvleg') && /^卷/.test(c.textContent.trim())) c.hidden = true; });
    document.body.dataset.pv8v = v;
  }
  window.__PV8BAR = () => { try { render(); } catch (e) { console.warn("[pv8bar]", e); } };

  UI.act("pv19K", el => { if (el.disabled) return; const k = el.dataset.v, cat = P().catf || "全部", X = window.__PV10 || {};   // P19BAR：分類聯集一排，照目前題型設定校框或校字的分類
    if (cat === "框" && (X.KOPT || []).includes(k)) P().pv10K = k; else if (cat === "字" && (X.ZOPT || []).includes(k)) P().pv10Z = k; else return;
    UI.prefChanged(); UI.rerender(null); });
  UI.act("pv8E", el => { if (el.disabled) return; const e = el.dataset.v, v = view();
    if (v === "cards") { P().edf = e; if (e !== "全部") P().pv7Ed = e; UI.prefChanged(); UI.rerender(null); }
    else if (v === "pages") { P().pv7Ed = e; P().edf = e; if (!(window.__PV8T || {}).STS) return; window.__PV8T.apply(); } });
  UI.act("pv8S", el => { const s = el.dataset.v, v = view();
    if (v === "cards") { P().jf2 = s; P().pv7St = s === "todo" || s === "rv" ? "待決定" : s === "done" ? "做完" : "全部"; UI.prefChanged(); UI.rerender(null); }
    else if (v === "pages") { P().pv7St = s; P().jf2 = s === "待決定" || s === "還沒打開" ? "todo" : s === "做完" ? "done" : "all"; window.__PV8T.apply(); } });

  // 切檢視：卷照留；本、狀態換成對應的字樣
  function toPages() { const ed = P().edf && P().edf !== "全部" ? P().edf : (window.__PV6 && __PV6.info(P().page).ed) || P().pv7Ed || "白雲觀"; P().pv7Ed = ed;
    const j = P().jf2 || "all"; P().pv7St = j === "todo" ? "待決定" : j === "done" ? "做完" : "全部"; if (window.__PV8T) window.__PV8T.enter = true; }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-a="view"][data-v="pages"]'); if (b && view() !== "pages") toPages(); }, true);
  document.addEventListener("keydown", e => { if ((e.key === "g" || e.key === "G") && view() === "cards") setTimeout(() => { if (view() === "pages") { toPages(); UI.rerender(null); } }, 0); }, true);
  function mapIn(v, from) { if (v !== "overview") return; const j = P().jf2, s7 = P().pv7St;
    P().pv9St = from === "cards" ? (j === "todo" ? "待決定" : j === "done" ? "已完成" : "全部") : from === "pages" ? (s7 === "待決定" || s7 === "還沒打開" ? "待決定" : s7 === "做完" ? "已完成" : s7 === "沒題" ? "沒題" : "全部") : P().pv9St; UI.prefChanged(); }
  let lastV = view();
  function onView() { const v = view(); if (v === lastV) return; const from = lastV; lastV = v;
    if (v === "pages") { /* 已在按鈕按下時處理（toPages） */ }
    else if (v === "overview") { if (!P().pv9Back) { mapIn(v, from); UI.rerender(null); } }
    else if (v === "cards" && from === "overview") { const s9 = P().pv9St; P().jf2 = s9 === "待決定" ? "todo" : s9 === "已完成" ? "done" : "all"; UI.prefChanged(); UI.rerender(null); }
    else if (v === "cards" && from === "pages") { const s = P().pv7St; P().jf2 = s === "待決定" || s === "還沒打開" ? "todo" : s === "做完" ? "done" : "all"; UI.prefChanged(); UI.rerender(null); } }
  let q = false; const after = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { onView(); render(); } catch (e) { console.warn("[pv8bar]", e); } }); };
  new MutationObserver(after).observe(document.getElementById("main"), { childList: true, subtree: true });
  new MutationObserver(after).observe(document.querySelector("header") || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
  after();
})();
