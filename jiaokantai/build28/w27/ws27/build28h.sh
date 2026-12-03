#!/bin/bash
# 28.0 下一版 s28b：s28a 全部＋判匡判字36.0 題目資料候選 coll25.js＋逐字資料 out_v37b（定本 v19／v09／v14／v15，builder v28）＋m21 缺本出欄
set -e
DST=${1:-/home/claude/w27/s_h}
bash /home/claude/w27/ws27/build27.sh /home/claude/m_base27 $DST /home/claude/w28/pv8/out_v37b /home/claude/w27/def35/目錄_卷232-240_v02_20261130.json
cp /home/claude/w28/in36/coll25.js $DST/coll25.js
[ "$(sha256sum < $DST/coll25.js | cut -c1-16)" = b294cb18dead1c31 ] || { echo coll25 sha 錯; exit 1; }
python3 /home/claude/w27/ws27/next/patch_m21_misscol.py $DST
python3 /home/claude/w27/ws27/next/patch_k99_28b.py $DST
for f in $DST/*.js; do node -e "new Function(require('fs').readFileSync('$f','utf8'))" || { echo SYNTAX $f; exit 1; }; done
echo built28h $DST
