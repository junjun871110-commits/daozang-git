# 28.0 impact28.py（總監 12/02 02:40 立即修 1、2）：①函式也認 const/let/var 名 = function／箭頭函式、名 = function、window.名 = function；②pv10.js 函式外的程式有改＝一律大改（舊版算了 outside 沒用）。
# 27.0 影響判斷：impact27.py <改前站台夾> <改後站台夾> [table_v01.json] → 改到的檔、函式；大改／小改；要跑的測試
# 規則：表沒列到的檔或函式＝大改；命中核心＝大改；n7.js 只改版本字串不算。
import sys, os, re, json, glob, fnmatch, difflib
A, B = sys.argv[1], sys.argv[2]; T = json.load(open(sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(__file__), 'table_v01.json'), encoding='utf-8'))
def files(d): return {os.path.relpath(p, d) for p in glob.glob(d + '/**/*', recursive=True) if os.path.isfile(p)}
def funcs(src):
    out = {}; 
    PAT = r'function\s+([A-Za-z0-9_$]+)\s*\(|(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s+)?(?:function\b[^(]*\(|\([^()]*\)\s*=>\s*\{|[A-Za-z0-9_$]+\s*=>\s*\{)|(?:window\.)?([A-Za-z0-9_$]+)\s*=\s*(?:async\s+)?function\b[^(]*\('
    for m in re.finditer(PAT, src):
        name = m.group(1) or m.group(2) or m.group(3)
        i = src.find('{', m.end()); d = 0; j = i
        while j < len(src):
            c = src[j]
            if c == '{': d += 1
            elif c == '}':
                d -= 1
                if d == 0: break
            j += 1
        out.setdefault(name, []).append(src[m.start():j + 1])
    return out
def rowfor(f):
    for k, v in T['檔'].items():
        if any(fnmatch.fnmatch(f, p) for p in k.split('|')): return k, v
    if re.match(r'pv8_\d+\.js$', f): return 'pv8_2xx.js', T['檔']['pv8_2xx.js']
    return None, None
ch = sorted(f for f in files(A) | files(B) if not (os.path.exists(os.path.join(A, f)) and os.path.exists(os.path.join(B, f)) and open(os.path.join(A, f), 'rb').read() == open(os.path.join(B, f), 'rb').read()))
R = {'改到的檔': [], '大改原因': [], '測試': set(T['固定'])}
for f in ch:
    a = open(os.path.join(A, f), encoding='utf-8', errors='replace').read() if os.path.exists(os.path.join(A, f)) else ''
    b = open(os.path.join(B, f), encoding='utf-8', errors='replace').read() if os.path.exists(os.path.join(B, f)) else ''
    k, v = rowfor(f); ent = {'檔': f, '表列': k}
    if f == 'n7.js' and re.sub(r's2\d[a-z]', 'X', a) == re.sub(r's2\d[a-z]', 'X', b): ent['說明'] = '只改版本'; R['改到的檔'].append(ent); continue
    if f.endswith('.js'):
        FA, FB = funcs(a), funcs(b); chg = sorted(n for n in set(FA) | set(FB) if FA.get(n) != FB.get(n)); ent['函式'] = chg
        def strip(src, F):
            for L in F.values():
                for body in L: src = src.replace(body, '\x00')
            return src
        outside = strip(a, FA) != strip(b, FB)   # 28.0：函式外的程式有沒有改（不管函式有沒有改）
        if f == 'pv10.js':
            for n in chg:
                hit = next(((kk, vv) for kk, vv in T['pv10.js 函式'].items() if n in kk.split('|')), None)
                if not hit: R['大改原因'].append(f'pv10.js 函式 {n} 不在表內'); continue
                if hit[1].get('核心'): R['大改原因'].append(f'pv10.js 函式 {n}＝{hit[1]["功能"]}（核心）')
                R['測試'] |= set(hit[1].get('測試', []))
            if outside: R['大改原因'].append('pv10.js 函式外的程式有改（28.0 起一律大改）')
            R['改到的檔'].append(ent); continue
    if not v: R['大改原因'].append(f'{f} 不在表內')
    elif v.get('核心'): R['大改原因'].append(f'{f}＝{v["功能"]}（核心）')
    else: R['測試'] |= set(v.get('測試', []))
    R['改到的檔'].append(ent)
R['分級'] = '大改' if R['大改原因'] else '小改'; R['測試'] = 'ALL（全套 42 項＋reimport 全部）' if R['大改原因'] else sorted(R['測試'])
print(json.dumps(R, ensure_ascii=False, indent=1))
