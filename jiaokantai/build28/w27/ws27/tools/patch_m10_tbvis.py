# 27.0 m10：他本補淡綠底在任何標記並存時都看得見
# 根因（pv10.css，26.0 k3 加的 K6TB 段）：他本補只是一條普通的 `.c.tb{background-color:#d1fae5}`（權重 0,2,0），
#   ①「三本有差異」關閉時 `#pv10.no-d .c.d{background-color:transparent}`（1,2,0）權重較高 → 同時帶 d 的他本補（𡨚）底色被清成透明；
#   ②「框已改」`.fpg .c.rr{background:rgba(234,88,12,.16)!important;…}` 用 !important → 帶 rr 的他本補（寅）被橘色淡底蓋掉；
#   ③另：他本補開關關掉時 `#pv10.no-tb .c.tb{transparent}` 也會把同格的其他底色（d、qz…）一起清掉。
# 改法：他本補淡綠底獨立成最高優先（#pv10:not(.no-tb) .c.tb …!important，1,3,0 勝過上面兩條）；
#   同格的其他底色標記（d／u／m／qk／qz，各自開著時）改畫成同色內框（inset 3px），仍看得到；
#   框已改照舊有橘色虛線外框（outline 不動），只是不再用橘色淡底蓋掉綠底；他本補關掉時，該格回到其他標記原本的樣子。
import sys, os
D = sys.argv[1]; TAG = 'M10TB'
f = os.path.join(D, 'pv10.css'); s = open(f, encoding='utf-8').read()
if TAG in s: print('m10 已套'); sys.exit(0)
OLD = [
 '.c.tb{background-color:#d1fae5}\n#pv10.no-tb .c.tb{background-color:transparent}\n',
 '@media (prefers-color-scheme:dark){.c.tb{background-color:#064e3b}}\n',
]
for a in OLD: assert s.count(a) == 1, (a, s.count(a))
s = s.replace(OLD[0], '/* M10TB：舊的 .c.tb／#pv10.no-tb .c.tb 兩條移到檔尾 M10TB 段（獨立一層、最高優先） */\n')
s = s.replace(OLD[1], '')
RING = {'d': '#fde68a', 'u': '#e0e7ff', 'm': '#ccfbf1', 'qk': '#fbcfe8', 'qz': '#fed7aa'}
RINGD = {'d': '#78350f', 'u': '#312e81', 'm': '#134e4a', 'qk': '#831843', 'qz': '#7c2d12'}
def rings(pal):
    # 多個底色同格：內框由外往內一圈一圈疊（每圈 3px），不互蓋
    out = []
    import itertools
    ks = list(pal)
    for n in range(1, len(ks) + 1):
        for comb in itertools.combinations(ks, n):
            sel = '#pv10:not(.no-tb)' + ''.join(':not(.no-%s)' % k for k in comb) + ' .c.tb' + ''.join('.' + k for k in comb)
            sh = ','.join('inset 0 0 0 %dpx %s' % (3 * (i + 1), pal[k]) for i, k in enumerate(comb))
            out.append('%s{box-shadow:%s}' % (sel, sh))
    return '\n'.join(out)
s += ('\n/* M10TB 27.0：他本補淡綠底獨立一層、最高優先；其他底色標記改成同色內框並存；框已改只留橘色虛線外框（不蓋底） */\n'
      '#pv10:not(.no-tb) .c.tb{background-color:#d1fae5!important}\n'
      + rings(RING) + '\n'
      '@media (prefers-color-scheme:dark){#pv10:not(.no-tb) .c.tb{background-color:#064e3b!important}\n' + rings(RINGD) + '}\n'
      '/* M10TB end */\n')
open(f, 'w', encoding='utf-8').write(s); print('m10 ok pv10.css')
