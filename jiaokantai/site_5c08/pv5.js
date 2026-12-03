/* ===== 道藏校勘台 預覽頁 v05「優化精簡版」（pv5.js v01，2026-11-26）=====
 * 在 v04 上做（舊台程式不刪，只改名、合併入口、隱藏淘汰項、調版面）。每一處對應〈優化精簡對照_v05〉的編號。
 */
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const V4 = window.__PV4 || {};
  const volOKT = t => !P().pvVol || P().pvVol === "全部" || (V4.volOfTask ? V4.volOfTask(t) : V4.volOfPage ? V4.volOfPage(t.page) : "") === P().pvVol;   /* M1FUVOL 27.0 */
  const volOK = id => !P().pvVol || P().pvVol === "全部" || (V4.volOfPage ? V4.volOfPage(id) : "") === P().pvVol;
  const edOK = t => (P().edf || "全部") === "全部" || t.ed === P().edf;
  const catOf = t => (t.cards[0] && t.cards[0].cat) || "框";
  const collVolOK = c => !P().pvVol || P().pvVol === "全部" || (c.vol || ("卷" + String(c.id).slice(1, 4))) === P().pvVol;

  /* E05 舊版面切換只留「我的框」：qiezi v1.3／v1.5／新分工 不再切換 */
  function forceMine() { if ((P().ver || "13") !== "13") { P().ver = "13"; UI.prefChanged(); UI.rerender(null); } }

  /* C01 題數跟篩選一致：頂列「全部／校框／校字」與清單上方總數，都照卷別＋版本篩選來算 */
  const qNs = v => { try { return typeof qN === "function" ? qN(v) : 0; } catch (e) { return 0; } };
  window.catfCounts = function () {
    const T = TL().filter(t => volOKT(t) && edOK(t)), K = D().coll || {};
    const nC = collAll().filter(c => collVolOK(c) && !cok(K[c.id])).length;
    $$('[data-a="catf"]').forEach(b => { if (b.closest("#pv8bar")) return; /* P19BAR：篩選列的題型鈕由 pv8bar 自己畫（數字一格、0 照顯示） */ const v = b.dataset.v, n = T.filter(t => !tDone(t) && (v === "全部" || catOf(t) === v)).length;
      b.setAttribute("aria-pressed", String((P().catf || "全部") === v));
      const n2 = (v === "字" ? n + nC : n) + qNs(v);
      b.textContent = ({ "全部": "全部", "框": "校框", "字": "校字" })[v] + (n2 ? ` ${n2}` : "");
      b.title = ({ "全部": "校框題＋校字規則題（逐字題在「校字」）", "框": "只看校框題", "字": "只看校字題" })[v] + `（目前篩選下待決定 ${n2}）`; });
    try { V4.volCounts && document.dispatchEvent(new Event("pv5vol")); } catch (e) {}
  };
  function fixJsum() { const j = $("#main .jsum"); if (!j || (P().catf || "全部") === "字") return;
    const T = TL().filter(t => volOKT(t) && edOK(t) && ((P().catf || "全部") === "全部" || catOf(t) === P().catf));
    const M19 = window.__M19, tc = M19 ? T.filter(t => M19.tCJ(t)).length : 0, td = T.filter(t => !tDone(t) && !(M19 && M19.tCJ(t))).length,   /* M19CJ */ cond = [P().pvVol && P().pvVol !== "全部" ? P().pvVol : "", (P().edf || "全部") !== "全部" ? P().edf : ""].filter(Boolean).join("・");
    let nA = T.length, nT = td, ex = "", nC = tc;   /* M18TODO：題型「全部」＝校框＋校字 */
    if ((P().catf || "全部") === "全部" && (P().edf || "全部") === "全部" && window.__VOLTODO && typeof collAll === "function") { const v = P().pvVol || "全部", Z = collAll().filter(c => v === "全部" || (window.__PV4 && __PV4.volOfColl ? (__PV4.volOfColl(c) === v || (v === "其他" && !/^卷23[2-9]$|^卷240$/.test(__PV4.volOfColl(c)))) : true)), zt = __VOLTODO(v).字.length; nC += window.__M19 ? Z.filter(c => __M19.cjC(c)).length : 0; ex = `（校框 ${nA}、校字 ${Z.length}）`; nA += Z.length; nT += zt; }
    const txt = `${cond ? cond + "：" : ""}共 ${nA} 題${ex}・待確認 ${nT}${nC ? `・Claude 判定一致 ${nC}` : ""}・已確認 ${nA - nT - nC}`;
    if (j.textContent !== txt) j.innerHTML = `${cond ? cond + "：" : ""}共 <b>${nA}</b> 題${ex}・待確認 <b>${nT}</b>${nC ? `・Claude 判定一致 <b>${nC}</b>` : ""}・已確認 <b>${nA - nT - nC}</b>`; }

  /* M01 合併入口「其他題」：定義題、校字規則題、舊選項題（看圖二選一）合成一個入口；沒有待答時整個不顯示 */
  function otherCounts() { const Dd = D().defs || {}, defs = (window.DEFS || []).filter(d => !(Dd[d.id] && Dd[d.id].v != null)).length;
    let rules = 0; try { rules = CARDS.filter(c => c.cat === "字" && !decided(c.id)).length; } catch (e) {}
    let old = 0; try { old = qNs("全部"); } catch (e) {}
    return { defs, rules, old, n: defs + rules + old }; }
  function otherBtn() { const seg = $('[data-a="view"][data-v="cards"]'); if (!seg) return; let b = $("#pv5Other"); const c = otherCounts();
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "pv5Other"; b.dataset.a = "pv5Other"; seg.parentElement.append(b); }
    b.hidden = !c.n; b.textContent = "其他題 " + c.n; b.title = `規則沒寫清楚、要你定一次的題：定義題 ${c.defs}、校字規則題 ${c.rules}、舊選項題 ${c.old}`;
    b.setAttribute("aria-pressed", String(P().view === "defs")); }
  UI.act("pv5Other", () => { const c = otherCounts();
    if (c.defs || c.old) { P().view = "defs"; UI.prefChanged(); UI.rerender(null); return; }   /* v08：舊選項題只放其他題（defs）檢視 */
    P().view = "cards"; P().catf = "字"; UI.prefChanged(); UI.rerender(null);
    setTimeout(() => { const d = $$("#main details").find(x => /規則題|舊選項題/.test(x.textContent)); if (d) { d.open = true; d.scrollIntoView({ block: "start" }); } }, 50); });

  /* M02 貼齊墨併進拆字：拆完自動對選中的那一半貼齊墨（F 鍵照留） */
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-a="splitBox"]'); if (!b || e.__pv5) return;
    setTimeout(() => { const s = $('[data-a="snapBox"]'); window.__pv5snap = (window.__pv5snap || 0) + 1; if (s && !s.disabled) { s.click(); UI.toast("已拆開，選中的那一半已自動貼齊墨（⌘Z 可復原）"); } }, 60); });

  /* R01 改名：Claude 一／二 → 框法一／二；R03「不明」鈕寫清楚會怎樣 */
  const REN = [[/Claude ?一/g, "框法一"], [/Claude ?二/g, "框法二"]];
  function rename(root) { if (!root) return; const nv = root.querySelector && root.querySelector('nav.col.list'), skip = nv && nv.__v15sg && nv.__ren16 === nv.__v15sg ? nv : null; if (nv && nv.__v15sg) nv.__ren16 = nv.__v15sg;   /* v16：清單內容沒變就不再逐字掃一遍 */
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, skip ? { acceptNode: x => x === skip ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT } : null); const L = []; let n; while ((n = w.nextNode())) if (n.nodeType === 3 && /Claude ?[一二]/.test(n.nodeValue)) L.push(n);
    L.forEach(t => { let v = t.nodeValue; REN.forEach(([a, b]) => v = v.replace(a, b)); t.nodeValue = v; });
    $$('[title*="Claude 一"],[title*="Claude 二"],[title*="Claude一"],[title*="Claude二"]').forEach(e => { let v = e.title; REN.forEach(([a, b]) => v = v.replace(a, b)); e.title = v; });
    const set = (sel, txt, ti) => $$(sel).forEach(b => { if (b.textContent !== txt) b.textContent = txt; if (ti) b.title = ti; });
    set('[data-a="taskUnknown"]', "要更多資料，下一題", "看不出來：這題記「要更多資料」，框不動，跳下一題");   /* MORE-17.0 */
    set('[data-a="cset"][data-v="不明"]', "定本不明", "看不出是哪個字：定本記成「不明」（之後仍可改）");
    set('[data-a="sync"]', "立刻存", "現在就存到雲端（平常改了幾秒內會自動存）（⌘S）"); }

  /* E01–E04 隱藏：匯入、清空要改清單、改用雲端版本、新分工／qiezi 版本切換（CSS）；操作說明重寫 */
  UI.act("help", () => UI.info("操作說明（v05）", [
    "1. 先選卷（卷列），再選「校框」或「校字」。清單在左，題目在右。",
    "2. 校框：看四格（你的框、框法一、框法二、程式的框）和右邊三本並排圖。",
    "   ・框都對 → 按「5 都對」；只有某一格對 → 勾那格 → ✓ 確定。",
    "   ・都不對 → 按「✎ 從…改」到整頁修好 → ✓ 修好了・下一題（⌘Enter）。",
    "   ・四格框不一樣時按「都對」，會跳出來讓你挑一格或去修。",
    "3. 整頁修框：點框選取；1–9 改種類、S 拆上下、⇧S 拆左右（拆完自動貼齊墨）、M 併、N 畫新框、Delete 刪；選中框可直接改 x／y／寬／高。",
    "4. 校字：三本影像都看過，定本對就按「✓ 確認這題，下一題」（Enter）；不對就打字或用組字器，再按「定本套用到各本」。",
    "5. 看不清楚：按「🔍 原寸」或 O 鍵看原圖。",
    "6. 「其他題」只在有規則題、定義題時出現。",
    "7. 改了會自動存到雲端；狀態列是綠的就是存好了。",
  ].join("\n")));

  /* L01 手機：題目清單收合（預設收起），三本影像並排、在第一屏 */
  const small = () => innerWidth <= 600;
  function listToggle() { const nav = $("#main nav.col.list") || $("#main nav[aria-label='校字清單']"); if (!nav) return;
    let b = $("#pv5List"); if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "pv5List"; b.dataset.a = "pv5List"; b.className = "pv5list"; nav.before(b); }
    const open = !!P().pv5ListOpen; nav.classList.toggle("pv5shut", small() && !open);
    b.hidden = !small(); const tx = open ? "▾ 收起題目清單" : "▸ 題目清單"; if (b.textContent !== tx) b.textContent = tx;   /* v15：字一樣就不重寫（每次重寫都會觸發 MutationObserver，形成每格畫面重跑的迴圈） */ b.setAttribute("aria-expanded", String(open)); }
  UI.act("pv5List", () => { P().pv5ListOpen = !P().pv5ListOpen; UI.prefChanged(); listToggle(); });
  function cardsRow() { const cv = $$("#main canvas.cpcv"); if (cv.length < 2) return; const a = cv[0].closest(".cvtop"), b = cv[1].closest(".cvtop"); if (!a || !b) return;
    let p = a.parentElement; while (p && !p.contains(b)) p = p.parentElement; if (!p) return;
    // 找到三張卡片的共同父層：讓它在手機上也是一列
    let row = p; [...row.children].forEach(ch => { if (ch.querySelector && ch.querySelector("canvas.cpcv")) ch.classList.add("pv5card"); }); row.classList.add("pv5cards"); }

  /* N01 頁籤「新」：原本是「有新分工的框」（新分工已停用）→ 改成「有待決定題、你還沒打開過的頁」 */
  function seenMark() { const id = P().page; if (P().view === "pages" && id) { const S = P().pvSeen = P().pvSeen || {}; if (!S[id]) { S[id] = Date.now(); UI.prefChanged(); } } }
  function newMarks() { const S = P().pvSeen || {}; let pend = null;
    $$('.pvhead .tabs [data-a="page"][data-id]').forEach(b => { b.querySelectorAll(".n16").forEach(x => x.remove()); const id = b.dataset.id;
      if (pend === null) { pend = new Set(); TL().forEach(t => { if (!tDone(t)) pend.add(t.page); }); }
      const want = pend.has(id) && !S[id]; let m = b.querySelector(".pv5new");
      if (want && !m) { m = document.createElement("span"); m.className = "pv5new n16"; m.textContent = "新"; m.title = "有待決定的題，你還沒打開過這頁"; b.append(m); } else if (!want && m) m.remove(); }); }

  /* K01 畫面外看不到的按鈕不可被 Tab 到 */
  function tabFix() { const W = document.documentElement.clientWidth;
    $$("#main button:not(.pv15g), #main input, #main a[href], header button").forEach(e => { const r = e.getBoundingClientRect(); const off = r.width > 0 && (r.right < 0 || r.left > W);
      const hid = r.width === 0 && r.height === 0; if (off || hid) { if (!e.hasAttribute("data-pv5ti")) { e.dataset.pv5ti = e.getAttribute("tabindex") ?? ""; e.tabIndex = -1; } }
      else if (e.hasAttribute("data-pv5ti")) { const o = e.dataset.pv5ti; if (o === "") e.removeAttribute("tabindex"); else e.setAttribute("tabindex", o); e.removeAttribute("data-pv5ti"); } }); }


  /* T01 預覽頁頂端「這版還沒有的功能」（總監規定） */
  const TODO = [
    "卷235–240 的題目（預覽頁只有舊台卷232–234 的題與答案）",
    "分卷載入：卷列目前只篩選，資料仍一次全載（R088）",
    "偏好跨裝置共用（R015）；有新版時提示重新整理（R020）",
    "取消／復原也記一筆紀錄（R005）；唯讀網址 #readonly 完全不寫（R006）",
    "兩台同時存的鎖與基準：照舊台做法，舊台已知問題未修（R016、R017）",
    "預先載入下一兩題的圖（R026）；100%＝原圖 1:1（R029）",
    "主本缺拍處用白雲觀代圖（R032）；涵芬樓約略對齊改精算（R038）",
    "換版面不產生雙倍框的保護（R048）",
    "組字器 ⌫ 防護 400 毫秒（舊台 120 毫秒，R071）",
    "防呆：定本欄格式、同串讀法不一致、同格兩題、三本框法不一致、特大框（R106–R110）",
    "「待 Claude 處理」清單自動集中（R112）；要 Jun 決定的事全部出題（R083）",
    "貼齊墨：本機測試圖沒有墨跡，拆字後自動貼齊要線上用真圖實點確認",
  ];
  function todoBar() { const bar = document.getElementById("pvbar"); if (!bar || document.getElementById("pv5Todo")) return;
    const d = document.createElement("details"); d.id = "pv5Todo"; d.className = "pv5todo";
    d.innerHTML = `<summary>這版還沒有的功能（${TODO.length} 項）・已合併／隱藏（${CONFIRM.length} 項，Jun 11/26 17:4x 已同意）</summary><div class="pv5todo-b"><b>還沒有：</b><ol>${TODO.map(x => `<li>${x}</li>`).join("")}</ol><b>已合併或隱藏（Jun 已同意；程式都還在，要回來就放回）：</b><ol>${CONFIRM.map(x => `<li>${x}</li>`).join("")}</ol></div>`;
    bar.append(d); }
  const CONFIRM = [
    "「定義題」「校字規則題」「舊選項題」合成一個「其他題」入口；沒有待答時整個不顯示",
    "「貼齊墨」按鈕拿掉：拆字後自動貼齊（F 鍵照留）",
    "匯入 JSON 隱藏（淘汰 X13）",
    "清空要改清單的決定隱藏（淘汰 X14）",
    "「改用雲端版本」連結隱藏（自動合併取代）",
    "版面切換（我的修框／程式 v1.5／新分工）隱藏，只留「我的修框」（淘汰 X09）",
    "校勘記 CSV 匯出隱藏（淘汰 X11）；⋯ 裡「判讀規則」隱藏（定義題結果，併入「其他題」）",
    "「確認更新」改名「立刻存」，平常隱藏，只在未存或失敗時出現",
    "Claude 一／二 改名「框法一／二」；「不明・跳過」改「不明，下一題」；校字「不明」改「定本不明」",
    "校框題下方「按鈕的意思」說明段移到「⋯ → 操作說明」",
    "頁籤（v06）：只列目前卷、預設只列有題的頁、本名＋色點、平常收起；「新」字拿掉，改成橘點加粗",
    "手機：題目清單預設收起（按「▸ 題目清單」打開），三本影像改左右並排",
  ];
  /* 重繪後補上 */
  let q = false; const after = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false;
    try { todoBar(); forceMine(); fixJsum(); otherBtn(); rename($("#main")); rename($("header")); listToggle(); cardsRow(); seenMark(); newMarks(); clearTimeout(window.__pv5tf); window.__pv5tf = setTimeout(tabFix, 120); }   /* v16：Tab 鍵範圍等畫面穩定後再量（不擋這一格畫面） */ catch (e) { console.warn("[pv5]", e); } }); };
  new MutationObserver(after).observe(document.getElementById("main"), { childList: true, subtree: true });
  new MutationObserver(() => { const d = $("dialog[open]"); if (d) rename(d); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
  addEventListener("resize", after); addEventListener("scroll", () => { clearTimeout(window.__pv5t); window.__pv5t = setTimeout(tabFix, 200); }, { passive: true });
  after(); try { window.catfCounts(); } catch (e) {}
  window.__PV5 = { otherCounts, tabFix };
})();
