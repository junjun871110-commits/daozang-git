/* ===== 道藏校勘台 正式台 18.0（pv18.js v01，2026-11-28；校勘台系統 18.0 第一批：第一、六、九節）=====
 * 一、「下一題」只認一份名單（NX18）：本卷、未答（含需重看）、和卷列數字同一來源（pv4 的 __VOLTODO）。
 *     答完自動前進、Enter、J：只在「本卷＋目前篩選」裡找下一題（往後找，再從頭找），絕不跳卷。
 *     目前篩選沒題了：浮動提示「本卷還有 N 題在其他類別」讓 Jun 選；本卷全部答完才問「前往下一卷？」，由 Jun 按。
 * 六、復原寫成新紀錄（UNDO18）：紀錄只增不改——復原不刪紀錄，另寫一筆「撤回」（帶復原後的狀態），答案時間改成現在；
 *     雲端合併、healColl 重播都以最新一筆為準，不會被舊的「已答」蓋回。復原不自動前進，題目留在清單（待答）。
 * 九、是符轉回校字（FUB18）：校框題上「轉回校字」→ 寫一筆「轉回校字」紀錄；校字題回清單（待答），原填的字、IDS、符內字都保留。
 * 多帳號（未來需求）：新寫的紀錄都帶 by（現在一律 "Jun"）；個人畫面設定照舊放 P()，共用資料放 D()。
 */
(function () {
  if (typeof UI === "undefined" || typeof TL !== "function") return;
  const BY = "Jun";
  const VOLS = ["卷232", "卷233", "卷234", "卷235", "卷236", "卷237", "卷238", "卷239", "卷240", "其他"];
  const volP = pg => (window.__PV4 ? __PV4.volOfPage(pg) : "其他");
  const volTk = t => (window.__PV4 ? (__PV4.volOfTask ? __PV4.volOfTask(t) : __PV4.volOfPage(t.page)) : "其他");   /* M1FUVOL 27.0 */
  const volCo = c => (window.__PV4 && __PV4.volOfColl ? __PV4.volOfColl(c) : "其他");
  const curVol = () => P().pvVol || "全部";
  const H = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  /* ---------- 一、下一題 ---------- */
  function rawList(force) { const S = P(), keep = S.jf2; if (force) S.jf2 = "all"; window.__PV15COUNT = true;
    try { return visibleTasks(); } finally { window.__PV15COUNT = false; S.jf2 = keep; } }
  /* 校框：t 之後（照清單順序）同一卷、沒答完的第一題；後面沒有就從頭找；都沒有回 null */
  window.__NX18 = function (t) { if (!t) return null; const v = volTk(t), L = rawList(true), i = L.findIndex(x => x.id === t.id);
    const R = i < 0 ? L : L.slice(i + 1).concat(L.slice(0, i));
    return R.find(x => x.id !== t.id && !tDone(x) && volTk(x) === v) || null; };
  /* 校字：L＝作答前的清單（collNav） */
  window.__NXC18 = function (c, L) { if (!c) return null; const K = D().coll || {}, v = volCo(c), i = L.findIndex(x => x.id === c.id);
    const R = i < 0 ? L : L.slice(i + 1).concat(L.slice(0, i));
    return R.find(x => x.id !== c.id && !cok(K[x.id]) && volCo(x) === v) || null; };

  /* 浮動提示（不推動版面）：#q18note */
  function note(html, acts) { let n = document.getElementById("q18note");
    if (!n) { n = document.createElement("div"); n.id = "q18note"; n.setAttribute("role", "status"); document.body.append(n); }
    n.innerHTML = `<span class="q18t">${html}</span>` + acts.map((a, i) => `<button type="button" class="${i ? "" : "primary"}" data-q18="${i}">${H(a.label)}</button>`).join("") + `<button type="button" class="icon" data-q18="x" aria-label="關閉">×</button>`;
    n.hidden = false; n.onclick = e => { const b = e.target.closest("[data-q18]"); if (!b) return; n.hidden = true; const a = acts[+b.dataset.q18]; if (a) a.fn(); }; }
  function hideNote() { const n = document.getElementById("q18note"); if (n) n.hidden = true; }
  function goCat(v, cat) { const S = P(); S.view = "cards"; S.pvVol = v; S.catf = cat; S.jf2 = "todo"; S.edf = "全部"; S.pv10K = "全部"; S.pv15q = "";
    const T = window.__VOLTODO(v); if (cat === "框" && T.框[0]) S.curT = rawList(false).find(t => !tDone(t))?.id || T.框[0].id; if (cat === "字" && T.字[0]) S.ccur = (collNav().find(c => !cok((D().coll || {})[c.id])) || T.字[0]).id;
    UI.prefChanged(); UI.rerender(null); }
  /* 目前篩選下沒有下一題時呼叫：kind＝剛答的類別，it＝剛答的題 */
  function empty(kind, it) { if (!it || !window.__VOLTODO) return; const v = kind === "字" ? volCo(it) : volTk(it), T = __VOLTODO(v), a = T.框.length, b = T.字.length;
    if (a + b) { const acts = []; if (a) acts.push({ label: `看本卷校框 ${a} 題`, fn: () => goCat(v, "框") }); if (b) acts.push({ label: `看本卷校字 ${b} 題`, fn: () => goCat(v, "字") });
      note(`${H(v)}目前這個篩選沒有待答了；<b>本卷還有 ${a + b} 題在其他類別</b>（校框 ${a}、校字 ${b}）`, acts); return; }
    const i = VOLS.indexOf(v), nv = VOLS.slice(i + 1).concat(VOLS.slice(0, i)).find(x => { const q = __VOLTODO(x); return q.框.length + q.字.length; });
    note(`<b>${H(v)} 全部答完了</b>` + (nv ? `。前往下一卷？` : "；所有卷都答完了"), nv ? [{ label: `前往${nv}`, fn: () => { const q = __VOLTODO(nv); goCat(nv, q.框.length ? "框" : "字"); } }, { label: "留在這卷", fn: () => {} }] : []); }
  window.__Q18 = { empty, hideNote };
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest('[data-a="pvVol"],[data-a="catf"],[data-a="pickT"],[data-a="cpick"]')) hideNote(); }, true);

  /* ---------- 六、復原寫成新紀錄 ---------- */
  const STK = ["v", "to", "ok", "more", "fu", "fuAt", "fuBack", "toFrame"];
  window.__UNDO18 = function (d, back, D2) { const now = Date.now(), cs = new Set(), js = new Set();
    for (const [p] of d) { if (p[0] === "coll" && p[1]) cs.add(p[1]); if (p[0] === "jdg" && p[1]) js.add(p[1]); }
    if (!cs.size && !js.size) return null; const L = D2.log = Array.isArray(D2.log) ? D2.log : [], act = back ? "撤回" : "重做";
    cs.forEach(id => { const K = D2.coll = D2.coll || {}, o = K[id] = K[id] || {}; /* J1AAT 25.0：記原答題時間 */ if (o.v) { const t0 = (o.aatOf != null && o.aatOf === o.at && o.aat != null) ? o.aat : o.at; o.aat = t0; o.aatOf = now; } else { delete o.aat; delete o.aatOf; } o.at = now; const st = {}; STK.forEach(k => { if (o[k] !== undefined) st[k] = o[k]; });
      L.push({ at: now, act: "五本校字：" + act, id, st, by: BY }); });
    js.forEach(id => L.push({ at: now, act: "校框：" + act, id, st: (D2.jdg || {})[id] || null, by: BY }));
    setTimeout(() => { const S = P(); let mv = false;   /* 復原不自動前進：回到被復原的那一題（同一卷才換） */
      if (cs.size && (S.catf || "全部") === "字") { const id = [...cs][0], c = (window.COLL || []).find(x => x.id === id); if (c && (curVol() === "全部" || volCo(c) === curVol())) { S.ccur = id; mv = true; } }
      if (js.size && (S.catf || "全部") !== "字") { const t = taskOf([...js][0]); if (t && (curVol() === "全部" || volTk(t) === curVol()) && (S.view || "cards") === "cards") { S.curT = t.id; mv = true; } }
      if (mv) { UI.prefChanged(); UI.rerender(null); } hideNote(); }, 0);
    return { cs: [...cs], js: [...js] }; };

  /* ---------- 九、是符轉回校字 ---------- */
  const fuCard = t => t && t.cards.find(c => /#fu-/.test(c.id));
  function fuRevert() { const t = taskById(P().curT), cd = fuCard(t); if (!cd) return; const cid = cd.id.split("#fu-")[1], now = Date.now();
    const F = D().fuTasks = D().fuTasks || {}; F[cid] = { ...(F[cid] || cd), back: now, by: BY };
    const K = D().coll = D().coll || {}, o = K[cid] = K[cid] || {}; delete o.toFrame; o.ok = false; o.fuBack = now; o.at = now;
    (D().log = D().log || []).push({ at: now, act: "五本校字：轉回校字", id: cid, task: cd.id, by: BY });
    if (window.__PV12FU) __PV12FU.inject();
    const S = P(); S.fuBack = null; S.view = "cards"; S.catf = "字"; S.jf2 = "todo"; S.ccur = cid; S.curT = null; UI.changed(); UI.prefChanged(); UI.rerender(null);
    UI.toast("已轉回校字：這題回到校字清單（待答），原本填的字、IDS、符內字都保留", { action: { label: "復原", fn: UI.undo } }); }
  UI.act("fuRevert", fuRevert);
  function fuBar() { const S = P(), t = (S.view || "cards") === "cards" && (S.catf || "全部") !== "字" ? taskById(S.curT) : null, cd = fuCard(t), det = document.querySelector("#main section.col.det");
    let b = document.getElementById("fub18"); if (!cd || !det) { if (b) b.remove(); return; }
    const cid = cd.id.split("#fu-")[1], rv = typeof rvOf === "function" ? rvOf(cd.id, cd) : cd.rv, k = cid + "|" + (rv ? rv.at : 0) + "|" + !!(rv && tDone(t));
    if (b && b.dataset.k === k && det.contains(b)) return; if (b) b.remove();
    b = document.createElement("div"); b.id = "fub18"; b.dataset.k = k; b.className = "fub18"; b.setAttribute("role", "group"); b.setAttribute("aria-label", "從校字轉來");
    b.innerHTML = `<span>這題是校字 <b>${H((window.__PV15NO && __PV15NO(cid)) || cid)}</b> 按「是符」轉來的${rv && !tDone(t) ? `・<em class="rv18">需重看（${H(rv.why || "")}）</em>` : ""}。按錯了？</span><button type="button" data-a="fuRevert" title="寫一筆「轉回校字」紀錄；校字題回清單（待答），原填內容都保留">↩ 轉回校字</button>`;
    const h2 = det.querySelector("h2"); (h2 || det.firstChild) ? (h2 || det.firstChild).after(b) : det.prepend(b); }
  let q = false; const after = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { fuBar(); } catch (e) { console.warn("[pv18]", e); } }); };
  new MutationObserver(after).observe(document.getElementById("main"), { childList: true, subtree: true }); after();
  const st = document.createElement("style");
  st.textContent = `#q18note{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:9990;display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:min(720px,94vw);padding:10px 12px;border:1px solid #2563eb;border-radius:10px;background:var(--panel,#fff);box-shadow:0 6px 24px rgba(0,0,0,.18);font-size:14px}#q18note[hidden]{display:none}#q18note .q18t{flex:1 1 260px}
.fub18{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 10px;margin:6px 0;border:1px dashed #2563eb;border-radius:8px;font-size:14px}.fub18 .rv18{color:#b45309;font-style:normal;font-weight:600}`;
  document.head.append(st);
})();

