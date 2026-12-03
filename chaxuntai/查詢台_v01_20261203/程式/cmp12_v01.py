# -*- coding: utf-8 -*-
"""查詢台：第一輪（只有卷232 譯文）vs 第二輪（譯文到齊＋裁定）攻擊題比較。用法：python3 -I cmp12_v01.py <r1夾> <r2夾> <輸出json>
夾內：命中_<題>.json、答案_<題>.json、關卡_<題>.json（檔名由程式內表指定）"""
import sys, json, collections as C
R1, R2, OUT = sys.argv[1:4]
F = {'試A01': ('答案_試A01_v02.json', '答案_試A01_r2.json'), '試C01': ('答案_試C01.json', '答案_試C01_r2.json'), '試L03b': ('答案_試L03b_v02.json', '答案_試L03b_r2.json')}
res = {}
for q, (a1, a2) in F.items():
    r = {}
    for k, (d, af) in {'第一輪': (R1, a1), '第二輪': (R2, a2)}.items():
        H = json.load(open(f'{d}/命中_{q}.json')); A = json.load(open(f'{d}/{af}')); G = json.load(open(f'{d}/關卡_{q}.json'))
        dep = C.Counter(s.get('依據') for s in A['整合回答'])
        var = C.Counter('收起' if x.startswith('通用字') else '同' if x.startswith('同') else '真異文候選' for g in G['引文'] for x in g['異文'].values())
        r[k] = {'命中段': H['命中段數'], '有譯文命中段': sum(x['有譯文'] for x in H['命中段']), '讀過段': len(set(A['讀過段'])), '相關段': sorted(set(A['相關段'])),
                '整合回答句': len(A['整合回答']), '依據': dict(dep), '解讀存疑句': sum('解讀存疑' in s['句'] for s in A['整合回答']),
                '引文': len(A['原文引用']), '推論': len(A.get('推論', [])), '關卡': '通過' if G['通過'] else '不過：' + '；'.join(G['不過'][:5]), '異文': dict(var),
                '命中段集合': [x['段'] for x in H['命中段']], '引文段': sorted({x['段'] for x in A['原文引用']})}
    a, b = r['第一輪'], r['第二輪']
    sa, sb = set(a['相關段']), set(b['相關段']); ha, hb = set(a['命中段集合']), set(b['命中段集合'])
    res[q] = {'第一輪': {k: v for k, v in a.items() if k not in ('命中段集合', '相關段', '引文段')} | {'相關段數': len(sa)},
              '第二輪': {k: v for k, v in b.items() if k not in ('命中段集合', '相關段', '引文段')} | {'相關段數': len(sb)},
              '命中段：兩輪都有': len(ha & hb), '只第一輪': sorted(ha - hb), '只第二輪': sorted(hb - ha),
              '相關段：兩輪都有': len(sa & sb), '相關段只第一輪': sorted(sa - sb), '相關段只第二輪': sorted(sb - sa),
              '引文段只第一輪': sorted(set(a['引文段']) - set(b['引文段'])), '引文段只第二輪': sorted(set(b['引文段']) - set(a['引文段']))}
json.dump(res, open(OUT, 'x', encoding='utf-8'), ensure_ascii=False, indent=1)
for q, x in res.items():
    print(q, json.dumps({k: v for k, v in x.items() if k not in ('第一輪', '第二輪')}, ensure_ascii=False))
    for k in ('第一輪', '第二輪'): print('  ', k, json.dumps(x[k], ensure_ascii=False))
