# -*- coding: utf-8 -*-
"""讀包切份 split10 v01：在「## 段」邊界切，每份不超過 N 字元；同一卷盡量不拆到兩份以外。用法：python3 -I split10_v01.py <讀包md> <每份字元上限>
輸出：同夾 <原名>_partNN.md（每份開頭加原檔頭兩行＋本份段數）。"""
import sys, re
P, N = sys.argv[1], int(sys.argv[2]); t = open(P, encoding='utf-8').read()
head, *blocks = re.split(r'(?m)^(?=## )', t)
parts = []; cur = []; n = 0
for b in blocks:
    if cur and n + len(b) > N: parts.append(cur); cur = []; n = 0
    cur.append(b); n += len(b)
if cur: parts.append(cur)
for i, p in enumerate(parts, 1):
    ids = [re.match(r'## (\S+?)｜', b).group(1) for b in p]
    open(P[:-3] + f'_part{i:02d}.md', 'w', encoding='utf-8').write(head.rstrip('\n') + f"\n本份 part{i:02d}／{len(parts)}：{len(p)} 段（{ids[0]} … {ids[-1]}）\n\n" + ''.join(p))
    print(f'part{i:02d}', len(p), sum(map(len, p)))
