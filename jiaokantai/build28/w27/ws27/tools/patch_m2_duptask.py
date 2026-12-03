# 27.0 m2：複本頁（PV15PG.pages[id].dup，例 zh-350＝zh-350r 的同號舊頁）上的題，按「從此改」要留在那頁。
# 根因：pv6.js tabs() 每次重畫都檢查「目前頁在不在本卷頁列」；P20STD 讓複本頁 inVol()＝false（整頁頁列不列複本），
#   openTask 剛把頁設成 zh-350，tabs() 馬上當成「頁不在本卷」自動換到本卷第一頁（gnt-3642-0006）→ kq2「從此改落錯頁」t-zh-350#b0。
#   44d8 的 qimg26.js（判匡判字34.0 第二批）把 zh-350#b3 標需重看，這題才重新出現在待決定，舊程式問題才浮出來。
# 修法：目前頁是複本頁、且正在修的題（P().task）就在這頁 → 不自動換頁。頁列照舊不列複本頁。冪等。
import sys, os
D = sys.argv[1]; f = os.path.join(D, 'pv6.js'); s = open(f, encoding='utf-8').read()
if 'M2DUPTASK' in s: print('m2 已套'); sys.exit()
a = '    if (!inVol(cur) && A.length) {'
assert s.count(a) == 1
b = ('    const dupTask = (() => { try { const g = ((window.PV15PG || {}).pages || {})[cur], tk = P().task && taskById(P().task); return !!(g && g.dup && tk && tk.page === cur); } catch (e) { return false; } })();   /* M2DUPTASK 27.0：複本頁上正在修的題，不自動換頁 */\n'
     '    if (!inVol(cur) && A.length && !dupTask) {')
s = s.replace(a, b); open(f, 'w', encoding='utf-8').write(s); print('m2 ok')
