# 27.0 m1：是符轉來的校框題，卷別跟「來源校字卡」走，不跟頁走。
# 根因：pv4.js volOfPage(id) 取 PV4MAP.vol[id][0]；跨卷頁（例 gnt-3641-0014r＝卷236+卷237、gnt-3642-0006＝卷238+卷239）一律算前一卷。
#   卷237／卷239 的校字卡在這種頁按「是符」→ 轉出的校框題被算成卷236／卷238 → 本卷清單（visibleTasks）濾掉 → curT 被 pv15 換回本卷第一題、
#   不在第一列、okVer 鈕不在畫面 → 答不完（fu19：沒跳過去 3、不在第一列 3、答完沒算完成 3）。openTask 也會把卷列換到前一卷。
# 修法：pv4 加 volOfTask(t)：題裡有 #fu- 卡 → 用來源校字卡的卷（COLL.vol，沒有就看 id 的卷號）；其餘題照舊 volOfPage(t.page)。
#   用到「題的卷」的地方（pv4 清單／待決定數、pv5、pv15、pv18、index.html openTask）改用 volOfTask。只動卷別判斷，不碰答案與題目資料。冪等。
import sys, os
D = sys.argv[1]; TAG = 'M1FUVOL'
def ed(fn, pairs):
    f = os.path.join(D, fn); s = open(f, encoding='utf-8').read()
    if TAG in s: return 0
    for a, b in pairs:
        assert s.count(a) == 1, (fn, a[:80], s.count(a)); s = s.replace(a, b)
    open(f, 'w', encoding='utf-8').write(s); return 1
n = 0
VT = ' (window.__PV4 && __PV4.volOfTask ? __PV4.volOfTask(%s) : __PV4.volOfPage(%s.page))'
n += ed('pv4.js', [
 ('  const volOfColl = c => c.vol || ("卷" + String(c.id).slice(1, 4));\n',
  '  const volOfColl = c => c.vol || ("卷" + String(c.id).slice(1, 4));\n'
  '  /* M1FUVOL 27.0：是符轉來的校框題跟來源校字卡同卷（跨卷頁 volOfPage 只給前一卷） */\n'
  '  let fuN = -1, fuM = {}; const collById = id => { const A = window.COLL || []; if (A.length !== fuN) { fuN = A.length; fuM = {}; A.forEach(c => { fuM[c.id] = c; }); } return fuM[id]; };\n'
  '  const volOfTask = t => { const c = t && t.cards && t.cards.find(x => /#fu-/.test(x.id)); if (c) { const cid = c.id.split("#fu-")[1], cc = collById(cid), v = cc ? volOfColl(cc) : ("卷" + String(cid).slice(1, 4)); if (/^卷\\d+$/.test(v) && VOLS.includes(v)) return v; } return volOfPage(t.page); };\n'),
 ('filter(t => okV(volOfPage(t.page)))', 'filter(t => okV(volOfTask(t)))'),
 ('(v === "全部" || volOfPage(t.page) === v)), 字:', '(v === "全部" || volOfTask(t) === v)), 字:'),
 ('if (!tDone(t)) { n[volOfPage(t.page)]++;', 'if (!tDone(t)) { n[volOfTask(t)]++;'),
 ('window.__PV4 = { volOfPage, volOfColl: volC2,', 'window.__PV4 = { volOfPage, volOfTask, volOfColl: volC2,'),
])
n += ed('index.html', [('const tv = __PV4.volOfPage(t.page), cv = P().pvVol', 'const tv =' + VT % ('t', 't') + ', cv = P().pvVol /* M1FUVOL */')])
n += ed('pv15.js', [
 ('const volT = t => { const v = window.__PV4 ? __PV4.volOfPage(t.page) : "";', 'const volT = t => { const v = window.__PV4 ?' + VT % ('t', 't') + ' : ""; /* M1FUVOL */'),
 ('__PV4.volOfPage(c.page) === P().pvVol', VT.strip() % ('c', 'c') + ' === P().pvVol'),
])
n += ed('pv18.js', [
 ('  const volP = pg => (window.__PV4 ? __PV4.volOfPage(pg) : "其他");\n',
  '  const volP = pg => (window.__PV4 ? __PV4.volOfPage(pg) : "其他");\n  const volTk = t => (window.__PV4 ? (__PV4.volOfTask ? __PV4.volOfTask(t) : __PV4.volOfPage(t.page)) : "其他");   /* M1FUVOL 27.0 */\n'),
 ('const v = volP(t.page), L = rawList(true)', 'const v = volTk(t), L = rawList(true)'),
 ('!tDone(x) && volP(x.page) === v)', '!tDone(x) && volTk(x) === v)'),
 ('volCo(it) : volP(it.page),', 'volCo(it) : volTk(it),'),
 ('volP(t.page) === curVol()', 'volTk(t) === curVol()'),
])
n += ed('pv5.js', [
 ('  const volOK = id => ', '  const volOKT = t => !P().pvVol || P().pvVol === "全部" || (V4.volOfTask ? V4.volOfTask(t) : V4.volOfPage ? V4.volOfPage(t.page) : "") === P().pvVol;   /* M1FUVOL 27.0 */\n  const volOK = id => '),
 ('TL().filter(t => volOK(t.page) && edOK(t)), K =', 'TL().filter(t => volOKT(t) && edOK(t)), K ='),
 ('TL().filter(t => volOK(t.page) && edOK(t) && (', 'TL().filter(t => volOKT(t) && edOK(t) && ('),
])
print('m1 ok' if n else 'm1 已套', n)
