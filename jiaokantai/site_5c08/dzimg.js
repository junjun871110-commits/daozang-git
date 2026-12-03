/* dzimg.js — 全系統「影像層」（校勘台系統 14.0 第一步；16.0 擴充：檔號頁表、拼接接縫 B1、各畫面共用；修改清單〇之二、A3、B1、B2）
   1. DZI.page(id)：頁 id → { id, W, H, full（原圖）, mid（≤2600 縮小圖）}；畫面不各自找圖。
   2. DZI.load(src)：所有載圖都經這裡——同時最多 4 張、單張 25 秒逾時、失敗自動重試 3 次（0.5／2／6 秒），仍失敗記進 DZI.fail 與 localStorage dz:imgfail。
      （舊做法：清單小圖一張一張排隊等，前面一張大圖卡住或失敗，後面全部永遠空白；失敗的結果還被快取，不會再試。）
   3. DZI.crop(page, box, w, h)：題目周圍的小圖。第一次從縮小圖裁、存成小 JPEG 進瀏覽器 Cache Storage（dz-th-v1），
      之後同一台開頁直接用小檔，不再載整頁圖。
   4. 座標一律以原圖像素為準（page.W×H）；縮圖只換倍率。 */
(function () {
  "use strict";
  if (window.DZI) return;
  const MAXP = 4, TMO = 25000, BACK = [500, 2000, 6000];
  const cache = new Map(); let run = 0; const wait = [];
  const fail = new Map();
  function noteFail(src, why) { fail.set(src, why); try { const k = "dz:imgfail", o = JSON.parse(localStorage.getItem(k) || "{}"); o[src.slice(-60)] = [why, Date.now()]; localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} }
  function once(src) { return new Promise((ok, no) => { const im = new Image(); im.decoding = "async"; let t = setTimeout(() => { im.src = ""; no(new Error("逾時")); }, TMO);
      im.onload = () => { clearTimeout(t); (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => ok(im)); };
      im.onerror = () => { clearTimeout(t); no(new Error("載入失敗")); }; im.src = src; }); }
  function slot() { return new Promise(r => { if (run < MAXP) { run++; r(); } else wait.push(r); }); }
  function free() { const n = wait.shift(); if (n) n(); else run--; }
  async function load0(src) { let err; for (let i = 0; i <= BACK.length; i++) { await slot(); try { const im = await once(src); free(); fail.delete(src); return im; } catch (e) { free(); err = e; if (i < BACK.length) await new Promise(r => setTimeout(r, BACK[i])); } }
    noteFail(src, String(err && err.message || err)); throw err; }
  function load(src) { let p = cache.get(src); if (p) return p; p = load0(src); cache.set(src, p); p.catch(() => cache.delete(src)); return p; }   // 失敗不快取：下次再要就重試
  const AUf = p => (window.AU ? window.AU(p) : p);
  /* ---------- 16.0：頁 id 一律用檔號 ----------
     校勘台 PAGES 有幾頁宮內廳的頁 id 是舊「帖號」制（例 PAGES 的 gnt-3637-0012＝檔號 3639-0012；檔號 3637-0012 那頁的 id 是 gnt-3637-0012r）。
     檔號一律從頁說明（原始 full）解析（nbauto.js 的 NB_FKEY），不看 id、不看 label（label 在舊頁是帖號）。
     DZI.no(頁)：頁 → 檔號 id；DZI.byNo(檔號 id)：檔號 → PAGES 那一頁；DZI.pid(id)：定本／逐字用的檔號 id → PAGES id（取代 PGID 的 PV6MAP 名稱查法，卷235–240 新頁也找得到）。 */
  const isG = id => /^gnt-/.test(String(id || ""));
  const pad4 = n => String(n).padStart(4, "0");
  function pgObj(id) { if (id && typeof id === "object") return id; try { if (typeof PG !== "undefined" && PG[id]) return PG[id]; } catch (e) {} return (window.PAGES || []).find(p => p.id === id) || null; }
  function noOf(p) { p = pgObj(p); if (!p) return null; if (!isG(p.id)) return p.id.replace(/r$/, "");   /* D20IMG：白雲觀、中華等的 r 頁和舊頁同號 */
    let k = null; try { const q = p.full0 !== undefined ? Object.assign({}, p, { full: p.full0 }) : p; k = window.NB_FKEY && (NB_FKEY(q) || NB_FKEY(p)); } catch (e) {}
    if (k && k.ed === "gnt") return "gnt-" + k.s.slice(3) + "-" + pad4(k.n);
    return p.id.replace(/r$/, ""); }
  let NOIX = null, NOn = -1;
  function noIx() { const L = window.PAGES || []; if (NOIX && NOn === L.length) return NOIX; NOIX = new Map(); NOn = L.length;
    const G = (window.PV15PG || {}).pages || {}, isDup = q => !!(G[q.id] && G[q.id].dup);
    L.forEach(p => { const n = noOf(p); if (!n) return; const o = NOIX.get(n);
      /* D20IMG：①不是複本（PV15PG dup）的優先 ②宮內廳 id＝檔號優先、其次 r 頁 ③其他本 r 頁（新）優先 */
      const rank = q => (isDup(q) ? 0 : 4) + (isG(q.id) ? (q.id === n ? 2 : q.id === n + "r" ? 1 : 0) : (q.id === n + "r" ? 2 : q.id === n ? 1 : 0));
      if (!o || rank(p) > rank(o)) NOIX.set(n, p); }); return NOIX; }
  function byNo(no) { if (!no) return null; if (typeof no === "object") return no; const p = noIx().get(String(no).replace(/r$/, "")); if (p) return p;
    const q = pgObj(no); return q && noOf(q) === String(no).replace(/r$/, "") ? q : null; }
  function pid(id) { if (!id) return null; if (!isG(id)) { const p = pgObj(id); return p ? p.id : null; } const p = byNo(id); return p ? p.id : null; }
  /* 頁表沒有、只有校字整頁圖（img/q5p，Q5PS 有寬高）的頁：一樣由影像層給圖，座標同一套（原圖像素） */
  function q5(no) { const q = (window.Q5PS || {})[no]; if (!q) return null; const u = AUf("img/q5p/" + no + ".jpg"); return { id: no, no, W: q[0], H: q[1], full: u, mid: u, best: u, q5p: true }; }
  /* DZI.page(頁物件｜PAGES id｜檔號 id)：{ id, no, W, H, full（原圖）, mid（≤2600 縮小圖）, best（畫面用） } */
  function page(id) { let p = pgObj(id); if (!p && typeof id === "string") p = byNo(id);
    if (!p) return typeof id === "string" ? q5(id) : null;
    const mid = (window.IMGM || {})[p.id], orig = ((window.PV4MAP || {}).orig || {})[p.id];   // 原寸：宮內廳有 6600 寬原寸素材的用原寸素材（pv4map），其他用整頁原圖
    return { id: p.id, no: noOf(p), W: p.W, H: p.H, full: orig || p.src, mid: mid ? AUf(mid) : null, best: mid ? AUf(mid) : p.src, p }; }
  /* 檔號 id → 影像（頁表有就用頁表那一頁，沒有就用校字整頁圖 q5p） */
  function pageNo(no) { const p = byNo(no); return p ? page(p) : q5(no); }
  /* 拼接表的鄰頁 → 頁（找原寸圖用）：id 欄、說明裡的檔號、說明開頭的頁 id */
  function nbPage(n) { if (!n) return null; if (n.id) { const q = pgObj(n.id) || byNo(n.id); if (q) return q; } const t = String(n.note || "");
    let m = /檔號\s*(\d{4})-(\d{4})/.exec(t); if (m) { const q = byNo("gnt-" + m[1] + "-" + m[2]); if (q) return q; }
    m = /^((?:byg|hfl|gnt|zh|sj)-[\w-]+?)（/.exec(t); if (m) return pgObj(m[1]); return null; }
  /* ---------- 16.0 B1：拼接與接縫只在這裡算（整頁、題卡、逐字三本、定本圖、校字卡、原寸都呼叫） ----------
     規則：1. 宮內廳相鄰兩張翻拍約重疊 900px，重疊段一律只算前一張（手冊三之4 第5條）：本張只畫到「上一張的原點」（右鄰 R.x），下一張畫到本張原點 0。
           不論位移來自 SEAM16（原圖比對）、nbx4 或 SEAMX 推算，都用同一規則（以前 nbauto 推算的頁照 cut＝整張，重疊段兩張都畫）。
           2. 其他本：照拼接表的 cut（白雲觀、涵芬樓邊對邊；涵芬樓去白邊）。
           3. 接縫一律一條藍色虛線、不上字（「約略對齊」等說明只放滑過提示）。 */
  function nbOf(p) { try { return ((window.NB || {})[p.id]) || {}; } catch (e) { return {}; } }
  /* 字串一律當檔號 id（定本、逐字、校字卡用檔號）；頁物件照用（整頁、題卡傳頁物件） */
  const pg2 = x => (x && typeof x === "object") ? x : byNo(x);
  /* D20IMG：宮內廳接縫是折線（Jun 11/28 18:01–18:13「每行取完整那張、切線只放行間空白」；交接 v10 第九節）。
     NB[頁].R／L 的 poly＝切線（本頁座標的點列，由上到下）；R 邊：本頁顯示切線左邊、右鄰顯示右邊；L 邊：本頁顯示切線右邊、左鄰顯示左邊。
     field＝鄰頁的局部位移（傾斜），鄰頁分帶畫、框也照同一套換算。沒有 poly 的邊照舊（直線）。 */
  const BIG = 1e5;
  function pxAt(poly, y) { if (!poly || !poly.length) return null; if (y <= poly[0][1]) return poly[0][0]; for (let i = 1; i < poly.length; i++) { const a = poly[i - 1], b = poly[i]; if (y <= b[1]) return b[1] === a[1] ? b[0] : a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return poly[poly.length - 1][0]; }
  function medX(poly, H) { if (!poly) return null; const xs = []; for (let y = H * .2; y <= H * .8; y += H / 40) xs.push(pxAt(poly, y)); xs.sort((a, b) => a - b); return Math.round(xs[xs.length >> 1]); }
  function seam(p, k) { p = pg2(p); if (!p) return 0; const n = nbOf(p)[k]; if (!n) return k === "L" ? 0 : p.W;
    if (n.poly) return medX(n.poly, p.H);
    if (isG(p.id) && n.x != null) { if (k === "R") return n.x > 0 && n.x < p.W ? n.x : p.W; return 0; }
    if (n.seam != null) return n.seam; if (n.cut != null) return n.cut; return k === "L" ? 0 : p.W; }
  const ext = poly => [[poly[0][0], -BIG]].concat(poly, [[poly[poly.length - 1][0], BIG]]);
  /* 本頁自己顯示的區域（多邊形，本頁座標）：左界＝L 邊（折線或直線）、右界＝R 邊 */
  function region(p, nb, sL, sR) { const R = nb.R && nb.R.poly ? ext(nb.R.poly) : [[sR, -BIG], [sR, BIG]], L = nb.L && nb.L.poly ? ext(nb.L.poly) : [[sL, -BIG], [sL, BIG]];
    return R.concat(L.slice().reverse()); }
  function inPoly(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  /* 鄰頁分帶：field [[本頁列, dx, dy, 相關]] → [{y0, y1, dx, dy}] */
  function bands(f) { if (!f || !f.length) return null; const out = []; for (let i = 0; i < f.length; i++) { const y0 = i ? (f[i - 1][0] + f[i][0]) / 2 : -BIG, y1 = i < f.length - 1 ? (f[i][0] + f[i + 1][0]) / 2 : BIG; out.push({ y0, y1, dx: f[i][1], dy: f[i][2] }); } return out; }
  function fieldAt(f, y) { if (!f || !f.length) return [0, 0]; if (y <= f[0][0]) return [f[0][1], f[0][2]]; for (let i = 1; i < f.length; i++) if (y <= f[i][0]) { const t = (y - f[i - 1][0]) / (f[i][0] - f[i - 1][0]); return [f[i - 1][1] + t * (f[i][1] - f[i - 1][1]), f[i - 1][2] + t * (f[i][2] - f[i - 1][2])]; } const z = f[f.length - 1]; return [z[1], z[2]]; }
  function strip(p0) { const p = pg2(p0); if (!p) return null; const nb = nbOf(p), pg = page(p);
    const sL = nb.L ? seam(p, "L") : 0, sR = nb.R ? seam(p, "R") : p.W;
    const polyR = nb.R && nb.R.poly, polyL = nb.L && nb.L.poly;
    const segs = [{ k: "C", id: p.id, src: pg.best, full: pg.full, x: 0, y: 0, w: p.W, h: p.H, a: polyL ? Math.min(...polyL.map(q => q[0])) : sL, b: polyR ? Math.max(...polyR.map(q => q[0])) : sR, clip: (polyR || polyL) ? region(p, nb, sL, sR) : null }];
    if (nb.L) { const L = nb.L, a = L.x, b = polyL ? Math.max(...polyL.map(q => q[0])) : sL; segs.push({ k: "L", id: L.id || null, src: AUf(L.srcM || L.src), full: (nbPage(L) ? page(nbPage(L)).full : AUf(L.src || L.srcM)), pid: (nbPage(L) || {}).id || null, x: L.x, y: L.y || 0, w: L.w, h: L.h, a, b, note: L.note || "", approx: !!L.approx,
      clip: polyL ? [[a, -BIG]].concat(ext(polyL), [[a, BIG]]) : null, bands: bands(L.field), field: L.field || null, cs: !!(polyL && L.field) }); }
    if (nb.R) { const R = nb.R, a = polyR ? Math.min(...polyR.map(q => q[0])) : sR, b = R.x + R.w; segs.push({ k: "R", id: R.id || null, src: AUf(R.srcM || R.src), full: (nbPage(R) ? page(nbPage(R)).full : AUf(R.src || R.srcM)), pid: (nbPage(R) || {}).id || null, x: R.x, y: R.y || 0, w: R.w, h: R.h, a, b, note: R.note || "", approx: !!R.approx,
      clip: polyR ? ext(polyR).concat([[b, BIG], [b, -BIG]]) : null, bands: bands(R.field), field: R.field || null }); }
    const x0 = nb.L ? Math.min(nb.L.x, 0) : 0, x1 = nb.R ? Math.max(nb.R.x + nb.R.w, p.W) : p.W;
    return { id: p.id, no: noOf(p), W: p.W, H: p.H, x0, x1, VW: x1 - x0, sL, sR, nb, segs, seams: [].concat(nb.L ? [{ k: "L", x: sL, poly: polyL || null, approx: !!nb.L.approx, note: nb.L.note || "" }] : [], nb.R ? [{ k: "R", x: sR, poly: polyR || null, approx: !!nb.R.approx, note: nb.R.note || "" }] : []) }; }
  /* 一點（本頁座標）由哪一段顯示：C／L／R */
  function segAt(S, x, y) { for (const sg of S.segs) { if (sg.k === "C") continue; if (sg.clip ? inPoly(sg.clip, x, y) : (x >= sg.a && x < sg.b)) return sg; } return S.segs[0]; }
  /* 本頁自己可見的那一段 [a, b]（本頁像素）：檔號 id 或頁物件皆可；不在頁表、只有 q5p 的頁＝整張 */
  function cut(id) { const p = pg2(id); if (p) { const S = strip(p); return [S.sL, S.sR]; } const q = q5(id); return [0, q ? q.W : 0]; }
  /* 這個框是不是落在「歸前一張」的重疊段（宮內廳）：框中心在本頁右接縫以右 → 前一張已有同一處，這裡不再算（定本、逐字、搜尋不重複） */
  function dup(id, b) { const p = pg2(id); if (!p || !isG(p.id) || !b) return false; const nb = nbOf(p); if (!nb.R) return false;
    if (nb.R.poly) { const cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2; return cx >= pxAt(nb.R.poly, cy); }   /* D20IMG：折線右邊（由右鄰那張顯示）才算重複 */
    const sR = seam(p, "R"); return sR < p.W && b[0] + b[2] / 2 >= sR; }
  /* 下一頁（讀序在後、接在左邊）的原點在本頁座標的位置：拼接表 L；沒有就邊對邊 */
  function off(a, b) { const A = pg2(a), B = pg2(b); if (A) { const n = nbOf(A).L; if (n && n.x != null && (!B || !n.id || n.id === B.id || isG(A.id))) return [n.x, n.y || 0]; }
    if (B) { const n = nbOf(B).R; if (n && n.x != null) return [-n.x, -(n.y || 0)]; }
    const ca = cut(a), cb = cut(b); return [(ca[0] || 0) - (cb[1] || 0), 0]; }
  /* SVG 片段：rect＝[x,y,w,h]（本頁像素）的拼接影像＋接縫（藍虛線、不上字）；題卡、整頁共用。opt.full：原寸圖 */
  let CPN = 0;
  const ptsOf = P => P.map(q => Math.round(q[0]) + "," + Math.round(Math.max(-BIG, Math.min(BIG, q[1])))).join(" ");
  function svgInner(S, rect, opt) { opt = opt || {}; const [X, Y, W, H] = rect, u = sg => opt.full ? sg.full : sg.src;
    let h = ""; S.segs.slice().sort((a, b) => (a.k === "C") - (b.k === "C")).forEach(sg => { if (sg.b <= X || sg.a >= X + W || sg.b <= sg.a) return;
      const op = sg.k === "C" ? "" : ` opacity="${opt.nbOp == null ? .55 : opt.nbOp}"`, tt = sg.k === "C" ? "" : `<title>${String(sg.note || "鄰頁").replace(/[<&]/g, "")}</title>`;
      if (!sg.clip) { const a = Math.max(sg.a, X), b = Math.min(sg.b, X + W);
        h += `<svg x="${a}" y="${sg.y}" width="${b - a}" height="${sg.h}" viewBox="${a - sg.x} 0 ${b - a} ${sg.h}" overflow="hidden" data-dzseg="${sg.k}"><image href="${u(sg)}" x="0" y="0" width="${sg.w}" height="${sg.h}" preserveAspectRatio="none"${op}>${tt}</image></svg>`; return; }
      const id = "dzc" + (++CPN); h += `<g data-dzseg="${sg.k}">`;
      const B = sg.bands || [{ y0: -BIG, y1: BIG, dx: 0, dy: 0 }];
      B.forEach((bd, i) => { const y0 = Math.max(bd.y0, Y - 10), y1 = Math.min(bd.y1, Y + H + 10); if (y1 <= y0) return; const bid = id + "b" + i, P = clipY(sg.cs ? sg.clip.map(q => [q[0] + bd.dx, q[1] + bd.dy]) : sg.clip, Math.floor(y0), Math.ceil(y1) + 1);   /* cs：左鄰（下一張）照傾斜分帶，切線跟著那一帶移（切線在下一張的空白） */
        if (P.length < 3) return; h += `<clipPath id="${bid}"><polygon points="${ptsOf(P)}"/></clipPath><image href="${u(sg)}" x="${sg.x + bd.dx}" y="${sg.y + bd.dy}" width="${sg.w}" height="${sg.h}" preserveAspectRatio="none" clip-path="url(#${bid})"${op}>${tt}</image>`; });
      h += `</g>`; });
    S.seams.forEach(z => { if (z.poly) { const P = z.poly.filter(q => q[1] >= Y - 50 && q[1] <= Y + H + 50); if (P.length > 1 && P.some(q => q[0] > X && q[0] < X + W)) h += `<polyline points="${ptsOf(P)}" class="seam" fill="none" data-dzseam="${z.k}"><title>接縫：每行取完整那一張，切線走行間空白</title></polyline>`; return; }
      if (z.x > X && z.x < X + W) h += `<line x1="${z.x}" y1="${Y}" x2="${z.x}" y2="${Y + H}" class="seam" data-dzseam="${z.k}"><title>${z.approx ? "接縫（約略對齊，程式推算）" : "接縫"}</title></line>`; });
    return h; }
  /* D20IMG：整頁用 <img>＋CSS clip-path 畫段落：一段（或一帶）一張圖，clip 換成該張圖自己的百分比座標 */
  function clipY(P, y0, y1) { const cl = (Q, keep, yy) => { const o = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], ia = keep(a[1]), ib = keep(b[1]);
        if (ia) o.push(a); if (ia !== ib) { const t = (yy - a[1]) / (b[1] - a[1]); o.push([a[0] + t * (b[0] - a[0]), yy]); } } return o; };
    return cl(cl(P, y => y >= y0, y0), y => y <= y1, y1); }
  function pieces(sg) { const out = [], B = sg.bands || [{ y0: -BIG, y1: BIG, dx: 0, dy: 0 }];
    B.forEach(bd => { const X = sg.x + bd.dx, Y = sg.y + bd.dy; let P;
      if (sg.clip) P = clipY(sg.cs ? sg.clip.map(q => [q[0] + bd.dx, q[1] + bd.dy]) : sg.clip, Math.max(bd.y0, Y - 10), Math.min(bd.y1, Y + sg.h + 10)); else P = [[sg.a, Math.max(bd.y0, Y)], [sg.b, Math.max(bd.y0, Y)], [sg.b, Math.min(bd.y1, Y + sg.h)], [sg.a, Math.min(bd.y1, Y + sg.h)]];
      if (!P || P.length < 3) return;
      out.push({ x: X, y: Y, w: sg.w, h: sg.h, clip: "polygon(" + P.map(q => ((q[0] - X) * 100 / sg.w).toFixed(3) + "% " + ((q[1] - Y) * 100 / sg.h).toFixed(3) + "%").join(",") + ")" }); });
    return out; }
  /* 題卡用的局部圖：rect 先夾在拼接範圍內（不超出有圖的地方） */
  function clampRect(S, x, y, w, h) { const X = Math.max(S.x0, x), Y = Math.max(0, y), W = Math.min(x + w, S.x1) - X, H = Math.min(y + h, S.H) - Y; return [X, Y, Math.max(1, W), Math.max(1, H)]; }
  /* 畫布版（校字卡）：v＝{x, y, s}（本頁原點在畫布的位置、倍率）；imgOf(src) 回 Image 或 null */
  function drawStrip(g, S, v, imgOf, H0) { const Hh = H0 || S.H;
    S.segs.slice().sort((a, b) => (a.k === "C") - (b.k === "C")).forEach(sg => { if (sg.b <= sg.a) return; const q = imgOf(sg.src);
      const B = sg.bands || [{ y0: -BIG, y1: BIG, dx: 0, dy: 0 }];
      B.forEach(bd => { const X = v.x + (sg.x + bd.dx) * v.s, Y = v.y + (sg.y + bd.dy) * v.s;
        g.save(); g.beginPath();
        if (sg.clip) { (sg.cs ? sg.clip.map(q => [q[0] + bd.dx, q[1] + bd.dy]) : sg.clip).forEach((pt, i) => { const px = v.x + pt[0] * v.s, py = v.y + Math.max(-BIG, Math.min(BIG, pt[1])) * v.s; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); }
        else g.rect(v.x + sg.a * v.s, -1e5, (sg.b - sg.a) * v.s, 2e5);
        g.clip(); if (sg.bands) { g.beginPath(); g.rect(-1e5, v.y + Math.max(-1e4, bd.y0) * v.s, 2e5, (Math.min(1e4, bd.y1) - Math.max(-1e4, bd.y0)) * v.s + 1); g.clip(); }
        if (q && q.complete && q.naturalWidth) g.drawImage(q, 0, 0, q.naturalWidth, q.naturalHeight, X, Y, sg.w * v.s, sg.h * v.s); else { g.fillStyle = "#fff"; g.fillRect(X, Y, sg.w * v.s, sg.h * v.s); } g.restore(); }); });
    g.save(); g.setLineDash([12, 8]); g.strokeStyle = "#2563eb"; g.lineWidth = 2; S.seams.forEach(z => { g.beginPath();
      if (z.poly) { z.poly.forEach((pt, i) => { const px = v.x + pt[0] * v.s, py = v.y + pt[1] * v.s; i ? g.lineTo(px, py) : g.moveTo(px, py); }); }
      else { const x = v.x + z.x * v.s; g.moveTo(x, v.y); g.lineTo(x, v.y + Hh * v.s); } g.stroke(); }); g.restore(); }
  /* 量測用紀錄：各畫面畫圖時記下「頁、本頁原點在畫面上的位置、倍率」，自動測試照這個把畫面座標換回原圖像素 */
  const REG = [];
  function note(where, el, info) { try { if (el && el.dataset) { el.dataset.dzw = where; el.dataset.dzp = info.id; } REG.push(Object.assign({ where, t: Date.now() }, info)); if (REG.length > 400) REG.splice(0, REG.length - 400); } catch (e) {} }
  /* 小圖：同一題周圍 1.8 倍範圍（和舊畫法一樣），紅框標題目那一格 */
  const ST = { hit: 0, miss: 0 };
  let CS = null; const csOpen = () => CS || (CS = ("caches" in window ? caches.open("dz-th-v2").catch(() => null) : Promise.resolve(null)));
  async function crop(pg, b, w, h, dpr) {
    const key = "https://dzth.local/" + encodeURIComponent(pg.id) + "/" + b.slice(0, 4).map(Math.round).join(",") + "/" + w + "x" + h + "@" + dpr;
    const C = await csOpen();
    if (C) { try { const r = await C.match(key); if (r) { const bl = await r.blob(); ST.hit++; return await createImageBitmap(bl); } } catch (e) {} }
    ST.miss++;
    /* 16.0：小圖也照拼接畫（跨縫的框看得到另一半；重疊段只畫前一張），和題卡、整頁同一套 */
    const S = strip(pg.p || pg.id); const [x, y, bw, bh] = b, cs = Math.max(bw, bh) * 1.8, s = Math.min(w, h) / cs, cx = x + bw / 2, cy = y + bh / 2, x0 = cx - w / 2 / s, y0 = cy - h / 2 / s;
    const need = S ? S.segs.filter(sg => sg.b > x0 && sg.a < x0 + w / s && sg.b > sg.a) : [];   /* D20IMG：有折線的段 a/b 是外框，多畫的部分 drawStrip 會照多邊形裁掉 */
    const ims = new Map(); await Promise.all((need.length ? need.map(sg => sg.src) : [pg.best]).map(u => load(u).then(im => ims.set(u, im))));
    const cv = document.createElement("canvas"); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const g = cv.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (S) drawStrip(g, Object.assign({}, S, { segs: need }), { x: -x0 * s, y: -y0 * s, s }, u => ims.get(u)); else { const im = ims.get(pg.best); g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, -x0 * s, -y0 * s, pg.W * s, pg.H * s); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.strokeStyle = "#e11d48"; g.lineWidth = 1.5 * dpr; g.strokeRect((x - x0) * s * dpr, (y - y0) * s * dpr, bw * s * dpr, bh * s * dpr);
    if (C) { try { const bl = await new Promise(r => cv.toBlob(r, "image/jpeg", .82)); if (bl) C.put(key, new Response(bl, { headers: { "content-type": "image/jpeg" } })); } catch (e) {} }
    return cv;
  }

  /* REF-17.0：校字卡對照圖（refimg 欄，或 why 裡「對照圖：說明 /_blob/…；…」） */
  function refList(c) { if (!c) return []; if (Array.isArray(c.refimg) && c.refimg.length) return c.refimg.filter(r => r && r.u).map(r => ({ t: String(r.t || ""), u: String(r.u) }));
    const m = /對照圖[：:]([\s\S]*)$/.exec(String(c.why || "")) || /對照圖[：:]([\s\S]*)$/.exec(String(c.whyx || "")); if (!m) return [];   /* E20REF：白話化後對照圖在 whyx */
    return m[1].split(/[；;\n]/).map(x => x.trim()).map(x => { const u = /(\/_blob\/[0-9a-f]{16,64})/.exec(x); return u ? { t: x.replace(u[1], "").trim(), u: u[1] } : null; }).filter(Boolean); }
  const rEsc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  function refHTML(c) { const L = refList(c); if (!L.length) return "";
    return `<div class="dzref" role="group" aria-label="對照圖"><b>對照圖（${L.length}）</b><span class="dzrefl">` + L.map((r, i) => `<button type="button" class="dzrefb" data-dzref="${i}" title="${rEsc(r.t)}（點一下放大，再點縮回）"><img loading="lazy" decoding="async" src="${rEsc(r.u)}" alt="${rEsc(r.t)}" onerror="this.closest('.dzrefb').classList.add('bad')"><span>${rEsc(r.t)}</span></button>`).join("") + `</span></div>`; }
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".dzrefb"); if (!b) return; e.preventDefault(); b.classList.toggle("big"); }, true);
  if (!document.getElementById("dzrefcss")) { const st = document.createElement("style"); st.id = "dzrefcss"; st.textContent = `.dzref{margin:8px 0;padding:6px 8px;border:1px solid var(--line,#d1d5db);border-radius:8px}.dzref>b{display:block;font-size:12px;margin-bottom:4px}.dzrefl{display:flex;flex-wrap:wrap;gap:8px}.dzrefb{display:flex;flex-direction:column;align-items:center;gap:2px;max-width:170px;padding:4px;border:1px solid var(--line,#d1d5db);border-radius:6px;background:transparent;color:inherit;cursor:zoom-in;font:inherit}.dzrefb img{height:120px;max-width:160px;object-fit:contain;background:#fff}.dzrefb span{font-size:11px;line-height:1.3;text-align:center}.dzrefb.big{max-width:100%;flex-basis:100%;cursor:zoom-out}.dzrefb.big img{height:auto;max-height:80vh;max-width:100%}.dzrefb.bad img{display:none}.dzrefb.bad span::before{content:"（圖載入失敗）";display:block;color:#b91c1c}`; document.head.append(st); }
  /* P19CARD：鄰頁拼進來那一段的框（題卡、整頁共用同一份）。
     p＝本頁；rect＝[x,y,w,h]（本頁像素，null＝整條）；own＝本頁已畫的框（重疊 IoU≥0.5 的鄰頁框不重複畫）。
     鄰頁框來源＝eff(鄰頁)（Jun 修過的優先，和整頁修框同一份）；換算：本頁 x＝seg.x＋鄰頁 x×(seg.w／鄰頁 W)，y 同理；
     只取框中心落在該段實際顯示範圍 [a, b) 內的。回 [[x,y,w,h,種類名,段 k,鄰頁 id]] */
  function iou4(a, b) { const x0 = Math.max(a[0], b[0]), y0 = Math.max(a[1], b[1]), x1 = Math.min(a[0] + a[2], b[0] + b[2]), y1 = Math.min(a[1] + a[3], b[1] + b[3]);
    const I = Math.max(0, x1 - x0) * Math.max(0, y1 - y0), U = a[2] * a[3] + b[2] * b[3] - I; return U > 0 ? I / U : 0; }
  function nbBoxes(p0, rect, own) { const p = pg2(p0); if (!p || typeof window.eff !== "function") return []; const S = strip(p), out = [], K = typeof KINDS !== "undefined" ? KINDS : (window.KINDS || []);   /* KINDS 是 index.html 的全域 const（不在 window 上） */
    const O = (own || []).filter(b => b && b.length >= 4);
    S.segs.forEach(sg => { if (sg.k === "C" || !(sg.b > sg.a)) return; const q = sg.pid && pgObj(sg.pid); if (!q || !q.W || !q.H) return;
      const sx = sg.w / q.W, sy = sg.h / q.H; let B; try { B = window.eff(q).boxes || []; } catch (e) { return; }
      B.forEach(b => { let r = [sg.x + b[0] * sx, sg.y + b[1] * sy, b[2] * sx, b[3] * sy]; if (sg.field) { const d = fieldAt(sg.field, r[1] + r[3] / 2); r = [r[0] + d[0], r[1] + d[1], r[2], r[3]]; }
        const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
        const inSeg = sg.clip ? inPoly(sg.clip, cx, cy) : (cx >= sg.a && cx < sg.b);
        /* D20IMG：鄰頁的框落在「改由本頁這張顯示」的地方（折線換了邊）——本頁沒有同一字的框時照樣畫出來（框仍屬鄰頁、答案不動） */
        const inOwn = !inSeg && sg.clip && S.segs[0].clip && inPoly(S.segs[0].clip, cx, cy) && cx > -1 && cx < p.W + 1;
        if (!inSeg && !inOwn) return;
        if (rect && !(r[0] < rect[0] + rect[2] && r[0] + r[2] > rect[0] && r[1] < rect[1] + rect[3] && r[1] + r[3] > rect[1])) return;
        if (O.some(o => iou4(o, r) >= .5)) return;
        out.push([Math.round(r[0]), Math.round(r[1]), Math.round(r[2]), Math.round(r[3]), typeof b[4] === "number" ? K[b[4]] : b[4], inOwn ? "C" : sg.k, q.id]); }); });
    return out; }
  window.DZI = { v: "20.0", region, segAt, inPoly, pxAt, fieldAt, pieces, clipY, nbBoxes, refList, refHTML, ST, page, load, crop, fail, failList: () => [...fail.entries()], no: noOf, byNo, pid, pageNo, nbPage, strip, seam, cut, dup, off, svgInner, clampRect, drawStrip, note, REG };
})();
