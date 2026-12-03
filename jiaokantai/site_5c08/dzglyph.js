/* dzglyph.js — 全系統「字形層」（校勘台系統 14.0，A2）
   1. 字型：DZX 一個字族＝jigmoU（部首、IDC、筆畫、URO 新增 9FA6–9FFF、相容區）＋jigmoA（ExtA）＋jigmoB（ExtB–F、I）＋jigmoC（ExtG–H），
      全部用 unicode-range，只有畫面真的用到才下載。各處 font-family 一律以 DZX 開頭（建置時改寫）。
   2. IDS 組字：〔⿱屾土〕這類寫法，一律畫成組字（16 種 IDC 全支援：⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻⿼⿽⿾⿿＋㇯）。
   3. 缺字：字型都沒有的字，顯示「缺字：U+XXXX」，記進缺字清單（DZG.missing、localStorage dz:missing），不准出 ⊠。
   4. 用法：DZG.html(字串) 回傳可放進畫面的 HTML；畫面上的文字也由 MutationObserver 自動處理（輸入框、程式碼不動）。 */
(function () {
  "use strict";
  if (window.DZG) return;
  const COV = [[11904, 11929], [11931, 12019], [12032, 12245], [12272, 12287], [12736, 12773], [12783, 12783], [13312, 19903], [19968, 40959], [63744, 64109], [64112, 64217], [131072, 173791], [173824, 178205], [178208, 183981], [183984, 191456], [191472, 192093], [194560, 195101], [196608, 201546], [201552, 210041]];   // 建置時由字型 cmap 算出（jigmoA／B／C／U 實際有的字＋URO 4E00–9FA5 由系統字型）
  const css = `@font-face{font-family:DZX;src:url(jigmoU.woff2) format("woff2");unicode-range:U+2E80-2FDF,U+31C0-31EF,U+9FA6-9FFF,U+F900-FAFF}
@font-face{font-family:DZX;src:url(dzidc.woff2) format("woff2");unicode-range:U+2FF0-2FFF}
@font-face{font-family:DZX;src:url(jigmoA.woff2) format("woff2");unicode-range:U+3400-4DBF}
@font-face{font-family:DZX;src:url(jigmoB.woff2) format("woff2");unicode-range:U+20000-2FA1F}
@font-face{font-family:DZX;src:url(jigmoC.woff2) format("woff2");unicode-range:U+30000-3347F}
.dzi{display:inline-block;position:relative;width:1em;height:1em;vertical-align:-0.12em;line-height:1}
.dzi>.dzl{position:absolute;display:flex;align-items:center;justify-content:center;overflow:visible}
.dzi>.dzl>span{display:inline-block;font-size:1em;line-height:1;transform-origin:center;white-space:nowrap}
.dzi>.dzl>span::before{content:attr(data-c)}.dzmiss::before{content:attr(data-m)}
.dzc{position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;font-size:1px;color:transparent;white-space:nowrap;user-select:text}
.idsh{display:block;margin:2px 0 0;font:12px/1.4 system-ui,sans-serif;color:#1d4ed8}.idsh b{font-family:DZX,sans-serif;font-size:15px;font-weight:400}@media (prefers-color-scheme:dark){.idsh{color:#93c5fd}}
.dzmiss{display:inline-block;font:600 .38em/1.15 system-ui,sans-serif;color:#b45309;border:1px dashed #d97706;border-radius:3px;padding:0 .2em;vertical-align:middle;white-space:nowrap;letter-spacing:0}`;
  const st = document.createElement("style"); st.id = "dzglyph-css"; st.textContent = css; (document.head || document.documentElement).appendChild(st);

  const CHECK = [[0x2E80, 0x2FFF], [0x31C0, 0x31EF], [0x3400, 0x4DBF], [0x4E00, 0x9FFF], [0xE000, 0xF8FF], [0xF900, 0xFAFF], [0x20000, 0x3FFFF]];
  const inR = (c, R) => { let lo = 0, hi = R.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (c < R[m][0]) hi = m - 1; else if (c > R[m][1]) lo = m + 1; else return true; } return false; };
  const needs = c => CHECK.some(([a, b]) => c >= a && c <= b);
  const has = ch => { const c = ch.codePointAt(0); return !needs(c) || inR(c, COV); };
  const missing = new Map();
  function noteMiss(c) { missing.set(c, (missing.get(c) || 0) + 1);
    try { const k = "dz:missing", o = JSON.parse(localStorage.getItem(k) || "{}"), h = "U+" + c.toString(16).toUpperCase(); if (!o[h]) { o[h] = Date.now(); localStorage.setItem(k, JSON.stringify(o)); } } catch (e) {} }
  const H = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const missHTML = c => { noteMiss(c); const h = "U+" + c.toString(16).toUpperCase(); return `<span class="dzmiss" data-m="缺字：${h}" title="字型沒有這個字（${h}），已記進缺字清單"><span class="dzc">${String.fromCodePoint(c)}</span></span>`; };

  /* IDS：16 種 IDC。arity 與「各部件佔的位置」（x,y,w,h，以整字 1×1 為準）。外框類部件佔滿，裡面那件放在開口那一側。 */
  const AR = { "⿾": 1, "⿿": 1, "⿲": 3, "⿳": 3 };
  const LAY = {
    "⿰": [[0, 0, .5, 1], [.5, 0, .5, 1]], "⿱": [[0, 0, 1, .5], [0, .5, 1, .5]],
    "⿲": [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]], "⿳": [[0, 0, 1, 1 / 3], [0, 1 / 3, 1, 1 / 3], [0, 2 / 3, 1, 1 / 3]],
    "⿴": [[0, 0, 1, 1], [.25, .25, .5, .5]], "⿵": [[0, 0, 1, 1], [.22, .36, .56, .6]], "⿶": [[0, 0, 1, 1], [.22, .04, .56, .6]],
    "⿷": [[0, 0, 1, 1], [.36, .22, .6, .56]], "⿼": [[0, 0, 1, 1], [.04, .22, .6, .56]],
    "⿸": [[0, 0, 1, 1], [.36, .36, .62, .62]], "⿹": [[0, 0, 1, 1], [.02, .36, .62, .62]], "⿺": [[0, 0, 1, 1], [.36, .02, .62, .62]], "⿽": [[0, 0, 1, 1], [.02, .02, .62, .62]],
    "⿻": [[0, 0, 1, 1], [0, 0, 1, 1]], "㇯": [[0, 0, 1, 1], [0, 0, 1, 1]], "⿾": [[0, 0, 1, 1]], "⿿": [[0, 0, 1, 1]]
  };
  /* P19IDS：包圍類外框不是「有開口的偏旁」時（鬼、虎、戊、⿱田儿…整字沒有開口），改用分區版面，免得內件蓋在外框字上。
     OPEN＝各結構「本身有開口、可以整格放」的外框偏旁；LAYC＝分區版面（外框縮到它那一側，內件放開口那一側）。 */
  const OPEN = { "⿵": "門门冂几凡風风鬥网罓⺆⺇𠘨戊戉戌戍咸", "⿶": "凵⼐𠙴", "⿷": "匚匸⼕⼖", "⿼": "", "⿸": "广厂尸疒户戶虍⺁⺶厃𠂆屵", "⿹": "勹弋戈气乁⺄㇆𠃍丁戊戉戌戍", "⿺": "辶⻌⻍⻎廴乚㇄㇃𠃊", "⿽": "" };
  const LAYC = {
    "⿺": [[0, 0, .58, 1], [.54, .02, .46, .78]], "⿸": [[0, 0, .58, 1], [.54, .2, .46, .78]], "⿹": [[.42, 0, .58, 1], [0, .2, .46, .78]], "⿽": [[.42, 0, .58, 1], [0, .02, .46, .78]],
    "⿵": [[0, 0, 1, .5], [.08, .46, .84, .54]], "⿶": [[0, .5, 1, .5], [.08, 0, .84, .54]], "⿷": [[0, 0, .5, 1], [.46, .08, .54, .84]], "⿼": [[.5, 0, .5, 1], [0, .08, .54, .84]]
  };
  const layOf = t => LAYC[t.op] && !(t.kids[0] && t.kids[0].ch && [...OPEN[t.op]].includes(t.kids[0].ch)) ? LAYC[t.op] : LAY[t.op];
  const isIDC = c => !!LAY[c];
  function parse(str) { const a = [...str]; let i = 0;
    const node = () => { const c = a[i++]; if (c === undefined) return null;
      if (isIDC(c)) { const n = AR[c] || 2, kids = []; for (let k = 0; k < n; k++) { const t = node(); if (!t) return null; kids.push(t); } return { op: c, kids }; }
      if (c === "？" || c === "?") return { ch: "?" };
      return { ch: c }; };
    const t = node(); return t && i === a.length ? t : null; }
  function leaves(t, x, y, w, h, out, tf) {
    if (t.ch) { out.push({ ch: t.ch, x, y, w, h, tf }); return; }
    const L = layOf(t), ex = t.op === "⿾"   /* P19IDS：原本一律 LAY[t.op] */ ? "scaleX(-1)" : t.op === "⿿" ? "rotate(180deg)" : "";
    t.kids.forEach((k, j) => { const r = L[j]; leaves(k, x + r[0] * w, y + r[1] * h, r[2] * w, r[3] * h, out, (tf || "") + ex); });
  }
  const f = v => (v * 100).toFixed(2) + "%";
  function idsHTML(seq, raw) {   // seq＝不含〔〕的 IDS；raw＝原字串（放隱藏文字，供複製、搜尋）
    const t = parse(seq); if (!t || t.ch) return null;
    const L = []; leaves(t, 0, 0, 1, 1, L, "");
    const parts = L.map(l => { const c = l.ch.codePointAt(0);
      const ok = l.ch !== "?" && has(l.ch); if (!ok && l.ch !== "?") noteMiss(c);
      return `<span class="dzl" style="left:${f(l.x)};top:${f(l.y)};width:${f(l.w)};height:${f(l.h)}"><span data-c="${ok ? H(l.ch) : "?"}" style="${ok ? "" : "color:#b45309;"}transform:${l.tf ? l.tf + " " : ""}scale(${l.w.toFixed(3)},${l.h.toFixed(3)})"></span></span>`; }).join("");
    return `<span class="dzi" role="img" aria-label="${H(raw || seq)}" title="組字 ${H(raw || seq)}">${parts}</span><span class="dzc">${H(raw || seq)}</span>`;
  }
  const RX = /〔([⿰-⿿㇯][^〔〕\s]{1,40})〕/g;
  function html(s) {   // 一段文字 → HTML（IDS 組字、缺字標示，其餘照原樣跳脫）
    s = String(s == null ? "" : s); let out = "", last = 0, m; RX.lastIndex = 0;
    const plain = t => { let o = ""; for (const ch of t) o += has(ch) ? H(ch) : missHTML(ch.codePointAt(0)); return o; };
    while ((m = RX.exec(s))) { const h = idsHTML(m[1], m[0]); if (!h) continue; out += plain(s.slice(last, m.index)) + h; last = m.index + m[0].length; }
    return out + plain(s.slice(last));
  }
  function needsWork(t) { RX.lastIndex = 0; if (RX.test(t)) return true; for (const ch of t) { if (!has(ch)) return true; } return false; }

  /* 畫面自動處理：新加進畫面的文字節點，有 IDS 或缺字才換；輸入框、程式碼、已處理的、明確標 data-noids 的不動 */
  const SKIP = "input,textarea,script,style,code,pre,select,option,[contenteditable],[data-noids],.dzi,.dzc,.dzmiss,.idcp,.ids2,svg,.dzw";   /* K10DZW 26.0：已處理過的不再掃（組不出的 IDS 原樣留字，原本會無限重換） */
  function fixText(node) { const p = node.parentElement; if (!p || p.closest(SKIP)) return;
    const t = node.nodeValue; if (!t || t.length > 20000 || !needsWork(t)) return;
    const span = document.createElement("span"); span.className = "dzw"; span.innerHTML = html(t); node.replaceWith(span); }
  function scan(root) { if (root.nodeType === 3) { fixText(root); return; } if (root.nodeType !== 1 || root.closest && root.closest(SKIP)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = []; let n; while ((n = w.nextNode())) L.push(n); L.forEach(fixText); }
  let q = [], sch = false;
  const flush = () => { sch = false; const a = q; q = []; a.forEach(n => { if (n.isConnected) scan(n); }); };
  const mo = new MutationObserver(ms => { for (const m of ms) { if (m.type === "characterData") q.push(m.target); else m.addedNodes.forEach(n => q.push(n)); } if (!sch) { sch = true; queueMicrotask(flush); } });
  function start() { scan(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);


  /* IDC-17.0：結構符號白話提示＋全畫面檢查 */
  const IDCN = { 0x2FF0: "左右", 0x2FF1: "上下", 0x2FF2: "左中右", 0x2FF3: "上中下", 0x2FF4: "全包圍", 0x2FF5: "上三包圍（下開口）", 0x2FF6: "下三包圍（上開口）", 0x2FF7: "左三包圍（右開口）",
    0x2FF8: "左上包圍", 0x2FF9: "右上包圍", 0x2FFA: "左下包圍", 0x2FFB: "重疊", 0x2FFC: "右三包圍（左開口）", 0x2FFD: "右下包圍", 0x2FFE: "水平翻轉", 0x2FFF: "旋轉" };
  const IDCW = { 0x2FF8: "右下", 0x2FF9: "左下", 0x2FFA: "右上", 0x2FFD: "左上", 0x2FF4: "中間", 0x2FF5: "下面", 0x2FF6: "上面", 0x2FF7: "右邊", 0x2FFC: "左邊" };
  function idsWords(v) { const out = [], a = [...String(v || "")];
    a.forEach((ch, i) => { const c = ch.codePointAt(0); if (!IDCN[c]) return; let t = `<b>${H(ch)}</b>＝${IDCN[c]}`;
      if (IDCW[c] && a[i + 1] && a[i + 2] && !IDCN[a[i + 1].codePointAt(0)] && !IDCN[a[i + 2].codePointAt(0)]) t += `（${H(a[i + 1])} 包住${IDCW[c]}的 ${H(a[i + 2])}）`;
      else if ((c === 0x2FF0 || c === 0x2FF1) && a[i + 1] && a[i + 2] && !IDCN[a[i + 1].codePointAt(0)] && !IDCN[a[i + 2].codePointAt(0)]) t += `（${H(a[i + 1])}在${c === 0x2FF0 ? "左" : "上"}、${H(a[i + 2])}在${c === 0x2FF0 ? "右" : "下"}）`;
      out.push(t); });
    return out.join("　"); }
  function hintFor(inp) { if (!inp || inp.tagName !== "INPUT" || /^(number|checkbox|radio|range)$/.test(inp.type)) return; const w = idsWords(inp.value);
    let h = inp.nextElementSibling && inp.nextElementSibling.classList && inp.nextElementSibling.classList.contains("idsh") ? inp.nextElementSibling : null;
    if (!w) { if (h) h.remove(); return; } if (!h) { h = document.createElement("small"); h.className = "idsh"; h.setAttribute("aria-live", "polite"); inp.after(h); } if (h.innerHTML !== w) h.innerHTML = w; }
  const hintAll = root => (root && root.querySelectorAll ? root.querySelectorAll("input") : []).forEach(hintFor);
  document.addEventListener("input", e => hintFor(e.target), true);
  new MutationObserver(() => { clearTimeout(hintAll.t); hintAll.t = setTimeout(() => hintAll(document.body), 60); }).observe(document.documentElement, { childList: true, subtree: true });
  async function idcCheck() { try { await document.fonts.load("16px DZX", "⿰⿺"); } catch (e) {} const re = /[⿰-⿿]/; let n = 0, bad = 0, ex = [];
    const ok = el => { const ff = getComputedStyle(el).fontFamily.replace(/"/g, ""); return /^DZX\b/.test(ff) && document.fonts.check("16px DZX", "⿺"); };
    document.querySelectorAll("input,textarea").forEach(el => { if (re.test(el.value)) { n++; if (!ok(el)) { bad++; ex.push(el.value); } } });
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t; while ((t = tw.nextNode())) { if (re.test(t.nodeValue) && t.parentElement && !t.parentElement.closest(".dzc") && t.parentElement.offsetParent !== null)   /* .dzc＝組字後藏起來供複製的原文（透明、1px），不算 */ { n++; if (!ok(t.parentElement)) { bad++; ex.push(t.nodeValue.slice(0, 20)); } } }
    return { 共: n, 畫不出: bad, 例: ex.slice(0, 5) }; }
  window.DZG = { idsWords, idcCheck, has, html, idsHTML: (g) => { const m = /^〔(.+)〕$/.exec(g); return m ? idsHTML(m[1], g) : idsHTML(g, g); }, parse, missing, LAY, LAYC, OPEN, layOf, scan,
    missList: () => [...missing.keys()].map(c => "U+" + c.toString(16).toUpperCase()) };
})();
