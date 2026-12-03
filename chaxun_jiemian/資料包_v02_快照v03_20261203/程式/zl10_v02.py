# -*- coding: utf-8 -*-
"""查詢介面 10.0 B6：定本快照 → 查詢資料包（字流、分段、葉表），以穩定格 ID 為鍵。v02
用法：python3 -I zl10_v02.py <定本解開資料夾dz> <格表tsv> <ord33.py所在資料夾> <輸出資料夾> <快照名，例 快照v03>
v02 改：①定本套與版本從資料夾名自動取（定本vNN_卷X_日期），不寫死；②快照名由參數給；其餘規則與 v01 相同。
規則：
 字流（三本各自一條，每卷一檔）
  1. 頁序：頁號數字排；同一葉分在兩套（zh-328、zh-347）照套先後。頁內讀序＝ord33.readorder（判匡判字現行程式，收件1815 三之1）。
  2. 卷：照格表「卷」欄（判匡判字 vol37 分卷）；格表「重複」欄有值的格（卷234 zh-328 128 格）跳過。
  3. 不收：種類 版心、頁碼、標點、校記；標記含版心；字以〔跨縫 或〔重疊 開頭、標記含重疊的格（收件1815 三之3：跨縫實字照收）。
  4. 收：大字、小注、圖內字、圖像（檢索字〔符〕）、要更多資料（原值照存，收件1815 三之2；檢索字：不明→□，有讀法照字）。
     字為「不明」或空白 → 檢索字 □。拆字式〔…〕整串一格。原字、種類、狀態、標記照存，不改。
 分段（只做宮內廳主字流；照雛形 build_pack_v01 分段 v01＋build_seg_v02 標題行規則 a、b，參數不改）
  段 ID＝DFHY.<卷>.<起格ID>（起格不變段 ID 就不變）。
程式只做字串、排序、座標計算，不做意思判斷。"""
import sys, os, json, glob, re, hashlib, statistics, datetime, collections as C, csv
from zoneinfo import ZoneInfo
DZ, GT, ORDDIR, OUT, SNAP = sys.argv[1:6]
sys.path.insert(0, ORDDIR); import ord33
PROG = os.path.abspath(__file__)
def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()
def now(): return datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y-%m-%d %H:%M:%S')
SKIPK = ('版心', '頁碼', '標點', '校記'); KEEP = ('大字', '小注', '圖內字', '不明', '圖像', '要更多資料')
SETS = sorted(((re.match(r'定本v\d+_卷([\d-]+)_', d).group(1), d.split('_')[0]) for d in os.listdir(DZ) if d.startswith('定本v')), key=lambda t: int(t[0].split('-')[0]))
assert len(SETS) == 4, SETS
SORD = {s: i for i, (s, _) in enumerate(SETS)}
os.makedirs(OUT, exist_ok=False)
VER = os.environ.get('PKVER', 'v02')
# 格表
GTAB = {}
with open(GT, encoding='utf-8') as f:
    rd = csv.reader(f, delimiter='\t'); hd = next(rd)
    for row in rd:
        d = dict(zip(hd, row)); GTAB[d['格ID']] = d
# 讀定本
pages = C.defaultdict(list)   # 本 -> [(葉, 套, rows, 檔)]
src = []
for st, ver in SETS:
    fs = sorted(glob.glob(f'{DZ}/{ver}_*/**/text/*.jsonl', recursive=True))
    assert fs, (st, ver)
    for f in fs:
        pg = os.path.basename(f).split('_')[0]
        rows = [json.loads(l) for l in open(f, encoding='utf-8') if l.strip()]
        pages[pg.split('-')[0]].append((pg, st, rows, f))
        src.append({'檔': os.path.relpath(f, DZ), 'sha256': sha(f)})
where = C.defaultdict(set)
for ed in pages:
    for pg, st, _, _ in pages[ed]: where[pg].add(st)
def pnum(pg): return int(re.sub(r'\D', '', pg))
def cid(pg, st, r):
    b = 'n%d_%d' % (r['框'][0], r['框'][1]) if r['序'] is None else '%04d' % r['序']
    if len(where[pg]) > 1: b = st + '.' + b
    return f"{pg.split('-')[0]}:{pg}:{b}"
