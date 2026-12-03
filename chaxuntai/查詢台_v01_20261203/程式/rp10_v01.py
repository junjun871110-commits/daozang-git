# -*- coding: utf-8 -*-
"""查詢台：報告版關卡＋排版 rp10 v01（0 tokens）。Jun 12/03 17:36 報告格式（七節）。
用法：python3 -I rp10_v01.py <gk10_v04.py> <資料包> <異體表> <譯文夾> <命中json> <報告答案json> <輸出夾> <通用字對照> [讀法說明]
1. 報告答案（摘要／正文／結論／存疑／樹）轉成 gk10_v04 格式（摘要＋正文＋存疑→整合回答；結論＋樹→推論），用 gk10_v04 跑兩道關卡（含卷分布）。
2. 排出報告：一摘要、二範圍與方法（程式填）、三正文（含樹）、四結論、五存疑、六卷分布（程式算）、七出處表（程式填：段號、卷、葉、行）。"""
import sys, os, json, glob, re, subprocess, collections as C
GK, PK, VARF, TRR, HITF, ANSF, OUT, TYF = sys.argv[1:9]; HOW = sys.argv[9] if len(sys.argv) > 9 else ''
os.makedirs(OUT, exist_ok=True)
A = json.load(open(ANSF)); H = json.load(open(HITF)); q = A['題號']
conv = {'題號': q, '整合回答': [], '推論': [], '原文引用': A.get('原文引用', []), '讀過段': A.get('讀過段', []), '相關段': A.get('相關段', [])}
for s in A.get('摘要', []): conv['整合回答'].append({'句': s['句'], '段': s['段'], '依據': s.get('依據', '')})
for sec in A.get('正文', []):
    for s in sec['句']: conv['整合回答'].append(s)
for s in A.get('存疑', []): conv['整合回答'].append({'句': s['句'], '段': s['段'], '依據': ''})
for s in A.get('結論', []) + [{'句': t['行'], '段': t['段']} for t in A.get('樹', [])]: conv['推論'].append({'句': s['句'], '段': s['段']})
CF = f'{OUT}/答案轉關卡格式_{q}.json'; json.dump(conv, open(CF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
r = subprocess.run([sys.executable, '-I', GK, PK, VARF, TRR, HITF, CF, OUT, TYF], capture_output=True, text=True)
print(r.stdout.strip(), r.stderr.strip()[-500:])
G = json.load(open(f'{OUT}/關卡_{q}.json'))
SEG = {}
for p in glob.glob(f'{PK}/分段_*_gnt_v02.json'):
    for s in json.load(open(p))['段']: SEG[s['id']] = s
def ref(ids): return '〔' + '；'.join(ids) + '〕'
L = [f"# {q}｜{H['題目']['題目']}", f"資料：宮內廳定本（快照 v03）；譯文 v01＋裁定（兩份獨立翻，未經審）。程式關卡：{'通過' if G['通過'] else '不過：' + '；'.join(G['不過'][:10])}", '']
L += ['## 一、摘要'] + [f"{i}. {s['句']}{ref(s['段'])}" for i, s in enumerate(A.get('摘要', []), 1)] + ['']
Qd = H['題目']; hv = dict(sorted(H['依卷'].items()))
L += ['## 二、範圍與方法']
if Qd.get('全部段'): L.append('1. 找段：不用檢索詞，九卷宮內廳全部段都讀。')
else:
    L.append(f"1. 檢索詞：題目原詞 {'、'.join(Qd['逐字'])}；擴詞 {'、'.join(Qd.get('擴詞', []))}；譯文找意思用 {'、'.join(Qd.get('白話詞', [])) or '無'}。")
    L.append('2. 比對：逐字＋異體表 v01 正規化，九卷宮內廳主字流；另在譯文找白話詞。')
L.append(f"{3 if not Qd.get('全部段') else 2}. 命中 {H['命中段數']} 段（" + '、'.join(f'卷{k} {v}' for k, v in hv.items()) + f"）；讀過 {G['統計']['讀過段']} 段；相關 {G['統計']['相關段']} 段。")
if HOW: L.append(f"{4 if not Qd.get('全部段') else 3}. 讀法：{HOW}")
L.append('')
L += ['## 三、正文']
for i, sec in enumerate(A.get('正文', []), 1):
    L.append(f"### {i}. {sec['節']}")
    for j, s in enumerate(sec['句'], 1): L.append(f"{i}.{j} {s['句']}{ref(s['段'])}{'（依原文）' if s.get('依據') == '依原文' else ''}")
    L.append('')
if A.get('樹'):
    L.append('### 統屬樹（每行附段號；【個人推論】＝原文沒寫明隸屬）'); L.append('```')
    for t in A['樹']: L.append(f"{t['行']}　{ref(t['段'])}{'【個人推論】' if t.get('層級') == '【個人推論】' else ''}")
    L += ['```', '']
L += ['## 四、結論'] + [f"{i}. {s.get('層級', '')}{s['句']}{ref(s['段'])}" for i, s in enumerate(A.get('結論', []), 1)] + ['']
L += ['## 五、存疑'] + ([f"{i}. {s['句']}{ref(s['段'])}" for i, s in enumerate(A.get('存疑', []), 1)] or ['無']) + ['']
L += ['## 六、卷232–240 分布', G['卷分布行'], '']
qs = C.defaultdict(list)
for x in G['引文']: qs[x['段']].append(x['原文'])
L += ['## 七、出處表', '| 段號 | 卷 | 葉（頁）與行 | 引文 |', '|---|---|---|---|']
for sid in sorted(set(A.get('相關段', [])), key=lambda x: (int(SEG[x]['卷']), SEG[x]['s']) if x in SEG else (0, 0)):
    s = SEG.get(sid)
    if not s: L.append(f'| {sid} | ? | 段號不存在 | |'); continue
    L.append(f"| {sid} | {s['卷']} | {s['起']['葉']} 行{s['起']['行']}–{s['訖']['葉']} 行{s['訖']['行']} | {'；'.join(qs.get(sid, []))} |")
open(f'{OUT}/報告_{q}.md', 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('報告', q, '通過' if G['通過'] else '不過', len(L), '行')
