# 從 NAS 上最新一份原始紀錄算各分區最後時間（給 browser_check_dump_v02.js 的 window.__DZPREV）。用法：prev_maxat_v02.py <原始紀錄資料夾>
import json, sys, glob, os
fs = sorted(glob.glob(os.path.join(sys.argv[1], '道藏校勘台_雲端原始紀錄_*.json')))
if not fs: print(json.dumps({'stop': '沒有上一份原始紀錄'})); sys.exit()
d = json.load(open(fs[-1])); m = {p: max([int((x.get('data') or {}).get('at') or 0) for x in v] or [0]) for p, v in d['parts'].items()}
print(json.dumps({'prev_file': os.path.basename(fs[-1]), 'maxAt': m}, ensure_ascii=False))
