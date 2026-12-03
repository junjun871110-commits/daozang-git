# 26.0 k14：目錄資料換成判匡判字 34.0 的 目錄_卷232-240_v01（195 條，卷232–240；格式同 PV11TOC；3baf6610f059c123）
import sys, os, json, hashlib
D, J = sys.argv[1], sys.argv[2]; b = open(J, 'rb').read(); assert hashlib.sha256(b).hexdigest()[:16] in ('3baf6610f059c123', '71f31f8883b5e5e6')
L = json.loads(b); assert len(L) == 195 and all(set(x) >= {'卷', '頁', '行', 'lv', 't'} for x in L)
open(os.path.join(D, 'pv11toc.js'), 'w', encoding='utf-8').write('/* 目錄（判匡判字 34.0 目錄_卷232-240_v01_20261130.json，3baf6610f059c123；195 條，對主本影像核過） */\nwindow.PV11TOC=' + json.dumps(L, ensure_ascii=False) + ';\n')
print('k14 ok', len(L))
