/* ===== 道藏校勘台 正式台 n7：事件式雲端（evcloud.js v01，2026-11-27，校勘台系統 12.0 上線）=====
 * 把舊台畫面程式的「整份資料 d」換成 store.js 事件（只增不改、每台只寫自己的文件、同一個鍵取最新）。
 * 1. 編碼（codec）：d 拆成很多小鍵（每頁每框、每筆紀錄、每題答案…），一個鍵一個值；
 *    存檔＝本機 d 和雲端重播結果逐鍵比，只把不同的鍵寫成事件（值＝{x:值}；刪除＝null）。
 *    → 兩台同時改不同的框、不同的題，各寫各的，不會互蓋；單份沒有 200 KB 上限（事件文件滿了自動開下一份）。
 * 2. 分區（vol）：鍵依頁的本別分 p-byg／p-gnt／p-hfl／p-sj／p-zh／p-x，全域紀錄 klog，其他答案 kv。分區只看鍵本身（純函式）。
 * 3. 舊台答案（rev 3028，11/26 18:51 備份）＝靜態事件檔 imp/<vol>.json（裝置代號 imp1，唯讀基準，不寫雲端）。
 * 4. 雲端路徑：n7/ev/<vol>/<文件>（集合每區一個）。不碰 save/…。
 * 純 JS；瀏覽器與 node 都能用（node 測試用 require）。
 */
