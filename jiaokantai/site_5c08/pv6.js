/* ===== 道藏校勘台 預覽頁 v06（pv6.js v01，2026-11-26）=====
 * 1. 整頁頁籤重做（Jun 17:33「照做」）：只列目前卷、預設只列有題的頁（「全部頁」開關）、頁名用頁說明換成本名、照書排序、一個色點、平常收起成一行。
 * 2. 校框題鍵盤跟校字一致（Jun 17:35）：Enter＝這題完成、下一個待決定；↓／J 下一題、↑／K 上一題；E＝到整頁修這一題；⌘Enter 照留。
 * 頁的本名、卷別、原寸對照在 pv6map.js（build_v06.py 由頁說明產生，不靠 id）。
 */
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const M = window.PV6MAP || {}, EDS = ["宮內廳", "白雲觀", "中華", "涵芬樓", "三家本"];   /* v16：版本順序統一 */
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const vol4 = id => { const v = window.__PV4 && window.__PV4.volOfPage ? window.__PV4.volOfPage(id) : "其他"; return v && v !== "其他" ? [v] : []; };   // 15.0 v01（11/28）：PV6MAP 沒有的新頁（卷235～240）照 pv4 判卷
  const info = id => M[id] || { ed: (PG[id] || {}).ed, name: id, key: [0, 0], vol: vol4(id), tip: (PG[id] || {}).full || id };
  const vol = () => P().pvVol || "全部";
  const inVol = id => { const g0 = ((window.PV15PG || {}).pages || {})[id]; if (g0 && g0.dup) return false;   /* P20STD：複本頁（同號舊頁）整頁不列，題目仍跟正本同卷 */ const v = [...new Set((info(id).vol || []).concat(vol4(id)))]; return vol() === "全部" ? v.length > 0 : vol() === "其他" ? !v.length : v.includes(vol()); };   /* KQ-17.0：卷別併用 pv4（清單用的那一套），兩邊任一說在本卷就不自動換頁 */

  /* ---------- 頁的題數與狀態 ---------- */
  function stats() { const S = {}; const g = id => S[id] || (S[id] = { n: 0, p: 0 });
    TL().forEach(t => { const s = g(t.page); s.n++; if (!tDone(t)) s.p++; });
    const K = D().coll || {}; collAll().forEach(c => { const pg = new Set(Object.values(c.v || {}).map(r => r && r.p).filter(Boolean)); pg.forEach(id => { const s = g(id); s.n++; if (!cok(K[c.id])) s.p++; }); });
    return S; }
  function pageList(all) { const S = stats(), cur = P().page;
    return (window.PAGES || []).filter(p => inVol(p.id) && (all || (S[p.id] && S[p.id].n) || p.id === cur))
      .sort((a, b) => EDS.indexOf(info(a.id).ed) - EDS.indexOf(info(b.id).ed) || info(a.id).key[0] - info(b.id).key[0] || info(a.id).key[1] - info(b.id).key[1])
      .map(p => ({ id: p.id, ...info(p.id), s: S[p.id] || { n: 0, p: 0 } })); }

  /* ---------- 頁籤區（v08：Jun 11/26 18:33）三層固定：①本（分頁籤、單選）②狀態（小篩選鈕＋數字）③頁（只列這本＋這狀態）。
     目前頁永遠和篩選一致：換本、換狀態就開該條件的第一頁；條件 0 頁時保留目前頁並寫「這個條件沒有頁」。
     從別處換到篩選外的頁（例如從題目跳過來）：本跟著那頁、狀態改成那頁自己的狀態。 ---------- */
  const STS = ["全部", "待決定", "還沒打開", "做完", "沒題", "未檢查", "已檢查", "需重看"];   // v15：整頁檢查狀態併進同一排狀態篩選
  const ckOf = id => window.__PV15CK ? __PV15CK(id) : "未檢查";
  const stOf = (x, seen) => { const c = ckOf(x.id); return { 全部: true, 待決定: x.s.p > 0, 還沒打開: x.s.p > 0 && !seen[x.id], 做完: x.s.n > 0 && !x.s.p, 沒題: !x.s.n, 未檢查: c === "未檢查", 已檢查: c === "已檢查", 需重看: c === "需重看" }; };
  const ownSt = (x, seen) => x.s.p > 0 ? (seen[x.id] ? "待決定" : "還沒打開") : x.s.n ? "做完" : "沒題";
  let lastPage = null, sticky = null;
  window.__PV8T = { STS, EDS, stOf, apply: () => applyFilter(), counts: () => { const t = window.__PV8T.last; if (!t) return null; const sn = P().pvSeen || {};
    return { ed: Object.fromEntries(EDS.map(e => [e, t.A.filter(x => x.ed === e && t.has(x, t.st)).length])), st: Object.fromEntries(STS.map(s => [s, t.byEd.filter(x => t.has(x, s)).length])), shown: t.L.length }; } };
  function tabs() {
    const head = $("#main .pvhead"); if (!head) return;
    const cur = P().page; if (!cur) return;
    const A = pageList(true);
    const dupTask = (() => { try { const g = ((window.PV15PG || {}).pages || {})[cur], tk = P().task && taskById(P().task); return !!(g && g.dup && tk && tk.page === cur); } catch (e) { return false; } })();   /* M2DUPTASK 27.0：複本頁上正在修的題，不自動換頁 */
    if (!inVol(cur) && A.length && !dupTask) { const sn = P().pvSeen || {}, e0 = P().pv7Ed, s0 = STS.includes(P().pv7St) ? P().pv7St : "待決定";
      const F = A.filter(x => x.ed === e0 && stOf(x, sn)[s0]); const f = F[0] || A.find(x => x.id !== cur) || A[0];
      if (f && f.id !== cur) { P().page = f.id; if (F[0]) lastPage = f.id; UI.prefChanged(); UI.rerender(null); UI.toast("已換到" + vol() + "：" + f.ed + " " + f.name); return; } }
    const seen = P().pvSeen || {}, open = !!P().pv6Open, me = info(cur);
    const meX = A.find(x => x.id === cur) || { ...me, id: cur, s: stats()[cur] || { n: 0, p: 0 } };
    let st = STS.includes(P().pv7St) ? P().pv7St : "待決定", ed = EDS.includes(P().pv7Ed) ? P().pv7Ed : me.ed;
    // 從別處換頁到篩選外：本跟著頁、狀態用那頁自己的狀態
    if (window.__PV8T.enter) { window.__PV8T.enter = false;   // 從別的檢視切進整頁：照共用列的本、狀態開第一頁
      const F = A.filter(x => x.ed === ed && stOf(x, seen)[st]);
      if (F.length && !F.some(x => x.id === cur)) { P().page = F[0].id; lastPage = F[0].id; sticky = F[0].id + "|" + st; UI.prefChanged(); UI.rerender(null); return; }
      lastPage = cur; }
    if (lastPage !== cur && (ed !== me.ed || !stOf(meX, seen)[st])) {
      if (ed !== me.ed) ed = me.ed;
      if (!stOf(meX, seen)[st]) st = ownSt(meX, seen);
      P().pv7Ed = ed; P().pv7St = st; UI.prefChanged();
    }
    if (lastPage !== cur) sticky = stOf(meX, seen)[st] ? cur + "|" + st : null;
    lastPage = cur;
    const has = (x, s) => stOf(x, seen)[s] || (sticky === x.id + "|" + s);   // 剛打開、剛做完的目前頁仍算在原條件裡
    const byEd = A.filter(x => x.ed === ed), L = byEd.filter(x => has(x, st));
    const dot = x => `<i class="pv6dot ${x.s.p ? "pend" : x.s.n ? "done" : "none"}${x.s.p && !seen[x.id] ? " new" : ""}" aria-hidden="true"></i>`;
    const tip = x => `${x.tip}｜${x.s.n ? `題 ${x.s.n}，待決定 ${x.s.p}` : "沒有題"}${x.s.p && !seen[x.id] ? "｜還沒打開過" : ""}`;
    // v08 共用篩選列（Jun 18:35）：本、狀態移到頂端共用列；這裡只剩頁列
    window.__PV8T.last = { ed, st, A, byEd, L, has, cur };
    let h = `<div class="pv8pgrow"><span class="pv8lab">頁</span>` + (!L.length ? `<span class="pv7none">這個條件沒有頁（目前頁照留：${esc(me.ed)} ${esc(me.name)}）</span>`
      : `<div class="pv6pgs pv8pgs" role="tablist" aria-label="${esc(ed)}・${esc(st)}">` + withMiss(L, ed, st).map(x => x.miss
          ? `<button type="button" class="pv15miss" disabled title="${esc(x.label)}：${x.why === "原書缺頁" ? "原書缺頁（範圍內查不到這頁影像，也不在定本頁表）" : "這頁沒載入校勘台（原書有、NAS 有影像，只是還沒放進校勘台）"}">${esc(x.name)}<small>${x.why === "原書缺頁" ? "原書缺頁" : "沒載入"}</small></button>`   /* v16：佔位分兩種 */
          : `<button type="button" role="tab" data-a="page" data-id="${esc(x.id)}" aria-selected="${x.id === cur}" title="${esc(tip(x))}">${dot(x)}${esc(x.name)}${x.s.n ? `<small>${x.s.p || x.s.n}</small>` : ""}</button>`).join("") + `</div>`) + `</div>`;
    let box = $("#pv6tabs"); if (!box) { box = document.createElement("div"); box.id = "pv6tabs"; head.prepend(box); }
    if (box.__h !== h) { box.innerHTML = h; box.__h = h; }
    if (window.__PV8BAR) window.__PV8BAR();
  }
  // v15：本卷範圍內沒有影像的頁放「缺頁（未載入）」佔位（只在狀態＝全部時），照書序插入
  function withMiss(L, ed, st) { const G = window.PV15PG; if (!G || st !== "全部" || vol() === "全部" || vol() === "其他") return L;
    const ms = (G.miss[ed + "|" + vol()] || []).map(n => { const k = n.split("-").map(Number); return { miss: true, name: n, label: ed + " " + n, key: k.length > 1 ? k : [0, k[0]], why: ((G.why || {})[ed + "|" + vol()] || {})[n] || "沒載入校勘台" }; });
    if (!ms.length) return L; const kk = x => x.miss ? x.key : (G.pages[x.id] ? G.pages[x.id].key.slice(1) : info(x.id).key);
    return L.concat(ms).sort((a, b) => { const A = kk(a), B = kk(b); return A[0] - B[0] || A[1] - B[1]; }); }
  const dotLeg = s => `<i class="pv6dot ${s === "沒題" ? "none" : s === "做完" ? "done" : s === "還沒打開" ? "pend new" : "pend"}" aria-hidden="true"></i>`;
  // 換本／換狀態：開該條件的第一頁（0 頁就留在目前頁）
  function applyFilter() { sticky = null; const seen = P().pvSeen || {}, A = pageList(true), ed = P().pv7Ed, st = P().pv7St;
    const L = A.filter(x => x.ed === ed && stOf(x, seen)[st]);
    if (L.length && !L.some(x => x.id === P().page)) { P().page = L[0].id; lastPage = L[0].id; sticky = L[0].id + "|" + st; UI.prefChanged(); UI.rerender(null); }
    else { lastPage = P().page; if (L.some(x => x.id === P().page)) sticky = P().page + "|" + st; UI.prefChanged(); tabs(); } }
  UI.act("pv6Tog", () => { P().pv6Open = !P().pv6Open; UI.prefChanged(); tabs(); });


  /* ---------- 校框題鍵盤（跟校字一致） ---------- */
  const inCards = () => (P().view || "cards") === "cards" && (P().catf || "全部") !== "字" && !!$("#main [data-a='okVer']");
  const inList = () => (P().view || "cards") === "cards" && (P().catf || "全部") !== "字" && !!$("#main nav.col.list"); /* K1LIST 26.0 */ const inColl = () => (P().view || "cards") === "cards" && (P().catf || "全部") === "字";
  const busy = e => { const t = e.target; return e.isComposing || e.keyCode === 229 || $("dialog[open]") || (t && t.closest && t.closest("input,textarea,select,[contenteditable],.cpz,.cpbox input")) || P().drawing || P().edit; };
  function goTask(step, pendingOnly) { const L = visibleTasks(), i = L.findIndex(t => t.id === P().curT);
    let j = i + step; if (pendingOnly) { const t0 = taskById(P().curT), n = window.__NX18 && t0 ? __NX18(t0) : L.slice(i + 1).find(t => !tDone(t)); if (!n) { if (window.__Q18 && t0) __Q18.empty("框", t0); else UI.toast("後面沒有待決定的題了（已是最後一題）"); return; }   /* NX-18.0 */ P().curT = n.id; }
    else { if (j < 0 || j >= L.length) { UI.toast(j < 0 ? "已是第一題" : "已是最後一題"); return; } P().curT = L[j].id; }
    P().sel3 = null; UI.prefChanged(); UI.rerender(null); const a = $('[data-a="pickT"][aria-current="true"]'); if (a) (window.__LSCROLL ? __LSCROLL(null, a) : a.scrollIntoView({ block: "nearest" })); /* P19KEY */ }
  function enterCards() { const t = taskById(P().curT); if (!t) return;
    if (window.__FUBLOCK && __FUBLOCK(t)) return;   /* P19FU：是符轉來的題，Enter 不能直接「照你的框」 */
    if (tDone(t)) { goTask(1, true); return; }
    const S = P().sel3, ks = S && S.t === t.id && S.k && S.k.length ? S.k : ["mine"];
    P().sel3 = { t: t.id, k: ks }; UI.prefChanged(); UI.rerender(null);
    setTimeout(() => { const ok = $('[data-a="okVer"]'); if (ok && !ok.disabled) ok.click(); else UI.toast("這題不能直接確定，請勾版面或按 E 到整頁修", { type: "error" }); }, 30); }
  document.addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key; if (!["Enter", "ArrowDown", "ArrowUp", "j", "k", "J", "K", "e", "E"].includes(k)) return;
    if (busy(e)) return;
    if (inCards()) {
      if (k === "Enter" && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); enterCards(); return; }
      if (k === "ArrowDown" || k === "j" || k === "J") { e.preventDefault(); e.stopImmediatePropagation(); goTask(1); return; }
      if (k === "ArrowUp" || k === "k" || k === "K") { e.preventDefault(); e.stopImmediatePropagation(); goTask(-1); return; }
      if (k === "e" || k === "E") { const b = $('[data-a="editFrom"]'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } return; }
    } else if (inList() && (k === "ArrowDown" || k === "j" || k === "J" || k === "ArrowUp" || k === "k" || k === "K")) { e.preventDefault(); e.stopImmediatePropagation(); goTask(k === "ArrowDown" || k === "j" || k === "J" ? 1 : -1); return; /* K1LIST：已答的題（沒有確定鈕）也照樣換題 */
    } else if (inColl()) {
      if (k === "ArrowDown" || k === "j" || k === "J" || k === "ArrowUp" || k === "k" || k === "K") { const b = $(`[data-a="cgo"][data-v="${k === "ArrowDown" || k === "j" || k === "J" ? 1 : -1}"]`); if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } }
    }
  }, true);
  function labels() { const ok = $('[data-a="okVer"]'); if (ok && !/Enter/.test(ok.textContent)) { ok.textContent = "✓ 確定（Enter）"; ok.title = "勾的那格當答案並跳下一個待決定；沒勾就照你的框（Enter）"; }
    const ef = $('[data-a="editFrom"]'); if (ef && !/（E）/.test(ef.title || "")) ef.title = (ef.title || "到整頁修這一題") + "（E）"; }

  try { if (!P().v16seen) { P().v16seen = 1; P().ver = "13"; UI.prefChanged(); } } catch (e) {}   /* 新分工已停用：不再第一次開整頁就跳到新分工 */
  let q = false; const after = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { tabs(); labels(); } catch (e) { console.warn("[pv6]", e); } }); };
  new MutationObserver(after).observe(document.getElementById("main"), { childList: true, subtree: true });
  after();
  window.__PV6 = { pageList, stats, info, goTask };
})();
