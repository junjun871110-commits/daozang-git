/* ===== 道藏校勘台 預覽頁 v04 加掛（pv4.js v01，2026-11-26）=====
 * 在 v03（舊台畫面原樣）上加：
 *   1. 卷列（全部／卷232～卷240／其他，含各卷待決定數；15.0 v01 加卷235～240）：只篩選清單，不動舊台按鈕位置（接在「版本」那組後面）。
 *   2. 一鍵看原寸（🔍 原寸 按鈕＋O 鍵）：宮內廳有 6600 寬原寸素材的頁換原寸；其他本用整頁原圖。
 *   3. 校框數字欄（整頁修框選中一框時：x／y／寬／高，按 Enter 或離開欄位就改，走舊台 setBox，記修框紀錄、可 ⌘Z）。
 *   4. 各本看過才可確認（R105）：校字題三本影像卡片每一張都要在畫面上出現過，才能按「確認這題」。
 *   5. 「5 都對」或勾多格遇到四版面框不同：先跳說明（哪幾版不同、差幾框），讓 Jun 選一版、去整頁修框或取消；不再無聲退回待決定。
 *   6. 淘汰項先隱藏（不刪程式）：匯入 JSON、定義題、清空要改清單的決定、新分工、校勘記 CSV。
 * 用到舊台全域：UI、P、D、PG、TL、taskById、pickConflict、panelBoxes、selP、setBox、KINDS、KN、collAll、cok、visibleTasks、collNavRaw、catfCounts。
 */