(function (root) {
  "use strict";
  const ST = root.JKT_STORE || (typeof require === "function" ? require("./store_n7.js") : null);
  const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v);
  /* 標準化 JSON（鍵排序）：只用來比較「值一不一樣」 */
  function canon(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v) ?? "null";
    if (Array.isArray(v)) return "[" + v.map(x => x === undefined ? "null" : canon(x)).join(",") + "]";
    const ks = Object.keys(v).filter(k => v[k] !== undefined).sort();
    return "{" + ks.map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
  }
  /* FNV-1a 64 位元（兩段 32 位元），16 碼十六進位：紀錄、陣列元素的鍵 */
  function h64(s) {
    let a = 0x811c9dc5, b = 0xcbf29ce4 ^ 0x84222325;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a ^= c; a = Math.imul(a, 0x01000193) >>> 0; b ^= c + (i & 0xff); b = Math.imul(b, 0x01000193) >>> 0; }
    return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
  }
  const safe = s => String(s).replace(/[^A-Za-z0-9_\-.~]/g, "_");
  function volOf(page) {                      // 分區：只看鍵本身
    if (page === "k:log") return "klog";
    if (page.startsWith("p:")) { const ed = page.slice(2).split("-")[0]; return ["byg", "gnt", "hfl", "sj", "zh"].includes(ed) ? "p-" + ed : "p-x"; }
    return "kv";
  }
  const aid = el => (isObj(el) && typeof el.r === "string" && el.r) ? "r:" + el.r : "h:" + h64(canon(el));

  /* d → [[page, box, 值], …]（順序固定：照 d 的欄位、鍵的順序） */
  function flatten(d) {
    const out = [], push = (p, b, v) => out.push([p, b, v]);
    for (const K of Object.keys(d || {})) {
      const val = d[K]; if (val === undefined) continue;
      if (K === "fix" && isObj(val)) {
        push("k:fix", "@", { t: "o" });
        for (const pg of Object.keys(val)) {
          const fx = val[pg], P = "p:" + pg; if (fx === undefined) continue;
          if (!isObj(fx)) { push(P, "f@", { t: "s", s: fx }); continue; }
          push(P, "f@", { t: "o" });
          for (const g of Object.keys(fx)) {
            const fv = fx[g]; if (fv === undefined) continue;
            if (g === "e" && isObj(fv)) { push(P, "fe@", { t: "o" }); for (const r of Object.keys(fv)) if (fv[r] !== undefined) push(P, "fe/" + r, fv[r]); }
            else if (g === "a" && Array.isArray(fv)) { push(P, "fa@", { t: "a" }); const occ = {}; for (const el of fv) { let k = aid(el); occ[k] = (occ[k] || 0) + 1; if (occ[k] > 1) k += "." + occ[k]; push(P, "fa/" + k, el); } }
            else push(P, "f/" + g, fv);
          }
        }
      } else if (K === "done" && isObj(val)) {
        push("k:done", "@", { t: "o" });
        for (const pg of Object.keys(val)) if (val[pg] !== undefined) push("p:" + pg, "d", val[pg]);
      } else if (K === "log" && Array.isArray(val)) {
        push("k:log", "@", { t: "a" });
        const seen = new Set();
        for (const el of val) { const k = "l/" + h64(canon(el)); const p = isObj(el) && el.pg ? "p:" + el.pg : "k:log"; const kk = p + "|" + k; if (seen.has(kk)) continue; seen.add(kk); push(p, k, el); }
      } else if (isObj(val)) {
        push("k:" + K, "@", { t: "o" });
        for (const q of Object.keys(val)) if (val[q] !== undefined) push("k:" + K, "/" + q, val[q]);
      } else if (Array.isArray(val)) {
        push("k:" + K, "@", { t: "a" });
        const occ = {}; for (const el of val) { let k = "#" + h64(canon(el)); occ[k] = (occ[k] || 0) + 1; if (occ[k] > 1) k += "." + occ[k]; push("k:" + K, k, el); }
      } else push("k:" + K, "@", { t: "s", s: val });
    }
    return out;
  }
  /* [[page, box, 值], …]（照第一次出現的順序）→ d */
  function rebuild(L) {
    const d = {}, logs = [];
    const fixOf = pg => { d.fix = isObj(d.fix) ? d.fix : {}; return d.fix; };
    const pgFix = pg => { const F = fixOf(); if (!isObj(F[pg])) F[pg] = {}; return F[pg]; };
    for (const [p, b, v] of L) {
      if (p.startsWith("k:")) {
        const K = p.slice(2);
        if (b === "@") { if (v.t === "o") { if (!isObj(d[K])) d[K] = {}; } else if (v.t === "a") { if (!Array.isArray(d[K])) d[K] = []; } else d[K] = v.s; continue; }
        if (K === "log" && b.startsWith("l/")) { logs.push(v); continue; }
        if (b[0] === "/") { if (!isObj(d[K])) d[K] = {}; d[K][b.slice(1)] = v; continue; }
        if (b[0] === "#") { if (!Array.isArray(d[K])) d[K] = []; d[K].push(v); continue; }
        continue;
      }
      const pg = p.slice(2);
      if (b.startsWith("l/")) { logs.push(v); continue; }
      if (b === "d") { if (!isObj(d.done)) d.done = {}; d.done[pg] = v; continue; }
      if (b === "f@") { if (v.t === "o") pgFix(pg); else fixOf()[pg] = v.s; continue; }
      if (b === "fe@") { const f = pgFix(pg); if (!isObj(f.e)) f.e = {}; continue; }
      if (b.startsWith("fe/")) { const f = pgFix(pg); if (!isObj(f.e)) f.e = {}; f.e[b.slice(3)] = v; continue; }
      if (b === "fa@") { const f = pgFix(pg); if (!Array.isArray(f.a)) f.a = []; continue; }
      if (b.startsWith("fa/")) { const f = pgFix(pg); if (!Array.isArray(f.a)) f.a = []; f.a.push(v); continue; }
      if (b.startsWith("f/")) { pgFix(pg)[b.slice(2)] = v; continue; }
    }
    if (logs.length || "log" in d) { const idx = new Map(logs.map((x, i) => [x, i])); d.log = logs.slice().sort((a, b) => ((+(a && a.at) || 0) - (+(b && b.at) || 0)) || (idx.get(a) - idx.get(b))); }
    return d;
  }

  /* ---------- 匯入：d（舊台答案）→ 各區靜態事件檔 ---------- */
  const IMP_DEV = "imp1", IMP_AT0 = 1795600000000;   // 2026-11-25 前後；之後的真作答時間一定比它大
  function importDocs(d, o) {
    o = o || {}; const at0 = o.at0 || IMP_AT0, dev = o.dev || IMP_DEV, ep = o.ep || "e1";
    const pad = n => n.toString(36).padStart(6, "0"), by = {};
    flatten(d).forEach(([p, b, v], i) => { const vol = volOf(p); (by[vol] = by[vol] || []).push({ id: dev + "." + pad(i + 1), at: at0 + i, dev, acct: "", page: p, box: b, op: "set", v: { x: v } }); });
    const docs = {}; for (const [vol, ev] of Object.entries(by)) docs[vol] = { fmt: ST.FMT_EV, ep, vol, dev, n: 0, k: "ev-" + dev + "-" + pad(0), at: ev[ev.length - 1].at, cnt: ev.length, data: JSON.stringify(ev) };
    return docs;
  }

  /* ---------- 雲端介面：store.js 的 db → artifact db（n7/ev/<vol>/<文件>） ---------- */
  function storeDb(db) {
    const sp = p => { const i = p.indexOf("/"); return { v: p.slice(0, i), k: p.slice(i + 1) }; };
    const coll = v => "n7/ev/" + v, path = p => { const { v, k } = sp(p); return coll(v) + "/" + k; };
    const rows = s => (s.docs || []).map(x => ({ id: x.id || (x.ref && x.ref.id), data: x.data() })).filter(x => x.id).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    return {
      get: async p => { const s = await db.doc(path(p)).get(); return { exists: !!s.exists, data: s.exists ? s.data() : undefined }; },
      set: async (p, body) => { await db.doc(path(p)).set(body); },
      list: async (v, o) => rows(await db.collection(coll(v)).where("k", ">", (o && o.after) || "").orderBy("k").limit((o && o.limit) || 1000).get()),   // 依文件名分頁（每份都有 k 欄）
      query: async (v, o) => rows(await db.collection(coll(v)).where(o.field, o.op, o.value).limit(o.limit || 1000).get()),
      acquire: (p, o) => db.doc(path(p)).acquire(o),
    };
  }

  /* ---------- 給舊畫面程式用的雲端層 ---------- */
  function create(o) {
    const RO = !!o.readonly, dev = o.dev, raw = o.db, imp = o.imp || (async () => ({}));
    const sdb = storeDb(raw), stores = new Map(); let opened = false, IMP = null, cloud = new Map(), lastPull = 0, cnt = 0, maxAt = 0;
    const VOLS = ["kv", "klog", "p-byg", "p-gnt", "p-hfl", "p-sj", "p-zh", "p-x"];
    const st = v => { if (!stores.has(v)) stores.set(v, ST.createStore({ db: sdb, vol: v, dev, readonly: RO })); return stores.get(v); };
    function collect() {               // 全部區的狀態 → 照第一次出現排序的活鍵
      const L = []; cnt = 0; maxAt = 0;
      for (const s of stores.values()) { cnt += s.stats().events; for (const [, x] of s.state()) { if (x.w.at > maxAt) maxAt = x.w.at; if (x.w.v === null || x.w.v === undefined) continue; L.push(x); } }
      L.sort((a, b) => ST.cmp(a.f, b.f));
      cloud = new Map(L.map(x => [x.w.page + "|" + x.w.box, canon(x.w.v.x)]));
      return L.map(x => [x.w.page, x.w.box, x.w.v.x]);
    }
    async function pull() {
      if (!opened) {
        IMP = await imp();                                     // 舊台答案匯入檔
        for (const v of VOLS) { const s = st(v); if (IMP[v]) s.ingestDoc("imp-" + v, IMP[v]); }
        await Promise.all(VOLS.map(v => st(v).pullFull())); opened = true; lastPull = Date.now(); return;
      }
      const t = lastPull; lastPull = Date.now();
      await Promise.all(VOLS.map(v => st(v).pullSince(t)));
    }
    return {
      get readonly() { return RO; },
      async read() { await pull(); const L = collect(); if (!L.length) return null; return { d: rebuild(L), rev: cnt, at: maxAt }; },
      async poll() { if (!opened) return 0; const t = lastPull; lastPull = Date.now(); let n = 0; for (const v of VOLS) n += (await st(v).pullSince(t)).added; return n; },
      /* 本機 d 和雲端逐鍵比，只寫不同的鍵 */
      async write(d) {
        if (RO) return { n: 0, rev: cnt, at: maxAt };
        if (!opened) await pull();
        const F = flatten(d), seen = new Set(), by = {};
        for (const [p, b, v] of F) { const k = p + "|" + b; if (seen.has(k)) continue; seen.add(k); const c = canon(v); if (cloud.get(k) !== c) (by[volOf(p)] = by[volOf(p)] || []).push({ page: p, box: b, op: "set", v: { x: v } }); }
        for (const k of cloud.keys()) if (!seen.has(k)) { const i = k.indexOf("|"), p = k.slice(0, i); (by[volOf(p)] = by[volOf(p)] || []).push({ page: p, box: k.slice(i + 1), op: "set", v: null }); }
        let n = 0; const g = "s" + Date.now().toString(36);
        for (const [v, list] of Object.entries(by)) { for (let i = 0; i < list.length; i += 500) { st(v).emit(list.slice(i, i + 500), g); } n += list.length; }
        for (const v of Object.keys(by)) { const r = await st(v).flush(); if (!r.ok) throw { code: r.why || "unavailable", message: "事件寫入失敗（" + v + "）：" + (r.why || "") }; }
        // 沒有待寫的區也可能有上次沒寫成功的事件
        for (const v of VOLS) if (!by[v] && st(v).outbox().length) { const r = await st(v).flush(); if (!r.ok) throw { code: r.why || "unavailable", message: "事件寫入失敗（" + v + "）" }; }
        collect(); return { n, rev: cnt, at: maxAt };
      },
      stats() { const o = {}; for (const [v, s] of stores) o[v] = s.stats(); return o; },
      pending() { let n = 0; for (const s of stores.values()) n += s.outbox().length; return n; },
      stores: () => stores, exportAll: async () => { const o = {}; for (const [v, s] of stores) o[v] = await s.exportAll(); return o; },
    };
  }

  const API = { canon, h64, flatten, rebuild, volOf, importDocs, storeDb, create, IMP_DEV, IMP_AT0 };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.EVC = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
