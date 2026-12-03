# 27.0：回讀「資料層」已確認例外（判匡判字 35.0 看圖確認讀序對：清單_定本回讀資料層_v01，461 格）。以（宮內廳頁、序、字）對；印「未確認資料層」＝不在清單的格（要 0）
import sys, json, csv
rb, lst, out = sys.argv[1:4]; R = json.load(open(rb)); E = set()
for r in csv.DictReader(open(lst, encoding='utf-8-sig')): E.add((r['宮內廳頁'], int(r['序']) if r['序'].strip() else None, r['字'].strip() or '*'))  # v02b 新 7 格字欄空白＝只以頁、序對
res = {'資料層': 0, '已確認例外': 0, '未確認': 0, '未確認例': [], '清單沒再出現': 0}; seen = set()
for v, d in R.items():
    if not isinstance(d, dict) or '資料層清單' not in d: continue
    for j, p, row, s, ch, why in d['資料層清單']:
        res['資料層'] += 1; k = (p, int(s) if str(s).strip() not in ('', 'None') else None, ch); seen.add(k)
        if k in E or (k[0], k[1], '*') in E: res['已確認例外'] += 1; seen.add((k[0], k[1], '*'))
        else: res['未確認'] += 1; res['未確認例'].append([v, p, s, ch, why])
res['清單沒再出現'] = len(E - seen); res['未確認例'] = res['未確認例'][:50]
json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1); print('資料層例外', json.dumps({k: v for k, v in res.items() if k != '未確認例'}, ensure_ascii=False), res['未確認例'][:5])
