# 27.0 m16（Jun 16:13「校字卡白雲觀影像特別慢」，小改）：只動校字卡（comp4.js）的影像載入順序與重複利用；不換圖、不動座標、畫法（drawStrip）不動。
# 原因（量過，見 w27/分身5_白雲觀影像_v01.md）：校字卡每欄一開就同時要「本頁＋左右鄰頁」整頁圖（白雲觀一檔半葉，每欄 3 張），
#   三本 9 張同時搶頻寬，本頁那張（看得到字的）要等鄰頁一起分頻寬；白雲觀 224 頁（宮內廳 130、中華 43），換頁最頻繁；
#   同一張圖當「鄰頁」和當「本頁」各開一個 Image（各自解碼）；校字沒有預載下一題。
# 改：
#   1. 同一網址只開一個 Image（本頁、鄰頁、字樣切圖共用），不重複下載、不重複解碼；
#   2. 先載三本的本頁圖＋畫面看得到的鄰頁段，看不到的鄰頁段等本頁圖都到了（或 2.5 秒）才載（低優先）；
#   3. 本頁圖都到了以後，預載下一題（清單下一題、下一個待確認題）三本的圖（低優先、同時 2 張；換題時沒開始的取消）。
import sys, os
D = sys.argv[1]; f = os.path.join(D, 'comp4.js'); s = open(f, encoding='utf-8').read()
if 'M16BYG' in s: print('m16 已套'); sys.exit()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80])
    s = s.replace(a, b)

# 共用載圖器：放在 PAGE 宣告前（同一個 IIFE 範圍）
rep('const PAGE = {};', r'''const PAGE = {};
  /* M16BYG：同網址一個 Image（本頁、鄰頁、切圖共用）；pri＝fetchPriority */
  const IMU = new Map();
  function M16img(u, pri) { let im = IMU.get(u); if (im) { return im; }
    im = new Image(); im.decoding = "async"; try { im.fetchPriority = pri || "auto"; } catch (_) {}
    im.onload = () => { im.__m16ok = 1; drawAll(); };   /* 和原本一樣：一到就重畫（同一個 Image 共用，解碼過的不再解碼） */
    im.onerror = () => { im.__m16err = 1; drawAll(); };   /* 失敗：和原本一樣不重試（只讓「本頁圖都到了」的判斷不被卡住） */
    im.src = u; IMU.set(u, im); return im; }
  const M16has = u => IMU.has(u);
  /* 看不到的鄰頁段：先記著，等三本本頁圖都到了才載 */
  const M16def = new Set(); let M16t = 0;
  function M16defer(u) { M16def.add(u); if (!M16t) M16t = setTimeout(M16flush, 2500); }
  function M16flush() { clearTimeout(M16t); M16t = 0; const L = [...M16def]; M16def.clear(); L.forEach(u => M16img(u, "low")); }
  /* 預載下一題：同時 2 張、低優先；換題時沒開始的取消 */
  let M16q = [], M16run = 0, M16cur = "";
  function M16pump() { while (M16run < 2 && M16q.length) { const u = M16q.shift(); if (IMU.has(u)) continue; M16run++; const im = M16img(u, "low"); const done = () => { M16run--; M16pump(); };
      if (im.complete) done(); else { im.addEventListener("load", done, { once: true }); im.addEventListener("error", done, { once: true }); } } }
  function M16urls(cid) { const M = (window.COLLIMG || {})[cid] || {}, own = [], nb = [], AUf = window.AU || String;
    Object.keys(M).forEach(e => { const m = M[e]; if (!m) return; try { own.push(ownSrc(m[9])); if (m[3] > 0 && m[4] > 0) own.push(AUf("img/q5c/c" + m[0] + ".jpg"));
      const S = dzS(m); if (S) S.segs.forEach(sg => { if (sg.k !== "C" && sg.src) nb.push(AUf(sg.src)); }); else nbs(m).forEach(o => { if (o.u) nb.push(AUf(o.u)); }); } catch (_) {} });
    return own.concat(nb); }
  function M16next(cur) { try { if (typeof collNav !== "function") return []; const L = collNav(), i = L.findIndex(c => c.id === cur); if (i < 0) return [];
      const K = (typeof D === "function" && D().coll) || {}, ok = o => typeof cok === "function" ? cok(o) : !!(o && o.v);
      const a = L[i + 1], b = L.slice(i + 1).concat(L.slice(0, i)).find(c => c.id !== cur && !ok(K[c.id]));
      return [a, b].filter(Boolean).map(c => c.id).filter((x, j, A) => A.indexOf(x) === j); } catch (_) { return []; } }
  function M16pre(cur) { if (M16cur === cur) return; M16cur = cur; M16q = []; M16next(cur).forEach(id => M16urls(id).forEach(u => { if (!IMU.has(u) && !M16q.includes(u)) M16q.push(u); })); M16pump(); }
  /* 三本本頁圖都到了（或失敗）→ 載看不到的鄰頁段、預載下一題 */
  function M16gate() { const cvs = [...document.querySelectorAll("canvas.cpcv")]; if (!cvs.length) return; let all = true, cur = "";
    cvs.forEach(cv => { const m = meta(cv); if (!m) return; cur = cur || cv.dataset.ci; const u = ownSrc(m[9]), im = IMU.get(u); if (im && !(im.complete && im.naturalWidth) && !im.__m16err) all = false; });
    if (!all) return; if (M16def.size) M16flush(); if (cur) M16pre(cur); }''')

