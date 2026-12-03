/* ===== 道藏校勘台 預覽頁 v07（pv7.js v01，2026-11-26；Jun 17:58）=====
 * 1. 上下題到頂、到底停住（不循環）＋提示；任何換題，左邊清單都捲到並標出目前這題（校框、校字）。
 * 2. 校字「確認這題，下一題」列、校框按鈕列固定在畫面底部，按鈕位置與大小每題一樣。
 * 3. 校框題版面「甲」：題目一行（點開看全文）→ 四個版面整列放大、各自「✎ 從此改」→ 頁縮圖＋三本並排 → 底部按鈕列。
 */
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const isCards = () => (P().view || "cards") === "cards" && (P().catf || "全部") !== "字";
  const isColl = () => (P().view || "cards") === "cards" && (P().catf || "全部") === "字";

  /* ---------- 1. 不循環＋清單同步 ---------- */
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest('[data-a="cgo"]'); if (!b || !isColl()) return;
    const L = collNav(), i = L.findIndex(c => c.id === P().ccur), v = +b.dataset.v;
    if ((v > 0 && i >= L.length - 1) || (v < 0 && i <= 0)) { e.preventDefault(); e.stopImmediatePropagation(); UI.toast(v > 0 ? "已是最後一題" : "已是第一題"); }
  }, true);
  // 作答後自動跳題：若跳回前面（循環），改成留在原題並提示
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest('[data-a="okVer"],[data-a="pickVer"],[data-a="taskUnknown"],[data-a="taskMore"],[data-a="cok"]'); if (!b || b.disabled) return;
    if (isCards() && !window.__NX18) { const L = visibleTasks().map(t => t.id), i0 = L.indexOf(P().curT), id0 = P().curT;
      setTimeout(() => { const i1 = L.indexOf(P().curT); if (i0 >= 0 && i1 >= 0 && i1 < i0) { P().curT = id0; UI.prefChanged(); UI.rerender(null); UI.toast("已記下；後面沒有待決定的題了（已是最後一題）"); } }, 120); }
    else if (isColl() && !window.__NXC18) { const L = collNav().map(c => c.id), i0 = L.indexOf(P().ccur), id0 = P().ccur;
      setTimeout(() => { const i1 = L.indexOf(P().ccur); if (i0 >= 0 && i1 >= 0 && i1 < i0) { P().ccur = id0; UI.prefChanged(); UI.rerender(null); UI.toast("已確認；後面沒有待確認的題了（已是最後一題）"); } }, 120); }
  }, true);
  /* P19KEY（19.0 第2項）：清單捲動只有這一個函式。目前列超出看得見的範圍（扣掉清單頂端黏住的搜尋框、篩選鈕）才捲，捲到剛好看見；不再捲到 1/3。 */
  function lscroll(nav, cur) { nav = nav || $("#main nav.col.list") || $('#main nav[aria-label="校字清單"]'); if (!nav) return; cur = cur || nav.querySelector('[aria-current="true"]'); if (!cur || !cur.offsetParent) return;
    const nr = nav.getBoundingClientRect(); let top = nr.top;
    for (const el of nav.children) { if (el === cur || el.contains(cur)) continue; const cs = getComputedStyle(el); if (cs.position !== "sticky") continue; const r = el.getBoundingClientRect(); if (r.height && r.top <= nr.top + (parseFloat(cs.top) || 0) + 2) top = Math.max(top, r.bottom); }
    const cr = cur.getBoundingClientRect(), m = 4;
    if (cr.top < top - .5) nav.scrollTop -= (top + m - cr.top); else if (cr.bottom > nr.bottom + .5) nav.scrollTop += Math.min(cr.bottom - (nr.bottom - m), cr.top - (top + m)); }   /* 完整看得見就一律不捲 */
  window.__LSCROLL = lscroll;
  function syncList() { const nav = $("#main nav.col.list") || $('#main nav[aria-label="校字清單"]'); if (!nav) return;
    const cur = nav.querySelector('[aria-current="true"]'); if (!cur) return; const id = cur.dataset.id;
    if (nav.__st0 != null) { const w = nav.__st0; nav.__st0 = null; if (Math.abs(nav.scrollTop - w) >= 1 && nav.__pv7 === undefined) nav.scrollTop = w; }
    if (nav.__pv7 === id) return; nav.__pv7 = id; lscroll(nav, cur); }

  /* ---------- 2. 底部固定按鈕列 ---------- */
  function bars() {
    const kb = $("#main .kb.tact"); document.body.classList.toggle("pv7kb", !!kb && isCards());
    const ck = $("#main .cokrow"); document.body.classList.toggle("pv7ck", !!ck && isColl());
    if (ck && !ck.__pv7) { ck.__pv7 = 1; const r = ck.querySelector(".cokr"); if (r) {
      const main = r.querySelector('[data-a="cok"],[data-a="cnext"]'), slot = document.createElement("span"); slot.className = "pv7slot";
      [...r.childNodes].filter(n => n !== main).forEach(n => slot.append(n)); r.prepend(slot); slot.title = slot.textContent.replace(/\s+/g, " ").trim(); } }
  }

  /* ---------- 3. 校框題版面「甲」 ---------- */
  function layoutA() {
    const det = $("#main section.col.det"); if (!det || !det.querySelector(".vgrid, .vers")) return;
    det.classList.add("pv7a");
    const jq = det.querySelector(".jq");
    if (jq && !det.querySelector(".pv7jq")) { const li = jq.querySelector("ol li"); const first = li ? (li.firstChild && li.firstChild.nodeType === 3 ? li.firstChild.nodeValue : li.textContent).trim() : jq.textContent.trim();
      const n = jq.querySelectorAll("ol > li").length;
      const b = document.createElement("button"); b.type = "button"; b.className = "pv7jq"; b.dataset.a = "pv7Jq";
      b.innerHTML = `<span class="pv7jqt">${esc(first)}${n > 1 ? `（等 ${n} 項）` : ""}</span><span class="pv7jqm">${P().pv7JqOpen ? "收起 ▴" : "看全文 ▾"}</span>`;
      b.title = jq.textContent.replace(/\s+/g, " ").trim().slice(0, 600); b.setAttribute("aria-expanded", String(!!P().pv7JqOpen)); jq.before(b); }
    if (jq) jq.classList.toggle("pv7open", !!P().pv7JqOpen);
    det.querySelectorAll('.pv7vers [data-a="editFrom"], .vers.efr [data-a="editFrom"]').forEach(x => { const t = x.textContent.replace(/^✎\s*從/, "").replace(/改$/, "").trim(); if (!x.__pv7) { x.__pv7 = 1; x.title = "從「" + t + "」開始改：到整頁修框（第一格可按 E）"; x.textContent = "✎ 從此改"; } });
    const v = det.querySelector(".vers:not(.efr)"), f = det.querySelector(".vers.efr");
    if (v && f && !det.querySelector(".pv7vers")) { const g = document.createElement("div"); g.className = "pv7vers";
      const P3 = [...v.children], E3 = [...f.children]; g.style.setProperty("--pv7n", P3.length); P3.forEach((x, i) => { const c = document.createElement("div"); c.className = "pv7cell"; c.append(x); if (E3[i]) c.append(E3[i]); g.append(c); });
      v.before(g); v.remove(); f.remove(); }
    const vr = det.querySelector(".vright"), loc = vr && vr.querySelector(".vloc"); if (loc && vr.firstElementChild !== loc) vr.prepend(loc);
  }
  UI.act("pv7Jq", () => { P().pv7JqOpen = !P().pv7JqOpen; UI.prefChanged(); const b = $(".pv7jq"); if (b) b.remove(); layoutA(); });

  let q = false; const after = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { layoutA(); bars(); syncList(); } catch (e) { console.warn("[pv7]", e); } }); };
  new MutationObserver(after).observe(document.getElementById("main"), { childList: true, subtree: true });
  addEventListener("resize", after); after();
  window.__PV7 = { syncList };
})();
