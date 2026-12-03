# -*- coding: utf-8 -*-
"""查詢台 1.0：找段程式 cx10 v04（0 tokens）。v04：題目 json 加 "全部段": true → 九卷全部段都進讀包（依卷、依位置排）。v03：讀包只附譯文甲1（甲1、甲2 意思不同的地方都在裁定行：定譯或兩讀），讀包約減半。v02：讀包加「裁定」（每卷取最高版 裁定_<卷>_意思不同_vNN.json）：定甲1／定甲2 標定譯；待判標解讀存疑＋兩讀；Jun 12/03 17:01 咒語以原文為準。底層沿用 base10_v02 的比對法（逐字＋異體正規化＋擴詞）。
用法：python3 -I cx10_v01.py <資料包> <異體表> <譯文根目錄(可多個,以:分)> <題目json> <輸出資料夾>
題目json：{"題號","題目","逐字":[],"擴詞":[],"白話詞":[]}（白話詞＝用來在譯文找「意思」的現代詞，可空）
輸出：命中_<題號>.json（命中段清單、每詞次數、資料版本）、讀包_<題號>.md（命中段全文＋譯文，給讀段用）"""
import sys, os, json, glob, re, time, hashlib, datetime, collections as C
from zoneinfo import ZoneInfo
PK, VARF, TRR, QF, OUT = sys.argv[1:6]; VER = 'v02'
t0 = time.time(); os.makedirs(OUT, exist_ok=True)
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
J = json.load(open(VARF)); par = {}
def f(x):
    while par[x] != x: x = par[x]
    return x
for k, v in J.items():
    if not isinstance(v, list): continue
    for g in v:
        m = g['成員']
        for c in m: par.setdefault(c, c)
        for c in m[1:]:
            a, b = f(m[0]), f(c)
            if a != b: par[b] = a
VK = {c: f(c) for c in par}
def norm(t): return VK.get(t, t)
def tk(s): return re.findall(r'〔[^〕]*〕|.', s)
vols = sorted(int(re.search(r'字流_(\d+)_gnt', x).group(1)) for x in glob.glob(f'{PK}/字流_*_gnt_{VER}.json'))
cells = []; segid = []; SEG = {}
for v in vols:
    d = json.load(open(f'{PK}/字流_{v}_gnt_{VER}.json')); S = json.load(open(f'{PK}/分段_{v}_gnt_{VER}.json'))['段']
    base = len(cells); cells += d['格']; sg = [None] * len(d['格'])
    for s in S:
        s = dict(s); s['gs'] = base + s['s']; s['ge'] = base + s['e']; SEG[s['id']] = s
        for i in range(s['s'], s['e']): sg[i] = s['id']
    segid += sg
N = len(cells); NT = [norm(c[1]) for c in cells]
# 譯文：每卷取最新（檔名含 甲1／甲2）
TR = C.defaultdict(dict); trsrc = {}
for root in TRR.split(':'):
    for p in glob.glob(f'{root}/**/翻譯_*_甲[12]*.json', recursive=True):
        m = re.search(r'翻譯_(\d+)_(甲[12])', os.path.basename(p))
        if not m: continue
        key = (int(m.group(1)), m.group(2))
        if key in trsrc and os.path.getmtime(trsrc[key]) >= os.path.getmtime(p): continue
        trsrc[key] = p
for (v, who), p in trsrc.items():
    for s in json.load(open(p))['句']:
        TR[s['段']].setdefault(who, []).append(s)
CD = C.defaultdict(list); cdsrc = {}
for root in TRR.split(':'):
    for p in glob.glob(f'{root}/**/裁定_*_意思不同_v*.json', recursive=True):
        m = re.search(r'裁定_(\d+)_意思不同_v(\d+)', os.path.basename(p)); v, n = int(m.group(1)), int(m.group(2))
        if v in cdsrc and cdsrc[v][0] >= n: continue
        cdsrc[v] = (n, p)
for v, (n, p) in cdsrc.items():
    for u in json.load(open(p)): CD[u['段']].append((n, u))
def render(a, b):
    out = []; prev = None
    for c in cells[a:b]:
        k = c[3]; ch = c[2]
        if c[4] != '定本文字': ch = f'{ch}［{c[4]}］'
        if k == '小注': ch = f'（{ch}）'
        elif k == '圖內字': ch = f'《{ch}》'
        out.append(ch)
    return re.sub(r'）（', '', ''.join(out))
