# 新舊兩份 export_answers 輸出資料夾比：校字答案、修框紀錄、校框卡答案 各新增／改變幾筆。用法：count_diff_v02.py <舊資料夾> <新資料夾>
import csv, sys, json, os
def rows(d, f): 
    p = os.path.join(d, f); return [tuple(r) for r in csv.reader(open(p, encoding='utf-8-sig'))][1:] if os.path.exists(p) else []
o = {}
for k, f in [('校字', '1_校字答案.csv'), ('修框', '2_修框紀錄.csv'), ('校框卡', '3_校框卡答案.csv')]:
    a, b = set(rows(sys.argv[1], f)), set(rows(sys.argv[2], f)); o[k] = {'舊': len(a), '新': len(b), '新增或改變': len(b - a), '不見': len(a - b)}
print(json.dumps(o, ensure_ascii=False))
