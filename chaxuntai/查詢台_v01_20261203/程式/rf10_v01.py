# -*- coding: utf-8 -*-
"""查詢台：報告格式 v01（論文式）排版＋關卡 rf10 v01（0 tokens）。Jun 12/03 18:0x；總監 1810 收件。
用法：python3 -I rf10_v01.py <gk10_v04.py> <資料包> <異體表> <譯文夾> <命中json> <舊答案json> <論文式json> <輸出夾> <通用字對照>
檢查（不過不交）：每句每行有段；段都在舊答案相關段（只改格式、不加新出處）；「」裡不可是原文（在所引段原文出現、但不在其譯文、也不是題目用語，且 ≥2 字）；
正文、結論、前言不可含推論字眼（推論、可能、或許、應是、兩讀、待判、沒把握、存疑、沒寫明）；再用 gk10_v04 跑兩道關卡。
排版：一前言／二正文／三結論／四不確定之處／注釋。注釋＝卷N 葉N 行N（葉＝宮內廳影像檔號末段數字），同一出處同一號；樹不放出處，樹下一條注釋。"""
import sys, os, json, glob, re, subprocess
GK, PK, VARF, TRR, HITF, OLDF, NEWF, OUT, TYF = sys.argv[1:10]; os.makedirs(OUT, exist_ok=True)
O = json.load(open(OLDF)); N = json.load(open(NEWF)); H = json.load(open(HITF)); q = N['題號']
SEG = {}; ST = {}
for p in glob.glob(f'{PK}/分段_*_gnt_v02.json'):
    for s in json.load(open(p))['段']: SEG[s['id']] = s
for p in glob.glob(f'{PK}/字流_*_gnt_v02.json'): ST[re.search(r'_(\d+)_gnt', p).group(1)] = json.load(open(p))['格']
TRT = {}
for root in TRR.split(':'):
    for p in glob.glob(f'{root}/**/翻譯_*_甲[12]*.json', recursive=True):
        for s in json.load(open(p))['句']: TRT[s['段']] = TRT.get(s['段'], '') + s['譯']
REL = set(O['相關段']); QT = H['題目']['題目']; fails = []
def items():
    for s in N.get('前言', []): yield '前言', s
    for sec in N.get('正文', []):
        for s in sec['句']: yield '正文', s
    for s in N.get('結論', []): yield '結論', s
    for s in N.get('不確定', []): yield '不確定', s
    for t in N.get('樹', []): yield '樹', {'句': t['行'], '段': t['段']}
BAD = re.compile('推論|可能|或許|應是|兩讀|待判|沒把握|存疑|沒寫明')
for part, s in items():
    if not s.get('段'): fails.append(f'{part}：沒有出處「{s["句"][:20]}」'); continue
    for x in s['段']:
        if x not in SEG: fails.append(f'{part}：段不存在 {x}')
        elif x not in REL: fails.append(f'{part}：用了舊答案相關段以外的段 {x}')
    if part in ('前言', '正文', '結論') and BAD.search(s['句']): fails.append(f'{part}：含不確定字眼，應移到四「{s["句"][:30]}」')
    for qq in re.findall(r'「([^」]+)」', s['句']):
        if len(qq) < 2 or qq in QT: continue
        org = ''.join(''.join(c[2] for c in ST[SEG[x]['卷']][SEG[x]['s']:SEG[x]['e']]) for x in s['段'] if x in SEG)
        tr = ''.join(TRT.get(x, '') for x in s['段'])
        if qq in org and qq not in tr: fails.append(f'{part}：「{qq}」是原文引用（應改白話）')
conv = {'題號': q, '整合回答': [{'句': s['句'], '段': s['段'], '依據': ''} for p, s in items() if p in ('前言', '正文', '結論')],
        '推論': [{'句': s['句'], '段': s['段']} for p, s in items() if p in ('不確定', '樹')], '原文引用': [],
        '讀過段': O['讀過段'], '相關段': sorted(REL & {x for _, s in items() for x in s['段']})}
CF = f'{OUT}/論文式轉關卡格式_{q}.json'; json.dump(conv, open(CF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
r = subprocess.run([sys.executable, '-I', GK, PK, VARF, TRR, HITF, CF, OUT, TYF], capture_output=True, text=True)
G = json.load(open(f'{OUT}/關卡_{q}.json')); fails += G['不過']
SUP = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
def leaf(x): return int(x.split('-')[-1])
def loc(sid):
    s = SEG[sid]; a, b = s['起'], s['訖']
    if a['葉'] == b['葉']: return f"卷{s['卷']} 葉{leaf(a['葉'])} 行{a['行']}" + (f"–{b['行']}" if b['行'] != a['行'] else '')
    return f"卷{s['卷']} 葉{leaf(a['葉'])} 行{a['行']}–葉{leaf(b['葉'])} 行{b['行']}"
NOTE = {}; NL = []
def nums(ids):
    out = []
    for x in ids:
        t = loc(x)
        if t not in NOTE: NOTE[t] = len(NL) + 1; NL.append(t)
        if NOTE[t] not in out: out.append(NOTE[t])
    return '˒'.join(str(n).translate(SUP) for n in out)
def sent(s):
    t = s['句'].rstrip()
    t = t if re.search(r'[。？！」）]$', t) else t + '。'
    return t + nums(s['段'])
L = [f"# {N.get('題目') or QT}", '', '一、前言', ''.join(sent(s) for s in N.get('前言', [])), '', '二、正文']
CH = '一二三四五六七八九十'
for i, sec in enumerate(N.get('正文', [])):
    tag = CH[i] if i < 10 else str(i + 1)
    st = re.sub(r'^[一二三四五六七八九十0-9]+[、.．] *', '', sec['小標'])
    L += [f"（{tag}）{st}", '　　' + ''.join(sent(s) for s in sec['句']), '']
if N.get('樹'):
    tids = [x for t in N['樹'] for x in t['段']]; nums(tids); tn = sorted({NOTE[loc(x)] for x in tids})
    rg = []; i = 0
    while i < len(tn):
        j = i
        while j + 1 < len(tn) and tn[j + 1] == tn[j] + 1: j += 1
        rg.append(f'{tn[i]}' if i == j else f'{tn[i]}–{tn[j]}'); i = j + 1
    L += ['統屬樹', '```'] + [t['行'] for t in N['樹']] + ['```', f"本樹出處見注 {'、'.join(rg)}。", '']
L += ['三、結論'] + [f"{i}. {sent(s)}【原文】" for i, s in enumerate(N.get('結論', []), 1)] + ['']
L += ['四、不確定之處']
for i, s in enumerate(N.get('不確定', []), 1):
    k = s.get('類', ''); txt = sent(s)
    L.append(f"{i}. {txt}【個人推論】" if k == '個人推論' else f"{i}. {k}：{txt}")
L += ['', '注釋'] + [f"{i}. {t}" for i, t in enumerate(NL, 1)]
open(f'{OUT}/論文式報告_{q}.md', 'w', encoding='utf-8').write('\n'.join(L) + '\n')
json.dump({'通過': not fails, '不過': fails, '注釋數': len(NL), '關卡統計': G['統計'], '卷分布（不顯示）': G['卷分布']}, open(f'{OUT}/論文式關卡_{q}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(q, '通過' if not fails else '不過', '注釋', len(NL)); [print(' ', x) for x in fails[:15]]
