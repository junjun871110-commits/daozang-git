# 28.0 m19b：卷列數字也照 511 口徑（Claude 判定一致不算待確認）
# 根因：m19 只把 __VOLTODO（下一題名單）與清單摘要改成不含 Claude 判定一致，pv4 的 volCounts（卷列「卷238 150」那個數字）
#   是另一個迴圈自己數，沒跟著改 → 卷列 150、下一題名單 108，同一卷兩個數字（t_next 數字不一致 97+80…）。
# 修在數字產生那一層：volCounts 的兩個迴圈各加「名單內一致的不算」，和 __VOLTODO 同一判準（__M19.tCJ／__M19.CJ）。
import sys, os
D = sys.argv[1]
def rep(fn, a, b, mark):
    f = os.path.join(D, fn); s = open(f, encoding='utf-8').read()
    if mark in s: return
    assert s.count(a) == 1, (fn, a[:60], s.count(a)); s = s.replace(a, b); open(f, 'w', encoding='utf-8').write(s)
rep('pv4.js', 'for (const t of TL()) if (!tDone(t)) { n[volOfTask(t)]++; n["全部"]++; }',
    'for (const t of TL()) if (!tDone(t) && !(window.__M19 && __M19.tCJ(t))) { n[volOfTask(t)]++; n["全部"]++; }   /* M19B */', 'M19B */')
rep('pv4.js', 'for (const c of collAll()) if (!cok(K[c.id])) { n[volC2(c)]++; n["全部"]++; }',
    'for (const c of collAll()) if (!cok(K[c.id]) && !(window.__M19 && __M19.CJ.has(c.id))) { n[volC2(c)]++; n["全部"]++; }   /* M19B2 */', 'M19B2 */')
print('m19b ok')
