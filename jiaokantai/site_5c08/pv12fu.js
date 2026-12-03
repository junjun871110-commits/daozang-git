/* A1-14.0（校勘台系統 14.0）：符內字空白也轉；轉完直接帶到那一題；校框頂端「回校字」。 */
/* ===== 預覽頁 v12（pv12fu.js v01，Jun 11/26 20:35 第 7 點；需求 A3 符題一站）=====
 * 校字題按「是符」＋「確認這題」→ 這題在校字清單收合、標「已轉校框」；自動在校框清單產生一題（找出符的範圍、框成圖像＋圖內字）；
 * 畫面提示「已轉到校框第 N 題」＋「前往」鈕；不自動跳走，校字照常往下一題。
 * 原因（v11 以前）：「是符」只把符內字記在 coll.fu，沒有任何後續動作，題目留在原地、也沒有校框題可做。
 * 產生的校框題存在 D().fuTasks（隨答案存雲端），開頁時放回卡片清單（CARDS）。
 */
(function () {
  if (typeof UI === "undefined" || typeof CARDS === "undefined") return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  /* FU3-18.0：三本同一位置。peers＝[{ed, page, box}]；某本沒有這一處就寫 why（白話原因），不留空 */
  const pidOf = p => (p && PG[p]) ? p : (p && window.DZI && DZI.pid ? DZI.pid(p) : null);
  function peersOf(c) { const E3 = ["宮內廳", "白雲觀", "中華"];
    return E3.map(e => { const r = c.v && c.v[e]; if (!r) return { ed: e, why: "校字卡沒有這一本（這本沒有這一處）" };
      if (!Array.isArray(r.b)) return { ed: e, why: String(r.c || "").startsWith("（") ? "這本" + r.c : "這本有讀法但沒有框座標（位置待查）" };
      const pid = pidOf(r.p); if (!pid) return { ed: e, why: "這本的頁圖不在校勘台（" + (r.p || "沒有頁號") + "）" };
      return { ed: e, page: pid, box: r.b.slice(0, 4) }; }); }
  function cardOf(c) { const E3 = c.eds || ["宮內廳", "白雲觀", "中華"], hb = e => c.v && c.v[e] && Array.isArray(c.v[e].b) && !!pidOf(c.v[e].p); const own = E3.find(e => hb(e) && c.v[e].j && /^本題/.test(c.v[e].j)) || E3.find(hb) || Object.keys(c.v || {}).find(hb); if (!own) return null; const v = { ...c.v[own], p: pidOf(c.v[own].p) };
    const b = v.b, pad = Math.max(b[2], b[3]) * 3;   // 符的範圍：以這個字為中心往外三個字，作答時在整頁修
    return { id: v.p + "#fu-" + c.id, page: v.p, ed: own, cat: "框", k: "改", src: "校字轉來", to: "",
      what: "符（由校字 " + c.id + " 轉來）：框成圖像＋符內字", ask: "這題要改：把這個符框成一個綠框（圖像）；符內看得到的字各框金框（圖內字）。符內字（校字時填的）：" + (((D().coll || {})[c.id] || {}).fu || "（沒填，照圖上看到的框）"),
      note: "校字 " + c.id + " 按了「是符」並確認，自動轉成校框題（需求 A3 符題一站）。", boxes: [[Math.max(0, b[0] - pad), Math.max(0, b[1] - pad), b[2] + pad * 2, b[3] + pad * 2, "圖像"]], add: null, ans: "", peers: peersOf(c), pv: 18 }; }
  function inject() { const F = D().fuTasks || {}, live = new Set(); let n = 0; Object.values(F).forEach(cd => { if (!cd || cd.back) return; live.add(cd.id); const j = CARDS.findIndex(x => x.id === cd.id); if (j < 0) { CARDS.push(cd); n++; } else if (CARDS[j] !== cd) { CARDS[j] = cd; n++; } });   /* FUB-18.0：轉回校字（back）的題拿掉；雲端換新的卡片物件時跟著換 */
    for (let j = CARDS.length - 1; j >= 0; j--) if (/#fu-/.test(CARDS[j].id) && !live.has(CARDS[j].id)) { CARDS.splice(j, 1); n++; }
    if (n) { try { TASKS_ = null; } catch (e) {} } return n; }
  function numOf(taskId) { const S = P(), keep = { view: S.view, catf: S.catf, jf2: S.jf2, edf: S.edf, pv10K: S.pv10K }; Object.assign(S, { catf: "框", jf2: "all", edf: "全部", pv10K: "全部" });
    try { return visibleTasks().findIndex(t => t.id === taskId) + 1; } finally { Object.assign(S, keep); } }
  // 「確認這題」：這題有「是符」就轉校框
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-a="cok"]'); if (!b || b.disabled) return;
    const id = P().ccur, o = (D().coll || {})[id]; if (!o || !(o.fu || /^〔符/.test(o.to || ""))) return; if (o.fuBack && !((o.fuAt || 0) > o.fuBack)) return;   /* FUB-18.0：轉回校字後，要再按一次「是符」才會再轉 */   /* A1-14.0：符內字空白也要轉 */ const c = (window.COLL || []).find(x => x.id === id); if (!c) return;
    setTimeout(() => { const K = D().coll, oo = K[id] = K[id] || {}; if (oo.toFrame) return; const cd = cardOf(c); if (!cd) { UI.toast("這題三本都沒有框座標，轉不了校框，請按「要更多資料」"); return; }
      oo.toFrame = Date.now(); { const old = (D().fuTasks || {})[id]; if (old && old.back) cd.rv = { at: oo.toFrame, why: "轉回校字後又按是符，重新轉來" }; } cd.by = "Jun"; (D().fuTasks = D().fuTasks || {})[id] = cd; inject(); UI.changed();
      const t = TL().find(t => t.cards.some(x => x.id === cd.id)), n = t ? numOf(t.id) : 0;
      UI.rerender(null);
      UI.toast("已轉成校框題，可按「轉回校字」復原：校框 " + ((window.__PV15NO && t && __PV15NO(t.id)) || "第 " + (n || "？") + " 題") + "（" + ((((window.PV6MAP || {})[cd.page] || {}).label) || ((cd.ed || "") + " " + cd.page)) + "）",   /* v15：提示帶固定題號、統一頁標籤 */ { action: { label: "前往", fn: () => { if (!t) return; P().view = "cards"; P().catf = "框"; P().jf2 = P().jf2 === "done" ? "todo" : (P().jf2 || "todo"); P().edf = "全部"; P().pv10K = "全部"; P().curT = t.id; UI.prefChanged(); UI.rerender(null); } } });
      window.__pv12fuLast = { id, task: t && t.id, n };
      if (t) { const S = P(); S.fuBack = { ccur: S.ccur, from: id, at: Date.now() }; S.view = "cards"; S.catf = "框"; S.jf2 = S.jf2 === "done" || S.jf2 === "rv" ? "todo" : (S.jf2 || "todo"); S.edf = "全部"; S.pv10K = "全部"; S.curT = t.id; S.sel3 = null; window.__FU19 = Date.now(); UI.prefChanged(); UI.rerender(null);   /* A1-14.0：直接帶到那一題；P19FU：狀態留在待決定，不改成全部 */
        requestAnimationFrame(() => { const el = document.querySelector('#main nav.col.list [data-id="' + (window.CSS && CSS.escape ? CSS.escape(t.id) : t.id) + '"]'); if (el) (window.__LSCROLL ? __LSCROLL(null, el) : el.scrollIntoView({ block: "nearest" })); /* P19KEY */ }); }
    }, 60); }, true);
  // A1-14.0：校框畫面頂端「回校字」鈕（從校字轉來時才有）；按了回到校字下一題
  function backBar() { const S = P(), m = document.getElementById("main"); if (!m) return; let bar = document.getElementById("fuback");
    const on = S.fuBack && (S.view || "cards") === "cards" && S.catf === "框";
    if (!on) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement("div"); bar.id = "fuback"; bar.setAttribute("role", "status"); bar.style.cssText = "display:flex;gap:8px;align-items:center;padding:6px 10px;margin:4px 0;border:1px solid #2563eb;border-radius:8px;background:color-mix(in srgb,#2563eb 10%,transparent);font-size:14px";
      bar.innerHTML = '<span>這題是從校字 <b></b> 按「是符」轉來的；框好後</span><button type="button" class="primary" data-fuback="1">← 回校字（下一題）</button>'; m.prepend(bar);
      bar.querySelector("[data-fuback]").addEventListener("click", () => { const S2 = P(), B = S2.fuBack || {}; S2.fuBack = null; S2.view = "cards"; S2.catf = "字"; if (B.ccur) S2.ccur = B.ccur; UI.prefChanged(); UI.rerender(null); }); }
    bar.querySelector("b").textContent = (window.__PV15NO && __PV15NO(S.fuBack.from)) || S.fuBack.from; }
  // 「是符」：提示下一步
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-a="cfu"]'); if (!b) return; setTimeout(() => { const o = (D().coll || {})[P().ccur] || {}; if (o.fu) UI.toast("已標「是符」；再按「確認這題」就會轉成校框題（這題在校字清單收合）"); }, 80); }, true);
  // 校字清單：已轉校框的題收合、標字
  function mark() { const K = D().coll || {}; $$('#main nav[aria-label="校字清單"] .ci[data-id]').forEach(el => { const o = K[el.dataset.id]; const on = !!(o && o.toFrame); el.classList.toggle("pv12fu", on);
      if (on && !el.querySelector(".pv12fut")) { el.querySelectorAll(".s").forEach(s => s.remove()); const s = document.createElement("span"); s.className = "s pv12fut"; s.textContent = "已轉校框"; el.append(s); } }); }
  // v13（Jun 22:31）：從校字轉來的符題，在校框清單一律排最前面（新的在上），清單上加「從校字轉來」小標
  const isFu = t => t.cards.some(c => /#fu-/.test(c.id));
  const fuAt = t => { const c = t.cards.find(c => /#fu-/.test(c.id)); const id = c && c.id.split("#fu-")[1]; return ((D().coll || {})[id] || {}).toFrame || 0; };
  const oVT2 = window.visibleTasks;
  window.visibleTasks = function () { const L = oVT2.apply(this, arguments), F = L.filter(isFu).sort((a, b) => fuAt(b) - fuAt(a)); return F.length ? F.concat(L.filter(t => !isFu(t))) : L; };
  function tag() { $$('#main nav.col.list [data-id]').forEach(el => { if (!/#fu-/.test(el.dataset.id) || el.querySelector(".pv13fut")) return; const s = document.createElement("span"); s.className = "s pv13fut"; s.textContent = "從校字轉來"; el.append(s); }); }
  /* P19FU：是符轉來的校框題不准用「確定＝照你的框」直接答（那個框是程式畫的粗框）；轉過去 1.5 秒內的 Enter 一律不收 */
  window.__FUBLOCK = t => { if (!t || !isFu(t)) return false; const S = P(), sel = S.sel3 && S.sel3.t === t.id && S.sel3.k && S.sel3.k.length && !S.sel3.auto;
    if (window.__FU19 && Date.now() - __FU19 < 1500) return true; if (!sel) { UI.toast("這題是「是符」轉來的：請到整頁把符框好（按 E），或先勾一個框法再確定"); return true; } return false; };
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-a="okVer"]'); if (!b) return; const S = P(), t = taskById(S.curT); if (!t || !isFu(t)) return;
    const sel = S.sel3 && S.sel3.t === t.id && S.sel3.k && S.sel3.k.length; if (!sel) { e.preventDefault(); e.stopImmediatePropagation(); UI.toast("這題是「是符」轉來的：請到整頁把符框好（按 E），或先勾一個框法再確定"); } }, true);
  /* P19FU：之前被自動寫成「對：你的」的（轉過去 5 秒內、沒勾框法的「選 mine」）改回待決定：寫「需重看」標記，答案留著不刪 */
  function healAuto() { const F = D().fuTasks || {}, K = D().coll || {}, J = D().jdg || {}, R = D().rv = D().rv || {}; let n = 0;
    Object.entries(F).forEach(([cid, cd]) => { if (!cd || cd.back) return; const j = J[cd.id], o = K[cid] || {}; if (!j || j.v !== "選" || j.pick !== "mine" || !o.toFrame) return;
      if (j.at - o.toFrame > 5000 || j.at < o.toFrame) return; const r = R[cd.id]; if (r && r.at >= j.at) return;
      R[cd.id] = { at: Date.now(), why: "是符轉來時被自動填成「對：你的」，已改回待決定（原答案還在）", by: "校勘台19.0" }; n++; });
    if (n) { (D().log = D().log || []).push({ at: Date.now(), act: "校框：自動填答改回待決定", n }); UI.changed(); } return n; }
  window.__FUHEAL19 = healAuto;
  { const iv = setInterval(() => { try { if (window.__CLOUD_OK && UI.cloud && UI.cloud.rev > 0 && !UI.cloud.busy) { clearInterval(iv); healAuto(); } } catch (e) {} }, 1500); }
  inject();
  let q = false; new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { inject(); mark(); tag(); backBar(); } catch (e) {} }); }).observe(document.getElementById("main"), { childList: true, subtree: true });
  window.__PV12FU = { inject, cardOf, peersOf, pidOf };
})();
