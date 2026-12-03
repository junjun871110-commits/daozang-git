# 27.0：目錄資料換成判匡判字 35.0 的 目錄_卷232-240_v02（195 條；sha256 71f31f8883b5e5e6）。k14 寫死 v01 的雜湊，build27.sh 帶 v02 會 FAIL k14；建好站後用這支覆寫 pv11toc.js（冪等）。
import sys, os, json, hashlib
D = sys.argv[1]; J = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/w27/def35/目錄_卷232-240_v02_20261130.json'
b = open(J, 'rb').read(); h = hashlib.sha256(b).hexdigest(); assert h.startswith('71f31f8883b5e5e6'), h
L = json.loads(b); assert len(L) == 195 and all(set(x) >= {'卷', '頁', '行', 'lv', 't'} for x in L)
open(os.path.join(D, 'pv11toc.js'), 'w', encoding='utf-8').write('/* 目錄（判匡判字 35.0 目錄_卷232-240_v02_20261130.json，71f31f8883b5e5e6；195 條） */\nwindow.PV11TOC=' + json.dumps(L, ensure_ascii=False) + ';\n')
print('toc v02 ok', len(L))
