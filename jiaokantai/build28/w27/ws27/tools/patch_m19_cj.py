# 27.0 m19（總監 12/01 21:50〈待確認口徑對齊511〉，Jun 選甲）：待確認改成 511 題口徑
#  1. Claude 一致（判匡判字 36.0 json cj＝「一致」363＋「一致（自動答案）」262＝625 題）：還沒確認的不列入待確認，另成一類「Claude 一致」；已確認的照舊算已確認。
#  2. 答後標需重看 165 題中，判匡判字 v02 逐題判定「不用重看」的 107 題：拿掉需重看標記（答案不動），按過確認的就算已確認。
#  3. 判準：待確認＋Claude 一致＋已確認＝全部；逐題（校框以卡、校字以題）和判匡判字 json 對，待確認 511（校字 415、校框 96）。
#  用法：patch_m19_cj.py <站台資料夾>；名單在 /home/claude/w27/m19_ids.json（由 json 產生，見交接）
#  動到核心：index.html 的 rvOf 與 __RVS 各加一行「名單內就不算需重看」→ 影響對照表判大改，全套。
import sys, os, json
D = sys.argv[1]
J = json.load(open('/home/claude/w27/m19_ids.json', encoding='utf-8'))
def rep(fn, a, b, mark):
    f = os.path.join(D, fn); s = open(f, encoding='utf-8').read()
    if mark in s: return
    assert s.count(a) == 1, (fn, a[:60], s.count(a)); s = s.replace(a, b); open(f, 'w', encoding='utf-8').write(s)

# 1. 不用重看 107 題：rvOf（校框 decided 用）、__RVS（校字 cok 用）跳過
rep('index.html', 'const rvOf = (id, c) => { const a = c && c.rv',
    'const rvOf = (id, c) => { if (window.__M19OK && __M19OK.has(id)) return null; /* M19OK */ const a = c && c.rv', 'M19OK */ const a')
rep('index.html', 'const chk = (id, r) => { const o = K[id];',
    'const chk = (id, r) => { if (window.__M19OK && __M19OK.has(id)) return; /* M19OK */ const o = K[id];', 'M19OK */ const o')
# 2. 狀態鈕加「Claude 一致」
rep('pv8bar.js', '[["all", "全部"], ["todo", "待確認"], ["done", "已確認"], ["rv", "需重看"]];',
    '[["all", "全部"], ["todo", "待確認"], ["cj", "Claude 判定一致"], ["done", "已確認"], ["rv", "需重看"]];   /* M19CJ */', 'M19CJ')
rep('pv8bar.js', 'k === "todo" ? "沒答、只存草稿沒按確認、或確認後又標了需重看" :',
    'k === "todo" ? "沒答、只存草稿沒按確認、或確認後又標了需重看（不含 Claude 一致）" : k === "cj" ? "Claude 看圖讀法和三本一致、只有自動答案的題；你選甲：不用看，要看再點" :', 'k === "cj" ?')
# 3. m18 的分卷計數：Claude 一致另計，不算待確認
rep('pv18.js', 'const put = (R, x) => { R.全部++; if (!x) { R.已確認++; return; }',
    'const put = (R, x) => { R.全部++; if (!x) { R.已確認++; return; } if (x.cj) { R.cj = (R.cj || 0) + 1; return; } /* M19CJ */', 'M19CJ */')
rep('pv18.js', 'function catT(t) { let k = null, why = null;',
    'function catT(t) { if (window.__M19 && __M19.tCJ(t)) return { k: "cj", cj: 1 }; let k = null, why = null;', '__M19.tCJ(t)) return')
rep('pv18.js', 'function catC(c) { const o = (D().coll || {})[c.id]; if (cok(o)) return null;',
    'function catC(c) { const o = (D().coll || {})[c.id]; if (cok(o)) return null; if (window.__M19 && __M19.CJ.has(c.id)) return { k: "cj", cj: 1 };', '__M19.CJ.has(c.id)) return')

