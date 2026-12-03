# 30.0：m22 補 2 張頁表（3 張校框卡因頁不在頁表被丟掉）＋m23 K7 是符轉校框後一定停在那張校框卡＋m24 自動標需重看只標一次
import sys, os, json, re, shutil, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); 
DST = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__))
# m22 v2：不新增頁（新增會讓檔號對頁重複、標準頁位置跑掉）；改把卡片指到台上已有、同一張影像的頁（檔號相同）
MAP = {"gnt-3638-0007": ["gnt-3636-0007", "卷233"], "gnt-3642-0008": ["gnt-3640-0008", "卷239"]}
js = ("/* pg30.js（校勘台系統 30.0 m22）：判匡判字 34.0 出的 3 張校框卡（gnt-3638-0007#q34-D1、#q34-F022、gnt-3642-0008#q34-F138）的頁 id 是檔號，\n"
      "   台上這兩張影像用舊 id（gnt-3636-0007＝檔號 3638-0007 驗收頁、gnt-3640-0008＝檔號 3642-0008 盲測2），頁表查不到，卡片開台時被丟掉、Jun 看不到也答不了。\n"
      "   這裡把卡片的頁改指到同一張影像的舊 id（原 id 留在 page0），卷別記在 vol30（pv4 卷列用）。卡片 id、答案鍵都不變。必須在建頁表 PG、建 CARDS 之前載入。 */\n"
      "(function(){var M=" + json.dumps(MAP, ensure_ascii=False) + ";var P=window.PAGES||[],has=function(id){return P.some(function(p){return p&&p.id===id;});},n=0;\n"
      "if(window.JUDGE&&JUDGE.items)JUDGE.items.forEach(function(c){var m=M[c.page];if(m&&!has(c.page)&&has(m[0])){c.page0=c.page;c.page=m[0];c.vol30=m[1];n++;}});window.__PG30=n;})();\n")
open(os.path.join(DST, 'pg30.js'), 'w', encoding='utf-8').write(js)
shutil.copy(os.path.join(HERE, 'pv30.js'), os.path.join(DST, 'pv30.js'))
s4 = open(os.path.join(DST, 'pv4.js'), encoding='utf-8').read()
o4 = 'const volOfTask = t => { const c = t && t.cards && t.cards.find(x => /#fu-/.test(x.id));'
n4 = 'const volOfTask = t => { { const c0 = t && t.cards && t.cards.find(x => x.vol30); if (c0 && VOLS.includes(c0.vol30)) return c0.vol30; }   /* M22-30.0：卡片指到舊 id 頁時，卷別照卡片 */ const c = t && t.cards && t.cards.find(x => /#fu-/.test(x.id));'
assert s4.count(o4) == 1, 'o4'; open(os.path.join(DST, 'pv4.js'), 'w', encoding='utf-8').write(s4.replace(o4, n4))
h = open(os.path.join(DST, 'index.html'), encoding='utf-8').read()
a = '<script src="qimg26.js" onerror=""></script>'; assert h.count(a) == 1 and 'pg30.js' not in h
h = h.replace(a, a + '<script src="pg30.js" onerror=""></script>')
a2 = '<script src="pv18.js"'; i = h.find(a2); assert i > 0; j = h.find('</script>', i) + len('</script>'); assert 'pv30.js' not in h
h = h[:j] + '<script src="pv30.js" onerror=""></script>' + h[j:]
open(os.path.join(DST, 'index.html'), 'w', encoding='utf-8').write(h)
s = open(os.path.join(DST, 'pv18.js'), encoding='utf-8').read()
o1 = 'const j = J[c.id]; if (!j) return; const r = R[c.id]; if (r && r.at >= j.at) return;\n      R[c.id] = { at: Date.now(), why: "以前這題的卡片影像是空白的'
n1 = 'const j = J[c.id]; if (!j) return; const r = R[c.id]; if (r && (r.at >= j.at || r.by === "校勘台19.0")) return;   /* M24-30.0：只標一次；Jun 重答後不再標 */\n      R[c.id] = { at: Date.now(), why: "以前這題的卡片影像是空白的'
o2 = 'const j = J[c.id]; if (!j) return; const r = R[c.id]; if (r && r.at >= j.at) return;\n          R[c.id] = { at: Date.now(), why: "接縫改成'
n2 = 'const j = J[c.id]; if (!j) return; const r = R[c.id]; if (r && (r.at >= j.at || r.by === "校勘台20.0")) return;   /* M24-30.0：只標一次；Jun 重答後不再標（原本每次開台都重標，框237-001 永遠答不完） */\n          R[c.id] = { at: Date.now(), why: "接縫改成'
assert s.count(o1) == 1, 'o1'; assert s.count(o2) == 1, 'o2'
s = s.replace(o1, n1).replace(o2, n2); open(os.path.join(DST, 'pv18.js'), 'w', encoding='utf-8').write(s)
print('m22/m23/m24 ok')
