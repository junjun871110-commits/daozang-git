# 27.0 m12（Jun 12:08–12:22 定案）：目錄欄改版＋定本窗目錄圓點。只動 pv10.js 的目錄相關函式與 pv10.css 檔尾。
# 1. 版面：白底黑字／深色黑底白字，全用 CSS 變數（--ink、--panel、--line3、--accent、--accent-bg）。
# 2. 樹狀（甲）：每層一條直線，子層短橫線接到上一層，圓點在橫線末端；直線只畫到自己那組最後一個子條目。
# 3. 改層級：右上角「改層級」按鈕才顯示控制（沿用 K4TOC 事件 pv26lv／pv26lvu，資料格式不變）。
# 4. 未確認＝空心圓點，不加文字。5. 三層色 紫 #534AB7、綠 #1D9E75、橘 #D85A30（深色另有淺色變體）。
# 6. 定本窗目錄圓點同一套。7. 目前位置：目錄欄整列淡藍底＋圓點藍框；定本窗那條的目錄圓點同樣藍框。
# 8. 拿掉說明、圖例、「三層目錄」膠囊、【個人推論】、常駐的 3 小圓圈。9. 目錄欄寬度可拖拉（160px～畫面一半，記本機，雙擊恢復）。
import sys, os
D = sys.argv[1]; f = os.path.join(D, 'pv10.js'); s = open(f, encoding='utf-8').read()
if 'M12TOC' in s: print('m12 已套'); sys.exit()
def rp(a, b):
    global s; assert s.count(a) == 1, (a[:90], s.count(a)); s = s.replace(a, b)

# 1. T3：膠囊拿掉後個人開關不再作用（只看共用決定 C6；避免有人曾關掉而回不來）
rp('function T3() { return P().pv17toc3 != null ? !!P().pv17toc3 : !!(C6D() && C6D().v === "三層"); }',
   'function T3() { return !!(C6D() && C6D().v === "三層"); }   /* M12TOC：「三層目錄」膠囊拿掉，個人開關 pv17toc3 不再作用 */')

# 2. 目錄 HTML：樹狀（每條＝直線段 .tv＋橫線 .th＋列 .row〔圓點＋標題＋改層級控制〕＋子層 ul）
i = s.index('      const lvC = t =>'); j = s.index('      const tocH = Z.toc.length ?'); j = s.index('\n', j)
s = s[:i] + '''      const lvC = t => `<span class="tlv" role="group" aria-label="改層級">${[0, 1, 2].map(n => `<button type="button" class="tl${n}" data-a="pv26lv" data-k="${H(t.key)}" data-v="${n}" aria-pressed="${t.lv === n}" aria-label="改成第${"一二三"[n]}層" title="改成第${"一二三"[n]}層（存雲端，可按 ↶ 復原）"></button>`).join("")}${t.hist ? `<button type="button" class="tlu" data-a="pv26lvu" data-k="${H(t.key)}" data-b="${t.lv0 | 0}" aria-label="復原層級" title="復原上一次改的層級">↶</button>` : ""}</span>`;
      const tocLi = (t, i, A, top) => { const kids = t.kids && t.kids.length, on0 = top && t.lv === 0;
        return `<li class="n27 lv${t.lv}${i === 0 ? " f" : ""}${i === A.length - 1 ? " l" : ""}${on0 ? " on0" : ""}"><i class="t27v" aria-hidden="true"></i>${on0 ? "" : `<i class="t27h" aria-hidden="true"></i>`}<div class="row" data-c="${t.col}" data-l="${H(tocLk(R, t.col))}"><i class="tdl lv${t.lv}${t.ok ? "" : " cand"}" aria-hidden="true"></i><button type="button" data-a="pv10t" data-c="${t.col}" title="第${"一二三"[t.lv] || ""}層${t.ok ? "" : "（未確認：程式依行位置與寫法找的候選，還沒對影像核過）"}">${H(t.t)}</button>${lvC(t)}${kids ? `<i class="t27d" aria-hidden="true"></i>` : ""}</div>${kids ? `<ul>${t.kids.map((k, n, B) => tocLi(k, n, B, false)).join("")}</ul>` : ""}</li>`; };   /* M12TOC 27.0：樹狀目錄 */
      const tocH = Z.toc.length ? Z.toc.map((t, n, A) => tocLi(t, n, A, true)).join("") : `<li class="pv8none">沒有找到目錄候選</li>`;''' + s[j:]
