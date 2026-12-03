/* 校勘台 新底層 store.js（v01，2026-11-23，分身B；n7 版 2026-11-27：加 ingestDoc＝讀入靜態事件檔（舊答案匯入）；讀到自己的文件時事件號接著編；其餘原樣）
 * 事件式雲端答案：每台裝置只寫自己的事件文件 <vol>/ev-<dev>-<n>，只增不改；
 * 狀態＝所有事件依「同一個鍵取 (at, id) 最大者」重播（LWW 暫存器，可交換、可重複套用）；
 * <vol>/snap 是可隨時由事件重建的快照（只是加速），寫入鎖只用在快照。
 * 純 JS、不依賴畫面；瀏覽器與 node 皆可用。
 *
 * db 介面（照 artifact db 的語意包一層，fake-db.js 同介面）：
 *   get(path) → {exists, data}            set(path, body) → void（整份取代，最後寫入者勝）
 *   list(coll, {after, limit}) → [{id, data}]（依文件 id 排序，分頁）
 *   query(coll, {field, op, value, limit}) → [{id, data}]
 *   acquire(path, {holder, ttlMs}) → {acquired}
 */
(function (root) {
  "use strict";
  const FMT_EV = "jkt-ev/1", FMT_SNAP = "jkt-snap/1", FMT_SNAPP = "jkt-snapp/1";
  const KNOWN = { ev: [FMT_EV], snap: [FMT_SNAP], snapp: [FMT_SNAPP] };
  const STATE_OPS = new Set(["add", "set", "move", "del", "restore", "answer", "done", "base"]);
  const ALL_OPS = new Set([...STATE_OPS, "legacy", "note"]);
  const LIMIT = 180000;          // 單份文件內容上限（位元組）：低於 H6 的 200 KB 規則，也低於平台 256 KiB
  const EV_MAX = 60000;          // 單一事件上限（位元組）：超過是程式錯誤，拒收（舊「整頁看完」標準答案最大 18,443）
  const SKEW = 10 * 60 * 1000;   // 快速開卷時，事件文件時間容許的時鐘誤差

  const enc = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
  const bytes = s => enc ? enc.encode(s).length : Buffer.byteLength(s, "utf8");
  const keyOf = e => e.page + "|" + e.box;
  const cmp = (a, b) => (a.at - b.at) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);   // 事件定序：先 at，再事件 id
  const pad = n => n.toString(36).padStart(6, "0");
  async function sha256(s) {
    const c = (root.crypto && root.crypto.subtle) ? root.crypto : (typeof require === "function" ? require("crypto").webcrypto : null);
    const h = await c.subtle.digest("SHA-256", enc ? enc.encode(s) : Buffer.from(s, "utf8"));
    return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  function checkEvent(e) {        // 事件格式檢查：不合格不收（回傳原因）
    if (!e || typeof e !== "object") return "不是物件";
    for (const f of ["id", "dev", "page", "box", "op"]) if (typeof e[f] !== "string" || !e[f]) return "缺 " + f;
    if (typeof e.at !== "number" || !isFinite(e.at)) return "缺 at";
    if (!ALL_OPS.has(e.op)) return "不認識的 op：" + e.op;
    if (bytes(JSON.stringify(e)) > EV_MAX) return "事件太大";
    return "";
  }

  /* ---------- 重播（純函式）：可由任何事件集合重建狀態 ---------- */
  function apply(state, e) {      // state: Map key→{w:贏的事件, f:最早的事件, n:事件數}
    if (!STATE_OPS.has(e.op)) return false;
    const k = keyOf(e), s = state.get(k);
    if (!s) { state.set(k, { w: e, f: e, n: 1 }); return true; }
    if (s.w.id === e.id) return false;                       // 重複套用：不變
    s.n++;
    if (cmp(e, s.f) < 0) s.f = e;
    if (cmp(e, s.w) > 0) { s.w = e; return true; }
    return false;
  }
  function replay(events) { const st = new Map(), seen = new Set(); for (const e of events) { if (seen.has(e.id)) continue; seen.add(e.id); apply(st, e); } return st; }
  /* 參考實作（測試用）：全部排序後逐筆覆蓋，必須與 replay 結果相同 */
  function replaySorted(events) {
    const m = new Map(), seen = new Set(), L = events.filter(e => !seen.has(e.id) && seen.add(e.id)).sort(cmp);
    for (const e of L) if (STATE_OPS.has(e.op)) { const k = keyOf(e); if (!m.has(k)) m.set(k, { f: e }); m.get(k).w = e; }
    return m;
  }
  /* 狀態 → 每頁框（沿用舊格式：fix.e[程式框序號]、fix.a[新增框，依第一次出現排序]、done） */
  function pageView(state, page) {
    const e = {}, a = [], done = { v: undefined };
    for (const [k, s] of state) {
      if (s.w.page !== page) continue;
      const box = s.w.box, v = s.w.v;
      if (box === "#done") { done.v = v; continue; }
      if (v === null || v === undefined) continue;          // restore 回到「沒有修改／不存在」
      if (box[0] === "a") a.push({ f: s.f, v }); else e[box] = v;
    }
    a.sort((x, y) => cmp(x.f, y.f));
    return { e, a: a.map(x => x.v), done: done.v };
  }
  function answers(state, ns) { const o = {}; for (const [, s] of state) if (s.w.page === ns && s.w.v !== null && s.w.v !== undefined) o[s.w.box] = s.w.v; return o; }

  /* ---------- 快照：可由事件重建；分片存放 ---------- */
  function snapEntries(state) { return [...state.values()].map(s => [s.w, s.f.id === s.w.id ? 0 : s.f, s.n]).sort((x, y) => cmp(x[0], y[0])); }
  function stateFromEntries(L) { const st = new Map(); for (const [w, f, n] of L) st.set(keyOf(w), { w, f: f || w, n }); return st; }
  function splitString(s, lim) {   // 依位元組切（不切斷 UTF-16 代理對）
    const out = []; let cur = "", cb = 0;
    for (const ch of s) { const b = bytes(ch); if (cb + b > lim && cur) { out.push(cur); cur = ""; cb = 0; } cur += ch; cb += b; }
    if (cur || !out.length) out.push(cur); return out;
  }

  /* ---------- Store ---------- */
  function createStore(o) {
    const db = o.db, vol = o.vol, ep = o.ep || "e1", acct = o.acct || "", RO = !!o.readonly;
    const now = o.now || (() => Date.now()), limit = o.limit || LIMIT, log = o.log || (() => {});
    if (!/^[A-Za-z0-9_\-.~]+$/.test(vol)) throw new TypeError("卷代號不合格：" + vol);
    let dev = o.dev;                       // 每台＋每分頁一個；只有這台寫 ev-<dev>-*
    if (!RO && !/^[A-Za-z0-9_\-.~]+$/.test(dev || "")) throw new TypeError("裝置代號不合格");
    const S = {
      events: new Map(),                   // id → 事件（全部已知，含別台）
      state: new Map(),
      outbox: [],                          // 這台還沒確定寫上雲端的事件
      cur: null,                           // 這台目前的事件文件 {n, ev:[已確定在文件裡的事件]}
      maxN: -1, seq: 0, lastAt: 0,
      docs: new Map(),                     // 文件 id → 最近讀到的事件數
      ready: false,                        // 已完整讀過一次（才知道自己的文件號），寫入才開放
      rejected: [], heal: 0, writes: 0, uncertain: 0, snapGen: null, snapAt: 0,
      lastStep: [],                        // 復原用：這台的步驟 [{g, keys:[{k, before}]}]
      err: null, flushing: null,
    };
    const W = RO ? null : db;              // 唯讀：沒有寫入端，寫入函式根本叫不到

    function ingest(e, from) {
      const why = checkEvent(e);
      if (why) { S.rejected.push({ from, why, id: e && e.id }); return false; }
      if (S.events.has(e.id)) return false;
      S.events.set(e.id, e); apply(S.state, e);
      if (e.at > S.lastAt) S.lastAt = e.at;   // 混合邏輯時鐘：這台之後的事件一定排在已看到的事件之後（時鐘慢的裝置改了也算數）
      return true;
    }
    function nextAt() { const t = Math.max(now(), S.lastAt + 1); S.lastAt = t; return t; }

    /* 作答、修框：產生事件（本機立刻生效），之後 flush 寫上雲端 */
    function emit(list, g) {
      if (RO) return null;                 // 唯讀：不產生事件
      if (!Array.isArray(list)) list = [list];
      const step = { g: g || null, keys: [] }, out = [];
      for (const x of list) {
        const k = x.page + "|" + x.box, cur = S.state.get(k);
        let v = x.v;
        if (x.op === "del" && v === undefined) v = Object.assign({}, cur && cur.w.v, { del: true });
        const e = { id: dev + "." + pad(++S.seq), at: nextAt(), dev, acct, page: x.page, box: x.box, op: x.op, v };
        if (cur) e.pv = cur.w.id;          // 寫的時候看到的上一筆（判斷兩台同時改同一框）
        if (x.of) e.of = x.of;
        if (g) e.g = g;
        const why = checkEvent(e); if (why) throw new TypeError("事件不合格：" + why);
        step.keys.push({ k, before: cur ? cur.w.v : undefined, beforeId: cur ? cur.w.id : null });
        ingest(e, "local"); S.outbox.push(e); out.push(e);
      }
      if (STATE_OPS.has(list[0].op) && list[0].op !== "restore") S.lastStep.push(step);
      return out;
    }
    /* 復原＝新增 restore 事件（只動這一步碰過的框；不刪紀錄、不整份換回：H1、H3、M5） */
    function undo() {
      if (RO) return null;
      const st = S.lastStep.pop(); if (!st) return [];
      return emit(st.keys.map(({ k, before, beforeId }) => { const i = k.indexOf("|"); return { page: k.slice(0, i), box: k.slice(i + 1), op: "restore", v: before === undefined ? null : before, of: beforeId || "none" }; }), st.g ? st.g + "-undo" : null);
    }

    function body(n, ev) {
      return { fmt: FMT_EV, ep, vol, dev, n, k: "ev-" + dev + "-" + pad(n), at: ev.length ? ev[ev.length - 1].at : 0, cnt: ev.length, data: JSON.stringify(ev) };
    }
    const evPath = n => vol + "/ev-" + dev + "-" + pad(n);

    /* 寫上雲端：只寫自己的文件。寫入結果不明（逾時、斷線）→ 那份文件不再寫，改開新文件重寫這批事件
       （舊文件之後就算晚到，也只會是較新、較完整的內容；重複的事件用 id 去重）→ 已確定的事件不可能被蓋掉 */
    async function flush() {
      if (RO || !W) return { ok: true, ro: true };
      if (!S.ready) return { ok: false, why: "還沒讀完雲端，先不寫" };
      if (S.flushing) return S.flushing;
      const p = (async () => {
        {
          while (S.outbox.length) {
            if (!S.cur) S.cur = { n: ++S.maxN, ev: [] };
            const take = [], base = S.cur.ev;
            let size = bytes(JSON.stringify(body(S.cur.n, base)));
            for (const e of S.outbox) { const b = bytes(JSON.stringify(JSON.stringify(e))) - 1; if (size + b > limit) break; take.push(e); size += b; }   // 事件存在字串裡：以跳脫後長度計
            while (take.length && bytes(JSON.stringify(body(S.cur.n, base.concat(take)))) > limit) take.pop();   // 保險：實際整份再量一次
            if (!take.length) { S.cur = { n: ++S.maxN, ev: [] }; continue; }   // 這份滿了 → 開下一份（分片）
            const all = base.concat(take);
            try { S.writes++; await W.set(evPath(S.cur.n), body(S.cur.n, all)); }
            catch (err) {
              const c = err && err.code;
              if (c === "invalid_argument" || c === "quota_exceeded" || c === "revoked") { S.err = c; return { ok: false, why: c }; }
              S.uncertain++; S.cur = null;      // 結果不明：放棄這份文件，下次開新的
              return { ok: false, why: c || "unavailable", retry: true };
            }
            S.cur.ev = all; S.docs.set("ev-" + dev + "-" + pad(S.cur.n), all.length);
            const ids = new Set(take.map(e => e.id)); S.outbox = S.outbox.filter(e => !ids.has(e.id));
          }
          S.err = null; return { ok: true };
        }
      })();
      S.flushing = p; p.then(() => { if (S.flushing === p) S.flushing = null; }, () => { if (S.flushing === p) S.flushing = null; });   // 同步結束的情況也要清掉
      return p;
    }

    function readDoc(id, d) {
      if (!d) return 0;
      if (!KNOWN.ev.includes(d.fmt)) { S.rejected.push({ from: id, why: "不認識的格式 " + d.fmt }); return 0; }
      if (d.ep !== ep) return 0;               // 另一個 epoch（清空重建前）的事件不算
      let L; try { L = JSON.parse(d.data); } catch (e) { S.rejected.push({ from: id, why: "內容壞了" }); return 0; }
      let added = 0; for (const e of L) if (ingest(e, id)) added++;
      S.docs.set(id, L.length);
      if (!RO && d.dev === dev) {              // 自己的文件：記下號碼；若雲端少了這台已確定的事件（不該發生）→ 補回待寫
        S.maxN = Math.max(S.maxN, d.n);
        for (const e of L) { const m = /\.([0-9a-z]+)$/.exec(e && e.id || ""); if (m) S.seq = Math.max(S.seq, parseInt(m[1], 36)); }   // n7：同一裝置代號重開頁，事件號接著編（不重複）
        if (S.cur && d.n === S.cur.n) { const have = new Set(L.map(e => e.id)), miss = S.cur.ev.filter(e => !have.has(e.id));
          if (miss.length) { S.heal += miss.length; S.cur = null; for (const e of miss) if (!S.outbox.some(x => x.id === e.id)) S.outbox.push(e); } }
      }
      return added;
    }
    /* 完整讀：列出這卷全部文件（分頁），全部事件重新套用（重複的自動略過） */
    async function pullFull() {
      let after = "", n = 0, added = 0;
      for (let g = 0; g < 1000; g++) {
        const page = await db.list(vol, { after, limit: 1000 });
        for (const x of page) { n++; if (x.id.startsWith("ev-")) added += readDoc(x.id, x.data); }
        if (page.length < 1000) break; after = page[page.length - 1].id;
      }
      if (!S.ready) { S.ready = true; }
      return { docs: n, added };
    }
    /* 快速讀：只讀快照之後有寫過的事件文件（at 大於快照時間減時鐘誤差）；之後一定再跑 pullFull 核對 */
    async function pullSince(t) {
      const L = await db.query(vol, { field: "at", op: ">", value: t - SKEW, limit: 1000 });
      let added = 0; for (const x of L) if (x.id.startsWith("ev-")) added += readDoc(x.id, x.data);
      return { docs: L.length, added, full: L.length >= 1000 };
    }

    /* 快照：header <vol>/snap ＋ 分片 <vol>/snap-<A|B>-<i>；只有拿到寫入鎖的那台寫 */
    async function buildSnap() {
      const s = JSON.stringify(snapEntries(S.state));     // 呼叫端保證：此刻待寫清單是空的（快照只含雲端上已有的事件）
      const parts = splitString(s, limit - 2000);
      return { s, parts, sha: await sha256(s) };
    }
    async function acquire(holder, ttlMs) {    // H4：拿鎖出錯一律當「沒拿到」
      try { const r = await W.acquire(vol + "/lock", { holder, ttlMs }); return !!(r && r.acquired); } catch (e) { return false; }
    }
    async function writeSnap() {
      if (RO || !W || !S.ready) return { ok: false, why: RO ? "唯讀" : "未就緒" };
      if (!(await acquire(dev, 30000))) return { ok: false, why: "鎖被別台拿著" };
      try {
        let cur = null; try { const h = await db.get(vol + "/snap"); cur = h.exists ? h.data : null; } catch (e) {}
        if (S.outbox.length || S.flushing) return { ok: false, why: "還有沒存上去的修改，先不寫快照" };   // 快照只能含雲端事件可重建的內容
        const gen = cur && cur.gen === "A" ? "B" : "A", t0 = now(), upto = Object.fromEntries(S.docs), snP = buildSnap(), sn = await snP;
        for (let i = 0; i < sn.parts.length; i++) {
          if (now() - t0 > 10000 && !(await acquire(dev, 30000))) return { ok: false, why: "鎖過期" };
          S.writes++; await W.set(vol + "/snap-" + gen + "-" + i, { fmt: FMT_SNAPP, ep, gen, i, sha: sn.sha, data: sn.parts[i] });
        }
        if (!(await acquire(dev, 30000))) return { ok: false, why: "鎖過期" };
        const at = Math.max(...[...S.events.values()].map(e => e.at), 0);
        S.writes++; await W.set(vol + "/snap", { fmt: FMT_SNAP, ep, vol, gen, parts: sn.parts.length, sha: sn.sha, at, built: now(), by: dev, n: S.events.size, upto: JSON.stringify(upto) });
        const back = await db.get(vol + "/snap");                        // 讀回核對
        return { ok: !!(back.exists && back.data.sha === sn.sha), parts: sn.parts.length, bytes: bytes(sn.s) };
      } catch (e) { return { ok: false, why: (e && e.code) || "error" }; }
      finally { try { await W.acquire(vol + "/lock", { holder: dev, ttlMs: 1000 }); } catch (e) {} }
    }
    async function readSnap() {                // 讀快照；任何不符（格式、片數、校驗碼）→ 不用，改全部重播
      const h = await db.get(vol + "/snap"); if (!h.exists) return { ok: false, why: "沒有快照" };
      const d = h.data; if (!KNOWN.snap.includes(d.fmt)) { S.rejected.push({ from: "snap", why: "不認識的格式 " + d.fmt }); return { ok: false, why: "格式" }; }
      if (d.ep !== ep) return { ok: false, why: "epoch 不同" };
      let s = ""; for (let i = 0; i < d.parts; i++) { const p = await db.get(vol + "/snap-" + d.gen + "-" + i);
        if (!p.exists || p.data.sha !== d.sha || !KNOWN.snapp.includes(p.data.fmt)) return { ok: false, why: "分片不符" }; s += p.data.data; }
      if ((await sha256(s)) !== d.sha) return { ok: false, why: "校驗碼不符" };
      const st = stateFromEntries(JSON.parse(s));
      for (const [, x] of st) { for (const e of [x.w, x.f]) if (!S.events.has(e.id)) { S.events.set(e.id, e); if (e.at > S.lastAt) S.lastAt = e.at; } apply(S.state, x.w); apply(S.state, x.f); const m = S.state.get(keyOf(x.w)); if (m && m.n < x.n) m.n = x.n; }
      S.snapAt = d.at; return { ok: true, at: d.at, n: d.n };
    }
    /* 開卷：先快照＋快照後的事件（馬上能畫），再完整讀一次核對 */
    async function open() {
      let fast = null; try { const r = await readSnap(); if (r.ok) fast = await pullSince(r.at); } catch (e) {}
      const full = await pullFull();
      return { fast, full };
    }

    return {
      get dev() { return dev; }, get readonly() { return RO; }, get ready() { return S.ready; },
      emit, undo, flush, pullFull, pullSince, open, writeSnap, readSnap,
      page: p => pageView(S.state, p), answers: ns => answers(S.state, ns),
      value: (page, box) => { const s = S.state.get(page + "|" + box); return s ? s.w.v : undefined; },
      events: () => [...S.events.values()], state: () => S.state, outbox: () => S.outbox.slice(),
      stats: () => ({ events: S.events.size, outbox: S.outbox.length, writes: S.writes, uncertain: S.uncertain, heal: S.heal, rejected: S.rejected.length, docs: S.docs.size, err: S.err }),
      rejected: () => S.rejected.slice(),
      ingestDoc: (id, d) => readDoc(id, d),          // n7：靜態事件檔（imp/*.json，舊台答案匯入，唯讀基準）
      /* 兩台同時改同一框：同一個 pv（看到同一筆）卻出自不同裝置 → 列給 Jun 看，不自動判 */
      conflicts() {
        const by = new Map(); for (const e of S.events.values()) if (STATE_OPS.has(e.op) && e.pv) { const k = keyOf(e) + "@" + e.pv; (by.get(k) || by.set(k, []).get(k)).push(e); }
        const out = []; for (const [k, L] of by) if (new Set(L.map(e => e.dev)).size > 1) { const s = S.state.get(keyOf(L[0])); out.push({ key: k.split("@")[0], events: L.map(e => e.id), winner: s && s.w.id }); }
        return out;
      },
      /* 收卷匯出：全部事件（依定序）＋快照內容＋校驗碼 */
      async exportAll() { const ev = [...S.events.values()].sort(cmp), s = JSON.stringify(ev), sn = JSON.stringify(snapEntries(S.state));
        return { fmt: "jkt-export/1", vol, ep, events: ev.length, evSha: await sha256(s), snapSha: await sha256(sn), ev: s, snap: sn }; },
      useFreshDev(suffix) { if (RO) return; dev = dev + "-" + suffix; S.cur = null; S.maxN = -1; S.ready = true; },
    };
  }

  const API = { createStore, replay, replaySorted, pageView, answers, apply, cmp, keyOf, checkEvent, sha256, splitString, bytes, snapEntries, stateFromEntries, LIMIT, FMT_EV, FMT_SNAP, STATE_OPS };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.JKT_STORE = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
