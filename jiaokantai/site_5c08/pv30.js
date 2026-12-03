/* pv30.js（校勘台系統 30.0）
 * M23（K7，1320 收件第二節、1150 收件第二節之4）：校字按「是符」或定本填〔符…〕再按「確認這題」→ 已轉校框，但畫面沒停在那張校框卡。
 *   實測原因（rev36936 真答案灌本機）：
 *   1. 從逐字／整頁「回這題」進來的（pv8Ret），pv8 在 260 毫秒後把畫面帶回逐字，蓋掉 pv12fu 的跳轉。
 *   2. 目標校框卡不在目前清單（已有舊答案算已完成、卷別或搜尋篩掉）時，清單重畫會把目前題改成清單第一題，跑到別卷的題。
 *   做法：有轉校框時，先取消 pv8 回逐字；500 毫秒後確認畫面停在那張卡，不在就把篩選放寬到看得到它（已完成→全部；卷別→全部；清掉搜尋字），再選它。不改資料、不寫答案。
 */
(function () {
  if (typeof UI === "undefined" || typeof P !== "function") return;
  const vis = id => { try { return visibleTasks().some(t => t.id === id); } catch (e) { return false; } };
  function ensure(tid, cid) { const S = P(); const t = (typeof taskById === "function" ? taskById(tid) : null) || TL().find(x => x.id === tid); if (!t) return;
    if (!S.fuBack || S.fuBack.from !== cid) return;   /* Jun 已經按「回校字」或換題，不再拉 */
    let ch = false; const set = (k, v) => { if (S[k] !== v) { S[k] = v; ch = true; } };
    set("view", "cards"); set("catf", "框"); set("edf", "全部"); set("pv10K", "全部");
    if (!vis(tid) && typeof tDone === "function" && tDone(t)) set("jf2", "all");
    if (!vis(tid)) set("pvVol", "全部");
    if (!vis(tid) && S.pv15q) set("pv15q", "");
    if (!vis(tid) && S.jf2 !== "all") set("jf2", "all");
    set("curT", tid); S.pv8Ret = null;
    window.__M23 = { tid, fixed: ch, vis: vis(tid), at: Date.now() };
    if (ch) { UI.prefChanged(); UI.rerender(null); requestAnimationFrame(() => { const el = document.querySelector('#main nav.col.list [data-id="' + (window.CSS && CSS.escape ? CSS.escape(tid) : tid) + '"]'); if (el) (window.__LSCROLL ? __LSCROLL(null, el) : el.scrollIntoView({ block: "nearest" })); }); } }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-a="cok"]'); if (!b || b.disabled) return;
    const prev = window.__pv12fuLast, cid = P().ccur;
    setTimeout(() => { const L = window.__pv12fuLast; if (L && L !== prev && L.id === cid && L.task) P().pv8Ret = null; }, 120);
    setTimeout(() => { const L = window.__pv12fuLast; if (L && L !== prev && L.id === cid && L.task) ensure(L.task, cid); }, 500);
  }, true);
})();
