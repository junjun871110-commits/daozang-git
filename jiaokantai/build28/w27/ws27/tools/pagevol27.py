# 27.0 m3（逐字資料那一層）：產生「定本檔名（宮內廳＝檔號）→ 卷」的頁表給 build_pv8data_v26.py 用。
# 根因：page_vol_all.json 以「頁表 id」為鍵，定本宮內廳檔名卻是「檔號」；撞名時（檔號 3641-0014 的頁表 id 是 gnt-3641-0014r，
#   而 gnt-3641-0014 是檔號 3643-0014、卷240）查到別頁的卷 → 不在本組卷裡 → 跟前一頁＝整頁算卷236，卷237 卷首（序166 起）跑進卷236。
# 做法：宮內廳鍵改用檔號：檔號 X 的卷＝頁表 id（站台 DZI.byNo(X)，非複本頁）的卷；其餘（白雲觀、中華）照原表。
# 用法：python3 pagevol27.py <站台頁表傾印 json（{pages:{id:{no,vol,dup}}}）> <原 page_vol_all.json> <輸出 json>
import sys, json
dump = json.loads(open(sys.argv[1], encoding='utf-8').read().rsplit('errs', 1)[0]); PV = json.load(open(sys.argv[2], encoding='utf-8'))
no2id = {}
for pid, x in dump['pages'].items():
    if x.get('no') and not x.get('dup'): no2id.setdefault(x['no'], []).append(pid)
out = {k: v for k, v in PV.items()}; ch = []
for no, ids in sorted(no2id.items()):
    assert len(ids) == 1, (no, ids)
    k = 'gnt-' + no; t = PV.get(ids[0])
    if not t: continue
    if out.get(k) != t: ch.append([k, (out.get(k) or {}).get('map'), t.get('map'), ids[0]]); out[k] = t
json.dump(out, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(json.dumps({'頁': len(out), '改鍵': len(ch), '例': ch}, ensure_ascii=False))
