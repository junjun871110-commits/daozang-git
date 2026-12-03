# -*- coding: utf-8 -*-
"""查詢介面 10.0 第〇步之1：考題必中段 舊字流位置 → 快照 v02 格 ID。v01
用法：python3 -I map10.py <舊字流資料夾> <資料包資料夾> <攻擊題json> <情境題json> <輸出json>
做法（只用程式）：舊字流 src[起:訖] 的（頁, 序）→ 格ID＝gnt:頁:序4位；三關都過才算對上：
 關1 每格 ID 都在新宮內廳字流；關2 在新字流連續、順序相同；關3 新檢索字串接＝原文(程式複製)去掉（）。
 不過的列出原因，不猜。"""
import sys, json, glob, os, re, hashlib, datetime
from zoneinfo import ZoneInfo
OLD, PK, AT, SC, OUTF = sys.argv[1:6]; import os; VER = os.environ.get('PKVER', 'v01')
new = {}; pos = {}
for f in glob.glob(f'{PK}/字流_*_gnt_{VER}.json'):
    d = json.load(open(f)); v = d['卷']; new[v] = d['格']
    for i, c in enumerate(d['格']): pos[c[0]] = (v, i)
oldc = {}
def old(fn):
    if fn not in oldc: oldc[fn] = json.load(open(os.path.join(OLD, fn)))
    return oldc[fn]
A = json.load(open(AT)); S = json.load(open(SC))
res = []; err = 0; n = 0
for q in A['題']:
    for k, m in enumerate(q.get('必中') or []):
        n += 1; o = old(m['檔']); a, b = m['起格'], m['訖格(不含)']
        srcs = o['src'][a:b]; toks = o['toks'][a:b]
        ids = []; why = []
        for s in srcs:
            if s[1] is None: why.append(f'舊格序為空 {s[0]}'); ids.append(None); continue
            ids.append(f'gnt:{s[0]}:{s[1]:04d}')
        r = {'題': q['id'], '序': k + 1, '卷': m['卷'], '舊': [m['檔'], a, b], '原文(程式複製)': m['原文(程式複製)']}
        pres = [g for g in ids if g and g in pos]; miss = [g for g in ids if g and g not in pos]
        if miss: r['舊格已不在字流'] = miss
        if not pres: why.append('關1 全部格都不在新字流')
        if not why:
            vs = {pos[g][0] for g in pres}; ii = [pos[g][1] for g in pres]
            if len(vs) != 1 or ii != sorted(ii): why.append(f'關2 新字流不同卷或順序倒 {sorted(vs)}')
            elif not miss and ii != list(range(ii[0], ii[0] + len(ii))): why.append('關2 新字流不連續（中間有新插格）')
            else:
                v = vs.pop(); cells = new[v][ii[0]:ii[-1] + 1]
                txt = ''.join(c[1] for c in cells); want = re.sub(r'[（）《》]', '', m['原文(程式複製)'])
                cut = want.endswith('…'); want = want.rstrip('…')
                got = txt[:len(want)] if cut else txt
                if cut and len(txt) < len(want): why.append('關3 新段比舊原文短')
                elif got != want:
                    if len(got) == len(want):
                        r['定本改字'] = [f'{x}→{y}' for x, y in zip(want, got) if x != y]
                    else: why.append(f'關3 文字長度不同：新「{txt}」舊「{want}」')
                r.update({'新卷': v, '起格ID': cells[0][0], '訖格ID': cells[-1][0], '格數': len(cells), '新起': ii[0], '新訖(不含)': ii[-1] + 1, '新文': txt})
                if miss:
                    # 舊格搬走：段內格數差＝搬走數才算對上
                    if len(cells) + len(miss) != len(ids) and not cut: r['註'] = f'舊 {len(ids)} 格，新 {len(cells)} 格（{len(miss)} 格舊位置已改重疊）'
        if why: err += 1; r['不過'] = why
        res.append(r)
sc = [{'題': q['題號'], '必中段': len(q.get('必中') or [])} for q in S['題']]
out = {'檔頭': {'名稱': '考題對位', '資料包': PK, '版本': 'v01', '產生程式': 'map10_v02.py', '資料包版號': VER, '程式sha256': hashlib.sha256(open(__file__, 'rb').read()).hexdigest(),
               '時間(台北)': datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y-%m-%d %H:%M:%S'),
               '攻擊題sha256': hashlib.sha256(open(AT, 'rb').read()).hexdigest(), '情境題sha256': hashlib.sha256(open(SC, 'rb').read()).hexdigest()},
       '摘要': {'攻擊題必中段': n, '對上': n - err, '不過': err, '對上但定本已改字': sum(1 for r in res if '定本改字' in r and '不過' not in r), '對上但舊格搬走': sum(1 for r in res if '舊格已不在字流' in r and '不過' not in r), '情境題': f'{len(sc)} 題，必中段 {sum(x["必中段"] for x in sc)}（標準答案未建，無位置可對）'},
       '攻擊題': res, '情境題': sc}
json.dump(out, open(OUTF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(out['摘要'], ensure_ascii=False))
for r in res:
    if '不過' in r: print(r['題'], r['序'], r['不過'])
