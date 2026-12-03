#!/bin/bash
# 27.0 全套回歸（v02：keys_字 分三段跑再合併；fub 換 t_fub27）＝24.0 全套，改：c6 換 t_c6_26；next3 逐卷換 t_next27（每 SEG 題重載頁面，防記憶體當掉；順序與不分段相同）；接縫關卡用現行定本（DEFDIRS）、換 gate_seam27（按實體直行）；collr 換 t_collr27（按卷判舊頁號）
# 24.0 全套回歸＝23.0 全套；c6mv 換 t_c6_24（C6 定案後預設三層）、gap23 換 t_gap24（缺口實數）；加 nbfull24、collr24、def（t_def 卷232–234）
# 用法：run_reg23.sh <站台絕對路徑> <輸出夾> <起始埠> <路數>   不 pkill：每項用自己的埠；每項記分鐘到 times.tsv
SITE=$1; O=$2; BP=${3:-9000}; N=${4:-2}; mkdir -p $O; touch $O/times.tsv
T19=/home/claude/w19b/t19; T20=/home/claude/w20/t20; L=sREG_$BP; ln -sfn $SITE /home/claude/w18/$L
TESTS=()
for s in 0 1 2; do TESTS+=("next$s|cd /home/claude/w18 && timeout 1700 python3 t18/t_next.py $L PORT $O/next$s.json 9999 $s > $O/next$s.log 2>&1"); done
for v in 卷232 卷233 卷234 卷235 卷236 卷237 卷238 卷239 卷240; do TESTS+=("next3_$v|cd /home/claude/w18 && VS=$v SEG=${SEG:-10} timeout 3600 python3 /home/claude/w27/t27/t_next27.py $L PORT $O/next3_$v.json 9999 3 > $O/next3_$v.log 2>&1"); done
TESTS+=("move|timeout 600 python3 $T20/t_move.py $SITE PORT $O/move.json > $O/move.log 2>&1")
TESTS+=("undo2|cd /home/claude/w18 && timeout 900 python3 t18/t_undo2.py $L PORT $O/undo2.json > $O/undo2.log 2>&1")
TESTS+=("undo|cd /home/claude/w18 && timeout 1500 python3 t18/t_undo.py $L PORT $O/undo.json 2 3 > $O/undo.log 2>&1")
TESTS+=("fub|cd /home/claude/w18 && timeout 2400 python3 /home/claude/w27/t27/t_fub27.py $L PORT $O/fub.json 2 > $O/fub.log 2>&1")
TESTS+=("fu3|cd /home/claude/w18 && timeout 600 python3 t18/t_fu3.py $L PORT $O/fu3.json > $O/fu3.log 2>&1")
TESTS+=("kq2|timeout 1700 python3 /home/claude/w17b/ws15/test/t_kq2.py $SITE PORT $O/kq2.json > $O/kq2.log 2>&1")
TESTS+=("idc|timeout 900 python3 /home/claude/w17b/ws15/test/t_idc.py $SITE PORT > $O/idc.log 2>&1")
TESTS+=("bar|timeout 2400 python3 $T20/t_bar20.py $SITE PORT $O/bar.json > $O/bar.log 2>&1")
TESTS+=("keys_框|CATS=框 timeout 1800 python3 $T19/t_keys.py $SITE PORT $O/keys_框.json > $O/keys_框.log 2>&1")
TESTS+=("keys_字|for g in 卷232,卷233,卷234 卷235,卷236,卷237 卷238,卷239,卷240; do [ -s $O/keys_字_\$g.json ] || CATS=字 VS=\$g timeout 1800 python3 /home/claude/w27/t27/t_keys27.py $SITE PORT $O/keys_字_\$g.json > $O/keys_字_\$g.log 2>&1; done; python3 /home/claude/w27/t27/keys_merge27.py $O/keys_字.json $O/keys_字_卷232,卷233,卷234.json $O/keys_字_卷235,卷236,卷237.json $O/keys_字_卷238,卷239,卷240.json > $O/keys_字.log 2>&1")
TESTS+=("rv19b|timeout 1200 python3 /home/claude/w22/test/t_rv19b.py $SITE PORT $O/rv19b.json > $O/rv19b.log 2>&1")
TESTS+=("fu19|timeout 1200 python3 /home/claude/w27/t27/t_fu19_28.py $SITE PORT $O/fu19.json > $O/fu19.log 2>&1")
TESTS+=("card|timeout 1500 python3 $T20/t_card20.py $SITE PORT $O/card.json > $O/card.log 2>&1")
TESTS+=("ids|timeout 1500 python3 $T19/t_ids.py $SITE PORT $O/ids.json > $O/ids.log 2>&1")
TESTS+=("smoke|timeout 900 python3 $T20/t_smoke.py $SITE PORT $O/smoke.json > $O/smoke.log 2>&1")
TESTS+=("dot1440|timeout 2400 python3 /home/claude/w21/test/t_dot21.py $SITE PORT $O/dot_1440.json '' 1440 > $O/dot_1440.log 2>&1")
TESTS+=("dot390|timeout 2400 python3 /home/claude/w21/test/t_dot21.py $SITE PORT $O/dot_390.json '' 390 > $O/dot_390.log 2>&1")
TESTS+=("c6_26|timeout 900 python3 /home/claude/w26/t26/t_c6_26.py $SITE PORT $O/c6_26.json > $O/c6_26.log 2>&1")
TESTS+=("composer|timeout 1500 python3 $T20/t_composer.py $SITE PORT $O/composer.json > $O/composer.log 2>&1")
TESTS+=("cs22|timeout 1200 python3 /home/claude/w22/test/t_cs22.py $SITE PORT $O/cs.json > $O/cs.log 2>&1")
TESTS+=("ls22|timeout 1800 python3 /home/claude/w22/test/t_ls22.py $SITE PORT $O/ls.json > $O/ls.log 2>&1")
TESTS+=("gap24|timeout 1200 python3 /home/claude/w24/t24/t_gap24.py $SITE PORT $O/gap.json > $O/gap.log 2>&1")
TESTS+=("pg24|timeout 300 python3 /home/claude/w24/t24/t_pg24.py $SITE PORT $O/pg.json > $O/pg.log 2>&1")
TESTS+=("seam24|python3 /home/claude/w27/ws27/gate/gate_seam27.py $SITE/seam20.js ${DEFDIRS:-/home/claude/w26/def34} > $O/seam.log 2>&1")
TESTS+=("rvat24|timeout 600 python3 /home/claude/w24/t24/t_rvat24.py $SITE PORT $O/rvat.json > $O/rvat.log 2>&1")
TESTS+=("nbfull24|timeout 900 python3 /home/claude/w24/t24/t_nbfull24.py $SITE PORT $O/nbfull.json > $O/nbfull.log 2>&1")
TESTS+=("collr24|timeout 1200 python3 /home/claude/w27/t27/t_collr27.py $SITE PORT $O/collr.json > $O/collr.log 2>&1")
TESTS+=("def|timeout 3000 python3 /home/claude/w17/ws15/test/t_def.py $SITE PORT $O/def.json 卷232,卷233,卷234 > $O/def.log 2>&1")
TESTS+=("ref|timeout 900 python3 $T20/t_ref20.py $SITE PORT > $O/ref.log 2>&1")
TESTS+=("gate_nb|cd /home/claude/w20/gate && node dumpnb.js $SITE $O/nb.json > $O/gate_nb.log 2>&1 && python3 gate_nb.py $O/nb.json >> $O/gate_nb.log 2>&1")
ONLY=${ONLY:-}
lane() { local k=$1; local i=0; for t in "${TESTS[@]}"; do if [ $((i % N)) -eq $k ]; then nm=${t%%|*}; cmd=${t#*|}; if [ -n "$ONLY" ] && ! echo " $ONLY " | grep -q " $nm "; then i=$((i+1)); continue; fi; if grep -q "^$nm	" $O/times.tsv; then i=$((i+1)); continue; fi; cmd=${cmd//PORT/$((BP + i))}; a=$(date +%s); bash -c "$cmd"; e=$(date +%s); echo -e "$nm\t$k\t$(( (e-a+30)/60 ))\t$((e-a))" >> $O/times.tsv; fi; i=$((i+1)); done; }
S0=$(date +%s); for k in $(seq 0 $((N-1))); do lane $k & done; wait; echo -e "總\t-\t$(( ($(date +%s)-S0+30)/60 ))\t$(( $(date +%s)-S0 ))" >> $O/times.tsv; echo DONE > $O/done