Q = json.load(open(QF))
words = list(dict.fromkeys(Q['逐字'] + Q.get('擴詞', [])))
perw = {}; hitseg = C.defaultdict(lambda: {'詞': set(), '處': 0})
for w in words:
    qt = [norm(x) for x in tk(w)]; L = len(qt); n = 0
    for i in range(N - L + 1):
        if NT[i] == qt[0] and NT[i:i + L] == qt:
            n += 1
            for j in range(i, i + L):
                if segid[j]: hitseg[segid[j]]['詞'].add(w); hitseg[segid[j]]['處'] += 1
    perw[w] = n
# 意思找段：白話詞在譯文裡找
trhit = C.defaultdict(set)
for sid, d in TR.items():
    for who, ss in d.items():
        for s in ss:
            for w in Q.get('白話詞', []):
                if w and w in s['譯']: trhit[sid].add(w)
for sid, ws in trhit.items():
    if sid in SEG: hitseg[sid]['譯文詞'] = ws
if Q.get('全部段'):
    for sid in SEG: hitseg[sid]
def score(sid):
    h = hitseg[sid]; ws = h['詞']
    return (sum(len(tk(w)) >= 2 for w in ws), len(ws) + len(h.get('譯文詞', ())))
order = sorted(hitseg, key=lambda s: (-score(s)[0], -score(s)[1], SEG[s]['gs']))
rows = []
for sid in order:
    s = SEG[sid]; h = hitseg[sid]
    rows.append({'段': sid, '卷': s['卷'], '起格': s['起格'], '訖格': s['訖格'], '起': s['起'], '訖': s['訖'],
                 '命中詞': sorted(h['詞']), '譯文命中詞': sorted(h.get('譯文詞', [])), '分數': score(sid), '有譯文': sid in TR})
byvol = C.Counter(r['卷'] for r in rows)
head = {'名稱': f"命中_{Q['題號']}", '產生程式': 'cx10_v04.py', '程式sha256': sha(__file__)[:16],
        '時間(台北)': datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y-%m-%d %H:%M:%S'),
        '資料包': f'{PK}（快照 v03，字流 v02）', '資料包SHA256SUMS_全部': sha(f'{PK}/SHA256SUMS_全部.txt')[:16],
        '異體表': sha(VARF)[:16], '裁定檔': {str(v): os.path.basename(p) + ' ' + sha(p)[:16] for v, (n, p) in sorted(cdsrc.items())}, '譯文檔': {f'{v}{w}': os.path.relpath(p, os.path.dirname(PK)) + ' ' + sha(p)[:16] for (v, w), p in sorted(trsrc.items())},
        '範圍': f'宮內廳主字流 卷{vols[0]}–{vols[-1]}，{N} 格，{len(SEG)} 段'}
res = {'檔頭': head, '題目': Q, '每詞命中': perw, '命中段數': len(rows), '依卷': dict(sorted(byvol.items())), '命中段': rows}
json.dump(res, open(f"{OUT}/命中_{Q['題號']}.json", 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(f"{OUT}/讀包_{Q['題號']}.md", 'w', encoding='utf-8') as fo:
    fo.write(f"# 讀包 {Q['題號']}：{Q['題目']}\n命中段 {len(rows)}；依卷 {dict(sorted(byvol.items()))}\n標記：（）小注、《》圖內字、［狀態］非定本文字。排序：含 2 字以上命中詞多者在前。\n\n")
    for r in rows:
        s = SEG[r['段']]
        fo.write(f"## {r['段']}｜卷{r['卷']} {s['起']['葉']} 行{s['起']['行']}–{s['訖']['葉']} 行{s['訖']['行']}｜命中：{'、'.join(r['命中詞'])}{'｜譯文命中：'+'、'.join(r['譯文命中詞']) if r['譯文命中詞'] else ''}\n原文：{render(s['gs'], s['ge'])}\n")
        for who in ('甲1',):
            for t in TR.get(r['段'], {}).get(who, []):
                fo.write(f"譯文{who}〔{t['起格']}–{t['訖格']}〕{'（沒把握）' if t.get('沒把握') else ''}：{t['譯']}\n")
        for n, u in CD.get(r['段'], []):
            if u['裁定'] in ('定甲1', '定甲2'): fo.write(f"裁定v{n:02d} {u['id']}「{u['原']}」：{u['裁定']}，定譯：{u['定譯']}\n")
            else: fo.write(f"裁定v{n:02d} {u['id']}「{u['原']}」：{u['裁定']}（解讀存疑）兩讀：{u.get('兩讀') or '甲1：'+u['甲1']+'／甲2：'+u['甲2']}\n")
        fo.write('\n')
print(Q['題號'], '命中段', len(rows), dict(sorted(byvol.items())), '有譯文段', sum(r['有譯文'] for r in rows), f'{time.time()-t0:.1f}s')