stat = C.Counter(); seen_ids = set()
streams = C.defaultdict(list)   # (卷, 本) -> cells
leaf = {}
for ed in ('gnt', 'byg', 'zh'):
    for pg, st, rows, f in sorted(pages[ed], key=lambda t: (pnum(t[0]), SORD[t[1]])):
        L = leaf.setdefault(pg, {'本': ed, '套': [], '卷': [], '格數': 0, '收格數': 0, '框範圍': [0, 0]})
        L['套'].append(st)
        for r in ord33.readorder(rows):
            g = cid(pg, st, r); assert g in GTAB, g; assert g not in seen_ids, g; seen_ids.add(g)
            T = GTAB[g]; L['格數'] += 1
            x, y, w, h = r['框']; L['框範圍'] = [max(L['框範圍'][0], x + w), max(L['框範圍'][1], y + h)]
            assert T['字'].replace('\\t', '\t').replace('\\n', '\n') == (r['字'] or '') and T['狀態'] == (r.get('狀態') or ''), g
            kd = r['種類']; z = r['字'] or ''; mk = r.get('標記') or []
            if T['重複']: stat['不收:重複(234套zh-328)'] += 1; continue
            if kd in SKIPK: stat['不收:' + kd] += 1; continue
            if '版心' in mk: stat['不收:標記版心'] += 1; continue
            if z.startswith('〔跨縫'): stat['不收:跨縫記號'] += 1; continue
            if z.startswith('〔重疊') or '重疊' in mk: stat['不收:重疊'] += 1; continue
            assert kd in KEEP, (g, kd)
            if kd == '圖像': q = '〔符〕'
            elif z in ('不明', ''): q = '□'
            else: q = z
            vol = T['卷']
            if vol not in L['卷']: L['卷'].append(vol)
            L['收格數'] += 1; stat['收:' + kd] += 1
            streams[(vol, ed)].append({'id': g, 'q': q, 'z': z, 'kd': kd, 'st': r.get('狀態') or '', 'mk': mk,
                                       'pg': pg, 'ln': r['行'], 'box': r['框']})
assert seen_ids == set(GTAB), (len(seen_ids), len(GTAB))
# ---- 分段（宮內廳）----
LONG = 300; IND_MIN, IND_MAX, N_MAX, GAP_MIN, BACK = 1.7, 3.5, 8, 6.0, 1.5
TXT = ('大字', '小注', '不明', '要更多資料')
def frame(vals):
    return C.Counter(round(v / 40) * 40 for v in vals).most_common(1)[0][0]
