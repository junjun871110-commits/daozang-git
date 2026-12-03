/* ===== 道藏校勘台 預覽頁 v15（pv15.js v01，2026-11-27；Jun 12:17–12:37）=====
 * 1. 固定題號：框<卷>-<序>、字<卷>-<序>（例 框233-012）。第一次編號時，整批照位置（卷→本→頁的書序→由右至左→由上而下）編；
 *    之後新出現的題（從逐字、是符、整頁轉來，或新補的題）接在該卷最後面編號，舊號不重編。號碼存在 D().qno（隨答案存雲端、匯出）。
 * 2. 排序切換：照位置｜照題號（記住）；篩選只藏不改順序。「從逐字／是符／整頁轉來」待答時置頂，答完回原排序位置。
 * 3. 清單每列：題號＋問題處小圖（裁切＋紅框）＋白話短標題＋位置（卷、本、頁）＋狀態；校字列大字顯示字＋三本讀法。
 * 4. 照位置排時依頁分組（可收合）；目前這題被篩掉仍留在清單、反灰；清單頂端「最近看過」5 題；搜尋（題號、字、頁碼、短標題）。
 * 5. 整頁加檢查（Jun 12:37）：Enter＝這頁框都對（記已檢查、跳下一頁）；↑↓←→ 照書序換頁（不循環）；檢查狀態併進原本的狀態篩選；
 *    本、卷旁顯示「已檢查 N/M」；重開跳到第一個未檢查頁；已檢查的頁框被改過→需重看；
 *    選一框按「修這個框」、或修框時畫了新框 → 建校框題（從整頁轉來，排第一列），修完回同一頁。檢查紀錄存 D().pv15chk（只在預覽頁）。
 */
