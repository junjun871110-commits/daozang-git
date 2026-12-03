import sys, json, glob, os
sys.argv = ['x', '/home/claude/m_ba47/seam20.js', '/home/claude/w26/def34']
s = open(sys.argv[1], encoding='utf-8').read(); i = s.index('window.SEAM20 = ') + 16; S = json.loads(s[i:s.index('};', i) + 1])
F = {}
for f in glob.glob('/home/claude/w26/def34/**/gnt-*_定_*.jsonl', recursive=True): F[os.path.basename(f).split('_定_')[0]] = f
def px(poly, y):
    for k in range(1, len(poly)):
        if poly[k][1] >= y:
            a, b = poly[k - 1], poly[k]; return b[0] if b[1] == a[1] else a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])
    return poly[-1][0]
for key, side, ln in [('3637-0015|3637-0016','B',2), ('3640-0008|3640-0009','A',17)]:
    e = S[key]; A, B = key.split('|'); pid = B if side=='B' else A; dx, dy = (0,0) if side=='B' else (e['ox'], e['oy'])
    print('==', key, side, ln, 'file', F['gnt-'+pid].split('def34/')[1], 'ox,oy', e.get('ox'), e.get('oy'), 'poly', e['poly'])
    R = [json.loads(l) for l in open(F['gnt-'+pid])]
    for r in R:
        if r.get('行') in (ln-1, ln, ln+1):
            x,y,w,h = r['框']; cx = x+w/2+dx; cy = y+h/2+dy; xx = px(e['poly'], cy)
            print(r['序'], '行', r['行'], r['框'], r['種類'], r['字'], '左' if cx<xx else '右', round(cx-xx), (r.get('備註') or '')[:80], r.get('抄補'))