/* ===== 18.0 第四節：是符轉來的校框題，三本同一處並排（資料＝卡片 peers；舊題開頁時補齊）===== */
(function () {
  if (typeof UI === "undefined" || typeof TL !== "function") return;
  const H = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  /* 舊的「從校字轉來」題：補 peers、頁號換成 PAGES id；Jun 已答的標需重看（D().rv，答案不動） */
  function fill() { if (!window.__CLOUD_OK || !(UI.S.rev > 0) || !window.__PV12FU || !__PV12FU.peersOf) return; const F = D().fuTasks || {}, now = Date.now(); let n = 0, rv = 0;
    Object.entries(F).forEach(([cid, cd]) => { if (!cd || cd.back || cd.pv === 18) return; const c = (window.COLL || []).find(x => x.id === cid); if (!c) return;
      const pe = __PV12FU.peersOf(c), pg = __PV12FU.pidOf(cd.page) || cd.page; F[cid] = { ...cd, page: pg, peers: pe, pv: 18 }; n++;
      const J = (D().jdg || {})[cd.id]; if (J) { (D().rv = D().rv || {})[cd.id] = { at: now, why: "補齊三本影像（原本只有一本），請再看一次", by: "Jun" }; rv++; }
      (D().log = D().log || []).push({ at: now, act: "校框：是符題補齊三本", id: cd.id, n: pe.filter(x => x.page).length, by: "Jun" }); });
    if (n) { __PV12FU.inject(); UI.changed(); UI.rerender(null); window.__FU18FILL = { n, rv, at: now }; UI.toast(`從校字轉來的 ${n} 題補齊三本影像` + (rv ? `；其中 ${rv} 題你答過，標「需重看」（答案不動）` : "")); } }
  setInterval(() => { try { fill(); } catch (e) { console.warn("[fu18]", e); } }, 3000);
  function panel() { const S = P(), t = (S.view || "cards") === "cards" && (S.catf || "全部") !== "字" ? taskById(S.curT) : null, cd = t && t.cards.find(c => /#fu-/.test(c.id)), det = document.querySelector("#main section.col.det");
    let el = document.getElementById("fu3v18"); if (!cd || !det || !Array.isArray(cd.peers)) { if (el) el.remove(); return; }
    const k = cd.id + "|" + JSON.stringify(cd.peers); if (el && el.dataset.k === k && det.contains(el)) return; if (el) el.remove();
    el = document.createElement("div"); el.id = "fu3v18"; el.className = "fu3v18"; el.dataset.k = k; el.setAttribute("role", "group"); el.setAttribute("aria-label", "三本同一處");
    el.innerHTML = `<b class="fu3h">三本同一處（從校字卡帶來；紅框＝校字卡那一格）</b><div class="fu3g">` + cd.peers.map(x => { const p = x.page && PG[x.page];
      if (!p) return `<figure class="fu3c none"><figcaption>${H(x.ed)}</figcaption><p>${H(x.why || "這本沒有這一處")}</p></figure>`;
      const b = x.box, pad = Math.max(b[2], b[3]) * 3, X = b[0] - pad, Y = b[1] - pad, W = b[2] + pad * 2, Hh = b[3] + pad * 2;
      return `<figure class="fu3c" data-ed="${H(x.ed)}"><figcaption>${H(x.ed)} ${H(plabel(p))}</figcaption>${cropSvg(p, X, Y, W, Hh, 260, [[b[0], b[1], b[2], b[3], "大字"]])}</figure>`; }).join("") + `</div>`;
    const bar = document.getElementById("fub18"); bar ? bar.after(el) : det.prepend(el); }
  let q = false; new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { panel(); } catch (e) { console.warn("[fu3]", e); } }); }).observe(document.getElementById("main"), { childList: true, subtree: true });
  const st = document.createElement("style");
  st.textContent = `.fu3v18{margin:6px 0 10px}.fu3v18 .fu3h{display:block;font-size:13px;margin-bottom:4px}.fu3g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.fu3c{margin:0;padding:6px;border:1px solid var(--line2,#ccc);border-radius:8px;min-height:120px}.fu3c figcaption{font-size:13px;font-weight:600;margin-bottom:4px}.fu3c svg{width:100%;height:auto}.fu3c.none p{font-size:13px;color:#b45309;margin:8px 0}`;
  document.head.append(st);
})();