rp('''<nav class="pv10toc" aria-label="${H(v)} 目錄"><h3>${H(v)} 目錄 <button type="button" class="pv17t3" data-a="pv17toc3" aria-pressed="${T3()}" title="目錄分三層：第一層＝卷、第二層＝法或大段、第三層＝小標（第三層是程式依行位置與寫法找的候選，標【個人推論】）。Jun 11/29 23:16 決定用三層；這顆只切換你自己的畫面。">三層目錄</button>${c6html()}</h3><p class="pv16leg"><i class="t0"></i>第一層（卷）<i class="t1"></i>第二層（法、大段）${T3() ? `<i class="t2"></i>第三層（小標）` : ""}　空心點＝程式找的候選【個人推論】；右邊三個小點可改層級（存雲端，↶ 復原）　<i class="r"></i>紅點＝目前影像那一行（在藍點下面）</p><ul>${tocH}</ul></nav>''',
   '''<nav class="pv10toc t27${window.__pv27lvm ? " lvm" : ""}" aria-label="${H(v)} 目錄"><h3><span class="t27ttl">${H(v)} 目錄</span><button type="button" class="pv27lvb" data-a="pv27lvm" aria-pressed="${!!window.__pv27lvm}" title="${window.__pv27lvm ? "收起改層級控制" : "在每條旁顯示改層級控制（存雲端，可按 ↶ 復原）；再按收起"}">${window.__pv27lvm ? "✓ 完成" : "改層級"}</button></h3>${C6D() ? "" : c6html()}<ul class="t27r">${tocH}</ul></nav><div class="pv27tw" role="separator" tabindex="0" aria-orientation="vertical" aria-label="目錄欄寬度" aria-valuemin="160" aria-valuenow="${tocW27()}" title="拖拉調整目錄欄寬度（← → 也可調；雙擊恢復預設；會記住）"></div>''')   # M12TOC
rp('m.innerHTML = `<div id="pv10" data-key="${H(key)}" class="', 'm.innerHTML = `<div id="pv10" style="--tocw:${tocW27()}px" data-key="${H(key)}" class="${tocW27() > TOCW0 ? "tocwide " : ""}')
rp('root = m.querySelector("#pv10");\n      const fu = root.querySelector(".pv10full"); let tm = 0;',
   'root = m.querySelector("#pv10");\n      { const nv = root.querySelector(".pv10toc"); if (nv && window.__pv27ts) nv.scrollTop = window.__pv27ts; if (nv) nv.addEventListener("scroll", () => { window.__pv27ts = nv.scrollTop; }, { passive: true }); }   /* M12TOC：重畫後目錄捲動位置不跳回頂 */\n      const fu = root.querySelector(".pv10full"); let tm = 0;')

# 3. 定本窗目錄圓點：不動排版主程式（cell、defItems）。未確認空心與目前位置藍框都由 tocCur27 產生的 CSS 規則（以圓點既有的 data-l＋data-t 對到目錄條）套上，懶載入的頁也適用。

# 3b. ↶ 復原的錯（K4TOC 既有）：只改過一次時 from＝null，原本 +null＝0 → 復原成第一層。改成回到原始層級（按鈕帶 data-b＝原始層級）。事件格式不變。
rp('const prev = E.length >= 2 ? +E[E.length - 2].lv : +E[E.length - 1].from;', 'const prev = E.length >= 2 ? +E[E.length - 2].lv : (E[E.length - 1].from == null ? +lv : +E[E.length - 1].from);   /* M12TOC：from＝null → 原始層級 */')
rp('UI.act("pv26lvu", el => tocSet(el.dataset.k, 0, true));', 'UI.act("pv26lvu", el => tocSet(el.dataset.k, +(el.dataset.b || 0), true));   /* M12TOC：帶原始層級 */')

# 4. 目前位置：update() 最後一步（換句、點字、點目錄都經過 update）
rp('\n  }\n  function go(step) {', '\n    try { tocCur27(Z, v); } catch (e) {}   /* M12TOC：目前位置 */\n  }\n  function go(step) {')

