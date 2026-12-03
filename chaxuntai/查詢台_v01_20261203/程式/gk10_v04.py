# -*- coding: utf-8 -*-
"""查詢台 1.0：兩道程式關卡 gk10 v02（0 tokens）＋回答稿排版＋白雲觀／中華異文候選。
用法：python3 -I gk10_v01.py <資料包> <異體表> <譯文根目錄(:分)> <命中json> <答案json> <輸出資料夾> <通用字對照json>
v04（Jun 12/03 17:23、17:29）：回答稿不顯示異文（照算、照存進關卡 json；第 8 個參數寫「列異文」才顯示）；回答稿最後固定加「卷232–240 分布」一行（程式依命中段、相關段算）；關卡二加「相關段須在命中段且讀過；整合回答與引文用到的段都要列進相關段」（分布才算得準）。
v03：異文候選若每個差異都是通用字對照裡的一對、兩邊都是定本文字 → 分組「通用字差異（收起）」；其餘照列「不同（候選）」並寫出差異。不刪任何候選。
關卡一（引文）：原文引用去掉（）《》［…］後，必須是所引段（或連到下一段）原字的連續格；整合回答裡「」內文字須出現在所引段原文或譯文。
（v02：「」內文字若是題目本身的用語，視為引用提問者，不算違規。）
關卡二（出處）：整合回答、推論每句都有段 ID；段 ID 存在、在命中段、在讀過段；讀過段＝命中段全部；依據＝譯文v01 時所引段都要有譯文。
異文：引文格範圍在白雲觀、中華同卷字流找相同字串（異體正規化）；找不到列最接近片段＝候選，要看圖才算數。"""
import sys, os, json, glob, re, hashlib, datetime, difflib, collections as C
from zoneinfo import ZoneInfo
PK, VARF, TRR, HITF, ANSF, OUT, TYF = sys.argv[1:8]; SHOWV = len(sys.argv) > 8 and sys.argv[8] == '列異文'
TY = {frozenset(p) for p in json.load(open(TYF))['對']}; VER = 'v02'; os.makedirs(OUT, exist_ok=True)
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
J = json.load(open(VARF)); par = {}
def f(x):
    while par[x] != x: x = par[x]
    return x
for k, v in J.items():
    if not isinstance(v, list): continue
    for g in v:
        m = g['成員']
        for c in m: par.setdefault(c, c)
        for c in m[1:]:
            a, b = f(m[0]), f(c)
            if a != b: par[b] = a
VK = {c: f(c) for c in par}
def norm(t): return VK.get(t, t)
ST = {}; SEG = {}; SEGL = []
for b in ('gnt', 'byg', 'zh'):
    for p in glob.glob(f'{PK}/字流_*_{b}_{VER}.json'):
        v = re.search(r'字流_(\d+)_', p).group(1); ST[(b, v)] = json.load(open(p))['格']
for p in sorted(glob.glob(f'{PK}/分段_*_gnt_{VER}.json')):
    for s in json.load(open(p))['段']: SEG[s['id']] = s; SEGL.append(s['id'])
TRS = set(); TRT = C.defaultdict(str)
for root in TRR.split(':'):
    for p in glob.glob(f'{root}/**/翻譯_*_甲[12]*.json', recursive=True):
        for s in json.load(open(p))['句']: TRS.add(s['段']); TRT[s['段']] += s['譯']
H = json.load(open(HITF)); A = json.load(open(ANSF))
hitset = {r['段'] for r in H['命中段']}; readset = set(A.get('讀過段', []))
def strip(s): return re.sub(r'［[^］]*］|[（）《》\s]', '', s)
def locate(seg_ids, q):
    """在連續段的格裡找 q；回傳 (卷, 起idx, 訖idx) 或 None。"""
    s0 = SEG[seg_ids[0]]; v = s0['卷']; cells = ST[('gnt', v)]
    a = s0['s']; e = SEG[seg_ids[-1]]['e']
    txt = ''; bnd = {}
    for i in range(a, e): bnd[len(txt)] = i; txt += cells[i][2]
    bnd[len(txt)] = e
    p = txt.find(q)
    while p >= 0:
        if p in bnd and (p + len(q)) in bnd: return v, bnd[p], bnd[p + len(q)]
        p = txt.find(q, p + 1)
    return None
def render(v, a, e):
    out = []
    for c in ST[('gnt', v)][a:e]:
        ch = c[2] + ('' if c[4] == '定本文字' else f'［{c[4]}］')
        out.append(f'（{ch}）' if c[3] == '小注' else f'《{ch}》' if c[3] == '圖內字' else ch)
    return re.sub('）（|》《', '', ''.join(out))
