# 校勘台系統 14.0 本機測試共用：假雲端（localStorage）、開站、等就緒
import json, sys, time, subprocess, os, shutil, socket
from playwright.sync_api import sync_playwright
FAKE = r"""
(() => { function miniDb() {   // 假雲端：每份文件一個 localStorage 鍵（和真雲端一樣是逐份寫入，兩分頁不會整包互蓋）
  const P = "fk:", get = p => { const v = localStorage.getItem(P + p); return v == null ? undefined : JSON.parse(v); };
  window.__W = window.__W || { set: 0, paths: [] };
  const snap = (p, d) => ({ id: p.split("/").pop(), exists: d !== undefined, data: () => d === undefined ? undefined : JSON.parse(JSON.stringify(d)) });
  const cmp = { "==": (a, b) => a === b, ">": (a, b) => a > b, ">=": (a, b) => a >= b, "<": (a, b) => a < b };
  const all = () => { const o = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(P)) o.push(k.slice(P.length)); } return o; };
  const q = (coll, F, lim) => ({ where: (f, op, v) => q(coll, F.concat([[f, op, v]]), lim), limit: n => q(coll, F, n), orderBy: () => q(coll, F, lim),
    get: async () => { const docs = all().filter(p => p.startsWith(coll + "/") && p.split("/").length === coll.split("/").length + 1).sort()
      .map(p => [p, get(p)]).filter(([p, d]) => F.every(([f, op, v]) => cmp[op](d[f], v))).slice(0, lim || 1000).map(([p, d]) => snap(p, d)); return { docs, size: docs.length, empty: !docs.length }; } });
  return { doc: p => ({ id: p.split("/").pop(), get: async () => snap(p, get(p)),
      set: async d => { localStorage.setItem(P + p, JSON.stringify(d)); __W.set++; __W.paths.push(p); },
      delete: async () => { localStorage.removeItem(P + p); __W.set++; }, acquire: async o => ({ acquired: true }), onSnapshot: () => () => {} }),
    collection: c => q(c, [], 0) }; }
  const db = miniDb();
  window.claude = { use: async n => n === "db" ? db : null };
})();
"""
def wait_ready(pg, t=180):
    t0 = time.time()
    while time.time() - t0 < t:
        try:
            if pg.evaluate("() => !!(window.__CLOUD_OK && typeof UI !== 'undefined' && UI.cloud && UI.cloud.rev > 0 && !UI.cloud.busy)"): return round(time.time() - t0, 1)
        except Exception as e: pass
        time.sleep(1)
    print(pg.evaluate("() => ({ ok: window.__CLOUD_OK, ui: typeof UI, rev: window.UI && UI.cloud.rev, busy: window.UI && UI.cloud.busy, bar: (document.querySelector('.syncbar')||{}).textContent, url: location.href })")); raise Exception("not ready")
def stats(pg):
    return pg.evaluate("""() => { const d = UI.S.data; return { fix: Object.keys(d.fix||{}).length, log: (d.log||[]).length, done: Object.keys(d.done||{}).length, jdg: Object.keys(d.jdg||{}).length, coll: Object.keys(d.coll||{}).length, rev: UI.cloud.rev, writes: (window.__W||{}).set, dirty: UI.S.dirty, err: UI.cloud.err && UI.cloud.err.text, pend: UI.cloud.ev ? UI.cloud.ev.pending() : -1 }; }""")

def serve(site, port):
    # 本機缺字型：有代用品就複製，沒有就略過（只在本機測試用，不發佈；字型缺只影響字形顯示，不影響影像／接縫測試）
    FD = os.environ.get('DZ_FONTS', '/home/claude/w16/fonts_local')
    for f, g in [('jigmoB.woff2', 'jigmoB_local.woff2'), ('jigmoA.woff2', 'jigmoA.woff2'), ('jigmoC.woff2', 'jigmoC.woff2'), ('cp_Jigmo.woff', 'cp_Jigmo.woff'), ('cp_Jigmo2.woff', 'cp_Jigmo2.woff'), ('cp_Jigmo3.woff', 'cp_Jigmo3.woff')]:
        pass   # 不再複製（見下）
    # 16.0：改用 blobsrv（/_blob/ 回假圖、不失敗；本機缺的字型從 DZ_FONTS 夾直接回，不複製進站台夾，免得混進發佈清單）
    p = subprocess.Popen(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "blobsrv.py"), site, str(port), "0", "0"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=dict(os.environ, DZ_FONTS=FD))
    time.sleep(1); return p
def browser(p):
    return p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
