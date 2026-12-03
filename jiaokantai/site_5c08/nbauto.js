/* 2026-11-25 nbauto.js v01（校勘台系統 11.0；Jun 11/25 21:31「校框時我只要看到完整的圖或字，你要自己拼過去」、21:41「要從系統本身就要這樣做，不是一張一張改」）
   全系統鄰頁拼接保底：window.NB 沒有的邊，依序補上——
   1. 精算資料（nb.js、nb234.js、之後的 nb_all_*.js）：原樣不動。
   2. 校字卡拼接表 window.NBX（nbx4.js，判匡判字 13.0 已精算）：換成 NB 格式。
   3. 程式推算：同一本、相鄰一張（用頁說明換成實際檔號，不靠 id 加減）在校勘台裡 → 接上，標「約略對齊」。
      白雲觀、涵芬樓：邊對邊；宮內廳：x 用 SEAMX 重疊界線（沒有就用 5710），y＝0。
   三家本、中華：版面四周留白 ≥100 px，框都不碰影像邊，不接（11/25 實測）。
   顯示用；存檔框不動（手冊 十之5 各框本頁一半）。之後新增的頁，載入時或第一次讀到時自動補（Proxy）。 */
(function () {
  const W = typeof window !== "undefined" ? window : globalThis;
  const RAW = W.NB || {};
  const AM = W.AMAP || {};
  const pages = () => (Array.isArray(W.PAGES) ? W.PAGES : Object.values(W.PAGES || {}));
  /* 頁 → 實際影像鍵（宮內廳＝檔號；白雲觀＝膠片頁；涵芬樓＝冊＋PDF頁） */
  function fkey(p) {
    const id = p.id, f = String(p.full || "");
    let m;
    if (id.startsWith("byg-")) { const n = +((/^byg-(\d+)r?$/.exec(id) || [])[1]); return isFinite(n) ? { ed: "byg", s: "byg", n } : null; }   /* D20NB：r 頁去 r 再算號（原本 r 頁算成 NaN，全部接到第一個 r 頁） */
    if (id.startsWith("hfl-")) { const b = id.startsWith("hfl-b"), n = +((/^hfl-b?(\d+)r?$/.exec(id) || [])[1]); return isFinite(n) ? { ed: "hfl", s: b ? "hfl0935" : "hfl0934", n } : null; }
    if (id.startsWith("gnt-")) {
      if ((m = f.match(/檔[名號]\s*(?:007074-)?(\d{4})-(\d{4})/))) return { ed: "gnt", s: "gnt" + m[1], n: +m[2] };
      if ((m = f.match(/檔號\s*(\d{4})）第(\d{4})張/))) return { ed: "gnt", s: "gnt" + m[1], n: +m[2] };
      if ((m = f.match(/帖?(\d{4})[^）]*?帖[^影]*影像(\d{4})/)) || (m = f.match(/宮內廳\s*帖?(\d{4})\s*道法會元.*?影像(\d{4})/))) return { ed: "gnt", s: "gnt" + (+m[1] + 2), n: +m[2] };
      if ((m = f.match(/宮內廳\s*(\d{4})-(\d{4})/))) return { ed: "gnt", s: "gnt" + m[1], n: +m[2] };
      return null;   /* 對不到檔號：不猜 */
    }
    return null;     /* 三家本、中華：不接 */
  }
  W.NB_FKEY = fkey;
  function idx() {
    const ix = {};
    pages().forEach(p => { const k = fkey(p); if (!k) return; const key = k.s + ":" + k.n, o = ix[key];
      /* D20NB：同號兩頁（舊盲測頁與 r 新頁）取 r 新頁當鄰頁（和頁序的正本一致） */
      if (!o || (/r$/.test(p.id) && !/r$/.test(o.id) && k.ed !== "gnt")) ix[key] = p; });
    return ix;
  }
  const img = p => (W.IMGM || {})[p.id] || p.src;
  function fromNBX(id) {
    const X = (W.NBX || {})[id]; if (!X || !X.n) return {};
    /* nbx4 的宮內廳鍵是檔號：頁 id 和檔號不同（帖號 id，例 gnt-3638-0018＝檔號 3640-0018）就不用，免得接錯張 */
    if (id.startsWith("gnt-")) { const p = pages().find(q => q.id === id), k = p && fkey(p); if (!k || "gnt-" + k.s.slice(3) + "-" + String(k.n).padStart(4, "0") !== id) return {}; }
    const out = {};
    X.n.forEach(n => {
      const k = n.x < 0 ? "L" : "R", u = AM[n.u] || n.u;
      if (!u || out[k]) return;
      out[k] = { src: u, srcM: u, x: n.x, y: n.y, w: n.w, h: n.h, ed: id.split("-")[0], note: n.id + "（校字卡拼接表 nbx4）", via: "nbx" };
    });
    return out;
  }
  function guess(p, ix) {
    const k = fkey(p); if (!k) return {};
    const S = W.SEAMX || {}, out = {}, fid = n => "gnt-" + k.s.slice(3) + "-" + String(n).padStart(4, "0");
    const nx = ix[k.s + ":" + (k.n + 1)], pv = ix[k.s + ":" + (k.n - 1)];
    const nm = q => q.id + "（" + (k.ed === "gnt" ? "檔號 " + k.s.slice(3) + "-" + String(fkey(q).n).padStart(4, "0") : "相鄰頁") + "）";
    if (nx && nx.id !== p.id) {
      let x = -nx.W;
      if (k.ed === "gnt") x = -((S[fid(k.n + 1)] || [])[0] || 5710);
      out.L = { src: img(nx), srcM: img(nx), x, y: 0, w: nx.W, h: nx.H, ed: k.ed, note: nm(nx) + "，約略對齊（程式推算）", via: "auto", approx: 1 };
    }
    if (pv && pv.id !== p.id) {
      let x = p.W;
      if (k.ed === "gnt") x = (S[fid(k.n)] || [])[0] || 5710;
      out.R = { src: img(pv), srcM: img(pv), x, y: 0, w: pv.W, h: pv.H, ed: k.ed, note: nm(pv) + "，約略對齊（程式推算）", via: "auto", approx: 1 };
    }
    return out;
  }
  let IX = null;
  function fill(id) {
    const p = pages().find(q => q.id === id); if (!p) return undefined;
    const have = RAW[id] || {}, A = fromNBX(id);
    let G = null;
    const r = Object.assign({}, have);
    ["L", "R"].forEach(s => {
      if (r[s]) return;
      if (A[s]) { r[s] = A[s]; return; }
      G = G || guess(p, IX || (IX = idx()));
      if (G[s]) r[s] = G[s];
    });
    if (r.L || r.R) RAW[id] = r;
    return RAW[id];
  }
  IX = idx();
  pages().forEach(p => fill(p.id));
  W.NB_FILL = fill;
  W.NB = typeof Proxy === "function" ? new Proxy(RAW, {
    get(t, k) { if (typeof k === "string" && !(k in t) && /^(byg|hfl|gnt)-/.test(k)) { IX = idx(); fill(k); } return t[k]; }
  }) : RAW;
})();
