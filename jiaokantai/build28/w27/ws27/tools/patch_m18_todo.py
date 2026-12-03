# 27.0 m18（Jun 12/01 17:04–17:09 經總監）：清單只分「待確認／已確認」兩類，數字一致
#  待確認＝(a) 沒有作答紀錄、(b) 有作答沒按確認（草稿／未確認）、(c) 標了需重看且 rv.at 晚於最後一次作答；其餘＝已確認。每題只屬一類。
#  只改分類與顯示：不新增按鈕、不動答題／存檔流程、不寫答案。
#  1. pv18.js 追加 M18TODO：
#     - collNavRaw 再包一層：「已確認」＝確認過且沒有新 rv（原本另扣「是符轉校框還沒修完」fuPend，那批題兩類都不在 → 待確認＋已確認≠全部）。
#     - window.__M18：逐題分類 a／b／c（c 再分「宮內廳切法或頁表改變」與其他、rv 沒寫原因），卷列滑過顯示全部題數用。
#     - 開站時清單狀態預設「待確認」（每個分頁只設一次，Jun 之後自己切照留）。
#     - 校字清單上方舊篩選鈕（index.html 內 cflt）的「已確認」數字照新判準改寫（只改數字，不改按鈕）。
#  2. pv8bar.js：狀態鈕字樣「待決定→待確認」「已完成→已確認」；卷鈕滑過：待確認 N／全部 M。
#     題型「全部」的待確認／已確認／全部數字＝校框＋校字（原本只算校框 → 截圖「待確認 0」的原因之一）。
#  3. pv4.js：卷列（藏起來的舊列，數字來源）title 同上。
import sys, os
D = sys.argv[1]
def rep(fn, a, b, mark):
    f = os.path.join(D, fn); s = open(f, encoding='utf-8').read()
    if mark in s: return
    assert s.count(a) == 1, (fn, a[:60], s.count(a)); s = s.replace(a, b); open(f, 'w', encoding='utf-8').write(s)

rep('pv8bar.js', 'const CST = [["all", "全部"], ["todo", "待決定"], ["done", "已完成"], ["rv", "需重看"]];',
    'const CST = [["all", "全部"], ["todo", "待確認"], ["done", "已確認"], ["rv", "需重看"]];   /* M18TODO：待確認＝沒答、沒按確認、或答後標需重看；其餘＝已確認 */', 'M18TODO')
rep('pv8bar.js', '"待決定（校框＋校字）" + (vc[x] || 0)',
    '"待確認 " + (vc[x] || 0) + "／全部 " + (window.__M18 ? __M18.all(x) : "?") + "（校框＋校字）"', '"待確認 " + (vc[x]')
rep('pv8bar.js', 'k === "rv" ? "題目或圖改過、你之前答的要再看一次（答案還在）" : ""',
    'k === "rv" ? "題目或圖改過、你之前答的要再看一次（答案還在）" : k === "todo" ? "沒答、只存草稿沒按確認、或確認後又標了需重看" : k === "done" ? "按過確認、之後沒有新的需重看" : ""', 'k === "todo" ? "沒答')
# 題型「全部」的狀態數字＝校框＋校字（原本只算校框：本卷校框都確認後顯示「待確認 0」，校字的 a、c 題沒算進去）
rep('pv8bar.js', 'try { return (S.catf || "全部") === "字" ? collNav().length : visibleTasks().length; } finally',
    'try { const c0 = S.catf || "全部"; if (c0 === "字") return collNav().length; let n = visibleTasks().length; if (c0 === "全部" && (S.edf || "全部") === "全部" && (S.pv10K || "全部") === "全部") { S.catf = "字"; n += collNavRaw().length; } return n; } finally', 'if (c0 === "全部"')
rep('pv4.js', '；待決定 ${n[v]}（校框＋校字）">',
    '；待確認 ${n[v]}／全部 ${window.__M18 ? __M18.all(v) : "?"}（校框＋校字）">', '；待確認 ${n[v]}')

