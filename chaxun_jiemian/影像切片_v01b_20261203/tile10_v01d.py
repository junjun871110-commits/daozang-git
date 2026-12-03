# -*- coding: utf-8 -*-
"""查詢介面 10.0 B7：影像切片 v01。從 NAS 原圖做縮小圖與切塊，附原圖校驗碼。可中斷接續（該葉 葉.json 已在就跳過）。
用法：python3 -I tile10.py <葉表json> <raw資料夾> <輸出資料夾>
座標空間＝定本框座標所用的圖：宮內廳原 jpg 原尺寸；白雲觀 t01.tar 內 jp2 原尺寸；中華 PDF 該頁 150 dpi（與切字 v1.5.1 _影像來源 相同）。
每葉輸出：s.webp（長邊 1600）、z1_<列>_<欄>.webp（原尺寸 1024 切塊）、z2_<列>_<欄>.webp（1/2 尺寸 1024 切塊）、葉.json（原檔、原檔 sha256、寬高、各檔 sha256、框範圍檢查）。
只讀原圖，不改原圖。"""
import sys, os, json, glob, hashlib, tarfile, io, subprocess, tempfile, time, datetime
from zoneinfo import ZoneInfo
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
LEAF, RAW, OUT = sys.argv[1:4]
TS = 1024; SL = 1600; Q = 82
def sh(b): return hashlib.sha256(b).hexdigest()
def shf(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()
L = json.load(open(LEAF))['葉']
GNT = {}
for d in glob.glob(f'{RAW}/gongneiting/007074/36[34]* 道法會元*'):
    for f in glob.glob(d + '/007074-*.jpg'): GNT[os.path.basename(f)[7:-4]] = f
TAR = f'{RAW}/baiyunguan/_抽頁/dfhy232/t01.tar'
PDF = f'{RAW}/zhonghuadaozang/中華道藏＿第一版檔名修正1-49冊/ZH38_第四部_道法會元_道法會元下.pdf'
PDF_SHA = None
def one(pg):
    global PDF_SHA
    ed = L[pg]['本']; od = f'{OUT}/{ed}/{pg}'
    t0 = time.time(); os.makedirs(od, exist_ok=True); pdf_sha = PDF_SHA
    if ed == 'gnt':
        src = GNT[pg[4:]]; raw = open(src, 'rb').read(); im = Image.open(io.BytesIO(raw)); im.load()
        info = {'原檔': os.path.relpath(src, RAW), '原檔sha256': sh(raw), '取法': '原 jpg 原尺寸'}
    elif ed == 'byg':
        mem = 'ZT25B/p%05d.jp2' % int(pg[4:]); raw = open(os.path.join(os.environ['JP2DIR'], mem), 'rb').read(); im = Image.open(io.BytesIO(raw)); im.load()  # jp2 預先從 t01.tar 解出（內容同 tar 成員，sha256 照記）
        info = {'原檔': os.path.relpath(TAR, RAW) + '::' + mem, '原檔sha256': sh(raw), '取法': 'jp2 解碼原尺寸'}
    else:
        n = int(pg[3:])
        if pdf_sha is None: pdf_sha = PDF_SHA = shf(PDF)
        with tempfile.TemporaryDirectory() as td:
            subprocess.run(['pdftoppm', '-r', '150', '-f', str(n), '-l', str(n), '-png', PDF, td + '/p'], check=True)
            fp = glob.glob(td + '/p*.png')[0]; raw = open(fp, 'rb').read(); im = Image.open(io.BytesIO(raw)); im.load()
        info = {'原檔': os.path.relpath(PDF, RAW) + f'::第{n}頁', '原檔sha256': pdf_sha, '該頁150dpi圖sha256': sh(raw), '取法': 'pdftoppm 150 dpi'}
    if im.mode not in ('L', 'RGB'): im = im.convert('RGB')
    W, H = im.size; fr = L[pg]['框範圍']
    files = {}
    def save(img, name):
        p = f'{od}/{name}'; img.save(p, 'WEBP', quality=Q, method=4); files[name] = shf(p)
    k = SL / max(W, H); save(im.resize((round(W * k), round(H * k)), Image.LANCZOS), 's.webp')
    for z, sc in (('z1', 1.0), ('z2', 0.5)):
        img = im if sc == 1 else im.resize((round(W * sc), round(H * sc)), Image.LANCZOS)
        w, h = img.size
        for r in range(0, (h + TS - 1) // TS):
            for c in range(0, (w + TS - 1) // TS):
                save(img.crop((c * TS, r * TS, min(w, (c + 1) * TS), min(h, (r + 1) * TS))), f'{z}_{r}_{c}.webp')
    meta = dict(葉ID=pg, 本=ed, 卷=L[pg]['卷'], 寬=W, 高=H, **info, 縮小圖={'檔': 's.webp', '比例': round(k, 6)},
                切塊={'邊長': TS, 'z1': {'比例': 1.0, '列': (H + TS - 1) // TS, '欄': (W + TS - 1) // TS},
                      'z2': {'比例': 0.5, '列': (round(H * .5) + TS - 1) // TS, '欄': (round(W * .5) + TS - 1) // TS}},
                框範圍=fr, 框在圖內=fr[0] <= W and fr[1] <= H, 檔=files, 產生程式='tile10.py v01',
                時間=datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y-%m-%d %H:%M:%S'), 秒=round(time.time() - t0, 1))
    json.dump(meta, open(od + '/葉.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    return f"{meta['時間']},{pg},{W},{H},{meta['框在圖內']},{len(files)},{meta['秒']}"
if __name__ == '__main__':
    import multiprocessing as mp
    todo = [pg for pg in sorted(L, key=lambda p: (p.split('-')[0], p)) if not os.path.exists(f"{OUT}/{L[pg]['本']}/{pg}/葉.json")]
    print('待做', len(todo), flush=True)
    if any(L[p]['本']=='zh' for p in todo): PDF_SHA = shf(PDF)
    log = open(f'{OUT}/_紀錄.csv', 'a')
    with mp.Pool(int(os.environ.get('NP', '4'))) as pool:
        for line in pool.imap_unordered(one, todo):
            log.write(line + '\n'); log.flush()
