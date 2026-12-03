# 27.0：合併 t_keys27 分段結果 → 一份 json＋合計；檢查卷×情境齊全（缺段＝失敗，不印合計）
import sys, json
out, parts = sys.argv[1], sys.argv[2:]; RES = []; errs = []
for f in parts:
    d = json.load(open(f)); RES += d['各卷']; errs += d['合計'].get('頁面錯誤', [])
want = {(c, v) for c in ('字/todo', '字/all') for v in ['卷232','卷233','卷234','卷235','卷236','卷237','卷238','卷239','卷240']}
have = {(r['情境'], r['卷']) for r in RES}; miss = sorted(want - have)
if miss: print('缺段', miss); sys.exit(1)
tot = {k: sum(x[k] for x in RES) for k in ['列', '按鍵', '錯位', '重排', '跳卷', '看不見', '多捲']}; tot['頁面錯誤'] = errs[:3]; tot['段數'] = len(parts)
json.dump({'合計': tot, '各卷': RES}, open(out, 'w'), ensure_ascii=False, indent=1); print('合計', json.dumps(tot, ensure_ascii=False))