# 4. 清單上方摘要（pv5 fixJsum）：分出 Claude 判定一致，已確認＝全部−待確認−一致
rep('pv5.js', 'const td = T.filter(t => !tDone(t)).length,', 'const M19 = window.__M19, tc = M19 ? T.filter(t => M19.tCJ(t)).length : 0, td = T.filter(t => !tDone(t) && !(M19 && M19.tCJ(t))).length,   /* M19CJ */', 'M19CJ */')
rep('pv5.js', 'let nA = T.length, nT = td, ex = "";', 'let nA = T.length, nT = td, ex = "", nC = tc;', 'nC = tc;')
rep('pv5.js', 'zt = __VOLTODO(v).字.length;', 'zt = __VOLTODO(v).字.length; nC += window.__M19 ? Z.filter(c => __M19.cjC(c)).length : 0;', 'nC += window.__M19')
rep('pv5.js', '・待確認 ${nT}・已確認 ${nA - nT}`;', '・待確認 ${nT}${nC ? `・Claude 判定一致 ${nC}` : ""}・已確認 ${nA - nT - nC}`;', '・Claude 判定一致 ${nC}` : ""}・已確認 ${nA - nT - nC}`;')
rep('pv5.js', '・待確認 <b>${nT}</b>・已確認 <b>${nA - nT}</b>`; }', '・待確認 <b>${nT}</b>${nC ? `・Claude 判定一致 <b>${nC}</b>` : ""}・已確認 <b>${nA - nT - nC}</b>`; }', '判定一致 <b>${nC}</b>')
# 5. 題型「全部」看 Claude 判定一致：清單只列校框，空白時說明校字有幾題
rep('pv18.js', 'if (!e || (P().catf || "全部") !== "全部" || (P().jf2 || "all") !== "todo" || e.dataset.m18) return;',
    'if (!e || (P().catf || "全部") !== "全部" || !/^(todo|cj)$/.test(P().jf2 || "all") || e.dataset.m18) return; if (P().jf2 === "cj") { const v = P().pvVol || "全部", n = collNavRaw().length; if (!n) return; e.dataset.m18 = "1"; e.textContent = `${v === "全部" ? "" : v}校框沒有 Claude 判定一致的題；校字有 ${n} 題（題型點「校字」）`; return; } /* M19CJ */', 'cj") { const v = P().pvVol')

f = os.path.join(D, 'pv18.js'); t = open(f, encoding='utf-8').read()
if 'M19CJ 27.0' not in t:
    t += '''
/* M19CJ 27.0（總監 12/01 21:50，Jun 選甲）：Claude 一致不列入待確認；不用重看 107 題拿掉需重看。名單＝判匡判字 36.0 json（cj 625、不用重看 107） */
window.__M19OK = new Set(%s);
(function () { if (typeof UI === "undefined" || typeof TL !== "function") return;
  const CJ = new Set(%s);
  /* v02：262 張「只有自動答案」的校框卡在台上是 decided（jdg note「自動・…」）→ 原本算已確認；改算 Claude 判定一致。
     卡：Jun 答過（非自動）＝已確認；名單內且（沒答或只有自動答案）＝一致；名單外沒答＝待確認。題（多卡）：有待確認卡＝待確認；否則有一致卡＝一致；其餘已確認 */
  const auto = d => !!(d && /^自動/.test(String(d.note || "")));
  const cjCard = id => { if (!CJ.has(id)) return false; const d = decided(id); return !d || auto(d); };
  const tCJ = t => { let n = 0; for (const c of t.cards) { const d = decided(c.id); if (cjCard(c.id)) { n++; continue; } if (!d) return false; } return n > 0; };
  const cjC = c => CJ.has(c.id) && !cok((D().coll || {})[c.id]);
  window.__M19 = { CJ, tCJ, cjC, cjCard };
  const swap = (k, fn) => { const S = P(), o = S.jf2; S.jf2 = k; try { return fn(); } finally { S.jf2 = o; } };
  const oVT = window.visibleTasks; window.visibleTasks = function () { const f = P().jf2 || "all";
    if (f === "cj") { const s = new Set(swap("all", () => oVT.apply(this, arguments)).concat(swap("done", () => oVT.apply(this, arguments))).map(t => t.id)); return TL().filter(t => s.has(t.id) && tCJ(t)); }
    const L = oVT.apply(this, arguments); return f === "todo" || f === "done" ? L.filter(t => !tCJ(t)) : L; };
  const oCN = window.collNavRaw; window.collNavRaw = function () { const f = P().jf2 || "all", K = D().coll || {};
    if (f === "cj") return swap("all", () => oCN.apply(this, arguments)).filter(c => CJ.has(c.id) && !cok(K[c.id]));
    const L = oCN.apply(this, arguments); return f === "todo" ? L.filter(c => !CJ.has(c.id)) : L; };
  const oVTD = window.__VOLTODO; if (oVTD) window.__VOLTODO = function (v) { const r = oVTD.apply(this, arguments); return { 框: r.框.filter(t => !tCJ(t)), 字: r.字.filter(c => !CJ.has(c.id)) }; };
  try { UI.rerender(null); } catch (e) {}
})();
''' % (json.dumps(J['ok'], ensure_ascii=False), json.dumps(J['cj'], ensure_ascii=False))
    open(f, 'w', encoding='utf-8').write(t)
print('m19 ok')
