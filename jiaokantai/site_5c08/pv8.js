/* ===== 道藏校勘台 預覽頁 v08（pv8.js v01，2026-11-26；Jun 18:21 逐字重做，版面甲）=====
 * 逐字一次看一卷（跟卷列走）：上面三欄＝宮內廳｜白雲觀｜中華，各欄上面是該本影像（紅框框住這一句、跨頁就把幾頁的裁圖並排），
 * 下面是該本自己的讀法；再下面一欄是定本全文（原書行款／通讀切換）。
 * 對齊單位＝句（中華標點斷句）；三本的字由 build_pv8data.py 用 difflib 以宮內廳為主本對齊（同卷線1 align_234_v01.py 的做法），
 * 程式對齊只是候選：三本不同處標底色，要看圖確認。
 * 資料：PV8D[卷]（pv8_232.js、pv8_233.js、pv8_234.js），每本字＝[頁序,x,y,w,h,字,狀態0定1未確認2不明3不校,記號,行,序]。
 */
(function () {
  if (typeof UI === "undefined") return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const H = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const DATA = window.PV8D || {}, EDS = ["宮內廳", "白雲觀", "中華"];
  const FILT = ["全部", "有差異", "有題", "未確認"];
  const STN = ["定本文字", "未確認", "不明", "第一階段不校字"];
  const PDIM = { "zh": [2106, 2904] };

  /* ---------- 卷資料整理（第一次用到時算一次） ---------- */
  const CACHE = {};
  function prep(vol) {
    if (CACHE[vol]) return CACHE[vol];
    const d = DATA[vol]; if (!d) return null;
    const C = d.C, T = d.T, n = C.length;
    const colOf = {}; EDS.forEach((e, k) => { colOf[e] = new Int32Array(T[e].length).fill(-1); C.forEach((c, i) => { if (c[k] >= 0) colOf[e][c[k]] = i; }); });
    const M = C.map(c => { const t = c.map((x, k) => x >= 0 ? T[EDS[k]][x] : null), ch = t.map(x => x ? x[5] : null);
      const pres = ch.filter(x => x !== null), same = pres.length === 3 && pres.every(x => x === pres[0]);
      const base = t[0] || t[1] || t[2], st = same ? Math.max(...t.map(x => x[6])) : 1;
      const fl = [...new Set(t.filter(Boolean).map(x => x[7]).join(""))].join("");
      return { ch: base[5], st, diff: !same, fl, t }; });
    const sOf = new Int32Array(n); d.S.forEach((s, i) => { for (let j = s[0]; j < s[1]; j++) sOf[j] = i; });
    const R = CACHE[vol] = { d, C, T, M, colOf, sOf, S: d.S };
    return R;
  }
  /* 題目對到字：校字題用各本的框中心找最近的字；校框題用框題的範圍框住的字 */
  function marks(R, vol) {
    const Q = {}, add = (col, q) => (Q[col] = Q[col] || []).push(q);
    const pidx = {}; EDS.forEach(e => { pidx[e] = {}; R.T[e].forEach((t, i) => { const p = R.d.pages[e][t[0]]; (pidx[e][p] = pidx[e][p] || []).push(i); }); });
    const K = D().coll || {}; let nz = 0, nzOk = 0, nk = 0, nkOk = 0;
    const NO = id => (id && window.DZI && DZI.no && DZI.no(id)) || id;   /* M4COLLRNO 27.0：逐字頁名＝檔號；頁表 id 先換檔號再查（gnt-3640-0008 是檔號 3642-0008） */
    (typeof collAll === "function" ? collAll() : []).forEach(c => { if (c.vol !== vol) return; nz++; let hit = false;
      EDS.forEach(e => { const v = (c.v || {})[e]; const vp = v && (v.no || NO(v.p)); if (!v || !v.p || !v.b || !pidx[e][vp]) return;
        const cx = v.b[0] + v.b[2] / 2, cy = v.b[1] + v.b[3] / 2; let best = -1, bd = 1e9;
        pidx[e][vp].forEach(i => { const t = R.T[e][i], dx = t[1] + t[3] / 2 - cx, dy = t[2] + t[4] / 2 - cy, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = i; } });
        if (best >= 0 && Math.sqrt(bd) < Math.max(v.b[2], v.b[3])) { const col = R.colOf[e][best]; if (col >= 0) { add(col, { k: "字", id: c.id, done: !!cok(K[c.id]), e }); hit = true; } } });
      if (hit) nzOk++; });
    const pg2ed = {}; EDS.forEach(e => R.d.pages[e].forEach(p => pg2ed[p] = e));
    TL().forEach(t => { const tp = NO(t.page), e = pg2ed[tp]; if (!e) return; nk++; const r = t.rect; if (!r) return; let hit = false;
      (pidx[e][tp] || []).forEach(i => { const z = R.T[e][i], cx = z[1] + z[3] / 2, cy = z[2] + z[4] / 2;
        if (cx >= r[0] && cx <= r[0] + r[2] && cy >= r[1] && cy <= r[1] + r[3]) { const col = R.colOf[e][i]; if (col >= 0) { add(col, { k: "框", id: t.id, done: !!tDone(t), e }); hit = true; } } });
      if (hit) nkOk++; });
    Object.values(Q).forEach(L => { const seen = new Set(); L.splice(0, L.length, ...L.filter(q => { const k = q.k + q.id; if (seen.has(k)) return false; seen.add(k); return true; })); });
    return { Q, stat: { 校字題: nz, 對到字: nzOk, 校框題: nk, 框到字: nkOk } };
  }
  function sentFlags(R, Q) {
    return R.S.map(s => { let d = 0, q = 0, u = 0; for (let j = s[0]; j < s[1]; j++) { if (R.M[j].diff) d++; if (Q[j]) q++; if (isU(R.M[j])) u++; } return { d, q, u }; });
  }
  const isU = m => m.t.some(x => x && (x[6] === 1 || x[6] === 2));   // 任一本的字是未確認或不明

  /* ---------- 影像 ---------- */
  /* v14：定本的頁 id 是宮內廳的檔號（gnt-檔號）；預覽頁 PAGES 有 10 頁宮內廳的 id 跟檔號不同（例：PAGES 的 gnt-3637-0012 其實是檔號 3639-0012）。
     以前直接用 PG[定本 id]，這幾頁會拿到別頁的圖、拼接與框。改成照檔號找 PAGES 裡真正那一頁；找不到就不用 PAGES。 */
  let NM = null;
  window.PGID = function (id) { if (window.DZI) return DZI.pid(id);   /* IMG-16.0：檔號 → 頁由影像層查（頁說明解析檔號；卷235–240 新頁、r 頁都找得到） */
    if (typeof PG === "undefined" || !/^gnt-/.test(id)) return (typeof PG !== "undefined" && PG[id]) ? id : null;
    const want = id.slice(4), M = window.PV6MAP || {}, nm = x => String((M[x] || {}).name || "").replace(/^宮內廳\s*/, "");
    if (PG[id] && nm(id) === want) return id;
    if (!NM) { NM = {}; Object.keys(PG).forEach(x => { if (/^gnt-/.test(x)) { const n = nm(x); if (!NM[n] || x.slice(4) === n) NM[n] = x; } }); }
    return NM[want] || null; };
  function pageImg(id) {
    if (window.DZI) { const q = DZI.pageNo(id); if (q && q.W) return { src: q.best, full: q.full, W: q.W, H: q.H, pid: q.q5p ? null : q.id }; }   /* IMG-16.0 */
    const pid = window.PGID(id), p = pid ? PG[pid] : null, im = (window.IMGM || {})[pid || "-"];
    if (p && p.src) return { src: im || p.src, W: p.W, H: p.H };
    const q = (window.Q5PS || {})[id], src = AU("img/q5p/" + id + ".jpg");
    if (q) return { src, W: q[0], H: q[1] };
    if (/^gnt/.test(id)) return { src, W: 6600, H: 4664 };
    const ed = id.split("-")[0]; if (PDIM[ed]) return { src, W: PDIM[ed][0], H: PDIM[ed][1], guess: true };
    return { src, W: 0, H: 0 };
  }
  function crop(R, e, s, sel, boxW, boxH) {
    const k = EDS.indexOf(e), I = []; for (let j = s[0]; j < s[1]; j++) { const x = R.C[j][k]; if (x >= 0) I.push([x, j]); }
    if (!I.length) return `<div class="pv8none">這本這一句沒有對應的字（三本對齊的空位）</div>`;
    const byP = new Map(); I.forEach(([x, j]) => { const t = R.T[e][x]; if (!byP.has(t[0])) byP.set(t[0], []); byP.get(t[0]).push([t, j]); });
    const parts = [...byP.entries()].map(([pi, L]) => { const id = R.d.pages[e][pi], im = pageImg(id);
      let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, cs = 0; L.forEach(([t]) => { x0 = Math.min(x0, t[1]); y0 = Math.min(y0, t[2]); x1 = Math.max(x1, t[1] + t[3]); y1 = Math.max(y1, t[2] + t[4]); cs += Math.max(t[3], t[4]); });
      const ch = cs / L.length, pad = Math.round(ch * 0.7), px = Math.round(ch * 1.8); x0 = Math.max(0, x0 - px); y0 = Math.max(0, y0 - pad); x1 = Math.min(im.W || x1 + px, x1 + px); y1 = Math.min(im.H || y1 + pad, y1 + pad);
      return { id, im, L, x0, y0, w: x1 - x0, h: y1 - y0 }; });
    const sumW = parts.reduce((a, p) => a + p.w, 0), maxH = Math.max(...parts.map(p => p.h)), gap = 6 * (parts.length - 1);
    const sz = I.map(([x]) => Math.max(R.T[e][x][3], R.T[e][x][4])).sort((a, b) => a - b), med = sz[sz.length >> 1] || 100;
    const sc = Math.min(1, Math.max(Math.min((boxW - gap) / sumW, boxH / maxH), 26 / med));   // 字至少約 26px 高；放不下就在框裡捲
    // 直排由右往左：第一頁放右邊
    return `<div class="pv8crops" style="height:${Math.round(maxH * sc)}px">` + parts.map(p => {
      const lines = new Map(); p.L.forEach(([t]) => { const key = t[8]; if (!lines.has(key)) lines.set(key, [1e9, 1e9, 0, 0]); const b = lines.get(key); b[0] = Math.min(b[0], t[1]); b[1] = Math.min(b[1], t[2]); b[2] = Math.max(b[2], t[1] + t[3]); b[3] = Math.max(b[3], t[2] + t[4]); });
      const rect = (x, y, w, h, cls, extra = "") => `<i class="${cls}" ${extra} style="left:${((x - p.x0) * sc).toFixed(1)}px;top:${((y - p.y0) * sc).toFixed(1)}px;width:${(w * sc).toFixed(1)}px;height:${(h * sc).toFixed(1)}px"></i>`;
      let o = [...lines.values()].map(b => rect(b[0] - 4, b[1] - 4, b[2] - b[0] + 8, b[3] - b[1] + 8, "pv8line")).join("");
      p.L.forEach(([t, j]) => { o += rect(t[1], t[2], t[3], t[4], "pv8box" + (j === sel ? " on" : ""), `data-a="pv8c" data-c="${j}" data-k="${H(e)}|${t[1]},${t[2]},${t[3]},${t[4]}" title="${H(t[5])}"`); });
      const bg = p.im.W ? `background-image:url('${p.im.src}');background-size:${(p.im.W * sc).toFixed(1)}px ${(p.im.H * sc).toFixed(1)}px;background-position:${(-p.x0 * sc).toFixed(1)}px ${(-p.y0 * sc).toFixed(1)}px` : "";
      return `<div class="pv8crop" data-p="${H(p.id)}" style="width:${(p.w * sc).toFixed(1)}px;height:${(p.h * sc).toFixed(1)}px;${bg}" title="${H(e)} ${H(pname(p.id))}${p.im.guess ? "（原圖尺寸用估計值）" : ""}">${o}</div>`; }).join("") + `</div>`
      + `<div class="pv8pg">${parts.map(p => H(pname(p.id))).reverse().join("　接　")}${parts.length > 1 ? "（跨頁，已並排）" : ""}</div>`;
  }
  const pname = id => { const m = (window.PV6MAP || {})[id]; return m ? m.ed + " " + m.name : id; };

  /* ---------- 字 ---------- */
  function chHTML(m, j, sel, Q, opt) {
    const t = opt && opt.e ? m.t[EDS.indexOf(opt.e)] : null;
    const z = opt && opt.e ? (t ? t[5] : null) : m.ch, st = opt && opt.e ? (t ? t[6] : 0) : (m.diff ? 1 : m.st), fl = opt && opt.e ? (t ? t[7] : "") : m.fl;
    if (z === null) return `<span class="pv8ch gap${m.diff ? " d" : ""}${j === sel ? " on" : ""}" data-a="pv8c" data-c="${j}" title="這本此處沒有字（對齊空位）">＿</span>`;
    const g = z === "不明" ? "□" : /^〔圖內字/.test(z) ? "▢" : z;
    const q = (Q[j] || []).filter(x => !opt || !opt.e || x.e === opt.e);
    const tip = [opt && opt.e ? opt.e : "定本", STN[st] || "", m.diff ? "三本讀法不同：" + m.t.map((x, k) => EDS[k] + (x ? "「" + x[5] + "」" : "（無）")).join("、") : "",
      fl.includes("k") ? "跨縫" : "", fl.includes("o") ? "重疊" : "", fl.includes("c") ? "抄補" : "", fl.includes("n") ? "小注" : "", fl.includes("t") ? "頂撇未確認" : ""].filter(Boolean).join("・");
    let o = `<span class="pv8ch s${st}${m.diff ? " d" : ""}${j === sel ? " on" : ""}${fl.includes("n") ? " n" : ""}${g.length > 1 ? " ids" : ""}" data-a="pv8c" data-c="${j}" title="${H(tip)}">${H(g)}`;
    if (fl.includes("k")) o += `<sup class="pv8fl" aria-label="跨縫">縫</sup>`;
    if (fl.includes("o")) o += `<sup class="pv8fl" aria-label="重疊">疊</sup>`;
    if (fl.includes("c")) o += `<sup class="pv8fl" aria-label="抄補">抄</sup>`;
    o += `</span>`;
    q.forEach(x => { o += `<button type="button" class="pv8q ${x.k === "字" ? "qz" : "qk"} ${x.done ? "done" : "pend"}" data-a="pv8q" data-k="${x.k}" data-id="${H(x.id)}" data-c="${j}" title="${x.k === "字" ? "校字題" : "校框題"} ${H(x.id)}（${x.done ? "已完成" : "待決定"}）：點了去作答，答完回來">${x.k}</button>`; });
    return o;
  }

  /* ---------- 畫面 ---------- */
  function volNow() { const v = P().pvVol; return DATA[v] ? v : null; }
  function state(vol) { const S = P().pv8s = P().pv8s || {}; return S; }
  function curS(R, vol) { const S = state(vol); let s = S[vol] | 0; if (s < 0 || s >= R.S.length) s = 0; return s; }
  function filtList(R, F, f) { return R.S.map((s, i) => i).filter(i => f === "全部" || (f === "有差異" && F[i].d) || (f === "有題" && F[i].q) || (f === "未確認" && F[i].u)); }

  window.renderText = function () {
    const m = UI.$("main"), vol = volNow();
    if (!vol) { const v = P().pvVol || "全部", have = Object.keys(DATA);
      m.innerHTML = `<div class="col pv8empty"><b>${v === "全部" || v === "其他" ? "逐字一次看一卷，請在上面卷列選一卷：" : "此卷定本尚未載入（" + H(v) + "）"}</b>`
        + `<p>${have.map(x => `<button type="button" data-a="pvVol" data-v="${H(x)}">${H(x)}</button>`).join(" ")}</p><p class="tvleg">目前載入：${have.map(x => H(x) + "＝" + H(DATA[x].src)).join("；")}</p></div>`;
      return; }
    const R = prep(vol), mk = marks(R, vol), F = sentFlags(R, mk.Q), f = FILT.includes(P().pv8f) ? P().pv8f : "全部", mode = P().pv8mode === "flow" ? "flow" : "line";
    let s = curS(R, vol); const L = filtList(R, F, f);
    if (L.length && !L.includes(s)) { s = L[0]; state(vol)[vol] = s; }
    const sel = P().pv8sel && P().pv8sel.vol === vol && R.sOf[P().pv8sel.c] === s ? P().pv8sel.c : -1;
    const nU = R.M.filter(isU).length;
    const cnt = { 全部: R.S.length + " 句", 有差異: F.filter(x => x.d).length + " 句", 有題: F.filter(x => x.q).length + " 句", 未確認: nU + " 字" };
    const key = [vol, f, mode, Object.keys(mk.Q).length, JSON.stringify(mk.stat), Object.values(mk.Q).flat().filter(q => q.done).length].join("|");
    let root = m.querySelector("#pv8");
    if (!root || root.dataset.key !== key) {
      m.innerHTML = `<div id="pv8" data-key="${H(key)}">
        <div class="pv8bar" role="toolbar" aria-label="逐字">
          <div class="seg" role="group" aria-label="篩選">${FILT.map(x => `<button type="button" data-a="pv8f" data-v="${x}" aria-pressed="${x === f}">${x === "有差異" ? "有差異的句" : x === "有題" ? "有題的句" : x === "未確認" ? "未確認的字" : "全部"}<small>${cnt[x]}</small></button>`).join("")}</div>
          <span class="pv8nav"><button type="button" class="icon" data-a="pv8go" data-v="-1" aria-label="上一句（↑／K）" title="上一句（↑／K）">↑</button><b class="pv8pos"></b><button type="button" class="icon" data-a="pv8go" data-v="1" aria-label="下一句（↓／J）" title="下一句（↓／J）">↓</button></span>
          <div class="seg" role="group" aria-label="定本排法"><button type="button" data-a="pv8m" data-v="line" aria-pressed="${mode === "line"}" title="照宮內廳的行一行一行排">原書行款</button><button type="button" data-a="pv8m" data-v="flow" aria-pressed="${mode === "flow"}" title="接成段落、照中華標點">通讀</button></div>
          <details class="pv8leg"><summary>說明</summary><p>底色＝三本讀法不同（程式對齊的候選，要看圖確認）；<span class="pv8q qz pend">字</span><span class="pv8q qk pend">框</span>＝有校字題／校框題（橘＝待決定、綠＝已完成），點了去作答、答完回到這裡。定本字色：黑＝定本文字、<span class="s1">橘底線＝未確認</span>、<span class="s2">灰框＝不明</span>、<span class="s3">紫＝第一階段不校字</span>。小字<sup>縫</sup>＝跨縫、<sup>疊</sup>＝重疊、<sup>抄</sup>＝抄補。</p><p>資料：${H(DATA[vol].src)}。三本以宮內廳為主本、程式逐字對齊；句＝中華標點斷句。校字題對到字 ${mk.stat.對到字}／${mk.stat.校字題}、校框題框到字 ${mk.stat.框到字}／${mk.stat.校框題}。</p></details>
        </div>
        <div class="pv8eds">${EDS.map(e => `<section class="pv8ed" data-e="${e}"><h3>${e}<small class="pv8edp"></small></h3><div class="pv8img"></div><div class="pv8txt" lang="zh-Hant"></div></section>`).join("")}</div>
        <section class="pv8def"><h3>定本 <small>${H(vol)}・${f === "全部" ? "全文" : H(cnt[f].replace(/\d+ /, "") === "字" ? "含未確認字的句" : f === "有差異" ? "有差異的句" : "有題的句")}</small></h3><div class="pv8full" tabindex="0" lang="zh-Hant">${fullHTML(R, mk.Q, F, f, mode, L)}</div></section>
      </div>`;
      root = m.querySelector("#pv8");
      const full = root.querySelector(".pv8full"); let tm = 0;
      full.addEventListener("scroll", () => { if (full.__lock) return; clearTimeout(tm); tm = setTimeout(() => { const top = full.getBoundingClientRect().top + 6;
        const el = [...full.querySelectorAll(".pv8s")].find(x => x.getBoundingClientRect().bottom > top); if (!el) return; const i = +el.dataset.s;
        if (i !== curS(R, vol)) { state(vol)[vol] = i; UI.prefChanged(); update(R, vol, mk, F, L, false); } }, 90); }, { passive: true });
      update(R, vol, mk, F, L, true);
    } else update(R, vol, mk, F, L, false);
  };
  function fullHTML(R, Q, F, f, mode, L) {
    const want = new Set(L); let o = "", gap = false;
    R.S.forEach((s, i) => { if (!want.has(i)) { if (!gap) { o += `<span class="pv8gap" aria-hidden="true">⋯</span>`; gap = true; } return; } gap = false;
      o += `<span class="pv8s" data-s="${i}">`;
      let lastLine = null;
      for (let j = s[0]; j < s[1]; j++) { const mm = R.M[j], g = mm.t[0];
        if (mode === "line" && g) { const ln = g[0] + ":" + g[8]; if (lastLine !== null && ln !== lastLine) o += `<br class="pv8br">`; lastLine = ln; }
        o += chHTML(mm, j, -1, Q);
        if (mode === "flow" && R.d.P[j]) o += `<span class="pv8pu">${H(R.d.P[j])}</span>`; }
      o += `</span>`; });
    return o || `<p class="pv8none">這個篩選沒有句</p>`;
  }
  function update(R, vol, mk, F, L, scroll) {
    const root = $("#pv8"); if (!root) return;
    const s = curS(R, vol), S = R.S[s], selC = P().pv8sel && P().pv8sel.vol === vol && R.sOf[P().pv8sel.c] === s ? P().pv8sel.c : -1;
    const li = L.indexOf(s);
    root.querySelector(".pv8pos").textContent = `第 ${s + 1}／${R.S.length} 句` + (L.length !== R.S.length ? `（篩選 ${li + 1}／${L.length}）` : "");
    const wide = innerWidth > 900;
    EDS.forEach(e => { const sec = root.querySelector(`.pv8ed[data-e="${e}"]`), box = sec.querySelector(".pv8img");
      const bw = Math.max(200, box.clientWidth || (wide ? 440 : 340)), bh = wide ? Math.max(160, Math.min(520, innerHeight - 640)) : 240;
      box.style.height = bh + "px"; box.innerHTML = crop(R, e, S, selC, bw, bh);
      const on = box.querySelector(".pv8box.on"); if (on) { const br = box.getBoundingClientRect(), r = on.getBoundingClientRect(); box.scrollTop += (r.top - br.top) - bh / 2; box.scrollLeft += (r.left - br.left) - bw / 2; }
      else { box.scrollTop = 0; box.scrollLeft = box.scrollWidth; }
      const k = EDS.indexOf(e); let t = ""; for (let j = S[0]; j < S[1]; j++) t += chHTML(R.M[j], j, selC, mk.Q, { e });
      if (R.d.P[S[1] - 1] && e === "中華") t += `<span class="pv8pu">${H(R.d.P[S[1] - 1])}</span>`;
      sec.querySelector(".pv8txt").innerHTML = t;
      const pgs = new Set(); for (let j = S[0]; j < S[1]; j++) { const x = R.C[j][k]; if (x >= 0) pgs.add(R.d.pages[e][R.T[e][x][0]]); }
      sec.querySelector(".pv8edp").textContent = [...pgs].map(pname).map(x => x.replace(e + " ", "")).join("、"); });
    const full = root.querySelector(".pv8full");
    full.querySelectorAll(".pv8s.cur").forEach(x => x.classList.remove("cur")); full.querySelectorAll(".pv8ch.on").forEach(x => x.classList.remove("on"));
    const el = full.querySelector(`.pv8s[data-s="${s}"]`); if (el) { el.classList.add("cur"); if (selC >= 0) { const c = el.querySelector(`.pv8ch[data-c="${selC}"]`); if (c) c.classList.add("on"); }
      if (scroll) { full.__lock = true; full.scrollTop = el.offsetTop - full.offsetTop - 6; setTimeout(() => full.__lock = false, 250); } }
  }
  function go(step) { const vol = volNow(); if (!vol) return; const R = prep(vol), mk = marks(R, vol), F = sentFlags(R, mk.Q), f = FILT.includes(P().pv8f) ? P().pv8f : "全部", L = filtList(R, F, f);
    const s = curS(R, vol), i = L.indexOf(s), n = i < 0 ? 0 : i + step;
    if (n < 0) { UI.toast("已是第一句"); return; } if (n >= L.length) { UI.toast("已是最後一句"); return; }
    state(vol)[vol] = L[n]; P().pv8sel = null; UI.prefChanged(); update(R, vol, mk, F, L, true); }
  UI.act("pv8go", el => go(+el.dataset.v));
  UI.act("pv8f", el => { P().pv8f = el.dataset.v; UI.prefChanged(); UI.rerender(null); });
  UI.act("pv8m", el => { P().pv8mode = el.dataset.v; UI.prefChanged(); UI.rerender(null); });
  UI.act("pv8c", el => { const vol = volNow(); if (!vol) return; const R = prep(vol), c = +el.dataset.c, s = R.sOf[c], mk = marks(R, vol), F = sentFlags(R, mk.Q), f = P().pv8f || "全部", L = filtList(R, F, f);
    const moved = s !== curS(R, vol); state(vol)[vol] = s; P().pv8sel = { vol, c }; UI.prefChanged(); update(R, vol, mk, F, L, moved || !!el.closest(".pv8eds")); });
  UI.act("pv8q", el => { const vol = volNow(), id = el.dataset.id, k = el.dataset.k, c = +el.dataset.c, R = prep(vol);
    P().pv8Ret = { vol, s: R.sOf[c], c, id, k }; P().pv8sel = { vol, c };
    P().view = "cards";
    if (k === "字") { P().catf = "字"; P().ccur = id; if (typeof collNav === "function" && !collNav().some(x => x.id === id)) P().jf2 = "all"; }
    else { P().catf = "框"; P().curT = id; if (!visibleTasks().some(x => x.id === id)) P().jf2 = "all"; }
    UI.prefChanged(); UI.rerender(null); UI.toast("去作答：答完會自動回到逐字第 " + (R.sOf[c] + 1) + " 句"); });
  function back() { const r = P().pv8Ret; if (!r) return; P().view = "text"; P().pvVol = r.vol; state(r.vol)[r.vol] = r.s; P().pv8sel = { vol: r.vol, c: r.c }; P().pv8Ret = null; UI.prefChanged(); UI.rerender(null);
    setTimeout(() => { const vol = volNow(); if (!vol) return; const R = prep(vol), mk = marks(R, vol), F = sentFlags(R, mk.Q); update(R, vol, mk, F, filtList(R, F, P().pv8f || "全部"), true); }, 60); }
  UI.act("pv8back", back);
  // 答完回原處：在跳過去的那題按了作答鈕，就回逐字
  document.addEventListener("click", e => { const r = P().pv8Ret; if (!r || (P().view || "cards") !== "cards") return;
    const b = e.target.closest && e.target.closest('[data-a="okVer"],[data-a="pickVer"],[data-a="taskUnknown"],[data-a="taskMore"],[data-a="cok"],[data-a="cnext"],[data-a="taskDone"]'); if (!b || b.disabled) return;
    const cur = r.k === "字" ? P().ccur : P().curT; if (cur !== r.id) return;
    setTimeout(back, 260); }, true);
  // 回逐字鈕（在題目畫面）
  function retBtn() { const r = P().pv8Ret, show = !!r && (P().view || "cards") === "cards"; let b = $("#pv8ret");
    if (!show) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "pv8ret"; b.dataset.a = "pv8back"; document.body.append(b); }
    b.textContent = "↩ 回逐字（" + r.vol + " 第 " + (r.s + 1) + " 句）"; }
  // 鍵盤：逐字裡 ↓／J 下一句、↑／K 上一句
  document.addEventListener("keydown", e => { if ((P().view || "cards") !== "text" || !volNow()) return; const t = e.target;
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || $("dialog[open]") || (t && t.closest && t.closest("input,textarea,select,[contenteditable]"))) return;
    const k = e.key; if (k === "ArrowDown" || k === "j" || k === "J") { e.preventDefault(); e.stopImmediatePropagation(); go(1); }
    else if (k === "ArrowUp" || k === "k" || k === "K") { e.preventDefault(); e.stopImmediatePropagation(); go(-1); } }, true);
  let q = false; const after = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { retBtn(); } catch (e) { console.warn("[pv8]", e); } }); };
  new MutationObserver(after).observe(document.getElementById("main"), { childList: true });
  let rt = 0; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if ((P().view || "cards") === "text") { const r = $("#pv8"); if (r) r.dataset.key = ""; UI.rerender(null); } }, 200); });
  window.__PV8 = { prep, marks, sentFlags, pageImg, DATA, isU };
})();
