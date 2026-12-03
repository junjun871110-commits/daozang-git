#!/bin/bash
# 30.0 發佈前全套：全套回歸（run_reg27，兩路）＋第一組（回讀、標準頁、待決定、清單、定本窗、他本補）＋加跑（28.0 固定 13 項）＋30.0 新測試 3 項。已有結果跳過＝可接續。每項記秒數到 times.tsv
S=${1:-/home/claude/w30/s30}; R=${2:-/home/claude/w30/r30}; DAT=/home/claude/exp/答案匯出_20261203_1244_rev36936/0_輸入_校勘台JSON備份_rev36936.json
W=/home/claude/w27; T=$W/t27; T6=/home/claude/w26/t26; G=$W/ws27/tools; mkdir -p $R/x; A0=$(date +%s)
run() { local n=$1; shift; [ -s $R/x/$n.json ] || [ -f $R/x/$n.ok ] && { echo "跳過 $n"; return; }; local a=$(date +%s); bash -c "$*" > $R/x/$n.log 2>&1; local rc=$?; [ $rc = 0 ] && touch $R/x/$n.ok; echo -e "$n\t$rc\t$(( $(date +%s)-a ))" >> $R/x/times.tsv; }
( [ -f $R/reg/done ] || DEFDIRS=$W/def37 bash /home/claude/w30/run_reg30.sh $S $R/reg 9700 1 > $R/reg_run.log 2>&1 ) &
(
run rb "timeout 3600 python3 $T/t_readback27.py $S 9801 $R/x/rb.json"
run todo "timeout 1200 python3 $T6/t_todo26.py $S 9802 $R/x/todo.json"
run list "timeout 1200 python3 $T6/t_list26.py $S 9803 $R/x/list.json"
run std "timeout 1800 python3 $T6/t_std26.py $S 9804 $R/x/std.json cmp $T6/std_base_s26a.json && python3 $G/std_explain27.py $R/x/std.json /home/claude/w26/def34 $W/def37 $R/x/std_explain.json"
run defwin "timeout 1200 python3 $T6/t_defwin26.py $S 9805 $R/x/defwin.json"
run tbvis27 "timeout 1500 python3 $T/t_tbvis27.py $S 9806 $R/x/tbvis27.json"
run k7_30 "timeout 1500 python3 /home/claude/w30/t_k7_30.py $S 9807 $DAT $R/x/k7_30.json"
run m24_30 "cd /home/claude/w30 && python3 -c \"import json;s=open('$S/pv18.js').read();o=[];[o.append(s[s.index(t):s.index('})();',s.index(t))+5]) for t in ['/* P19HEAL6','/* P20MOVE']];json.dump(o,open('$R/x/snip.json','w'))\" && timeout 600 python3 /home/claude/w30/t_m24_30.py $S 9808 $DAT $R/x/m24_30.json $R/x/snip.json"
run m22_30 "timeout 1500 python3 /home/claude/w30/t_m22_30.py $S 9810 $DAT $R/x/m22_30.json $W/s_h"
run fu19 "timeout 1200 python3 $T/t_fu19_28.py $S 9813 $R/x/fu19.json"
run edd28 "timeout 2400 python3 $T/t_edd28.py $S 9814 $R/x/edd28.json 40"
run m21_28 "timeout 1500 python3 $T/t_m21_28.py $S 9815 $R/x/m21_28.json z233-N038,z239-J001,z234-J038,z239-J003,z233-K128,z232-J218,z240-N301,z234-N301,z233-N131,z234-N080"
run fub27 "timeout 900 bash -c \"cd /home/claude/w18 && ln -sfn $S sF30 && python3 $T/t_fub27.py sF30 9816 $R/x/fub27.json 2\""
run toc27 "timeout 1500 python3 $T/t_toc27.py $S 9817 $R/x/toc27.json $W/r_m12/toc_dump_cb90.json $W/def35/目錄_卷232-240_v02_20261130.json"
run cardbox27 "timeout 3000 python3 $T/t_cardbox27.py $S 9818 $R/x/cardbox27.json 1"
run listbar27 "timeout 1500 python3 $T/t_listbar27.py $S 9819 $R/x/listbar27.json"
run search27 "timeout 2400 python3 $T/t_search27.py $W/s_3 $S 9820 $R/x/search27.json"
run m19cj27 "timeout 1500 python3 $T/t_m19cj27.py $S 9821 $R/x/m19cj27.json"
run flow_m18 "timeout 1500 python3 $T/t_flow_m18.py $S 9822 $R/x/flow_m18.json"
run shot "timeout 1500 python3 $T/t_shot27.py $W/s_3 $S 9823 $R/x/shot"
) &
wait; echo -e "總\t-\t$(( $(date +%s)-A0 ))" >> $R/x/times.tsv
python3 $G/gate27.py $R/reg > $R/gate.txt 2>&1; echo DONE > $R/done