/* ===== 18.0 第十節之1：需重看標在清單列與題目上（白話原因） ===== */
(function () {
  if (typeof UI === "undefined") return;
  const H = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  window.__RV18 = { rvT: t => rvT(t), rvCo: id => rvCo(id) };   /* K16TODO */
  function rvT(t) { if (!t) return null; for (const c of t.cards) { const r = rvOf(c.id, c); if (r && !decided(c.id)) return r; } return null; }
  function rvCo(id) { const c = (window.COLL || []).find(x => x.id === id); if (!c) return null; const r = c.rv || (D().rv || {})[id]; if (!r) return null; const o = (D().coll || {})[id]; return !o || !o.v || __RVS().has(o) ? r : null; }
  function tagRows() { document.querySelectorAll('#main nav .pv15top .rv18t').forEach(e => e.remove());   /* P19RV：只標清單列（.ci），「最近看過」不標；標記浮在列角、不佔版面 */
    document.querySelectorAll('#main nav .ci[data-a="pickT"][data-id],#main nav .ci[data-a="cpick"][data-id]').forEach(el => { if (el.closest(".pv15top")) return; const id = el.dataset.id, r = el.dataset.a === "pickT" ? rvT(taskById(id)) : rvCo(id);
      let e = el.querySelector(".rv18t"); if (!r) { if (e) e.remove(); return; } if (!e) { e = document.createElement("em"); e.className = "rv18t"; e.setAttribute("aria-label", "需重看"); el.append(e); } if (e.textContent !== "重看") e.textContent = "重看"; e.title = "需重看（原因在題目上）"; }); }
  function banner() { const S = P(), isC = (S.catf || "全部") === "字", r = (S.view || "cards") !== "cards" ? null : isC ? rvCo(S.ccur) : rvT(taskById(S.curT)), host = document.querySelector(isC ? "#main .coll" : "#main section.col.det");
    let b = document.getElementById("rv18b"); if (!r || !host) { if (b) b.remove(); return; } const k = (isC ? S.ccur : S.curT) + "|" + r.at; if (b && b.dataset.k === k && host.contains(b)) return; if (b) b.remove();
    b = document.createElement("p"); b.id = "rv18b"; b.className = "rv18b"; b.dataset.k = k; b.setAttribute("role", "status"); b.innerHTML = `<b>需重看</b>：${H(r.why || "題目或圖改過，請再看一次")}（你之前的答案還在；再按一次確認就算看過）`;
    const h2 = host.querySelector("h2"); h2 ? h2.after(b) : host.prepend(b); }
  let q = false; new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { tagRows(); banner(); } catch (e) { console.warn("[rv18]", e); } }); }).observe(document.getElementById("main"), { childList: true, subtree: true });
  const st = document.createElement("style"); st.textContent = `#main nav .ci{position:relative}#main nav .ci .rv18t{position:absolute;right:3px;top:3px;margin:0;padding:0 4px;line-height:15px;border-radius:4px;background:#fef3c7;color:#7c2d12;font-style:normal;font-size:11px;font-weight:600;pointer-events:none}.rv18b{margin:6px 0;padding:6px 10px;border-left:4px solid #b45309;background:#fffbeb;color:#1f1300;font-size:14px}.rv18b b{color:#7c2d12}.fub18 .rv18{color:#7c2d12;background:#fffbeb;padding:0 3px;border-radius:3px}`; document.head.append(st);
})();

/* P19HEAL6（19.0 第6項）：這類卡以前畫成空白；Jun 已答的標需重看，答案留著 */
(function () { if (typeof UI === "undefined") return;
  const iv = setInterval(() => { try { if (!(window.__CLOUD_OK && UI.cloud && UI.cloud.rev > 0 && !UI.cloud.busy)) return; clearInterval(iv);
    const J = D().jdg || {}, R = D().rv = D().rv || {}; let n = 0;
    (window.CARDS || []).forEach(c => { if (!Array.isArray(c.add) || c.add.length !== 0) return; const j = J[c.id]; if (!j) return; const r = R[c.id]; if (r && (r.at >= j.at || r.by === "校勘台19.0")) return;   /* M24-30.0：只標一次；Jun 重答後不再標 */
      R[c.id] = { at: Date.now(), why: "以前這題的卡片影像是空白的（範圍算錯，已修好），請看圖再確認一次（原答案還在）", by: "校勘台19.0" }; n++; });
    if (n) { (D().log = D().log || []).push({ at: Date.now(), act: "校框：空白卡已答改標需重看", n }); UI.changed(); } window.__HEAL6 = n; } catch (e) {} }, 1500); })();

