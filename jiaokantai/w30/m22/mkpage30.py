# 30.0 m22：從定本 jsonl 產生校勘台頁表物件（框＝[x,y,w,h,種類序號,0,行,序]；種類序號照 index.html KINDS）
import json, sys
KINDS = ["大字", "小注", "圖像", "不明", "版心", "標點", "圖內字", "頁碼", "校記"]
def boxes(f):
    out = []; bad = []
    for l in open(f, encoding='utf-8'):
        r = json.loads(l); t = r['種類']; mk = r.get('標記') or []
        if '重疊' in mk and t == '圖像': continue   # 34.0 收件二之5：圖像重疊副本不畫
        if t not in KINDS: bad.append([r.get('序'), t]); k = KINDS.index('不明')
        else: k = KINDS.index(t)
        x, y, w, h = r['框']; out.append([x, y, w, h, k, 0, r.get('行') or 0, r.get('序')])
    return out, bad
if __name__ == '__main__':
    b, bad = boxes(sys.argv[1]); print(len(b), bad[:5])