(function () {
  const M = window.PV4MAP || { vol: {}, orig: {} };
  /* 15.0 v01（2026-11-28）：卷列加卷235～卷240；頁的卷別先查 PV4MAP.vol，查不到再看 PAGES 說明的「【卷N】」 */
  const VOLS = ["全部", "卷232", "卷233", "卷234", "卷235", "卷236", "卷237", "卷238", "卷239", "卷240", "其他"];
  let pvN = -1, pvV = {};
  function pageVolMap() { const A = window.PAGES || []; if (A.length !== pvN) { pvN = A.length; pvV = {}; for (const q of A) { const m = /【(卷\d+)】/.exec((q && q.full) || ""); if (m) pvV[q.id] = m[1]; } } return pvV; }
  const volOfPage = id => (M.vol[id] || [])[0] || pageVolMap()[id] || "其他";
  const volOfColl = c => c.vol || ("卷" + String(c.id).slice(1, 4));
  /* M1FUVOL 27.0：是符轉來的校框題跟來源校字卡同卷（跨卷頁 volOfPage 只給前一卷） */
  let fuN = -1, fuM = {}; const collById = id => { const A = window.COLL || []; if (A.length !== fuN) { fuN = A.length; fuM = {}; A.forEach(c => { fuM[c.id] = c; }); } return fuM[id]; };
  const volOfTask = t => { { const c0 = t && t.cards && t.cards.find(x => x.vol30); if (c0 && VOLS.includes(c0.vol30)) return c0.vol30; }   /* M22-30.0：卡片指到舊 id 頁時，卷別照卡片 */ const c = t && t.cards && t.cards.find(x => /#fu-/.test(x.id)); if (c) { const cid = c.id.split("#fu-")[1], cc = collById(cid), v = cc ? volOfColl(cc) : ("卷" + String(cid).slice(1, 4)); if (/^卷\d+$/.test(v) && VOLS.includes(v)) return v; } return volOfPage(t.page); };
  const curVol = () => P().pvVol || "全部";
  const okV = v => curVol() === "全部" || curVol() === v;
  const T = s => String(s ?? "");
  const esc = s => T(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  /* ---------- 1. 卷列 ---------- */
  const oVT = window.visibleTasks, oCN = window.collNavRaw, oCC = window.catfCounts;
  window.visibleTasks = function () { return oVT.apply(this, arguments).filter(t => okV(volOfTask(t))); };
  window.collNavRaw = function () { return oCN.apply(this, arguments).filter(c => okV(volOfColl(c))); };
  /* VOLTODO-18.0：本卷未答（校框＋校字，含需重看）只有這一份；卷列數字、「下一題」、本卷完成提示都用它 */
  const volC2 = c => { const v = volOfColl(c); return VOLS.includes(v) && v !== "全部" ? v : "其他"; };
  function volTodo(v) { const K = D().coll || {}; return { 框: TL().filter(t => !tDone(t) && (v === "全部" || volOfTask(t) === v)), 字: collAll().filter(c => !cok(K[c.id]) && (v === "全部" || volC2(c) === v)) }; }
  window.__VOLTODO = volTodo;
  function volCounts() { const n = Object.fromEntries(VOLS.map(v => [v, 0])), K = D().coll || {};
    for (const t of TL()) if (!tDone(t) && !(window.__M19 && __M19.tCJ(t))) { n[volOfTask(t)]++; n["全部"]++; }   /* M19B */
    for (const c of collAll()) if (!cok(K[c.id]) && !(window.__M19 && __M19.CJ.has(c.id))) { n[volC2(c)]++; n["全部"]++; }   /* M19B2 */
    return n; }
  function pvRow() { let r = document.getElementById("pvRow"); if (r) return r; const bar = document.querySelector("header .bar"); if (!bar) return null;
    r = document.createElement("div"); r.id = "pvRow"; r.className = "bar pvrow"; r.innerHTML = '<span class="tvleg">卷：</span><div class="seg" id="pvVolSeg" role="group" aria-label="卷"></div><span class="sep"></span>'; bar.after(r); return r; }
  function volBar() { const r = pvRow(); if (!r) return; const g = document.getElementById("pvVolSeg"), n = volCounts();
    const html = VOLS.map(v => `<button type="button" data-a="pvVol" data-v="${v}" aria-pressed="${curVol() === v}" title="${v === "全部" ? "所有卷" : v === "其他" ? "沒有卷別的舊題（盲測頁等）" : "只看" + v}；待確認 ${n[v]}／全部 ${window.__M18 ? __M18.all(v) : "?"}（校框＋校字）">${v} ${n[v]}</button>`).join("");
    if (g.innerHTML !== html) g.innerHTML = html; }
  window.catfCounts = function () { const r = oCC.apply(this, arguments); try { volBar(); } catch (e) {} return r; };
  UI.act("pvVol", el => { P().pvVol = el.dataset.v; UI.prefChanged(); UI.rerender(null); volBar(); UI.toast(el.dataset.v === "全部" ? "顯示所有卷" : "只看" + el.dataset.v); });

  /* ---------- 2. 原寸 ---------- */
  const origOf = (p, im) => (window.DZI && PG[p] ? DZI.page(PG[p]).full : "") || M.orig[p] || (im && im.dataset.full) || "";   /* IMG-16.0：原寸圖由影像層給 */
  function applyFull() {
    const on = !!P().pvFull, b = document.getElementById("pvFullBtn");
    if (b) { b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "🔍 原寸（開）" : "🔍 原寸"; }
    const im = document.querySelector("#pgbox img.pgimg"), pid = P().page; if (!im || !pid) return;
    if (on) { const u = origOf(pid, im); if (u && im.getAttribute("src") !== u) { im.dataset.pvSmall = im.dataset.pvSmall || im.getAttribute("src"); im.dataset.full = u; im.src = u; }
      document.querySelectorAll("#pgbox img.nbimg[data-full]").forEach(x => { if (x.getAttribute("src") !== x.dataset.full) x.src = x.dataset.full; }); }   /* IMG-16.0：鄰頁也換原寸，接縫兩邊同一解析度 */
  }
  function fullBtn() { if (document.getElementById("pvFullBtn")) return; const r = pvRow(); if (!r) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "pvFullBtn"; b.dataset.a = "pvFull"; b.className = "quiet";
    b.title = "整頁換成原寸原圖（宮內廳 6600 寬）；再按回縮小圖（O）"; r.append(b); applyFull(); }
  function toggleFull() { P().pvFull = !P().pvFull; UI.prefChanged(); if (!P().pvFull) UI.rerender(null); applyFull();
    const im = document.querySelector("#pgbox img.pgimg");
    UI.toast(P().pvFull ? (im ? "已換原寸原圖（載入中）" : "原寸已開：到整頁或整頁修框就會用原圖") : "回到縮小圖"); }
  UI.act("pvFull", toggleFull);
  UI.key("o", "原寸原圖開／關（整頁、整頁修框）", e => toggleFull());

  /* ---------- 3. 校框數字欄 ---------- */
  function numPanel() {
    const old = document.getElementById("pvNum"); const s = (P().edit && typeof selP === "function") ? selP() : null;
    if (!s) { if (old) old.remove(); return; }
    const pd = document.querySelector('#main [data-a="pageDone"]'), host = (pd && pd.nextElementSibling) || document.querySelector("#main .modebadge") || document.querySelector("#main .mrow2"); if (!host) { if (old) old.remove(); return; }
    const b = s.b, sig = [s.p.id, s.r, b.x, b.y, b.w, b.h, b.kind].join("|");
    if (old && old.dataset.sig === sig && old.isConnected) return;
    if (old && old.contains(document.activeElement)) return;
    const w = document.createElement("span"); w.id = "pvNum"; w.className = "pvnum"; w.dataset.sig = sig;
    w.innerHTML = `<span class="tvleg">選中框（${esc(KN(b.kind))}）</span>` + [["x", "x"], ["y", "y"], ["w", "寬"], ["h", "高"]].map(([k, l]) =>
      `<label><span>${l}</span><input class="in" type="number" inputmode="numeric" step="1" min="0" data-k="pvnum-${k}" data-f="${k}" value="${Math.round(b[k])}" aria-label="框的${l}"></label>`).join("");
    if (old) old.replaceWith(w); else host.after(w);
  }
  document.addEventListener("change", e => { const i = e.target; if (!i.matches || !i.matches("#pvNum input[data-f]")) return; const s = selP(); if (!s) return;
    const v = Math.round(+i.value); if (!isFinite(v) || v < 0) { UI.toast("要填 0 以上的整數", { type: "error" }); i.value = Math.round(s.b[i.dataset.f]); return; }
    if (v === Math.round(s.b[i.dataset.f])) return;
    setBox(s.p, s.r, { ...s.b, [i.dataset.f]: v }, "改數字（" + ({ x: "x", y: "y", w: "寬", h: "高" })[i.dataset.f] + "）");
    UI.rerender(null); UI.toast("已改框的" + ({ x: "x", y: "y", w: "寬", h: "高" })[i.dataset.f] + "：" + v, { action: { label: "復原", fn: UI.undo } }); });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches && e.target.matches("#pvNum input")) { e.preventDefault(); e.stopPropagation(); e.target.blur(); } }, true);

  /* ---------- 4. R105 各本看過才可確認 ---------- */
  const SEEN = new Map(); let IO = null;
  function watchCards() { const cur = P().ccur; if (!cur) return; if (!SEEN.has(cur)) SEEN.set(cur, new Set());
    if (!IO) IO = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting && x.intersectionRatio >= 0.5) { const cv = x.target; (SEEN.get(cv.dataset.ci) || SEEN.set(cv.dataset.ci, new Set()).get(cv.dataset.ci)).add(cv.dataset.ed); okBtn(); } }), { threshold: [0, 0.5, 1] });
    document.querySelectorAll("canvas.cpcv[data-ci][data-ed]").forEach(cv => { if (!cv.__pvio) { cv.__pvio = 1; IO.observe(cv); } }); okBtn(); }
  function unseen() { const cur = P().ccur, all = [...document.querySelectorAll(`canvas.cpcv[data-ci="${CSS.escape(cur || "")}"]`)].map(c => c.dataset.ed), s = SEEN.get(cur) || new Set();
    return [...new Set(all)].filter(e => !s.has(e)); }
  function okBtn() { const b = document.querySelector('[data-a="cok"]'); if (!b) return; const u = unseen();
    b.dataset.pvUnseen = u.join("、"); b.classList.toggle("pvwait", !!u.length);
    let n = document.getElementById("pvSeenNote"); if (u.length) { if (!n) { n = document.createElement("span"); n.id = "pvSeenNote"; n.className = "tvleg"; b.after(n); } n.textContent = "還沒看到：" + u.join("、"); } else if (n) n.remove(); }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-a="cok"]'); if (!b) return; const u = unseen();
    if (u.length) { e.preventDefault(); e.stopImmediatePropagation(); UI.toast("每一本的影像都要看過才能確認：還沒看到 " + u.join("、") + "（往下捲到那本的卡片）", { type: "error" });
      const cv = document.querySelector(`canvas.cpcv[data-ci="${CSS.escape(P().ccur)}"][data-ed="${CSS.escape(u[0])}"]`); if (cv) cv.scrollIntoView({ block: "center", behavior: "smooth" }); } }, true);

  /* ---------- 5. 四版面框不同 ---------- */
  const VN = { mine: "你的框", claude: "Claude 一", claude2: "Claude 二", prog: "程式的框" };
  const near = (a, b) => b[4] === a[4] && Math.abs(b[0] - a[0]) <= 6 && Math.abs(b[1] - a[1]) <= 6 && Math.abs(b[2] - a[2]) <= 8 && Math.abs(b[3] - a[3]) <= 8;
  const diffN = (A, B) => { const used = new Set(); let n = 0; for (const a of A) { const j = B.findIndex((b, i) => !used.has(i) && near(a, b)); if (j < 0) n++; else used.add(j); } return n; };
  async function chooseOne(t, keys) {
    const L = keys.map(k => [k, panelBoxes(t, k)]).filter(x => x[1]), mine = (L.find(x => x[0] === "mine") || [])[1] || L[0][1];
    const box = document.createElement("div");
    box.innerHTML = `<p>勾的這幾版框不一樣，不能一起當答案（Jun 11/19 13:09：勾的格子框不一樣就不記）。請選一版當答案，或到整頁修框自己修。</p>
      <table class="keys"><thead><tr><th>版面</th><th>框數</th><th>跟你的框不同</th><th></th></tr></thead><tbody>${L.map(([k, B]) =>
        `<tr><td>${VN[k]}</td><td>${B.length}</td><td>${k === "mine" ? "—" : (diffN(B, mine) + diffN(mine, B)) + " 框"}</td><td><button type="button" class="pvpick" data-k="${k}">只選${VN[k]}</button></td></tr>`).join("")}</tbody></table>
      <div class="pvacts"><button type="button" class="pvedit">到整頁修框（從你的框改）</button></div>`;
    UI.info("四版面的框不一樣", box, { ok: "取消，留在這題" });
    box.addEventListener("click", async ev => { const pk = ev.target.closest(".pvpick"), ed = ev.target.closest(".pvedit"); if (!pk && !ed) return;
      const d = document.querySelector("dialog[open]"); if (d) d.close();
      if (ed) { const b = document.querySelector('[data-a="editFrom"]'); if (b) b.click(); return; }
      P().sel3 = { t: t.id, k: [pk.dataset.k] }; UI.prefChanged(); UI.rerender(null); await new Promise(r => setTimeout(r, 30));
      const ok = document.querySelector('[data-a="okVer"]'); if (ok && !ok.disabled) ok.click(); else UI.toast("請在版面上勾「" + VN[pk.dataset.k] + "」再按確定", { type: "error" }); });
  }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-a="pickVer"][data-v="all"],[data-a="okVer"]'); if (!b || b.disabled) return;
    const t = taskById(P().curT); if (!t) return;
    const keys = b.dataset.a === "okVer" ? ((P().sel3 || {}).k || []) : [...document.querySelectorAll('[data-a="togVer"]')].map(x => x.dataset.v);
    if (keys.length < 2) return; let c = null; try { c = pickConflict(t, keys); } catch (er) {} if (!c) return;
    e.preventDefault(); e.stopImmediatePropagation(); chooseOne(t, c); }, true);

  /* ---------- 6. 淘汰項隱藏（G 切換跳過定義題） ---------- */
  document.addEventListener("keydown", e => { if (e.key !== "g" && e.key !== "G" || e.metaKey || e.ctrlKey || e.altKey) return; const t = e.target; if (t && t.matches && t.matches("input,textarea,select,[contenteditable]")) return;
    e.preventDefault(); e.stopImmediatePropagation(); const order = ["cards", "pages", "text"], i = order.indexOf(P().view || "cards"); const b = document.querySelector(`[data-a="view"][data-v="${order[(i + 1) % order.length]}"]`); if (b) b.click(); }, true);

  function noV16() { const b = document.querySelector('[data-a="ver"][data-v="16"][aria-pressed="true"]'); if (!b) return; const m = document.querySelector('[data-a="ver"][data-v="13"]'); if (m) { m.click(); UI.toast("「新分工」已停用（淘汰項），改顯示「我的修框」"); } }
  /* ---------- 每次重繪後補上 ---------- */
  let qd = false; const after = () => { if (qd) return; qd = true; requestAnimationFrame(() => { qd = false; try { noV16(); volBar(); fullBtn(); applyFull(); numPanel(); watchCards(); } catch (e) { console.warn("[pv4]", e); } }); };
  new MutationObserver(after).observe(document.getElementById("main"), { childList: true, subtree: true });
  after();
  window.__PV4 = { volOfPage, volOfTask, volOfColl: volC2, volTodo, volCounts, unseen, SEEN };
})();