/* P20MOVE（20.0）：接縫改「每行取完整那張」後，Jun 修過的框有一部分改由另一張影像顯示——照局部位移場換算（DZI 畫框時換）。
   數：搬了幾個（window.__MOVE20.moved）；位移場不可靠（空白帶推算）或符接合的地方，該頁題卡標需重看（window.__MOVE20.rv），答案留著。 */
(function () { if (typeof UI === "undefined") return;
  const iv = setInterval(() => { try { if (!(window.__CLOUD_OK && UI.cloud && UI.cloud.rev > 0 && !UI.cloud.busy && window.DZI && DZI.pxAt)) return; clearInterval(iv);
    const F = D().fix || {}, J = D().jdg || {}, R = D().rv = D().rv || {}, NB = window.NB || {}; let moved = 0, nrv = 0; const list = [];
    Object.keys(F).forEach(pid => { if (!/^gnt-/.test(pid)) return; const p = PG[pid]; if (!p) return; const nb = NB[pid] || {}, f = F[pid] || {};
      const bx = []; Object.entries(f.e || {}).forEach(([k, e]) => { if (!e.del) bx.push([e.x, e.y, e.w, e.h]); }); (f.a || []).forEach(a => { if (!a.del) bx.push([a.x, a.y, a.w, a.h]); });
      bx.forEach(b => { const cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2; let sg = null;
        if (nb.L && nb.L.poly && cx < DZI.pxAt(nb.L.poly, cy)) sg = nb.L;                    /* 前一張的框，現在由下一張那張顯示 */
        else if (nb.R && nb.R.poly && cx >= nb.R.x && cx < DZI.pxAt(nb.R.poly, cy)) sg = nb.R;   /* 下一張的框，以前蓋在前一張影像上、現在回到本張影像 */
        if (!sg) return; moved++;
        const fl = sg.field || []; let near = fl[0]; fl.forEach(q => { if (Math.abs(q[0] - cy) < Math.abs(near[0] - cy)) near = q; });
        const bad = sg.st === "join" || (sg === nb.L && near && near[3] === 0);
        if (!bad) return; list.push([pid, b]);
        CARDS.filter(c => c.page === pid).forEach(c => { const B = (c.boxes || []).concat(c.add || []).filter(x => x && x.length >= 4); if (!B.length) return;
          const x0 = Math.min(...B.map(x => x[0])) - 300, y0 = Math.min(...B.map(x => x[1])) - 300, x1 = Math.max(...B.map(x => x[0] + x[2])) + 300, y1 = Math.max(...B.map(x => x[1] + x[3])) + 300;
          if (cx < x0 || cx > x1 || cy < y0 || cy > y1) return; const j = J[c.id]; if (!j) return; const r = R[c.id]; if (r && (r.at >= j.at || r.by === "校勘台20.0")) return;   /* M24-30.0：只標一次；Jun 重答後不再標（原本每次開台都重標，框237-001 永遠答不完） */
          R[c.id] = { at: Date.now(), why: "接縫改成「每行取完整那張」，這一處改由另一張影像顯示，你修過的框是換算過去的，請看圖再確認一次（原答案還在）", by: "校勘台20.0" }; nrv++; }); }); });
    if (nrv) { (D().log = D().log || []).push({ at: Date.now(), act: "接縫改版：Jun 修過的框換算到新圖，位移不可靠處標需重看", moved, n: nrv }); if (UI.absorb) UI.absorb(); else UI.changed(); }   /* 自動標記不算 Jun 的一步：只併進復原基準、照樣存雲端；Jun 已做的步驟保留（⌘Z 照常） */
    window.__MOVE20 = { moved, rv: nrv, unsure: list.length }; } catch (e) { window.__MOVE20 = { err: String(e) }; } try { mv20show(); } catch (e) {} }, 1500);
  function mv20show() {   /* F21MV：唯讀顯示，不寫資料 */
    const M = window.__MOVE20 || {}, RV = Object.values(D().rv || {}).filter(r => r && r.by === "校勘台20.0").length, LG = (D().log || []).filter(x => x && /^接縫改版/.test(x.act || ""));
    const t = x => { try { return new Date(x).toLocaleString("zh-TW", { hour12: false }); } catch (e) { return ""; } };
    let el = document.getElementById("mv20"); if (!el) { el = document.createElement("div"); el.id = "mv20"; el.setAttribute("aria-live", "off"); el.style.cssText = "font-size:11px;color:var(--mut,#6b7280);padding:4px 8px;text-align:right"; document.body.append(el); }
    el.textContent = M.err ? "接縫換算：出錯 " + M.err : `接縫換算（雲端實數）：這次開台 搬 ${M.moved | 0} 框、新標需重看 ${M.rv | 0} 題、位移不可靠 ${M.unsure | 0} 處；雲端累計校勘台20.0標的需重看 ${RV} 題` + (LG.length ? `；首次換算 ${t(LG[0].at)} 搬 ${LG[0].moved | 0} 框、標 ${LG[0].n | 0} 題（共 ${LG.length} 筆紀錄）` : "；沒有換算紀錄（首次換算沒有要標的題）"); }
})();

