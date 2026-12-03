/* aurl.js v01（2026-11-23，校勘台系統對話）：圖檔改從素材庫讀
   1. window.AU(path)：把 "img/…"、"def/…"、"q/…" 換成素材庫網址（對照表 amap.js 的 window.AMAP）；對照表沒有的照原路徑。
   2. 載入時把題目資料（全大寫的全域資料，例 PAGES、IMGM、COLLIMG、QIMG、NB、DEFS）裡「整串等於舊路徑」的字串換成素材庫網址。
      只換資料檔，不碰存檔與作答紀錄（此時存檔還沒載入；UI、COMP 等程式物件不動）。
   3. 換圖不重壓、不改座標：素材庫裡的檔與原檔逐位元相同（上傳前後比對 SHA-256）。 */
(function () {
  const M = window.AMAP || {};
  const norm = p => String(p).replace(/^\.\//, "").replace(/[?#].*$/, "");
  window.AU = function (p) { if (typeof p !== "string") return p; return M[norm(p)] || p; };
  const SKIP = { UI: 1, COMP: 1, AMAP: 1, AU: 1, CSS: 1 };
  const seen = new WeakSet(); let n = 0;
  function walk(o, d) {
    if (!o || typeof o !== "object" || d > 12 || seen.has(o)) return;
    const pr = Object.getPrototypeOf(o); if (pr !== Object.prototype && pr !== Array.prototype && pr !== null) return;
    seen.add(o);
    if (Object.isFrozen(o)) return;
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === "string") { if (v.length < 120 && M[v]) { o[k] = M[v]; n++; } }
      else if (v && typeof v === "object") walk(v, d + 1);
    }
  }
  try {
    for (const k of Object.keys(window)) {
      if (!/^[A-Z][A-Z0-9_]*$/.test(k) || SKIP[k]) continue;
      let v; try { v = window[k]; } catch (e) { continue; }
      if (v && typeof v === "object") walk(v, 0);
    }
  } catch (e) {}
  window.AU_STAT = { replaced: n, map: Object.keys(M).length };
})();
