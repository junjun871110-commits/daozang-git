# 27.0 m14（總監 15:10 驗收）：目錄欄「目前位置」框色用 --accent（淺色＝#1E4A5A 深青灰），定本窗用 --toc-ring-p（#1f6feb 藍），兩邊不一致。
# 改：--toc-ring 改指同一個藍色變數 --toc-ring-p；淺色、深色兩邊都同一個藍。只動 pv10.css。
import sys, os
D = sys.argv[1]; f = os.path.join(D, 'pv10.css'); s = open(f, encoding='utf-8').read()
if 'M14RING' in s: print('m14 已套'); sys.exit()
a = '--toc-ring:var(--accent);'
assert s.count(a) == 1, s.count(a)
s = s.replace(a, '--toc-ring:var(--toc-ring-p);') + '\n/* M14RING：目前位置框色兩邊同一個藍（--toc-ring-p） */\n'
open(f, 'w', encoding='utf-8').write(s); print('m14 ok')