/* K1FOCUS 26.0：↑↓ 換題後焦點跟著目前題，不留第二個框 */
(function () { const fix = () => { const ae = document.activeElement, nav = document.querySelector("#main nav.col.list"); if (!nav || !ae || !nav.contains(ae) || !ae.matches || !ae.matches("[data-a=pickT],[data-a=cpick]") || ae.closest(".pv15top")) return; const cur = nav.querySelector('[aria-current="true"]:not(.pv15top *)'); if (cur === ae) return; if (cur) { if (!cur.hasAttribute("tabindex") && !/^(BUTTON|A|INPUT)$/.test(cur.tagName)) cur.setAttribute("tabindex", "-1"); cur.focus({ preventScroll: true }); } else ae.blur(); };
  document.addEventListener("keyup", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp" || /^[jkJK]$/.test(e.key)) { fix(); setTimeout(fix, 80); } }); })();

/* K16TODO 26.0：待決定清單（唯讀匯出；名單＝__VOLTODO，卷列數字同一來源） */
(function () { const VS = ["卷232", "卷233", "卷234", "卷235", "卷236", "卷237", "卷238", "卷239", "卷240", "其他"];
  window.__TODO26 = function () { const now = Date.now(), out = { 取樣時間: new Date(now).toLocaleString("zh-TW", { hour12: false }), at: now, 版本: (window.__N7VER || ""), 卷: {} }, rows = [["卷", "類", "題號", "需重看"]];
    const rvF = window.__RV18 || {}; VS.forEach(v => { const T = window.__VOLTODO(v); const fk = T.框.map(t => ({ id: t.id, 需重看: !!(rvF.rvT ? rvF.rvT(t) : null) })), zi = T.字.map(c => ({ id: c.id, 需重看: !!(rvF.rvCo ? rvF.rvCo(c.id) : null) }));
      out.卷[v] = { 校框: fk.length, 校字: zi.length, 合計: fk.length + zi.length, 校框題: fk, 校字題: zi }; fk.forEach(x => rows.push([v, "校框", x.id, x.需重看 ? "是" : ""])); zi.forEach(x => rows.push([v, "校字", x.id, x.需重看 ? "是" : ""])); });
    return { json: out, csv: rows.map(r => r.map(x => /[",\n]/.test(x) ? '"' + String(x).replace(/"/g, '""') + '"' : x).join(",")).join("\n") }; };
  UI.act("exportTodo", async () => { const r = __TODO26(), base = UI.fname("json").replace(/\.json$/, "_待決定清單");
    await UI.download(JSON.stringify(r.json, null, 1), base + ".json", "待決定清單 JSON 已下載"); await UI.download("﻿" + r.csv, base + ".csv", "待決定清單 CSV 已下載"); }); })();

/* M18TODO 27.0（Jun 12/01 17:04）：清單只分兩類——待確認（a 沒答、b 答了沒確認、c 答後標需重看）／已確認（其餘）；每題只屬一類 */
(function () { if (typeof UI === "undefined" || typeof TL !== "function") return;
  const VS = ["卷232", "卷233", "卷234", "卷235", "卷236", "卷237", "卷238", "卷239", "卷240", "其他"];
  const volT = t => (window.__PV4 ? (__PV4.volOfTask ? __PV4.volOfTask(t) : __PV4.volOfPage(t.page)) : "其他");
  const volC = c => { const v = window.__PV4 && __PV4.volOfColl ? __PV4.volOfColl(c) : "其他"; return VS.includes(v) ? v : "其他"; };
  /* c 的原因：宮內廳切法或頁表改變（換切法、換頁號、改記完整那張、接縫）另計；一般改框、改字不算；沒寫 why 的記「沒記原因」 */
  const CUT = /切法|頁表|頁號|換頁|改頁|換張|下一張|完整的那張|完整那張|整行完整|拼|接縫|跨縫|切頁|重切/;
  const whyKind = (r, ed) => !r || !String(r.why || "").trim() ? "沒記原因" : (CUT.test(r.why) && (ed === "宮內廳" || /宮內廳|gnt/.test(r.why))) ? "宮內廳切法或頁表" : "其他";
  /* 校框一張卡：null＝已確認；否則 "a"／"b"／"c" */
  function catCard(c) { if (decided(c.id)) return null; const d = (D().jdg || {})[c.id], r = rvOf(c.id, c);
    if (!d && !oldAns(c)) return "a"; if (d && r && !(d.at > r.at)) return "c"; return "b"; }
  function catT(t) { if (window.__M19 && __M19.tCJ(t)) return { k: "cj", cj: 1 }; let k = null, why = null; for (const c of t.cards) { const x = catCard(c); if (!x) continue; if (x === "c") { k = "c"; why = whyKind(rvOf(c.id, c), t.ed); break; } if (x === "b" || !k) k = x; } return k ? { k, why } : null; }
  const has = o => !!(o && (o.v || o.more || o.fu || o.to || o.note || (o.posx && Object.keys(o.posx).length)));
  function catC(c) { const o = (D().coll || {})[c.id]; if (cok(o)) return null; if (window.__M19 && __M19.CJ.has(c.id)) return { k: "cj", cj: 1 }; if (!has(o)) return { k: "a" };
    if (__RVS().has(o)) { const r = c.rv && (D().rv || {})[c.id] ? (c.rv.at > D().rv[c.id].at ? c.rv : D().rv[c.id]) : (c.rv || (D().rv || {})[c.id]); return { k: "c", why: whyKind(r, (c.v && c.v["宮內廳"]) ? "宮內廳" : "") }; }
    return { k: "b" }; }
  function vol(v) { const z = () => ({ a: 0, b: 0, c: 0, c宮內廳切法或頁表: 0, c沒記原因: 0, 待確認: 0, 已確認: 0, 全部: 0 }), o = { 框: z(), 字: z() };
    const put = (R, x) => { R.全部++; if (!x) { R.已確認++; return; } if (x.cj) { R.cj = (R.cj || 0) + 1; return; } /* M19CJ */ R.待確認++; R[x.k]++; if (x.k === "c" && x.why !== "其他") R["c" + x.why]++; };
    TL().forEach(t => { if (v === "全部" || volT(t) === v) put(o.框, catT(t)); }); collAll().forEach(c => { if (v === "全部" || volC(c) === v) put(o.字, catC(c)); }); return o; }
  let AC = { k: "", n: {} };
  function all(v) { const k = TL().length + ":" + collAll().length; if (AC.k !== k) { const n = { 全部: 0 }; VS.forEach(x => n[x] = 0); TL().forEach(t => { n[volT(t)] = (n[volT(t)] || 0) + 1; n.全部++; }); collAll().forEach(c => { n[volC(c)]++; n.全部++; }); AC = { k, n }; } return AC.n[v] || 0; }
  window.__M18 = { catT, catC, vol, all };
  /* 已確認＝確認過且沒有新 rv（不再另扣 fuPend） */
  const oCN = window.collNavRaw; window.collNavRaw = function () { const S = P(); if ((S.jf2 || "all") !== "done") return oCN.apply(this, arguments);
    S.jf2 = "all"; try { const K = D().coll || {}; return oCN.apply(this, arguments).filter(c => cok(K[c.id])); } finally { S.jf2 = "done"; } };
  /* 校字清單上方舊篩選鈕的「已確認」數字跟著新判準 */
  function fixCflt() { const b = document.querySelector('.cflt [data-a="filter"][data-v="done"] .n19'); if (!b) return; const S = P(), k = S.jf2; S.jf2 = "done"; let n; try { n = collNavRaw().length; } finally { S.jf2 = k; } if (b.textContent !== String(n)) b.textContent = n; }
  new MutationObserver(() => { try { fixCflt(); } catch (e) {} }).observe(document.getElementById("main"), { childList: true, subtree: true });
  /* 題型「全部」清單只列校框：校框確認完時，空白訊息補一句本卷校字還有幾題（只改字，不加鈕） */
  function fixEmpty() { const e = document.querySelector("#main .col.empty b"); if (!e || (P().catf || "全部") !== "全部" || !/^(todo|cj)$/.test(P().jf2 || "all") || e.dataset.m18) return; if (P().jf2 === "cj") { const v = P().pvVol || "全部", n = collNavRaw().length; if (!n) return; e.dataset.m18 = "1"; e.textContent = `${v === "全部" ? "" : v}校框沒有 Claude 判定一致的題；校字有 ${n} 題（題型點「校字」）`; return; } /* M19CJ */
    const v = P().pvVol || "全部", n = window.__VOLTODO ? __VOLTODO(v).字.length : 0; if (!n) return; e.dataset.m18 = "1"; e.textContent = `校框都確認了；${v === "全部" ? "" : v}校字還有 ${n} 題待確認（題型點「校字」）`; }
  new MutationObserver(() => { try { fixEmpty(); } catch (e) {} }).observe(document.getElementById("main"), { childList: true, subtree: true });
  /* 清單預設停「待確認」（每個分頁開站設一次） */
  try { if (!sessionStorage.getItem("m18jf2")) { sessionStorage.setItem("m18jf2", "1"); if (P().jf2 !== "todo") { P().jf2 = "todo"; UI.rerender(null); }   /* v02（主對話 12/01 20:5x）：不呼叫 UI.prefChanged——開站就寫偏好會觸發存檔＋合併後延遲重畫，蓋掉正在操作的畫面（fub 第一題「轉回」鈕被換掉）；預設只在本分頁生效，不寫雲端 */ } } catch (e) {}
})();

/* M19CJ 27.0（總監 12/01 21:50，Jun 選甲）：Claude 一致不列入待確認；不用重看 107 題拿掉需重看。名單＝判匡判字 36.0 json（cj 625、不用重看 107） */
window.__M19OK = new Set(["z232-J413", "z233-K029", "z233-K126", "z233-K142", "z233-C23-07", "z234-J007", "z234-J008", "z234-J009", "z234-J016", "z234-J019", "z234-J034", "z234-J037", "z234-J039", "z234-J040", "z233-P06", "z236-J005", "z236-J016", "z238-J001", "z238-J002", "z238-J009", "z239-J025", "z239-J026", "z240-J001", "z240-J018", "z240-J051", "gnt-3638-0018#q12", "r2303#q-byg-8827", "byg-8842#q48", "byg-8839#c2301", "byg-8840#c2301", "gnt-3638-0012#c2301", "zh-325#c2301", "byg-8832#c2302", "byg-8851#c2302", "zh-324#c2303", "gnt-3638-0015#c2304", "byg-8843#c2304", "gnt-3639-0012#q234-002", "byg-8871#q234-003-01", "byg-8871#q234-003-02", "byg-8871#q234-003-03", "byg-8871#q234-003-04", "byg-8871#q234-003-06", "gnt-3639-0011#q234-003-01", "gnt-3639-0011#q234-003-02", "gnt-3639-0011#q234-003-03", "gnt-3639-0011#q234-003-04", "gnt-3639-0012#q234-003-02", "zh-331#q234-003-01", "zh-331#q234-003-02", "zh-331#q234-003-03", "zh-331#q234-003-04", "zh-331#q234-003-06", "byg-8871#q234-004", "byg-8871#q234-005", "gnt-3639-0011#q234-005", "zh-331#q234-005", "byg-8878#q234-006-01", "byg-8878#q234-006-03", "byg-8878#q234-006-05", "byg-8879#q234-006", "gnt-3639-0015#q234-006-01", "gnt-3639-0016#q234-006-01", "gnt-3639-0016#q234-006-03", "gnt-3639-0017#q234-006", "zh-332#q234-006-01", "zh-332#q234-006-03", "zh-333#q234-006-01", "zh-333#q234-006-02", "zh-332#q234-008-02", "byg-8878#q234-008-01", "zh-328#q234-009", "zh-332#q234-009", "byg-8859#q234-011-01", "byg-8859#q234-011-02", "byg-8859#q234-011-03", "gnt-3639-0005#q234-011-01", "gnt-3639-0005#q234-011-02", "gnt-3639-0005#q234-011-03", "zh-329#q234-011-01", "zh-329#q234-011-02", "zh-329#q234-011-03", "byg-8860#q234-011", "byg-8872#q234-011", "gnt-3639-0012#q234-011", "zh-331#q234-011", "byg-8839#q233-P01", "gnt-3638-0012#q233-P04", "gnt-3639-0012#q234-A02-01", "byg-8871#q234-A02-02", "zh-331#q234-A02-03", "byg-8946#q236-B02-03", "byg-8964#q238-B01-02", "gnt-3642-0003#q238-B02-02", "byg-8967#q238-B03-02", "byg-8965#q238-B04-01", "gnt-3642-0004#q238-B04-02", "byg-8966#q238-B04-03", "gnt-3642-0005#q238-B04-04", "byg-8973#q239-B06-01", "gnt-3642-0010#q239-B06-02", "byg-8974#q239-B07-03", "zh-350r#q239-B09-02", "byg-8990r#q240-B02-01", "gnt-3643-0010#q240-B05-03", "byg-9013#q240-B06-01", "byg-9015#q240-B07-01"]);
(function () { if (typeof UI === "undefined" || typeof TL !== "function") return;
  const CJ = new Set(["z232-N001", "z232-N002", "z232-N003", "z232-N004", "z232-N005", "z232-N006", "z232-N007", "z232-N008", "z232-N009", "z232-N010", "z232-N011", "z232-N012", "z232-N013", "z232-N014", "z232-N016", "z232-N017", "z232-N018", "z232-N019", "z232-N020", "z232-N021", "z232-N022", "z232-N023", "z232-N024", "z232-N025", "z232-N026", "z232-N027", "z232-N028", "z232-N029", "z232-N030", "z232-N031", "z232-N032", "z232-N033", "z232-N034", "z232-N035", "z232-N036", "z232-N037", "z232-N039", "z232-N040", "z232-N041", "z232-N043", "z232-N044", "z232-N046", "z233-N001", "z233-N002", "z233-N003", "z233-N004", "z233-N005", "z233-N006", "z233-N007", "z233-N008", "z233-N009", "z233-N010", "z233-N011", "z233-N012", "z233-N013", "z233-N014", "z233-N015", "z233-N016", "z233-N017", "z233-N018", "z233-N019", "z233-N020", "z233-N021", "z233-N022", "z233-N023", "z233-N024", "z233-N025", "z233-N026", "z233-N027", "z233-N028", "z233-N029", "z233-N030", "z233-N031", "z233-N032", "z233-N033", "z233-N034", "z233-N035", "z233-N036", "z233-N037", "z233-N038", "z233-N039", "z233-N040", "z233-N041", "z233-N042", "z233-N043", "z233-N044", "z233-N045", "z233-N047", "z233-N048", "z233-N049", "z233-N050", "z233-N051", "z233-N052", "z233-N053", "z233-N054", "z233-N055", "z234-N001", "z234-N002", "z234-N003", "z234-N004", "z234-N005", "z234-N006", "z234-N007", "z234-N008", "z234-N009", "z234-N010", "z234-N011", "z234-N012", "z234-N013", "z234-N014", "z234-N015", "z234-N016", "z234-N017", "z234-N018", "z234-N019", "z234-N020", "z234-N021", "z234-N022", "z234-N023", "z234-N024", "z234-N025", "z234-N026", "z234-N027", "z234-N028", "z234-N029", "z234-N030", "z234-N031", "z234-N032", "z234-N033", "z234-N034", "z234-N035", "z234-N036", "z234-N037", "z234-N038", "z234-N039", "z234-N040", "z234-N041", "z234-N042", "z234-N043", "z234-N044", "z234-N045", "z234-N046", "z234-N047", "z234-N048", "z234-N049", "z234-N050", "z234-N051", "z234-N052", "z234-N053", "z234-N054", "z234-N055", "z234-N056", "z234-N057", "z234-N058", "z234-N059", "z234-N060", "z234-N061", "z234-N062", "z234-N063", "z234-N064", "z234-N065", "z234-N066", "z234-N067", "z234-N068", "z234-N069", "z234-N070", "z234-N071", "z234-N072", "z234-N073", "z234-N074", "z234-N075", "z234-N076", "z234-N077", "z234-N078", "z234-N079", "z235-N001", "z235-N002", "z235-N003", "z235-N004", "z235-N005", "z235-N006", "z235-N007", "z235-N008", "z235-N009", "z235-N010", "z235-N011", "z235-N012", "z235-N013", "z235-N014", "z235-N015", "z235-N016", "z235-N017", "z235-N018", "z235-N019", "z235-N020", "z235-N021", "z235-N022", "z235-N023", "z235-N024", "z235-N025", "z235-N026", "z235-N027", "z235-N028", "z235-N029", "z235-N030", "z235-N031", "z235-N032", "z235-N033", "z235-N034", "z235-N035", "z235-N036", "z235-N037", "z235-N038", "z235-N039", "z235-N040", "z235-N041", "z236-N001", "z236-N002", "z236-N003", "z236-N004", "z236-N005", "z236-N006", "z236-N007", "z236-N008", "z236-N009", "z236-N010", "z236-N011", "z236-N012", "z236-N013", "z236-N014", "z236-N015", "z236-N016", "z236-N017", "z236-N018", "z236-N019", "z236-N020", "z236-N021", "z236-N022", "z236-N023", "z236-N024", "z236-N025", "z236-N026", "z236-N027", "z236-N028", "z236-N029", "z236-N030", "z236-N031", "z236-N032", "z236-N033", "z236-N034", "z236-N035", "z236-N036", "z236-N037", "z236-N038", "z236-N039", "z237-N001", "z237-N002", "z237-N003", "z237-N004", "z237-N005", "z237-N006", "z237-N007", "z237-N008", "z237-N009", "z237-N010", "z237-N011", "z237-N012", "z237-N013", "z237-N014", "z237-N015", "z238-N001", "z238-N002", "z238-N003", "z238-N004", "z238-N005", "z238-N006", "z238-N007", "z238-N008", "z239-N001", "z239-N002", "z239-N003", "z239-N004", "z239-N005", "z239-N006", "z239-N007", "z239-N008", "z239-N009", "z239-N010", "z239-N011", "z239-N012", "z240-N001", "z240-N002", "z240-N003", "z240-N004", "z240-N005", "z240-N006", "z240-N007", "z240-N008", "z240-N009", "z240-N010", "z240-N011", "z240-N012", "z240-N013", "z240-N014", "z240-N015", "z240-N016", "z240-N017", "z240-N018", "z240-N019", "z240-N020", "z240-N021", "z240-N022", "z240-N023", "z240-N024", "z240-N025", "z240-N026", "z240-N027", "z240-N028", "z240-N029", "z240-N030", "z240-N031", "z240-N032", "z240-N033", "z240-N034", "z240-N035", "z240-N036", "z240-N037", "z240-N038", "z240-N039", "z240-N040", "z240-N041", "z240-N042", "z240-N043", "z240-N044", "z240-N045", "z240-N046", "z240-N047", "z240-N048", "z240-N049", "z240-N050", "z240-N051", "z240-N052", "z240-N053", "z240-N054", "z240-N055", "z240-N056", "z240-N057", "z240-N058", "z240-N059", "z240-N060", "z240-N061", "z240-N062", "z240-N063", "z240-N064", "z240-N065", "z240-N066", "z240-N067", "z240-N068", "z240-N069", "z234-N301", "z240-N301", "z240-N302", "z240-N303", "byg-8790#c0", "byg-8790#c1", "byg-8790#c2", "byg-8790#c3", "byg-8790#c4", "byg-8790#c5", "byg-8790#j0", "byg-8790#j1", "byg-8790#j2", "byg-8790#j3", "byg-8790#j4", "byg-8790#j5", "byg-8790#j6", "byg-8790#j7", "byg-8790#j8", "byg-8850#c0", "byg-8850#c1", "byg-8850#c2", "byg-8850#c3", "gnt-3635-0003#c5", "gnt-3635-0003#c6", "gnt-3635-0003#c7", "gnt-3635-0003#j0", "gnt-3636-0007#c0", "gnt-3636-0007#c1", "gnt-3636-0007#c2", "gnt-3636-0007#c3", "gnt-3636-0007#c4", "gnt-3636-0007#c5", "gnt-3636-0007#c6", "gnt-3636-0007#c7", "gnt-3636-0007#c8", "gnt-3636-0007#c9", "gnt-3636-0007#c10", "gnt-3636-0007#c11", "gnt-3636-0007#c12", "gnt-3636-0007#c13", "gnt-3636-0007#c14", "gnt-3636-0007#c15", "gnt-3636-0007#c16", "gnt-3636-0007#c17", "gnt-3636-0007#c18", "gnt-3636-0007#c19", "gnt-3636-0007#c20", "gnt-3636-0007#c21", "gnt-3636-0007#c22", "gnt-3636-0007#c23", "gnt-3636-0007#c24", "gnt-3636-0007#c25", "gnt-3636-0007#c26", "gnt-3636-0007#c27", "gnt-3636-0007#c29", "gnt-3636-0007#c30", "gnt-3636-0007#c31", "gnt-3636-0007#c34", "gnt-3636-0007#c35", "gnt-3636-0007#c36", "gnt-3636-0007#j0", "gnt-3636-0007#j1", "gnt-3636-0007#j2", "gnt-3636-0007#j3", "gnt-3636-0007#j4", "gnt-3636-0007#j5", "gnt-3636-0007#j6", "gnt-3636-0007#j7", "hfl-010#c0", "hfl-010#c1", "hfl-010#c2", "hfl-010#c3", "hfl-066#c0", "hfl-066#c1", "hfl-066#c2", "hfl-066#c3", "hfl-066#c4", "hfl-066#c5", "hfl-066#c6", "hfl-066#c7", "hfl-066#c8", "hfl-066#c9", "hfl-066#c10", "hfl-066#c11", "hfl-066#j0", "hfl-066#j1", "hfl-066#j2", "hfl-066#j3", "sj-459#c0", "sj-459#c1", "sj-459#c2", "sj-459#c3", "sj-459#c4", "sj-459#c5", "sj-459#c6", "sj-459#c7", "sj-459#c8", "sj-459#c9", "sj-459#c10", "sj-459#c12", "sj-459#c14", "sj-459#c15", "sj-459#c16", "sj-459#c17", "sj-459#c18", "sj-459#c19", "sj-459#c20", "sj-459#c21", "sj-459#c22", "sj-459#c23", "sj-459#c24", "sj-459#c25", "sj-459#c26", "sj-459#c27", "sj-459#c28", "sj-459#c29", "sj-459#c30", "sj-459#c31", "sj-459#c32", "sj-459#c33", "sj-459#c34", "sj-459#c35", "sj-459#c36", "sj-459#c37", "sj-459#c38", "sj-459#c39", "sj-459#c40", "sj-459#c41", "sj-459#c42", "sj-459#c43", "sj-459#c44", "sj-459#c46", "sj-459#c47", "sj-459#c48", "sj-459#c49", "sj-459#c50", "sj-459#c51", "sj-459#c52", "sj-459#c53", "sj-459#c54", "sj-459#j0", "sj-459#j1", "sj-459#j2", "sj-459#j3", "sj-459#j4", "sj-459#j5", "sj-459#j6", "sj-459#j7", "sj-459#j8", "sj-459#j9", "sj-459#j10", "sj-459#j11", "sj-459#j12", "sj-459#j13", "sj-459#j14", "sj-459#j15", "sj-459#j16", "sj-459#j17", "sj-459#j18", "sj-459#j19", "sj-459#j20", "sj-459#j21", "sj-459#j22", "sj-459#j23", "sj-459#j24", "sj-459#j25", "sj-459#j26", "sj-459#j27", "sj-459#j28", "sj-459#j29", "sj-459#j30", "sj-459#j31", "sj-459#j32", "sj-463#c0", "sj-463#c2", "sj-463#c5", "sj-463#c6", "sj-463#c7", "sj-463#c8", "sj-463#c9", "sj-463#c10", "sj-463#c11", "sj-463#c12", "sj-463#c13", "sj-463#c14", "sj-463#c15", "sj-463#c18", "sj-463#c21", "sj-463#c22", "sj-463#c23", "sj-463#c24", "sj-463#c25", "sj-463#c26", "sj-463#c27", "sj-463#c28", "sj-463#j0", "sj-463#j1", "sj-463#j2", "sj-463#j3", "sj-463#j4", "sj-463#j5", "sj-463#j6", "sj-463#j7", "sj-463#j8", "sj-463#j9", "sj-463#j10", "sj-463#j11", "sj-463#j12", "sj-463#j13", "sj-463#j14", "sj-463#j15", "sj-463#j16", "sj-463#j17", "sj-463#j18", "zh-323#c0", "zh-323#c1", "zh-323#c5", "zh-323#c6", "zh-323#c14", "zh-323#c15", "zh-323#c16", "zh-323#c18", "zh-323#c19", "zh-323#c20", "zh-323#j0", "zh-323#j1", "zh-323#j2", "zh-323#j3", "zh-323#j4", "zh-323#j5", "zh-323#j6", "zh-323#j7", "zh-340#c0", "zh-340#c1", "zh-340#c2", "zh-340#c3", "zh-340#c4", "zh-340#c5", "zh-340#c7", "zh-340#c8", "zh-340#c9", "zh-340#c10", "zh-340#c11", "zh-340#c13", "zh-340#c14", "zh-340#c15", "zh-340#c16", "zh-340#c17", "zh-340#c18", "zh-340#c19", "zh-340#c20", "zh-340#j0", "zh-340#j1", "zh-340#j2", "zh-340#j3", "zh-340#j4", "zh-340#j5", "zh-340#j6", "zh-340#j7", "zh-340#j8", "zh-340#j9", "zh-340#j10", "zh-340#j11", "zh-340#j12", "zh-340#j13"]);
  /* v02：262 張「只有自動答案」的校框卡在台上是 decided（jdg note「自動・…」）→ 原本算已確認；改算 Claude 判定一致。
     卡：Jun 答過（非自動）＝已確認；名單內且（沒答或只有自動答案）＝一致；名單外沒答＝待確認。題（多卡）：有待確認卡＝待確認；否則有一致卡＝一致；其餘已確認 */
  const auto = d => !!(d && /^自動/.test(String(d.note || "")));
  const cjCard = id => { if (!CJ.has(id)) return false; const d = decided(id); return !d || auto(d); };
  const tCJ = t => { let n = 0; for (const c of t.cards) { const d = decided(c.id); if (cjCard(c.id)) { n++; continue; } if (!d) return false; } return n > 0; };
  const cjC = c => CJ.has(c.id) && !cok((D().coll || {})[c.id]);
  window.__M19 = { CJ, tCJ, cjC, cjCard };
  const swap = (k, fn) => { const S = P(), o = S.jf2; S.jf2 = k; try { return fn(); } finally { S.jf2 = o; } };
  const oVT = window.visibleTasks; window.visibleTasks = function () { const f = P().jf2 || "all";
    if (f === "cj") { const s = new Set(swap("all", () => oVT.apply(this, arguments)).concat(swap("done", () => oVT.apply(this, arguments))).map(t => t.id)); return TL().filter(t => s.has(t.id) && tCJ(t)); }
    const L = oVT.apply(this, arguments); return f === "todo" || f === "done" ? L.filter(t => !tCJ(t)) : L; };
  const oCN = window.collNavRaw; window.collNavRaw = function () { const f = P().jf2 || "all", K = D().coll || {};
    if (f === "cj") return swap("all", () => oCN.apply(this, arguments)).filter(c => CJ.has(c.id) && !cok(K[c.id]));
    const L = oCN.apply(this, arguments); return f === "todo" ? L.filter(c => !CJ.has(c.id)) : L; };
  const oVTD = window.__VOLTODO; if (oVTD) window.__VOLTODO = function (v) { const r = oVTD.apply(this, arguments); return { 框: r.框.filter(t => !tCJ(t)), 字: r.字.filter(c => !CJ.has(c.id)) }; };
  try { UI.rerender(null); } catch (e) {}
})();
