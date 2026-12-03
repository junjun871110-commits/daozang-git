#!/bin/bash
# 27.0：<底（m_44d8＋線上判匡判字新檔）> <輸出> <逐字資料夾> [目錄json]
# ＝26.0 build.sh 全部 k patch（k99 換 k99_27）＋27.0 的 m patch（w27/ws27/tools/patch_m*.py，若有）
SRC=$1; DST=$2; PV8=$3; TOCJ=${4:?28.0：第 4 個參數（目錄 json）必填，不再默默用目錄 v01；例：/home/claude/w27/def35/目錄_卷232-240_v02_20261130.json}
T6=/home/claude/w26/ws26/tools; T7=/home/claude/w27/ws27/tools; rm -rf $DST; cp -r $SRC $DST
for p in k1_list k2_defwin k3_xr_tb k4_toc k7_fig k8_deftext k10_dzw k11_note k12_dot k15_irrnum k16_todo; do python3 $T6/patch_$p.py $DST > /dev/null || { echo FAIL $p; exit 1; }; done
python3 $T6/patch_k5_data.py $DST $PV8 > /dev/null || { echo FAIL k5; exit 1; }
python3 $T7/patch_k14_27.py $DST $TOCJ > /dev/null || { echo FAIL k14; exit 1; }
python3 $T6/patch_k99_ver.py $DST > /dev/null || { echo FAIL k99; exit 1; }
# 27.0 m11：patch_m 依數字排序（m1…m4、m10、m11）
for f in $(ls $T7/patch_m*.py 2>/dev/null | sort -V); do python3 $f $DST > /dev/null || { echo FAIL $f; exit 1; }; done
[ "$(sha256sum < $TOCJ | cut -c1-16)" = 71f31f8883b5e5e6 ] && { python3 $T7/toc27_v02.py $DST $TOCJ > /dev/null || { echo FAIL toc27; exit 1; }; }
python3 $T7/patch_k99_28.py $DST > /dev/null || { echo FAIL k99_27; exit 1; }
bad=0; for f in $DST/*.js; do node -e "new Function(require('fs').readFileSync('$f','utf8'))" 2>/dev/null || { echo "SYNTAX $f"; bad=1; }; done
[ $bad = 0 ] && echo built $DST || exit 1
