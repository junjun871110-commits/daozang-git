# 27.0：標準頁比對的解釋關卡。t_std26 cmp 有變的頁，若該頁定本（新舊兩份定本 jsonl 的 序/字/種類/框/行）有變 → 「定本有改，預期會變」，交回讀測試把關；
# 定本沒變卻排版變 → 真退步（要 0）。用法：std_explain27.py <std_cmp.json> <舊定本夾> <新定本夾> <輸出.json>
import sys, json, glob, os
cmp_, old, new, out = sys.argv[1:5]; C = json.load(open(cmp_))
def load(d):
    F = {}
    for f in glob.glob(os.path.join(d, '**', 'gnt-*_定_*.jsonl'), recursive=True):
        k = os.path.basename(f).split('_定_')[0]; F[k] = [(r.get('序'), r.get('字'), r.get('種類'), r.get('框'), r.get('行')) for r in map(json.loads, open(f, encoding='utf-8'))]
    return F
O, N = load(old), load(new); R = {'預期會變': [], '真退步': [], '沒變': []}
for k, t in C['各頁'].items():
    changed = t == '少頁' or any(t.values())
    if not changed: R['沒變'].append(k); continue
    (R['預期會變'] if O.get(k) != N.get(k) else R['真退步']).append([k, t])
R['合計'] = {a: len(R[a]) for a in ('預期會變', '真退步', '沒變')}
json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1); print('標準頁解釋', json.dumps(R['合計'], ensure_ascii=False), '真退步例', R['真退步'][:3])
