# -*- coding: utf-8 -*-
"""查詢介面 10.0：資料包更新比對 v01（設計_底層規則 第九節）。程式只比字串與格 ID。
用法：python3 -I upd10.py <舊資料包> <舊版號> <新資料包> <新版號> <改動清單tsv> <格ID對照tsv> <影像表json> <翻譯資料夾> <輸出json>
做：①三本字流逐格比（同／改：哪幾欄／新增／刪除／收不收改變）；②和判匡判字改動清單、對照表對帳；
③宮內廳分段：未變段＝同段 ID 且格 ID 序列、檢索字全同；④框都在原圖內；⑤卷232 試跑翻譯哪些句要重翻。"""
import sys, json, glob, re, csv, hashlib, datetime, collections as C
from zoneinfo import ZoneInfo
OP, OV, NP, NV, CHG, MAP, IMG, TRD, OUTF = sys.argv[1:10]
def load(P, V):
    S = {}
    for f in glob.glob(f'{P}/字流_*_{V}.json'):
        d = json.load(open(f)); S[(d['卷'], d['本'])] = d['格']
    G = {}
    for f in glob.glob(f'{P}/分段_*_gnt_{V}.json'):
        for s in json.load(open(f))['段']: G[s['id']] = s
    return S, G
oS, oG = load(OP, OV); nS, nG = load(NP, NV)
oc = {c[0]: (k, i, c) for k, L in oS.items() for i, c in enumerate(L)}
nc = {c[0]: (k, i, c) for k, L in nS.items() for i, c in enumerate(L)}
F = ['格ID', '檢索字', '原字', '種類', '狀態', '標記', '葉', '行', '框']
cnt = C.Counter(); changed = {}
for g in set(oc) | set(nc):
    if g not in nc: changed[g] = ['不再收（刪除或改成不收的種類）']; cnt['不再收'] += 1; continue
    if g not in oc: changed[g] = ['新收（新增或改成要收的種類）']; cnt['新收'] += 1; continue
    a, b = oc[g][2], nc[g][2]
    if oc[g][0] != nc[g][0]: changed[g] = ['換卷']; cnt['換卷'] += 1; continue
    d = [F[j] for j in range(1, 9) if a[j] != b[j]]
    if d: changed[g] = d; cnt['改：' + '、'.join(d)] += 1
    else: cnt['同'] += 1
# 讀序改變：同卷同本內，兩邊都有的格，相對順序不同
order = 0
for k in nS:
    if k not in oS: continue
    common = [c[0] for c in nS[k] if c[0] in oc and oc[c[0]][0] == k]
    oi = [oc[g][1] for g in common]
    order += sum(1 for x, y in zip(oi, oi[1:]) if y < x)
# 對帳
chg = list(csv.DictReader(open(CHG, encoding='utf-8'), delimiter='\t'))
cl = C.defaultdict(set)
for r in chg: cl[r['格ID']].add(r['改動'])
mp = list(csv.DictReader(open(MAP, encoding='utf-8'), delimiter='\t'))
mapchg = {r.get('新格ID') or r.get('舊格ID') for r in mp if r['變動'] != '同'}
mapchg |= {r.get('舊格ID') for r in mp if r['變動'] != '同'}; mapchg.discard('')
notlisted = [g for g in changed if g not in cl and g not in mapchg]
# 只改框 → 包內只有「框」欄變，屬正常
inlist_nochange = [g for g in cl if g in nc and g in oc and g not in changed and cl[g] - {'改框'}]
# 分段
seg = C.Counter(); affected = []
def segsig(G, S, s):
    L = S[(s['卷'], 'gnt')][s['s']:s['e']]; return [(c[0], c[1]) for c in L]
for sid, s in nG.items():
    if sid in oG and segsig(nG, nS, s) == segsig(oG, oS, oG[sid]): seg['未變'] += 1
    else: seg['新或受影響'] += 1; affected.append(sid)
gone = [sid for sid in oG if sid not in nG]
# 框在圖內
IM = json.load(open(IMG))['葉']; out_img = []
for k, L in nS.items():
    for c in L:
        x, y, w, h = c[8]; m = IM[c[6]]
        if x < 0 or y < 0 or x + w > m['寬'] or y + h > m['高']: out_img.append(c[0])
# 翻譯（卷232 試跑，依舊字流）
tr = {}
def tk(s): return re.findall(r'〔[^〕]*〕|.', s.replace('（', '').replace('）', ''))
oL = oS[('232', 'gnt')] if ('232', 'gnt') in oS else oS[(232, 'gnt')]
nL = nS[('232', 'gnt')] if ('232', 'gnt') in nS else nS[(232, 'gnt')]
nidx = {c[0]: i for i, c in enumerate(nL)}
for who in ('甲1', '甲2'):
    T = [json.loads(l) for l in open(f'{TRD}/{who}.jsonl')]; st = C.Counter(); bad = []
    for x in T:
        s = oG[x['段']]; p = s['s']
        for y in x['句']:
            n = len(tk(y['原'])); cells = oL[p:p + n]; p += n
            assert ''.join(c[1] for c in cells) == ''.join(tk(y['原'])), (who, x['段'])
            ids = [c[0] for c in cells]
            ok = all(g in nidx and nL[nidx[g]][1] == c[1] for g, c in zip(ids, cells)) and \
                 [nidx[g] for g in ids] == list(range(nidx[ids[0]], nidx[ids[0]] + len(ids)))
            st['沿用' if ok else '需重翻'] += 1
            if not ok: bad.append({'段': x['段'], '原': y['原'], '起格': ids[0], '訖格': ids[-1]})
        assert p == s['e']
    tr[who] = {'統計': dict(st), '需重翻句': bad}
out = {'檔頭': {'名稱': f'更新紀錄_{NV}', '產生程式': 'upd10.py v01', '程式sha256': hashlib.sha256(open(__file__, 'rb').read()).hexdigest(),
               '時間(台北)': datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y-%m-%d %H:%M:%S'),
               '舊': OP, '新': NP, '改動清單sha256': hashlib.sha256(open(CHG, 'rb').read()).hexdigest()},
       '格': {'舊收': len(oc), '新收': len(nc), '分類': dict(cnt), '讀序倒轉處': order},
       '對帳': {'包內有變但不在改動清單與對照表': notlisted, '改動清單非只改框但包內四欄都沒變': inlist_nochange},
       '分段': {'新段數': len(nG), '舊段數': len(oG), **seg, '舊段ID消失': len(gone), '受影響段ID': affected},
       '框不在圖內': out_img, '翻譯卷232': tr, '改了的格': changed}
json.dump(out, open(OUTF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'格': out['格'], '對帳': {k: len(v) for k, v in out['對帳'].items()}, '分段': {k: v for k, v in out['分段'].items() if k != '受影響段ID'},
                  '框不在圖內': len(out_img), '翻譯': {k: v['統計'] for k, v in tr.items()}}, ensure_ascii=False, indent=0))