# 清單上方摘要列（pv5 fixJsum）：字樣改待確認／已確認；題型「全部」（本＝全部）時把校字一起算，和狀態鈕數字相同
rep('pv5.js', '''    const txt = `${cond ? cond + "：" : ""}共 ${T.length} 題・待決定 ${td}・已完成 ${T.length - td}`;
    if (j.textContent !== txt) j.innerHTML = `${cond ? cond + "：" : ""}共 <b>${T.length}</b> 題・待決定 <b>${td}</b>・已完成 <b>${T.length - td}</b>`; }''',
    '''    let nA = T.length, nT = td, ex = "";   /* M18TODO：題型「全部」＝校框＋校字 */
    if ((P().catf || "全部") === "全部" && (P().edf || "全部") === "全部" && window.__VOLTODO && typeof collAll === "function") { const v = P().pvVol || "全部", Z = collAll().filter(c => v === "全部" || (window.__PV4 && __PV4.volOfColl ? (__PV4.volOfColl(c) === v || (v === "其他" && !/^卷23[2-9]$|^卷240$/.test(__PV4.volOfColl(c)))) : true)), zt = __VOLTODO(v).字.length; ex = `（校框 ${nA}、校字 ${Z.length}）`; nA += Z.length; nT += zt; }
    const txt = `${cond ? cond + "：" : ""}共 ${nA} 題${ex}・待確認 ${nT}・已確認 ${nA - nT}`;
    if (j.textContent !== txt) j.innerHTML = `${cond ? cond + "：" : ""}共 <b>${nA}</b> 題${ex}・待確認 <b>${nT}</b>・已確認 <b>${nA - nT}</b>`; }''', 'M18TODO：題型「全部」＝校框＋校字')

