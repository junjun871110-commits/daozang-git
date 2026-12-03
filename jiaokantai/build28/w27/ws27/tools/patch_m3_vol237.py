# 27.0 m3：卷237 卷界頁（宮內廳檔號 3641-0014＝頁表 id gnt-3641-0014r；序1–165 卷236、序166–196 卷237，判匡判字 35.0 看圖確認）。
# 根因（在「逐字資料」那一層）：build_pv8data 用 page_vol_all.json 查頁的卷，那張表以頁表 id 為鍵，定本宮內廳檔名卻是檔號；
#   gnt-3641-0014 這個 id 是檔號 3643-0014（卷240）→ 查到卷240、不在本組 → 跟前一頁＝整頁卷236：卷237 卷首 19 字跑進卷236、目錄卷237 卷首 2 條定位不到。
#   站台的頁表（PV15PG／PV4MAP）本來就是卷236＋卷237，整頁頁列、卷列不受影響。
# 修法：①逐字資料改用 ws27/tools/pagevol27.py 產生的檔號鍵頁表（pv8m3/page_vol_no27.json、cfg35_m3.json）重產 → 卷236 這頁序1–165、卷237 序166–196。
#   ②本 patch（建站時）：a. 關卡：站台的 pv8_236.js／pv8_237.js 必須已是正確切點，否則建站失敗（M3SKIP=1 可略過，只給比對舊資料用）；
#   （v01 試過「跨卷頁的一般題照題號的卷」：t-zh-328#q234-009、t-zh-348#q239-B01-03／-06 三題會換卷，next 測試照頁判卷而報錯；
#    這是改題目卷別的決定，不在本次範圍 → 拿掉，列為待決定。）站台頁表本來就是卷236＋卷237，不用改；m1 的符題跟來源卡同卷，和本頁一致。只檢查、不改檔＝冪等。
import sys, os, json
D = sys.argv[1]
def pv8(v):
    s = open(os.path.join(D, 'pv8_%s.js' % v), encoding='utf-8').read(); k = 'PV8D["卷%s"]=' % v; i = s.index(k) + len(k); return json.loads(s[i:s.rindex(';')])
def seqs(v):
    d = pv8(v); P = d['pages']['宮內廳']
    if 'gnt-3641-0014' not in P: return []
    i = P.index('gnt-3641-0014'); return [t[9] for t in d['T']['宮內廳'] if t[0] == i]
s6, s7 = seqs('236'), seqs('237')
ok = bool(s6) and max(s6) <= 165 and bool(s7) and min(s7) >= 166
if not ok and os.environ.get('M3SKIP') != '1':
    print('m3 關卡不過：逐字資料卷界錯（卷236 這頁序 %s、卷237 這頁 %d 字）。請用 /home/claude/w27/pv8m3/cfg35_m3.json（檔號鍵頁表）重產逐字資料' % ((min(s6), max(s6)) if s6 else '無', len(s7)), file=sys.stderr); sys.exit(1)
print('m3 ok（關卡', 'ok' if ok else '略過', '）', len(s6), len(s7))
