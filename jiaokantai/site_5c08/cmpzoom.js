/* 對照圖窗格的縮放與平移（Jun 11/21 22:26：「裡面做可縮放就好」；照 ui-house-rules §14.1）
   - 捏合（Chrome ctrl＋滾輪／Safari gesture／觸控兩指）＝ ⌘／Ctrl＋滾輪：以游標或兩指中點為中心縮放；同一時間只認一個來源
   - 放大後：拖曳（超過 5px 才算）或一般滾輪平移；沒放大時一般滾輪照常捲頁面
   - 「－ 百分比 ＋」：百分比以「符合窗格」為 100%，點百分比回到符合窗格；上限＝原圖 200% */
(function () {
  const S = {};
  const st = v => S[v.dataset.zk] || (S[v.dataset.zk] = { s: 0, x: 0, y: 0, u: false });
  const img = v => v.querySelector("img");
  function fit(v) { const im = img(v); if (!im || !im.naturalWidth || !v.clientWidth || !v.clientHeight) return null;
    const s = Math.min(v.clientWidth / im.naturalWidth, v.clientHeight / im.naturalHeight);
    return { s, x: (v.clientWidth - im.naturalWidth * s) / 2, y: (v.clientHeight - im.naturalHeight * s) / 2 }; }
  function clamp(v, t) { const im = img(v), w = im.naturalWidth * t.s, h = im.naturalHeight * t.s, W = v.clientWidth, H = v.clientHeight;
    t.x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, t.x)); t.y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, t.y)); }
  function label(v, t) { const f = fit(v), b = v.closest(".vcmp"), p = b && b.querySelector(".zp"); if (p && f) { const n = Math.round(t.s / f.s * 100) + "%"; if (p.textContent !== n) p.textContent = n; } }
  function apply(v) { const t = st(v), f = fit(v); if (!f) return; if (!t.u || !t.s) Object.assign(t, f, { u: false }); else clamp(v, t);
    img(v).style.transform = `translate(${t.x}px,${t.y}px) scale(${t.s})`; label(v, t); }
  function zoomAt(v, k, cx, cy) { const t = st(v), f = fit(v); if (!f) return; if (!t.s) Object.assign(t, f);
    const r = v.getBoundingClientRect(); if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
    const px = cx - r.left, py = cy - r.top, ns = Math.max(f.s, Math.min(2, t.s * k));
    t.x = px - (px - t.x) * ns / t.s; t.y = py - (py - t.y) * ns / t.s; t.s = ns; t.u = ns > f.s * 1.001; apply(v); }
  const zoomed = v => { const t = st(v), f = fit(v); return f && t.u && t.s > f.s * 1.001; };
  let src = null, srcT = 0; const take = k => { const n = Date.now(); if (src && src !== k && n - srcT < 300) return false; src = k; srcT = n; return true; };
  document.addEventListener("wheel", e => { const v = e.target.closest && e.target.closest(".zv"); if (!v) return;
    if (e.ctrlKey || e.metaKey) { if (!take("wheel")) { e.preventDefault(); return; } e.preventDefault(); zoomAt(v, Math.exp(-e.deltaY * 0.004), e.clientX, e.clientY); return; }
    if (!zoomed(v)) return;   /* 沒放大：照常捲頁面 */
    e.preventDefault(); const t = st(v); t.x -= e.deltaX; t.y -= e.deltaY; apply(v); }, { passive: false });
  let gv = null, gs = 1;
  document.addEventListener("gesturestart", e => { const v = e.target.closest && e.target.closest(".zv"); if (!v || !take("gesture")) return; e.preventDefault(); gv = v; gs = 1; });
  document.addEventListener("gesturechange", e => { if (!gv || !take("gesture")) return; e.preventDefault(); zoomAt(gv, e.scale / gs, e.clientX, e.clientY); gs = e.scale; });
  document.addEventListener("gestureend", () => { gv = null; });
  const P = new Map(); let dv = null, moved = false, last = null, pinch = null;
  document.addEventListener("pointerdown", e => { const v = e.target.closest && e.target.closest(".zv"); if (!v || e.button > 0) return;
    P.set(e.pointerId, { x: e.clientX, y: e.clientY }); dv = v; moved = false; last = { x: e.clientX, y: e.clientY };
    try { v.setPointerCapture(e.pointerId); } catch (_) {}
    if (P.size === 2) { const [a, b] = [...P.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  document.addEventListener("pointermove", e => { if (!dv || !P.has(e.pointerId)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 2 && pinch) { if (!take("touch")) return; const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt(dv, d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch = d; moved = true; return; }
    const dx = e.clientX - last.x, dy = e.clientY - last.y; if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true; dv.classList.add("drag"); const t = st(dv); if (!t.s) return; t.x += dx; t.y += dy; t.u = t.u || false; last = { x: e.clientX, y: e.clientY }; apply(dv); });
  const up = e => { P.delete(e.pointerId); if (P.size < 2) pinch = null; if (!P.size && dv) { dv.classList.remove("drag"); if (!moved) dv = null; } };
  document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
  document.addEventListener("click", e => { if (dv && moved) { e.stopPropagation(); e.preventDefault(); dv = null; moved = false; return; }
    const b = e.target.closest && e.target.closest("[data-z]"); if (!b) return; const v = b.closest(".vcmp") && b.closest(".vcmp").querySelector(".zv"); if (!v) return;
    e.stopPropagation(); e.preventDefault();
    if (b.dataset.z === "fit") { st(v).u = false; apply(v); } else zoomAt(v, b.dataset.z === "+" ? 1.4 : 1 / 1.4); }, true);
  document.addEventListener("dblclick", e => { const v = e.target.closest && e.target.closest(".zv"); if (!v) return; st(v).u = false; apply(v); });
  function scan() { document.querySelectorAll(".zv").forEach(v => { const im = img(v); if (!im) return;
    if (!v._zi) { v._zi = 1; if (window.ResizeObserver) new ResizeObserver(() => apply(v)).observe(v); }
    if (im.complete && im.naturalWidth) apply(v); else im.addEventListener("load", () => apply(v), { once: true }); }); }
  let mq = 0; new MutationObserver(() => { if (!mq) mq = requestAnimationFrame(() => { mq = 0; scan(); }); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", scan); scan();
})();