# 5. 新函式：寬度、目前位置、改層級開關、拖拉分隔線
rp('  function stampQ() {', '''  /* M12TOC 27.0：目錄欄寬度（本機 localStorage pv27tocw；160px～畫面一半；預設 200） */
  const TOCW0 = 200, tocWMax = () => Math.max(160, Math.round(innerWidth * .5));
  function tocW27() { let w = TOCW0; try { const x = +localStorage.getItem("pv27tocw"); if (x > 0) w = x; } catch (e) {} return Math.round(Math.max(160, Math.min(tocWMax(), w))); }
  function tocWSet(w, save) { w = Math.round(Math.max(160, Math.min(tocWMax(), w))); const r = $("#pv10"); if (r) { r.style.setProperty("--tocw", w + "px"); r.classList.toggle("tocwide", w > TOCW0); } const sp = $(".pv27tw"); if (sp) sp.setAttribute("aria-valuenow", String(w));
    if (save) { try { if (w === TOCW0) localStorage.removeItem("pv27tocw"); else localStorage.setItem("pv27tocw", String(w)); } catch (e) {} UI.rerender(null); } return w; }
  /* 目錄條在定本窗圓點的行鍵（＝defItems 給圓點的 data-l：宮內廳頁序:行號） */
  function tocLk(R, col) { const g = R.M[col] && R.M[col].t[0]; return g ? g[0] + ":" + g[8] : ""; }
  const tocEsc = x => String(x == null ? "" : x).replace(/["\\\\]/g, "\\\\$&");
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
  function stampQ() {''')
open(f, 'w', encoding='utf-8').write(s)

