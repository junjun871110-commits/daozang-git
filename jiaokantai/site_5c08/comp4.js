/* D20NI：沒影像那一欄的說明——各本讀各本（imgw[本名]）；舊資料只有 zhnote 時，只給 zhnote 開頭寫的那一本 */
window.NOIMG = function (c, e) { const w = (c && c.imgw) || {}; if (w[e]) return String(w[e]);
  const z = String((c && c.zhnote) || ""), m = /^(宮內廳|白雲觀|中華|涵芬樓|三家本)：/.exec(z);
  if (z && (!m || m[1] === e)) return m ? z.slice(m[0].length) : z; return "這本找不到同一處"; };
/* E20CP 20.0：組字器兩段推薦＋⿾⿿ */
/* comp4.js（11/24 判匡判字 13.0 分身三號）＝comp3.js＋跨頁拼頁（nbs 改讀 window.NBX，宮內廳鄰張照實際重疊對齊、取中線接縫） */
/* comp3.js（2026-11-24 判匡判字 13.0 分身）＝comp.js＋開題本字置中（安全版：露白不超過卡片一半）。取代 comp2.js（14:27 上線後撤回）。 */
/* 2026-11-22 校字題 IDS 候選卡＋組字器（Jun 16:01）。候選卡 c.cand 由 Claude 預先配好；組字器在瀏覽器裡用 cjkvi-ids 反查（idsx.js 第一次打開才載入）。
   點候選＝把字填進「定本改成」並按「改定本」；組不出字＝「用 IDS」填〔…〕。 */
