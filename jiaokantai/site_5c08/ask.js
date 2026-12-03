/* ask.js v01（2026-11-23，校勘台系統對話；交接第七節 A1）
   校框題要 Jun 改的框：進入修框時，上方提醒條寫「這題要改：＿＿」（讀題目的 ask 欄，沒填用 what），
   要改的框（題目 boxes 欄；沒有就用整題範圍）紅框閃一下；「跳到要改的框」再放大、再閃。 */
(function () {
  if (typeof UI === "undefined" || typeof pgLayout !== "function" || typeof openTask !== "function") return;
  let FL = null;   // { page, rects, until }
  function askRects(t) {
    const R = [];
    (t.cards || []).forEach(c => (c.boxes || []).forEach(b => { if (Array.isArray(b) && b.length >= 4 && b.slice(0, 4).every(x => typeof x === "number")) R.push(b.slice(0, 4)); }));
    if (!R.length && t.rect) R.push(t.rect);
    return R;
  }
  function union(R) { const x = Math.min(...R.map(r => r[0])), y = Math.min(...R.map(r => r[1])), X = Math.max(...R.map(r => r[0] + r[2])), Y = Math.max(...R.map(r => r[1] + r[3])); return [x, y, X - x, Y - y]; }
  function flash(t) { const R = askRects(t); if (!R.length) return; FL = { page: t.page, rects: R, until: Date.now() + 2200 }; }
  function draw(p) {
    const box = document.getElementById("pgbox"); if (!box) return;
    box.querySelectorAll(".askflash").forEach(e => e.remove());
    if (!FL || !p || FL.page !== p.id || Date.now() > FL.until) return;
    const { x0, VW } = VF(p), px = v => (v * 100 / VW).toFixed(4) + "%", py = v => (v * 100 / p.H).toFixed(4) + "%";
    FL.rects.forEach(r => { const d = document.createElement("div"); d.className = "askflash"; d.setAttribute("aria-hidden", "true");
      d.style.cssText = `left:${px(r[0] - x0)};top:${py(r[1])};width:${px(r[2])};height:${py(r[3])}`; box.appendChild(d); });
    setTimeout(() => box.querySelectorAll(".askflash").forEach(e => e.remove()), Math.max(0, FL.until - Date.now()));
  }
  const st = document.createElement("style");
  st.textContent = `.askflash{position:absolute;z-index:30;pointer-events:none;outline:4px solid #e5484d;outline-offset:3px;border-radius:2px;animation:askfl .55s ease-in-out 4}
@keyframes askfl{0%,100%{opacity:1;box-shadow:0 0 0 3px rgba(229,72,77,.35)}50%{opacity:.15;box-shadow:none}}
.mst.askbar b,.askline b{color:var(--danger,#d1242f)}
.askline{flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 10px;margin-bottom:6px;border-radius:6px;background:var(--danger-bg,#fde8e8);font-size:15px}
@media (prefers-reduced-motion:reduce){.askflash{animation:none}}`;
  document.head.appendChild(st);
  const _pgL = pgLayout;
  pgLayout = function (p, keep) { const r = _pgL.apply(this, arguments); try { draw(p); } catch (e) {} return r; };
  const _open = openTask;
  openTask = function (t, from) { flash(t); return _open.apply(this, arguments); };
  UI.act("askJump", () => { const t = P().task && taskById(P().task); if (!t) return; const R = askRects(t); if (!R.length) { UI.toast("這題沒有標要改的框"); return; }
    flash(t); P().focus = union(R); UI.prefChanged(); UI.rerender(null); });
})();
