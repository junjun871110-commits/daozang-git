# 27.0 m13（總監 13:5x 決定套用；Jun 12:1x 樹狀三層規格）：三層模式下照目錄資料 v02 自己的層級。
# 原因：toc3（C6-17.0，寫於目錄只有兩層時）把目錄資料的第三層（lv2）一律壓成第二層，再把程式找的候選當第三層；
# 換成判匡判字 35.0 的 v02（已有 lv2）後，195 條已核目錄裡的第三層顯示成第二層。套這支後：已核條目照資料層級，候選仍是第三層（空心）。
import sys, os
D = sys.argv[1]; f = os.path.join(D, 'pv10.js'); s = open(f, encoding='utf-8').read()
if 'M13LV' in s: print('m13 已套'); sys.exit()
a = 'const flat = []; T.forEach(t => { flat.push({ lv: t.lv === 0 ? 0 : 1, t: t.t, col: t.col, ok: t.ok, kids: [] }); (t.kids || []).forEach(k => flat.push({ lv: 1, t: k.t, col: k.col, ok: k.ok, kids: [] })); });'
b = 'const flat = []; T.forEach(t => { flat.push({ lv: t.lv | 0, t: t.t, col: t.col, ok: t.ok, kids: [] }); (t.kids || []).forEach(k => flat.push({ lv: k.lv == null ? 2 : k.lv | 0, t: k.t, col: k.col, ok: k.ok, kids: [] })); });   /* M13LV：照目錄資料的層級 */'
assert s.count(a) == 1; s = s.replace(a, b); open(f, 'w', encoding='utf-8').write(s); print('m13 ok')
