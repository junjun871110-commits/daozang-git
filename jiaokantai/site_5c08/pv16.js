/* A3-14.0（校勘台系統 14.0）：清單小圖改走 dzimg.js 共用影像層。 */
/* ===== 道藏校勘台 預覽頁 v16（pv16.js v01，2026-11-27；Jun 14:51–15:01）=====
 * 1. 清單換題不重建（第 1 項）：__PV16KEEP(m, html)——新畫面的清單跟舊的一樣（只差目前題）就保留清單節點，只換題目區、改 aria-current。
 *    根本原因：每點一題都整個 #main 重寫（436 列＋每列整張頁圖縮成小圖），再被 pv15 的 MutationObserver 每列重寫一次。
 * 2. 清單小圖（第 1 項）：__PV16TH——捲到看得到才畫，canvas 從快取頁圖裁一小塊存成小 JPEG，同一塊只裁一次。
 * 3. 題號可選取複製（第 2 項）：清單列改成 div role=button（按鈕裡的字瀏覽器不讓選）；點在題號上不換題（讓滑鼠選字），整列其他地方點了才換題；Enter／空白鍵也能換題。
 */
(function () {
  if (typeof UI === "undefined") return;
  const H = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const dec = s => String(s).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  /* ---------- 1. 清單保留 ---------- */
  const ST = window.__PV16STAT = { keep: 0, full: 0 };
  function sibs(op, o, np, n) { const before = [], after = []; let seen = false;
    [...np.childNodes].forEach(c => { if (c === n) { seen = true; return; } (seen ? after : before).push(c); });
    [...op.childNodes].forEach(c => { if (c !== o) op.removeChild(c); }); o.before(...before); o.after(...after); }
  let KID = 0;
  function full(m, html) { m.innerHTML = html; const nv = m.querySelector("nav.col.list"); if (nv) { nv.__kid = ++KID; const a = html.indexOf('<nav class="col list"'), b = html.indexOf("</nav>", a); nv.__k16 = html.slice(a, b + 6).replace(/ aria-current="(?:true|false)"/g, ""); } ST.full++; return false; }
  window.__PV16KEEP = function (m, html) {
    const a = html.indexOf('<nav class="col list"'), b = a < 0 ? -1 : html.indexOf("</nav>", a), old = m.querySelector("nav.col.list");
    if (a < 0 || b < 0 || !old) return full(m, html);
    const nh = html.slice(a, b + 6), key = nh.replace(/ aria-current="(?:true|false)"/g, "");
    if (old.__k16 !== key) return full(m, html);
    const cur = (nh.match(/data-id="([^"]*)" aria-current="true"/) || [])[1];
    const tp = document.createElement("template"); tp.innerHTML = html.slice(0, a) + '<nav data-pv16slot="1"></nav>' + html.slice(b + 6);
    let n = tp.content.querySelector("nav[data-pv16slot]"), o = old;
    while (n.parentNode !== tp.content) { const np = n.parentNode, op = o.parentNode; if (!op || op === m || op.tagName !== np.tagName) return full(m, html);
      sibs(op, o, np, n); [...np.attributes].forEach(x => { if (op.getAttribute(x.name) !== x.value) op.setAttribute(x.name, x.value); }); o = op; n = np; }
    if (o.parentNode !== m) return full(m, html);
    sibs(m, o, tp.content, n);
    const id = cur == null ? null : dec(cur);
    old.querySelectorAll("[aria-current]").forEach(el => { const v = String(el.dataset.id === id); if (el.getAttribute("aria-current") !== v) el.setAttribute("aria-current", v); });
    ST.keep++; return true; };
  /* ---------- 2. 清單小圖 ---------- */
  const GIF = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  const TH = window.__PV16TH = { bmp: new Map(), img: new Map(), q: [], io: null, drawn: 0, dpr: Math.min(2, window.devicePixelRatio || 1),
    html(p, b, w, h) { const src = (window.IMGM || {})[p.id] || p.src, key = src + "|" + b.slice(0, 4).map(Math.round).join(",") + "|" + w + "x" + h, d = TH.dpr;
      return `<canvas class="pv15th lz" width="${Math.round(w * d)}" height="${Math.round(h * d)}" style="width:${w}px;height:${h}px" aria-hidden="true" data-k="${H(key)}" data-p="${H(p.id)}" data-s="${H(src)}" data-g="${[p.W, p.H].concat(b.slice(0, 4)).map(Math.round).join(",")}"></canvas>`; },   // canvas 直接畫（不換節點、不壓縮成圖檔）
    watch(nav) { if (!("IntersectionObserver" in window)) return; if (!TH.io || TH.root !== nav) { if (TH.io) TH.io.disconnect(); TH.root = nav;
        TH.io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) { TH.io.unobserve(e.target); TH.q.push(e.target); } }); pump(); }, { root: nav, rootMargin: "300px 0px" }); }
      nav.querySelectorAll("canvas.pv15th.lz:not([data-w])").forEach(el => { el.dataset.w = "1"; TH.io.observe(el); }); } };
  function load(src) { let r = TH.img.get(src); if (r) return r; const im = new Image(); im.decoding = "async"; r = new Promise(ok => { im.onload = () => ok(im); im.onerror = () => ok(null); }); im.src = src; TH.img.set(src, r); return r; }
  function put(el, bm) { const g = el.getContext("2d"); g.drawImage(bm, 0, 0, el.width, el.height); el.classList.remove("lz"); }
  /* A3-14.0：改走共用影像層（同時多張、逾時、重試、記錄、裁好的小圖存 Cache Storage）；失敗格子可點重試 */
  function drawFail(el) { const g = el.getContext("2d"), d = el.width / parseFloat(el.style.width); g.fillStyle = "#f3f4f6"; g.fillRect(0, 0, el.width, el.height); g.fillStyle = "#b45309"; g.font = (10 * d) + "px sans-serif"; g.textAlign = "center"; g.fillText("點一下", el.width / 2, el.height / 2 - 2 * d); g.fillText("重試", el.width / 2, el.height / 2 + 10 * d); el.dataset.fail = "1"; el.removeAttribute("aria-hidden"); el.setAttribute("role", "button"); el.setAttribute("aria-label", "小圖載入失敗，點一下重試"); }
  async function one(el) { if (!el.isConnected) return; const [W, H0, x, y, w, h] = el.dataset.g.split(",").map(Number), bw = parseFloat(el.style.width), bh = parseFloat(el.style.height), d = el.width / bw;
    const pg = (window.DZI && el.dataset.p && DZI.page(el.dataset.p)) || { id: el.dataset.s, W, H: H0, best: el.dataset.s };
    try { const bm = await DZI.crop(pg, [x, y, w, h], bw, bh, d); if (!el.isConnected) return; const g = el.getContext("2d"); g.drawImage(bm, 0, 0, el.width, el.height); el.classList.remove("lz"); delete el.dataset.fail; TH.drawn++; }
    catch (e) { if (el.isConnected) drawFail(el); } }
  function pump() { while (TH.q.length) { const el = TH.q.shift(); one(el); } }   // 不排隊等：DZI.load 自己限制同時張數
  document.addEventListener("click", e => { const c = e.target.closest && e.target.closest("canvas.pv15th[data-fail]"); if (!c) return; e.stopPropagation(); e.preventDefault(); delete c.dataset.fail; one(c); }, true);
  /* ---------- 3. 題號可選取；列用 Enter／空白鍵換題 ---------- */
  document.addEventListener("click", e => { const t = e.target; if (!t.closest) return; const row = t.closest('#main nav.col.list .ci[role="button"]'); if (!row) return;
    const sel = getSelection && getSelection(); const picked = sel && !sel.isCollapsed && row.contains(sel.anchorNode);
    if (t.closest(".pv15no") || picked) { e.stopPropagation(); } }, true);   // 點在題號上、或剛選了字：不換題（讓 Jun 複製題號）
  document.addEventListener("keydown", e => { const t = e.target; if (!t || !t.matches || !t.matches('#main nav.col.list .ci[role="button"]')) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t.click(); } });
  /* ---------- 4. 逐字預先算好（第 4 項） ---------- */
  { let last = ""; const chk = () => { try { const k = [P().pvVol, P().view, (D().log || []).length, Object.keys(D().jdg || {}).length, Object.keys(D().coll || {}).length].join("|"); if (k !== last) { last = k; if (window.__PV16WARM) __PV16WARM(); } } catch (e) {} };
    new MutationObserver(() => chk()).observe(document.getElementById("main"), { childList: true }); setTimeout(chk, 1500); }
})();
