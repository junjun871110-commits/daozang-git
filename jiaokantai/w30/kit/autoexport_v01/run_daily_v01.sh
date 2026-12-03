#!/bin/bash
# 校勘台答案每天自動匯出 v01（校勘台系統 30.0）：容器端步驟。輸入＝已從 NAS 拿到的原始紀錄檔；輸出＝和 export_answers_v01 同格式的資料夾＋tgz。
# 用法：run_daily_v01.sh <原始紀錄.json> <輸出上層資料夾>
# 唯讀：不連雲端、不寫雲端；校勘台程式只在本機假雲端重播（寫入只留在本機分頁記憶體）。輸出資料夾已存在就停（不覆寫）。
set -euo pipefail
K=$(cd "$(dirname "$0")" && pwd); IN=$1; OUT=$2; mkdir -p "$OUT"
python3 -c "import playwright" 2>/dev/null || pip install --break-system-packages -q playwright
python3 -m playwright install chromium >/dev/null 2>&1 || true
B=$(basename "$IN" .json); TAG=${B#道藏校勘台_雲端原始紀錄_}; TMP=$(mktemp -d)
python3 "$K/tools/replay_v01.py" "$K/site" 9890 "$IN" "$TMP/backup.json" | tail -1 > "$TMP/replay.json"
python3 -I "$K/tools/export_answers_v01.py" "$TMP/backup.json" "$OUT" "自動_$TAG" | tail -1
D=$(ls -d "$OUT"/答案匯出_自動_${TAG}_rev* | tail -1); cp "$TMP/replay.json" "$D/重播紀錄.json"; sha256sum "$IN" | cut -c1-64 > "$D/原始紀錄_sha256.txt"
tar czf "$D.tgz" -C "$OUT" "$(basename "$D")"; echo "OK $D $(sha256sum "$D.tgz" | cut -c1-16)"