f = os.path.join(D, 'pv18.js'); t = open(f, encoding='utf-8').read()
if 'M18TODO' not in t:
    t += r'''
/* M18TODO 27.0（Jun 12/01 17:04）：清單只分兩類——待確認（a 沒答、b 答了沒確認、c 答後標需重看）／已確認（其餘）；每題只屬一類 */
(function () { if (typeof UI === "undefined" || typeof TL !== "function") return;
  const VS = ["卷232", "卷233", "卷234", "卷235", "卷236", "卷237", "卷238", "卷239", "卷240", "其他"];
  const volT = t => (window.__PV4 ? (__PV4.volOfTask ? __PV4.volOfTask(t) : __PV4.volOfPage(t.page)) : "其他");
  const volC = c => { const v = window.__PV4 && __PV4.volOfColl ? __PV4.volOfColl(c) : "其他"; return VS.includes(v) ? v : "其他"; };
  /* c 的原因：宮內廳切法或頁表改變（換切法、換頁號、改記完整那張、接縫）另計；一般改框、改字不算；沒寫 why 的記「沒記原因」 */
  const CUT = /切法|頁表|頁號|換頁|改頁|換張|下一張|完整的那張|完整那張|整行完整|拼|接縫|跨縫|切頁|重切/;
  const whyKind = (r, ed) => !r || !String(r.why || "").trim() ? "沒記原因" : (CUT.test(r.why) && (ed === "宮內廳" || /宮內廳|gnt/.test(r.why))) ? "宮內廳切法或頁表" : "其他";
  /* 校框一張卡：null＝已確認；否則 "a"／"b"／"c" */
  function catCard(c) { if (decided(c.id)) return null; const d = (D().jdg || {})[c.id], r = rvOf(c.id, c);
    if (!d && !oldAns(c)) return "a"; if (d && r && !(d.at > r.at)) return "c"; return "b"; }
  function catT(t) { let k = null, why = null; for (const c of t.cards) { const x = catCard(c); if (!x) continue; if (x === "c") { k = "c"; why = whyKind(rvOf(c.id, c), t.ed); break; } if (x === "b" || !k) k = x; } return k ? { k, why } : null; }
  const has = o => !!(o && (o.v || o.more || o.fu || o.to || o.note || (o.posx && Object.keys(o.posx).length)));
  function catC(c) { const o = (D().coll || {})[c.id]; if (cok(o)) return null; if (!has(o)) return { k: "a" };
    if (__RVS().has(o)) { const r = c.rv && (D().rv || {})[c.id] ? (c.rv.at > D().rv[c.id].at ? c.rv : D().rv[c.id]) : (c.rv || (D().rv || {})[c.id]); return { k: "c", why: whyKind(r, (c.v && c.v["宮內廳"]) ? "宮內廳" : "") }; }
    return { k: "b" }; }
  function vol(v) { const z = () => ({ a: 0, b: 0, c: 0, c宮內廳切法或頁表: 0, c沒記原因: 0, 待確認: 0, 已確認: 0, 全部: 0 }), o = { 框: z(), 字: z() };
    const put = (R, x) => { R.全部++; if (!x) { R.已確認++; return; } R.待確認++; R[x.k]++; if (x.k === "c" && x.why !== "其他") R["c" + x.why]++; };
    TL().forEach(t => { if (v === "全部" || volT(t) === v) put(o.框, catT(t)); }); collAll().forEach(c => { if (v === "全部" || volC(c) === v) put(o.字, catC(c)); }); return o; }
  let AC = { k: "", n: {} };
  function all(v) { const k = TL().length + ":" + collAll().length; if (AC.k !== k) { const n = { 全部: 0 }; VS.forEach(x => n[x] = 0); TL().forEach(t => { n[volT(t)] = (n[volT(t)] || 0) + 1; n.全部++; }); collAll().forEach(c => { n[volC(c)]++; n.全部++; }); AC = { k, n }; } return AC.n[v] || 0; }
  window.__M18 = { catT, catC, vol, all };
  /* 已確認＝確認過且沒有新 rv（不再另扣 fuPend） */
  const oCN = window.collNavRaw; window.collNavRaw = function () { const S = P(); if ((S.jf2 || "all") !== "done") return oCN.apply(this, arguments);
    S.jf2 = "all"; try { const K = D().coll || {}; return oCN.apply(this, arguments).filter(c => cok(K[c.id])); } finally { S.jf2 = "done"; } };
  /* 校字清單上方舊篩選鈕的「已確認」數字跟著新判準 */
  function fixCflt() { const b = document.querySelector('.cflt [data-a="filter"][data-v="done"] .n19'); if (!b) return; const S = P(), k = S.jf2; S.jf2 = "done"; let n; try { n = collNavRaw().length; } finally { S.jf2 = k; } if (b.textContent !== String(n)) b.textContent = n; }
  new MutationObserver(() => { try { fixCflt(); } catch (e) {} }).observe(document.getElementById("main"), { childList: true, subtree: true });
  /* 題型「全部」清單只列校框：校框確認完時，空白訊息補一句本卷校字還有幾題（只改字，不加鈕） */
  function fixEmpty() { const e = document.querySelector("#main .col.empty b"); if (!e || (P().catf || "全部") !== "全部" || (P().jf2 || "all") !== "todo" || e.dataset.m18) return;
    const v = P().pvVol || "全部", n = window.__VOLTODO ? __VOLTODO(v).字.length : 0; if (!n) return; e.dataset.m18 = "1"; e.textContent = `校框都確認了；${v === "全部" ? "" : v}校字還有 ${n} 題待確認（題型點「校字」）`; }
  new MutationObserver(() => { try { fixEmpty(); } catch (e) {} }).observe(document.getElementById("main"), { childList: true, subtree: true });
  /* 清單預設停「待確認」（每個分頁開站設一次） */
  try { if (!sessionStorage.getItem("m18jf2")) { sessionStorage.setItem("m18jf2", "1"); if (P().jf2 !== "todo") { P().jf2 = "todo"; UI.rerender(null); }   /* v02（主對話 12/01 20:5x）：不呼叫 UI.prefChanged——開站就寫偏好會觸發存檔＋合併後延遲重畫，蓋掉正在操作的畫面（fub 第一題「轉回」鈕被換掉）；預設只在本分頁生效，不寫雲端 */ } } catch (e) {}
})();
'''
    open(f, 'w', encoding='utf-8').write(t)
print('m18 ok')