rep('function sheet(n) { if (!SHEET[n]) { const im = new Image(); im.onload = drawAll; im.src = (window.AU || String)("img/q5c/c" + n + ".jpg"); SHEET[n] = im; } return SHEET[n]; }',
    'function sheet(n) { if (!SHEET[n]) SHEET[n] = M16img((window.AU || String)("img/q5c/c" + n + ".jpg"), "high"); return SHEET[n]; }   /* M16BYG */')
rep('function pageImg(p) { if (!PAGE[p]) { const im = new Image(); im.onload = drawAll; im.src = ownSrc(p); PAGE[p] = im; } return PAGE[p]; }',
    'function pageImg(p) { if (!PAGE[p]) PAGE[p] = M16img(ownSrc(p), "high"); return PAGE[p]; }   /* M16BYG：同網址共用 */')
rep('function nbImg(o) { if (!o.u) return pageImg(o.id); if (!NIMG[o.u]) { const im = new Image(); im.onload = drawAll; im.src = (window.AU || String)(o.u); NIMG[o.u] = im; } return NIMG[o.u]; }',
    'function nbImg(o, later) { if (!o.u) return pageImg(o.id); const u = (window.AU || String)(o.u); if (later && !IMU.has(u)) { M16defer(u); return NOIMG; } return M16img(u, "auto"); }   /* M16BYG：later＝這段現在看不到，等本頁圖到了再載 */')
rep('const C = S22.segs[0], own = pageImg(m[9]); DZI.drawStrip(g, S22, v, src => src === C.src ? own : nbImg({ u: src }), m[14]);',
    'const C = S22.segs[0], own = pageImg(m[9]), seen = new Set(S22.segs.filter(sg => sg.k !== "C" && sg.b > sg.a && v.x + sg.a * v.s < W && v.x + sg.b * v.s > 0).map(sg => sg.src));   /* M16BYG：畫面看得到的鄰頁段先載 */\n      DZI.drawStrip(g, S22, v, src => src === C.src ? own : nbImg({ u: src }, !seen.has(src)), m[14]);')
rep('function drawAll() { document.querySelectorAll("canvas.cpcv").forEach(draw); }',
    'function drawAll() { document.querySelectorAll("canvas.cpcv").forEach(draw); M16gate(); }   /* M16BYG */')
s += '\n/* M16BYG 27.0：校字卡影像載入（同網址共用、本頁先載、看不到的鄰頁後載、預載下一題） */\n'
open(f, 'w', encoding='utf-8').write(s); print('m16 ok')
