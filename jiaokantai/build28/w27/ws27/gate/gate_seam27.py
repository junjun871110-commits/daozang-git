# 27.0 關卡（取代 gate_seam24）：宮內廳接縫折線不得切穿「同一直行」。
# 舊判準（24.0b）：用定本「行」欄位當一直行。判匡判字34.0 起「行」改成「一組一個行號（讀序跨行的同一組、雙行左右兩半併用最小行號）」，
#   一個行號可含兩條以上實體直行（例 3640-0008 行17＝「中孚遣撽…」一條＋「行符和合…」一條）；折線剛好走在兩條直行中間也被當成「同一行被切成兩張」。
# 新判準：同一「行」裡，再按框的左右範圍分成實體直行（左右重疊 ≥ 窄框寬的 30% 就算同一直行，連鎖合併）；
#   同一實體直行裡記了字的格，框中心有的在折線左、有的在右 ＝ 切穿（只算離折線 400px 內）。其餘規則照 24.0b。
# 用法：python3 gate_seam27.py <seam20.js> <定本 text 夾…> [--shift A|B=dx]（--shift：自我驗證用，把某對折線整條左右移 dx px）
import sys, json, glob, os
args = [a for a in sys.argv[1:] if not a.startswith('--shift')]; SH = {}
for a in sys.argv[1:]:
    if a.startswith('--shift'): k, v = a.split('=', 1)[1].rsplit('=', 1); SH[k] = int(v)
s = open(args[0], encoding='utf-8').read(); i = s.index('window.SEAM20 = ') + 16; S = json.loads(s[i:s.index('};', i) + 1])
F = {}
for d in args[1:]:
    for f in glob.glob(os.path.join(d, '**', 'gnt-*_定_*.jsonl'), recursive=True): F[os.path.basename(f).split('_定_')[0]] = f
def rows(pid):
    f = F.get('gnt-' + pid); return [json.loads(l) for l in open(f, encoding='utf-8')] if f else None
def px(poly, y):
    for k in range(1, len(poly)):
        if poly[k][1] >= y:
            a, b = poly[k - 1], poly[k]; return b[0] if b[1] == a[1] else a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])
    return poly[-1][0]
def cols(L):   # L：[(x, w, rec)] → 實體直行（左右範圍重疊連鎖合併）
    L = sorted(L, key=lambda t: t[0]); G = []
    for t in L:
        for g in G:
            if any(min(t[0] + t[1], u[0] + u[1]) - max(t[0], u[0]) >= .3 * min(t[1], u[1]) for u in g): g.append(t); break
        else: G.append([t])
    # 連鎖：兩群之間有重疊就併
    ch = True
    while ch:
        ch = False
        for a in range(len(G)):
            for b in range(a + 1, len(G)):
                if any(min(t[0] + t[1], u[0] + u[1]) - max(t[0], u[0]) >= .3 * min(t[1], u[1]) for t in G[a] for u in G[b]): G[a] += G.pop(b); ch = True; break
            if ch: break
    return G
SK = {'版心', '頁碼', '標點', '校記'}
out = []; npair = 0; nmulti = 0
for key, e in S.items():
    A, B = key.split('|'); RA, RB = rows(A), rows(B)
    if RA is None or RB is None or not e.get('poly'): continue
    npair += 1; P = [[x + SH.get(key, 0), y] for x, y in e['poly']]
    for side, R, dx, dy in (('B', RB, 0, 0), ('A', RA, e['ox'], e['oy'])):
        G = {}
        for r in R:
            z = str(r['字'])
            if z.startswith('〔') or r['種類'] in SK or r.get('行') is None: continue
            x, y, w, h = r['框']; x += dx; y += dy
            if not (0 <= x + w / 2 <= 6600): continue
            cx, cy = x + w / 2, y + h / 2; xx = px(P, cy)
            G.setdefault(r['行'], []).append((x, w, ('左' if cx < xx else '右', r['序'], z, round(cx - xx))))
        for ln, L in G.items():
            C = cols(L)
            if len(C) > 1: nmulti += 1
            for c in C:
                T = [t[2] for t in c]; sides = {t[0] for t in T}; near = [t for t in T if abs(t[3]) < 400]
                if len(sides) > 1 and near: out.append([key, side, ln, ''.join(t[2] for t in T if t[0] == '左'), ''.join(t[2] for t in T if t[0] == '右')])
print(json.dumps({'接縫對': npair, '同一直行被切成兩張': len(out), '一個行號含多條直行': nmulti, '例': out[:20]}, ensure_ascii=False))
