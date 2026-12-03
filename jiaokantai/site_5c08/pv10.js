/* ===== 道藏校勘台 預覽頁 v10（pv10.js v01，2026-11-26；Jun 19:31–19:52）=====
 * A. 分類改在清單裡：校框清單依框種類（九色）篩選；校字清單依狀態（要更多資料、三本有差異、IDS 字、符、Claude 標不明）篩選；兩邊都有「舊答案待轉」。
 * B. 整頁：卷234 起，本篩選不列涵芬樓、三家本（卷232–233 照列）——在 pv8bar.js。
 * C. 逐字 v10：直排、由右至左、照原書行款；文字只用淡底色表示含義（圖例＝開關）；縫／疊／抄與接縫線畫在影像上；左邊卷目錄；390 只留定本。
 *    原則：影像上只畫各本自己的真框、用原框九色；沒有真框就不畫。
 */
(function () {
  if (typeof UI === "undefined") return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const H = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const EDS = ["宮內廳", "白雲觀", "中華"];

  /* =================== A. 清單分類 =================== */
  const KOPT = ["全部"].concat(typeof KINDS !== "undefined" ? KINDS.map(k => KN(k)) : []).concat(["舊答案待轉"]);
  const ZOPT = ["全部", "要更多資料", "三本有差異", "IDS 字", "符", "Claude 標不明", "舊答案待轉"];
  let KC = null; setInterval(() => { KC = null; }, 1500);
  function taskKinds(t) { KC = KC || new Map(); if (KC.has(t.id)) return KC.get(t.id); const out = new Set();
    try { const p = PG[t.page]; if (p) { const [X, Y, W, Hh] = taskRegion(t); (eff(p).boxes || []).forEach(b => { if (b[0] < X + W && b[0] + b[2] > X && b[1] < Y + Hh && b[1] + b[3] > Y) out.add(KN(KINDS[b[4]])); }); } } catch (e) {}
    const J = D().jdg || {}; if (t.cards.some(c => (J[c.id] || {}).v === "不明")) out.add("舊答案待轉");
    KC.set(t.id, out); return out; }
  const ZC = {}; function collCol(vol) { if (ZC[vol]) return ZC[vol]; const X = window.__PV8; if (!X || !X.DATA[vol]) return ZC[vol] = {};
    const R = X.prep(vol), mk = X.marks(R, vol), m = {}; Object.entries(mk.Q).forEach(([col, L]) => L.forEach(q => { if (q.k === "字") m[q.id] = +col; })); return ZC[vol] = { R, m }; }
  function collTags(c) { const K = (D().coll || {})[c.id] || {}, out = new Set(), eds = Object.keys(c.v || {});
    if (K.more) out.add("要更多資料");
    if (new Set(eds.map(e => c.v[e] && c.v[e].c).filter(Boolean)).size > 1) out.add("三本有差異");
    if (eds.some(e => /〔[⿰-⿻]/.test((c.v[e] || {}).c || ""))) out.add("IDS 字");
    const cc = collCol(c.vol); const col = cc.m ? cc.m[c.id] : undefined;
    if (K.fu || (col !== undefined && cc.R.M[col].t.some(x => x && x[6] === 3))) out.add("符");
    if (eds.some(e => (c.v[e] || {}).st === 2 || (c.v[e] || {}).c === "不明")) out.add("Claude 標不明");
    if (K.v === "不明") out.add("舊答案待轉");
    return out; }
  const oVT = window.visibleTasks, oCN = window.collNavRaw;
  window.visibleTasks = function () { const L = oVT.apply(this, arguments), k = P().pv10K || "全部";
    return (P().catf || "全部") === "框" && k !== "全部" ? L.filter(t => taskKinds(t).has(k)) : L; };
  window.collNavRaw = function () { const L = oCN.apply(this, arguments), z = P().pv10Z || "全部";
    return z !== "全部" ? L.filter(c => collTags(c).has(z)) : L; };
  UI.act("pv10K", el => { P().pv10K = el.dataset.v; UI.prefChanged(); UI.rerender(null); });
  UI.act("pv10Z", el => { P().pv10Z = el.dataset.v; UI.prefChanged(); UI.rerender(null); });
  window.__PV10 = { KOPT, ZOPT, taskKinds, collTags };

  /* =================== C. 逐字 v10 =================== */
  const COLORS = [["d", "三本有差異", "三本讀法不同（程式對齊的候選，要看圖確認）；三本改成一樣或定本確認後消失。底色預設關，打開時只上底色，字一律黑色。定本行上方的紅點＝段落開頭（由版面判斷：前一行沒寫到底，或是目錄標題）"], ["qz", "有校字題", "這個字有待決定的校字題；答完就消失"], ["qk", "有校框題", "這裡有待決定的校框題；答完就消失"],
    ["u", "未確認", "定本狀態是「未確認」；確認後消失"], ["m", "待資料", "標了「要更多資料」的題；拿到資料、確認後消失"], ["x", "不明（灰框）", "Claude 標不明的字用灰框佔位"], ["g", "〔圖〕", "圖像的位置用〔圖〕佔位，點了看影像"], ["tb", "他本補", "宮內廳沒有（或不明）、照白雲觀或中華補的字（Jun 11/30 決定）；淡綠底。字照正常大字排在原位"]];
  const onC = k => { const o = P().pv10C || {}; return k === "x" || k === "g" || k === "tb" ? o[k] !== false : o[k] === true; };   // v12（Jun 20:35）：含義底色預設關
  const X = () => window.__PV8;
  const XOUT = (R, j) => !!(R.d.X && R.d.X[j] && R.M[j] && !R.M[j].t[0]);   /* 26.0 三之5：匯入時判「讀序不一致」退回的補字欄，不進定本（畫面、文字檔、回讀都跳過） */
  const vol = () => (X() && X().DATA[P().pvVol]) ? P().pvVol : null;
  const CK = {};
  function prep10(v) {
    const R = X().prep(v), key = v + "|" + (T3() ? "t3|" : "") + "toc" + tocEv().n + "|" + JSON.stringify(Object.keys(D().coll || {}).length) + "|" + Object.keys(D().jdg || {}).length + "|" + stampQ();
    if (CK[v] && CK[v].key === key) return CK[v];
    const mk = X().marks(R, v), K = D().coll || {}, J = D().jdg || {};
    const cls = R.M.map((m, j) => { const c = []; const q = mk.Q[j] || [];
      if (m.diff) c.push("d"); if (q.some(x => x.k === "字" && !x.done)) c.push("qz"); if (q.some(x => x.k === "框" && !x.done)) c.push("qk");
      if (!m.diff && m.t.some(x => x && x[6] === 1)) c.push("u");
      if (q.some(x => x.k === "字" && (K[x.id] || {}).more) || q.some(x => x.k === "框" && (TL().find(t => t.id === x.id) || { cards: [] }).cards.some(cc => (J[cc.id] || {}).v === "要資料"))) c.push("m");
      return c; });
    // 定本的行：照主本宮內廳的行（頁＋行）；宮內廳沒有字的欄跟前一欄同一行
    const lines = []; let cur = null, lastKey = null;
    R.M.forEach((m, j) => { const g = m.t[0], k = g ? g[0] + ":" + g[8] : lastKey; if (k !== lastKey || !cur) { cur = { k, cols: [] }; lines.push(cur); lastKey = k; } cur.cols.push(j); });
    // 圖像佔位：宮內廳的〔圖〕在哪一欄之前
    const imgBefore = {}; ((R.d.IMG || {})["宮內廳"] || []).forEach(x => { const col = R.colOf["宮內廳"][x[0]]; if (col >= 0) (imgBefore[col] = imgBefore[col] || []).push(x); });
    return CK[v] = { v, key, R, mk, cls, lines, imgBefore, toc: tocApply(v, R, toc3(toc(R, lines), R, lines)) };   /* K4TOC */
  }

  /* C6：目錄三層（I24C6：Jun 11/29 23:16 決定用三層，口頭決定、總監轉；雲端 sysdec.c6 有紀錄時以雲端為準，改答後回到待決定） */
  const C6FIX = { v: "三層", at: 1795965360000, by: "Jun", via: "11/29 23:16 口頭決定，總監轉" };
  function C6D() { const c = (D().sysdec || {}).c6; if (c) return c.v ? c : null; return C6FIX; }   /* F21C6：共用的系統決定 */
  function T3() { return !!(C6D() && C6D().v === "三層"); }   /* M12TOC：「三層目錄」膠囊拿掉，個人開關 pv17toc3 不再作用 */
  function c6html() { const d = C6D(); if (!d) return `<span class="c6dec" role="group" aria-label="待決定：目錄要不要用三層"><b>待決定</b>目錄要不要用三層？<button type="button" data-a="c6dec" data-v="三層">用三層</button><button type="button" data-a="c6dec" data-v="兩層">維持兩層</button></span>`;
    return `<span class="c6dec done" title="${H((d.by || "") + " " + (d.via || new Date(+d.at || 0).toLocaleString("zh-TW", { hour12: false })))}">已決定：${d.v === "三層" ? "用三層" : "維持兩層"}<button type="button" class="quiet" data-a="c6dec" data-v="">改答</button></span>`; }
  function toc3(T, R, lines) { if (!T3()) return T;
    const have = new Set(); T.forEach(t => { have.add(t.col); (t.kids || []).forEach(k => have.add(k.col)); });
    const txt = L => L.cols.map(j => R.M[j].ch).join("").replace(/〔[^〕]*〕/g, "□");
    const flat = []; T.forEach(t => { flat.push({ lv: t.lv | 0, t: t.t, col: t.col, ok: t.ok, kids: [] }); (t.kids || []).forEach(k => flat.push({ lv: k.lv == null ? 2 : k.lv | 0, t: k.t, col: k.col, ok: k.ok, kids: [] })); });   /* M13LV：照目錄資料的層級 */
    const cand = []; lines.forEach(L => { const c = L.cols[0]; if (have.has(c)) return; const t = txt(L); if (t.length < 2 || t.length > 12) return;
      if (/(符|咒|呪|訣|法|印|罡)$/.test(t) || /^(主法|罩法)/.test(t)) cand.push({ lv: 2, t, col: c, ok: false }); });
    const all = flat.concat(cand.map(c => Object.assign(c, { third: true }))).sort((a, b) => a.col - b.col), out = []; let cur = null;
    all.forEach(x => { if (x.third) { if (cur) cur.kids.push(x); else out.push(x); return; } if (x.lv === 1) cur = x; else cur = null; out.push(x); });
    return out; }
  /* K4TOC 26.0：目錄層級事件（D().log，act＝"目錄層級"；鍵＝卷|頁:行|標題） */
  function tocKey(v, R, t) { const g = R.M[t.col] && R.M[t.col].t[0]; return v + "|" + (g ? R.d.pages["宮內廳"][g[0]] + ":" + g[8] : "c" + t.col) + "|" + String(t.t || "").slice(0, 24); }
  function tocEv() { const L = D().log || [], M = new Map(); let n = 0; for (const x of L) if (x && x.act === "目錄層級" && x.key) { n++; if (!M.has(x.key)) M.set(x.key, []); M.get(x.key).push(x); } M.forEach(a => a.sort((p, q) => (p.at || 0) - (q.at || 0))); return { M, n }; }
  function tocApply(v, R, T) { const E = tocEv().M, flat = []; T.forEach(t => { flat.push(t); (t.kids || []).forEach(k => flat.push(k)); });
    flat.forEach(t => { t.key = tocKey(v, R, t); t.lv0 = t.lv0 != null ? t.lv0 : (t.lv | 0); const a = E.get(t.key); t.hist = a ? a.length : 0; t.lv = a && a.length ? +a[a.length - 1].lv : t.lv0; });
    flat.sort((p, q) => p.col - q.col); const out = []; let cur = null;
    flat.forEach(t => { const it = Object.assign({}, t, { kids: [] }); if (it.lv === 0) { out.push(it); cur = null; } else if (it.lv === 1) { out.push(it); cur = it; } else { if (cur) cur.kids.push(it); else out.push(it); } });
    return out; }
  function tocSet(key, lv, undo) { const E = tocEv().M.get(key) || [], now = Date.now();
    if (undo) { if (!E.length) return; const prev = E.length >= 2 ? +E[E.length - 2].lv : (E[E.length - 1].from == null ? +lv : +E[E.length - 1].from);   /* M12TOC：from＝null → 原始層級 */ (D().log = D().log || []).push({ at: now, act: "目錄層級", key, lv: prev, from: +E[E.length - 1].lv, undo: true, by: "Jun" }); }
    else { const cur = E.length ? +E[E.length - 1].lv : null; (D().log = D().log || []).push({ at: now, act: "目錄層級", key, lv, from: cur, by: "Jun" }); }
    UI.changed(); const r = $("#pv10"); if (r) r.dataset.key = ""; UI.rerender(null); }
  UI.act("pv26lv", el => tocSet(el.dataset.k, +el.dataset.v, false));
  UI.act("pv26lvu", el => tocSet(el.dataset.k, +(el.dataset.b || 0), true));   /* M12TOC：帶原始層級 */
  /* M12TOC 27.0：目錄欄寬度（本機 localStorage pv27tocw；160px～畫面一半；預設 200） */
  const TOCW0 = 200, tocWMax = () => Math.max(160, Math.round(innerWidth * .5));
  function tocW27() { let w = TOCW0; try { const x = +localStorage.getItem("pv27tocw"); if (x > 0) w = x; } catch (e) {} return Math.round(Math.max(160, Math.min(tocWMax(), w))); }
  function tocWSet(w, save) { w = Math.round(Math.max(160, Math.min(tocWMax(), w))); const r = $("#pv10"); if (r) { r.style.setProperty("--tocw", w + "px"); r.classList.toggle("tocwide", w > TOCW0); } const sp = $(".pv27tw"); if (sp) sp.setAttribute("aria-valuenow", String(w));
    if (save) { try { if (w === TOCW0) localStorage.removeItem("pv27tocw"); else localStorage.setItem("pv27tocw", String(w)); } catch (e) {} UI.rerender(null); } return w; }
  /* 目錄條在定本窗圓點的行鍵（＝defItems 給圓點的 data-l：宮內廳頁序:行號） */
  function tocLk(R, col) { const g = R.M[col] && R.M[col].t[0]; return g ? g[0] + ":" + g[8] : ""; }
  const tocEsc = x => String(x == null ? "" : x).replace(/["\\]/g, "\\$&");
  /* 目前位置：定本窗目前選到的字（沒選字＝目前這句的第一個字）屬於哪一條目錄＝欄號 ≤ 它的最後一條 */
  function tocCur27(Z, v) { const root = $("#pv10"); if (!root) return; const R = Z.R, s = curS(R, v), S = R.S[s]; if (!S) return;
    const sel = P().pv8sel && P().pv8sel.vol === v && R.sOf[P().pv8sel.c] === s ? P().pv8sel.c : -1, c = sel >= 0 ? sel : S[0];
    const flat = []; (Z.toc || []).forEach(t => { flat.push(t); (t.kids || []).forEach(k => flat.push(k)); }); let cur = null; flat.forEach(t => { if (t.col <= c && (!cur || t.col >= cur.col)) cur = t; });
    root.querySelectorAll(".pv10toc .row.cur").forEach(x => { x.classList.remove("cur"); x.removeAttribute("aria-current"); });
    let st = document.getElementById("pv27tcur"); if (!st) { st = document.createElement("style"); st.id = "pv27tcur"; document.head.append(st); }
    root.dataset.tcur = cur ? String(cur.col) : "";
    const sel1 = t => `.pv10full .tdot[data-l="${tocEsc(tocLk(R, t.col))}"][data-t="${tocEsc(t.t)}"]`, hol = flat.filter(t => t.ok === false);
    st.textContent = (hol.length ? hol.map(sel1).join(",") + "{background:#fff!important;box-shadow:inset 0 0 0 1.6px currentColor}" : "")
      + (cur ? `${sel1(cur)}{box-shadow:${cur.ok === false ? "inset 0 0 0 1.6px currentColor," : ""}0 0 0 2px #fff,0 0 0 3.5px var(--toc-ring-p)!important}` : "");
    if (!cur) return;
    const row = root.querySelector(`.pv10toc .row[data-c="${cur.col}"]`); if (!row) return; row.classList.add("cur"); row.setAttribute("aria-current", "location");
    const nv = row.closest(".pv10toc"), nr = nv.getBoundingClientRect(), rr = row.getBoundingClientRect(), hh = (nv.querySelector("h3") || { offsetHeight: 0 }).offsetHeight;
    if (nr.height > 0 && (rr.top < nr.top + hh || rr.bottom > nr.bottom)) nv.scrollTop += rr.top - nr.top - nr.height / 3; }   /* 只捲目錄欄，不捲整頁 */
  UI.act("pv27lvm", () => { window.__pv27lvm = !window.__pv27lvm; const nv = $(".pv10toc"), b = $(".pv27lvb"); if (nv) nv.classList.toggle("lvm", !!window.__pv27lvm);
    if (b) { b.setAttribute("aria-pressed", String(!!window.__pv27lvm)); b.textContent = window.__pv27lvm ? "✓ 完成" : "改層級"; b.title = window.__pv27lvm ? "收起改層級控制" : "在每條旁顯示改層級控制（存雲端，可按 ↶ 復原）；再按收起"; } });
  /* 拖拉分隔線（pointer events；滑鼠、觸控、筆都可；pointerup／cancel／lostpointercapture 都收尾） */
  if (!window.__pv27twOn) { window.__pv27twOn = true;
    document.addEventListener("pointerdown", e => { const sp = e.target.closest && e.target.closest(".pv27tw"); if (!sp || e.button > 0) return; e.preventDefault();
      const nv = $(".pv10toc"); if (!nv) return; const x0 = e.clientX, w0 = nv.getBoundingClientRect().width; let w = w0, done = false; sp.classList.add("drag"); try { sp.setPointerCapture(e.pointerId); } catch (_) {}
      const mv = ev => { w = tocWSet(w0 + (ev.clientX - x0), false); };
      const end = () => { if (done) return; done = true; sp.classList.remove("drag"); sp.removeEventListener("pointermove", mv); ["pointerup", "pointercancel", "lostpointercapture"].forEach(t => sp.removeEventListener(t, end)); if (Math.abs(w - w0) >= 1) tocWSet(w, true); };
      sp.addEventListener("pointermove", mv); ["pointerup", "pointercancel", "lostpointercapture"].forEach(t => sp.addEventListener(t, end)); });
    document.addEventListener("dblclick", e => { if (e.target.closest && e.target.closest(".pv27tw")) { tocWSet(TOCW0, true); UI.toast("目錄欄寬度回到預設"); } });
    document.addEventListener("keydown", e => { const sp = e.target.closest && e.target.closest(".pv27tw"); if (!sp) return; const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (d) { e.preventDefault(); e.stopPropagation(); tocWSet(tocW27() + d * (e.shiftKey ? 40 : 10), true); setTimeout(() => { const s2 = $(".pv27tw"); if (s2) s2.focus(); }, 0); }
      else if (e.key === "Home" || e.key === "Enter") { e.preventDefault(); tocWSet(TOCW0, true); } }, true); }
  function stampQ() { let a = 0; const J = D().jdg || {}, K = D().coll || {}; for (const k in J) a += +J[k].at || 0; for (const k in K) a += +K[k].at || 0; return a; }
  /* 目錄：由定本行的位置與寫法找候選，全部標【個人推論】 */
  function toc(R, lines) {
    if (window.PV11TOC) {   // v11：用對過影像的目錄（目錄核對_v11.md）
      const v = Object.keys(X().DATA).find(k => X().DATA[k] === R.d) || R.d.vol || "", out = []; let cur = null;
      const pg = R.d.pages["宮內廳"], key = (p, l) => pg.indexOf(p) + ":" + l, at = {};
      lines.forEach(L => { const g = R.M[L.cols[0]].t[0]; if (g) { const k = g[0] + ":" + g[8]; if (at[k] === undefined) at[k] = L.cols[0]; } });
      const LT = lines.map(L => { const g = R.M[L.cols[0]].t[0]; return { c: L.cols[0], pi: g ? g[0] : -9, s: L.cols.map(j => R.M[j].ch).join("").replace(/[\s\u3000]/g, "") }; });   /* I24TOC：搬字後頁行對不上，改找前後一張裡以標題開頭的行 */
      const byText = t => { const h = String(t.t || "").split(/[\s\u3000（(]/)[0], pi = pg.indexOf(t["頁"]); if (h.length < 2 || pi < 0) return undefined; const m = LT.find(x => Math.abs(x.pi - pi) <= 1 && x.s.startsWith(h)); return m ? m.c : undefined; };
      window.PV11TOC.filter(t => t["卷"] === v).forEach(t => { let col = at[key(t["頁"], t["行"])]; if (col === undefined) col = byText(t); if (col === undefined) return;
        const it = { lv: t.lv, t: t.t, col, ok: true };
        if (t.lv === 0) { out.push(it); cur = null; } else if (t.lv === 1) { cur = { ...it, kids: [] }; out.push(cur); } else { if (cur) cur.kids.push(it); else out.push(it); } });
      return out; }

    const txt = L => L.cols.map(j => R.M[j].ch).join(""), out = []; let cur = null;
    lines.forEach((L, i) => { const t = txt(L).replace(/〔[^〕]*〕/g, "□");
      if (/^道法會元卷之/.test(t)) { out.push({ lv: 0, t, col: L.cols[0] }); cur = null; return; }
      const prevEnd = i > 0 ? R.d.P[lines[i - 1].cols[lines[i - 1].cols.length - 1]] : "。";
      if (t.length >= 3 && t.length <= 12 && /[法錄録篇品章訣經]$/.test(t) && (!prevEnd || /[。：]/.test(prevEnd || "。"))) { cur = { lv: 1, t, col: L.cols[0], kids: [] }; out.push(cur); return; }
      if (t.length >= 2 && t.length <= 10 && /(符|呪|咒|訣)$/.test(t)) { const it = { lv: 2, t, col: L.cols[0] }; if (cur) cur.kids.push(it); else out.push(it); } });   // 整行短、以符／呪／咒／訣收尾＝符、咒、訣的標題行（候選）
    return out; }

  // 一個字的 HTML（定本或某本）；底色只用 class，不插任何符號
  function ch(z, st, fl, cls, j, sel) {
    const g = z === "不明" || st === 2 ? "□" : z, c = ["c"].concat(cls).concat(st === 2 ? ["x"] : []).concat(/n/.test(fl) && !/[RL]/.test(fl) ? ["n"] : []).concat(g.length > 1 ? ["ids"] : []).concat(j === sel ? ["on"] : []);
    return `<span class="${c.join(" ")}" data-a="pv10c" data-c="${j}">${H(g)}</span>`; }
  // 一行字：雙行小注照原書排成兩小行（右行在前、左行在後＝閱讀順序）
  function lineHTML(items, R, e) { // items: [{z,st,fl,cls,j}] 或 {img:[頁,x,y,w,h]}
    let o = "", i = 0;
    while (i < items.length) { const it = items[i];
    if (it.img) { o += R ? partHTML(R, e, it.img) : `<span class="c g" data-a="pv10g" data-p="${H(it.img.join("|"))}" title="圖像">〔圖〕</span>`; i++; continue; }
      if (/[RL]/.test(it.fl || "")) { const r = [], l = []; while (i < items.length && !items[i].img && /[RL]/.test(items[i].fl || "")) { (/R/.test(items[i].fl) ? r : l).push(items[i]); i++; }
        o += `<span class="dz"><span class="dzr">${r.map(x => ch(x.z, x.st, x.fl, x.cls, x.j, x.sel)).join("")}</span><span class="dzl">${l.map(x => ch(x.z, x.st, x.fl, x.cls, x.j, x.sel)).join("")}</span></span>`; continue; }
      o += ch(it.z, it.st, it.fl, it.cls, it.j, it.sel); i++; }
    return o; }

  /* v11：部件照刻本排列（判讀手冊步驟 4 之3、三之2、五 如意符讀法）
     資料照讀序（序）排；同一頁相鄰兩行（行 n、n+1）交錯出現（例：○ 天圓人／長生）＝一組「兩行並排」：右行先、左行後（DOM 順序＝讀序）。
     判斷：A 行的一段後面接 B＝A+1 行的一段，而且 A 行在這之前已經出現在同一顯示行裡、或在後面幾段又回到 A 行。
     部件（圖像框）用該本影像裁的小圖佔在原位（跟字同比例）；太大的圖（符）用〔圖〕。複製時部件出現〔圖〕。 */
  const MED = {};
  function med(R, e) { if (MED[e]) return MED[e]; const a = R.T[e].filter(t => !/[nRLi]/.test(t[7])).map(t => Math.max(t[3], t[4])).sort((x, y) => x - y); return MED[e] = a[a.length >> 1] || 180; }
  function partHTML(R, e, im) { const [pid, x, y, w, h] = im; const P0 = X().pageImg(pid), s = 19 / med(R, e), W = w * s, Hh = h * s;
    if (!P0.W || W > 64 || Hh > 120) return `<span class="c g" data-a="pv10g" data-p="${H(pid)}|${x},${y},${w},${h}" title="圖像（太大，用〔圖〕佔位）：點了看影像">〔圖〕</span>`;
    return `<span class="c g part" data-a="pv10g" data-p="${H(pid)}|${x},${y},${w},${h}" title="部件（從${H(e)}影像裁切）" style="width:${W.toFixed(1)}px;height:${Hh.toFixed(1)}px;background-image:url('${P0.src}');background-size:${(P0.W * s).toFixed(1)}px ${(P0.H * s).toFixed(1)}px;background-position:${(-x * s).toFixed(1)}px ${(-y * s).toFixed(1)}px"><span class="cp">〔圖〕</span></span>`; }
  function seqLines(items) {   // items：{L:"頁序:行", ...}；回傳顯示行 [{L, parts:[item 或 {pair:[A,B]}]}]
    const runs = []; items.forEach(it => { const r = runs[runs.length - 1]; if (r && r.L === it.L) r.items.push(it); else runs.push({ L: it.L, items: [it] }); });
    const num = L => { const [p, n] = String(L).split(":"); return [p, +n]; }, out = []; let cur = null;
    for (let k = 0; k < runs.length; k++) { const A = runs[k], B = runs[k + 1], [pa, na] = num(A.L);
      let pair = false; if (B) { const [pb, nb] = num(B.L); pair = pb === pa && nb === na + 1 && (runs.slice(k + 2, k + 8).some(r => r.L === A.L) || (cur && cur.L === A.L && cur.parts.length > 0)); }
      if (!cur || cur.L !== A.L) { cur = { L: A.L, parts: [] }; out.push(cur); }
      if (pair) { cur.parts.push({ pair: [A.items, B.items] }); k++; } else cur.parts.push(...A.items); }
    return out; }
  function partsHTML(R, e, parts) { let o = "", buf = [];
    const flush = () => { if (buf.length) { o += lineHTML(buf, R, e); buf = []; } };
    parts.forEach(p => { if (p.pair) { flush(); o += `<span class="pr"><span class="prr">${lineHTML(p.pair[0], R, e)}</span><span class="prl">${lineHTML(p.pair[1], R, e)}</span></span>`; } else buf.push(p); });
    flush(); return o; }
  function linesHTML(R, e, items) { return seqLines(items).map(l => `<div class="vl">${partsHTML(R, e, l.parts)}</div>`).join(""); }
  /* ===== v12：依框座標排字（版面＝刻本）=====
     每個框照它在該本影像上的座標放一個文字格：字放在框的位置、字級依框高；部件與圖像框放該本影像的裁切圖（裡面藏可複製的〔圖〕）。
     DOM 順序＝讀序（資料的序；雙行先右後左），選取複製照閱讀順序。頁照拼接接起來：由右往左排，宮內廳照拼接線切掉重疊的部分。 */
  /* v16：定本的頁 id 是檔號；宮內廳有 4 頁校勘台頁 id 跟別的檔號撞名（例 gnt-3637-0012 在校勘台是檔號 3639-0012），頁名直接用檔號，不查 PV6MAP */
  const NM16 = id => /^gnt-\d{4}-\d{4}$/.test(id) ? id.slice(4) : (((window.PV6MAP || {})[id] || {}).name || id);
  const ZOOM = k => { const o = P().pv12z || {}; return Math.min(3, Math.max(.5, o[k] || o[String(k).split("|")[0]] || 1)); };   /* C4-17.0：「影像|白雲觀」各本自己的鍵 */
  /* v16（Jun 14:46 第 6 項）：宮內廳相鄰兩張翻拍重疊約 900px。根本原因：原本照 nbCut 切，宮內廳的拼接表沒有 cut（＝整張），
     兩頁整張並排 → 重疊段（同一個符、同一行字）出現兩次。改用 SEAM16（原圖重疊比對的位移）：重疊段歸前一張，後一張只取到 ox。
     定本的頁 id 是檔號，不再拿檔號去查拼接表 NB（NB 的鍵是校勘台頁 id，有 4 頁撞名，會查到別帖的頁）。 */
  function cutOf(id) { if (window.DZI) return DZI.cut(id);   /* IMG-16.0／B1 */
    const im = X().pageImg(id); let a = 0, b = im.W || 0;
    if (/^gnt-/.test(id)) { const r = window.SEAM16R && SEAM16R(id); if (r && r.x > 0 && r.x < b) b = r.x; return [a, b]; }
    try { const q = PGID(id), p = q && PG[q], nb = (q && (window.NB || {})[q]) || {};
      if (p && nb.L) a = Math.max(a, nbSeam(p, "L")); if (p && nb.R) b = Math.min(b, nbSeam(p, "R")); } catch (e) {}
    return [a, b]; }
  /* 段落：定本那一行上方加紅點。判斷（【個人推論】，滑過圖例有說明）：前一行沒有寫到底（離本頁正文底端還有一個半字以上），或這一行是目錄裡的標題 */
  function paraDots(Z) { const R = Z.R, pg = R.d.pages["宮內廳"], bot = {}, out = [], tocCols = new Set();
    (Z.toc || []).forEach(t => { tocCols.add(t.col); (t.kids || []).forEach(k => tocCols.add(k.col)); });
    R.T["宮內廳"].forEach(t => { bot[t[0]] = Math.max(bot[t[0]] || 0, t[2] + t[4]); });
    let prev = null;
    Z.lines.forEach(L => { const gs = L.cols.map(j => R.M[j].t[0]).filter(Boolean); if (!gs.length) return; const f = gs[0], last = gs[gs.length - 1];
      const start = !prev || tocCols.has(L.cols[0]) || (prev.last[2] + prev.last[4] < (bot[prev.last[0]] || 0) - prev.last[4] * 1.6);
      if (start) out.push({ dot: true, p: pg[f[0]], b: [f[1] + f[3] / 2 - f[4] * .12, f[2] - f[4] * .45, f[4] * .24, f[4] * .24] });
      prev = { last }; });
    return out; }
  /* v14：IDS 組字照結構排成跟一般字同大（⿰ 左右、⿱ 上下…，每個部件在它的位置縮放），不再縮成一排小字；
     看得到的組字不可選取，旁邊藏一份原本的〔IDS〕文字給選取、複製用。 */
  const CM = new Map();   // 這次排版一般字字級的中位數
  /* v16（Jun 14:46 第 7 項）：字級只照種類，不照框大小。根本原因：v12 起字級＝框的短邊×0.92，每個框大小不同 → 一卷出現 27–28 種字級。
     改成：大字一種（這次排版大字框短邊的中位數×0.92）、小注一種（小注框短邊的中位數×0.92；沒有小注時＝大字×0.6）；
     他本多出的字（虛線）、版心、還沒讀的〔圖內字〕用小注那一種；IDS 組字跟它所屬種類同一級。框種類判錯的框另列清單（字級異常框_v16.md），不在這裡改框。 */
  const KF = new Map();
  function cellMed(items, s) { const md = a => { a.sort((x, y) => x - y); return a[a.length >> 1] || 0; }, one = it => !it.img && !it.dot && !it.ins && [...String(it.z || "")].length === 1;
    const big = md(items.filter(it => one(it) && !it.note).map(it => Math.min(it.b[2], it.b[3]) * s * .92)), note = md(items.filter(it => one(it) && it.note).map(it => Math.min(it.b[2], it.b[3]) * s * .92));
    CM.set(s, big); KF.set(s, { big: Math.max(5, big), note: Math.max(5, note && note < big * .9 ? note : big * .6) }); }
  const kfs = (it, s) => { const k = KF.get(s) || { big: 16, note: 10 }; return it.tb ? k.big : it.note || it.ins || it.small || /^〔圖內字/.test(it.z || "") ? k.note : k.big; };
  const ROW = "⿰⿲⿺⿸⿹⿻", COLN = "⿱⿳⿵⿶⿷⿴", TRI = "⿲⿳";
  function idsTree(str) { const a = [...str]; let i = 0;
    const node = () => { const c = a[i++]; if (c === undefined) return null; if (ROW.includes(c) || COLN.includes(c)) { const n = TRI.includes(c) ? 3 : 2, kids = []; for (let k = 0; k < n; k++) kids.push(node()); return { op: c, kids: kids.filter(Boolean) }; } return { ch: c }; };
    const t = node(); return i === a.length ? t : null; }
  function idsBox(t, sx, sy) { if (t.ch) return `<span class="il"><span style="transform:scale(${sx.toFixed(3)},${sy.toFixed(3)})">${H(t.ch)}</span></span>`;
    const row = ROW.includes(t.op), n = t.kids.length;
    return `<span class="ib ${row ? "ir" : "ic"}">${t.kids.map(k => idsBox(k, row ? sx / n : sx, row ? sy : sy / n)).join("")}</span>`; }
  function idsHTML(g) { if (window.DZG && /^〔.+〕$/.test(g)) { const h = DZG.idsHTML(g); if (h) return h; } const m = /^〔(.+)〕$/.exec(g); if (!m) return null; const t = idsTree(m[1]); if (!t || t.ch) return null;
    return `<span class="ids2" aria-hidden="true">${idsBox(t, 1, 1)}</span><span class="idcp">${H(g)}</span>`; }
  function cell(it, x0, y0, s) {
    const L = (it.b[0] - x0) * s, T = (it.b[1] - y0) * s, W = it.b[2] * s, Hh = it.b[3] * s;
    const pos = `left:${L.toFixed(1)}px;top:${T.toFixed(1)}px;width:${W.toFixed(1)}px;height:${Hh.toFixed(1)}px`;
    if (it.tdot) { if (it.cx != null) { const w = Math.max(5, Math.min(10, it.S * s * .22)); return `<i class="tdot lv${it.lv | 0}" aria-hidden="true" data-l="${H(it.lk)}" data-t="${H(it.t)}" title="目錄（第 ${(it.lv | 0) + 1} 層）：${H(it.t)}" style="left:${((it.cx - x0) * s - w / 2).toFixed(1)}px;top:${((it.ct - y0) * s - w * 3).toFixed(1)}px;width:${w}px;height:${w}px"></i>`; }   /* C5-17.0：藍點在上層（字上 3 點高），紅點在下層 */
      return `<i class="tdot lv${it.lv | 0}" aria-hidden="true" data-l="${H(it.lk)}" data-t="${H(it.t)}" title="目錄：${H(it.t)}" style="${pos}"></i>`; }   // v16（第 8 項）：目錄項在定本那一行上方的藍點（固定不動）
    if (it.dot) return `<i class="pdot" aria-hidden="true" title="段落開頭（由版面判斷）" style="${pos}"></i>`;
    if (it.fig) return figCell(it, pos, W, Hh);
    if (it.img) { const P0 = X().pageImg(it.p); if (!P0.W) return `<span class="c g fimg noimg" data-a="pv10g" data-p="${H(it.p)}" style="${pos}"><span class="cp">〔圖〕</span></span>`;
      return `<span class="c g fimg" data-a="pv10g" data-p="${H(it.p)}|${it.b.join(",")}" title="圖像（部件或符，從這本影像裁切）" style="${pos};background-image:url('${P0.src}');background-size:${(P0.W * s).toFixed(1)}px ${(P0.H * s).toFixed(1)}px;background-position:${(-(it.b0 || it.b)[0] * s).toFixed(1)}px ${(-(it.b0 || it.b)[1] * s).toFixed(1)}px"><span class="cp">〔圖〕</span></span>`; }   /* SET-17.0：畫在排版位置、裁原圖位置 */
    const g = it.z === "不明" || it.st === 2 ? "□" : it.z, n = [...g].length;
    let fs = kfs(it, s), cls = ["c", "f"].concat(it.cls || []).concat(it.st === 2 ? ["x"] : []).concat(it.j === it.sel ? ["on"] : []).concat(it.ins ? ["ins"] : []);
    if ((it.cls || []).includes("fgtxt")) return `<span class="${cls.join(" ")}" ${it.j >= 0 ? `data-a="pv10c" data-c="${it.j}"` : ""} title="這裡是圖（讀法欄只放文字）" style="${pos};font-size:${fs.toFixed(1)}px">〔圖〕</span>`;   /* C3-17.0 */
    const ih = n > 1 ? idsHTML(g) : null;
    if (ih) { cls.push("fids"); return `<span class="${cls.join(" ")}" data-a="pv10c" data-c="${it.j}" title="${H(g)}" style="${pos};font-size:${fs.toFixed(1)}px">${ih}</span>`; }
    if (/^〔圖內字/.test(g)) { cls.push("funread"); return `<span class="${cls.join(" ")}" data-a="pv10c" data-c="${it.j}" title="圖內字（還沒讀）" style="${pos};font-size:${fs.toFixed(1)}px"><span class="idcp">${H(g)}</span></span>`; }
    if (n > 1) cls.push("fv");   // v16：多字格也用同一級（不再依框縮字）
    if (it.irn) cls.push("xn");   /* K15IRR */
    if (it.xr) { cls.push("xr"); fs = kfs({}, s) * Math.min(1, (it.xsz || it.S) / (it.S || 1)); }   /* K3XR */
    return `<span class="${cls.join(" ")}" data-a="pv10c" data-c="${it.j}"${it.rr ? ` title="未確認（框已改，待重讀）"` : ""} style="${pos};font-size:${fs.toFixed(1)}px" data-k="${(it.note || it.ins || it.small) && !it.tb ? "n" : "b"}"${it.xr ? ` data-n="${it.xn | 0}" title="交錯排：讀序第 ${it.xn | 0} 字（右起兩字一組）"` : it.irn ? ` data-n="${it.xn | 0}" data-l="${it.xl | 0}" title="照刻本原位排：這一行讀序第 ${it.xn | 0} 字"` : ""}>${H(g)}</span>`; }
  // items 依讀序；pages：[{id, x0, x1, y0, y1}]（讀序）；回傳 HTML（頁由右往左）
  /* v14：定本長卷只畫看得到的頁（前後各留約 1.5 屏），其餘先放同大小的空頁，捲到才填字（IntersectionObserver） */
  const LZ = { byP: null, pages: null, s: 1, colPage: new Map(), cells: new Map(), lit: [] };
  function fillPage(el) { if (!el || !el.dataset.lz) return; const p = LZ.pages[+el.dataset.i]; delete el.dataset.lz;
    el.insertAdjacentHTML("beforeend", LZ.byP.get(p.id).map(it => cell(it, p.x0, p.y0, LZ.s)).join("")); el.querySelectorAll(".c[data-c]").forEach(c => LZ.cells.set(+c.dataset.c, c)); }   // v16：字格查表（換句時不必在整卷裡找）
  function ensureCols(a, b) { const fu = $(".pv10full"); if (!fu) return; const ids = new Set(); for (let j = a; j < b; j++) { const p = LZ.colPage.get(j); if (p !== undefined) { ids.add(p); ids.add(p - 1); ids.add(p + 1); } }
    ids.forEach(i => fillPage(fu.querySelector(`.fpg[data-i="${i}"]`))); }
  function fillAll() { $$(".pv10full .fpg[data-lz]").forEach(fillPage); }
  /* v16（第 4 項）：捲到附近的頁排進佇列，每格畫面最多填 8ms（原本一次填好幾頁，切到逐字後馬上卡 0.1–0.2 秒） */
  const LQ = []; let LQB = false; function lqPump() { if (LQB) return; LQB = true; requestAnimationFrame(function step() { const t0 = performance.now(); while (LQ.length && performance.now() - t0 < 8) fillPage(LQ.shift()); if (LQ.length) requestAnimationFrame(step); else LQB = false; }); }
  function lazyWatch(fu) { const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); if (e.target.dataset.lz) LQ.push(e.target); } }); lqPump(); }, { root: fu, rootMargin: "0px 1500px" });
    fu.querySelectorAll(".fpg[data-lz]").forEach(el => io.observe(el)); }
  function scrollHTML(items, pages, s) {
    const byP = new Map(pages.map(p => [p.id, []])); items.forEach(it => { if (byP.has(it.p)) byP.get(it.p).push(it); });
    cellMed(items, s); LZ.byP = byP; LZ.pages = pages; LZ.s = s; LZ.colPage = new Map(); LZ.cells = new Map(); LZ.lit = []; pages.forEach((p, i) => byP.get(p.id).forEach(it => { if (it.j !== undefined) LZ.colPage.set(it.j, i); }));
    return `<div class="fx fscroll">` + pages.map((p, n) => `<div class="fpg fseam${n ? "" : " first"}" data-i="${n}" data-lz="1" data-p="${H(p.id)}" style="width:${((p.x1 - p.x0) * s).toFixed(1)}px;height:${((p.y1 - p.y0) * s).toFixed(1)}px"><span class="fpn" aria-hidden="true" data-n="${H((NM16(p.id)).replace(/^宮內廳\s*/, ""))}" title="主本宮內廳的頁（拼接處）"></span></div>`).join("") + `</div>`; }
  function scrollHTML_v13(items, pages, s) {
    const byP = new Map(pages.map(p => [p.id, []])); items.forEach(it => { if (byP.has(it.p)) byP.get(it.p).push(it); });
    return `<div class="fx fscroll">` + pages.map((p, n) => `<div class="fpg fseam${n ? "" : " first"}" data-p="${H(p.id)}" style="width:${((p.x1 - p.x0) * s).toFixed(1)}px;height:${((p.y1 - p.y0) * s).toFixed(1)}px"><span class="fpn" aria-hidden="true" data-n="${H((NM16(p.id)).replace(/^宮內廳\s*/, ""))}" title="主本宮內廳的頁（拼接處）"></span>${byP.get(p.id).map(it => cell(it, p.x0, p.y0, s)).join("")}</div>`).join("") + `</div>`; }
  function facs(items, pages, s) {
    cellMed(items, s);
    const byP = new Map(pages.map(p => [p.id, []])); items.forEach(it => { if (byP.has(it.p)) byP.get(it.p).push(it); });
    return `<div class="fx">` + pages.map(p => `<div class="fpg" data-p="${H(p.id)}" style="width:${((p.x1 - p.x0) * s).toFixed(1)}px;height:${((p.y1 - p.y0) * s).toFixed(1)}px" title="${H(NM16(p.id))}">${byP.get(p.id).map(it => cell(it, p.x0, p.y0, s)).join("")}</div>`).join("") + `</div>`; }
  /* v13（Jun 22:27）定本長卷：各頁由右至左無縫接成一條；同一縮放；頁的左右邊界取「半個行距」，所以跨頁處的行距跟同頁一樣；
     所有頁取同一個上下範圍（行頂、行底對齊）。宮內廳重疊段只算前一張（後一張的〔重疊〕格在資料裡本來就不排字）。 */
  function scrollExtent(items) { const M = new Map();
    items.forEach(it => { if (it.dot || it.ftb) return; const b = it.b; let m = M.get(it.p);   /* M11FTB：圖上的他本補不改頁範圍 */ if (!m) { m = { id: it.p, x0: 1e9, x1: 0, y0: 1e9, y1: 0, xs: [], ws: [] }; M.set(it.p, m); }
      m.x0 = Math.min(m.x0, b[0]); m.x1 = Math.max(m.x1, b[0] + b[2]); m.y0 = Math.min(m.y0, b[1]); m.y1 = Math.max(m.y1, b[1] + b[3]); if (!it.img && !it.ins) { m.xs.push(b[0] + b[2] / 2); m.ws.push(b[2]); } });
    const P0 = [...M.values()], Y0 = Math.min(...P0.map(m => m.y0)), Y1 = Math.max(...P0.map(m => m.y1)), med = a => { a = a.slice().sort((x, y) => x - y); return a[a.length >> 1] || 0; };
    return P0.map(m => { const cw = med(m.ws) || 150, xs = m.xs.filter((x, i) => m.ws[i] >= cw * .75).sort((a, b) => a - b), cl = [];   // 只用大字算行（小注雙行會把行距算成一半）
      xs.forEach(x => { if (!cl.length || x - cl[cl.length - 1] > cw * .6) cl.push(x); else cl[cl.length - 1] = (cl[cl.length - 1] + x) / 2; });
      const d = []; for (let i = 1; i < cl.length; i++) d.push(cl[i] - cl[i - 1]); const pitch = Math.min(med(d) || cw * 1.4, cw * 2.2), half = Math.max(4, (pitch - cw) / 2);
      const L0 = m.x0 - half, L1 = m.x1 + half;   // 頁邊＝最外側的字再外推（行距－字寬）的一半 → 跨頁兩行之間的空白＝同頁兩行之間的空白   // 頁邊＝最外行中心再外推半個行距 → 跨頁的行距＝同頁行距
      return { id: m.id, x0: L0, x1: L1, y0: Y0 - cw * 1.15, y1: Y1 + cw * 1 }; }); }   /* C5-17.0：上緣留藍、紅兩層點；下緣留小頁碼（不擋字） */
  function extent(items, pad, cut) { const M = new Map();
    items.forEach(it => { const b = it.b; let m = M.get(it.p); if (!m) { m = { id: it.p, x0: 1e9, x1: 0, y0: 1e9, y1: 0 }; M.set(it.p, m); }
      m.x0 = Math.min(m.x0, b[0]); m.x1 = Math.max(m.x1, b[0] + b[2]); m.y0 = Math.min(m.y0, b[1]); m.y1 = Math.max(m.y1, b[1] + b[3]); });
    return [...M.values()].map(m => { if (cut) { const [a, b] = cutOf(m.id); m.x0 = Math.min(m.x0, a || m.x0); m.x1 = Math.max(m.x1, b || m.x1); }
      return { id: m.id, x0: Math.max(0, m.x0 - pad), x1: m.x1 + pad, y0: Math.max(0, m.y0 - pad), y1: m.y1 + pad }; }); }
  // 定本：主本宮內廳的框；宮內廳沒有字的欄（他本多出的字）放在前一個字的下面，加虛線框
  // v14（Jun 12:10）：框位置與種類讀「目前的框」（Jun 的框優先，其次 Claude、程式）；對不上的字標「未確認（框已改，待重讀）」
  const LV = (R, e, i) => { const t = R.T[e][i]; const L = window.__PV14LIVE ? __PV14LIVE.tok(R, e, i) : null;
    return L || { b: [t[1], t[2], t[3], t[4]], note: /n/.test(t[7]), xr: /[RL]/.test(t[7]) && !/n/.test(t[7]), rr: false, img: false }; };   /* K3XR 26.0：雙行右／左＋大字＝交錯排大字，不是小注 */

  /* ===== v15（Jun 13:03）定本綠框圖 =====
     1. 取圖順序：宮內廳 → 白雲觀 → 中華；前一本「缺頁」或「目前的框裡沒有這個圖像框」才用下一本。圖旁小字標用了哪一本，點圖輪流看另兩本（記住）。
     2. 定本只存位置記號〔圖：框id〕＋圖內字文字（可搜尋）；圖一律用「目前的框」座標即時裁，不另存圖檔。框跟定本座標不同（改過）→ 圖跟著新框、該處標「未確認」。
     3. 跨頁的圖（前一頁左緣接下一頁右緣）合成一個圖，用兩頁照拼接線接起來的影像裁。
     4. 匯出定本文字檔時圖寫成〔圖：宮內廳 3638-0013 框12｜圖內字：…〕。 */
  const FIGO = ["宮內廳", "白雲觀", "中華"], K_IMG = typeof KINDS !== "undefined" ? KINDS.indexOf("圖像") : 2, FB = {};
  const ovA = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  const ovMin = (a, b) => ovA(a, b) / (Math.min(a[2] * a[3], b[2] * b[3]) || 1), iouF = (a, b) => { const i = ovA(a, b); return i / (a[2] * a[3] + b[2] * b[3] - i || 1); };
  const pnm = id => String(NM16(id)).replace(/^宮內廳\s*/, "");
  // 兩頁拼接的位移：下一頁（讀序在後、放左邊）的原點在前一頁座標的哪裡。用拼接表 NB（原圖重疊比對的 ox、oy）；沒有就用接縫線
  function offOf(A, B) { if (window.DZI) return DZI.off(A.p, B.p);   /* IMG-16.0／B1 */
    if (/^gnt-/.test(A.p) && window.SEAM16L) { const l = SEAM16L(A.p); if (l) return [l.x, l.y]; }   // v16：宮內廳用 SEAM16
    const nb = window.NB || {}, qa = (window.PGID && PGID(A.p)), qb = (window.PGID && PGID(B.p)), L = qa ? (nb[qa] || {}).L : null, Rr = qb ? (nb[qb] || {}).R : null;
    if (L && L.x != null) return [L.x, L.y || 0]; if (Rr && Rr.x != null) return [-Rr.x, -(Rr.y || 0)];
    const [a] = cutOf(A.p), [, b] = cutOf(B.p); return [(a || 0) - (b || X().pageImg(B.p).W || 0), 0]; }
  function copyMark(L) {   /* K7COPY 26.0：左緣重疊段的副本 */
    L.forEach(A => { if (A.copy) return; const [a] = cutOf(A.p); if (!(A.b[0] + A.b[2] <= a + 40)) return; let best = null, bv = .5;
      L.forEach(B => { if (B.pi !== A.pi + 1 || B.dupPrev) return; const [ox, oy] = offOf(A, B); const y0 = B.b[1] + oy, vy = Math.max(0, Math.min(A.b[1] + A.b[3], y0 + B.b[3]) - Math.max(A.b[1], y0)) / (Math.min(A.b[3], B.b[3]) || 1);
        const bx = B.b[0] + ox; if (bx + B.b[2] < A.b[0] - 60 || bx > A.b[0] + A.b[2] + 60) return; if (vy >= bv) { bv = vy; best = B; } });
      if (best) A.copy = best; }); }
  function pairUp(L) {   // 前一頁的圖貼左緣＋下一頁的圖（換到前一頁座標後）接到它、上下重疊過半 → 同一個跨頁圖
    L.forEach(A => { if (A.pair || A.pairOf) return; const [a] = cutOf(A.p); if (A.b[0] > a + 40) return; let best = null, bv = .5;
      L.forEach(B => { if (B.pi !== A.pi + 1 || B.pair || B.pairOf) return; const [ox, oy] = offOf(A, B); if (B.b[0] + B.b[2] + ox < A.b[0] - 40) return;
        const y0 = B.b[1] + oy, vy = Math.max(0, Math.min(A.b[1] + A.b[3], y0 + B.b[3]) - Math.max(A.b[1], y0)) / (Math.min(A.b[3], B.b[3]) || 1); if (vy >= bv) { bv = vy; best = B; } });
      if (best) { A.pair = best; best.pairOf = A; } }); }
  function figBase(v) { if (FB[v]) return FB[v]; const R = X().prep(v), L = {}, out = { figs: [], byG: new Map() };
    FIGO.forEach(e => { L[e] = ((R.d.IMG || {})[e] || []).map((x, gi) => ({ e, gi, x, col: R.colOf[e][x[0]], pi: x[1], p: R.d.pages[e][x[1]], b: [x[2], x[3], x[4], x[5]] }));
      L[e].forEach(o => { o.dupPrev = !!(window.DZI && DZI.dup(o.p, o.b)); }); if (e === "宮內廳") copyMark(L[e]); pairUp(L[e].filter(o => !o.dupPrev && !o.copy)); });   /* B1-16.0：宮內廳重疊段只算前一張——落在本張右接縫以右的圖（前一張已有同一張）不算、不配對 */
    const used = { 白雲觀: new Set(), 中華: new Set() };
    L["宮內廳"].forEach(A => { if (A.pairOf) return; if (A.dupPrev || A.copy) { out.byG.set(A.gi, { skip: true, dupPrev: A.dupPrev, copyOf: A.copy ? A.copy.gi : undefined }); return; } const f = { key: "g" + A.gi, col: A.col, parts: { 宮內廳: [A].concat(A.pair ? [A.pair] : []) } };
      ["白雲觀", "中華"].forEach(e => { let best = null, bd = 1e9;   // 他本：同一個位置（定本欄）前後 3 欄內、形狀最像的那個圖，每個只配一次
        L[e].forEach(c => { if (c.pairOf || c.dupPrev || used[e].has(c.gi) || c.col < 0) return; const d = Math.abs(c.col - A.col); if (d > 3) return;
          const sc = d + .5 * Math.abs(Math.log(((c.b[2] / c.b[3]) || 1) / ((A.b[2] / A.b[3]) || 1))); if (sc < bd) { bd = sc; best = c; } });
        if (best) { used[e].add(best.gi); f.parts[e] = [best].concat(best.pair ? [best.pair] : []); } });
      out.figs.push(f); out.byG.set(A.gi, f); if (A.pair) out.byG.set(A.pair.gi, { skip: f }); });
    return FB[v] = out; }
  function figTok(R, j) { const parts = {}; FIGO.forEach((e, k) => { const x = R.C[j][k]; if (x < 0) return; const t = R.T[e][x];
      if (e === "宮內廳" || LV(R, e, x).img) parts[e] = [{ e, p: R.d.pages[e][t[0]], pi: t[0], b: [t[1], t[2], t[3], t[4]], tok: true }]; });
    return { key: "t" + j, col: j, parts }; }
  function livePart(q) { const im = X().pageImg(q.p); if (!im.W || im.guess) return { ok: false, why: "缺頁" };
    const pid = window.PGID ? PGID(q.p) : null; let b = q.b, ref = null, chg = false;
    if (pid && PG[pid]) { const A = eff(PG[pid]); let bk = -1, bv = 0;
      A.boxes.forEach((c, k) => { if (c[4] !== K_IMG) return; const o = ovMin(q.b, c); if (o < .6) return; const u = o + iouF(q.b, c); if (u > bv) { bv = u; bk = k; } });
      if (bk < 0) return { ok: false, why: "目前的框裡沒有這個圖像框" };
      b = A.boxes[bk].slice(0, 4); ref = A.refs[bk]; chg = b.some((z, i) => Math.abs(z - q.b[i]) > 3); }
    return { ok: true, p: q.p, pid, b, ref, chg, im, name: pnm(q.p) }; }
  function regionOf(L) { const A = L[0]; if (L.length < 2) return A.b.slice(); const B = L[1], [ox, oy] = offOf(A, B), bx = [B.b[0] + ox, B.b[1] + oy, B.b[2], B.b[3]];
    const x0 = Math.min(A.b[0], bx[0]), y0 = Math.min(A.b[1], bx[1]), x1 = Math.max(A.b[0] + A.b[2], bx[0] + bx[2]), y1 = Math.max(A.b[1] + A.b[3], bx[1] + bx[3]); return [x0, y0, x1 - x0, y1 - y0]; }
  function figRes(v, f) { const C = {};
    FIGO.forEach(e => { const ps = f.parts[e]; if (!ps) { C[e] = { e, ok: false, why: "這本沒有對到這個圖" }; return; } const L = ps.map(livePart), bad = L.find(x => !x.ok);
      C[e] = bad ? { e, ok: false, why: bad.why } : { e, ok: true, L, chg: L.some(x => x.chg), reg: regionOf(L) }; });
    const av = FIGO.filter(e => C[e].ok), use = av[0] || null;   // v16（第 5 之1 項）：取圖順序只是系統選圖用，畫面固定用第一個可用的本，不切換
    const g0 = f.parts["宮內廳"], slot = C["宮內廳"].ok ? C["宮內廳"].reg : g0 ? regionOf(g0) : null;
    return { f, C, av, use, auto: av[0] || null, slot }; }
  const fid = c => c.L.map(x => (x.ref != null ? x.name + " 框" + x.ref : x.name + "（定本座標）")).join("＋");
  // 圖內字：宮內廳落在這個圖裡的字（定本欄）
  function figCols(v, fr) { const R = X().prep(v), e = fr.C["宮內廳"].ok ? "宮內廳" : fr.auto, c = e && fr.C[e]; if (!c || !c.ok) return [];
    const k = FIGO.indexOf(e), cols = []; c.L.forEach(q => { const pi = R.d.pages[e].indexOf(q.p); R.T[e].forEach((t, i) => { if (t[0] !== pi) return; const cx = t[1] + t[3] / 2, cy = t[2] + t[4] / 2;
      if (cx >= q.b[0] && cx <= q.b[0] + q.b[2] && cy >= q.b[1] && cy <= q.b[1] + q.b[3]) { const j = R.colOf[e][i]; if (j >= 0 && (!f2tok(fr) || j !== fr.f.col)) cols.push(j); } }); });
    return [...new Set(cols)].sort((a, b) => a - b); }
  const f2tok = fr => fr.f.key[0] === "t";
  function figMark(v, fr, cov) { const R = X().prep(v), e = fr.auto; if (!e) return "〔圖：三本都沒有影像或圖像框〕"; const c = fr.C[e];
    const tx = (cov ? [...cov].sort((a, b) => a - b) : figCols(v, fr)).map(j => /^〔圖內字/.test(R.M[j].ch) ? "\u0001" : R.M[j].ch).join("").replace(/\u0001+/g, m => "〔未讀" + (m.length > 1 ? m.length + "字" : "") + "〕");
    return "〔圖：" + e + " " + fid(c) + (tx ? "｜圖內字：" + tx : "") + (c.chg ? "｜未確認（框已改）" : "") + "〕"; }
  // 複製用的短記號（圖內字已經在正文裡，不重複）
  const figShort = fr => { const e = fr.auto; if (!e) return "〔圖〕"; const c = fr.C[e]; return "〔圖：" + e + " " + fid(c) + (c.chg ? "｜未確認" : "") + "〕"; };
  function figBg(c, W, Hh) { const r = c.reg, k = Math.min(W / (r[2] || 1), Hh / (r[3] || 1)), w = r[2] * k, h = r[3] * k, A = c.L[0];
    const lay = [[A.im.src, A.im.W * k, A.im.H * k, -r[0] * k, -r[1] * k]];
    if (c.L[1]) { const B = c.L[1], [ox, oy] = offOf(A, B); lay.push([B.im.src, B.im.W * k, B.im.H * k, (ox - r[0]) * k, (oy - r[1]) * k]); }
    return `left:${((W - w) / 2).toFixed(1)}px;top:${((Hh - h) / 2).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;background-image:${lay.map(l => `url('${l[0]}')`).join(",")};background-size:${lay.map(l => l[1].toFixed(1) + "px " + l[2].toFixed(1) + "px").join(",")};background-position:${lay.map(l => l[3].toFixed(1) + "px " + l[4].toFixed(1) + "px").join(",")}`; }
  function figCell(it, pos, W, Hh) { const fr = it.fr, v = it.v;
    if (!fr.use) return `<span class="c g fimg noimg fig" data-a="pv10g" data-p="${H(it.p)}" data-fig="${H(fr.f.key)}" title="${H("三本都用不到：" + FIGO.map(e => e + "（" + fr.C[e].why + "）").join("、"))}" style="${pos}"><span class="cp">〔圖〕</span></span>`;
    const c = fr.C[fr.use], oth = fr.av.filter(e => e !== fr.use), no = FIGO.filter(e => !fr.C[e].ok).map(e => e + "：" + fr.C[e].why);
    const tip = "圖" + (c.chg ? "（未確認：框已改，圖已照目前的框重裁）" : "") + (it.cov && it.cov.length ? "｜圖內字只在記號裡（可搜尋、複製）" : "");
    return `<span class="c g fimg fig${c.chg ? " rr" : ""}" data-a="pv10g" data-p="${H(c.L[0].p)}|${c.reg.map(Math.round).join(",")}" data-fig="${H(fr.f.key)}" data-ed="${H(fr.use)}" data-ref="${H(fid(c))}" data-cov="${(it.cov || []).join(",")}" title="${H(tip)}" style="${pos}"><span class="fimgi" style="${figBg(c, W, Hh)}"></span><span class="cp">${H(figMark(v, fr, it.cov))}</span></span>`; }   // v16：只一張圖、不標本名、不切換；複製時是〔圖：框id｜圖內字〕
  function figItem(v, f) { const fr = figRes(v, f); if (!fr.slot) return null; const g0 = (f.parts["宮內廳"] || [])[0]; return { img: true, fig: true, fr, v, p: g0.p, b: fr.slot }; }
  /* v16（Jun 14:50 第 5 之2、3 項）：一卷的圖一次排好（定本、定本文字檔、搜尋共用）。
     根本原因：① 兩個定本圖像框（g21、g22）對到 Jun 併成一框的同一個目前框，同一張圖畫兩次；② 圖內字（定本裡落在圖像框裡的字）照一般字排在框的位置，
     大字疊在圖上；宮內廳沒有、他本有的圖內字當「他本多出的字」排成虛線小字欄，跟圖並排、重複。
     改法：同一個目前框（或同頁重疊過半）只畫一張；每張圖記下它蓋住的定本欄（cov：宮內廳落在圖裡的字＋宮內廳沒有字的欄裡、他本落在他本圖裡的字），
     這些欄不另排字，只放進記號〔圖：框id｜圖內字〕（可搜尋、可複製）。 */
  function figCover(v, fr) { const R = X().prep(v), out = new Set();
    FIGO.forEach(e => { const ps = fr.f.parts[e]; if (!ps) return; const c = fr.C[e], L = c && c.ok ? c.L.map(q => [q.p, q.b]) : ps.map(q => [q.p, q.b]);
      L.forEach(([p, b]) => { const pi = R.d.pages[e].indexOf(p); if (pi < 0) return; R.T[e].forEach((t, i) => { if (t[0] !== pi) return; const cx = t[1] + t[3] / 2, cy = t[2] + t[4] / 2;
        if (cx < b[0] || cx > b[0] + b[2] || cy < b[1] || cy > b[1] + b[3]) return; const j = R.colOf[e][i]; if (j < 0 || (f2tok(fr) && j === fr.f.col)) return;
        if (e !== "宮內廳" && R.M[j].t[0]) return; out.add(j); }); }); });
    return out; }
  const FP = {};
  function figPlan(Z) { const v = Z.v, key = v + "|" + (window.__PV14LIVE ? __PV14LIVE.stamp() : ""); if (FP[v] && FP[v].key === key) return FP[v];   // v16：只跟框有關（作答不影響圖），作答後不必重排
    const R = Z.R, fb = figBase(v), IG = (R.d.IMG || {})["宮內廳"] || [], at = new Map(), cover = new Set(), drawn = [], tokSeen = new Set(), covBy = new Map();
    const add = (j, fr, tok) => { if (tok) tokSeen.add(j); if (!fr || !fr.slot) return; const cov = figCover(v, fr), c = fr.use ? fr.C[fr.use] : null, ref = c ? fr.use + "|" + c.L.map(x => x.ref != null ? x.pid + "#" + x.ref : x.p + "@" + x.b.map(Math.round).join(",")).join("+") : "k:" + fr.f.key, pg = ((fr.f.parts["宮內廳"] || [])[0] || {}).p;
      cov.forEach(x => cover.add(x)); const dup = drawn.find(d => d.ref === ref || (d.pg === pg && ovMin(d.fr.slot, fr.slot) > .5));
      if (dup) { cov.forEach(x => { dup.cov.add(x); covBy.set(x, dup); }); dup.dupOf = (dup.dupOf || []).concat([fr.f.key]); return; }
      const d = { fr, tok, cov, j, ref, pg }; cov.forEach(x => covBy.set(x, d)); drawn.push(d); if (!at.has(j)) at.set(j, []); at.get(j).push(d); };
    R.M.forEach((mm, j) => { (Z.imgBefore[j] || []).forEach(x => { const f = fb.byG.get(IG.indexOf(x)); if (f && !f.skip) add(j, figRes(v, f), false); });
      const g = mm.t[0]; if (g && LV(R, "宮內廳", R.C[j][0]).img) add(j, figRes(v, figTok(R, j)), true); });
    drawn.forEach(d => { if (d.tok) { cover.delete(d.j); covBy.delete(d.j); } });
    /* 他本多出的字（宮內廳沒有字的欄）排在前一個字下面；排的位置落在某張圖裡 → 是那張圖的圖內字（他本讀了、宮內廳定本沒讀），一起收進記號、不另排 */
    const pgI = R.d.pages["宮內廳"]; let last = null, k = 0, lastF = null;
    R.M.forEach((mm, j) => { const g = mm.t[0]; if (g) { last = { p: pgI[g[0]], b: LV(R, "宮內廳", R.C[j][0]).b }; k = 0; lastF = covBy.get(j) || null; return; } if (!last) return; k++; if (cover.has(j)) return;
      const b = [last.b[0] + last.b[2] * .15, last.b[1] + last.b[3] * (k * .55 + .45), last.b[2] * .7, last.b[3] * .5], cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
      const d = lastF || drawn.find(d => d.pg === last.p && cx > d.fr.slot[0] && cx < d.fr.slot[0] + d.fr.slot[2] && cy > d.fr.slot[1] && cy < d.fr.slot[1] + d.fr.slot[3]);
      if (d) { cover.add(j); d.cov.add(j); covBy.set(j, d); } });
    return FP[v] = { key, at, cover, drawn, tokSeen }; }
  const figItemD = (v, d) => ({ img: true, fig: true, fr: d.fr, v, p: ((d.fr.f.parts["宮內廳"] || [])[0] || {}).p, b: d.fr.slot, cov: [...d.cov].sort((a, b) => a - b), j0: d.j });
  function figsOf(v) { return figPlan(prep10(v)).drawn.map(d => ({ j: d.j, fr: d.fr, tok: d.tok, cov: d.cov })); }
  function figsOf_v15(v) { const R = X().prep(v), Z = prep10(v), fb = figBase(v), out = [];   // 這一卷全部的圖（照定本順序）
    R.M.forEach((mm, j) => { (Z.imgBefore[j] || []).forEach(x => { const f = fb.byG.get(R.d.IMG["宮內廳"].indexOf(x)); if (f && !f.skip) out.push({ j, fr: figRes(v, f) }); });
      const g = mm.t[0]; if (g && LV(R, "宮內廳", R.C[j][0]).img) out.push({ j, fr: figRes(v, figTok(R, j)), tok: true }); });
    return out; }
  // 匯出定本文字檔：照主本宮內廳的行；圖寫成〔圖：…｜圖內字：…〕，圖內字只放在記號裡
  function defText(v, opt) { opt = opt || {}; const R = X().prep(v), Z = prep10(v), FPn = figPlan(Z), at = FPn.at, inFig = FPn.cover, unc = opt.unc != null ? opt.unc : !!P().pv26unc;   /* K8TXT 26.0 */
    const pgG = R.d.pages["宮內廳"]; let lastPg = null; const out = [];
    const tok = j => { const m = R.M[j], g = m.t[0]; if (!g && XOUT(R, j)) return null; const z = String(m.ch); if (/^〔圖內字/.test(z)) return { k: "u" };
      const tb = !g || /b/.test(g[7] || ""), bad = (g ? g[6] : 1) === 2 || z === "不明", c = bad ? "□" : z;
      return { k: g && /n/.test(g[7] || "") ? "n" : tb ? "t" : "c", s: unc && !bad && (m.diff || (g && g[6] === 1)) ? "〔?" + c + "〕" : c }; };
    Z.lines.forEach(L => { const parts = [];
      L.cols.forEach(j => { (at.get(j) || []).filter(x => !x.tok).forEach(x => parts.push({ k: "m", s: figMark(v, x.fr, x.cov) }));
        const t = (at.get(j) || []).find(x => x.tok); if (t) { parts.push({ k: "m", s: figMark(v, t.fr, t.cov) }); return; } if (FPn.tokSeen.has(j) || inFig.has(j)) return;
        const q = tok(j); if (q) parts.push(q); });
      let o = "", i = 0; while (i < parts.length) { const k = parts[i].k; let e = i; while (e < parts.length && parts[e].k === k) e++; const seg = parts.slice(i, e).map(x => x.s || "").join("");
        o += k === "n" ? "【" + seg + "】" : k === "t" ? "〔他本：" + seg + "〕" : k === "u" ? "〔未讀" + (e - i) + "字〕" : seg; i = e; }
      const g0 = L.cols.map(j => R.M[j].t[0]).find(Boolean), pg = g0 ? pgG[g0[0]] : lastPg;
      if (pg && pg !== lastPg) { out.push("【" + String(pg).replace(/^gnt-/, "") + "】"); lastPg = pg; }
      if (o) out.push(o); });
    return "道藏校勘台 定本文字檔　" + v + "　（" + new Date().toLocaleString("zh-TW") + "）\n依主本宮內廳的行；【頁號】＝宮內廳張號；【…】＝小注；□＝不明；〔他本：…〕＝宮內廳沒有（或不明）、照他本補；〔未讀N字〕＝還沒讀的圖內字；圖寫成〔圖：本 頁 框｜圖內字…〕" + (unc ? "；〔?字〕＝三本不同或未確認" : "") + "。\n\n" + out.join("\n") + "\n"; }
  /* v16（第 4 項）：閒置時先把目前這一卷的逐字資料算好（定本、圖、目前的框對位），按「逐字」時不必從頭算。
     根本原因：第一次進逐字（或作答、改框之後）要把整卷 4000 多字逐一對位、排圖、排版，CPU 降速 4 倍時 0.9–2.3 秒都在按下去那一刻算。 */
  let PW = null; function prewarm() { clearTimeout(PW); PW = setTimeout(() => { const ric = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 50 }), 1));
      ric(() => { try { if ((P().view || "cards") === "text") return; const v = vol(); if (!v) return; const Z = prep10(v); figPlan(Z); } catch (e) {} }, { timeout: 4000 }); }, 1200); }
  window.__PV16WARM = prewarm;
  window.__PV15FIG = { figBase, figRes, figsOf, figMark, defText, livePart, cutOf, figPlan: v => figPlan(prep10(v)) };

  /* SET-17.0（C2 定本排版層）：見 patch_80_set.py 開頭的根因與修法。輸入 defItems 的結果（原座標），回傳同樣的項目、b 換成排版後座標（仍是原圖像素單位，cell() 照舊乘倍率）。 */
  function typeset(items, R) {
    const md = a => { a = a.filter(x => x > 0).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
    const txt = it => !it.img && !it.fig && !it.dot && !it.ftb, blk = it => (it.img || it.fig) && !it.dot;   /* M11FTB：圖上的他本補不算正文 */
    const lkOf = j => { const g = j !== undefined && R.M[j] ? R.M[j].t[0] : null; return g ? g[0] + ":" + g[8] : null; };
    const big = it => txt(it) && !it.note && !it.ins;
    let cur = null; items.forEach(it => { if (!txt(it)) return; const k = it.ins ? null : lkOf(it.j); if (k) cur = k; it.__L = k || cur; });
    // 全卷同一套尺寸：字身 S（大字框短邊中位數）、字距 V（同行相鄰大字上緣差的中位數）、行距 P（同頁相鄰行中心差的中位數）
    const S = md(items.filter(big).map(it => Math.min(it.b[2], it.b[3]))) || 150;
    const byL = new Map(); items.forEach(it => { if (!txt(it)) return; if (!byL.has(it.__L)) byL.set(it.__L, []); byL.get(it.__L).push(it); });
    const dv = [], cxO = new Map(); byL.forEach((a, k) => { const b = a.filter(big).sort((x, y) => x.b[1] - y.b[1]);
      for (let i = 1; i < b.length; i++) { const d = b[i].b[1] - b[i - 1].b[1]; if (d > S * .6 && d < S * 1.8) dv.push(d); }
      cxO.set(k, md((b.length ? b : a).map(it => it.b[0] + it.b[2] / 2)) || (a[0].b[0] + a[0].b[2] / 2)); });
    const V = Math.max(S * 1.02, md(dv) || S * 1.15);
    byL.forEach(a => { let n = 0, run = []; const fin = () => { if (!run.length) return; const cs = run.map(q => q.b[0] + q.b[2] / 2), dd = []; for (let q = 1; q < cs.length; q++) { const d = Math.abs(cs[q] - cs[q - 1]); if (d > S * .2) dd.push(d); } const w = dd.length ? Math.min(...dd) * .92 : S * .8, sz = Math.max(S * .58, Math.min(S * .9, w)); run.forEach(q => q.xsz = sz); run = []; n = 0; };
      a.forEach(it => { if (it.xr) { n++; it.xn = n; run.push(it); } else fin(); }); fin(); });   /* K3XR 26.0：交錯排每段讀序號（1 起）與統一字身 */
    const pages = new Map(); items.forEach(it => { if (!pages.has(it.p)) pages.set(it.p, { L: [], B: [] }); const P0 = pages.get(it.p); if (txt(it)) { if (!P0.L.includes(it.__L)) P0.L.push(it.__L); } else if (blk(it)) P0.B.push(it); });
    const dp = []; pages.forEach(P0 => { const xs = P0.L.map(k => cxO.get(k)).sort((a, b) => b - a); for (let i = 1; i < xs.length; i++) { const d = xs[i - 1] - xs[i]; if (d > S * .9 && d < S * 2.6) dp.push(d); } });
    const P = Math.max(S * 1.15, md(dp) || S * 1.6), Sn = S * .58, Vn = V * .6, ofs = S * .3;
    const out = new Map(), IRRA = new Set(), SMALL = new Set(), PLN = new Map();   // 原項目 → 新 b；IRRA＝照刻本原位的字
    // 各頁頁首（各行第一個大字上緣的中位數）；全卷對齊到同一條頁首線 Tg（照片上下位置不同不影響；跨頁行首對齊），頁上的圖跟著同量上下移
    const T0of = new Map(); pages.forEach((P0, pid) => { const tops = P0.L.map(k => { const b = byL.get(k).filter(big).filter(it => it.p === pid); return b.length ? Math.min(...b.map(it => it.b[1])) : null; }).filter(x => x !== null);
      T0of.set(pid, (tops.length ? tops.slice().sort((a, b) => a - b)[Math.floor(tops.length * .25)] : 0) || Math.min(...P0.L.map(k => Math.min(...byL.get(k).filter(it => it.p === pid).map(it => it.b[1]))))); });
    const Tg = md([...T0of.values()]);
    items.forEach(it => { if (!it.ftb) return; let dy = Tg - T0of.get(it.p); if (!isFinite(dy)) dy = 0; const cx = it.b[0] + it.b[2] / 2, cy = it.b[1] + it.b[3] / 2 + dy; out.set(it, [cx - S / 2, cy - S / 2, S, S]); });   /* M11FTB：跟著圖同一個上下位移，原框中心、一個大字身 */
    pages.forEach((P0, pid) => { const dy = Tg - T0of.get(pid); P0.B = P0.B.map(B => { const nb = [B.b[0], B.b[1] + dy, B.b[2], B.b[3]]; out.set(B, nb); return { b: nb }; }); });
    pages.forEach((P0, pid) => {
      // 行格：右起第一行為基準，其餘照原距離換成整數個行距（保留版心、空行）
      const ks = P0.L.slice(), ref = Math.max(...ks.map(k => cxO.get(k))); const X = new Map(); let used = new Set(), PX = null, PXo = null;
      ks.forEach(k => { const g = Math.round((ref - cxO.get(k)) / P), gx = ref - g * P; let x = !used.has(g) && Math.abs(gx - cxO.get(k)) < S * .25 ? gx : cxO.get(k);
        { const dy0 = Tg - T0of.get(pid), A0 = byL.get(k).filter(it => it.p === pid && big(it)), hits = xx => A0.some(it => P0.B.some(B => { const b = B.b, y = it.b[1] + dy0; return Math.min(xx + S / 2, b[0] + b[2]) - Math.max(xx - S / 2, b[0]) > S * .15 && Math.min(y + S, b[1] + b[3]) - Math.max(y, b[1]) > S * .15; }));
          if (x !== cxO.get(k) && hits(x) && !hits(cxO.get(k))) x = cxO.get(k); }   // 拉到行格會壓到旁邊的圖 → 留原行中心（照刻本，不把字擠到圖下）
        if (PX != null && cxO.get(k) < S * .6 && x > PX - P * .9 && cxO.get(k) < PXo) x = PX - P; X.set(k, x); used.add(g); PX = x; PXo = cxO.get(k); });   // 照片邊的半字行（中心落在邊上）：至少離前一行一個行距   // 離行格太遠（圖旁、版心旁的行）就留原行中心，只拉直
      // 字格：各行第一個大字上緣的中位數為頁首
      const dy = Tg - T0of.get(pid), T0 = Tg;   // 本頁原座標 y ＋ dy ＝ 排版座標
      const PL = [];   // 本頁已排好的字（不同的行落在同一直行時，後排的接在下面，不疊）
      const hitBlk = (x0, y0, w, h) => P0.B.map(B => ({ b: B.b, k: .15 })).concat(PL.map(B => ({ b: B.b, k: .15 }))).find(B => { const b = B.b; return Math.min(x0 + w, b[0] + b[2]) - Math.max(x0, b[0]) > Math.min(w, b[2]) * B.k && Math.min(y0 + h, b[1] + b[3]) - Math.max(y0, b[1]) > Math.min(h, b[3]) * .15; });
      const free = (x0, y, w, h) => { const g = h >= S * .9 ? V : Vn; for (let n = 0; n < 50; n++) { const B = hitBlk(x0, y, w, h); if (!B) return y; y = T0 + Math.ceil((B.b[1] + B.b[3] - T0) / g - 1e-6) * g + (g - h) / 2; } return y; };   // 被圖或別的字擋到：排到它下面的下一個字格（仍在格上）
      const IRR = new Set();
      ks.forEach(k => { const cx = X.get(k), co = cxO.get(k), A = byL.get(k).filter(it => it.p === pid); let curY = -1e9, i = 0, prevO = null;
        { const bg = A.filter(big), xs = bg.map(it => it.b[0] + it.b[2] / 2), back = bg.some((it, q) => q && it.b[1] < bg[q - 1].b[1] - S * .5);
          if ((xs.length && Math.max(...xs) - Math.min(...xs) > S * .6) || back) {   // 符區裡左右排、上下跳的字（三口、圖旁小標）不成一直行：照刻本原位，只統一字身
            let lastIns = null, irrN = 0; const irrL = (PLN.get(pid) || 0) + 1; PLN.set(pid, irrL);   /* I24IRRINS：連續插入字至少隔一個小注字距 */ /* K15IRR：讀序號 */
            A.forEach(it => { const sm = !(it.note || it.ins || it.xr) && (Math.max(it.b[2], it.b[3]) < S * .8 || /^〔圖內字/.test(it.z || "")), sz = it.xr ? (it.xsz || S * .8) : it.tb ? S : it.note || it.ins || sm ? Sn : S, c0 = it.b[0] + it.b[2] / 2, c1 = it.b[1] + it.b[3] / 2 + dy; let yy = free(c0 - sz / 2, c1 - sz / 2, sz, sz);
              if (it.ins && lastIns != null && yy < lastIns + Vn) yy = free(c0 - sz / 2, lastIns + Vn, sz, sz); lastIns = it.ins ? yy : null; if (!it.xr) { it.xn = ++irrN; it.xl = irrL; it.irn = true; } out.set(it, [c0 - sz / 2, yy, sz, sz]); PL.push({ b: [c0 - sz / 2, yy, sz, sz] }); IRR.add(it); IRRA.add(it); if (sm) SMALL.add(it); }); return; } }   // 原框明顯比大字小（符裡的小字）→ 用小注那一級，仍只有兩種字級
        while (i < A.length) { const it = A[i];
          if (it.note) {   // 雙行小注：連續的小注一段；照原框在行中心的右或左分兩小行；右小行先讀；兩小行同一起點各自往下
            let e = i; while (e < A.length && A[e].note) e++; const run = A.slice(i, e);
            const y0 = Math.max(curY, T0 + Math.round((run[0].b[1] + dy - T0) / Vn) * Vn); const cxs = run.map(it2 => it2.b[0] + it2.b[2] / 2), lo = Math.min(...cxs), hi = Math.max(...cxs), mean = cxs.reduce((a, b) => a + b, 0) / cxs.length - co;
            const one = hi - lo < S * .35, side = it2 => { if (one) return Math.abs(mean) < S * .15 ? 0 : mean > 0 ? 1 : -1; return it2.b[0] + it2.b[2] / 2 > (lo + hi) / 2 ? 1 : -1; };   // 一小行（各字左右差 <0.35 字）照原書偏右／偏左／置中；兩小行照原框分左右
            const nS = { "1": 0, "-1": 0, "0": 0 }; let end = y0;
            if (run.some(q => q.sd)) {   /* K11NOTE 26.0：照資料的左右分段 */
              let yb = y0, q = 0; while (q < run.length) { const two = !!run[q].sd; let e2 = q; while (e2 < run.length && !!run[e2].sd === two) e2++; const seg = run.slice(q, e2); const n2 = { "1": 0, "-1": 0, "0": 0 }; let se = yb;
                const segC = seg.map(t2 => t2.b[0] + t2.b[2] / 2), mn = segC.reduce((a2, b2) => a2 + b2, 0) / segC.length - co, s0 = Math.abs(mn) < S * .15 ? 0 : mn > 0 ? 1 : -1;
                seg.forEach(it2 => { const sd = two ? it2.sd : s0, x = cx + sd * ofs - Sn / 2; let y = yb + n2[sd] * Vn + (Vn - Sn) / 2; y = free(x, y, Sn, Sn); n2[sd] = Math.round((y - (Vn - Sn) / 2 - yb) / Vn) + 1; out.set(it2, [x, y, Sn, Sn]); PL.push({ b: [x, y, Sn, Sn] }); se = Math.max(se, y + Sn + (Vn - Sn) / 2); });
                yb = se; end = Math.max(end, se); q = e2; } }
            else run.forEach(it2 => { const sd = side(it2), x = cx + sd * ofs - Sn / 2; let y = y0 + nS[sd] * Vn + (Vn - Sn) / 2; y = free(x, y, Sn, Sn); nS[sd] = Math.round((y - (Vn - Sn) / 2 - y0) / Vn) + 1; out.set(it2, [x, y, Sn, Sn]); PL.push({ b: [x, y, Sn, Sn] }); end = Math.max(end, y + Sn + (Vn - Sn) / 2); });
            curY = end; prevO = null; i = e; continue; }
          if (it.ins && it.tb) { const x = cx - S / 2; const c0 = Math.ceil((curY - T0) / V - 1e-6); let y = T0 + Math.max(c0, 0) * V + (V - S) / 2; y = free(x, y, S, S); out.set(it, [x, y, S, S]); PL.push({ b: [x, y, S, S] }); curY = y + S + (V - S) / 2; prevO = null; i++; continue; }   /* K6TB */
          if (it.xr) { let e = i; while (e < A.length && A[e].xr) e++; const run = A.slice(i, e), oy = Math.min(...run.map(q => q.b[1])), sz = run[0].xsz || S * .8; const y00 = Math.max(curY, T0 + Math.round((oy + dy - T0) / Vn) * Vn); let end = y00;
            run.forEach(q => { const x = cx + (q.b[0] + q.b[2] / 2 - co) - sz / 2; let y = y00 + (q.b[1] + q.b[3] / 2 - oy) - sz / 2; y = free(x, Math.max(y00, y), sz, sz); out.set(q, [x, y, sz, sz]); PL.push({ b: [x, y, sz, sz] }); end = Math.max(end, y + sz + (V - sz) / 2); }); curY = end; prevO = null; i = e; continue; }   /* K3XR：交錯排照原版位 */
          if (it.ins) { const x = cx - Sn / 2; let y = Math.max(curY, A[i - 1] ? curY : T0) + (Vn - Sn) / 2; y = free(x, y, Sn, Sn); out.set(it, [x, y, Sn, Sn]); PL.push({ b: [x, y, Sn, Sn] }); curY = y + Sn + (Vn - Sn) / 2; i++; continue; }
          { const ob = [it.b[0], it.b[1] + dy, it.b[2], it.b[3]], inB = P0.B.find(B => Math.max(0, Math.min(ob[0] + ob[2], B.b[0] + B.b[2]) - Math.max(ob[0], B.b[0])) * Math.max(0, Math.min(ob[1] + ob[3], B.b[1] + B.b[3]) - Math.max(ob[1], B.b[1])) > .5 * ob[2] * ob[3]);
            if (inB) { out.set(it, ob); i++; continue; } }   // 原本就在圖裡的字（還沒讀的圖內字）：照刻本留在圖裡，不擠到圖下
          if (/^〔圖內字/.test(it.z || "")) { const x = cx - Sn / 2; let y = Math.max(curY, T0 + Math.round((it.b[1] + dy - T0) / Vn) * Vn) + (Vn - Sn) / 2; y = free(x, y, Sn, Sn); out.set(it, [x, y, Sn, Sn]); PL.push({ b: [x, y, Sn, Sn] }); SMALL.add(it); curY = y + Sn + (Vn - Sn) / 2; i++; continue; }   // 還沒讀的〔圖內字〕佔位：小注那一級
          const c0 = Math.ceil((curY - T0) / V - 1e-6), q = Math.round((it.b[1] + dy - T0) / V);
          const s = prevO == null || it.b[1] - prevO > V * 1.6 || it.b[1] - prevO < 0 ? Math.max(c0, q) : c0; prevO = it.b[1];   // 原書兩字間空出 ≥0.6 字才算空格；只是字距稍寬不空格
          let y = T0 + s * V + (V - S) / 2; const x = cx - S / 2; y = free(x, y, S, S);
          out.set(it, [x, y, S, S]); PL.push({ b: [x, y, S, S] }); curY = y + S + (V - S) / 2; i++; } });
    });
    // 目錄藍點：放在該行第一個字上方（紅點在下層、藍點在上層，C5）
    const first = new Map(); items.forEach(it => { if (!txt(it) || !out.has(it)) return; const b = out.get(it); const f = first.get(it.__L); if (!f || b[1] < f[1]) first.set(it.__L, b); });
    return items.map(it => { const nb = out.get(it); if (nb) return Object.assign({}, it, { b: nb, b0: it.b, S, xn: it.xn, xsz: it.xsz, xl: it.xl, irn: it.irn }, IRRA.has(it) ? { cls: (it.cls || []).concat(["irr"]) } : {}, SMALL.has(it) ? { small: true } : {});   /* 圖：b＝畫的位置、b0＝裁原圖的位置 */
      if (it.tdot) { const f = first.get(it.lk); if (!f) return Object.assign({}, it, { S }); return Object.assign({}, it, { S, cx: f[0] + f[2] / 2, ct: f[1], b: [f[0], f[1] - S * .9, f[2], S * .9] }); }
      return it; }); }
  function defItems(Z, want, sel) { const R = Z.R, pg = R.d.pages["宮內廳"], out = [], FTB = []; let last = null, k = 0;   /* M11FTB */
    const fb = figBase(Z.v), IG = (R.d.IMG || {})["宮內廳"] || [], FPn = figPlan(Z), TOCC = new Map();
    (Z.toc || []).forEach(t => { TOCC.set(t.col, { t: t.t, lv: t.lv | 0 }); (t.kids || []).forEach(k => TOCC.set(k.col, { t: k.t, lv: k.lv == null ? 2 : k.lv })); });   /* C5-17.0：點依目錄層級分色 */
    R.M.forEach((mm, j) => { (Z.imgBefore[j] || []).forEach(x => { const f = fb.byG.get(IG.indexOf(x)); if (!f) out.push({ img: true, p: pg[x[1]], b: [x[2], x[3], x[4], x[5]] }); });
      (FPn.at.get(j) || []).filter(d => !d.tok).forEach(d => out.push(figItemD(Z.v, d)));   // v15：綠框圖（跨頁的後半併到前半）；v16：同一框只畫一次
      const g = mm.t[0], cls = Z.cls[j].concat(want.has(R.sOf[j]) ? [] : ["dim"]);
      if (g) { const lv = LV(R, "宮內廳", R.C[j][0]); last = { p: pg[g[0]], b: lv.b }; k = 0;
        if (TOCC.has(j)) { const f = lv.b, u = Math.max(f[2], f[3]); out.push({ tdot: true, dot: true, p: last.p, lk: g[0] + ":" + g[8], t: TOCC.get(j).t, lv: TOCC.get(j).lv, b: [f[0] + f[2] / 2 - u * .12, f[1] - u * .45, u * .24, u * .24] }); }
        if (lv.img) { const d = (FPn.at.get(j) || []).find(d => d.tok); if (d) out.push(figItemD(Z.v, d)); else if (!FPn.tokSeen.has(j) || !FPn.drawn.some(x => x.dupOf)) { if (!FPn.tokSeen.has(j)) out.push({ img: true, p: last.p, b: lv.b }); } }
        else if (FPn.cover.has(j)) { if (/b/.test(g[7] || "")) FTB.push({ p: last.p, b: lv.b, z: mm.ch, st: lv.rr ? 1 : (mm.diff ? 0 : mm.st), cls: (lv.rr ? cls.concat(["rr"]) : cls).concat(["tb", "ftb"]), j, sel, tb: true, ftb: true, rr: lv.rr }); return; }   // v16：圖內字不另排（只在圖的記號裡）；M11FTB 27.0：圖內字＋他本補 → 另畫在圖上
        else out.push({ p: last.p, b: lv.b, z: mm.ch, st: lv.rr ? 1 : (mm.diff ? 0 : mm.st), cls: (lv.rr ? cls.concat(["rr"]) : cls).concat(/b/.test(g[7] || "") ? ["tb"] : []), j, sel, note: lv.note, sd: /R/.test(g[7] || "") ? 1 : /L/.test(g[7] || "") ? -1 : 0, xr: lv.xr, rr: lv.rr }); }   /* K11NOTE */
      else if (last) { k++; if (FPn.cover.has(j) || XOUT(R, j)) return; out.push({ p: last.p, b: [last.b[0], last.b[1] + last.b[3] * k, last.b[2], last.b[3]], z: mm.ch, st: 1, cls: cls.concat(["tb"]), j, sel, ins: true, tb: true }); } });   /* K6TB 26.0：他本補照大字排在原位、標 tb；讀序不一致退回的（d.X）不進定本 */
    out.push(...FTB);   /* M11FTB：放最後，DOM 在圖後面 */
    return out; }
  function edItems(Z, e, S, sel) { const R = Z.R, k = EDS.indexOf(e), pg = R.d.pages[e], out = [], imgs = {};
    ((R.d.IMG || {})[e] || []).forEach(x => { if (window.DZI && DZI.dup(pg[x[1]], [x[2], x[3], x[4], x[5]])) return; (imgs[x[0]] = imgs[x[0]] || []).push(x); });   /* B1-16.0：三本讀法欄 */
    for (let j = S[0]; j < S[1]; j++) { const x = R.C[j][k]; if (x < 0) continue; const t = R.T[e][x];
      (imgs[x] || []).forEach(im => out.push({ p: pg[im[1]], b: [im[2], im[3], im[4], Math.min(im[5], im[4] * 1.6)], z: "〔圖〕", st: 1, cls: ["fgtxt"], j: -1, sel }));   /* C3-17.0：讀法欄只放文字 */
      const lv = LV(R, e, x);
      if (lv.img) out.push({ p: pg[t[0]], b: [lv.b[0], lv.b[1], lv.b[2], Math.min(lv.b[3], lv.b[2] * 1.6)], z: "〔圖〕", st: 1, cls: Z.cls[j].concat(["fgtxt"]), j, sel });
      else out.push({ p: pg[t[0]], b: lv.b, z: t[5], st: lv.rr ? 1 : (t[6] === 3 ? 0 : t[6]), cls: lv.rr ? Z.cls[j].concat(["rr"]) : Z.cls[j], j, sel, note: lv.note, rr: lv.rr }); }
    return out; }
  const zbar = k => `<span class="pv12z" role="group" aria-label="字級縮放"><button type="button" class="icon" data-a="pv12z" data-k="${k}" data-v="-1" aria-label="縮小" title="縮小">－</button><button type="button" class="zp" data-a="pv12z" data-k="${k}" data-v="0" title="回到 100%">${Math.round(ZOOM(k) * 100)}%</button><button type="button" class="icon" data-a="pv12z" data-k="${k}" data-v="1" aria-label="放大" title="放大">＋</button></span>`;
  UI.act("pv12z", el => { const o = P().pv12z = P().pv12z || {}, k = el.dataset.k, v = +el.dataset.v; o[k] = v === 0 ? 1 : Math.min(3, Math.max(.5, Math.round((ZOOM(k) * (v > 0 ? 1.25 : .8)) * 100) / 100)); UI.prefChanged();
    const r = $("#pv10"); if (r) r.dataset.key = ""; UI.rerender(null); });
  function curS(R, v) { const S = P().pv8s = P().pv8s || {}; let s = S[v] | 0; if (s < 0 || s >= R.S.length) s = 0; return s; }
  function flist(Z) { const f = P().pv8f || "全部"; if (Z.__fl && Z.__fl.f === f) return Z.__fl.L;   // v16：同一份資料、同一篩選只算一次
    const X8 = X(), F = X8.sentFlags(Z.R, Z.mk.Q), L = Z.R.S.map((s, i) => i).filter(i => f === "全部" || (f === "有差異" && F[i].d) || (f === "有題" && F[i].q) || (f === "未確認" && F[i].u)); Z.__fl = { f, L }; return L; }

  addEventListener("resize", () => { clearTimeout(window.__pv17rs); window.__pv17rs = setTimeout(() => { try { if ((P().view || "") !== "text") return; const r = $("#pv10"); if (r) r.dataset.key = ""; UI.rerender(null); } catch (e) {} }, 250); });   /* C1-17.0 */
  window.renderText = function () {
    const m = UI.$("main"), v = vol();
    if (!v) { m.innerHTML = `<div class="col pv8empty"><b>逐字一次看一卷，請在上面卷列選 卷232～卷240。</b></div>`; return; }
    const Z = prep10(v), R = Z.R, s = curS(R, v), L = flist(Z), want = new Set(L);
    const sel = P().pv8sel && P().pv8sel.vol === v ? P().pv8sel.c : -1;
    const key = [v, Z.key, P().pv8f || "全部", innerWidth > 900, window.__PV14LIVE ? __PV14LIVE.stamp() : ""].join("|");
    let root = m.querySelector("#pv10");
    if (!root || root.dataset.key !== key) {
      const offC = COLORS.filter(([k]) => !onC(k)).map(([k]) => "no-" + k).join(" ");
      const DI = (window.__PV17SET = typeset(defItems(Z, new Set(Z.R.S.map((x, i) => i)), sel), Z.R)), DX = scrollExtent(DI), dh = Math.max(...DX.map(p => p.y1 - p.y0)), defH = Math.max(120, Math.min(innerHeight - 200, P().pv13defH || (innerWidth > 900 ? Math.round((innerHeight - 250) * .55) : Math.round(innerHeight * .6))   /* C1-17.0：預設窗高加大（100%＝整行放得下） */));
      const sD = ZOOM("def") * (defH - 30) / dh,   /* C1-17.0：字高直接綁定定本窗高（100%＝整行剛好放得下）；拉高窗格字就變大 */ full = scrollHTML(DI, DX, sD);   // v13：預設再大 1.5 倍；拿掉 v12 依版面推論的段落紅點
      const lvC = t => `<span class="tlv" role="group" aria-label="改層級">${[0, 1, 2].map(n => `<button type="button" class="tl${n}" data-a="pv26lv" data-k="${H(t.key)}" data-v="${n}" aria-pressed="${t.lv === n}" aria-label="改成第${"一二三"[n]}層" title="改成第${"一二三"[n]}層（存雲端，可按 ↶ 復原）"></button>`).join("")}${t.hist ? `<button type="button" class="tlu" data-a="pv26lvu" data-k="${H(t.key)}" data-b="${t.lv0 | 0}" aria-label="復原層級" title="復原上一次改的層級">↶</button>` : ""}</span>`;
      const tocLi = (t, i, A, top) => { const kids = t.kids && t.kids.length, on0 = top && t.lv === 0;
        return `<li class="n27 lv${t.lv}${i === 0 ? " f" : ""}${i === A.length - 1 ? " l" : ""}${on0 ? " on0" : ""}"><i class="t27v" aria-hidden="true"></i>${on0 ? "" : `<i class="t27h" aria-hidden="true"></i>`}<div class="row" data-c="${t.col}" data-l="${H(tocLk(R, t.col))}"><i class="tdl lv${t.lv}${t.ok ? "" : " cand"}" aria-hidden="true"></i><button type="button" data-a="pv10t" data-c="${t.col}" title="第${"一二三"[t.lv] || ""}層${t.ok ? "" : "（未確認：程式依行位置與寫法找的候選，還沒對影像核過）"}">${H(t.t)}</button>${lvC(t)}${kids ? `<i class="t27d" aria-hidden="true"></i>` : ""}</div>${kids ? `<ul>${t.kids.map((k, n, B) => tocLi(k, n, B, false)).join("")}</ul>` : ""}</li>`; };   /* M12TOC 27.0：樹狀目錄 */
      const tocH = Z.toc.length ? Z.toc.map((t, n, A) => tocLi(t, n, A, true)).join("") : `<li class="pv8none">沒有找到目錄候選</li>`;
      m.innerHTML = `<div id="pv10" style="--tocw:${tocW27()}px" data-key="${H(key)}" class="${tocW27() > TOCW0 ? "tocwide " : ""}${offC}${P().pv10Toc === false ? " toc-off" : ""}${P().pv10TocN ? " toc-n" : ""}${P().pv10Open ? " open3" : ""}">
        <div class="pv10bar" role="toolbar" aria-label="逐字">
          <button type="button" data-a="pv10toc" aria-pressed="${innerWidth <= 900 ? !!P().pv10TocN : P().pv10Toc !== false}" title="顯示／收起左邊的卷目錄">目錄</button><span class="pv12s"><input class="in" id="pv12q" type="search" placeholder="搜尋定本與三本（異體視同；可打部件、片段、頁碼）" aria-label="逐字搜尋" value="${H(P().pv12qKeep || "")}"><div id="pv12res" class="pv12res" hidden></div></span>
          <button type="button" data-a="pv15deftxt" title="把這一卷的定本匯出成文字檔：【頁號】、小注【】、不明□、他本補〔他本：…〕、圖〔圖：本 頁 框｜圖內字…〕">定本文字檔</button><label class="pv26unc" title="匯出時把三本不同或未確認的字標成〔?字〕"><input type="checkbox" data-a="pv26unc"${P().pv26unc ? " checked" : ""}>標未確認</label><span class="pv8nav"><button type="button" class="icon" data-a="pv10go" data-v="-1" title="上一句（↑／K）" aria-label="上一句">↑</button><b class="pv8pos"></b><button type="button" class="icon" data-a="pv10go" data-v="1" title="下一句（↓／J）" aria-label="下一句">↓</button></span>
          <span class="pv10leg" role="group" aria-label="底色開關">${COLORS.map(([k, n, t]) => `<button type="button" class="lg lg-${k}" data-a="pv10col" data-v="${k}" aria-pressed="${onC(k)}" title="${H(t)}。按一下開／關。">${H(n)}</button>`).join("")}<button type="button" data-a="pv10all" data-v="1" title="全部底色打開">全開</button><button type="button" data-a="pv10all" data-v="0" title="全部關掉＝純文字">全關</button></span>
        </div>
        <div class="pv10grid">
          <nav class="pv10toc t27${window.__pv27lvm ? " lvm" : ""}" aria-label="${H(v)} 目錄"><h3><span class="t27ttl">${H(v)} 目錄</span><button type="button" class="pv27lvb" data-a="pv27lvm" aria-pressed="${!!window.__pv27lvm}" title="${window.__pv27lvm ? "收起改層級控制" : "在每條旁顯示改層級控制（存雲端，可按 ↶ 復原）；再按收起"}">${window.__pv27lvm ? "✓ 完成" : "改層級"}</button></h3>${C6D() ? "" : c6html()}<ul class="t27r">${tocH}</ul></nav><div class="pv27tw" role="separator" tabindex="0" aria-orientation="vertical" aria-label="目錄欄寬度" aria-valuemin="160" aria-valuenow="${tocW27()}" title="拖拉調整目錄欄寬度（← → 也可調；雙擊恢復預設；會記住）"></div>
          <div class="pv10eds">${EDS.map(e => `<section class="pv10ed" data-e="${e}"><h3>${e}<small class="pv8edp"></small><span class="pv13zl">影像</span>${zbar("img|" + e)}<span class="pv13zl">讀法</span>${zbar("ed|" + e)}</h3><div class="pv12cell"><div class="pv8img"></div><div class="pv10txt" lang="zh-Hant"></div></div></section>`).join("")}<button type="button" class="pv10close" data-a="pv10close">收起三本</button></div>
          <div class="pv13split" role="separator" aria-orientation="horizontal" aria-label="拖拉調整定本欄高度" title="拖拉調整定本欄高度（會記住）"></div><section class="pv10def"><h3>定本 <small>${H(v)}・依主本宮內廳的框座標排</small>${zbar("def")}</h3><div class="pv10full" tabindex="0" lang="zh-Hant" style="height:${defH}px">${full}</div></section>
        </div></div>`;
      root = m.querySelector("#pv10");
      { const nv = root.querySelector(".pv10toc"); if (nv && window.__pv27ts) nv.scrollTop = window.__pv27ts; if (nv) nv.addEventListener("scroll", () => { window.__pv27ts = nv.scrollTop; }, { passive: true }); }   /* M12TOC：重畫後目錄捲動位置不跳回頂 */
      const fu = root.querySelector(".pv10full"); let tm = 0;
      lazyWatch(fu);
      // v14：⌘／Ctrl＋滾輪、觸控板兩指捏合（Chrome 送 ctrlKey 的 wheel；Safari 送 gesture 事件）縮放定本字；縮放值記住（P().pv12z.def）
      const zoomBy = (f, cx) => { const o = P().pv12z = P().pv12z || {}, z0 = ZOOM("def"), z1 = Math.min(3, Math.max(.5, z0 * f)); if (Math.abs(z1 - z0) < .001) return;
        o.def = Math.round(z1 * 100) / 100; const r = fu.getBoundingClientRect(), x = (cx ?? (r.left + r.width / 2)) - r.left, ratio = (fu.scrollLeft - x) / (fu.scrollWidth || 1);
        fu.style.transformOrigin = x + "px 0"; fu.firstElementChild && (fu.firstElementChild.style.transform = `scale(${(z1 / z0).toFixed(3)})`);
        clearTimeout(fu.__zt); fu.__zt = setTimeout(() => { UI.prefChanged(); const rt = $("#pv10"); if (rt) rt.dataset.key = ""; UI.rerender(null);
          const f2 = $(".pv10full"); if (f2) { f2.scrollLeft = ratio * f2.scrollWidth + x; } const zp = $('[data-a="pv12z"][data-k="def"][data-v="0"]'); if (zp) zp.textContent = Math.round(ZOOM("def") * 100) + "%"; }, 180); };
      fu.addEventListener("wheel", ev => { if (ev.ctrlKey || ev.metaKey) { ev.preventDefault(); zoomBy(Math.exp(-ev.deltaY * .01), ev.clientX); } }, { passive: false });
      let gs = 1; fu.addEventListener("gesturestart", ev => { ev.preventDefault(); gs = 1; }); fu.addEventListener("gesturechange", ev => { ev.preventDefault(); zoomBy(ev.scale / gs, ev.clientX); gs = ev.scale; });
      fu.addEventListener("wheel", ev => { if (ev.ctrlKey || ev.metaKey || !ev.shiftKey) return; const d = Math.abs(ev.deltaY) > Math.abs(ev.deltaX) ? ev.deltaY : 0; if (d) { ev.preventDefault(); fu.scrollLeft -= d; } }, { passive: false });   /* K2DEF 26.0：上下滾輪＝上下捲（原生）；Shift＋滾輪＝左右（往下＝往左）；觸控板兩指左右滑照原生 */   // 直排由右往左讀：滾輪往下＝往左捲；觸控板兩指左右滑照原生
      /* K2DEF 26.0：手動捲動不再自動換「目前句」（原本把最右邊看得到的句設成目前句，跟 ↑↓ 互搶） */
      update(Z, v, true);
    } else update(Z, v, false);
  };
  /* v16（第 9 項）：接縫只畫一條：宮內廳＝上一張疊到本張的起點（SEAM16，原本另畫的 SEAMX「重疊界線」就是同一條，不再重複畫）；其他本＝拼接表的接縫 */
  function seams(id, x0, x1) { const out = []; try {
      if (window.DZI) { const S = DZI.strip(id); (S ? S.seams : []).forEach(z => { if (z.x > x0 && z.x < x1) out.push([z.x, z.k === "R" ? "接縫：右邊接上一張" + (/^gnt-/.test(id) ? "（重疊段歸上一張）" : "") : "接縫：左邊接下一張"]); }); return out; }   /* IMG-16.0／B1 */
      if (/^gnt-/.test(id)) { const r = window.SEAM16R && SEAM16R(id); if (r && r.x > x0 && r.x < x1) out.push([r.x, "接縫：右邊這段跟上一張重疊（重疊段歸上一張）"]); return out; }
      const q = PGID(id), p = q && PG[q], nb = (q && (window.NB || {})[q]) || {};
      if (p) ["L", "R"].forEach(k => { if (nb[k]) { const sx = nbSeam(p, k); if (sx > x0 && sx < x1) out.push([sx, k === "L" ? "接縫（下一頁）" : "接縫（上一頁）"]); } }); } catch (e) {} return out; }
  /* v12（Jun 20:35 第 4–6 點）：影像顯示這一句（段）的完整範圍。
     偏移的根本原因（v08–v11）：裁圖為了讓字至少 24px 而放大，框超出窗格後再捲到選中的字，三本各捲到不同位置，看起來像沒對齊；中華只取字的外框，沒取到整欄。
     改法：宮內廳、白雲觀取整頁高；中華取該字所在的「欄」（一頁上中下三欄）整欄高；跨頁、跨欄就拼接（下一頁或下一欄放左邊），接縫畫藍虛線；整張縮到窗格，不捲動。 */
  const BANDS = {};
  function bands(R, e, pi) { const key = e + pi; if (BANDS[key]) return BANDS[key];
    const T = R.T[e].filter(t => t[0] === pi).map(t => [t[2], t[2] + t[4], t[4]]).sort((a, b) => a[0] - b[0]); const out = [];
    const h = (T.map(t => t[2]).sort((a, b) => a - b)[T.length >> 1]) || 50;
    T.forEach(t => { const b = out[out.length - 1]; if (b && t[0] <= b[1] + h * .5) b[1] = Math.max(b[1], t[1]); else out.push([t[0], t[1]]); });
    return BANDS[key] = out; }
  /* v13（Jun 22:24）：三本影像顯示完整的頁（不裁上下左右），可捲動、縮放；跨頁就兩頁拼接（照拼接線切掉重疊部分）並畫臨界線。
     影像上的字不畫框，改用淡底色：目前這句的字一種底色、點選的字另一種。 */
  function crop(Z, e, S, sel, boxW, boxH) {
    const R = Z.R, k = EDS.indexOf(e), I = []; for (let j = S[0]; j < S[1]; j++) { const x = R.C[j][k]; if (x >= 0) I.push([x, j]); }
    if (!I.length) return `<div class="pv8none">這本這一句沒有對應的字</div>`;
    const byP = new Map(); I.forEach(([x, j]) => { const t = R.T[e][x]; if (!byP.has(t[0])) byP.set(t[0], []); byP.get(t[0]).push([t, j]); });
    const ids = [...byP.keys()];
    const parts = ids.map((pi, n) => { const id = R.d.pages[e][pi], im = X().pageImg(id); let x0 = 0, x1 = im.W || 1;
      if (ids.length > 1) { const [a, b] = cutOf(id); if (n < ids.length - 1 && a > 0) x0 = a; if (n > 0 && b > 0 && b < x1) x1 = b; }   // 讀序前一頁在右：本頁左側接下一頁、右側接上一頁
      return { id, im, L: byP.get(pi), x0, y0: 0, w: x1 - x0, h: im.H || 1 }; });
    for (let n = 1; n < parts.length; n++) { const o = window.DZI ? DZI.off(parts[n - 1].id, parts[n].id) : null, l = !o && /^gnt-/.test(parts[n - 1].id) && window.SEAM16L ? SEAM16L(parts[n - 1].id) : null; parts[n].dy = (parts[n - 1].dy || 0) + (o ? o[1] : l ? l.y : 0); }
    /* D20PV10：宮內廳折線接縫——B＝較後一頁（在左）、A＝前一頁（在右）；B 顯示到折線最右、A 從折線最左（換回 A 座標）開始，兩頁各照多邊形裁，重疊寬度用負邊距疊上 */
    const BIG = 1e5; parts.forEach(p => { p.Lb = null; p.Rb = null; p.ovR = 0; });
    for (let n = 1; n < parts.length; n++) { const A = parts[n - 1], B = parts[n]; const S = window.DZI && DZI.strip(B.id), R = S && S.nb && S.nb.R; if (!R || !R.poly) continue;
      const xs = R.poly.map(q => q[0]), mn = Math.min(...xs), mx = Math.max(...xs);
      B.Rb = R.poly; B.x1n = mx; A.Lb = R.poly.map(q => [q[0] - R.x, q[1] - (R.y || 0)]); A.x0n = mn - R.x; }
    parts.forEach(p => { const x1o = p.x1n != null ? p.x1n : p.x0 + p.w; if (p.x0n != null) p.x0 = p.x0n; p.w = x1o - p.x0; });
    parts.forEach((p, n) => { if (n && parts[n].Rb) { const A = parts[n - 1], R = parts[n].Rb, xs = R.map(q => q[0]); p.ovR = Math.max(...xs) - Math.min(...xs); } });
    const OVS = parts.reduce((a, p) => a + (p.ovR || 0), 0);   /* B1-16.0：上下位移和整頁同一套（DZI.off） */   // v16：下一張照原圖比對的 oy 上下對齊
    /* B2-16.0：寬、高都要放得下（100%＝整段看得到，不捲動、不切）；上下錯開（dy）的量算進高度、整體往下移 */
    const dmin = Math.min(0, ...parts.map(p => p.dy || 0)), maxH = Math.max(...parts.map(p => p.h + (p.dy || 0))) - dmin, totW = (parts.reduce((a, p) => a + p.w, 0) - OVS) || 1;   /* D20PV10：重疊寬度不重算 */
    const sc = ZOOM("img|" + e) * Math.min((boxH - 4) / maxH, (boxW - 4) / totW); parts.forEach(p => { p.dy = (p.dy || 0) - dmin; });
    return `<div class="pv8crops pv12crops pv13pg" style="height:${Math.ceil(maxH * sc)}px">` + parts.map((p, n) => {
      const rect = (x, y, w, h, cls, extra = "") => `<i class="${cls}" ${extra} style="left:${((x - p.x0) * sc).toFixed(1)}px;top:${((y - p.y0) * sc).toFixed(1)}px;width:${(w * sc).toFixed(1)}px;height:${(h * sc).toFixed(1)}px"></i>`;
      let o = "";
      p.L.forEach(([t0, j]) => { const t = [t0[0]].concat(LV(R, e, R.C[j][k]).b, t0.slice(5)); o += rect(t[1], t[2], t[3], t[4], "pv13hl" + (j === sel ? " on" : ""), `data-a="pv10c" data-c="${j}" data-k="${H(e)}|${t[1]},${t[2]},${t[3]},${t[4]}" title="${H(t[5])}"`);
        const tag = (/k/.test(t[7]) ? "縫" : "") + (/o/.test(t[7]) ? "疊" : "") + (/c/.test(t[7]) ? "抄" : "");
        if (tag) o += `<b class="pv10tag" style="left:${((t[1] + t[3] - p.x0) * sc).toFixed(1)}px;top:${((t[2] - p.y0) * sc).toFixed(1)}px" title="${tag.split("").map(x => ({ 縫: "跨縫", 疊: "重疊", 抄: "抄補" })[x]).join("、")}">${tag}</b>`; });
      if (n > 0 && !p.Rb) o += `<i class="pv10seam" title="接縫：右邊接上一張（重疊段已裁掉，只留上一張那份）" style="right:0;top:0;height:100%"></i>`;   // v16：只在真正接起來的地方畫一條（不另畫頁內的重疊界線）
      const bg = p.im.W ? `background-image:url('${p.im.src}');background-size:${(p.im.W * sc).toFixed(1)}px ${(p.im.H * sc).toFixed(1)}px;background-position:${(-p.x0 * sc).toFixed(1)}px 0px` : "";
      let clip = "", mr = "";
      if (p.Rb || p.Lb) { const loc = q => ((q[0] - p.x0) * sc).toFixed(1) + "px " + ((Math.max(-BIG, Math.min(BIG, q[1]))) * sc).toFixed(1) + "px";
        const Rp = p.Rb ? [[p.Rb[0][0], -BIG]].concat(p.Rb, [[p.Rb[p.Rb.length - 1][0], BIG]]) : [[p.x0 + p.w, -BIG], [p.x0 + p.w, BIG]], Lp = p.Lb ? [[p.Lb[0][0], -BIG]].concat(p.Lb, [[p.Lb[p.Lb.length - 1][0], BIG]]) : [[p.x0, -BIG], [p.x0, BIG]];
        clip = "clip-path:polygon(" + Rp.concat(Lp.slice().reverse()).map(loc).join(",") + ");"; if (p.ovR) mr = `margin-right:${(-(p.ovR * sc) - 6).toFixed(1)}px;`;
        if (p.Rb) o += `<svg class="pv20seam" style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none" viewBox="0 0 ${(p.w * sc).toFixed(1)} ${(p.h * sc).toFixed(1)}"><polyline points="${p.Rb.map(q => ((q[0] - p.x0) * sc).toFixed(1) + "," + (q[1] * sc).toFixed(1)).join(" ")}" fill="none" stroke="#2563eb" stroke-dasharray="6 4" stroke-width="1.5"><title>接縫：每行取完整那一張</title></polyline></svg>`; }
      return `<div class="pv8crop${n ? " joined" : ""}" data-p="${H(p.id)}" data-x0="${Math.round(p.x0)}" data-x1="${Math.round(p.x0 + p.w)}" title="${H(NM16(p.id))}" style="width:${(p.w * sc).toFixed(1)}px;height:${(p.h * sc).toFixed(1)}px;${p.dy ? `position:relative;top:${(p.dy * sc).toFixed(1)}px;` : ""}${bg}${clip}${mr}" data-dzw="逐字三本">${o}</div>`; }).join("") + `</div>`;
  }
  function edLines(Z, e, S, sel) { const R = Z.R, k = EDS.indexOf(e), items = [];
    const imgs = {}; ((R.d.IMG || {})[e] || []).forEach(x => { if (window.DZI && DZI.dup(R.d.pages[e][x[1]], [x[2], x[3], x[4], x[5]])) return; (imgs[x[0]] = imgs[x[0]] || []).push(x); });   /* B1-16.0：讀法欄也不重複畫重疊段的圖 */
    let first = true;
    for (let j = S[0]; j < S[1]; j++) { const x = R.C[j][k]; if (x < 0) continue; const t = R.T[e][x];
      if (!first || true) (imgs[x] || []).forEach(im => items.push({ img: [R.d.pages[e][im[1]], im[2], im[3], im[4], im[5]], L: im[1] + ":" + im[6] }));
      first = false; items.push({ z: t[5], st: t[6] === 3 ? 0 : t[6], fl: t[7], cls: Z.cls[j], j, sel, L: t[0] + ":" + t[8] }); }
    return items.length ? linesHTML(R, e, items) : `<div class="pv8none">（無）</div>`; }
  function update(Z, v, scroll) {
    const root = $("#pv10"); if (!root) return; const R = Z.R, s = curS(R, v), S = R.S[s], L = flist(Z);
    const sel = P().pv8sel && P().pv8sel.vol === v && R.sOf[P().pv8sel.c] === s ? P().pv8sel.c : -1, li = L.indexOf(s);
    root.querySelector(".pv8pos").textContent = `第 ${s + 1}／${R.S.length} 句` + (L.length !== R.S.length ? `（篩選 ${li + 1}／${L.length}）` : "");
    const wide = innerWidth > 900;
    const SZ = {}; EDS.forEach(e => { const sec = root.querySelector(`.pv10ed[data-e="${e}"]`), box = sec.querySelector(".pv8img"), tx = sec.querySelector(".pv10txt"); SZ[e] = [box.clientWidth, box.clientHeight, tx.clientHeight]; });   // v16：先一次量完三本窗格大小（原本每本寫完再量，排版算三次）
    EDS.forEach(e => { const sec = root.querySelector(`.pv10ed[data-e="${e}"]`), box = sec.querySelector(".pv8img"), k = EDS.indexOf(e);
      const bw = Math.max(100, SZ[e][0] || 180), bh = Math.max(140, SZ[e][1] || 260);
      box.innerHTML = crop(Z, e, S, sel, bw, bh);
      { const EI = edItems(Z, e, S, sel), tx = sec.querySelector(".pv10txt"), EX = extent(EI, Math.round(med(R, e) * .4), false);
        const mh = Math.max(1, ...EX.map(p => p.y1 - p.y0)), sE = ZOOM("ed|" + e) * Math.min((SZ[e][2] || 260) - 12, 9999) / mh;
        tx.innerHTML = EI.length ? facs(EI, EX, sE) : `<div class="pv8none">（無）</div>`; }
      const pgs = new Set(); for (let j = S[0]; j < S[1]; j++) { const x = R.C[j][k]; if (x >= 0) pgs.add(R.d.pages[e][R.T[e][x][0]]); }
      sec.querySelector(".pv8edp").textContent = [...pgs].map(id => NM16(id)).join("、"); });
    EDS.forEach(e => { const sec = root.querySelector(`.pv10ed[data-e="${e}"]`), box = sec.querySelector(".pv8img");   // v16：寫完三本再一起量位置、捲到目前的字（只排版一次）
      { const hs = [...box.querySelectorAll(".pv13hl")]; const f = box.querySelector(".pv13hl.on") || hs[0];
        if (f) { const br = box.getBoundingClientRect(); let l = 1e9, r = -1e9, t = 1e9, b = -1e9; (box.querySelector(".pv13hl.on") ? [f] : hs).forEach(h => { const q = h.getBoundingClientRect(); l = Math.min(l, q.left); r = Math.max(r, q.right); t = Math.min(t, q.top); b = Math.max(b, q.bottom); });
          box.scrollLeft += ((l + r) / 2 - br.left) - br.width / 2; box.scrollTop += ((t + b) / 2 - br.top) - br.height / 2; } }
      { const tx = sec.querySelector(".pv10txt");
        const on2 = tx.querySelector(".c.on") || tx.querySelector(".c.f"); if (on2) { const tr = tx.getBoundingClientRect(), r = on2.getBoundingClientRect(); tx.scrollLeft += (r.right - tr.right) + 20; tx.scrollTop += (r.top - tr.top) - 20; } } });
    const fu = root.querySelector(".pv10full");
    ensureCols(S[0], S[1]); if (sel >= 0) ensureCols(sel, sel + 1);
    LZ.lit.forEach(x => x.classList.remove("cur", "on")); LZ.lit = [];
    let first = null; for (let j = S[0]; j < S[1]; j++) { const c = LZ.cells.get(j); if (c) LZ.lit.push(c); if (c) { c.classList.add("cur"); if (!first) first = c; if (j === sel) c.classList.add("on"); } }
    // v13：紅點只標「目前影像對應定本的那幾行」：這一句在主本宮內廳佔的每一行，在該行第一個字上方加一個點；換句就換
    fu.querySelectorAll(".pdot").forEach(x => x.remove()); fu.querySelectorAll(".tdot.pair").forEach(x => x.classList.remove("pair"));
    { const seen = new Set(); for (let j = S[0]; j < S[1]; j++) { const g = R.M[j].t[0]; if (!g) continue; const lk = g[0] + ":" + g[8]; if (seen.has(lk)) continue;
        const c = LZ.cells.get(j); if (!c) continue; seen.add(lk);
        const d = document.createElement("i"); d.className = "pdot"; d.setAttribute("aria-hidden", "true"); d.title = "目前這一句在主本的這一行";
        const cl = parseFloat(c.style.left) || 0, ct = parseFloat(c.style.top) || 0, cw = parseFloat(c.style.width) || c.offsetWidth;   // v16：位置直接讀格子自己的座標（不強迫排版）
        const LC = [...c.parentElement.querySelectorAll('.c.f[data-c]')].filter(x => { const m = R.M[+x.dataset.c], gg = m && m.t[0]; return gg && gg[0] + ":" + gg[8] === lk; }), BG = LC.filter(x => x.dataset.k !== "n"), RF = BG.length ? BG : [c];   /* F21DOT：同一行全部字定行頂、大字定中心 */
        const mx = RF.map(x => (parseFloat(x.style.left) || 0) + (parseFloat(x.style.width) || x.offsetWidth) / 2).sort((p, q) => p - q)[RF.length >> 1], bw = RF.map(x => parseFloat(x.style.width) || x.offsetWidth).sort((p, q) => p - q)[RF.length >> 1];
        const w = Math.max(5, Math.min(10, bw * .22)), ct0 = Math.min(ct, ...LC.map(x => parseFloat(x.style.top) || 0)), dl = mx - w / 2; let dt = ct0 - w * 1.5;
        const TDB = [...c.parentElement.querySelectorAll('.tdot')].filter(x => x.dataset.l !== lk).map(x => [parseFloat(x.style.left) || 0, parseFloat(x.style.top) || 0, parseFloat(x.style.width) || 0, parseFloat(x.style.height) || 0]), ALLB = [...c.parentElement.querySelectorAll('.c.f[data-c], .fig, .c.g.fimg')].map(x => { const l = parseFloat(x.style.left) || 0, t = parseFloat(x.style.top) || 0, ww = parseFloat(x.style.width) || x.offsetWidth || 0, hh = parseFloat(x.style.height) || ww; return [l, t, ww, hh]; }).concat(TDB); const OB = [...c.parentElement.querySelectorAll('.c.f[data-c], .fig, .c.g.fimg')].map(x => { const l = parseFloat(x.style.left) || 0, t = parseFloat(x.style.top) || 0, ww = parseFloat(x.style.width) || x.offsetWidth || 0, hh = parseFloat(x.style.height) || ww; return [l, t, ww, hh]; }).filter(b => b[0] < dl + w && b[0] + b[2] > dl);   /* F21DOT 避讓：同一直欄的字與圖 */
        for (let k = 0; k < 40; k++) { const hit = OB.filter(b => b[1] < dt + w && b[1] + b[3] > dt); if (!hit.length) break; dt = Math.min(...hit.map(b => b[1])) - w * 1.5; }
        const hitAt = (x, y) => ALLB.some(b => b[0] < x + w && b[0] + b[2] > x && b[1] < y + w && b[1] + b[3] > y); let dl2 = dl;
        if (dt < -0.5 || TDB.some(b => b[0] < dl + w && b[0] + b[2] > dl && b[1] < dt + w && b[1] + b[3] > dt)) { const y2 = Math.max(1, ct0 + (bw - w) / 2); const cand = [[mx + bw / 2 + 2, y2], [mx - bw / 2 - w - 2, y2], [mx + bw / 2 + 2, Math.max(1, ct0 - w)], [mx - bw / 2 - w - 2, Math.max(1, ct0 - w)]]; for (let q = 1; q <= 12; q++) { const yy = y2 + q * w * .6; cand.push([mx + bw / 2 + 2, yy], [mx - bw / 2 - w - 2, yy], [mx + bw / 2 + w * .3, yy], [mx - bw / 2 - w * 1.3, yy]); } const yb = Math.max(...LC.map(x => (parseFloat(x.style.top) || 0) + (parseFloat(x.style.height) || x.offsetHeight || 0))); cand.push([dl, yb + w * .5], [dl, yb + w * 1.5]); const PW = parseFloat(c.parentElement.style.width) || c.parentElement.clientWidth || 1e9; const ok = cand.find(([x, y]) => x >= 0 && x + w <= PW && !hitAt(x, y)) || cand.find(([x]) => x >= 0 && x + w <= PW) || cand[0]; dl2 = ok[0]; dt = ok[1]; }   /* K12DOT 26.0：推出頁頂或壓到別行藍點 → 放行頂旁的空隙（右、左依序找不壓字的位置） */
        d.style.cssText = `left:${dl2.toFixed(1)}px;top:${dt.toFixed(1)}px;width:${w}px;height:${w}px`;   /* C5-17.0：紅點下層；句子從行中間開始時，點仍放在這一行的行頂（不壓到上面的字） */
        const td = c.parentElement.querySelector(`.tdot[data-l="${lk}"]`); if (td) { td.classList.add("pair"); d.classList.add("pair"); }   // C5-17.0：紅、藍同行 → 上下兩層（CSS 不再左右推開）
        c.parentElement.append(d); } }
    if (scroll && first) { const lit = LZ.lit.slice(); requestAnimationFrame(() => { if (!first.isConnected) return; const fr = fu.getBoundingClientRect(); let l = 1e9, rr = -1e9; lit.forEach(c => { if (!c.isConnected) return; const q = c.getBoundingClientRect(); l = Math.min(l, q.left); rr = Math.max(rr, q.right); }); if (rr < l) { const q = first.getBoundingClientRect(); l = q.left; rr = q.right; }
      const dx = (rr - l) <= fr.width - 80 ? ((l + rr) / 2 - (fr.left + fr.width / 2)) : (rr - fr.right) + 40; fu.scrollLeft += dx; }); }   /* K2DEF 26.0：換句只左右置中，上下不動、縮放不動 */   // v16：捲動放到下一格畫面前（不在按下去那一刻強迫排版）
    try { tocCur27(Z, v); } catch (e) {}   /* M12TOC：目前位置 */
  }
  function go(step) { const v = vol(); if (!v) return; const Z = prep10(v), R = Z.R, L = flist(Z), s = curS(R, v), i = L.indexOf(s), n = i < 0 ? 0 : i + step;
    if (n < 0) { UI.toast("已是第一句"); return; } if (n >= L.length) { UI.toast("已是最後一句"); return; }
    P().pv8s[v] = L[n]; P().pv8sel = null; UI.prefChanged(); update(Z, v, true); }
  UI.act("pv10go", el => go(+el.dataset.v));
  UI.act("pv10c", el => { const v = vol(); if (!v) return; const Z = prep10(v), c = +el.dataset.c, s = Z.R.sOf[c], moved = s !== curS(Z.R, v);
    P().pv8s[v] = s; P().pv8sel = { vol: v, c }; UI.prefChanged();
    if (innerWidth <= 900 && el.closest(".pv10full")) { P().pv10Open = true; $("#pv10").classList.add("open3"); }
    update(Z, v, moved && !el.closest(".pv10full")); });
  UI.act("pv10t", el => { const v = vol(); if (!v) return; const Z = prep10(v), c = +el.dataset.c; P().pv8s[v] = Z.R.sOf[c]; P().pv8sel = { vol: v, c }; UI.prefChanged(); update(Z, v, true); });
  UI.act("pv10col", el => { const o = P().pv10C = P().pv10C || {}, k = el.dataset.v; o[k] = !onC(k); UI.prefChanged(); const r = $("#pv10"); r.classList.toggle("no-" + k, !onC(k)); el.setAttribute("aria-pressed", String(onC(k))); });
  UI.act("pv10all", el => { const on = el.dataset.v === "1", o = P().pv10C = {}; COLORS.forEach(([k]) => o[k] = on); UI.prefChanged(); const r = $("#pv10");
    COLORS.forEach(([k]) => { r.classList.toggle("no-" + k, !on); const b = r.querySelector(`[data-a="pv10col"][data-v="${k}"]`); if (b) b.setAttribute("aria-pressed", String(on)); }); });
  UI.act("c6dec", el => { const v = el.dataset.v, S = D().sysdec = D().sysdec || {}; if (v) { S.c6 = { v, at: Date.now(), by: "Jun" }; delete P().pv17toc3; UI.prefChanged(); } else S.c6 = { v: "", at: Date.now(), by: "Jun" };
    (D().log = D().log || []).push({ at: Date.now(), act: v ? "系統待決定 C6：目錄" + (v === "三層" ? "用三層" : "維持兩層") : "系統待決定 C6：改答（清除）", by: "Jun" }); UI.changed(); const r = $("#pv10"); if (r) r.dataset.key = ""; UI.rerender(null); });   /* F21C6 */
  UI.act("pv17toc3", () => { P().pv17toc3 = !T3(); UI.prefChanged(); const r = $("#pv10"); if (r) r.dataset.key = ""; UI.rerender(null); });   /* C6-17.0 */
  UI.act("pv10toc", el => { if (innerWidth <= 900) { P().pv10TocN = !P().pv10TocN; UI.prefChanged(); $("#pv10").classList.toggle("toc-n", !!P().pv10TocN); el.setAttribute("aria-pressed", String(!!P().pv10TocN)); return; }   /* K2DEF 26.0：窄畫面目錄在定本上方展開 */
    P().pv10Toc = P().pv10Toc === false; UI.prefChanged(); $("#pv10").classList.toggle("toc-off", P().pv10Toc === false); el.setAttribute("aria-pressed", String(P().pv10Toc !== false)); });
  UI.act("pv10close", () => { P().pv10Open = false; UI.prefChanged(); $("#pv10").classList.remove("open3"); });
  /* v15：點定本的綠框圖 → 輪流看另兩本（照取圖順序；記在 P().pv15fig） */
  function figSwitch(el) { const v = vol(); if (!v) return false; const key = el.dataset.fig, R = X().prep(v);
    const f = key[0] === "t" ? figTok(R, +key.slice(1)) : figBase(v).byG.get(+key.slice(1)); if (!f || f.skip) return false; const fr = figRes(v, f);
    if (fr.av.length < 2) { UI.toast(fr.av.length ? "另兩本沒有這個圖（" + FIGO.filter(e => !fr.C[e].ok).map(e => e + "：" + fr.C[e].why).join("；") + "）" : "三本都沒有這個圖的影像或圖像框"); return true; }
    const nx = fr.av[(fr.av.indexOf(fr.use) + 1) % fr.av.length], o = P().pv15fig = P().pv15fig || {}; if (nx === fr.auto) delete o[v + "|" + key]; else o[v + "|" + key] = nx; UI.prefChanged();
    const c = fr.C[nx]; UI.toast("這個圖改看 " + nx + "（" + fid(c) + "）" + (nx === fr.auto ? "，回到照順序的本" : ""));
    const r = $("#pv10"); if (r) r.dataset.key = ""; UI.rerender(null); return true; }
  let DL15;
  document.addEventListener("change", e => { if (e.target && e.target.dataset && e.target.dataset.a === "pv26unc") { P().pv26unc = !!e.target.checked; UI.prefChanged(); } });   /* K8TXT */
  UI.act("pv15deftxt", async () => { const v = vol(); if (!v) return; let s; try { s = defText(v); } catch (e) { UI.toast("匯出失敗：" + (e && e.message), { type: "error" }); return; }
    const fn = "道藏校勘台預覽v16_定本_" + v + "_" + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "") + ".txt";
    if (DL15 === undefined) { try { DL15 = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch (e) { DL15 = null; } }
    const box = document.createElement("div"), msg = document.createElement("p"), ta = document.createElement("textarea"), acts = document.createElement("div");
    msg.className = "pvmsg"; msg.setAttribute("role", "status"); ta.className = "pvjson"; ta.readOnly = true; ta.rows = 12; ta.value = s; ta.id = "pv15txt"; ta.setAttribute("aria-label", "定本文字");
    acts.className = "pvacts"; const btn = (t, f, pr) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; if (pr) b.className = "primary"; b.onclick = f; acts.append(b); };
    if (DL15) btn("下載文字檔", async () => { try { await DL15.save({ filename: fn, data: new Blob([s], { type: "text/plain;charset=utf-8" }) }); msg.textContent = "已送出下載：" + fn; } catch (e) { msg.textContent = e && e.code === "declined" ? "已取消下載" : "這個畫面無法下載，請改用「複製」"; } }, true);
    btn("複製", async () => { try { await navigator.clipboard.writeText(s); msg.textContent = "已複製（" + s.length.toLocaleString() + " 字）"; } catch (e) { ta.focus(); ta.select(); msg.textContent = "瀏覽器不讓複製：已幫你全選，請按 ⌘C／Ctrl+C"; } });
    const n = (s.match(/〔圖：/g) || []).length, u = (s.match(/｜未確認/g) || []).length, p0 = document.createElement("p"); p0.textContent = v + "：" + s.split("\n").length + " 行，圖 " + n + " 個（未確認 " + u + "）";
    box.append(p0, acts, msg, ta); UI.info("定本文字檔", box); });
  UI.act("pv10g", el => { const id = el.dataset.p.split("|")[0]; UI.toast("圖像在 " + (NM16(id)) + "（整頁可看原圖）"); const v = vol(); if (!v) return;
    const Z = prep10(v), c = el.nextElementSibling && el.nextElementSibling.dataset ? +el.nextElementSibling.dataset.c : -1; if (c >= 0) { P().pv8s[v] = Z.R.sOf[c]; UI.prefChanged(); update(Z, v, false); } });
  /* ===== v12（Jun 20:35 第 8 點）逐字搜尋：同時搜定本與三本讀法 =====
     異體／通行字視同：內建表＋校字題裡「X」的異寫說明＋Unicode 相容正規化（NFKC）；IDS 字可用部件搜（輸入「鬼」找到〔⿺鬼…〕）；可搜片段、可搜頁碼（例 8790、3637-0005、38-316）。 */
  const VAR0 = "髙高 爲為 眞真 衆眾 説說 呪咒 敎教 嵗歲 録錄 冝宜 竒奇 卽即 旣既 户戶 戸戶 巻卷 黒黑 夀壽 霛靈 勑敕 勅敕 灾災 却卻 凢凡 皷鼓 隂陰 徧遍 絶絕 呉吳 吴吳 温溫 黄黃 靑青 鎻鎖 寳寶 闗關 竪豎 炁氣 礼禮 万萬 与與 尓爾 弍二 叅參 挿插 揔總 摠總 惣總 珎珍 牕窗 窻窗 舩船 鬭鬥 鬪鬥 麁粗 䖏處 処處 灵靈 乗乘 吿告 魁魁 仝同 皁皂 雞鷄 筭算 煑煮 嘑呼 㕘參 亰京 兊兌 埜野 歩步 迯逃 茲兹 刼劫 刧劫 刦劫 槩概 畧略 畫畵 啓啟 㫖旨 秘祕";
  let VMAP = null;
  function vmap() { if (VMAP) return VMAP; VMAP = {}; VAR0.split(" ").forEach(p => { const [a, b] = [...p]; if (a && b) VMAP[a] = b; });
    try { (typeof collAll === "function" ? collAll() : []).forEach(c => Object.entries(c.yi || {}).forEach(([k, v]) => { const m = /「(.)」的異寫/.exec(v || ""); if (m && [...k].length === 1 && k !== m[1]) VMAP[k] = VMAP[m[1]] || m[1]; })); } catch (e) {}
    return VMAP; }
  const nz = ch => { let c = ch.normalize("NFKC"); const M = vmap(); for (let i = 0; i < 2 && M[c]; i++) c = M[c]; return c; };
  const SIDX = {};
  function sidx(v) { if (SIDX[v]) return SIDX[v]; const R = X().prep(v), src = [];
    const add = (name, list) => { let s = "", at = []; list.forEach(([z, ref]) => { [...String(z)].forEach(ch => { s += nz(ch); at.push(ref); }); }); src.push({ name, s, at }); };
    add("定本", R.M.map((m, j) => [m.ch, { e: "定本", j }]));
    EDS.forEach((e, k) => add(e, R.T[e].map((t, i) => [t[5], { e, j: R.colOf[e][i], i }])));
    return SIDX[v] = { R, src }; }
  function search(q) { q = (q || "").trim(); if (!q) return []; const out = [], vols = Object.keys(X().DATA);
    const pn = id => NM16(id);
    if (/^[\d-]{2,}$/.test(q) || /頁$/.test(q)) { const qq = q.replace(/頁$/, "");   // 頁碼
      vols.forEach(v => { const R = X().prep(v); EDS.forEach((e, k) => R.d.pages[e].forEach((id, pi) => { if (!(pn(id).includes(qq) || id.includes(qq))) return;
        const i = R.T[e].findIndex(t => t[0] === pi); if (i < 0) return; const j = R.colOf[e][i];
        out.push({ v, e, p: id, j, ctx: R.T[e].slice(i, i + 16).map(t => t[5]).join(""), hit: [0, 0], kind: "頁" }); })); });
      return out.slice(0, 200); }
    const qn = [...q].map(nz).join("");
    if (/圖|框/.test(q)) vols.forEach(v => { try { figsOf(v).forEach(x => { const m = figMark(v, x.fr, x.cov), mn = [...m].map(nz).join(""), i = mn.indexOf(qn); if (i < 0) return;   // v15：圖的位置記號可搜（例：圖、框12、圖內字）
      out.push({ v, e: "定本", p: ((x.fr.f.parts["宮內廳"] || [])[0] || {}).p || "", j: x.j, ctx: m, hit: [i, i + qn.length], kind: "圖" }); }); } catch (e) {} });
    vols.forEach(v => { const I = sidx(v); I.src.forEach(S => { let from = 0;
      while (out.length < 400) { const i = S.s.indexOf(qn, from); if (i < 0) break; from = i + 1; const ref = S.at[i];
        if (ref.j < 0 || ref.j === undefined) continue; const R = I.R;
        const p = S.name === "定本" ? (R.M[ref.j].t[0] ? R.d.pages["宮內廳"][R.M[ref.j].t[0][0]] : "") : R.d.pages[S.name][R.T[S.name][ref.i][0]];
        // 同一句同一本只列一次
        if (out.some(o => o.v === v && o.e === S.name && R.sOf[o.j] === R.sOf[ref.j])) continue;
        const a = Math.max(0, i - 8), b = Math.min(S.s.length, i + qn.length + 8);
        out.push({ v, e: S.name, p, j: ref.j, ctx: S.s.slice(a, b), hit: [i - a, i - a + qn.length], kind: "字" }); } }); });
    return out; }
  function resHTML(L, q) { if (!q) return ""; if (!L.length) return `<p class="pv8none">找不到「${H(q)}」（異體已視同；IDS 字可用部件搜；頁碼請打數字）</p>`;
    const pn = id => NM16(id);
    return `<p class="pv12rn">找到 ${L.length}${L.length >= 200 ? "＋" : ""} 處（定本與三本；點了跳到那句）</p><ol>` + L.slice(0, 200).map((r, n) => `<li><button type="button" data-a="pv12go" data-n="${n}"><b>${H(r.v)}</b>・${H(r.e)}・${H(pn(r.p))}　<span class="ctx">${H(r.ctx.slice(0, r.hit[0]))}<mark>${H(r.ctx.slice(r.hit[0], r.hit[1]))}</mark>${H(r.ctx.slice(r.hit[1]))}</span></button></li>`).join("") + `</ol>`; }
  let LAST = [];
  function runSearch(q) { LAST = search(q); const box = $("#pv12res"); if (box) { box.innerHTML = resHTML(LAST, q); box.hidden = !q; } }
  document.addEventListener("input", e => { if (e.target.id !== "pv12q" || e.isComposing) return; clearTimeout(window.__pv12t); window.__pv12t = setTimeout(() => runSearch(e.target.value), 250); });
  document.addEventListener("compositionend", e => { if (e.target.id === "pv12q") runSearch(e.target.value); });
  document.addEventListener("keydown", e => { if (e.key !== "Escape") return; const t = e.target, box = $("#pv12res"), inS = t && (t.id === "pv12q" || (t.closest && t.closest("#pv12res"))); if (!inS && !(box && !box.hidden && document.activeElement === document.body)) return;
    e.preventDefault(); e.stopImmediatePropagation(); const q = $("#pv12q"); if (box && !box.hidden) { box.hidden = true; } else if (q) { q.value = ""; P().pv12qKeep = ""; runSearch(""); } if (q && t !== q) q.focus(); }, true);   /* K9ESC 26.0：Esc 先收下拉，再按一次清空 */
  UI.act("pv12go", el => { const r = LAST[+el.dataset.n]; if (!r) return; const R = X().prep(r.v);
    P().pvVol = r.v; P().pv8s = P().pv8s || {}; P().pv8s[r.v] = R.sOf[r.j]; P().pv8sel = { vol: r.v, c: r.j }; P().pv12qKeep = ($("#pv12q") || {}).value || ""; UI.prefChanged();
    const root = $("#pv10"); if (root) root.dataset.key = ""; UI.rerender(null);
    setTimeout(() => { const v = vol(); if (v) update(prep10(v), v, true); const i = $("#pv12q"); if (i) { i.value = P().pv12qKeep; runSearch(i.value); } }, 60); });
  window.__PV12S = { search, nz }; window.__PV14 = { fillAll, ensureCols, idsTree };
  // 鍵盤：逐字裡 ↓／J 下一句、↑／K 上一句（比 v08 的先處理）
  // v13：定本欄與三本之間的分隔線可拖拉，放開後記住高度（P().pv13defH）
  document.addEventListener("pointerdown", e => { const sp = e.target.closest && e.target.closest(".pv13split"); if (!sp) return; e.preventDefault();
    const fu = $(".pv10full"); if (!fu) return; const y0 = e.clientY, h0 = fu.getBoundingClientRect().height; sp.classList.add("drag"); try { sp.setPointerCapture(e.pointerId); } catch (_) {}
    const mv = ev => { const h = Math.max(120, Math.min(innerHeight - 200, h0 + (y0 - ev.clientY))); fu.style.height = h + "px"; sp.__h = h; };
    const up = () => { sp.classList.remove("drag"); document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up);
      if (sp.__h) { P().pv13defH = Math.round(sp.__h); UI.prefChanged(); const r = $("#pv10"); if (r) r.dataset.key = ""; UI.rerender(null); } };
    document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up); });
  window.addEventListener("keydown", e => { if ((P().view || "cards") !== "text" || !vol()) return; const t = e.target;
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || $("dialog[open]") || (t && t.closest && t.closest("input,textarea,select,[contenteditable]"))) return;
    const k = e.key; if (k === "ArrowDown" || k === "j" || k === "J") { e.preventDefault(); e.stopImmediatePropagation(); go(1); }
    else if (k === "ArrowUp" || k === "k" || k === "K") { e.preventDefault(); e.stopImmediatePropagation(); go(-1); } }, true);
  // 「字」題作答回逐字：沿用 v08 的 pv8Ret（逐字裡不再有「字」「框」小鈕，改由底色；點字看三本，題目在清單裡做）
  // v14：新逐字載好就立刻重畫（開頁時若停在逐字，先前要等別的動作才會換掉舊畫面）
  if ((P().view || "cards") === "text") UI.rerender(null);
})();
