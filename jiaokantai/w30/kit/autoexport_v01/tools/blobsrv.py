# 假素材伺服器：/_blob/* 回一張合成頁圖（慢、第一次有 30% 失敗），其餘照檔案
import http.server, socketserver, sys, os, io, random, time, threading
from PIL import Image, ImageDraw
site, port = sys.argv[1], int(sys.argv[2]); SLOW = float(sys.argv[3]) if len(sys.argv) > 3 else 0
FAILP = float(sys.argv[4]) if len(sys.argv) > 4 else 0.3   # 16.0：第一次失敗機率可調（影像座標測試用 0）
im = Image.new('L', (2600, 1840), 235); d = ImageDraw.Draw(im)
for x in range(100, 2500, 90):
    for y in range(100, 1740, 90): d.rectangle([x, y, x + 60, y + 60], fill=40)
buf = io.BytesIO(); im.save(buf, 'JPEG', quality=70); IMG = buf.getvalue()
seen = {}; lock = threading.Lock(); HITS = {'blob': 0, 'fail': 0}
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=site, **k)
    def log_message(s, *a): pass
    def do_GET(s):
        if s.path.startswith('/_blob/') or '/img/' in s.path and s.path.endswith('.jpg'):
            with lock:
                HITS['blob'] += 1; n = seen.get(s.path, 0); seen[s.path] = n + 1
            if SLOW: time.sleep(random.uniform(0.2, SLOW))
            if n == 0 and random.random() < FAILP:
                with lock: HITS['fail'] += 1
                s.send_response(500); s.end_headers(); return
            s.send_response(200); s.send_header('Content-Type', 'image/jpeg'); s.send_header('Content-Length', str(len(IMG))); s.end_headers(); s.wfile.write(IMG); return
        fn = s.path.split('?')[0].lstrip('/')
        if fn.endswith(('.woff', '.woff2')) and not os.path.exists(os.path.join(site, fn)):
            q = os.path.join(os.environ.get('DZ_FONTS', '/home/claude/w16/fonts_local'), fn)
            if os.path.exists(q):
                b = open(q, 'rb').read(); s.send_response(200); s.send_header('Content-Type', 'font/woff2' if fn.endswith('2') else 'font/woff'); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b); return
        if s.path.startswith('/__hits'):
            b = repr(HITS).encode(); s.send_response(200); s.end_headers(); s.wfile.write(b); return
        return super().do_GET()
class T(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
T(('', port), H).serve_forever()
