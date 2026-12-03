#!/bin/bash
# 分身1 第5、6節：新建站上逐項重跑（一次一個瀏覽器；開跑前等 available ≥3500MB）；已有結果檔的跳過＝可接續
S=/home/claude/w27/s1/final; O=/home/claude/w27/t27/rf; mkdir -p $O; cd /home/claude/w18; ln -sfn $S sREG_s1final
waitmem() { for i in $(seq 1 120); do a=$(free -m | awk 'NR==2{print $7}'); [ $a -ge 3500 ] && return; sleep 10; done; }
run() { local n=$1; shift; [ -s $O/$n.json ] && { echo "跳過 $n"; return; }; waitmem; local a=$(date +%s); bash -c "$*" > $O/$n.log 2>&1; echo -e "$n\t$(( $(date +%s)-a ))s" >> $O/times.tsv; }
run vol237 "timeout 600 python3 /home/claude/w27/t27/t_vol237_27.py $S 9470 $O/vol237.json"
run fu19 "timeout 1200 python3 /home/claude/w19b/t19/t_fu19.py $S 9471 $O/fu19.json"
run collr27 "timeout 1200 python3 /home/claude/w27/t27/t_collr27.py $S 9472 $O/collr27.json"
run pg24 "timeout 300 python3 /home/claude/w24/t24/t_pg24.py $S 9473 $O/pg24.json"
run c6_26 "timeout 900 python3 /home/claude/w26/t26/t_c6_26.py $S 9474 $O/c6_26.json"
run todo26 "timeout 1200 python3 /home/claude/w26/t26/t_todo26.py $S 9475 $O/todo26.json"
run next2 "timeout 1700 python3 t18/t_next.py sREG_s1final 9476 $O/next2.json 9999 2"
run kq2 "timeout 1700 python3 /home/claude/w17b/ws15/test/t_kq2.py $S 9477 $O/kq2.json"
echo DONE > $O/done
