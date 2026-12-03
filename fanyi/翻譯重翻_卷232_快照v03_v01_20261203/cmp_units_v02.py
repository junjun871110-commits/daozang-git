# 查詢介面 10.0：翻譯 v02 比對單位（以新字流格位置斷，兩人都斷的地方才切）。
# 單位文字（原、甲1、甲2）和 v01 比對單位完全相同 → 沿用 v01 判定；其餘列為「待判」。
import json
A = json.load(open('翻譯_232_甲1_v02.json'))['句']; B = json.load(open('翻譯_232_甲2_v02.json'))['句']
old = {(u['原'], u['甲1'], u['甲2']): u['id'] for u in json.load(open('比對單位_v01.json'))}
oldj = {j['id']: j for j in map(json.loads, open('比對判定_v01.jsonl'))}
ca = {x['e'] for x in A}; cb = {x['e'] for x in B}; cuts = sorted(ca & cb)
U = []; ia = ib = 0
for k in cuts:
    sa = []; sb = []
    while ia < len(A) and A[ia]['e'] <= k: sa.append(A[ia]); ia += 1
    while ib < len(B) and B[ib]['e'] <= k: sb.append(B[ib]); ib += 1
    o = ''.join(y['原'].replace('（', '').replace('）', '') for y in sa)
    a = ' '.join(y['譯'] for y in sa); b = ' '.join(y['譯'] for y in sb)
    u = {'id': f'V{len(U) + 1:04d}', '段': sa[0]['段'], '起格': sa[0]['起格'], '訖格': sa[-1]['訖格'], '原': o, '甲1': a, '甲2': b,
         '斷句同': len(sa) == 1 and len(sb) == 1, '含重翻': any(y['來源'].startswith('重翻') for y in sa + sb)}
    key = (o, a, b)
    if key in old: u['v01單位'] = old[key]; u['判'] = oldj[old[key]]
    U.append(u)
json.dump(U, open('比對單位_v02.json', 'w'), ensure_ascii=False, indent=0)
todo = [u for u in U if 'v01單位' not in u]
json.dump([{k: u[k] for k in ('id', '原', '甲1', '甲2')} for u in todo], open('待判單位_v02.json', 'w'), ensure_ascii=False, indent=0)
print('單位', len(U), '沿用判定', len(U) - len(todo), '待判', len(todo))
