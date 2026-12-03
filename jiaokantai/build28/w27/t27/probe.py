import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, js = sys.argv[1], int(sys.argv[2]), open(sys.argv[3]).read()
srv = h.serve(site, port)
try:
  with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width":1440,"height":900}); ctx.add_init_script(h.FAKE)
    pg = ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    print(json.dumps(pg.evaluate(js), ensure_ascii=False, indent=0)); print('errs', errs[:3]); b.close()
finally: srv.terminate()
