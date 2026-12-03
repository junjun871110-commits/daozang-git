/* ===== 道藏校勘台 預覽頁 v09→v10（pv9.js v02，2026-11-26）=====
 * v10（Jun 19:31–19:52）：「一覽」分頁拿掉（改在校框、校字清單裡分類，見 pv10.js）；一覽裡「他本用推算位置畫框」的做法全刪。
 * 這個檔只留 v09 第 2 項：Jun 作答只剩「確認」與「要更多資料」——拿掉 Jun 端「不明，下一題」「定本不明」；「要更多資料」可選原因（等更多卷／等別本／其他），存在答案裡（why、whyNote／moreWhy、moreWhyNote）。
 */
(function () {
  if (typeof UI === "undefined") return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  if ((P().view || "cards") === "overview") { P().view = "cards"; }
  /* ---------- 2. Jun 端只剩「確認」「要更多資料」 ---------- */
  const UNK = '[data-a="taskUnknown"],[data-a="cset"][data-v="不明"]';
  function noUnknown() { $$(UNK).forEach(x => x.remove());
    $$('#main [data-a="defPick"]').forEach(x => { if (/不明，再看更多例子/.test(x.textContent)) { const k = x.querySelector(".k"); x.textContent = ""; if (k) x.append(k); x.append("要更多資料（再看更多例子）"); x.title = "要更多資料：再看更多例子再定"; } }); }
  // 要更多資料：可選原因（等更多卷／等別本／其他）
  function askWhy() { return new Promise(res => { let d = $("#pv9why"); if (d) d.remove(); d = document.createElement("dialog"); d.id = "pv9why";
    d.innerHTML = `<form method="dialog"><h3>要更多資料：原因（可不選）</h3><div class="pv9why">${["等更多卷", "等別本", "其他"].map(w => `<button type="button" data-w="${w}">${w}</button>`).join("")}</div><label class="fl"><span>補充（選「其他」時可寫）</span><input class="in" id="pv9wn" maxlength="80"></label><div class="pv9wb"><button type="button" data-w="">不選原因，直接記</button><button type="button" data-w="__cancel" class="quiet">取消</button></div></form>`;
    document.body.append(d); d.addEventListener("click", e => { const b = e.target.closest("button[data-w]"); if (!b) return; e.preventDefault(); const w = b.dataset.w, n = ($("#pv9wn") || {}).value || ""; d.close(); d.remove(); res(w === "__cancel" ? null : { why: w, whyNote: n.trim() }); });
    d.addEventListener("cancel", () => { d.remove(); res(null); }); d.showModal(); }); }
  window.addEventListener("click", async e => { const b = e.target.closest && e.target.closest('[data-a="taskMore"],[data-a="cmore"]'); if (!b || b.disabled || b.__pv9go) return;
    if (b.dataset.a === "cmore") { const o = (D().coll || {})[P().ccur] || {}; if (o.more) return; }   // 取消「要更多資料」不用問
    e.preventDefault(); e.stopImmediatePropagation();
    const w = await askWhy(); if (!w) return;
    const tid = P().task || P().curT, cid = P().ccur, kind = b.dataset.a;
    b.__pv9go = true; b.click(); b.__pv9go = false;
    if (kind === "taskMore") { const t = taskById(tid), J = D().jdg || {}; if (t) t.cards.forEach(c => { if (J[c.id]) { J[c.id].why = w.why; if (w.whyNote) J[c.id].whyNote = w.whyNote; } }); }
    else { const o = (D().coll || {})[cid]; if (o && o.more) { o.moreWhy = w.why; if (w.whyNote) o.moreWhyNote = w.whyNote; } }
    UI.changed(); UI.toast("已記：要更多資料" + (w.why ? "（" + w.why + (w.whyNote ? "：" + w.whyNote : "") + "）" : "")); }, true);

  let q = false; const after = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { noUnknown(); const b = $('header [data-a="view"][data-v="overview"]'); if (b) b.remove(); } catch (e) { console.warn("[pv9]", e); } }); };
  new MutationObserver(after).observe(document.getElementById("main"), { childList: true, subtree: true });
  new MutationObserver(after).observe(document.querySelector("header") || document.body, { childList: true, subtree: true });
  after();
})();
