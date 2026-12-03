# 30.0 自動匯出：把內建瀏覽器唯讀抓到的雲端原始紀錄（n7/ev 各分區全部文件）放進本機站的「唯讀假雲端」，
# 由校勘台自己的程式重播（基準 imp/＋事件），再按它自己的「匯出 → JSON 備份」取得檔案＝和 Jun 手動匯出同一支程式、同一格式。
# 用法：replay30.py <站台> <埠> <原始紀錄 dump.json> <輸出 JSON 備份路徑>
import sys, time, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import h
site, port, dump, out = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
D = json.load(open(dump))
seed = {}
for p, docs in D['parts'].items():
    for d in docs: seed['n7/ev/%s/%s' % (p, d['id'])] = d['data']
FAKE_RO = r"""
(() => { const M = new Map(Object.entries(window.__SEED || {})); window.__W = { set: 0, paths: [] };
  const snap = (p, d) => ({ id: p.split("/").pop(), exists: d !== undefined, data: () => d === undefined ? undefined : JSON.parse(JSON.stringify(d)) });
  const cmp = { "==": (a, b) => a === b, ">": (a, b) => a > b, ">=": (a, b) => a >= b, "<": (a, b) => a < b };
  const q = (coll, F, lim) => ({ where: (f, op, v) => q(coll, F.concat([[f, op, v]]), lim), limit: n => q(coll, F, n), orderBy: () => q(coll, F, lim),
    get: async () => { const docs = [...M.keys()].filter(p => p.startsWith(coll + "/") && p.split("/").length === coll.split("/").length + 1).sort()
      .map(p => [p, M.get(p)]).filter(([p, d]) => F.every(([f, op, v]) => cmp[op](d[f], v))).slice(0, lim || 100000).map(([p, d]) => snap(p, d)); return { docs, size: docs.length, empty: !docs.length }; } });
  const db = { doc: p => ({ id: p.split("/").pop(), get: async () => snap(p, M.get(p)),
      set: async d => { __W.set++; __W.paths.push(p); M.set(p, JSON.parse(JSON.stringify(d))); },   /* 只寫在這個本機分頁的記憶體，不出去 */
      delete: async () => { __W.set++; }, acquire: async o => ({ acquired: true }), onSnapshot: () => () => {} }),
    collection: c => q(c, [], 0) };
  window.claude = { use: async n => n === "db" ? db : null };
})();
"""
srv = h.serve(site, port); errs = []
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    ctx.add_init_script("window.__SEED = " + json.dumps(seed, ensure_ascii=False) + ";"); ctx.add_init_script(FAKE_RO)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://localhost:{port}/index.html"); t = h.wait_ready(pg, 300); time.sleep(3)
    st = h.stats(pg)
    with pg.expect_download(timeout=120000) as dl:
        pg.evaluate("() => document.querySelector('[data-a=\"exportJSON\"]').click()")
    dl.value.save_as(out)
    b.close()
srv.terminate()
print(json.dumps({'ready_s': t, 'stats': st, 'docs': len(seed), 'out': out, 'bytes': os.path.getsize(out), 'errs': errs[:3]}, ensure_ascii=False))