(function () {
  if (typeof UI === "undefined") return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const H = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const EDO = ["宮內廳", "白雲觀", "中華", "涵芬樓", "三家本"], VORD3 = ["宮內廳", "白雲觀", "中華"];
  const M6 = id => (window.PV6MAP || {})[id] || { ed: (PG[id] || {}).ed || "", name: id, key: [0, 0] };
  const volT = t => { const v = window.__PV4 ? (window.__PV4 && __PV4.volOfTask ? __PV4.volOfTask(t) : __PV4.volOfPage(t.page)) : ""; /* M1FUVOL */ return /^卷\d+$/.test(v) ? v.slice(1) : "其他"; };
  const volC = c => (/^卷\d+$/.test(c.vol || "") ? c.vol.slice(1) : "其他");
  const ownC = c => (c.eds || VORD3).find(e => c.v[e] && c.v[e].j && /^本題/.test(c.v[e].j)) || VORD3.find(e => c.v && c.v[e]) || Object.keys(c.v || {})[0];
  const posT = t => { const m = M6(t.page), r = t.rect || [0, 0, 0, 0]; return [EDO.indexOf(m.ed), m.key[0] || 0, m.key[1] || 0, -(r[0] + r[2] / 2), r[1]]; };
  const posC = c => { const e = ownC(c), v = (c.v || {})[e] || {}, m = M6(v.p || ""), b = v.b || [0, 0, 0, 0]; return [EDO.indexOf(e), m.key[0] || 0, m.key[1] || 0, -(b[0] + b[2] / 2), b[1]]; };
  const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  const isFrom = id => /#(zx|fu|zp)-|^zx-/.test(id);

  /* ---------- 1. 固定題號 ---------- */
  let NUM = null, NSIG = "";
  /* v16（第 1 項）：題號是固定算法，同一批題目算一次就好（原本每次重畫、每次篩選都整批重算，O(題數²)） */
  let NHOT = false;
  function numbers() { if (NUM && NHOT && NUM === D().qno) return NUM; NHOT = true; Promise.resolve().then(() => { NHOT = false; });   // 同一個動作裡（一次點擊、一次重畫）只檢查一次
    const Q0 = D().qno, sg = (Q0 ? Object.keys(Q0).length : -1) + ":" + TL().length + ":" + (typeof collAll === "function" ? collAll().length : 0);
    if (NUM && NUM === Q0 && NSIG === sg) return NUM; const r = numbers0(); NSIG = (D().qno ? Object.keys(D().qno).length : -1) + ":" + TL().length + ":" + (typeof collAll === "function" ? collAll().length : 0); return r; }
  function numbers0() { const Q = D().qno = D().qno || {}; let add = 0;
    const assign = (list, pre, volOf, posOf) => { const by = {}; list.forEach(x => { const v = volOf(x); (by[v] = by[v] || []).push(x); });
      Object.entries(by).forEach(([v, L]) => { let mx = 0; Object.values(Q).forEach(n => { if (String(n).startsWith(pre + v + "-")) mx = Math.max(mx, +n.split("-")[1]); });   /* 接在該卷所有已編號的題後面 */
        const nw = L.filter(x => !Q[x.id]);
        nw.sort((a, b) => isFrom(a.id) ? ((a.at || (a.cards || [{}])[0].at || 0) - (b.at || (b.cards || [{}])[0].at || 0)) : cmp(posOf(a), posOf(b)));   // 一般題照位置；轉來的題照建立時間；都接在該卷最後面
        nw.forEach(x => { mx++; Q[x.id] = pre + v + "-" + String(mx).padStart(3, "0"); add++; }); }); };
    assign(TL().filter(t => !isFrom(t.id)), "框", volT, posT); assign(TL().filter(t => isFrom(t.id)), "框", volT, posT);
    const C = typeof collAll === "function" ? collAll() : []; assign(C.filter(c => !isFrom(c.id)), "字", volC, posC); assign(C.filter(c => isFrom(c.id)), "字", volC, posC);
    NUM = Q; return Q; }   // 號碼是固定算法算出來的（同樣的題永遠同號），不另外觸發存檔
  const no = id => (NUM || numbers())[id] || "";
  window.__PV15NO = no;
  /* 匯出：全部題目照書序（卷→本→頁→由右至左）列題號、位置、狀態 */
  window.__PV15LIST = function () { numbers(); const K = D().coll || {}, out = [];
    TL().slice().sort((a, b) => cmp([+(volT(a) === "其他" ? 999 : volT(a))].concat(posT(a)), [+(volT(b) === "其他" ? 999 : volT(b))].concat(posT(b)))).forEach(t => out.push({ 題號: no(t.id), 類: "校框", id: t.id, 標題: titleT(t), 位置: locT(t), 來源: srcTag(t.id) || null, 狀態: tDone(t) ? "做完" : "待答" }));
    (typeof collAll === "function" ? collAll() : []).slice().sort((a, b) => cmp([+(volC(a) === "其他" ? 999 : volC(a))].concat(posC(a)), [+(volC(b) === "其他" ? 999 : volC(b))].concat(posC(b)))).forEach(c => out.push({ 題號: no(c.id), 類: "校字", id: c.id, 標題: titleC(c), 位置: locC(c), 讀法: readsC(c), 來源: srcTag(c.id) || null, 狀態: cok(K[c.id]) ? "做完" : "待答" }));
    return out; };

  /* ---------- 2. 排序（照位置｜照題號）、置頂、目前題留在清單 ---------- */
  const mode = () => P().pv15sort === "no" ? "no" : "pos";
  const nkey = id => { const n = no(id) || "框999-999"; const [v, s] = n.slice(1).split("-"); return [v === "其他" ? 999 : +v, +s]; };
  const pending = t => !tDone(t);
  let COUNTING = false;
  const oVT = window.visibleTasks;
  const posKey = t => [+(volT(t) === "其他" ? 999 : volT(t))].concat(posT(t));
  window.visibleTasks = function () { let L = oVT.apply(this, arguments); numbers();
    if (!COUNTING && !window.__PV15COUNT && P().curT && !L.some(t => t.id === P().curT) && (P().view || "cards") === "cards" && (P().catf || "全部") !== "字") { const c = TL().find(t => t.id === P().curT); if (c && L.length && (!window.__PV4 || (P().pvVol || "全部") === "全部" || (window.__PV4 && __PV4.volOfTask ? __PV4.volOfTask(c) : __PV4.volOfPage(c.page)) === P().pvVol) && (!(P().pv15q || "").trim()) && !((P().jf2 || "all") === "todo" && tDone(c))) {   /* GONE-18.0：本卷清單空了不留；別卷的題不留 */ c.__gone = true; L = L.concat([c]); } }   /* GONE-17.0：待答清單裡答完的題不再留 */   // 目前這題被篩掉：仍留在清單（反灰）
    const top = L.filter(t => isFrom(t.id) && pending(t)).sort((a, b) => (b.cards[0].at || 0) - (a.cards[0].at || 0));
    const KK = new Map(L.map(t => [t.id, mode() === "no" ? nkey(t.id) : posKey(t)]));   // v16：排序鍵先算好（原本每次比較都重算）
    const rest = L.filter(t => !top.includes(t)).sort((a, b) => cmp(KK.get(a.id), KK.get(b.id)));
    L = top.concat(rest);
    const q = (P().pv15q || "").trim(); if (q) L = L.filter(t => match(q, t));
    return L; };
  const oCN = window.collNavRaw;
  window.collNavRaw = function () { let L = oCN.apply(this, arguments); numbers(); const K = D().coll || {};
    const top = L.filter(c => isFrom(c.id) && !cok(K[c.id])).sort((a, b) => (b.at || 0) - (a.at || 0));
    const KK = new Map(L.map(c => [c.id, mode() === "no" ? nkey(c.id) : [+(volC(c) === "其他" ? 999 : volC(c))].concat(posC(c))]));
    const rest = L.filter(c => !top.includes(c)).sort((a, b) => cmp(KK.get(a.id), KK.get(b.id)));
    L = top.concat(rest); const q = (P().pv15q || "").trim(); if (q) L = L.filter(c => matchC(q, c)); return L; };
  UI.act("pv15sort", el => { P().pv15sort = el.dataset.v; UI.prefChanged(); UI.rerender(null); });

  /* ---------- 3. 短標題、搜尋 ---------- */
  const short = s => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > 24 ? s.slice(0, 23) + "…" : s; };
  function titleT(t) { const c = t.cards[0] || {}; if (c.title) return short(c.title);
    const k = (c.boxes && c.boxes[0] && c.boxes[0][4]) || ""; return short((k ? k + "框：" : "框：") + (c.what || "")) + (t.cards.length > 1 ? `（等 ${t.cards.length} 項）` : ""); }
  function readsC(c) { const g = z => z === "不明" ? "□" : z; return VORD3.filter(e => c.v && c.v[e]).map(e => e[0] + "：" + g(c.v[e].c)).join(" "); }
  function titleC(c) { if (c.title) return short(c.title); const cs = new Set(VORD3.map(e => c.v && c.v[e] && c.v[e].c).filter(Boolean)); return cs.size > 1 ? "三本讀法不同" : (c.why ? short(c.why) : "這個字要確認"); }
  const locT = t => "卷" + volT(t) + "・" + M6(t.page).ed + " " + M6(t.page).name;
  const locC = c => { const e = ownC(c), v = c.v[e] || {}; return "卷" + volC(c) + "・" + e + " " + M6(v.p || "").name; };
  const match = (q, t) => [no(t.id), titleT(t), locT(t), t.page, (t.cards || []).map(c => c.what + c.ask).join("")].join("｜").includes(q);
  const matchC = (q, c) => [no(c.id), titleC(c), locC(c), readsC(c), c.ctx || "", c.id].join("｜").includes(q);

  /* ---------- 小圖 ---------- */
  /* v16（第 1 項）：清單小圖改成「捲到看得到才畫」＋快取。根本原因：每列小圖都是整張頁圖（2600px）當背景再縮放裁切，436 列一起排版、解碼、縮放，
     每點一題整份清單重建、全部再算一次（CPU 降速 4 倍時點一題 1.4–2.2 秒）。改成：小圖用 canvas 從快取的頁圖裁一小塊、存成小 JPEG（同一塊只裁一次），清單節點不重建。 */
  function thumb(pid, b, w = 64, h = 64, byNo) { const p = (byNo && window.DZI && DZI.byNo(pid)) || PG[pid] || (window.DZI && DZI.byNo(pid)) || (window.PGID && PG[PGID(pid)]);   /* D20TH：校字列（檔號 id）先問影像層取正本 */   /* IMG-16.0 */ if (!p || !b) return `<span class="pv15th none"></span>`;
    if (window.__PV16TH) return __PV16TH.html(p, b, w, h);
    const src = (window.IMGM || {})[p.id] || p.src, cs = Math.max(b[2], b[3]) * 1.8, s = Math.min(w, h) / cs, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2, x0 = cx - w / 2 / s, y0 = cy - h / 2 / s;
    return `<span class="pv15th" style="width:${w}px;height:${h}px;background-image:url('${src}');background-size:${(p.W * s).toFixed(1)}px ${(p.H * s).toFixed(1)}px;background-position:${(-x0 * s).toFixed(1)}px ${(-y0 * s).toFixed(1)}px"><i style="left:${((b[0] - x0) * s).toFixed(1)}px;top:${((b[1] - y0) * s).toFixed(1)}px;width:${(b[2] * s).toFixed(1)}px;height:${(b[3] * s).toFixed(1)}px"></i></span>`; }
  const tbox = t => { const c = t.cards[0] || {}; const b = (c.boxes || [])[0]; return b ? b.slice(0, 4) : t.rect; };

  /* ---------- 清單列重排 ---------- */
  const srcTag = id => /#zx-|^zx-/.test(id) ? "從逐字轉來" : /#fu-/.test(id) ? "是符轉來" : /#zp-/.test(id) ? "從整頁轉來" : "";
  function stick26(nav) { let t = 0; for (const el of nav.children) { if (el.classList.contains("pv15top") || el.id === "csrch" || el.classList.contains("csrch") || el.classList.contains("cflt")) { if (el.classList.contains("pv15top")) { el.style.position = "sticky"; el.style.zIndex = "2"; el.style.background = "var(--panel)"; } if (getComputedStyle(el).position !== "sticky") continue; const v = t + "px"; if (el.style.top !== v) el.style.top = v; t += el.offsetHeight; } else if (!el.classList.contains("pv15top")) break; } }   /* K1LIST 26.0 */
  function rows() { const nav = $("#main nav.col.list"); if (!nav) return; const isC = nav.getAttribute("aria-label") === "校字清單";
    // 頂端：排序切換、搜尋、最近看過
    let top = nav.querySelector(".pv15top"); if (!top) { top = document.createElement("div"); top.className = "pv15top"; const anchor = nav.querySelector(".cflt"); if (anchor) anchor.after(top); else nav.prepend(top); } stick26(nav); /* K1LIST */
    const rec = (P().pv15rec || []).filter(id => isC ? (window.COLL || []).some(c => c.id === id) : !!TL().find(t => t.id === id)).slice(0, 5);
    const th = `<div class="seg pv15sort" role="group" aria-label="排序"><button type="button" data-a="pv15sort" data-v="pos" aria-pressed="${mode() === "pos"}">照位置排</button><button type="button" data-a="pv15sort" data-v="no" aria-pressed="${mode() === "no"}">照題號排</button></div>`
      + M17.box(isC, nav)   /* M17BAR：兩個搜尋欄合成一欄（找字｜找題號） */
      + `<div class="pv15rec p19rec"><span>最近看過</span>${rec.length ? rec.map(id => `<button type="button" data-a="${isC ? "cpick" : "pickT"}" data-id="${H(id)}">${H(no(id))}</button>`).join("") : `<i class="p19none">（還沒有）</i>`}</div>`;   /* P19RV：這排一直在、固定一行高，題數變也不推清單 */
    if (top.__h !== th) { const f = (document.activeElement && document.activeElement.id === "m17q") || M17.want(); top.innerHTML = th; top.__h = th; if (f) M17.refocus(); }   /* M17BAR */
    let lastPg = null, grp = null; const coll = new Set(P().pv15col || []);
    const k16 = nav.__kid ? nav.__kid + "|" + mode() + "|" + [...coll].join(",") : null;   // v16：清單節點被保留（只換目前題）→ 不再逐列比對，只改收合組裡目前題的顯示
    if (k16 && nav.__v15k === k16 && nav.__v15list) { nav.__v15list.forEach(el => { const g = el.__g16, hd = !!(g && coll.has(g) && el.getAttribute("aria-current") !== "true"); if (el.hidden !== hd) el.hidden = hd; }); if (window.__PV16TH) __PV16TH.watch(nav); return; }
    const list = [...nav.querySelectorAll(isC ? ".ci[data-a=cpick]" : "[data-a=pickT]")].filter(el => !el.closest(".pv15top"));
    /* 只有清單內容、排序、收合或目前題變了才重排；否則不動 DOM（重排會再觸發 MutationObserver，變成每一格畫面都重跑的迴圈，拖慢整頁） */
    const sg = mode() + "|" + [...coll].join(",") + "|" + list.map(el => el.dataset.id).join(",");
    const curH = () => list.forEach(el => { const g = el.__g16; const hd = !!(g && coll.has(g) && el.getAttribute("aria-current") !== "true"); if (el.hidden !== hd) el.hidden = hd; });   // v16：只換目前題時，只改收合組裡目前題的顯示
    if (nav.__v15sg === sg && list.every(el => el.__v15)) { curH(); nav.__v15list = list; nav.__v15k = k16; if (window.__PV16TH) __PV16TH.watch(nav); return; } nav.__v15sg = sg;
    const TM = new Map(TL().map(t => [t.id, t])), CM = new Map((window.COLL || []).map(c => [c.id, c]));   // v16：一次建好查表（原本每列 find，O(題數²)）
    nav.querySelectorAll(".pv15g").forEach(x => x.remove());
    const pageOfM = id => { if (isC) { const c = CM.get(id); if (!c) return ""; const e = ownC(c), v = c.v[e] || {}; return e + " " + M6(v.p || "").name; } const t = TM.get(id); return t ? M6(t.page).ed + " " + M6(t.page).name : ""; };
    list.forEach(el => { const id = el.dataset.id;
      if (el.__v15 !== id + mode()) { el.__v15 = id + mode();
        const s = el.querySelector(".s"), sHTML = s ? s.outerHTML : "";
        if (isC) { const c = CM.get(id); if (!c) return; const e = ownC(c), v = c.v[e] || {}, ch = [...new Set(VORD3.map(x => c.v[x] && c.v[x].c).filter(Boolean))];
          el.innerHTML = `<span class="n pv15no">${H(no(id))}</span>${thumb(v.p, v.b, 52, 52, true)}<span class="t"><b class="pv15big">${H((ch[0] === "不明" ? "□" : ch[0]) || "")}</b> <span class="pv15tt">${H(titleC(c))}</span><small class="pv15loc">${H(locC(c))}</small><small class="pv15rd">${H(readsC(c))}</small>${srcTag(id) ? `<em class="pv15src">${srcTag(id)}</em>` : ""}</span>${sHTML}`; }
        else { const t = TM.get(id); if (!t) return;
          el.innerHTML = `<span class="n pv15no">${H(no(id))}</span>${thumb(t.page, tbox(t), 52, 52)}<span class="t"><span class="pv15tt">${H(titleT(t))}</span><small class="pv15loc">${H(locT(t))}</small>${srcTag(id) ? `<em class="pv15src">${srcTag(id)}</em>` : ""}</span>${sHTML}`;
          el.classList.toggle("pv15gone", !!t.__gone && !visibleHas(id)); } }
      // 依頁分組（照位置排時）
      if (mode() === "pos" && !(isFrom(id))) { const k = pageOfM(id); el.__g16 = k;
        if (k !== lastPg) { lastPg = k; grp = document.createElement("button"); grp.type = "button"; grp.className = "pv15g"; grp.dataset.a = "pv15col"; grp.dataset.k = k; grp.setAttribute("aria-expanded", String(!coll.has(k)));
          grp.title = "這一頁的題（點一下收起／展開）"; grp.textContent = (coll.has(k) ? "▸ " : "▾ ") + k; el.before(grp); }   // v16（第 3 項）：分組標題只寫頁，不寫「N 題」；樣式是淡灰細列
        el.hidden = coll.has(k) && el.getAttribute("aria-current") !== "true"; } else { el.__g16 = null; el.hidden = false; } });
    nav.__v15list = list; nav.__v15k = k16; if (window.__PV16TH) __PV16TH.watch(nav); }
  function pageOf(id, isC) { if (isC) { const c = (window.COLL || []).find(x => x.id === id); if (!c) return ""; const e = ownC(c), v = c.v[e] || {}; return e + " " + M6(v.p || "").name; } const t = TL().find(x => x.id === id); return t ? M6(t.page).ed + " " + M6(t.page).name : ""; }
  function visibleHas(id) { window.__PV15COUNT = true; try { return window.visibleTasks().some(t => t.id === id); } finally { window.__PV15COUNT = false; } }
  UI.act("pv15col", el => { const k = el.dataset.k, s = new Set(P().pv15col || []); s.has(k) ? s.delete(k) : s.add(k); P().pv15col = [...s]; UI.prefChanged(); rows(); });
  document.addEventListener("input", e => { if (e.target.id !== "pv15q" || e.isComposing) return; clearTimeout(window.__pv15t); window.__pv15t = setTimeout(() => { P().pv15q = e.target.value; UI.prefChanged(); UI.rerender(null); }, 250); });
  document.addEventListener("compositionend", e => { if (e.target.id === "pv15q") { P().pv15q = e.target.value; UI.prefChanged(); UI.rerender(null); } });
  // 最近看過
  let lastCur = null; function recent() { const id = (P().catf || "全部") === "字" ? P().ccur : P().curT; if (!id || id === lastCur || (P().view || "cards") !== "cards") return; lastCur = id;
    const r = (P().pv15rec || []).filter(x => x !== id); r.unshift(id); P().pv15rec = r.slice(0, 8); UI.prefChanged(); }
  // 題目頁標題加題號
  function head() { const h = $("#main section.col.det h2, #main .coll h2"); if (!h) return; const id = (P().catf || "全部") === "字" ? P().ccur : P().curT; if (!id) return; const n = no(id);
    let b = h.querySelector(".pv15hno"); if (!b) { b = document.createElement("b"); b.className = "pv15hno"; h.prepend(b); } if (b.textContent !== n) b.textContent = n; }
  // 歷史紀錄、提示訊息帶題號
  /* 修框／作答紀錄只增不改：只替「這次開頁之後新增」的紀錄補題號（雲端舊紀錄不動，免得三方合併時變成改舊紀錄） */
  const T0 = Date.now();
  function tagLog() { const L = D().log || []; for (let i = Math.max(0, L.length - 30); i < L.length; i++) { const x = L[i]; if (!x || x.no || !(x.at >= T0)) continue; const id = x.id || x.t; if (!id) continue;
      let n = no(id); if (!n) { const t = TL().find(t => t.cards.some(c => c.id === id)); if (t) n = no(t.id); } if (n) x.no = n; } }

  /* ---------- 5. 整頁加檢查 ---------- */
  const sig = pid => { const p = PG[pid]; if (!p) return ""; const B = eff(p).boxes; let h = 0; B.forEach(b => { for (let i = 0; i < 5; i++) h = (h * 31 + (b[i] | 0)) >>> 0; }); return B.length + ":" + h; };
  window.__PV15CK = pid => { const c = (D().pv15chk || {})[pid]; if (!c) return "未檢查"; return c.sig === sig(pid) ? "已檢查" : "需重看"; };
  function pagesIn() { const T = window.__PV8T, l = T && T.last; return l ? l.byEd : []; }
  function step(d) { const A = pagesIn(), i = A.findIndex(x => x.id === P().page), n = i + d; if (i < 0) return;
    if (n < 0 || n >= A.length) { UI.toast(d > 0 ? "已是最後一頁" : "已是第一頁"); return; } P().page = A[n].id; P().selr = null; UI.prefChanged(); UI.rerender(null); }
  function pageOK() { const pid = P().page, C = D().pv15chk = D().pv15chk || {}; C[pid] = { at: Date.now(), sig: sig(pid) }; UI.changed();
    const A = pagesIn(), i = A.findIndex(x => x.id === pid), nx = A.slice(i + 1).find(x => __PV15CK(x.id) !== "已檢查");
    if (nx) { P().page = nx.id; P().selr = null; UI.prefChanged(); UI.rerender(null); UI.toast("已記這頁框都對；換到下一頁 " + M6(nx.id).name); } else { UI.rerender(null); UI.toast("已記這頁框都對；這本這卷後面都檢查過了"); } }
  window.__PV15 = { pageOK, step, numbers, no, sig };
  window.addEventListener("keydown", e => { if ((P().view || "cards") !== "pages" || P().task || P().edit || P().drawing) return; const t = e.target;
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || $("dialog[open]") || (t && t.closest && t.closest("input,textarea,select,[contenteditable]"))) return;
    if (e.key === "Enter") { e.preventDefault(); e.stopImmediatePropagation(); pageOK(); return; }
    if (P().selr != null && !/^Arrow(Up|Down)$/.test(e.key)) return; /* K1SELR 26.0 */
    if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); e.stopImmediatePropagation(); step(1); }
    else if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); e.stopImmediatePropagation(); step(-1); } }, true);
  // 進度＋修這個框
  function pbar() { if ((P().view || "cards") !== "pages") return; const A = pagesIn(); if (!A.length) return; const n = A.filter(x => __PV15CK(x.id) === "已檢查").length, r = A.filter(x => __PV15CK(x.id) === "需重看").length;
    const bar = $("#pv8bar"); if (!bar) return; let s = bar.querySelector(".pv15prog"); if (!s) { s = document.createElement("span"); s.className = "pv15prog"; const st = bar.querySelector('[aria-label="狀態"]'); (st ? st.previousElementSibling || st : bar).before(s); }
    const t = `已檢查 ${n}/${A.length}${r ? `・需重看 ${r}` : ""}`; if (s.textContent !== t) s.textContent = t;
    const sb = $("#pv14srcbar"); if (sb) { let b = sb.querySelector("[data-a=pv15fix]"); if (!b) { b = document.createElement("button"); b.type = "button"; b.dataset.a = "pv15fix"; b.textContent = "修這個框（建校框題）"; b.title = "選一框後按這裡：在校框清單建一題「從整頁轉來」並打開，修完回到這一頁"; sb.prepend(b); }
      b.disabled = P().selr == null; let k = sb.querySelector("[data-a=pv15ok]"); if (!k) { k = document.createElement("button"); k.type = "button"; k.dataset.a = "pv15ok"; k.textContent = "這頁框都對（Enter）"; sb.prepend(k); }
      const st = __PV15CK(P().page); k.setAttribute("aria-pressed", String(st === "已檢查")); k.title = "目前：" + st; } }
  UI.act("pv15ok", () => pageOK());
  function zpTask(pid, box, why) { const now = Date.now(), p = PG[pid], id = pid + "#zp-" + now;
    const cd = { id, page: pid, ed: p.ed, cat: "框", k: "改", src: "整頁轉來", at: now, to: "", what: "從整頁轉來：" + why, ask: "整頁檢查回報：＿（" + M6(pid).ed + " " + M6(pid).name + "；紅框是這個框，請修好按確定）", note: "Jun 在整頁檢查時產生（" + new Date(now).toLocaleString("zh-TW") + "）", boxes: [box], add: null, ans: "" };
    (D().zxTasks = D().zxTasks || {})[id] = cd; if (!CARDS.some(x => x.id === id)) CARDS.push(cd); try { TASKS_ = null; } catch (e) {} (D().log = D().log || []).push({ at: now, act: "從整頁轉來：建校框題", id, pg: pid, from: box }); UI.changed();
    P().pv15Ret = { page: pid }; P().view = "cards"; P().catf = "框"; P().jf2 = "all"; P().edf = "全部"; P().pv10K = "全部"; P().pv15q = "";
    const T = TL().find(x => x.cards.some(c => c.id === id)); if (T) P().curT = T.id; P().task = null; P().edit = false; UI.prefChanged(); UI.rerender(null); UI.toast("已建校框題 " + no(T ? T.id : id) + "（從整頁轉來），排第一列"); return T && T.id; }
  UI.act("pv15fix", () => { const p = PG[P().page]; if (!p || P().selr == null) { UI.toast("先點選一框"); return; } const B = getBox(p, String(P().selr)); if (!B) return; zpTask(p.id, [B.x, B.y, B.w, B.h, B.kind], "這個框要修（" + B.kind + "）"); });
  // 整頁直接畫新框（不在題目裡）→ 建校框題
  const oAdd = window.addBox;
  if (typeof oAdd === "function") window.addBox = function (p, nb, act) { const r = oAdd.apply(this, arguments);
    if (!P().task && (P().view || "cards") === "pages" && act !== "拆上下" && act !== "拆左右" && act !== "複製") setTimeout(() => zpTask(p.id, [Math.round(nb.x), Math.round(nb.y), Math.round(nb.w), Math.round(nb.h), nb.kind || "大字"], "少框，已在頁上畫了新框（" + (nb.kind || "大字") + "）"), 0);
    return r; };
  // 修完回整頁
  function backPage() { const r = P().pv15Ret; if (!r) return; P().pv15Ret = null; P().view = "pages"; P().page = r.page; P().task = null; P().edit = false; UI.prefChanged(); UI.rerender(null); }
  UI.act("pv15back", backPage);
  document.addEventListener("click", e => { const r = P().pv15Ret; if (!r) return; const b = e.target.closest && e.target.closest('[data-a="okVer"],[data-a="pickVer"],[data-a="taskMore"],[data-a="taskDone"]'); if (!b || b.disabled) return; setTimeout(() => { const t = TL().find(x => x.id === P().curT); if (r && (!t || tDone(t) || b.dataset.a === "taskDone")) backPage(); }, 400); }, true);
  function retBtn() { const r = P().pv15Ret, show = !!r && (P().view || "cards") !== "pages"; let b = $("#pv15ret"); if (!show) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "pv15ret"; b.dataset.a = "pv15back"; document.body.append(b); } b.textContent = "↩ 回整頁（" + M6(r.page).ed + " " + M6(r.page).name + "）"; }
  // 重開跳到第一個未檢查頁
  let jumped = (P().view || "cards") !== "pages";   // 只有「重開時就在整頁」才跳
  function jump() { if (jumped || (P().view || "cards") !== "pages") return; const A = pagesIn(); if (!A.length) return; jumped = true;
    const f = A.find(x => __PV15CK(x.id) === "未檢查") || A.find(x => __PV15CK(x.id) === "需重看"); if (f && f.id !== P().page) { P().page = f.id; UI.prefChanged(); UI.rerender(null); } }

  /* ---------- M17BAR 27.0：清單頂端橫列橫捲＋合併搜尋欄 ---------- */
  const M17 = (() => {
    const LSK = "dz_m17qmode", ROWS = [["cflt", ".cflt"], ["sort", ".pv15top .pv15sort"], ["rec", ".pv15top .pv15rec"]];
    let MODE = "字"; try { const v = localStorage.getItem(LSK); if (v === "字" || v === "號") MODE = v; } catch (_) {}
    const saveMode = () => { try { localStorage.setItem(LSK, MODE); } catch (_) {} };
    const hasCSQ = () => typeof CSQ !== "undefined";
    const getV = () => MODE === "字" ? (hasCSQ() ? CSQ : "") : (P().pv15q || "");
    let WANT = false, IME = false, TMR = 0;
    function box(isC, nav) { const v = getV(), leg = isC && MODE === "字" && v.trim() ? ((nav && nav.querySelector("#csrch + p.tvleg")) || {}).textContent || "" : "";
      return `<div class="m17s" role="search"><div class="seg m17mode" role="group" aria-label="搜尋方式"><button type="button" data-a="m17mode" data-v="字" aria-pressed="${MODE === "字"}" title="找字：字或部件（字根）；異體選擇符視同">找字</button><button type="button" data-a="m17mode" data-v="號" aria-pressed="${MODE === "號"}" title="找題號：題號、頁碼、圖檔號，也找標題、位置">找題號</button></div>`
        + `<input class="in m17q" id="m17q" data-k="m17q" type="search" autocomplete="off" placeholder="${MODE === "字" ? "字或字根（例：雨鬼）" : "題號、頁碼、圖檔號"}" title="${MODE === "字" ? "找字：字或部件（字根，例：鬼、雨鬼、⿺鬼）；三本讀法、建議、候選、改字都找；異體選擇符視同（Esc 清空）" : "找題號：題號、頁碼、圖檔號，也找標題、位置（Esc 清空）"}" aria-label="${MODE === "字" ? "找字：字或字根 IDS" : "找題號：題號、頁碼、圖檔號、標題"}" value="${H(v)}"></div>`
        + (leg ? `<p class="tvleg m17leg">${H(leg)}</p>` : ""); }
    function apply(v) { if (MODE === "字") { if (!hasCSQ()) return; CSQ = v; if (v.trim() && window.COMP && !COMP.ready()) COMP.load(() => { try { CSQC = null; } catch (_) {} UI.rerender(null); }); UI.rerender(null); }
      else { P().pv15q = v; UI.prefChanged(); UI.rerender(null); } }
    function refocus() { const i = document.getElementById("m17q"); if (!i) return; if (document.activeElement !== i) i.focus({ preventScroll: true }); const n = i.value.length; try { i.setSelectionRange(n, n); } catch (_) {} }
    UI.act("m17mode", el => { const nv = el.dataset.v; if (nv !== "字" && nv !== "號") return; const i = document.getElementById("m17q"), v = i ? i.value : getV();
      if (nv === MODE) { WANT = true; refocus(); return; }
      if (MODE === "字") { if (hasCSQ()) CSQ = ""; } else { P().pv15q = ""; }   /* 已輸入的字搬到新模式重搜 */
      MODE = nv; saveMode(); WANT = true; clearTimeout(TMR); apply(v); });
    document.addEventListener("compositionstart", e => { if (e.target.id === "m17q") IME = true; });
    document.addEventListener("compositionend", e => { if (e.target.id !== "m17q") return; IME = false; WANT = true; clearTimeout(TMR); const v = e.target.value; TMR = setTimeout(() => apply(v), 0); });
    document.addEventListener("input", e => { if (e.target.id !== "m17q" || IME || e.isComposing) return; WANT = true; const v = e.target.value; clearTimeout(TMR);
      if (MODE === "字" && v.trim() && window.COMP && !COMP.ready()) COMP.load(() => { try { CSQC = null; } catch (_) {} UI.rerender(null); });
      TMR = setTimeout(() => apply(v), MODE === "字" ? 200 : 250); });
    document.addEventListener("focusout", e => { if (e.target.id !== "m17q") return; const el = e.target; setTimeout(() => { if (el.isConnected && document.activeElement !== el) WANT = false; }, 0); });
    window.addEventListener("keydown", e => { const t = e.target; if (!t || t.id !== "m17q" || e.key !== "Escape" || e.isComposing || e.keyCode === 229) return;
      if (document.querySelector('[role=menu]:not([hidden]) , .pop:not([hidden])[data-open="1"], dialog[open]')) return;   /* 先收下拉（交給原本的 Esc） */
      e.preventDefault(); e.stopImmediatePropagation();
      if (t.value) { t.value = ""; WANT = true; clearTimeout(TMR); apply(""); } else { WANT = false; t.blur(); } }, true);

    /* ---- 橫列 ---- */
    const POS = new Map(); let PEND = null;
    const navOf = () => document.querySelector("#main nav.col.list");
    const keyOf = (nav, k) => (nav.getAttribute("aria-label") || "") + "|" + k;
    function fade(r) { const L = r.scrollLeft > 1, R = r.scrollLeft + r.clientWidth < r.scrollWidth - 1; r.classList.toggle("m17l", L); r.classList.toggle("m17r", R); }
    function show(r, b) { const rr = r.getBoundingClientRect(), br = b.getBoundingClientRect(), m = 22;   /* 只捲這一列（不用 scrollIntoView，免得清單跟著動） */
      if (br.left < rr.left + m) r.scrollLeft -= (rr.left + m - br.left); else if (br.right > rr.right - m) r.scrollLeft += (br.right - (rr.right - m)); }
    function emptyBox() {   /* 校框清單搜到 0 題時整個清單（連搜尋欄）不畫 → 欄消失、清不掉（舊站同樣）；把合併欄補在「沒有題目」框上面 */
      const has = document.querySelector("#main .m17empty"); if (navOf() || (P().view || "cards") !== "cards" || !getV().trim()) { if (has) has.remove(); return; }
      const e = document.querySelector("#main .col.empty"); if (!e) return; const h = box(false, null) + `<p class="tvleg m17leg">${MODE === "字" ? "找字" : "找題號"}「${H(getV())}」沒有符合的題；清空搜尋欄（Esc）就回來。</p>`;
      if (has && has.__h === h && has.nextElementSibling === e) return; if (has) has.remove();
      const d = document.createElement("div"); d.className = "pv15top m17empty"; d.innerHTML = h; d.__h = h; e.before(d); if (WANT) refocus(); }
    function rowsX() { emptyBox(); const nav = navOf(); if (!nav) return;
      ROWS.forEach(([k, sel]) => { const r = nav.querySelector(sel); if (!r) return; const kk = keyOf(nav, k);
        if (!r.classList.contains("m17x")) { r.classList.add("m17x"); r.dataset.m17 = k; const sl = POS.get(kk); if (sl) r.scrollLeft = sl; }
        if (PEND && PEND.k === kk && Date.now() - PEND.at < 3000) { const b = [...r.querySelectorAll("button")].find(x => x.dataset.a === PEND.a && (x.dataset.v || "") === PEND.v && (x.dataset.id || "") === PEND.id); if (b) { show(r, b); PEND = null; } }
        POS.set(kk, r.scrollLeft); fade(r); }); }
    document.addEventListener("scroll", e => { const r = e.target; if (!r || !r.classList || !r.classList.contains("m17x")) return; const nav = r.closest("nav.col.list"); if (nav) POS.set(keyOf(nav, r.dataset.m17), r.scrollLeft); fade(r); }, true);
    document.addEventListener("wheel", e => { const r = e.target.closest && e.target.closest(".m17x"); if (!r || e.ctrlKey || e.metaKey) return; if (r.scrollWidth <= r.clientWidth + 1) return;   /* 放得下：不攔，清單照常捲 */
      const u = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? r.clientWidth : 1, dx = e.deltaX * u, dy = e.deltaY * u;
      e.preventDefault(); r.scrollLeft += Math.abs(dx) >= Math.abs(dy) ? dx : dy; }, { passive: false, capture: true });
    const mark = b => { const r = b.closest(".m17x"), nav = r && r.closest("nav.col.list"); if (!nav) return; PEND = { k: keyOf(nav, r.dataset.m17), a: b.dataset.a || "", v: b.dataset.v || "", id: b.dataset.id || "", at: Date.now() }; show(r, b); POS.set(PEND.k, r.scrollLeft); };
    document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".m17x button"); if (b) mark(b); }, true);
    document.addEventListener("focusin", e => { const b = e.target.closest && e.target.closest(".m17x button"); if (b) { const r = b.closest(".m17x"); show(r, b); } });
    window.addEventListener("resize", () => document.querySelectorAll(".m17x").forEach(fade));
    if (!document.getElementById("m17css")) { const st = document.createElement("style"); st.id = "m17css"; st.textContent = `
#main nav.col.list > #csrch, #main nav.col.list > #csrch + p.tvleg{display:none!important}
#main nav.col.list .m17x{overflow-x:auto!important;overflow-y:hidden;flex-wrap:nowrap!important;white-space:nowrap;scrollbar-width:none;overscroll-behavior-x:contain;touch-action:pan-x;--m17f:18px}
#main nav.col.list .m17x::-webkit-scrollbar{display:none}
#main nav.col.list .m17x > *{flex:none}
#main nav.col.list .m17x.m17r{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - var(--m17f)),transparent);mask-image:linear-gradient(to right,#000 calc(100% - var(--m17f)),transparent)}
#main nav.col.list .m17x.m17l{-webkit-mask-image:linear-gradient(to right,transparent,#000 var(--m17f));mask-image:linear-gradient(to right,transparent,#000 var(--m17f))}
#main nav.col.list .m17x.m17l.m17r{-webkit-mask-image:linear-gradient(to right,transparent,#000 var(--m17f),#000 calc(100% - var(--m17f)),transparent);mask-image:linear-gradient(to right,transparent,#000 var(--m17f),#000 calc(100% - var(--m17f)),transparent)}
.pv15top .m17s{display:flex;gap:4px;align-items:center;min-width:0}
.pv15top .m17mode{flex:none;display:flex}
.pv15top .m17mode button{padding:2px 6px;min-height:28px;font-size:12px;white-space:nowrap}
.pv15top .m17mode button[aria-pressed="true"]{background:var(--accent);color:#fff;border-color:var(--accent)}
.pv15top .m17q{flex:1 1 auto;min-width:0;width:auto;font-size:13px}
.pv15top .m17leg{margin:0;font-size:11px}
#main .m17empty{max-width:420px;margin:0 0 8px}
`; document.head.append(st); }
    return { box, refocus, want: () => WANT, rowsX, mode: () => MODE };
  })();
  window.__M17 = M17;
  /* 校框清單「找字」：校框題沒有字根資料，照原搜尋欄（字、標題、頁碼…）比對 */
  const oVT17 = window.visibleTasks;
  window.visibleTasks = function () { let L = oVT17.apply(this, arguments); const q = typeof CSQ !== "undefined" ? String(CSQ).trim() : ""; if (q && (P().catf || "全部") !== "字") L = L.filter(t => match(q, t)); return L; };   /* M17BAR */

  let q = false; const after = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { numbers(); recent(); rows(); head(); tagLog(); pbar(); retBtn(); jump(); } catch (e) { console.warn("[pv15]", e); } try { M17.rowsX(); } catch (e) { console.warn("[m17]", e); } }); };
  new MutationObserver(after).observe(document.getElementById("main"), { childList: true, subtree: true });
  after();
  if ((P().view || "cards") === "pages" || (P().view || "cards") === "cards") UI.rerender(null);   // 頁序、題號套用後重畫一次
})();

/* M17BAR 27.0：清單頂端橫列橫捲（滾輪、Shift＋滾輪、觸控板、觸控）＋合併搜尋欄（找字｜找題號） */