def variant(v, a, e):
    q = [norm(c[1]) for c in ST[('gnt', v)][a:e]]; L = len(q); res = {}
    for b, name in (('byg', '白雲觀'), ('zh', '中華')):
        cs = ST.get((b, v)); 
        if not cs: res[name] = '無此卷字流'; continue
        t = [norm(c[1]) for c in cs]
        hit = [i for i in range(len(t) - L + 1) if t[i] == q[0] and t[i:i + L] == q]
        if hit: res[name] = f'同（{cs[hit[0]][0]}）'; continue
        best = (0, None); g3 = {tuple(q[i:i + 3]): i for i in range(max(1, L - 2))}
        for i in range(len(t) - 2):
            k = tuple(t[i:i + 3])
            if k in g3:
                st = max(0, i - g3[k]); w = t[st:st + L]; r = difflib.SequenceMatcher(None, q, w).ratio()
                if r > best[0]: best = (r, st)
        if best[1] is None: res[name] = '找不到相近字串（候選，待看圖）'; continue
        st = best[1]; w = cs[st:st + L + 3]; t2 = [norm(c[1]) for c in w]; g = ST[('gnt', v)][a:e]; dif = []; allty = True
        for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, q, t2, autojunk=False).get_opcodes():
            if op == 'equal' or (op == 'insert' and i1 == L): continue
            x = ''.join(c[2] for c in g[i1:i2]); y = ''.join(c[2] for c in w[j1:j2]); dif.append(f'{x or "∅"}→{y or "∅"}')
            okk = op == 'replace' and (i2 - i1) == (j2 - j1) and all(frozenset((g[i1+k][2], w[j1+k][2])) in TY for k in range(i2 - i1)) \
                  and all(c[4] == '定本文字' for c in g[i1:i2] + w[j1:j2])
            if not okk: allty = False
        txt = ''.join(c[2] for c in cs[st:st + L])
        if dif and allty: res[name] = f"通用字差異（收起）：{'、'.join(dif)}〔{cs[st][0]}起〕"
        else: res[name] = f"不同（候選，待看圖）：差異 {'、'.join(dif) or '對位不明'}｜{txt}〔{cs[st][0]}起，相似 {best[0]:.2f}〕"
    return res
fails = []; quotes = []
for k, qx in enumerate(A.get('原文引用', [])):
    sid = qx['段']; q = strip(qx['引文'])
    if sid not in SEG: fails.append(f'引文{k+1}：段ID不存在 {sid}'); continue
    loc = locate([sid], q)
    if not loc:
        i = SEGL.index(sid)
        if i + 1 < len(SEGL) and SEG[SEGL[i + 1]]['卷'] == SEG[sid]['卷']: loc = locate([sid, SEGL[i + 1]], q)
    if not loc: fails.append(f'引文{k+1}：和字流不同 {sid}「{qx["引文"]}」'); continue
    v, a, e = loc; cs = ST[('gnt', v)]
    bad = sorted({c[4] for c in cs[a:e] if c[4] != '定本文字'})
    quotes.append({'段': sid, '卷': v, '起格': cs[a][0], '訖格': cs[e - 1][0], '起': f'{cs[a][6]} 行{cs[a][7]}', '訖': f'{cs[e-1][6]} 行{cs[e-1][7]}',
                   '原文': render(v, a, e), '非定本狀態': bad, '異文': variant(v, a, e), '有譯文': sid in TRS, '注': qx.get('注', '')})
for part in ('整合回答', '推論'):
    for k, s in enumerate(A.get(part, [])):
        ids = s.get('段', [])
        if not ids: fails.append(f'{part}{k+1}：沒有出處'); continue
        for sid in ids:
            if sid not in SEG: fails.append(f'{part}{k+1}：段ID不存在 {sid}')
            elif sid not in hitset: fails.append(f'{part}{k+1}：段不在命中段 {sid}')
            elif sid not in readset: fails.append(f'{part}{k+1}：段沒讀過 {sid}')
        if part == '整合回答':
            if s.get('依據') == '譯文v01' and not all(x in TRS for x in ids): fails.append(f'整合回答{k+1}：標譯文v01 但所引段沒有譯文')
            for qq in re.findall(r'「([^」]+)」', s['句']):
                z = strip(qq)
                if z and z in strip(H['題目']['題目']): continue
                if not any(z in ''.join(c[2] for c in ST[('gnt', SEG[x]['卷'])][SEG[x]['s']:SEG[x]['e'] + 40]) or z in TRT.get(x, '') for x in ids if x in SEG):
                    fails.append(f'整合回答{k+1}：「{qq}」不在所引段原文或譯文')
