# 28.0 m20（總監 12/01 22:30〈cbcb驗收改過虛線〉）：校框卡「你的框」欄，改過的框照整頁畫「改過」虛線。
# 根因：整頁用 eff(p).ed[k] 決定畫不畫虛線（.edd／.eddc，9 5、3px、框色），校框卡的「你的框」由 inR(eff(p).boxes) 產生，
#   inR 只留 [x,y,w,h,種類]，ed 旗標在這一層被丟掉，所以 m15 卡欄畫法拿不到「改過」。
# 修在產生的那一層：index.html 產生 MB 時保留 ed（陣列元素加 .ed＝1，不改座標、不改框數）；pv14 的 M15SHAPE 依 b.ed 照整頁 shape() 補虛線：
#   底色＝另加 rect.edd.eddc（stroke＝框色）；細框＝該框本身加 edd（變 3px 9 5 虛線）；四角＝另加 rect.edd.eddc（stroke＝框色，整頁由 g 繼承同色）。
#   只有「你的框」欄有 ed；Claude／程式欄不畫（整頁也只對你的框畫）。不動資料、不動存檔、不動答案。
import sys, os
D = sys.argv[1]
def rep(fn, a, b, mark):
    f = os.path.join(D, fn); s = open(f, encoding='utf-8').read()
    if mark in s: return
    assert s.count(a) == 1, (fn, a[:60], s.count(a)); s = s.replace(a, b); open(f, 'w', encoding='utf-8').write(s)

rep('index.html', 'MB = inR(eff(p).boxes), NBB',
    'MB = (A => { const L = inR(A.boxes), K = A.boxes.map((b, k) => k).filter(k => inR([A.boxes[k]]).length); L.forEach((r, i) => { if (A.ed[K[i]]) r.ed = 1; }); return L; })(eff(p)) /* M20EDD */, NBB',
    'M20EDD */')

f = os.path.join(D, 'pv14.js'); s = open(f, encoding='utf-8').read()
if 'M20EDD' not in s:
    assert 'M15CARDBOX' in s
    s = s.rstrip('\n') + '\n' + r'''
/* M20EDD（28.0 m20，總監 12/01 22:30）：校框卡「你的框」改過的框，照整頁畫改過虛線（條件 eff.ed、9 5、3px、框色） */
(function () {
  if (typeof M15SHAPE !== "function" || window.__M20EDD) return; window.__M20EDD = 1;
  const css = document.createElement("style"); css.id = "m20edd";
  css.textContent = ".ver3 .csv.m15 .edd{stroke-dasharray:9 5;stroke-width:3px!important;vector-effect:non-scaling-stroke}.ver3 .csv.m15 .eddc{fill:none!important;opacity:1;pointer-events:none}";
  document.head.appendChild(css);
  const o = M15SHAPE;
  window.M15SHAPE = (b, st) => { const h = o(b, st); if (!b || !b.ed) return h;
    const [x, y, w, hh] = b, c = KCOL[b[4]] || "#e11d48";
    if (st === "line") return h.replace('class="jb bl"', 'class="jb bl edd"');
    return h + `<rect x="${x}" y="${y}" width="${w}" height="${hh}" class="edd eddc" stroke="${c}"/>`; };
})();
'''
    open(f, 'w', encoding='utf-8').write(s)
print('m20 ok')