c = os.path.join(D, 'pv10.css'); t = open(c, encoding='utf-8').read()
assert 'M12TOC' not in t
t += '''
/* M12TOC 27.0：目錄欄改版（樹狀、跟淺色／深色走、只用 CSS 變數） */
:root{--toc0:#534AB7;--toc1:#1D9E75;--toc2:#D85A30;--toc-line:var(--line3);--toc-cur:var(--accent-bg);--toc-ring:var(--accent);--toc0p:#534AB7;--toc1p:#1D9E75;--toc2p:#D85A30;--toc-ring-p:#1f6feb}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--toc0:#A9A3F0;--toc1:#3FCB9B;--toc2:#F28B63}}
:root[data-theme="dark"]{--toc0:#A9A3F0;--toc1:#3FCB9B;--toc2:#F28B63}
@media (min-width:901px){#pv10 .pv10grid{grid-template-columns:var(--tocw,200px) minmax(0,1fr)!important}}
.pv10toc.t27{grid-column:1;background:var(--panel);color:var(--ink);padding:0 8px 8px;overflow-x:hidden;overflow-y:auto;isolation:isolate;font-size:13px}
.pv10toc.t27 h3{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:6px;margin:0 -8px 4px;padding:6px 8px;background:var(--panel);border-bottom:1px solid var(--line);font-size:14px;color:var(--ink)}
.pv10toc.t27 h3 .t27ttl{flex:1 1 auto;min-width:0}
.pv10toc.t27 h3 .pv27lvb{flex:none;margin-left:auto;font-size:12px;font-weight:400;padding:2px 8px;min-height:24px;border:1px solid var(--line2);border-radius:6px;background:var(--panel);color:var(--ink)}
.pv10toc.t27 h3 .pv27lvb[aria-pressed="true"]{border-color:var(--accent);color:var(--accent)}
.pv10toc.t27 ul{list-style:none;margin:0;padding:0}
.pv10toc.t27 ul ul{padding-left:14px}
.pv10toc.t27 li.n27{position:relative;margin:0;padding:0;display:block}
.pv10toc.t27 i.t27v,.pv10toc.t27 i.t27h,.pv10toc.t27 i.t27d{display:block;position:absolute;z-index:1;margin:0;padding:0;width:0;height:auto;background:none;border:0;box-sizing:content-box}
.pv10toc.t27 li.n27>.t27v{left:7px;top:0;bottom:0;border-left:1px solid var(--toc-line)}
.pv10toc.t27 li.n27.l>.t27v{bottom:auto;height:10px}
.pv10toc.t27 ul.t27r>li.n27.f>.t27v{top:10px}
.pv10toc.t27 ul.t27r>li.n27.f.l>.t27v{display:none}
.pv10toc.t27 li.n27>.t27h{left:7px;top:10px;width:10px;height:0;border-top:1px solid var(--toc-line)}
.pv10toc.t27 .row{position:relative;padding:1px 2px 1px 31px;min-height:20px;line-height:18px;border-radius:4px}
.pv10toc.t27 li.on0>.row{padding-left:17px}
.pv10toc.t27 .row>.t27d{left:21px;top:10px;bottom:0;border-left:1px solid var(--toc-line)}
.pv10toc.t27 .row>.tdl{position:absolute;z-index:2;left:16.5px;top:5.5px;width:9px;height:9px;margin:0;border-radius:50%;display:block;color:var(--toc2);background:currentColor}
.pv10toc.t27 li.on0>.row>.tdl{left:2.5px}
.pv10toc.t27 .tdl.lv0{color:var(--toc0)}.pv10toc.t27 .tdl.lv1{color:var(--toc1)}.pv10toc.t27 .tdl.lv2{color:var(--toc2)}
.pv10toc.t27 .tdl.cand{background:var(--panel)!important;box-shadow:inset 0 0 0 1.6px currentColor}
.pv10toc.t27 .row.cur{background:var(--toc-cur);box-shadow:-40px 0 0 var(--toc-cur)}
.pv10toc.t27 .row.cur>.tdl{box-shadow:0 0 0 2px var(--panel),0 0 0 3.5px var(--toc-ring)}
.pv10toc.t27 .row.cur>.tdl.cand{box-shadow:inset 0 0 0 1.6px currentColor,0 0 0 2px var(--panel),0 0 0 3.5px var(--toc-ring)}
.pv10toc.t27 .row>button{display:inline;padding:0 2px;margin:0;min-height:0;border:0;background:none;text-align:left;font-size:13px;line-height:18px;font-weight:400;color:var(--ink)!important;white-space:normal;overflow-wrap:anywhere;word-break:break-word;border-radius:3px}
.pv10toc.t27 li.lv0>.row>button{font-weight:700}
.pv10toc.t27 .row>button:hover{background:var(--accent-bg);text-decoration:underline}
.pv10toc.t27 .tlv{display:none}
.pv10toc.t27.lvm .tlv{display:inline-flex;gap:0;margin-left:2px;vertical-align:top;opacity:1}
.pv10toc.t27 .tlv button{position:relative;width:22px;height:18px;min-height:0;padding:0;border:0;border-radius:4px;background:transparent}
.pv10toc.t27 .tlv button::before{content:"";position:absolute;left:6px;top:4px;width:8px;height:8px;border-radius:50%;border:1.5px solid var(--line3);box-sizing:content-box;margin:-1px}
.pv10toc.t27 .tlv .tl0[aria-pressed="true"]::before{background:var(--toc0);border-color:var(--toc0)}.pv10toc.t27 .tlv .tl1[aria-pressed="true"]::before{background:var(--toc1);border-color:var(--toc1)}.pv10toc.t27 .tlv .tl2[aria-pressed="true"]::before{background:var(--toc2);border-color:var(--toc2)}
.pv10toc.t27 .tlv .tlu{width:22px;font-size:12px;line-height:18px;color:var(--muted)}.pv10toc.t27 .tlv .tlu::before{display:none}
.pv10toc.t27 .tlv button[aria-pressed],.pv10toc.t27 .tlv button.tlu{background:transparent;border:0}
.pv10toc.t27 .tlv button[aria-pressed]:hover,.pv10toc.t27 .tlv button.tlu:hover{background:var(--accent-bg)}
.pv10toc.t27 .c6dec{margin:0 0 6px;display:flex;flex-wrap:wrap}
/* 拖拉分隔線：放在目錄欄與右邊之間的空隙（不改右邊版面） */
.pv27tw{grid-column:1;grid-row:1 / span 3;justify-self:end;align-self:stretch;width:10px;margin-right:-10px;z-index:6;cursor:col-resize;touch-action:none;border-radius:4px;background:linear-gradient(var(--line2),var(--line2)) center/3px 40px no-repeat}
.pv27tw:hover,.pv27tw.drag,.pv27tw:focus-visible{background-color:var(--accent-bg)}
#pv10.toc-off .pv27tw{display:none}
/* 目錄欄拉寬（> 預設 200）時三本窗變窄：三本標題列改可換行，縮放鈕不擠出窗外（預設寬度時不作用，版面不變） */
@media (min-width:901px){#pv10.tocwide:not(.toc-off) .pv10ed h3{flex-wrap:wrap;row-gap:2px}}
@media (max-width:900px){.pv27tw{display:none!important}}
/* 定本窗目錄圓點（定本頁一律白底，用淺色那一套） */
.fpg .tdot.lv0{background:var(--toc0p)!important;color:var(--toc0p)}.fpg .tdot.lv1{background:var(--toc1p)!important;color:var(--toc1p)}.fpg .tdot.lv2{background:var(--toc2p)!important;color:var(--toc2p)}
'''
open(c, 'w', encoding='utf-8').write(t)
print('m12 ok')