(function () {
  const RAD = ["亻", "氵", "扌", "忄", "犭", "礻", "衤", "艹", "⺮", "罒", "耂", "爫", "冖", "宀", "辶", "阝", "刂", "⺼", "灬", "𧾷", "⺈", "彐", "龶", "丷", "乚", "丨", "丶", "丿", "亅", "亠", "冂", "凵", "勹", "匚", "卩", "厂", "厶", "彳", "彡", "廾", "弋", "弓", "夂", "夊", "夕", "囗", "尢", "屮", "巛", "幺", "广", "廴", "丬", "戶", "户", "攵", "攴", "旡", "曰", "朩", "氺", "爿", "牜", "犬", "玉", "疒", "癶", "皿", "矢", "禸", "穴", "立", "竹", "米", "糸", "缶", "网", "羊", "羽", "聿", "肉", "臼", "舟", "艮", "虍", "虫", "血", "行", "西", "覀", "見", "角", "言", "谷", "豆", "豕", "豸", "貝", "赤", "走", "足", "身", "車", "辛", "辰", "邑", "酉", "釆", "里", "金", "長", "門", "阜", "隶", "隹", "雨", "靑", "非", "面", "革", "韋", "韭", "音", "頁", "風", "飛", "食", "首", "香", "馬", "骨", "高", "髟", "鬥", "鬯", "鬲", "鬼", "魚", "鳥", "鹵", "鹿", "麥", "麻", "黃", "黍", "黑", "黹", "黽", "鼎", "鼓", "鼠", "鼻", "齊", "齒", "龍", "龜", "龠", "一", "乙", "二", "人", "儿", "入", "八", "冫", "几", "刀", "力", "匕", "匸", "十", "卜", "又", "口", "土", "士", "大", "女", "子", "寸", "小", "尸", "山", "工", "己", "巾", "干", "心", "戈", "手", "支", "文", "斗", "斤", "方", "无", "日", "月", "木", "欠", "止", "歹", "殳", "毋", "比", "毛", "氏", "气", "水", "火", "爪", "父", "爻", "片", "牙", "牛", "玄", "瓜", "瓦", "甘", "生", "用", "田", "疋", "白", "皮", "目", "矛", "石", "示", "禾", "老", "而", "耒", "耳", "臣", "自", "至", "舌", "舛", "色", "艸", "衣", "襾", "辵"];
  const OPS = [["⿰", "左右", 2], ["⿱", "上下", 2], ["⿲", "左中右", 3], ["⿳", "上中下", 3], ["⿴", "全包", 2], ["⿵", "上包", 2], ["⿶", "下包", 2], ["⿷", "左包", 2], ["⿸", "左上包", 2], ["⿹", "右上包", 2], ["⿺", "左下包", 2], ["⿻", "交疊", 2], ["⿾", "左右翻轉", 1], ["⿿", "旋轉 180°", 1]];   /* E20CP：Unicode 15.1 U+2FFE、U+2FFF（一元：包住一格） */
  const IDC = new Set(OPS.map(o => o[0]));
  const ST = {}; let IX = null, LOADING = false;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m]);
  const chars = s => Array.from(s || "");
  function load(cb) {
    if (IX) return cb(); if (LOADING) return; LOADING = true;
    const sc = document.createElement("script"); sc.src = "idsx.js";
    sc.onload = () => { const rows = window.IDSX.split("\n"), P = new Map(), O = new Map(), S = new Map();
      rows.forEach(r => { const a = r.split("\t"); if (a.length < 4) return; P.set(a[0], new Set(chars(a[3]))); O.set(a[0], a[1]); S.set(a[0], a[2]); });
      IX = { P, O, S }; LOADING = false; cb(); };
    sc.onerror = () => { LOADING = false; alert("組字資料載入失敗，請重新整理再試"); };
    document.head.appendChild(sc);
  }
  /* 11/22 Jun：定本是 IDS 的題目，組字器打開時就是當初組好的樣子（換裝置、重新整理也一樣），可隨時回頭改 */
  function parseIds(str) { const a = [...str]; let i = 0;
    const node = () => { if (i >= a.length) return ""; const c = a[i++]; const o = OPS.find(x => x[0] === c); if (!o) return c === "？" ? "" : c; const kids = []; for (let k = 0; k < o[2]; k++) kids.push(node()); return { op: c, kids }; };
    const r = node(); return (r && typeof r === "object" && i === a.length) ? r : null; }
  const blank = x => !x.root.op && x.root.kids.every(k => k === "") && !(x.ph || []).length;
  /* 11/22 Jun：組字器一打開就放好起點——定本（Jun 定過的）優先，否則用 Claude 原本的讀法（建議字、看圖拆字、候選），相近就直接改 */
  function asTree(x) { if (!x || typeof x !== "string") return null; let I = x.startsWith("〔") && x.endsWith("〕") ? x.slice(1, -1) : x;
    if (!IDC.has([...I][0])) { if ([...I].length !== 1 || !IX) return null; I = IX.S.get(I) || ""; if (!I || !IDC.has([...I][0])) return null; }
    return parseIds(I); }
  function seedFor(id) { const c = (window.COLL || []).find(x => x.id === id) || {}; let o = {}; try { o = (D().coll || {})[id] || {}; } catch (e) {}
    const src = [[o.to, "定本"], [c.sug, "Claude 建議"], [(c.vis || {}).main, "Claude 看圖拆字"], [((c.cand || [])[0] || [])[0], "候選字"]];
    for (const [x, why] of src) { const r = asTree(x); if (r) return { r, why, x }; } return null; }
  const st = id => { if (ST[id] && !(blank(ST[id]) && seedFor(id))) return ST[id]; const g = seedFor(id);
    return ST[id] = g ? { open: true, root: g.r, sel: [0], radOpen: false, more: {}, from: g.x, why: g.why } : { open: true, root: { op: "", kids: ["", ""] }, sel: [], radOpen: false, more: {} }; };
  /* 11/22 Jun：每一格都能單獨刪掉（上中下刪一格變上下、左中右變左右；兩格刪一格就只剩另一格） */
  function unwrap(s) { const r = s.root; if (!r.op && r.kids.length === 1 && typeof r.kids[0] === "object") { s.root = r.kids[0]; if (s.sel.length) s.sel = s.sel.slice(1); } }
  function delSlot(s) { const pp = s.sel.slice(0, -1), par = s.sel.length ? getAt(s, pp) : null, op0 = par && par.op; delSlot0(s); unwrap(s);   /* 11/23 Jun「左中右會自動跳成左右」：刪格子一定跳提示，⌘Z 可復原 */
    const NM = { "⿲": "左中右", "⿳": "上中下", "⿰": "左右", "⿱": "上下" }; try { UI.toast(op0 && NM[op0] ? `已刪掉一格${op0 === "⿲" ? "，左中右變左右" : op0 === "⿳" ? "，上中下變上下" : ""}（⌘Z／Ctrl+Z 復原）` : "已刪掉這一格（⌘Z／Ctrl+Z 復原）"); } catch (e) {} }
  function delSlot0(s) { if (!s.sel.length) { s.root = { op: "", kids: ["", ""] }; return; }
    const pp = s.sel.slice(0, -1), i = s.sel[s.sel.length - 1], par = getAt(s, pp); par.kids.splice(i, 1);
    if (par.op === "⿳") par.op = "⿱"; else if (par.op === "⿲") par.op = "⿰";
    if (par.op && par.kids.length === 1) { const k = par.kids[0]; if (pp.length) setAt(s, pp, k); else s.root = typeof k === "string" ? { op: "", kids: [k] } : k; s.sel = pp.length || typeof k !== "string" ? pp : [0]; return; }
    if (!par.kids.length) par.kids.push(""); s.sel = pp.concat(Math.min(i, par.kids.length - 1)); }
  const arity = op => (OPS.find(o => o[0] === op) || [0, 0, 2])[2];
  const getAt = (s, path) => { let n = s.root; for (const i of path) n = n.kids[i]; return n; };
  const setAt = (s, path, v) => { if (!path.length) { s.root = v; return; } getAt(s, path.slice(0, -1)).kids[path[path.length - 1]] = v; };
  function leaves(n, path, out) { if (typeof n === "string") { out.push([path, n]); return out; } n.kids.forEach((k, i) => leaves(k, path.concat(i), out)); return out; }
  const ser = n => typeof n === "string" ? (n || "？") : n.op ? n.op + n.kids.map(ser).join("") : n.kids.filter(x => x).map(ser).join("");
  function partsOf(ch) { if (!IX) return []; const s = IX.S.get(ch); return s ? chars(s).filter(x => !IDC.has(x) && x !== ch) : []; }
  function qParts(c) { const o = []; const add = x => { if (x && !IDC.has(x) && !o.includes(x) && x !== "不明" && x.codePointAt(0) >= 0x2E80) o.push(x); };
    Object.values(c.v || {}).forEach(v => { const x = v.c || ""; if (!x.startsWith("〔") && chars(x).length > 1) return; if (x.startsWith("〔")) { if (chars(x).some(y => IDC.has(y))) chars(x).filter(y => y !== "〔" && y !== "〕").forEach(add); } else if (x.length) { add(x); partsOf(x).forEach(add); partsOf(x).forEach(y => partsOf(y).forEach(add)); } });
    (c.cand || []).forEach(k => { if (chars(k[1]).some(y => IDC.has(y))) chars(k[1]).forEach(add); }); return o.slice(0, 40); }
  function idsStr(s) { const r = s.root; if (r.op) return ser(r); const k = r.kids.filter(x => x !== ""); return k.length === 1 ? (typeof k[0] === "string" ? k[0] : ser(k[0])) : ""; }
  function matches(s, all) {
    if (!IX) return null; const need = new Set(leaves(s.root, [], []).map(x => x[1]).filter(Boolean));
    if (!need.size && !s.root.op) return [];
    const exact = idsStr(s), out = [];
    for (const [ch, p] of IX.P) {
      if (s.root.op && IX.O.get(ch) !== s.root.op) continue;
      let ok = true; for (const x of need) if (!p.has(x) && ch !== x) { ok = false; break; } if (!ok) continue;
      let pos = 0; if (s.root.op) { const tc = top(IX.S.get(ch) || ""); s.root.kids.forEach((k, i) => { const t = tc[i]; if (!t) return; const has = x => t === x || t.includes(x) || (IX.P.get(t) || new Set()).has(x);
        if (typeof k === "string") { if (k && has(k)) pos += 2; } else { if (k.op && t[0] === k.op) pos += 2; leaves(k, [], []).forEach(([, x]) => { if (x && has(x)) pos++; }); } }); }
      out.push([ch, IX.S.get(ch) === exact ? -99 : -pos * 50 + p.size]); }
    out.sort((a, b) => a[1] - b[1] || a[0].codePointAt(0) - b[0].codePointAt(0)); return all ? out.map(x => x[0]) : out.slice(0, 60).map(x => x[0]);
  }
  function top(ids) { const a = chars(ids); if (!a.length || !IDC.has(a[0])) return []; let i = 1; const out = [];
    const n = (OPS.find(o => o[0] === a[0]) || [0, 0, 2])[2];
    const take = () => { if (i >= a.length) return ""; const st = i; let need = 1; while (need > 0 && i < a.length) { const c = a[i++]; if (IDC.has(c)) need += (OPS.find(o => o[0] === c) || [0, 0, 2])[2]; need--; } return a.slice(st, i).join(""); };
    for (let k = 0; k < n; k++) out.push(take()); return out; }
  const blk = ch => { const o = ch.codePointAt(0); return o >= 0x20000 ? "擴充" : o >= 0x3400 && o < 0x4E00 ? "擴A" : ""; };
  function card(ch, sub, tag) { return `<button type="button" class="cpc" data-cp="pick" data-v="${esc(ch)}" title="定本改成 ${esc(ch)}"><b>${esc(ch.startsWith("〔") ? ch : ch)}</b><small>${esc(sub || "")}</small>${tag ? `<i>${esc(tag)}</i>` : ""}</button>`; }
  function pickBtn(s, c) { const I = idsStr(s); if (!I) return ""; const V = [...I].length === 1 ? I : "〔" + I + "〕"; let cur = ""; try { cur = ((D().coll || {})[c.id] || {}).to || ""; } catch (e) {}
    return `<div class="cprow"><button type="button" class="cpids" data-cp="pick" data-v="${esc(V)}" ${I.includes("？") ? "disabled title=\"先把格子填滿\"" : ""}>${cur === V ? "✓ 定本已是" : "定本改成"}：${esc(V)}</button><button type="button" class="cpids" data-cp="pickall" data-v="${esc(V)}" ${I.includes("？") ? "disabled" : ""} title="定本改成這個字，同時填進每一本的判字（沒有這個字的那本不動）">定本＋各本都改成這個</button>${cur && cur !== V ? `<span class="tvleg">目前定本：${esc(cur)}</span>` : ""}</div>`; }
  /* 11/22 Jun：照目前組的結構，從你確認過的 IDS 裡找最接近的五個（11/23 由三個改五個），點一下就載入組字器 */
  function ed(a, b) { const m = a.length, n = b.length; let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] || a[i - 1] === "？" ? 0 : 1)); p = q; } return p[n]; }
  function mine(s, c) { let K = {}; try { K = D().coll || {}; } catch (e) { return []; } const cur = [...ser(s.root).replace(/^？+$/, "")]; if (!cur.length || cur.every(x => x === "？")) return [];
    const seen = new Map(); Object.entries(K).forEach(([id, o]) => { if (!o || !o.v || o.ok === false || typeof o.to !== "string" || !o.to.startsWith("〔") || id === c.id) return; const I = o.to.slice(1, -1); if (!seen.has(I)) seen.set(I, id); });
    const cs = new Set(cur.filter(x => x !== "？" && !IDC.has(x)));
    return [...seen.keys()].map(I => { const a = [...I], d = ed(cur, a), sh = a.filter(x => cs.has(x)).length; return [I, d / Math.max(cur.length, a.length) - .05 * sh]; }).sort((x, y) => x[1] - y[1]).slice(0, 5); }   /* 11/23 Jun：增加到五個 */
  function mineHTML(s, c) { const L = mine(s, c); if (!L.length) return "";
    return `<div class="cph">5. 你確認過、最接近的 IDS（點一下載入，再調整）</div><div class="cprow">${L.map(([I]) => `<button type="button" class="cpc cpmine" data-cp="load" data-v="${esc(I)}" title="載入〔${esc(I)}〕到組字器"><b>〔${esc(I)}〕</b></button>`).join("")}</div>`; }
  /* E20CP 第9項（Jun 11/28 15:23）：兩段推薦，每個都標來源。
     第一段（還沒選結構、也沒填部件）：照本題的建議字、各本讀法、Claude 看圖拆字、候選，推「結構」。
     第二段（選了結構或填了第一個部件）：推「部件組合」——只列同結構，部件重合最多（同一格的加倍）在前；同分「你組過」＞「定本已用」＞「字庫」；字庫有現成通行字整字相同的排第一。 */
  let DZIDS = null;
  function dzIds() { if (DZIDS) return DZIDS; DZIDS = new Set(); try { const t = JSON.stringify(window.PV8D || {}); (t.match(/〔[⿰-⿿][^〕]*〕/g) || []).forEach(x => DZIDS.add(x.slice(1, -1))); } catch (e) {} return DZIDS; }
  function youIds(c) { const out = new Map(); let K = {}; try { K = D().coll || {}; } catch (e) {} Object.entries(K).forEach(([id, o]) => { if (!o || !o.v || o.ok === false || typeof o.to !== "string" || !o.to.startsWith("〔") || id === (c && c.id)) return; const I = o.to.slice(1, -1); if (!out.has(I)) out.set(I, id); }); return out; }
  function idsOfX(x) { if (!x || typeof x !== "string") return ""; if (x.startsWith("〔")) return x.slice(1, -1); if (chars(x).length === 1 && IX) return IX.S.get(x) || ""; return ""; }
  function recOps(c) { const sc = new Map(), add = (x, src, w) => { const I = idsOfX(x), o = chars(I)[0]; if (!o || !IDC.has(o)) return; const r = sc.get(o) || { n: 0, src: new Set() }; r.n += w; r.src.add(src); sc.set(o, r); };
    add(c.sug, "題目建議", 3); add((c.vis || {}).main, "Claude 看圖拆字", 3); Object.values((c.vis || {}).eds || {}).forEach(x => add(x, "Claude 看圖拆字", 2)); Object.entries(c.v || {}).forEach(([e, v]) => add(v && v.c, e + "讀法", 2)); (c.cand || []).forEach(k => add(k[0], "候選", 1));
    return [...sc.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 5).map(([o, r]) => ({ op: o, src: [...r.src].join("、") })); }
  function leafSlots(t) { const out = []; const walk = (n, p) => { if (typeof n === "string") { if (n) out.push([p.join("."), n]); return; } (n.kids || []).forEach((k, i) => walk(k, p.concat(i))); }; walk(t, []); return out; }
  function recCombos(s, c, ex) { const cur = s.root, op = cur.op, have = leafSlots(cur); if (!op && !have.length) return [];
    const C = new Map(), put = (I, src, pri) => { const o = C.get(I); if (!o || o.pri < pri) C.set(I, { src, pri }); };
    youIds(c).forEach((id, I) => { if (I !== ex) put(I, "你組過", 3); }); dzIds().forEach(I => { if (I !== ex) put(I, "定本已用", 2); });
    const EV = evIds(c); EV.forEach((src, I) => { if (I !== ex) put(I, "本題" + src, 4); });   /* F21REC：本題自己的證據最優先 */
    if (IX) (matches(s, true) || []).slice(0, 400).forEach(ch => { const I = IX.S.get(ch); if (I && I !== ex) put(I, "字庫（現成字 " + ch + "）", 1); });
    const tk = I => { const t = parseIds(I); return t ? t.op + leafSlots(t).slice(0, 2).map(x => x[0] + ":" + x[1]).join("|") : ""; }, FQ = new Map(); youIds(c).forEach((id, I) => { const k = tk(I); FQ.set(k, (FQ.get(k) || 0) + 1); });   /* 部件相似度：你常用的組法（前兩個部件同位置）同分時排前 */
    const exact = idsStr(s), hs = new Set(have.map(x => x[1])), hp = new Set(have.map(x => x[0] + "|" + x[1]));
    const out = []; C.forEach((o, I) => { const t = parseIds(I); if (!t) return; if (op && t.op !== op) return; const L = leafSlots(t); let sc = 0; const used = new Set(); L.forEach(([p, x]) => { if (hp.has(p + "|" + x) && !used.has(p)) { sc += 2; used.add(p); } }); const left = new Map(); have.forEach(([p, x]) => { if (!used.has(p)) left.set(x, (left.get(x) || 0) + 1); }); L.forEach(([p, x]) => { if (!used.has(p) && left.get(x)) { sc += 1; left.set(x, left.get(x) - 1); } });   /* 每個已填部件只算一次 */
      if (have.length && !sc) return; out.push({ I, src: o.src, sc: (I === exact ? 100 : 0) + sc, ev: evSim(I, EV), fq: FQ.get(tk(I)) || 0, pri: o.pri, ch: /^字庫/.test(o.src) ? o.src.replace(/^字庫（現成字 (.+)）$/, "$1") : null }); });
    out.sort((a, b) => b.sc - a.sc || b.ev - a.ev || b.fq - a.fq || b.pri - a.pri || a.I.length - b.I.length); return out.slice(0, 5); }
  /* F21REC：本題證據＝題目建議、Claude 看圖拆字（主本、各本）、各本讀法、候選；現成字換成字庫 IDS */
  let RX = null;   /* F21NORM：字庫反查 IDS→字 */
  function rx() { if (RX || !IX) return RX; RX = new Map(); IX.S.forEach((I, ch) => { if (I && !RX.has(I) && [...ch].length === 1) RX.set(I, ch); }); return RX; }
  function normIds(I) { const t = I.replace(/⿺⿱田⿺儿厶/g, "⿺鬼").replace(/⿺⿱田儿/g, "⿺鬼").replace(/⿱田⿺儿厶/g, "鬼"), T = parseIds(t), R = rx(); if (!T || !T.op || !R) return t;
    return t; }
  function evIds(c) { const m = new Map(); if (!c) return m; const add = (x, src) => { if (!x || typeof x !== "string") return; const I0 = idsOfX(x); if (!I0) return; const I = normIds(I0); if (parseIds(I) && !m.has(I)) m.set(I, I === I0 ? src : src.replace("）", "，鬼旁已合併）")); };
    add(c.sug, "（題目建議）"); add((c.vis || {}).main, "（Claude 看圖拆字）"); Object.values((c.vis || {}).eds || {}).forEach(x => add(x, "（Claude 看圖拆字）")); Object.entries(c.v || {}).forEach(([e, v]) => add(v && v.c, "（" + e + "讀法）")); (c.cand || []).forEach(k => add(k[0], "（候選）")); return m; }
  function evSim(I, EV) { if (!EV || !EV.size) return 0; const a = [...I]; let best = 0; EV.forEach((src, J) => { const b = [...J], d = ed(a, b), v = 1 - d / Math.max(a.length, b.length); if (v > best) best = v; }); return Math.round(best * 1000) / 1000; }
  function recHTML(s, c) {
    if (!s.root.op && !leafSlots(s.root).length) { const L = recOps(c); return `<div class="cph">5. 推薦結構（照本題建議、各本讀法、Claude 看圖拆字；點一下＝整字用這個結構）</div><div class="cprow cprec">${L.length ? L.map(r => `<button type="button" class="cpc cpmine" data-cp="op" data-v="${esc(r.op)}" title="整字用 ${esc(r.op)}"><b>${esc(r.op)}</b><small>${esc((OPS.find(o => o[0] === r.op) || [0, ""])[1])}</small><i>${esc(r.src)}</i></button>`).join("") : `<span class="tvleg">本題沒有可推的結構，請直接點結構</span>`}</div>`; }
    const L = recCombos(s, c, null);
    return `<div class="cph">5. 推薦組合（同結構、部件重合多的在前；標來源：你組過／定本已用／字庫）</div><div class="cprow cprec">${L.length ? L.map(r => r.ch ? `<button type="button" class="cpc cpmine" data-cp="pick" data-v="${esc(r.ch)}" title="字庫有現成字：定本改成 ${esc(r.ch)}"><b>${esc(r.ch)}</b><small>〔${esc(r.I)}〕</small><i>${esc(r.src)}</i></button>` : `<button type="button" class="cpc cpmine" data-cp="load" data-v="${esc(r.I)}" title="載入〔${esc(r.I)}〕到組字器"><b>〔${esc(r.I)}〕</b><i>${esc(r.src)}</i></button>`).join("") : `<span class="tvleg">還沒有符合這個結構與部件的組合</span>`}</div>`; }
  window.__CPREC = { recOps, recCombos, parseIds, st: id => st(id), IXok: () => !!IX, load };
  function html(c) {
    const s = st(c.id), cand = c.cand || []; if (s.open && !IX) setTimeout(() => load(rer), 0);
    let h = `<div class="cpbox" data-cid="${esc(c.id)}">`;
    if (cand.length) h += `<div class="cph">候選字（Claude 用 IDS 與異體表配的，只是候選，請對圖選；點一下＝定本改成這個字）</div><div class="cprow">${cand.map(k => card(k[0], k[1], k[2] === "基本" ? "" : k[2])).join("")}</div>`;
    h += `<button type="button" class="cptog" data-cp="tog" aria-expanded="${s.open}">${s.open ? "▾ 收起組字器" : "▸ " + (cand.length ? "都不是，用組字器" : "用組字器（點結構＋部件配字）")}</button>`;
    if (s.open) {
      const selN = getAt(s, s.sel), selIsLeaf = typeof selN === "string";
      h += `<div class="cpz"><div class="cpzl"><div class="cph">1. 點一個格子（藍框），可直接打部件或字。整字最外面也是一格。</div><div class="cptree">${tree(s.root, [], s)}</div>${pickBtn(s, c)}<div class="cprecw">${recHTML(s, c)}</div></div><div class="cpzr">`;   /* 11/23 10:29 Jun：左欄只留組字格子、定本改成兩鈕、你確認過的 IDS；起點、清空、說明拿掉 */
      h += `<div class="cph">2. 藍框這格要再分？點結構（可一層一層分下去）。不分就直接點部件。</div><div class="cprow">${OPS.filter(o => o[2] > 1).map(o => `<button type="button" class="cpo" data-cp="op" data-v="${o[0]}" aria-pressed="${!selIsLeaf && selN.op === o[0]}"><b>${o[0]}</b><small>${o[1]}</small></button>`).join("")}${s.sel.length ? "" : `<button type="button" class="cpo" data-cp="op" data-v="" aria-pressed="${!s.root.op}"><b>不限</b><small>只看部件</small></button>`}</div>`;
      { const fl = !selIsLeaf && selN && selN.op === "⿾", ro = !selIsLeaf && selN && selN.op === "⿿";   /* E20CP 第10項：藍框這格（任何一層）翻轉／旋轉，再按一次取消 */
        h += `<div class="cph">調整方向（藍框這一格）：⿾＝左右翻轉、⿿＝旋轉 180°；可疊在任何一層，再按一次取消</div><div class="cprow"><button type="button" class="cpo" data-cp="wrap" data-v="⿾" aria-pressed="${fl}"><b>⿾</b><small>左右翻轉</small></button><button type="button" class="cpo" data-cp="wrap" data-v="⿿" aria-pressed="${ro}"><b>⿿</b><small>旋轉 180°</small></button></div>`; }
      h += `<div class="cprow" style="margin-top:8px"><button type="button" class="quiet" data-cp="reset">全部重來</button></div></div><div class="cpzm">`;   /* 11/23 10:29 Jun：全部重來移到結構下方；3. 部件移到右欄、在符合的字上面 */
      h += `<div class="cph">3. 點部件填進藍框這格</div>`;
      const sp = slotPos(s), seen = new Set(), pool = [];
      const push = L => L.forEach(x => { if (x.codePointAt(0) >= 0x2E80 && !seen.has(x)) { seen.add(x); pool.push(x); } });
      const QP = qParts(c); push(QP); if (sp && IX) push([...posStats(sp[0], sp[1]).entries()].sort((a, b) => b[1] - a[1]).slice(0, 80).map(x => x[0])); push(RAD);
      let all = pool;
      /* 11/22 Jun：照目前已組好的樣子，找出符合的字，統計它們在藍框這個位置實際用的部件，排最前 */
      const ctx = new Map(); if (s.sel.length && IX && s.root.op) { (matches(s, true) || []).forEach(ch => { let t = IX.S.get(ch) || ""; for (const i of s.sel) { t = top(t)[i]; if (!t) break; } if (t && chars(t).length === 1 && t.codePointAt(0) >= 0x2E80) ctx.set(t, (ctx.get(t) || 0) + 1); }); }
      if (ctx.size) { const L = [...ctx.entries()].sort((a, b) => b[1] - a[1]).slice(0, 80).map(x => x[0]); L.forEach(x => { if (!seen.has(x)) { seen.add(x); pool.push(x); } }); }
      if (sp && IX) { const m = posStats(sp[0], sp[1]), inQ = new Set(QP);
        const hereSet = new Set(); Object.values(c.v || {}).concat((c.cand || []).map(k => ({ c: k[0] }))).forEach(v => { const x = v.c || ""; const ids = chars(x).length === 1 ? IX.S.get(x) : (x.startsWith("〔") ? x.slice(1, -1) : ""); if (ids && ids[0] === sp[0]) { const t = top(ids)[sp[1]]; if (t) hereSet.add(chars(t).length === 1 ? t : chars(t)[0]); } });
        const SP = spatial(s, c); [...SP.keys()].forEach(x => { if (!seen.has(x)) { seen.add(x); pool.push(x); } });
        all = pool.map((x, j) => [x, (SP.get(x) || 0) >= .15 ? 1e12 * SP.get(x) : hereSet.has(x) ? 1e9 : ctx.has(x) ? 1e6 + ctx.get(x) : (m.get(x) || 0) * (inQ.has(x) ? 20 : 1), j]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]); }
      const key = c.id + JSON.stringify(s.sel) + ser(s.root);
      if (s.sel.length && IX) { if (s.simKey === key && s.sim) { const SPn = spatial(s, c); all = all.map((x, j) => [x, (s.sim.get(x) || 0) + ((SPn.get(x) || 0) >= 1 ? .8 * (SPn.get(x) - .5) : .45 * (SPn.get(x) || 0)), j]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]); }
        else if (s.simKey !== key) { s.simKey = key; s.sim = null; const P0 = all.slice(); simRank(s, c, P0).then(m => { if (s.simKey === key && m) { s.sim = m; rer(); } }); } }
      h += `<div class="cph">部件（${s.sel.length ? (s.sim && s.simKey === key ? "照圖上藍框這一塊跟各部件字樣比對，最像的在前" : "正在比對圖上藍框這一塊…") : "本題各本字的部件、部首表"}）</div><div class="cprow">${cut(s, "q", all, pbtn)}</div>`;
      const M = matches(s), I = idsStr(s);
            h += `<div class="cph">4. 符合的字${M ? `（${M.length >= 60 ? "前 60 個" : M.length + " 個"}，最像的在前）` : ""}</div>`;
      h += M === null ? `<p class="tvleg">載入組字資料中…</p>` : `<div class="cprow">${cut(s, "m", M, ch => card(ch, IX.S.get(ch) || "", blk(ch))) || "<span class=tvleg>沒有符合的字</span>"}</div>`;

      /* 11/22 Jun：影像比對併進上面三本卡片，這裡不再重複 */
      h += `</div></div>`;
    }
    return h + `</div>`;
  }
  function tree(n, path, s) {
    const on = JSON.stringify(path) === JSON.stringify(s.sel), pa = JSON.stringify(path);
    if (typeof n === "string") return on ? `<span class="cpw" data-path='${pa}'><input class="cps on cpsi" data-cp="slotin" value="${esc(n)}" placeholder="？" aria-label="藍框格子：直接打部件或字" autocomplete="off" spellcheck="false"><button type="button" class="cpx" data-cp="del" title="刪掉這一格（空格時按 ⌫ 也可以）" aria-label="刪掉這一格">×</button></span>` : `<button type="button" class="cps" data-cp="slot" data-v='${pa}' aria-pressed="false">${n ? esc(n) : "？"}</button>`;
    const dir = /[⿰⿲]/.test(n.op) ? "row" : /[⿱⿳]/.test(n.op) ? "col" : "row";
    return `<div class="cpn ${dir}${on ? " on" : ""}" data-cp="slot" data-v='${pa}' title="點這裡選整個「${esc(n.op || "整字")}」"><span class="cpl">${esc(n.op === "⿾" ? "⿾ 左右翻轉" : n.op === "⿿" ? "⿿ 旋轉 180°" : (n.op || "整字"))}${on && path.length ? `<button type="button" class="cpx in" data-cp="del" title="刪掉這整組" aria-label="刪掉這整組">×</button>` : ""}</span><div class="cpk ${dir}">${n.kids.map((k, i) => tree(k, path.concat(i), s)).join("")}</div></div>`;
  }
  function nextEmpty(s) { const L = leaves(s.root, [], []), i = L.findIndex(x => JSON.stringify(x[0]) === JSON.stringify(s.sel)); const nx = L.slice(i + 1).find(x => !x[1]) || L.find(x => !x[1]); if (nx) s.sel = nx[0]; }
  /* 11/22 Jun：按藍框格子在整字裡的位置，找本題各本字在同一位置的部件（用框的重疊比例），最像的排最前 */
  function sub(op, i, n, b) { const [x, y, w, h] = b, k = n || arity(op);
    switch (op) { case "⿰": case "⿲": return [x + w * i / k, y, w / k, h]; case "⿱": case "⿳": return [x, y + h * i / k, w, h / k];
      case "⿴": return i ? [x + w * .25, y + h * .25, w * .5, h * .5] : b; case "⿵": return i ? [x + w * .25, y + h * .35, w * .5, h * .65] : b;
      case "⿶": return i ? [x + w * .25, y, w * .5, h * .65] : b; case "⿷": return i ? [x + w * .35, y + h * .25, w * .65, h * .5] : b;
      case "⿸": return i ? [x + w * .35, y + h * .35, w * .65, h * .65] : b; case "⿹": return i ? [x, y + h * .35, w * .65, h * .65] : b;
      case "⿺": return i ? [x + w * .35, y, w * .65, h * .65] : b; default: return b; } }
  function selBox(s) { let b = [0, 0, 1, 1], n = s.root; for (const i of s.sel) { b = sub(n.op, i, n.kids.length, b); n = n.kids[i]; } return b; }
  function boxes(ids, b, out, d) { const a = chars(ids); if (!a.length) return out;
    if (a.length === 1) { out.push([a[0], b, d]); if (d < 2 && IX) { const t = IX.S.get(a[0]); if (t && IDC.has(chars(t)[0])) boxes(t, b, out, d + 1); } return out; }
    if (!IDC.has(a[0])) return out; const tc = top(ids); tc.forEach((t, i) => boxes(t, sub(a[0], i, tc.length, b), out, d)); return out; }
  const iou = (p, q) => { const ix = Math.max(0, Math.min(p[0] + p[2], q[0] + q[2]) - Math.max(p[0], q[0])), iy = Math.max(0, Math.min(p[1] + p[3], q[1] + q[3]) - Math.max(p[1], q[1])), I = ix * iy; return I / (p[2] * p[3] + q[2] * q[3] - I); };
  function spatial(s, c) { const sb = selBox(s), sc = new Map(); if (!s.sel.length) return sc;
    Object.values(c.v || {}).map(v => v.c || "").concat((c.cand || []).map(k => k[0])).forEach(x => { const ids = x.startsWith("〔") ? x.slice(1, -1) : chars(x).length === 1 ? x : ""; if (!ids || (x.startsWith("〔") && !chars(ids).some(y => IDC.has(y)))) return;
      boxes(ids, [0, 0, 1, 1], [], 0).forEach(([p, b, d]) => { if (p.codePointAt(0) < 0x2E80) return; const v = iou(sb, b) * Math.pow(.8, d); if (v > (sc.get(p) || 0)) sc.set(p, v); }); });
    const V = c.vis || {}; [V.main || ""].concat(Object.values(V.eds || {})).forEach(ids => { if (!ids || !chars(ids).some(y => IDC.has(y))) return;   /* Claude 看圖拆的，最優先 */
      boxes(ids, [0, 0, 1, 1], [], 0).forEach(([p, b, d]) => { if (p === "？" || p.codePointAt(0) < 0x2E80) return; const v = 1 + iou(sb, b) * Math.pow(.8, d); if (iou(sb, b) * Math.pow(.8, d) >= .15 && v > (sc.get(p) || 0)) sc.set(p, v); }); });
    return sc; }
  /* 11/22 Jun 16:59：點藍框時，程式當下把「圖上這格位置」跟各部件的字樣逐一比對像不像（瞬間，不問 Claude）。
     做法：從切圖取出本字（依框 b 與切圖留白 0.35），二值化取墨框；依藍框位置切出那一塊，再收緊到墨；
     每個候選部件用字型畫出、收緊到墨，兩者都縮成 24×24 墨量圖、模糊後算相似度；宮內廳、白雲觀權重 1，中華 0.5。 */
  const IMGC = {}, GL = {}, N = 24;
  const fontStack = '"Songti TC","Noto Serif TC","Noto Serif CJK TC",JigmoSub,CPsub,JigmoB,JigmoC,serif';
  function loadImg(src) { return IMGC[src] = IMGC[src] || new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; }); }
  function inkBox(g, w, h) { let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; }
  function toMap(g, w, h, bb) { const m = new Float32Array(N * N); if (!bb) return m; const [bx, by, bw, bh] = bb;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (g[(by + y) * w + bx + x]) { const X = Math.min(N - 1, Math.floor(x * N / bw)), Y = Math.min(N - 1, Math.floor(y * N / bh)); m[Y * N + X]++; }
    const o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let t = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < N && xx >= 0 && xx < N) t += m[yy * N + xx] * (dx || dy ? .5 : 1); } o[y * N + x] = t; }
    const cell = (bw / N) * (bh / N) * 3 || 1; let mean = 0; for (let i = 0; i < o.length; i++) { o[i] = Math.min(1, o[i] / cell); mean += o[i]; } o.mean = mean / o.length; return o; }
  function bin(ctx, w, h) { const d = ctx.getImageData(0, 0, w, h).data, gr = new Uint8Array(w * h); let sum = 0; for (let i = 0; i < w * h; i++) { const v = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3; gr[i] = v; sum += v; }
    const hist = new Array(256).fill(0); gr.forEach(v => hist[v]++); let tot = w * h, sB = 0, wB = 0, mx = 0, th = 128, sAll = 0; for (let i = 0; i < 256; i++) sAll += i * hist[i];
    for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sAll - sB) / wF, b = wB * wF * (mB - mF) ** 2; if (b > mx) { mx = b; th = t; } }
    const g = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) g[i] = gr[i] < th ? 1 : 0; return g; }
  async function glyphs(c) { if (GL[c.id]) return GL[c.id]; const out = [];
    for (const [ed, v] of Object.entries(c.v || {})) { if (!v.sp || !v.b) continue; const [src, sx, sy, sw, sh] = v.sp, im = await loadImg(src); if (!im) continue;
      const [, , w, h] = v.b, pw = Math.max(w, h) * .35, k = sh / (h + 2 * pw), cx = sx + pw * k, cy = sy + pw * k, cw = w * k, ch = h * k;
      const W = Math.max(8, Math.round(cw)), H = Math.max(8, Math.round(ch)), cv = document.createElement("canvas"); cv.width = W; cv.height = H; const ctx = cv.getContext("2d", { willReadFrequently: true });
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); ctx.drawImage(im, cx, cy, cw, ch, 0, 0, W, H); const g = bin(ctx, W, H), bb = inkBox(g, W, H); if (bb) out.push({ ed, g, W, H, bb, wt: ed === "中華" ? .5 : 1 }); }
    return GL[c.id] = out; }
  const RC = {};
  function prof(a) { const r = new Float32Array(N), c = new Float32Array(N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { r[y] += a[y * N + x]; c[x] += a[y * N + x]; } return [r, c]; }
  function corr(p, q) { const n = p.length; let mp = 0, mq = 0; for (let i = 0; i < n; i++) { mp += p[i]; mq += q[i]; } mp /= n; mq /= n; let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const x = p[i] - mp, y = q[i] - mq; a += x * y; b += x * x; c += y * y; } return a / (Math.sqrt(b * c) || 1); }
  function simOf(a, m) { let d = 0, na = 0, nm = 0; for (let i = 0; i < a.length; i++) { d += a[i] * m[i]; na += a[i] * a[i]; nm += m[i] * m[i]; } const cos = d / (Math.sqrt(na * nm) || 1);
    const pa = a.pr || (a.pr = prof(a)), pm = m.pr || (m.pr = prof(m)); return .5 * cos + .25 * corr(pa[0], pm[0]) + .25 * corr(pa[1], pm[1]) - 1.2 * Math.abs(a.mean - m.mean); }
  function renderPart(ch) { if (RC[ch]) return RC[ch]; const S = 64, cv = document.createElement("canvas"); cv.width = S; cv.height = S; const ctx = cv.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, S, S); ctx.fillStyle = "#000"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `56px ${fontStack}`; ctx.fillText(ch, S / 2, S / 2 + 2);
    const d = ctx.getImageData(0, 0, S, S).data, g = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) g[i] = d[i * 4] < 128 ? 1 : 0; const bb = inkBox(g, S, S); return RC[ch] = bb ? toMap(g, S, S, bb) : null; }
  async function simRank(s, c, pool) { const G = await glyphs(c); if (!G.length || !s.sel.length) return null; const sb = selBox(s), maps = [];
    const JIT = [[0, 0, 1, 1], [0, -.12, 1, 1], [0, .12, 1, 1], [-.12, 0, 1, 1], [.12, 0, 1, 1], [0, 0, 1.2, 1.2], [0, 0, .85, .85], [0, -.08, 1, 1.25], [0, .08, 1, 1.25]];
    G.forEach(o => { const [bx, by, bw, bh] = o.bb, L = [];
      JIT.forEach(([dx, dy, sx2, sy2]) => { const cw = sb[2] * sx2, chh = sb[3] * sy2, cx0 = sb[0] + sb[2] / 2 + dx * sb[2] - cw / 2, cy0 = sb[1] + sb[3] / 2 + dy * sb[3] - chh / 2;
        const rx = Math.floor(bx + Math.max(0, cx0) * bw), ry = Math.floor(by + Math.max(0, cy0) * bh), rw = Math.max(2, Math.round(Math.min(cw, 1) * bw)), rh = Math.max(2, Math.round(Math.min(chh, 1) * bh));
        const sub = new Uint8Array(rw * rh); for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { const X = rx + x, Y = ry + y; if (X < o.W && Y < o.H) sub[y * rw + x] = o.g[Y * o.W + X]; }
        const b2 = inkBox(sub, rw, rh); if (b2) L.push(toMap(sub, rw, rh, b2)); });
      if (L.length) maps.push([L, o.wt]); });
    if (!maps.length) return null; const sc = new Map();
    pool.forEach(ch => { const m = renderPart(ch); if (!m) return; let t = 0, wt = 0; maps.forEach(([L, w]) => { let best = -9; L.forEach(a => { const v = simOf(a, m); if (v > best) best = v; }); t += best * w; wt += w; }); sc.set(ch, t / wt); });
    return sc; }
  const PS = {};
  function slotPos(s) { if (!s.sel.length) return null; const par = getAt(s, s.sel.slice(0, -1)); return par && par.op ? [par.op, s.sel[s.sel.length - 1]] : null; }
  function posStats(op, i) { const k = op + i; if (PS[k]) return PS[k]; const m = new Map(); if (!IX) return m;
    for (const [ch, ids] of IX.S) { if (IX.O.get(ch) !== op) continue; const t = top(ids)[i]; if (!t) continue; const a = chars(t); const x = a.length === 1 ? a[0] : null; if (x) m.set(x, (m.get(x) || 0) + 1); }
    return PS[k] = m; }
  function rankFor(s, c, list) { const sp = slotPos(s); if (!sp) return list; const m = posStats(sp[0], sp[1]);
    const here = new Set(); Object.values(c.v || {}).concat((c.cand || []).map(k => ({ c: k[0] }))).forEach(v => { const x = v.c || ""; const ids = x.length === 1 && IX ? IX.S.get(x) : (x.startsWith("〔") ? x.slice(1, -1) : ""); if (ids && ids[0] === sp[0]) { const t = top(ids)[sp[1]]; if (t) here.add(chars(t).length === 1 ? t : chars(t)[0]); } });
    return list.map((x, j) => [x, (here.has(x) ? 1e6 : 0) + (m.get(x) || 0), j]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]); }
  const TOP = 5;
  function cut(s, key, arr, render) { const all = !!s.more[key], L = all ? arr : arr.slice(0, TOP);
    return L.map(render).join("") + (arr.length > TOP ? `<button type="button" class="quiet cpmore" data-cp="more" data-v="${key}">${all ? "收起" : "展開其餘 " + (arr.length - TOP) + " 個"}</button>` : ""); }
  const pbtn = x => `<button type="button" class="cpp" data-cp="part" data-v="${esc(x)}">${esc(x)}</button>`;
  let FOC = null;   /* 11/22 Jun：點格子後直接打字——重畫後把游標放回藍框格子 */
  function rer() { try { UI.rerender(null); } catch (e) {} if (FOC) { const id = FOC; FOC = null; setTimeout(() => { const i = document.querySelector(`.cpbox[data-cid="${CSS.escape(id)}"] .cpsi`); if (i) { i.focus({ preventScroll: true }); i.select(); } }, 0); } }
  function typeIn(t) { if (!t.isConnected) return; const box = t.closest(".cpbox"); if (!box) return; const id = box.dataset.cid, s = st(id), old = getAt(s, s.sel);
    const L = chars(t.value).filter(c => c.codePointAt(0) >= 0x2E80 && c !== old); const x = L[L.length - 1];
    if (!x) { if (typeof old === "string" && t.value !== old && !t.value) return; t.value = typeof old === "string" ? old : ""; return; }
    snap(s); LASTC = id; LASTT = Date.now(); setAt(s, s.sel, x); nextEmpty(s); FOC = id; rer(); }
  document.addEventListener("input", e => { const t = e.target; if (t.matches && t.matches(".cpsi") && !e.isComposing && !t._comp) typeIn(t); });
  document.addEventListener("compositionstart", e => { if (e.target.matches && e.target.matches(".cpsi")) e.target._comp = true; });
  document.addEventListener("compositionend", e => { const t = e.target; if (t.matches && t.matches(".cpsi")) { t._comp = false; t._compEnd = Date.now(); typeIn(t); } });
  document.addEventListener("keydown", e => { const t = e.target; if (!t.matches || !t.matches(".cpsi") || e.isComposing || t._comp || e.keyCode === 229 || Date.now() - (t._compEnd || 0) < 120) return;   /* 11/23：注音刪字（Safari 先結束組字才送 ⌫）不可當成刪格子 */
    if ((e.key === "Backspace" || e.key === "Delete") && !e.metaKey && !e.ctrlKey) { e.preventDefault(); const box = t.closest(".cpbox"), id = box.dataset.cid, s = st(id); snap(s); if (getAt(s, s.sel)) setAt(s, s.sel, ""); else delSlot(s); LASTC = id; LASTT = Date.now(); FOC = id; rer(); }
    else if (e.key === "Escape") t.blur(); });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-cp]"); if (!b || b.tagName === "INPUT") return; const box = b.closest(".cpbox") || b.closest(".cvtop"); if (!box) return;
    const id = box.dataset.cid, s = st(id), v = b.dataset.v, a = b.dataset.cp; LASTC = id; LASTT = Date.now();
    if (a === "posx") { e.stopPropagation(); try { const K = D().coll = D().coll || {}, o = K[id] = K[id] || {}, X = o.posx = o.posx || {}, now = Date.now(); if (X[v]) delete X[v]; else X[v] = now; o.at = now;
      (D().log = D().log || []).push({ at: now, act: X[v] ? "五本校字：位置不對" : "五本校字：取消位置不對", id, ed: v }); UI.changed(); UI.toast(X[v] ? v + "：已標「位置不對」；按確認後這輪結束，Claude 重找位置，下一輪放回清單" : v + "：已取消「位置不對」"); } catch (er) { console.error(er); } rer(); return; }
    if (a === "undo" || a === "redo") { step(s, a === "redo"); FOC = id; rer(); return; }
    if (["op", "slot", "part", "clr", "reset", "del", "wrap"].includes(a)) snap(s);
    if (a === "wrap") { const n = getAt(s, s.sel);   /* E20CP：包一層 ⿾／⿿；已經是同一個就拿掉 */
      if (n && typeof n === "object" && n.op === v) setAt(s, s.sel, n.kids[0]); else if (!s.sel.length && n && typeof n === "object" && !n.op && n.kids.filter(x => x !== "").length <= 1) s.root = { op: v, kids: [n.kids.find(x => x !== "") || ""] }; else setAt(s, s.sel, { op: v, kids: [n == null ? "" : n] });
      FOC = id; rer(); return; }
    if (a === "load") { snap(s); const r = parseIds(v); if (r) { s.root = r; s.sel = [0]; s.more = {}; } LASTC = id; FOC = id; rer(); return; }
    if (a === "del") { e.stopPropagation(); delSlot(s); LASTC = id; FOC = id; rer(); return; }
    if (a === "pickall") { const inp = document.getElementById("cin"), go = document.querySelector('[data-a="cset"][data-v="改"]'); if (!inp || !go) return; inp.value = v; go.click(); setTimeout(() => document.querySelector('[data-a="cverall"]')?.click(), 0); return; }   /* 11/23 Jun：定本與各本一次套用 */
    if (a === "pick") { const inp = document.getElementById("cin"), go = document.querySelector('[data-a="cset"][data-v="改"]'); if (!inp || !go) return; inp.value = v; go.click(); return; }
    if (a === "tog") { s.open = !s.open; if (s.open) load(rer); }
    else if (a === "rad") s.radOpen = !s.radOpen;
    else if (a === "more") s.more[v] = !s.more[v];
    else if (a === "op") { const n = getAt(s, s.sel);
      if (!s.sel.length) { if (!v) { s.root = { op: "", kids: s.root.kids.length ? s.root.kids : ["", ""] }; } else { const k = s.root.kids.slice(0, arity(v)); while (k.length < arity(v)) k.push(""); s.root = { op: v, kids: k }; s.sel = [0]; } }
      else if (typeof n === "string") { if (v) { const k = [n]; while (k.length < arity(v)) k.push(""); setAt(s, s.sel, { op: v, kids: k }); s.sel = s.sel.concat(n ? 1 : 0); } }
      else if (v) { n.op = v; n.kids = n.kids.slice(0, arity(v)); while (n.kids.length < arity(v)) n.kids.push(""); } }
    else if (a === "slot") { e.stopPropagation(); s.sel = JSON.parse(v); s.more = {}; }
    else if (a === "part") { const n = getAt(s, s.sel); if (typeof n === "string") { setAt(s, s.sel, v); nextEmpty(s); } else { const L = leaves(n, s.sel, []).find(x => !x[1]); if (L) { setAt(s, L[0], v); s.sel = L[0]; nextEmpty(s); } } }
    else if (a === "clr") setAt(s, s.sel, "");
    else if (a === "reset") { s.root = { op: "", kids: ["", ""] }; s.sel = []; }
    if (["op", "slot", "part", "clr"].includes(a)) FOC = id;
    rer();
  });
  document.addEventListener("change", e => { const t = e.target; if (!t.matches || !t.matches('[data-cp="type"]')) return; const box = t.closest(".cpbox"), s = st(box.dataset.cid), x = chars(t.value.trim())[0]; if (!x) return; snap(s); LASTC = box.dataset.cid; LASTT = Date.now(); if (typeof getAt(s, s.sel) === "string") { setAt(s, s.sel, x); nextEmpty(s); } rer(); });
  /* 11/22 Jun：組字器可以復原（⌘Z／Ctrl+Z）、重做（⌘⇧Z／Ctrl+Y）；最近 2 分鐘內動過組字器時，快捷鍵先給組字器用 */
  let LASTC = null, LASTT = 0;
  const cur = s => JSON.stringify({ r: s.root, l: s.sel });
  function snap(s) { (s.ph = s.ph || []).push(cur(s)); if (s.ph.length > 200) s.ph.shift(); s.fh = []; }
  function step(s, redo) { const A = redo ? (s.fh = s.fh || []) : (s.ph = s.ph || []), B = redo ? (s.ph = s.ph || []) : (s.fh = s.fh || []); const x = A.pop(); if (!x) return false; B.push(cur(s)); const o = JSON.parse(x); s.root = o.r; s.sel = o.l; s.more = {}; return true; }
  document.addEventListener("keydown", e => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return; const k = e.key.toLowerCase(); if (k !== "z" && k !== "y") return;
    const t = e.target; if (t && t.matches && t.matches("input:not([data-cp]),textarea")) return;
    if (!LASTC || Date.now() - LASTT > 120000 || !ST[LASTC] || !ST[LASTC].open || !document.querySelector(`.cpbox[data-cid="${CSS.escape(LASTC)}"]`)) return;
    const redo = k === "y" || e.shiftKey, s = ST[LASTC]; if (!((redo ? s.fh : s.ph) || []).length) return;
    e.preventDefault(); e.stopImmediatePropagation(); step(s, redo); LASTT = Date.now(); FOC = LASTC; rer();
  }, true);
  /* 11/22 Jun：格子、整組都能拖到別的格子上互換位置（拖過 6px 才算拖；拖到自己裡面不動） */
  let DR = null;
  const pathOf = el => { const t = el && el.closest && el.closest('.cptree [data-cp="slot"], .cptree .cpw'); if (!t) return null; return { el: t, p: JSON.parse(t.dataset.v || t.dataset.path) }; };
  document.addEventListener("pointerdown", e => { if (e.button !== 0 || e.target.closest(".cpx")) return; const h = pathOf(e.target); if (!h) return; const box = h.el.closest(".cpbox"); DR = { id: box.dataset.cid, from: h.p, el: h.el, x: e.clientX, y: e.clientY, on: false }; });
  document.addEventListener("pointermove", e => { if (!DR) return; if (!DR.on) { if (Math.hypot(e.clientX - DR.x, e.clientY - DR.y) < 6) return; DR.on = true; DR.el.classList.add("cpdrag"); document.documentElement.classList.add("cpdragging"); const a = document.activeElement; if (a && a.blur && a.matches(".cpsi")) a.blur(); }
    e.preventDefault(); document.querySelectorAll(".cpdrop").forEach(x => x.classList.remove("cpdrop")); const h = pathOf(document.elementFromPoint(e.clientX, e.clientY)); if (h && h.el.closest(".cpbox")?.dataset.cid === DR.id && ok(DR.from, h.p)) h.el.classList.add("cpdrop"); });
  const pre = (a, b) => a.length <= b.length && a.every((x, i) => x === b[i]);
  const ok = (a, b) => !pre(a, b) && !pre(b, a);
  function swap(s, a, b) { const A = JSON.parse(JSON.stringify(getAt(s, a))), B = JSON.parse(JSON.stringify(getAt(s, b))); setAt(s, a, B); setAt(s, b, A); }
  document.addEventListener("pointerup", e => { if (!DR) return; const d = DR; DR = null; document.documentElement.classList.remove("cpdragging"); document.querySelectorAll(".cpdrop,.cpdrag").forEach(x => x.classList.remove("cpdrop", "cpdrag")); if (!d.on) return;
    const h = pathOf(document.elementFromPoint(e.clientX, e.clientY)); const kill = ev => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener("click", kill, { capture: true, once: true }); setTimeout(() => document.removeEventListener("click", kill, { capture: true }), 50);
    if (!h || h.el.closest(".cpbox")?.dataset.cid !== d.id || !ok(d.from, h.p)) return; const s = st(d.id); snap(s); swap(s, d.from, h.p); s.sel = h.p; s.more = {}; LASTC = d.id; LASTT = Date.now(); FOC = d.id; rer(); });
  document.addEventListener("pointercancel", () => { if (DR) { DR = null; document.documentElement.classList.remove("cpdragging"); document.querySelectorAll(".cpdrop,.cpdrag").forEach(x => x.classList.remove("cpdrop", "cpdrag")); } });
  /* 11/22 Jun：組字器右下放三本影像比對，各自可縮放、拖曳，確認單字位置（紅框＝本題那一字） */
  const VS = {}, SHEET = {};
  const NOIMG = { complete: false, naturalWidth: 0 };   /* I24SHEET */
  function sheetM(m) { return (m && m[3] > 0 && m[4] > 0) ? sheet(m[0]) : NOIMG; }
  function sheet(n) { if (!SHEET[n]) SHEET[n] = M16img((window.AU || String)("img/q5c/c" + n + ".jpg"), "high"); return SHEET[n]; }   /* M16BYG */
  function imgCmp(c) { const M = (window.COLLIMG || {})[c.id]; if (!M) return "";
    const O16 = ["宮內廳", "白雲觀", "中華", "涵芬樓", "三家本"], eds = (c.eds || Object.keys(c.v || {})).filter(e => c.v[e]).sort((a, b) => (O16.indexOf(a) + 1 || 99) - (O16.indexOf(b) + 1 || 99));   /* v16：三本影像比對照 宮內廳→白雲觀→中華 */
    setTimeout(drawAll, 0);
    return `<div class="cph">5. 三本影像比對（⌘／Ctrl＋滾輪或兩指捏合縮放；放大後可拖曳、滾輪移動；可一路縮到整頁；雙擊或⟲回到本字；紅框是本題那一字；藍虛線＝這本沒有這個字，只標相對位置）</div><div class="cpimg">` + eds.map(e => `<div class="cpv${(() => { try { return (((D().coll || {})[c.id] || {}).posx || {})[e] ? " posx" : ""; } catch (_) { return ""; } })()}"><div class="cpvh"><b>${esc(e)}</b><span class="cpvr">${esc((c.v[e] || {}).c || "")}</span><span class="cpvb"><button type="button" class="quiet" data-cpz="-" aria-label="縮小">－</button><button type="button" class="quiet" data-cpz="0" aria-label="回原位">⟲</button><button type="button" class="quiet" data-cpz="+" aria-label="放大">＋</button><button type="button" class="quiet" data-cpz="all" aria-label="看整頁" title="看整頁">整頁</button>${M[e] ? posBtn(c, e) : ""}</span></div>${M[e] ? `<canvas class="cpcv" data-ci="${esc(c.id)}" data-ed="${esc(e)}"></canvas>` : `<p class="tvleg">${esc(window.NOIMG(c, e))}</p>`}</div>`).join("") + `</div>`; }
  /* 11/22 Jun：上面三本卡片直接用可縮放影像（取代小切圖），一件事只做一次 */
  function cell(c, e) { const M = ((window.COLLIMG || {})[c.id] || {})[e]; if (!M) return ""; let px = false; try { px = !!((((D().coll || {})[c.id] || {}).posx || {})[e]); } catch (_) {}
    setTimeout(drawAll, 0);
    return `<div class="cpv cvtop${px ? " posx" : ""}" data-cid="${esc(c.id)}"><div class="cpvb"><button type="button" class="quiet" data-cpz="-" aria-label="縮小" title="縮小">－</button><button type="button" class="quiet" data-cpz="0" aria-label="回本字" title="回到本字（或雙擊影像）">⟲</button><button type="button" class="quiet" data-cpz="+" aria-label="放大" title="放大">＋</button><button type="button" class="quiet" data-cpz="all" title="看整頁">整頁</button>${posBtn(c, e)}</div><canvas class="cpcv" data-ci="${esc(c.id)}" data-ed="${esc(e)}" title="⌘／Ctrl＋滾輪或兩指縮放；拖曳移動；雙擊回本字。紅框＝本題那一字；藍虛線＝這本沒有這個字，只標相對位置"></canvas></div>`; }
  window.CMPV = { cell, drawAll: () => drawAll() };
  /* 11/22 Jun：每本影像旁一個「位置不對」——這本配到的不是同一處時按，Claude 會重找 */
  function posBtn(c, e) { let o = {}; try { o = ((D().coll || {})[c.id] || {}).posx || {}; } catch (_) {} const on = !!o[e];
    return `<button type="button" class="cposx${on ? " on" : ""}" data-cp="posx" data-v="${esc(e)}" aria-pressed="${on}" title="這本配到的位置不是同一處（Claude 會重找）；再按一次取消">${on ? "✓ 位置不對" : "位置不對"}</button>`; }
  const key = cv => cv.dataset.ci + "|" + cv.dataset.ed;
  const meta = cv => ((window.COLLIMG || {})[cv.dataset.ci] || {})[cv.dataset.ed];
  /* 11/22 Jun：可縮小到整頁看位置。座標用原頁像素：底圖＝整頁縮圖（img/q5p），本字附近再疊清楚的切圖（img/q5c）
     m：0 圖號 1-4 切圖在大圖的位置 5-8 本字框(切圖像素) 9 頁 10-11 切圖左上(原頁) 12 縮放 13-14 原頁寬高 15 不畫框（中華無此字時只看位置，不亂框） */
  const PAGE = {};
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
    if (!all) return; if (M16def.size) M16flush(); if (cur) M16pre(cur); }
  /* IMG-16.0：本頁、鄰頁的圖與拼接都向影像層要（檔號 id）；頁表那一頁的寬高和本卡座標（m[13]×m[14]）一致才用，否則照舊用 q5p */
  const dzS = m => { if (!window.DZI) return null; const q = DZI.byNo(String(m[9])); if (!q || q.W !== m[13] || q.H !== m[14]) return null; return DZI.strip(q); };
  /* P19IDS：本頁影像＝本卡座標所在的那張（同檔號有舊盲測頁與 r 頁時，用 r 頁；判定：r 頁原圖＝本卡校字整頁圖 img/q5p） */
  function ownSrc(p) { const AUf = window.AU || String, q5 = AUf("img/q5p/" + p + ".jpg"), q = window.DZI && DZI.pageNo(p); if (!q) return q5; if (q.q5p) return q.best;
    const r = (window.PAGES || []).find(x => x.id === String(p) + "r");
    if (r && q.id !== r.id && (r.src === q5 || AUf(r.src) === q5)) { const pr = DZI.page(r); return pr && pr.best || q5; }
    return q.best; }
  window.__CMPOWN = ownSrc;
  function pageImg(p) { if (!PAGE[p]) PAGE[p] = M16img(ownSrc(p), "high"); return PAGE[p]; }   /* M16BYG：同網址共用 */   /* P19IDS：原本 DZI.pageNo(p).best */
  const pbox = m => [m[10] + m[5] / m[12], m[11] + m[6] / m[12], m[7] / m[12], m[8] / m[12]];
  /* 11/22 Jun「白雲觀沒有全部的影像」：白雲觀一個檔只有半葉，左右接上前後頁（下一頁在左、上一頁在右） */
  /* comp4（11/24 15:06 Jun「校字跨頁沒拼頁」）：鄰頁一律照 window.NBX（nbx4.js）接：白雲觀、中華＝前後頁邊對邊；宮內廳＝相鄰張照實際重疊對齊（重疊段取中線為接縫，接縫兩邊各用各的照片，不重複）。
     n：鄰頁 {id,u 圖,x,y,w,h 鄰頁整張在本頁原像素的位置,c0,c1 只畫本頁 x 這一段}；c：本頁自己只畫 x 這一段。NBX 沒有這頁時照舊（白雲觀 Q5PS 前後頁）。 */
  function nbs(m) { const S = dzS(m); if (S) return S.segs.filter(sg => sg.k !== "C").map(sg => ({ id: sg.pid || sg.k, u: sg.src, x: sg.x, y: sg.y, w: sg.w, h: sg.h, c0: sg.a, c1: sg.b, img: true, dz: 1 }));   /* IMG-16.0／B1：重疊段只畫前一張 */
    const p = String(m[9]), X = (window.NBX || {})[p]; if (X) return X.n.map(o => ({ ...o, img: true }));
    const PS = window.Q5PS || {}, r = []; const mm = /^byg-(\d+)$/.exec(p); if (!mm) return r; const n = +mm[1];
    [[n + 1, -1], [n - 1, 1]].forEach(([q, side]) => { const id = "byg-" + q, z = PS[id]; if (!z) return; const w = z[0] * m[14] / z[1]; r.push({ id, w, h: m[14], y: 0, x: side < 0 ? -w : m[13], c0: side < 0 ? -w : m[13], c1: side < 0 ? 0 : m[13] + w, ln: 1 }); }); return r; }
  function selfClip(m) { const S = dzS(m); if (S) return [S.sL, S.sR];
    const X = (window.NBX || {})[String(m[9])]; return X && X.c ? X.c : [0, m[13]]; }
  const NIMG = {};
  function nbImg(o, later) { if (!o.u) return pageImg(o.id); const u = (window.AU || String)(o.u); if (later && !IMU.has(u)) { M16defer(u); return NOIMG; } return M16img(u, "auto"); }   /* M16BYG：later＝這段現在看不到，等本頁圖到了再載 */
  function ext(m) { let x0 = 0, x1 = m[13]; nbs(m).forEach(o => { x0 = Math.min(x0, o.c0); x1 = Math.max(x1, o.c1); }); return [x0, x1]; }
  function fitOf(cv, m) { const W = cv.clientWidth, H = cv.clientHeight, [x0, x1] = ext(m), s = Math.min(W / (x1 - x0), H / m[14]); return { s, x: (W - (x1 - x0) * s) / 2 - x0 * s, y: (H - m[14] * s) / 2, u: 1, all: 1 }; }
  const maxS = m => m[12] * 4;
  function homeOf(cv, m) { const W = cv.clientWidth, H = cv.clientHeight, b = pbox(m), f = fitOf(cv, m);
    /* comp4：框只框到頁邊殘筆（宮內廳 0008 左緣殘筆，框寬 30–66px）時，開題放大倍率照一般字大小算（頁高 1/25），不會放大到只看見一筆 */
    const tiny = !/^zh-/.test(String(m[9])) && Math.max(b[2], b[3]) < m[14] / 60, bw = tiny ? m[14] / 25 : b[2], bh = tiny ? m[14] / 25 : b[3];
    const s = Math.max(f.s, Math.min(maxS(m), W / (bw * 6), H / (bh * 7))); return { s, x: W / 2 - (b[0] + b[2] / 2) * s, y: H / 2 - (b[1] + b[3] / 2) * s, u: 0 }; }
  /* comp3（11/24 Jun「開題時字在影像正中央」安全版）：開題先把本字放正中央；若因字靠頁邊而露白超過卡片一半，才往頁內推到露白剛好一半為止（不會整片空白）。
     拖曳、縮放時最多只露到開題時那麼多白（ox、oy），「整頁」照原樣置中整頁。 */
  function rngX(cv, m, s) { const W = cv.clientWidth, [x0, x1] = ext(m), w = (x1 - x0) * s; return w <= W ? [(W - w) / 2 - x0 * s, (W - w) / 2 - x0 * s] : [W - w - x0 * s, -x0 * s]; }
  function rngY(cv, m, s) { const H = cv.clientHeight, h = m[14] * s; return h <= H ? [(H - h) / 2, (H - h) / 2] : [H - h, 0]; }
  function cover(cv, m, v) { const W = cv.clientWidth, H = cv.clientHeight, [x0, x1] = ext(m), L = Math.max(0, v.x + x0 * v.s), R = Math.min(W, v.x + x1 * v.s), T = Math.max(0, v.y), B = Math.min(H, v.y + m[14] * v.s); return W && H ? Math.max(0, R - L) * Math.max(0, B - T) / (W * H) : 1; }
  function home3(cv, m) { const h = homeOf(cv, m), [xl, xh] = rngX(cv, m, h.s), [yl, yh] = rngY(cv, m, h.s), c = { x: Math.min(xh, Math.max(xl, h.x)), y: Math.min(yh, Math.max(yl, h.y)) };
    let t = 1; if (cover(cv, m, h) < 0.5) { let lo = 0, hi = 1; for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (cover(cv, m, { s: h.s, x: c.x + (h.x - c.x) * mid, y: c.y + (h.y - c.y) * mid }) >= 0.5) lo = mid; else hi = mid; } t = lo; }
    const v = { s: h.s, x: c.x + (h.x - c.x) * t, y: c.y + (h.y - c.y) * t, u: 0 }; v.ox = Math.max(0, v.x - xh, xl - v.x); v.oy = Math.max(0, v.y - yh, yl - v.y); return v; }
  function view(cv) { const k = key(cv), m = meta(cv); if (!m) return null; if (!VS[k]) VS[k] = home3(cv, m); return VS[k]; }
  function draw(cv) { const m = meta(cv); if (!m) return; const d = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = "#e5e7eb"; g.fillRect(0, 0, W, H); const v = view(cv); g.imageSmoothingQuality = "high";
    const S22 = dzS(m); let SX;
    if (S22 && DZI.drawStrip) {   /* G22STRIP：和題卡、整頁、逐字同一套折線接縫＋位移分帶 */
      const C = S22.segs[0], own = pageImg(m[9]), seen = new Set(S22.segs.filter(sg => sg.k !== "C" && sg.b > sg.a && v.x + sg.a * v.s < W && v.x + sg.b * v.s > 0).map(sg => sg.src));   /* M16BYG：畫面看得到的鄰頁段先載 */
      DZI.drawStrip(g, S22, v, src => src === C.src ? own : nbImg({ u: src }, !seen.has(src)), m[14]);
      const im = sheetM(m); if (im.complete && im.naturalWidth) { g.save(); g.beginPath();
        if (C.clip) C.clip.forEach((pt, i) => { const px = v.x + pt[0] * v.s, py = v.y + Math.max(-1e5, Math.min(1e5, pt[1])) * v.s; i ? g.lineTo(px, py) : g.moveTo(px, py); }); else g.rect(v.x + C.a * v.s, -1e5, (C.b - C.a) * v.s, 2e5);
        g.closePath(); g.clip(); g.drawImage(im, m[1], m[2], m[3], m[4], v.x + m[10] * v.s, v.y + m[11] * v.s, m[3] / m[12] * v.s, m[4] / m[12] * v.s); g.restore(); }
      SX = S22.seams.map(z => z.poly ? DZI.pxAt(z.poly, pbox(m)[1] + pbox(m)[3] / 2) : z.x); cv.dataset.dz22 = "1";
      { const ks = new Set(S22.segs.map(sg => sg.k)), XL = v.x + S22.x0 * v.s, XR = v.x + S22.x1 * v.s, cc = (window.COLL || []).find(x => x.id === cv.dataset.ci), gap = cc && /缺拍/.test(JSON.stringify((cc.v || {})[cv.dataset.ed] || "") + (cc.n || "") + (cc.why || ""));
        const GN = side => (window.gapNote && window.gapNote(m[9], side)) || null, why = [];   /* H23GAP：缺拍字樣查 gap23.js（帖號、張號、依據） */
        const lab = (x0, x1, side) => { const w = x1 - x0; if (w < 28) return; const gn = GN(side), t = gn ? gn.t : gap ? ["宮內廳缺拍", "這一側沒有影像"] : ["這一側", "沒有影像"]; if (gn) why.push(gn.t.join("，") + "。依據：" + gn.依據 + (gn.缺口 ? "。缺口：" + gn.缺口 : ""));
          g.save(); g.fillStyle = gn ? "#4b5563" : "#6b7280"; g.font = "12px sans-serif"; g.textAlign = "center";
          const cx = (x0 + x1) / 2, cy = Math.max(16, Math.min(H - 20, v.y + m[14] * v.s / 2)), wide = t.every(s => g.measureText(s).width <= w - 6);
          if (wide) { const y0 = Math.max(14, cy - (t.length - 1) * 8); t.forEach((s, i) => g.fillText(s, cx, y0 + i * 16)); }
          else { const nc = Math.max(1, Math.floor((w - 4) / 15)), cols = t.slice(0, nc), mx = Math.max(...cols.map(s => [...s].length)), y0 = Math.max(14, cy - (mx - 1) * 7);
            cols.forEach((s, i) => { const x = cx + ((cols.length - 1) / 2 - i) * 15; [...s].forEach((ch, j) => g.fillText(ch === " " ? "" : ch, x, y0 + j * 14)); }); }
          g.restore(); };
        if (!ks.has("L") && XL > 0) lab(0, XL, "L"); if (!ks.has("R") && XR < W) lab(XR, W, "R");
        cv.dataset.gapwhy = why.join("／"); cv.title = why.length ? why.join("\n") : (cv.title === cv.dataset.gaptitle ? "" : cv.title); cv.dataset.gaptitle = cv.title; cv.dataset.dzgap = (!ks.has("L") && XL > 0 ? "L" : "") + (!ks.has("R") && XR < W ? "R" : ""); }
    } else {
    nbs(m).forEach(o => { const q = nbImg(o), X = v.x + o.x * v.s, Y = v.y + (o.y || 0) * v.s, Wd = o.w * v.s, Hd = (o.h || m[14]) * v.s, C0 = v.x + o.c0 * v.s, C1 = v.x + o.c1 * v.s;
      g.save(); g.beginPath(); g.rect(C0, -1e5, C1 - C0, 2e5); g.clip();
      if (q.complete && q.naturalWidth) g.drawImage(q, 0, 0, q.naturalWidth, q.naturalHeight, X, Y, Wd, Hd); else { g.fillStyle = "#fff"; g.fillRect(X, Y, Wd, Hd); } g.restore();
    });   /* B1-16.0：接縫改在全部影像畫完後畫（藍虛線），見下 */
    { const [s0, s1] = selfClip(m), pg = pageImg(m[9]); g.save(); g.beginPath(); g.rect(v.x + s0 * v.s, -1e5, (s1 - s0) * v.s, 2e5); g.clip();
      if (pg.complete && pg.naturalWidth) g.drawImage(pg, 0, 0, pg.naturalWidth, pg.naturalHeight, v.x, v.y, m[13] * v.s, m[14] * v.s); else { g.fillStyle = "#fff"; g.fillRect(v.x, v.y, m[13] * v.s, m[14] * v.s); } g.restore(); }
    const im = sheetM(m); if (im.complete && im.naturalWidth) g.drawImage(im, m[1], m[2], m[3], m[4], v.x + m[10] * v.s, v.y + m[11] * v.s, m[3] / m[12] * v.s, m[4] / m[12] * v.s);
    SX = nbs(m).filter(o => o.ln || o.dz).map(o => o.x < 0 ? o.c1 : o.c0); g.save(); g.setLineDash([12, 8]); g.strokeStyle = "#2563eb"; g.lineWidth = 2; SX.forEach(x => { const sx = v.x + x * v.s; g.beginPath(); g.moveTo(sx, v.y); g.lineTo(sx, v.y + m[14] * v.s); g.stroke(); }); g.restore();
    }   /* G22STRIP 舊畫法結束 */   /* B1-16.0：接縫一律藍虛線（以前灰實線） */
    cv.dataset.dzw = "校字卡"; cv.dataset.dzp = String(m[9]); cv.__dzv = { x: v.x, y: v.y, s: v.s, box: pbox(m), seams: SX };
    const b = pbox(m);
    if (!m[15]) { g.strokeStyle = "#dc2626"; g.lineWidth = 2; g.strokeRect(v.x + b[0] * v.s - 2, v.y + b[1] * v.s - 2, b[2] * v.s + 4, b[3] * v.s + 4); }
    else { /* 11/22 Jun「影像完全不同位置」：沒有這個字的那本，用藍色虛線標出相對位置（不是字框） */
      const X = v.x + b[0] * v.s, Y = v.y + b[1] * v.s, W = b[2] * v.s, H = b[3] * v.s; g.save(); g.setLineDash([6, 4]); g.strokeStyle = "#2563eb"; g.lineWidth = 2; g.strokeRect(X - 3, Y - 3, W + 6, H + 6); g.setLineDash([]);
      const t = "相對位置（無此字）"; g.font = "12px sans-serif"; const tw = g.measureText(t).width + 8; g.fillStyle = "rgba(37,99,235,.9)"; g.fillRect(X - 3, Math.max(0, Y - 21), tw, 17); g.fillStyle = "#fff"; g.fillText(t, X + 1, Math.max(13, Y - 8)); g.restore(); } }
  function drawAll() { document.querySelectorAll("canvas.cpcv").forEach(draw); M16gate(); }   /* M16BYG */
  function zoomCv(cv, k, cx, cy) { const m = meta(cv); if (!m) return; const v = view(cv), f = fitOf(cv, m), r = cv.getBoundingClientRect();
    if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; } const px = cx - r.left, py = cy - r.top, ns = Math.max(f.s, Math.min(maxS(m), v.s * k));
    v.x = px - (px - v.x) * ns / v.s; v.y = py - (py - v.y) * ns / v.s; v.s = ns; v.u = 1; v.all = 0; VS[key(cv)] = v; clampCv(cv); draw(cv); }
  function clampCv(cv) { const m = meta(cv), v = VS[key(cv)]; if (!m || !v) return; const ox = v.all ? 0 : v.ox || 0, oy = v.all ? 0 : v.oy || 0, [xl, xh] = rngX(cv, m, v.s), [yl, yh] = rngY(cv, m, v.s);
    v.x = Math.min(xh + ox, Math.max(xl - ox, v.x)); v.y = Math.min(yh + oy, Math.max(yl - oy, v.y)); }
  document.addEventListener("wheel", e => { const cv = e.target.closest && e.target.closest("canvas.cpcv"); if (!cv) return;
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomCv(cv, Math.exp(-e.deltaY * 0.004), e.clientX, e.clientY); return; }
    const v = VS[key(cv)]; if (!v) return; e.preventDefault(); v.x -= e.deltaX; v.y -= e.deltaY; v.u = 1; clampCv(cv); draw(cv); }, { passive: false });
  const PP = new Map(); let pcv = null, plast = null, ppinch = null;
  document.addEventListener("pointerdown", e => { const cv = e.target.closest && e.target.closest("canvas.cpcv"); if (!cv || e.button > 0) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    PP.set(e.pointerId, { x: e.clientX, y: e.clientY }); pcv = cv; plast = { x: e.clientX, y: e.clientY }; if (PP.size === 2) { const [a, b] = [...PP.values()]; ppinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  document.addEventListener("pointermove", e => { if (!pcv || !PP.has(e.pointerId)) return; PP.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (PP.size === 2 && ppinch) { const [a, b] = [...PP.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoomCv(pcv, d / ppinch, (a.x + b.x) / 2, (a.y + b.y) / 2); ppinch = d; return; }
    const v = VS[key(pcv)]; if (!v) return; v.x += e.clientX - plast.x; v.y += e.clientY - plast.y; plast = { x: e.clientX, y: e.clientY }; v.u = 1; clampCv(pcv); draw(pcv); });
  const pup = e => { PP.delete(e.pointerId); if (PP.size < 2) ppinch = null; if (!PP.size) pcv = null; };
  document.addEventListener("pointerup", pup); document.addEventListener("pointercancel", pup);
  document.addEventListener("dblclick", e => { const cv = e.target.closest && e.target.closest("canvas.cpcv"); if (!cv) return; delete VS[key(cv)]; draw(cv); });
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-cpz]"); if (!b) return; const cv = b.closest(".cpv").querySelector("canvas.cpcv"); if (!cv) return;
    if (b.dataset.cpz === "0") { delete VS[key(cv)]; draw(cv); } else if (b.dataset.cpz === "all") { const m = meta(cv); if (m) { VS[key(cv)] = fitOf(cv, m); draw(cv); } } else zoomCv(cv, b.dataset.cpz === "+" ? 1.5 : 1 / 1.5); });
  window.addEventListener("resize", () => { Object.keys(VS).forEach(k => { if (!VS[k].u || VS[k].all) delete VS[k]; }); drawAll(); });
  /* 11/23 Jun「左側欄做可搜尋字根 IDS」：給清單搜尋用，把一個字一路拆到底（含各層部件） */
  const DEEP = new Map();
  function deep(ch) { if (!IX) return new Set([ch]); if (DEEP.has(ch)) return DEEP.get(ch); const out = new Set([ch]); DEEP.set(ch, out);
    const P = IX.P.get(ch); if (P) P.forEach(k => { if (k !== ch) deep(k).forEach(x => out.add(x)); }); return out; }
  window.COMP = { html, load, deep, ready: () => !!IX };
})();