for sid in A.get('相關段', []):
    if sid not in hitset: fails.append(f'相關段不在命中段 {sid}')
    elif sid not in readset: fails.append(f'相關段沒讀過 {sid}')
RS = set(A.get('相關段', []))
for sid in sorted({x for s in A.get('整合回答', []) for x in s.get('段', [])} | {q['段'] for q in A.get('原文引用', [])}):
    if sid in SEG and sid not in RS: fails.append(f'整合回答或引文用到的段沒列進相關段 {sid}')
VOLS = sorted({int(SEG[x]['卷']) for x in SEG}); hv = C.Counter(int(SEG[x]['卷']) for x in hitset if x in SEG)
rv = C.Counter(int(SEG[x]['卷']) for x in set(A.get('相關段', [])) & hitset if x in SEG)
DIST = '卷232–240 分布：' + '；'.join(f"卷{v} {rv[v]} 段" if rv[v] else f"卷{v} 無" for v in VOLS) + f"（相關段 {sum(rv.values())}／命中段 {len(hitset)}）"
DISTJ = {str(v): {'相關段': rv[v], '命中段': hv[v]} for v in VOLS}
miss = hitset - readset
if miss: fails.append(f'讀過段少 {len(miss)} 段（命中 {len(hitset)}）')
ok = not fails
now = datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y-%m-%d %H:%M:%S')
R = {'檔頭': {'名稱': f"關卡_{A['題號']}", '產生程式': 'gk10_v04.py', '程式sha256': sha(__file__)[:16], '時間(台北)': now,
             '答案檔sha256': sha(ANSF)[:16], '命中檔sha256': sha(HITF)[:16], '資料包SHA256SUMS_全部': sha(f'{PK}/SHA256SUMS_全部.txt')[:16]},
     '通過': ok, '不過': fails, '統計': {'引文': len(A.get('原文引用', [])), '引文過': len(quotes), '整合回答句': len(A.get('整合回答', [])),
     '命中段': len(hitset), '讀過段': len(readset & hitset), '相關段': len(A.get('相關段', []))}, '卷分布': DISTJ, '卷分布行': DIST, '引文': quotes}
json.dump(R, open(f"{OUT}/關卡_{A['題號']}.json", 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(f"{OUT}/回答稿_{A['題號']}.md", 'w', encoding='utf-8') as fo:
    fo.write(f"# {A['題號']}｜{H['題目']['題目']}\n資料：快照 v03（資料包 v02）；譯文 v01（兩份獨立翻、未經審）。關卡：{'通過' if ok else '不過'}。\n\n## 一、整合回答\n")
    for k, s in enumerate(A.get('整合回答', []), 1):
        fo.write(f"{k}. {s['句']}〔{'；'.join(s['段'])}〕{'（依原文）' if s.get('依據') == '依原文' else ''}\n")
    fo.write('\n## 二、原文與出處\n')
    for k, q in enumerate(quotes, 1):
        fo.write(f"{k}. 卷{q['卷']}｜{q['起']}–{q['訖']}｜格 {q['起格']}–{q['訖格']}\n   原文：{q['原文']}\n")
        if q['非定本狀態']: fo.write(f"   狀態：含 {'、'.join(q['非定本狀態'])}\n")
        main = [f"{n} {x}" for n, x in q['異文'].items() if not x.startswith('通用字')]
        if SHOWV: fo.write(f"   異文（候選，要看圖才算）：{'；'.join(main) if main else '無真異文候選'}\n")
        if q['注']: fo.write(f"   注：{q['注']}\n")
    if A.get('推論'):
        fo.write('\n## 三、【個人推論】\n')
        for k, s in enumerate(A['推論'], 1): fo.write(f"{k}. {s['句']}〔{'；'.join(s['段'])}〕\n")
print(A['題號'], '通過' if ok else '不過', json.dumps(R['統計'], ensure_ascii=False)); [print(' ', x) for x in fails[:20]]
with open(f"{OUT}/回答稿_{A['題號']}.md", 'a', encoding='utf-8') as fo:
    fold = [(k, n, x) for k, q in enumerate(quotes, 1) for n, x in q['異文'].items() if x.startswith('通用字')]
    if fold and SHOWV:
        fo.write(f"\n## 四、通用字差異（收起，{len(fold)} 處；只是寫法不同，未刪）\n")
        for k, n, x in fold: fo.write(f"- 引文{k} {n}：{x}\n")
with open(f"{OUT}/回答稿_{A['題號']}.md", 'a', encoding='utf-8') as fo:
    fo.write(f"\n{DIST}\n")