def segment(vol, R):
    n = len(R)
    g = C.defaultdict(lambda: [1e9, -1e9, 0])
    for c in R:
        if c['kd'] in TXT:
            x, y, w, h = c['box']; k = (c['pg'], c['ln'])
            g[k][0] = min(g[k][0], y); g[k][1] = max(g[k][1], y + h); g[k][2] += 1
    byp = C.defaultdict(list)
    for (p, _), v in g.items(): byp[p].append(v)
    ch = statistics.median(c['box'][3] for c in R if c['kd'] == '大字')
    FB = {p: frame([v[1] for v in vs]) for p, vs in byp.items()}
    starts = {0: '文'}; reason = C.Counter(); prev = None
    for i, c in enumerate(R):
        kd = c['kd']
        if kd in ('圖像', '圖內字'):
            if kd == '圖像': starts[i] = '符圖'; reason['圖像'] += 1
            elif i > 0 and R[i - 1]['kd'] not in ('圖像', '圖內字'): starts[i] = '符圖'; reason['圖內字無前圖'] += 1
            continue
        if i > 0 and R[i - 1]['kd'] in ('圖像', '圖內字'): starts[i] = '文'; reason['圖後文字'] += 1
        ln = (c['pg'], c['ln'])
        if prev is not None and ln != prev and kd in TXT:
            if g[prev][1] < FB[prev[0]] - 1.2 * ch:
                if i not in starts: reason['上一行未寫滿'] += 1
                starts.setdefault(i, '文')
        if kd in TXT: prev = ln
    # 標題行規則（build_seg_v02 a、b：低格標題短行在段尾 → 移到下一段段首）
    lines = []
    for i, c in enumerate(R):
        k = (c['pg'], c['ln'])
        if not lines or lines[-1]['k'] != k: lines.append({'k': k, 'idx': []})
        lines[-1]['idx'].append(i)
    byl = C.defaultdict(list)
    for ln in lines:
        ii = [i for i in ln['idx'] if R[i]['kd'] in ('大字', '小注', '不明')]
        ln['kinds'] = set(R[i]['kd'] for i in ln['idx'])
        if ii:
            ln['top'] = min(R[i]['box'][1] for i in ii); ln['bot'] = max(R[i]['box'][1] + R[i]['box'][3] for i in ii)
            byl[ln['k'][0]].append(ln)
    for p, ls in byl.items():
        tops = sorted(l['top'] for l in ls); B = max(l['bot'] for l in ls); T0 = tops[len(tops) // 4]
        for l in ls: l['ind'] = (l['top'] - T0) / ch; l['gap'] = (B - l['bot']) / ch
    sidx = sorted(starts)
    def seg_end(a):  # 含 a 的段的訖
        nx = [s for s in sidx if s > a]; return nx[0] if nx else n
    moved = 0
    for j, ln in enumerate(lines):
        if 'ind' not in ln: continue
        if not (ln['kinds'] == {'大字'} and IND_MIN <= ln['ind'] <= IND_MAX and len(ln['idx']) <= N_MAX and ln['gap'] >= GAP_MIN): continue
        nx = next((l for l in lines[j + 1:] if 'top' in l), None)
        if nx is None or nx['top'] > ln['top'] - BACK * ch or (nx['kinds'] - {'大字', '小注', '不明'}): continue
        a0, a1 = ln['idx'][0], ln['idx'][-1]
        segstart = max(s for s in sidx if s <= a0)
        if max(s for s in sidx if s <= a1) != segstart: continue
        e = seg_end(a0)
        if a1 != e - 1: continue                        # 只處理標題行落在段尾（a、b）
        if e >= n or starts.get(e) != '文': continue
        del starts[e]; starts[a0] = '文'; moved += 1
        sidx = sorted(starts)
    reason['標題行移到下一段'] = moved
    idx = sorted(starts); segs = []
    for a, b in zip(idx, idx[1:] + [n]):
        typ = starts[a]
        if typ == '文' and b - a > LONG:
            k = -(-(b - a) // LONG); target = [a + (b - a) * t // k for t in range(1, k)]
            lb = [i for i in range(a + 1, b) if (R[i]['pg'], R[i]['ln']) != (R[i - 1]['pg'], R[i - 1]['ln'])]
            cuts = sorted({min(lb, key=lambda i: abs(i - t)) if lb else t for t in target} - {a, b})
            pts = [a] + cuts + [b]; reason['長段切子段'] += len(pts) - 2
            for x, y in zip(pts, pts[1:]): segs.append((x, y, typ, True))
        else: segs.append((a, b, typ, False))
    out = []
    for a, b, typ, sub in segs:
        lv = []
        for i in range(a, b):
            if R[i]['pg'] not in lv: lv.append(R[i]['pg'])
        out.append({'id': f'DFHY.{vol}.{R[a]["id"]}', '卷': vol, '起格': R[a]['id'], '訖格': R[b - 1]['id'], 's': a, 'e': b,
                    '類型': typ, '長段子段': sub, '字數': b - a, '葉': lv,
                    '起': {'葉': R[a]['pg'], '行': R[a]['ln']}, '訖': {'葉': R[b - 1]['pg'], '行': R[b - 1]['ln']}})
    assert out[0]['s'] == 0 and out[-1]['e'] == n and all(x['e'] == y['s'] for x, y in zip(out, out[1:]))
    assert len({s['id'] for s in out}) == len(out)
    return out, dict(reason), ch
# ---- 寫檔 ----
head = lambda name: {'名稱': name, '版本': VER, '產生程式': 'zl10_v02.py', '程式sha256': sha(PROG), '時間(台北)': now(),
                     '來源快照': SNAP, '定本套': SETS, '格表sha256': sha(GT)}
summ = {'字流': {}, '分段': {}}
for (vol, ed), R in sorted(streams.items()):
    fn = f'字流_{vol}_{ed}_{VER}.json'
    d = {'檔頭': head(f'字流_{vol}_{ed}'), '卷': vol, '本': ed, '格數': len(R),
         '欄': ['格ID', '檢索字', '原字', '種類', '狀態', '標記', '葉', '行', '框'],
         '格': [[c['id'], c['q'], c['z'], c['kd'], c['st'], '、'.join(c['mk']), c['pg'], c['ln'], c['box']] for c in R]}
    json.dump(d, open(f'{OUT}/{fn}', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    summ['字流'][fn] = {'格數': len(R), '未確認': sum(1 for c in R if '未確認' in c['st'] or c['st'] == '不明')}
    if ed == 'gnt':
        S, rs, ch = segment(vol, R)
        fs = f'分段_{vol}_gnt_{VER}.json'
        json.dump({'檔頭': dict(head(f'分段_{vol}'), 字流=fn, 字流sha256=sha(f'{OUT}/{fn}'), 規則='zl10.py 文件說明；參數同雛形 v01／v02', 字高中位數px=ch),
                   '段': S}, open(f'{OUT}/{fs}', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        tl = [s['字數'] for s in S if s['類型'] == '文']
        summ['分段'][fs] = {'段數': len(S), '文段': len(tl), '符圖段': len(S) - len(tl), '文段中位字數': statistics.median(tl), '最長': max(tl), '切點原因': rs}
json.dump({'檔頭': head('葉表'), '葉': leaf}, open(f'{OUT}/葉表_{VER}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
summ['格處理'] = dict(stat); summ['來源定本檔'] = len(src)
json.dump({'檔頭': head('轉換紀錄'), '摘要': summ, '來源': src}, open(f'{OUT}/轉換紀錄_{VER}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(f'{OUT}/SHA256SUMS.txt', 'w') as f:
    for x in sorted(os.listdir(OUT)):
        if x != 'SHA256SUMS.txt': f.write(f'{sha(os.path.join(OUT, x))}  {x}\n')
print(json.dumps({k: v for k, v in summ.items()}, ensure_ascii=False)[:3000])
