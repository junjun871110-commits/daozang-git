# -*- coding: utf-8 -*-
"""查詢介面 10.0 第〇步之2：不需翻譯的找段層基準成績。v01（程式，0 tokens；檢索詞由盲出分身另記用量）
用法：python3 -I base10.py <資料包> <對位json> <檢索詞json> <異體表json> <輸出json>
層：L1 逐字（題目關鍵詞原樣）／L1v 逐字＋異體正規化／L2 L1v＋擴詞。只搜宮內廳主字流卷232–240；單位＝格（token）。
命中段＝分段 v01 中有任一格落在比中範圍的段。必中段算找到＝有比中範圍和該必中段的格範圍重疊。
另報 L2(≥2字)：擴詞只用 2 字以上的詞（單字詞命中太多，看精確度）。"""
import sys, json, glob, re, time, hashlib, datetime, collections as C
from zoneinfo import ZoneInfo
PK, MAPF, KWF, VARF, OUTF = sys.argv[1:6]; import os; VER = os.environ.get('PKVER', 'v01')
t0 = time.time()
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
vols = sorted(int(re.search(r'字流_(\d+)_gnt', x).group(1)) for x in glob.glob(f'{PK}/字流_*_gnt_{VER}.json'))
toks = []; ids = []; vol_of = []; segid = []
for v in vols:
    d = json.load(open(f'{PK}/字流_{v}_gnt_{VER}.json')); S = json.load(open(f'{PK}/分段_{v}_gnt_{VER}.json'))['段']
    base = len(toks)
    for c in d['格']: toks.append(c[1]); ids.append(c[0]); vol_of.append(v)
    sg = [None] * len(d['格'])
    for s in S:
        for i in range(s['s'], s['e']): sg[i] = s['id']
    segid += sg
N = len(toks); idx = {g: i for i, g in enumerate(ids)}
def tk(s): return re.findall(r'〔[^〕]*〕|.', s)
def norm(t): return VK.get(t, t)
def find(q, vnorm):
    qt = [norm(x) if vnorm else x for x in tk(q)]
    if not qt: return []
    st = [norm(x) if vnorm else x for x in toks] if vnorm else toks
    out = []; L = len(qt)
    for i in range(N - L + 1):
        if st[i] == qt[0] and st[i:i + L] == qt: out.append((i, i + L))
    return out
NT = [norm(x) for x in toks]
def find2(q, vnorm):
    qt = [norm(x) if vnorm else x for x in tk(q)]; st = NT if vnorm else toks; L = len(qt); out = []
    if not L: return out
    for i in range(N - L + 1):
        if st[i] == qt[0] and st[i:i + L] == qt: out.append((i, i + L))
    return out
M = json.load(open(MAPF)); KW = json.load(open(KWF))
gold = C.defaultdict(list)
for r in M['攻擊題']: gold[r['題']].append((idx[r['起格ID']], idx[r['訖格ID']] + 1))
res = {}; tot = C.Counter()
for qid, kw in KW.items():
    layers = {'L1': (kw['逐字'], False), 'L1v': (kw['逐字'], True), 'L2': (kw['逐字'] + kw['擴詞'], True),
              'L2(≥2字)': (kw['逐字'] + [w for w in kw['擴詞'] if len(tk(w)) >= 2], True)}
    r = {}
    for ln, (ws, vn) in layers.items():
        spans = []; perw = {}
        for w in dict.fromkeys(ws):
            h = find2(w, vn); perw[w] = len(h); spans += h
        segs = {segid[i] for a, b in spans for i in range(a, b)}
        g = gold.get(qid, [])
        found = [any(a < gb and ga < b for a, b in spans) for ga, gb in g]
        r[ln] = {'命中處': len(spans), '命中段': len(segs), '必中找到': sum(found), '必中': len(g),
                 '漏的必中': [ids[ga] for (ga, gb), ok in zip(g, found) if not ok], '每詞命中': perw}
        if g: tot[ln + '_找到'] += sum(found); tot[ln + '_必中'] += len(g)
        tot[ln + '_段'] += len(segs)
    res[qid] = r
segN = len(set(segid))
summ = {ln: {'必中找回': f"{tot[ln+'_找到']}/{tot[ln+'_必中']}", '找回率': round(tot[ln+'_找到'] / tot[ln+'_必中'], 3),
             '平均每題命中段': round(tot[ln+'_段'] / len(KW), 1)} for ln in ('L1', 'L1v', 'L2', 'L2(≥2字)')}
out = {'檔頭': {'名稱': '基準成績_不需翻譯找段層', '版本': 'v01', '產生程式': 'base10_v02.py', '資料包版號': VER, '程式sha256': hashlib.sha256(open(__file__, 'rb').read()).hexdigest(),
               '時間(台北)': datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y-%m-%d %H:%M:%S'),
               '範圍': f'宮內廳主字流 卷{vols[0]}–{vols[-1]}，{N} 格，{segN} 段', '程式秒數': None,
               '檢索詞': '盲出分身（Opus 5.5，只看題目、不看原文與答案）60,484 tokens、0.7 分'},
       '摘要': summ, '每題': res}
out['檔頭']['程式秒數'] = round(time.time() - t0, 1)
json.dump(out, open(OUTF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(summ, ensure_ascii=False), out['檔頭']['程式秒數'], out['檔頭']['範圍'])
for q, r in res.items():
    print(q, ' '.join(f"{ln}:{x['必中找到']}/{x['必中']}·{x['命中段']}段" for ln, x in r.items()))
