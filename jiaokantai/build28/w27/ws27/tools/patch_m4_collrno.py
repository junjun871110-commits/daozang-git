# 27.0 m4：校字欄頁號＝檔號（判匡判字 35.0 收件 2）；逐字標題改用檔號對頁。
# 背景：collr24.js 24.0b 把校字欄 v.p 從檔號（例 gnt-3640-0018）換成頁表 id（gnt-3638-0018，舊帖號 id），影像要靠頁表 id 才找得到，所以 v.p 不能改回檔號。
#   但凡是「拿 v.p 當頁號給人看／對逐字資料」的地方就錯：逐字資料（pv8）宮內廳頁名是檔號。
#   實測（s1/m3）：宮內廳欄頁號不在該卷逐字頁表 93 欄（全部換成檔號就對得上）；逐字畫面的題目標記（pv8 marks）用頁表 id 對逐字頁名：
#   卷232 標到別卷的題 4（t-gnt-3637-0012#b0… 頁表 id gnt-3637-0012＝檔號 3639-0012、卷234）、卷233 2、卷235 4（t-gnt-3640-0008#…＝檔號 3642-0008、卷239）；本卷該標沒標 8／10／4／8。
# 修法：①collr24.js 尾段：每個校字欄記 v.no＝檔號（DZI.no(v.p)），v.p 照舊是頁表 id（畫影像用）；window.COLLNO27 記數。
#   ②pv8.js marks：校字欄、校框題對逐字頁一律先換成檔號（DZI.no）再查。畫面上的頁號（清單 pv15loc、舊清單 plabel）本來就是檔號標籤，不改。冪等。
import sys, os
D = sys.argv[1]; n = 0
f = os.path.join(D, 'collr24.js'); s = open(f, encoding='utf-8').read()
if 'M4COLLRNO' not in s:
    a = '  W.COLLR24 = { n, skip, byNo: nb }; })();'
    assert s.count(a) == 1
    s = s.replace(a, '  W.COLLR24 = { n, skip, byNo: nb };\n'
      '  /* M4COLLRNO 27.0：校字欄記檔號 v.no（顯示、對逐字用）；v.p 留頁表 id（影像用） */\n'
      '  let nn = 0, nd = 0; if (W.DZI && DZI.no) (W.COLL || []).forEach(c => Object.values(c.v || {}).forEach(v => { if (!v || !v.p) return; const k = DZI.no(v.p); if (!k) return; v.no = k; nn++; if (k !== v.p) nd++; }));\n'
      '  W.COLLNO27 = { n: nn, 不同: nd }; })();')
    open(f, 'w', encoding='utf-8').write(s); n += 1
f = os.path.join(D, 'pv8.js'); s = open(f, encoding='utf-8').read()
if 'M4COLLRNO' not in s:
    P = [('    const K = D().coll || {}; let nz = 0, nzOk = 0, nk = 0, nkOk = 0;\n',
          '    const K = D().coll || {}; let nz = 0, nzOk = 0, nk = 0, nkOk = 0;\n    const NO = id => (id && window.DZI && DZI.no && DZI.no(id)) || id;   /* M4COLLRNO 27.0：逐字頁名＝檔號；頁表 id 先換檔號再查（gnt-3640-0008 是檔號 3642-0008） */\n'),
         ("if (!v || !v.p || !v.b || !pidx[e][v.p]) return;", "const vp = v && (v.no || NO(v.p)); if (!v || !v.p || !v.b || !pidx[e][vp]) return;"),
         ("pidx[e][v.p].forEach(i =>", "pidx[e][vp].forEach(i =>"),
         ("TL().forEach(t => { const e = pg2ed[t.page]; if (!e) return;", "TL().forEach(t => { const tp = NO(t.page), e = pg2ed[tp]; if (!e) return;"),
         ("(pidx[e][t.page] || []).forEach(i =>", "(pidx[e][tp] || []).forEach(i =>")]
    for a, b in P: assert s.count(a) == 1, a; s = s.replace(a, b)
    open(f, 'w', encoding='utf-8').write(s); n += 1
print('m4 ok' if n else 'm4 已套', n)
