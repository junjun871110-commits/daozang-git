# 27.0 m17（Jun 16:58–17:00，總監收件）：只動 pv15.js（清單頂端，非核心）。不動 index.html、comp4.js、待確認計數邏輯。
# 一、清單頂端橫列可橫向捲動（校字清單「全部｜待確認｜已確認…」篩選列 .cflt、「照位置排／照題號排」.pv15sort、「最近看過」.pv15rec）：
#   1. 觸控板兩指左右、觸控手指左右（原生 overflow-x＋touch-action:pan-x）；滑鼠滾輪上下→轉左右；Shift＋滾輪左右；在列上捲動時清單不上下跑；
#      列放得下時不攔滾輪（清單照常上下捲）；⌘／Ctrl＋滾輪（縮放）不攔。
#   2. 被切掉的那邊淡出（mask 漸層，左右各自依捲動位置出現）。
#   3. 清單重繪（↑↓ 換題、點題、篩選）後每列回到原本的橫向位置，不跟著捲。
#   4. 點了（或 Tab 到）原本被切掉的按鈕，重繪後那顆按鈕自動捲到看得見（只捲這一列，不捲清單）。
# 二、兩個搜尋欄合成一欄（17:00 定案）：清單頂端一欄＋旁邊「找字｜找題號」切換，Jun 自己選，不自動判斷。
#   找字＝原「搜字或字根」（CSQ：三本讀法、建議、候選、改字裡的字與部件，異體選擇符視同；字根資料載入中照舊提示；校框清單沒有字根資料，照原搜尋欄的字、標題比對）；
#   找題號＝原第二欄（P().pv15q：題號、頁碼、圖檔號、標題）。切換時已輸入的字搬到新模式重搜；模式存 localStorage（try/catch），重整後保持。
#   原校字清單的「搜字或字根」欄（index.html #csrch）只藏不刪（CSS），程式照用同一個 CSQ 篩選；「找到 N 題」移到合併欄下方。
#   校框清單搜到 0 題時原本整個清單（連搜尋欄）不畫、欄消失清不掉（舊站同樣）→ 合併欄補在「沒有題目」框上面。
#   Esc：有開著的下拉先收；欄內有字→清空並重搜（焦點留在欄內）；已空→離開欄位。
import sys, os
D = sys.argv[1]; f = os.path.join(D, 'pv15.js'); s = open(f, encoding='utf-8').read()
if 'M17BAR' in s: print('m17 已套'); sys.exit()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80])
    s = s.replace(a, b)

# 1. 頂端模板：原第二欄換成合併欄
rep('''      + `<input class="in pv15q" id="pv15q" type="search" placeholder="搜題號、字、頁碼、標題" aria-label="搜尋題目" value="${H(P().pv15q || "")}">`''',
    '''      + M17.box(isC, nav)   /* M17BAR：兩個搜尋欄合成一欄（找字｜找題號） */''')
rep('''if (top.__h !== th) { const f = document.activeElement && document.activeElement.id === "pv15q"; top.innerHTML = th; top.__h = th; if (f) { const i = $("#pv15q"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }''',
    '''if (top.__h !== th) { const f = (document.activeElement && document.activeElement.id === "m17q") || M17.want(); top.innerHTML = th; top.__h = th; if (f) M17.refocus(); }   /* M17BAR */''')

# 2. 每次清單補完後：橫列捲動位置、淡出提示
rep('try { numbers(); recent(); rows(); head(); tagLog(); pbar(); retBtn(); jump(); } catch (e) { console.warn("[pv15]", e); }',
    'try { numbers(); recent(); rows(); head(); tagLog(); pbar(); retBtn(); jump(); } catch (e) { console.warn("[pv15]", e); } try { M17.rowsX(); } catch (e) { console.warn("[m17]", e); }')

# 3. M17 本體：放在 after() 之前（同一個 IIFE，可用 match、H、$）
rep('  let q = false; const after = () => {', r'''  /* ---------- M17BAR 27.0：清單頂端橫列橫捲＋合併搜尋欄 ---------- */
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

  let q = false; const after = () => {''')
s += '\n/* M17BAR 27.0：清單頂端橫列橫捲（滾輪、Shift＋滾輪、觸控板、觸控）＋合併搜尋欄（找字｜找題號） */\n'
open(f, 'w', encoding='utf-8').write(s); print('m17 ok')
