#!/bin/bash
# 27.0 一支跑完：新定本 → 逐字資料 → 建站 → 回讀、標準頁（含解釋）、待決定核算、清單、定本窗 → 全套（兩路）→ 判準
# 用法：reimport27.sh <cfg.json（定本來源）> <tag> [底=/home/claude/m_base27] [舊定本夾=/home/claude/w26/def34] [新定本夾（給接縫關卡與標準頁解釋）]
# 同時最多 2 個瀏覽器；每步記分鐘到 r_<tag>/steps.tsv；已完成的步驟（有 .ok）跳過＝可中斷接續
set -u; CFG=$1; TAG=$2; BASE=${3:-/home/claude/m_base27}; OLDDEF=${4:-/home/claude/w26/def34}; NEWDEF=${5:-$OLDDEF}
W=/home/claude/w27; PV=$W/pv8/out_$TAG; S=$W/s_$TAG; R=$W/r_$TAG; T6=/home/claude/w26/t26; G=$W/ws27/tools; mkdir -p $R
step() { local n=$1; shift; [ -f $R/$n.ok ] && { echo "跳過 $n"; return 0; }; local a=$(date +%s); echo "開始 $n $(date +%H:%M)"; if bash -c "$*"; then touch $R/$n.ok; echo -e "$n\t$(( ($(date +%s)-a+30)/60 ))" >> $R/steps.tsv; else echo "失敗 $n"; exit 1; fi; }
step pv8   "python3 /home/claude/w26/pv8/build_pv8data_v26.py $PV $CFG > $R/pv8.log 2>&1"
step build "bash $W/ws27/build27.sh $BASE $S $PV ${TOCJ:-} > $R/build.log 2>&1 && tail -1 $R/build.log | grep -q '^built'"
# 第一組：兩路
step g1 "( timeout 3600 python3 $W/t27/t_readback27.py $S 9501 $R/rb.json > $R/rb.log 2>&1; timeout 1200 python3 $T6/t_todo26.py $S 9502 $R/todo.json > $R/todo.log 2>&1; timeout 1200 python3 $T6/t_list26.py $S 9503 $R/list.json > $R/list.log 2>&1 ) & ( timeout 1800 python3 $T6/t_std26.py $S 9504 $R/std.json cmp $T6/std_base_s26a.json > $R/std.log 2>&1; python3 $G/std_explain27.py $R/std.json $OLDDEF $NEWDEF $R/std_explain.json > $R/std_explain.log 2>&1; timeout 1200 python3 $T6/t_defwin26.py $S 9505 $R/defwin.json > $R/defwin.log 2>&1; [ -f $W/t27/t_tbvis27.py ] && timeout 1500 python3 $W/t27/t_tbvis27.py $S 9506 $R/tbvis.json > $R/tbvis.log 2>&1; true ) & wait"
step reg "DEFDIRS=$NEWDEF bash $W/t27/run_reg27.sh $S $R/reg 9600 2 > $R/reg_run.log 2>&1"
python3 $G/gate27.py $R/reg${GEXTRA:-} ${GBASE:-} > $R/gate.txt
{ echo "== 回讀"; tail -1 $R/rb.log; python3 $G/rb_except27.py $R/rb.json ${RBX:-/home/claude/w27/def35b/清單_定本回讀已確認例外_v02b_20261201.csv} $R/rb_except.json; echo "== 標準頁"; tail -1 $R/std.log; tail -1 $R/std_explain.log; echo "== 待決定核算"; tail -1 $R/todo.log | cut -c1-300; echo "== 清單"; tail -1 $R/list.log; echo "== 定本窗"; tail -1 $R/defwin.log; echo "== 他本補看得到"; grep 合計 $R/tbvis.log 2>/dev/null | tail -1; echo "== 全套"; cat $R/gate.txt; } > $R/總結.txt
cat $R/總結.txt; echo DONE > $R/done
