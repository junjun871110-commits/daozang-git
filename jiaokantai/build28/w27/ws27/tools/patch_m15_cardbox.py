# 27.0 m15（Jun 12/01 15:51）：校框卡畫的框和整頁不一樣，以整頁為準。
# 查：兩邊座標同一份（你的框＝eff(p)、Claude 欄＝題目 vb.claude，整頁也是這兩份），只是畫法不同：
#   校框卡＝粗 3px 紅框、無底色（框線一半畫在框外，卡片縮得小，看起來比字大）；整頁＝跟「底色／細框／四角」設定（預設淡色底 .22、無框線）。
# 改：只在 pv14.js 後面加一段，把校框卡（renderCards 呼叫 cropSvg 時帶第 8 個參數 nbr）的框改用整頁同一套樣式：
#   依 P().bstyle 畫 fill（底色 .22、色塊 multiply）／line（1px 細框）／四角（1.5px 角標，長度＝min(w,h)×.28）；鄰頁框＝整頁 nbbx（2px 虛線 .6）。
#   座標原樣（影像原始座標，viewBox 同一套）；欄位意思不變（你的框＝Jun 答案框、Claude 欄＝建議框）；pv18 待決定面板的 cropSvg（7 個參數）不動。
#   rect 仍保留 class jb／jbn（舊測試照數）。不動 index.html、不動資料、不動存檔。
import sys, os
D = sys.argv[1]; f = os.path.join(D, 'pv14.js'); s = open(f, encoding='utf-8').read()
if 'M15CARDBOX' in s: print('m15 已套'); sys.exit()
JS = r'''
/* M15CARDBOX（27.0 m15，Jun 12/01 15:51）：校框卡的框改用整頁同一套樣式（底色／細框／四角跟整頁設定），座標不變 */
(function () {
  if (typeof cropSvg !== "function" || window.__M15CB) return; window.__M15CB = 1;
  const css = document.createElement("style"); css.id = "m15cardbox";
  css.textContent = ".ver3 .csv.m15 .jb{stroke-width:0}.ver3 .csv.m15 g.m15b{mix-blend-mode:multiply}" +
    ".ver3 .csv.m15 .jb.bf{opacity:.22;stroke:none}" +
    ".ver3 .csv.m15 .jb.bl{fill:transparent;stroke-width:1px;vector-effect:non-scaling-stroke;opacity:.9}" +
    ".ver3 .csv.m15 .jb.bch{fill:transparent;stroke:none}.ver3 .csv.m15 path.bcp{fill:none;stroke-width:1.5px;vector-effect:non-scaling-stroke}" +
    ".ver3 .csv.m15 .jb.jbn{fill:none;stroke-width:2px;stroke-dasharray:6 4;opacity:.6;vector-effect:non-scaling-stroke}";
  document.head.appendChild(css);
  const o = cropSvg, E = v => String(v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  window.M15STYLE = () => { const b = (P() || {}).bstyle; return b === "line" || b === "corner" ? b : "fill"; };
  window.M15SHAPE = (b, st) => { const [x, y, w, h] = b, c = KCOL[b[4]] || "#e11d48";   /* 和整頁 renderPages 的 shape() 同一套畫法（不含修框把手） */
    if (st === "fill") return `<rect x="${x}" y="${y}" width="${w}" height="${h}" style="fill:${c}" class="jb bf"/>`;
    if (st === "line") return `<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" class="jb bl"/>`;
    const t = Math.max(4, Math.round(Math.min(w, h) * .28));
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="jb bch"/><path class="bcp" stroke="${c}" d="M${x} ${y + t}V${y}H${x + t}M${x + w - t} ${y}H${x + w}V${y + t}M${x + w} ${y + h - t}V${y + h}H${x + w - t}M${x + t} ${y + h}H${x}V${y + h - t}"/>`; };
  cropSvg = function (p, x, y, w, h, maxw, rects, nbr) {
    if (arguments.length < 8) return o.apply(this, arguments);   /* 只換校框卡；其他呼叫（pv18 待決定面板）照舊 */
    const S = DZI.strip(p), [X, Y, W, H] = DZI.clampRect(S, x, y, w, h), st = M15STYLE();
    return `<svg class="csv m15 s-${st}" viewBox="${X} ${Y} ${W} ${H}" style="max-width:${Math.round(maxw)}px" role="img" aria-label="${E(p.ed)}原圖局部" data-dzw="題卡" data-dzp="${E(p.id)}" data-dzv="${X},${Y},${W},${H}">` + DZI.svgInner(S, [X, Y, W, H]) +
      `<g class="m15b">` + (rects || []).map(b => M15SHAPE(b, st)).join("") + `</g>` +
      (nbr || []).map(b => `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" stroke="${KCOL[b[4]] || "#e11d48"}" class="jb jbn" data-nb="${b[5]}"><title>鄰頁 ${E(b[6] || "")} 的框（在那一頁修）</title></rect>`).join("") + `</svg>`;
  };
})();
'''
open(f, 'w', encoding='utf-8').write(s.rstrip('\n') + '\n' + JS); print('m15 ok')