/* M16BYG 27.0：校字卡影像載入（同網址共用、本頁先載、看不到的鄰頁後載、預載下一題） */

/* M21MISS（28.0 m21，總監 12/01 21:40）：校字卡缺一本時照樣出欄：裁前一字到後一字、紅框標應出現的位置、欄下標「X無此字」 */
(function () {
  if (window.__M21) return; window.__M21 = 1;
  const css = document.createElement("style"); css.id = "m21miss";
  css.textContent = ".cimg.m21{position:relative;background-repeat:no-repeat}.cimg.m21 i.m21b{position:absolute;border:2px solid #dc2626;box-sizing:border-box;pointer-events:none}" +
    ".m21lab{font-size:12px;color:#991b1b;margin:4px 0 0;line-height:1.4}.cimg.m21none{display:flex;align-items:center;justify-content:center;min-height:80px}";
  document.head.appendChild(css);
  const E = v => String(v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const BASE = ["宮內廳", "白雲觀", "中華"];
  /* 判匡判字 36.0（12/02 00:10 收件第二節 3）：(c) 缺頁 */
  window.M21LIST = Object.assign(window.M21LIST || {}, { "z240-N301": { "宮內廳": { cat: "c", note: "宮內廳官方影像缺拍（gnt-3643-0011 與 0012 之間），不補" } } });
  window.M21EDS = c => { const R = (window.PV8D || {})[c.vol]; return R ? R.eds.filter(e => BASE.includes(e)) : []; };
  /* 找位置：以有 seq 的本為錨，找對齊欄 j，往前往後找缺的本最近的字 */
  window.M21POS = (c, ev) => { const R = (window.PV8D || {})[c.vol]; if (!R) return null; const km = R.eds.indexOf(ev); if (km < 0) return null;
    for (const ea of R.eds) { const r = (c.v || {})[ea]; if (!r || !r.p || r.seq == null) continue; const ka = R.eds.indexOf(ea), pi = (R.pages[ea] || []).indexOf(r.p); if (pi < 0) continue;
      const x = R.T[ea].findIndex(t => t[0] === pi && t[9] === r.seq); if (x < 0) continue; const j = R.C.findIndex(cc => cc[ka] === x); if (j < 0) continue;
      const tk = i => { const t = R.T[ev][i]; return { p: R.pages[ev][t[0]], b: [t[1], t[2], t[3], t[4]], z: t[5] }; };
      if (R.C[j][km] >= 0) return { have: tk(R.C[j][km]), anchor: ea };
      let a = j - 1; while (a >= 0 && R.C[a][km] < 0) a--; let b = j + 1; while (b < R.C.length && R.C[b][km] < 0) b++;
      return { P: a >= 0 ? tk(R.C[a][km]) : null, N: b < R.C.length ? tk(R.C[b][km]) : null, anchor: ea }; }
    return null; };
  /* 應出現的位置：前後字同頁同一直行＝兩字之間；否則＝前一字下方（沒有前一字＝後一字上方），大小同前（後）字 */
  const guess = (P, N) => { if (P && N && P.p === N.p) { const ov = Math.min(P.b[0] + P.b[2], N.b[0] + N.b[2]) - Math.max(P.b[0], N.b[0]);
      if (ov > Math.min(P.b[2], N.b[2]) * .3 && N.b[1] > P.b[1]) { const y = P.b[1] + P.b[3], h = Math.max(N.b[1] - y, Math.round(P.b[3] * .4)); return { p: P.p, b: [Math.min(P.b[0], N.b[0]), y, Math.max(P.b[2], N.b[2]), h], reg: [P.b, N.b] }; } }
    if (P) return { p: P.p, b: [P.b[0], P.b[1] + P.b[3] + 2, P.b[2], P.b[3]], reg: [P.b].concat(N && N.p === P.p ? [N.b] : []) };
    if (N) return { p: N.p, b: [N.b[0], Math.max(0, N.b[1] - N.b[3] - 2), N.b[2], N.b[3]], reg: [N.b] }; return null; };
  const img = (pid, box, regs, lab) => { const p = (typeof PG !== "undefined" && PG[pid]); if (!p) return null;
    const R = regs.concat([box]), x0 = Math.min(...R.map(r => r[0])), y0 = Math.min(...R.map(r => r[1])), x1 = Math.max(...R.map(r => r[0] + r[2])), y1 = Math.max(...R.map(r => r[1] + r[3]));
    const u = Math.max(40, ...R.map(r => r[3])), pad = Math.round(u * .3), X = Math.max(0, x0 - pad), Y = Math.max(0, y0 - pad), w = Math.min(p.W, x1 + pad) - X, hh = Math.min(p.H, y1 + pad) - Y;
    const s = Math.min(220 / hh, 200 / w);
    return `<div class="cimg m21" data-m21="${E(pid)}" style="width:${Math.round(w * s)}px;height:${Math.round(hh * s)}px;background-image:url('${E(DZI.page(p).best)}');background-size:${Math.round(p.W * s)}px ${Math.round(p.H * s)}px;background-position:${-Math.round(X * s)}px ${-Math.round(Y * s)}px" role="img" aria-label="${E(lab)}">` +
      `<i class="m21b" style="left:${Math.round((box[0] - X) * s) - 2}px;top:${Math.round((box[1] - Y) * s) - 2}px;width:${Math.round(box[2] * s) + 4}px;height:${Math.round(box[3] * s) + 4}px"></i></div>`; };
  /* 可縮放影像那條路（COLLIMG，11/22 藍虛線相對位置）：欄下也標「X無此字」 */
  window.M21LAB = (c, ev) => { const r = (c.v || {})[ev]; if (!r || !/^（無此字/.test(String(r.c || ""))) return ""; const t = String(r.n || r.j || "");
    return ev === "中華" && /版心/.test(t) && !/^.{0,6}此處沒有對應字/.test(t) ? `<p class="m21lab">${E(ev)}不印版心</p>` : `<p class="m21lab">${E(ev)}無此字${t ? "（" + E(t.length > 80 ? t.slice(0, 80) + "…" : t) + "）" : ""}</p>`; };
  window.M21MISS = (c, ev) => { const L = ((window.M21LIST || {})[c.id] || {})[ev], rv = (c.v || {})[ev], rz = rv && rv.c ? String(rv.c) : "";
    if (L && L.cat === "c") return `<div class="cimg empty m21none">（缺頁）</div><p class="m21lab">${E(ev)}缺頁${L.note ? "：" + E(L.note) : ""}</p>`;
    if (L && L.cat === "b") return `<div class="cimg empty m21none">（對齊待修）</div><p class="m21lab">${E(ev)}對齊待修（判匡判字修資料中）</p>`;
    if (L && L.cat === "a" && L.p && L.b) { const h = img(L.p, L.b, L.reg || [], ev + "無此字"); if (h) return h + `<p class="m21lab">${E(ev)}無此字${L.note ? "（" + E(L.note) + "）" : ""}</p>`; }
    const rv0 = (c.v || {})[ev], nt0 = window.NOIMG ? String(NOIMG(c, ev) || "") : "", note = nt0 && nt0 !== "這本找不到同一處" ? nt0 : "";
    if (rv0 && /^（無此字/.test(String(rv0.c || "")) && rv0.p && Array.isArray(rv0.b)) { const h = img(rv0.p, rv0.b, [], ev + "無此字"); if (h) return h + `<p class="m21lab">${E(ev)}無此字${rv0.n ? "（" + E(String(rv0.n).replace(/^.{0,4}此處沒有對應字（?/, "").replace(/）$/, "")) + "）" : ""}（紅框＝應出現的位置）</p>`; }
    if (ev === "中華" && /版心/.test(note)) return `<div class="cimg empty m21none">（${E(note)}）</div><p class="m21lab">${E(ev)}不印版心</p>`;
    if (/缺拍|缺頁/.test(note)) return `<div class="cimg empty m21none">（${E(note)}）</div><p class="m21lab">${E(ev)}缺頁</p>`;
    const q = M21POS(c, ev); if (!q) { const t = window.NOIMG ? NOIMG(c, ev) : ""; return `<div class="cimg empty m21none">（${E(t && t !== "這本找不到同一處" ? t : "逐字資料找不到這一處")}）</div><p class="m21lab">${note ? E(note) : E(ev) + "無此字？（逐字資料對不上本題位置）"}</p>`; }
    if (q.have) { const h = img(q.have.p, q.have.b, [], ev); return h ? h + `<p class="m21lab">${E(ev)}此處對齊到「${E(q.have.z)}」（題目沒列這本）</p>` : null; }
    const g = guess(q.P, q.N); if (!g) return `<div class="cimg empty m21none">（找不到前後字）</div><p class="m21lab">${E(ev)}無此字（找不到前後字）</p>`;
    const h = img(g.p, g.b, g.reg, ev + "無此字"); return h ? h + `<p class="m21lab">${note ? E(note) : E(ev) + "無此字" + (rz ? "「" + E(rz) + "」" : "")}（紅框＝依前後字推估應出現的位置）</p>` : null; };
})();
